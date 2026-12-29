"""Assemble a fully local course and deterministic CSV excerpts. Python 3.10+ and Node."""
import argparse
import ast
import csv
import io
import base64
import zipfile
import json
import re
import subprocess
from pathlib import Path

from src.columns import column_guide

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
RELEASE_SCRIPTS = ("analysis.R", "analysis.py", "worked.R", "worked.py", "worked.sas")
COMPANION_FILES = (
    "README.md", "scans.csv", "python_rust.py", "rust/Cargo.toml", "rust/Cargo.lock",
    "rust/bindings/Cargo.toml", "rust/bindings/pyproject.toml", "rust/bindings/src/lib.rs",
    *(f"rust/src/{name}.rs" for name in (
        "lib", "main", "table", "dates", "population", "labs", "survival",
        "lessons", "exercises", "worked", "analysis",
    )),
)
RELEASE_TABLES = {
    "raw": ("RAWAE", "RAWBIO", "RAWDISP", "RAWDOSE", "RAWEDC", "RAWLAB", "RAWMED", "RAWPROC",
            "RAWRESP", "RAWSTATUS", "RAWVITAL"),
    "sdtm": ("AE", "CM", "DM", "DS", "EC", "EX", "GF", "LB", "PR", "RS", "SC", "SS", "VS"),
    "adam": ("ADAE", "ADCM", "ADEX", "ADLB", "ADRS", "ADSL", "ADTTE", "ADVS"),
}
# These shared variables have different definitions across domains. Keep the original card text.
GLOSSARY_DOMAIN = {
    "ARMCD": "DM", "VISITNUM": "LB", "VISITDY": "SV", "ETCD": "SE", "TAETORD": "SE",
    "RDOMAIN": "RELREC", "IDVAR": "RELREC", "IDVARVAL": "RELREC",
}


def read(name: str) -> str:
    return (SRC / name).read_text(encoding="utf-8")


def write_data() -> dict:
    tables = json.loads(subprocess.check_output(["node", str(SRC / "export.cjs")], cwd=ROOT))
    for layer in ["raw", "sdtm", "adam"]:
        target = ROOT / "data" / layer
        target.mkdir(exist_ok=True, parents=True)
        for name, rows in tables[layer].items():
            with (target / f"{name}.csv").open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
                writer.writeheader()
                writer.writerows(rows)
        print(layer, len(tables[layer]), "tables,", sum(map(len, tables[layer].values())), "rows")
    return tables


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-only", action="store_true")
    args = parser.parse_args()
    tables = write_data()
    if not args.data_only:
        assemble(tables)


def entries(text: str):
    section = ""
    for line in text.splitlines():
        if line.startswith("# "):
            section = line[2:]
        elif line.strip():
            yield section, line.split("|")


def companions() -> dict:
    """Locate excerpts in the exact files saved by the download controls."""
    files = {name: (ROOT / "examples" / name).read_text(encoding="utf-8")
             for name in COMPANION_FILES if name.endswith((".py", ".rs"))}
    checks = json.loads(read("companions.json"))
    python = files["python_rust.py"]
    calls = {f.name: ast.get_source_segment(python, f) for f in ast.parse(python).body
             if isinstance(f, ast.FunctionDef)}
    functions = {}
    for name, source in files.items():
        if not name.startswith("rust/src/"):
            continue
        for match in re.finditer(r"^(?:pub )?fn (\w+)\b.*?^}", source, re.M | re.S):
            functions[match[1]] = [name, source[:match.start()].count("\n"), source[:match.end()].count("\n") + 1]
    units = {}
    for key, inputs, module, function in re.findall(
            r'task!\(\s*"(\w+)",\s*"([\w ]+)",\s*(\w+)::(\w+)\s*\)', files["rust/src/lib.rs"]):
        if key in units or functions[function][0] != f"rust/src/{module}.rs":
            raise ValueError(f"Check Rust task registration for {key}")
        if f"native.{function}(" not in calls[key] or f'tables("{inputs}")' not in calls[key]:
            raise ValueError(f"Check Python call and inputs for {key}")
        units[key] = {"function": function, "inputs": inputs, "call": calls[key]}
    for key, (_, names) in checks.items():
        if any(name not in functions for name in names.split()):
            raise ValueError(f"Missing companion source for {key}")
    return {"files": files, "functions": functions, "units": units, "checks": checks, "loader": calls["tables"]}


def study_material(tables: dict) -> dict:
    documents = {
        name: json.loads(read(f"{name}.json"))
        for name in ["domains", "standards", "course", "programming", "trial", "interview", "quizzes", "learning"]
    }
    sources = {}
    for obj in documents.values():
        if not isinstance(obj, dict):
            continue
        for k, ref in obj.pop("sources", {}).items():
            if k in sources and ref != sources[k]:
                raise ValueError(f"Source key collision at {k}")
            sources[k] = ref
    aliases = {
        "aAdam": "cAD", "aTte": "cTTE", "aEln": "cELN", "aCox": "cCOX", "aLogrank": "cLR",
        "aFit": "cKM", "aAML": "oAML", "aRecist": "oRecist", "aCTCAE": "oNCI", "aSAE": "oSafety",
        "aMed": "cLicense", "aGene": "oGF",
    }
    sources.update({k: sources[v] for k, v in aliases.items()})
    sources["aFR"] = [
        "FDA • Federal Register 2023-27310",
        "https://www.federalregister.gov/d/2023-27310",
        "13 December 2023. Support and requirement dates for SDTM 2.0 and SDTMIG 3.4.",
    ]
    glossary = {}
    variables = {}

    def term(t, d, category):
        glossary.setdefault(t.casefold(), [t, d, category])

    for section, (t, d) in entries(read("glossary.txt")):
        term(t, d, section)
    for section, (t, dtype, definition) in entries(read("variables.txt")):
        variables[t] = [dtype, definition]
        if section == "ADaM":
            term(t, definition, "Analysis variables")
    for item in documents["domains"]["domains"]:
        term(item["id"], item["title"] + ". " + item["grain"], "SDTM domains")
        for name, (_, _, definition) in item["vars"].items():
            if GLOSSARY_DOMAIN.get(name, item["id"]) == item["id"]:
                term(name, definition, "SDTM variables")
    # Keep the original schema-1 progress keys attached to terms across source reordering.
    term_ids = json.loads(read("term_ids.json"))
    for entry in glossary.values():
        entry.append(term_ids[entry[0]])
    scripts = {name: (ROOT / "examples" / name).read_text(encoding="utf-8") for name in RELEASE_SCRIPTS}
    return {**documents, "sources": sources, "glossary": list(glossary.values()),
            "variables": variables, "scripts": scripts, "native": companions(),
            "raw": tables["raw"], "columns": column_guide()}


def practice_pack(app: dict) -> bytes:
    files = {}
    for stage, tables in RELEASE_TABLES.items():
        for table in tables:
            path = f"data/{stage}/{table}.csv"
            files[path] = (ROOT / path).read_bytes()
    for filename, body in app["scripts"].items():
        files["examples/" + filename] = body.encode()
    for filename in COMPANION_FILES:
        files["examples/" + filename] = (ROOT / "examples" / filename).read_bytes()
    for m in app["course"]["modules"]:
        for field, extension in [("python", "py"), ("r", "R")]:
            files[f"examples/lessons/lesson_{m['id']:02d}.{extension}"] = (m[field].rstrip() + "\n").encode()
    for item in app["interview"]:
        if item[0] == "Programming":
            exercise = item[8]["exercise"]
            for text, extension in zip(item[6:8], ["py", "R"]):
                files[f"examples/exercises/exercise_{exercise:02d}.{extension}"] = (text.rstrip() + "\n").encode()
    files["README.txt"] = (
        "CDISC masterclass | Offline practice files\n\n"
        "1. Extract all files. Run scripts from the directory containing data and examples.\n"
        "2. Start with python examples/worked.py and python examples/analysis.py using Python 3.10+ and pandas.\n"
        "3. Run per-lesson scripts in examples/lessons and practice solutions in examples/exercises from the same directory.\n"
        "4. Optional R companions use base R, dplyr and survival. The SAS script received static review only.\n"
        "5. All rows are synthetic. The three layers use the default teaching rules. Numeric analysis dates count days since 1960-01-01. "
        "The source and tabulation files retain reported date precision. Empty CSV fields are missing.\n"
        "6. The trial has no calibrated treatment effect. These files are educational excerpts and cannot support clinical or regulatory decisions.\n"
        "7. Read examples/README.md for Rust and Python + Rust setup, inputs and all task IDs.\n"
        "8. Standalone Rust example: cargo run --locked --manifest-path examples/rust/Cargo.toml -- lesson_01\n"
        "9. After building reviews_clinical with maturin, run python3 -B examples/python_rust.py lesson_01\n"
    ).encode()
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as archive:
        for name, payload in sorted(files.items()):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 22, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            archive.writestr(info, payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def guides(app: dict) -> None:
    unique = {}
    for title, url, description in app["sources"].values():
        unique.setdefault(url, (title, description))
    refs = ["# Standards and evidence", "",
            "1. Research snapshot on 22 December 2026. Publication and FDA applicability are separate decisions. For a covered submission verify the reviewing center, product, study start and the current supported windows.",
            "2. The teaching model uses SDTM 2.0 with SDTMIG 3.4 and ADaM 2.1 with ADaMIG 1.3. The clinical labels use ELN 2022 as a prespecified edition. Later ELN recommendations and FDA guidance are discussed separately.",
            "3. LUMEN-301 and every example record are fictional. The references inform teaching concepts and do not supply patient histories. No third-party dictionary or clinical dataset is redistributed.",
            "4. Sections in the application link to specific sources. The selected Core facts use a public CDISC Library metadata index and accessible examples. Consult the licensed documents and errata for implementation.", "",
            "## Compatibility", "", "|Standard|Edition and pairing|Use|", "|---|---|---|"]
    for title, released, use, key in app["standards"]["versions"]:
        refs.append(f"|[{title}]({app['sources'][key][1]})|{released}|{use}|")
    refs += ["", "## Source index", ""]
    for i, (url, (title, why)) in enumerate(sorted(unique.items(), key=lambda row: row[1][0].lower()), 5):
        refs.append(f"{i}. [{title}](<{url}>) — {why}")
    (ROOT / "REFERENCES.md").write_text("\n".join(refs)+"\n", encoding="utf-8")
    plan = ["# Thirty days of clinical data practice", "",
            "Open the [offline course](CDISC_Interactive_Masterclass.html#plan). Set aside about 30–45 minutes per day. Use the original fictional trial settings unless an exercise asks you to change them. The in-app plan saves your checkmarks.", ""]
    for n, (title, lesson, task, outcome, route) in enumerate(app["learning"]["plan"], 1):
        plan += [f"{n}. **[{title}](CDISC_Interactive_Masterclass.html#{route})** · [Module {lesson}](CDISC_Interactive_Masterclass.html#course/{lesson})",
                 f"   {task}", f"   **Checkpoint** {outcome}", ""]
    (ROOT / "LEARNING_PLAN_30_DAYS.md").write_text("\n".join(plan), encoding="utf-8")


def assemble(tables: dict) -> None:
    app = study_material(tables)
    guides(app)
    archive = practice_pack(app)
    (ROOT / "data/CDISC_Practice_Files.zip").write_bytes(archive)
    app["pack"] = base64.b64encode(archive).decode("ascii")
    app["pdf"] = base64.b64encode((ROOT / "output/pdf/CDISC_Cheat_Sheet.pdf").read_bytes()).decode("ascii")
    payload = json.dumps(app, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", "\\u003c")
    scripts = ["trial", "engine", "stats", "base", "data", "columns", "survival", "clinical",
               "derive", "validation", "resources", "practice", "course", "boot"]
    logic = "\n\n".join(read(name + ".js") for name in scripts)
    if "</script" in logic.lower():
        raise ValueError("Unexpected end tag in inline JavaScript")
    html = (read("index.html").replace("/*STYLE*/", read("style.css"))
            .replace("/*APP*/", logic).replace("/*DATA*/", "const D=" + payload + ";"))
    out = ROOT / "CDISC_Interactive_Masterclass.html"
    out.write_text(html, encoding="utf-8")
    print(out.name, len(html.encode()), "bytes,", len(app["glossary"]), "terms,",
          len(app["glossary"])+len(app["interview"]), "cards,",
          len({r[1] for r in app["sources"].values()}), "distinct reference links")


if __name__ == "__main__":
    main()
