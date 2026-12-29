"""Check the actual offline deliverables. Optionally execute the packaged study examples."""
import argparse
import base64
from collections import Counter
import csv
from datetime import date, timedelta
import io
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "CDISC_Interactive_Masterclass.html"


def verify_content(app):
    modules = app["course"]["modules"]
    ids = {m["id"] for m in modules}
    assert ids == set(range(1, 16))
    sources = set(app["sources"])
    for entry in [*modules, *app["standards"]["notes"], *app["programming"]["tools"],
                  *app["programming"]["notes"], *app["trial"]["notes"],
                  *app["learning"]["sheets"], *app["domains"]["domains"]]:
        for part in entry.get("sections", [entry]):
            assert part["refs"] and set(part["refs"]) <= sources, part.get("title")
    for _, _, _, key in app["standards"]["versions"]:
        assert key in sources
    required = set("DM AE CM EX EC DS MH LB VS EG PE SV SE TU TR RS DD FA TA TE TV TS TI RELREC SUPP-- GF".split())
    domains = {d["id"]: d for d in app["domains"]["domains"]}
    assert required <= set(domains)
    for name, d in domains.items():
        assert set(d["joins"]) <= set(domains)
        assert all(d[k] for k in ("purpose", "cls", "grain", "analysis", "pitfall", "check", "vars", "rows"))
        for row in d["rows"]:
            assert row.keys() == d["vars"].keys(), name
            for key, (dtype, core, text) in d["vars"].items():
                val = row[key]
                assert dtype in ("Num", "Char") and core in ("Req", "Exp", "Perm") and text
                if core == "Req":
                    assert val not in (None, ""), (name, key, row)
                if val is not None:
                    assert isinstance(val, str if dtype == "Char" else (float, int)), (name, key, val)
    assert len(app["learning"]["plan"]) == 30 and len(app["learning"]["sheets"]) == 10
    assert ids == {day[1] for day in app["learning"]["plan"]}
    bank = app["interview"]
    counts = Counter(x[0] for x in bank)
    assert counts >= Counter(Foundation=30, Intermediate=30, Advanced=30, Scenario=20, Programming=10)
    assert all(all(x[:6]) for x in bank) and len({x[1] for x in bank}) == len(bank)
    interview_ids = [x[8]["id"] for x in bank]
    assert len(set(interview_ids)) == len(bank) and all(type(n) is int and n > 0 for n in interview_ids)
    terms = app["glossary"]
    assert len({x[0].casefold() for x in terms}) == len(terms) >= 200 and all(all(x) for x in terms)
    assert len({x[3] for x in terms}) == len(terms) and all(re.fullmatch(r"term-\d+", x[3]) for x in terms)
    assert len(terms) + len(bank) >= 150
    questions = app["quizzes"]
    assert {q["module"] for q in questions} == ids | {0}
    assert len({q["q"] for q in questions}) == len(questions)
    assert len({q["id"] for q in questions}) == len(questions)
    for q in questions:
        assert re.fullmatch(r"exam-\d+-\d+", q["id"])
        correct = q["correct"]
        assert q["why"] and q["review"] in ids and len(correct) == len(set(correct))
        assert correct and set(correct) <= set(range(len(q["options"])))
        assert (q["kind"] == "Multiple select") == (len(correct) > 1)
    print(f'{sum(len(m["sections"]) for m in modules)} cited sections, {len(domains)} domain examples, '
          f'{len(bank)} interviews, {len(terms)} terms and {len(questions)} scored questions checked.')


def verify_columns(guide, domains):
    tables, fields = guide["tables"], guide["fields"]
    files = {p.stem: p for p in (ROOT / "data").glob("*/*.csv")}
    assert files.keys() == tables.keys()
    headers = {k for t in tables.values() for k in t["values"]}
    assert set(fields) == headers | {k for d in domains for k in d["vars"]}
    for k, (parts, meaning, *notes) in fields.items():
        assert parts.replace(" · ", "") == k and meaning and meaning != k
        if k in headers:
            assert len(notes) == 1 and notes[0]
    for t, spec in tables.items():
        values = spec["values"]
        assert set(spec["related"]) <= tables.keys()
        assert (set(spec["featured"]) | spec["notes"].keys()) <= values.keys()
        assert values.get("ID", values.get("USUBJID")) == guide["person"]
        assert files[t].parent.name == spec["layer"]
        with files[t].open(newline="", encoding="utf-8") as f:
            rows = csv.DictReader(f)
            assert rows.fieldnames == list(values) and values in rows, t
        for key, value in values.items():
            if key.endswith("DT") and value:
                assert spec["dates"][key] == (date(1960, 1, 1) + timedelta(days=int(value))).isoformat()
        if values.get("SRCSEQ"):
            source = values["SRCDOM"]
            record = tables[source]["values"]
            assert values["SRCSEQ"] == record[source + "SEQ"] and values["SRCVAR"] in record
    r = {t: v["values"] for t, v in tables.items()}
    assert r["RAWDOSE"]["ROWID"] == r["EC"]["ECLNKID"] == r["EX"]["EXLNKID"]
    assert r["DM"]["ACTARM"] == r["EX"]["EXTRT"] == r["ADSL"]["TRT01A"]
    assert r["RAWDOSE"]["START"] == r["EX"]["EXSTDTC"] == tables["ADEX"]["dates"]["ADT"]
    assert r["RAWLAB"]["ACCESSION"] == r["LB"]["LBREFID"]
    assert r["RAWLAB"]["DRAW"] == r["LB"]["LBDTC"] == tables["ADLB"]["dates"]["ADT"]
    assert r["RAWLAB"]["RESULT"] == r["LB"]["LBSTRESN"] == r["ADLB"]["AVAL"]
    assert r["RAWAE"]["ONSET"] == r["AE"]["AESTDTC"] == r["ADAE"]["AESTDTC"]
    assert r["RAWSTATUS"]["CONTACT"] == r["DM"]["DTHDTC"] == tables["ADTTE"]["dates"]["ADT"]
    print(f'{guide["person"]} in all {len(tables)} CSVs, {len(headers)} trial names and '
          f'{len(fields)-len(headers)} additional atlas names checked.')


def verify_examples(archive, app):
    assert set(app["scripts"]) == {"analysis.R", "analysis.py", "worked.R", "worked.py", "worked.sas"}
    files = {}
    for lesson in app["course"]["modules"]:
        files[f'lessons/lesson_{lesson["id"]:02d}'] = (lesson["python"], lesson["r"])
    programming = [q for q in app["interview"] if q[0] == "Programming"]
    assert len({q[8]["exercise"] for q in programming}) == len(programming)
    for q in programming:
        files[f'exercises/exercise_{q[8]["exercise"]:02d}'] = q[6:8]
    for name, (py, r) in files.items():
        assert py and r and len(r) < len(py), name
        for ext, code in (("py", py), ("R", r)):
            assert archive.read(f"examples/{name}.{ext}").decode().strip() == code.strip(), name
    for name, content in app["scripts"].items():
        assert archive.read("examples/" + name).decode() == content
    assert archive.testzip() is None
    tables = json.loads(subprocess.check_output(["node", "src/export.cjs"], cwd=ROOT))
    expected = {"README.txt"}
    expected.update(f"examples/{name}" for name in app["scripts"])
    expected.update(f"examples/{name}.{ext}" for name in files for ext in ("py", "R"))
    native = app["native"]
    ids = {Path(name).name for name in files} | {"worked", "analysis", "day29", "operations"}
    parts = {"ADSL", "ADAE", "ADLB", "ADVS", "ADEX", "ADCM", "ADRS", "ADTTE", "Biomarkers", "ORR"}
    assert ids == set(native["units"])
    assert ids | parts == set(native["checks"])
    assert "reviews_clinical" in native["files"]["python_rust.py"]
    assert "maturin==1.10.2" in archive.read("examples/README.md").decode()
    for name, body in native["files"].items():
        assert archive.read(f"examples/{name}").decode() == body
    for name, (file, start, stop) in native["functions"].items():
        excerpt = native["files"][file].splitlines()[start:stop]
        assert f"fn {name}" in excerpt[0] and excerpt[-1] == "}", name
    for key, unit in native["units"].items():
        assert unit["call"] in native["files"]["python_rust.py"]
        assert unit["function"] in native["functions"] and native["checks"][key][0]
        assert f'expose!(m, {unit["function"]}, "{key}");' in native["files"]["rust/bindings/src/lib.rs"]
        for table in unit["inputs"].split():
            if table != "scans":
                assert any(table in tables[layer] for layer in ("raw", "sdtm", "adam"))
    expected.update("examples/" + name for name in (
        "README.md", "scans.csv", "python_rust.py", "rust/Cargo.toml", "rust/Cargo.lock",
        "rust/bindings/Cargo.toml", "rust/bindings/pyproject.toml", "rust/bindings/src/lib.rs",
    ))
    expected.update(f"examples/rust/src/{name}.rs" for name in
                    "lib main table dates population labs survival lessons exercises worked analysis".split())
    expected.update(f"data/{layer}/{name}.csv" for layer in ("raw", "sdtm", "adam") for name in tables[layer])
    assert sorted(archive.namelist()) == sorted(expected), "Unexpected, missing or duplicate practice files"
    for entry in archive.namelist():
        if entry == "README.txt" or entry.startswith(("examples/lessons/", "examples/exercises/")):
            continue
        assert archive.read(entry) == (ROOT / entry).read_bytes(), entry
    assert tables["raw"] == app["raw"]
    total = 0
    for layer in ["raw", "sdtm", "adam"]:
        for name, rows in tables[layer].items():
            data = archive.read(f"data/{layer}/{name}.csv").decode()
            reader = csv.DictReader(io.StringIO(data))
            keys = list(rows[0])
            assert reader.fieldnames == keys
            for expected, actual in zip(rows, reader, strict=True):
                assert {k: "" if v is None else str(v) for k, v in expected.items()} == actual, name
                total += 1
    print(f"{total:,} exported rows match the live engine. {len(archive.namelist())} ZIP entries checked.")


def verify_release_scope(source, pack, shipped):
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        shutil.copyfile(ROOT / "build.py", root / "build.py")
        for folder in ("src", "examples", "output/pdf"):
            shutil.copytree(ROOT / folder, root / folder,
                            ignore=shutil.ignore_patterns("target", ".venv", "__pycache__"))
        command = [sys.executable, "-B", "build.py"]
        subprocess.run(command, cwd=root, check=True, stdout=subprocess.DEVNULL)
        html = root / HTML.name
        archive = root / "data/CDISC_Practice_Files.zip"
        clean_html, clean_archive = html.read_text(encoding="utf-8"), archive.read_bytes()
        # Deflate output may differ across zlib versions. Compare every member instead.
        rebuilt_pack = base64.b64encode(clean_archive).decode("ascii")
        assert clean_html.replace(rebuilt_pack, pack, 1) == source, "Rebuild the shipped course HTML"
        with ZipFile(archive) as rebuilt:
            assert sorted(rebuilt.namelist()) == sorted(shipped.namelist())
            for name in rebuilt.namelist():
                assert rebuilt.read(name) == shipped.read(name), name
        for name in ("examples/scratch.py", "examples/scratch.R", "examples/scratch.sas",
                     "examples/rust/src/scratch.rs", "examples/rust/target/release/clinical-lab",
                     "examples/rust/bindings/unrelated.whl", "examples/.venv/bin/python",
                     "data/raw/extra.csv", "data/sdtm/extra.csv", "data/adam/extra.csv",
                     "agent_files/plans/draft.md"):
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("Private test fixture", encoding="utf-8")
        subprocess.run(command, cwd=root, check=True, stdout=subprocess.DEVNULL)
        assert archive.read_bytes() == clean_archive, "Unrelated files changed the practice ZIP"
        assert html.read_text(encoding="utf-8") == clean_html, "Unrelated files changed the embedded course"
        print("Scratch scripts, CSVs and private plans left the HTML and ZIP unchanged.")


def verify_exercise_dates(directory):
    from pandas.api.types import is_integer_dtype

    previous = Path.cwd()
    try:
        os.chdir(directory)
        result = runpy.run_path("examples/exercises/exercise_07.py")
    finally:
        os.chdir(previous)

    # pandas 2.2 can overflow when rounding floating-point day offsets with missing values.
    for column, name in (("TRTSDT", "start"), ("TRTEDT", "stop"), ("DTHDT", "death")):
        days = result["x"][column]
        assert is_integer_dtype(days.dtype), f"Exercise 07 lost integer days for {column}"
        assert result[name].isna().equals(days.isna()), f"Exercise 07 changed missing dates for {column}"


def run_examples(archive, rscript):
    with tempfile.TemporaryDirectory() as directory:
        archive.extractall(directory)
        verify_exercise_dates(directory)
        commands = {"py": [sys.executable, "-B"], "R": [rscript, "--vanilla"]}
        for ext, command in commands.items():
            # Native extension checks run separately. Keep this path free of Rust build tools.
            paths = sorted(p for p in (Path(directory) / "examples").rglob("*." + ext)
                           if p.name != "python_rust.py")
            for path in paths:
                output = subprocess.run([*command, str(path)], cwd=directory, text=True, capture_output=True)
                if output.returncode or re.search(r"(?:Warning|Error)", output.stderr):
                    raise RuntimeError(f"{path.name} failed or warned\n{output.stdout}\n{output.stderr}")
            print(f"{len(paths)} .{ext} scripts completed from the extracted archive.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--examples", action="store_true")
    parser.add_argument("--rscript", default="Rscript")
    args = parser.parse_args()
    source = HTML.read_text(encoding="utf-8")
    assert not re.search(r'<script[^>]+src=|<link[^>]+stylesheet', source)
    app, _ = json.JSONDecoder().raw_decode(source.split("const D=", 1)[1])
    verify_content(app)
    verify_columns(app["columns"], app["domains"]["domains"])
    assert base64.b64decode(app["pdf"]) == (ROOT / "output/pdf/CDISC_Cheat_Sheet.pdf").read_bytes()
    data = base64.b64decode(app["pack"])
    assert data == (ROOT / "data/CDISC_Practice_Files.zip").read_bytes()
    with ZipFile(io.BytesIO(data)) as archive:
        verify_examples(archive, app)
        verify_release_scope(source, app["pack"], archive)
        if args.examples:
            run_examples(archive, args.rscript)


if __name__ == "__main__":
    main()
