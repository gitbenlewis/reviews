"""Test extracted example ZIPs. Run from the repo root with Python, R, Cargo and maturin."""
import argparse
import csv
import io
import json
import math
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import venv
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import atlas_examples


def run(cwd, *args, fail=False, standalone=False):
    env = os.environ.copy()
    for key in ("PYTHONPATH", "VIRTUAL_ENV", "CONDA_PREFIX", "CARGO_MANIFEST_DIR"):
        env.pop(key, None)
    if standalone:
        env["PATH"] = ""
    result = subprocess.run(args, cwd=cwd, text=True, capture_output=True, env=env)
    if (result.returncode != 0) != fail:
        raise AssertionError(f"{cwd.name}: {args} exited {result.returncode}\n"
                             f"{result.stdout[-300:]}\n{result.stderr[-2000:]}")
    return result.stderr if fail else result.stdout


def identifiers(chapter, key):
    if key == "rtk":
        return {"ERBB2"}
    if key in {"cart", "regression"}:
        with (chapter / "examples" / ("expected.tsv" if key == "cart" else "expected.csv")).open() as f:
            return {row["exercise"] for row in csv.DictReader(f, delimiter="\t" if key == "cart" else ",")}
    if key in {"ras", "gist", "pdac", "rcc", "crc"}:
        with (chapter / "output/data/exercises.csv").open(encoding="utf-8-sig") as f:
            return {row["id"] for row in csv.DictReader(f)}
    src = {"immune": "examples/exercises.json", "trajectory": "data/labs.json"}.get(key, "data/exercises.json")
    records = json.loads((chapter / src).read_text())
    if isinstance(records, dict):
        records = records["labs" if key == "dee" else "exercises"]
    ids = {f"E{r['id']:02}" if key == "autoimmune" else str(r["id"]) for r in records}
    if key == "immune":
        ids.add("hca")
    if key == "grn":
        ids.update(r["id"] for r in json.loads((chapter / "data/walkthrough.json").read_text()))
    return ids


def unpack(chapter, meta, dest, spec):
    key = spec["key"]
    clinical = key == "clinical"
    prefix = "examples/" if clinical or spec.get("nested") else ""
    path = chapter / meta["resources"]["practice" if clinical else "examples"]
    html = (chapter / meta["entry"]).read_bytes()
    if not clinical:
        ids = [unit[0] for unit in spec["units"]]
        assert set(ids) == identifiers(chapter, key) and len(set(ids)) == len(ids), (key, ids)
        code = atlas_examples.script(chapter)
        assert code.encode() in html, f"{key}: rebuild the offline reader"
        source = atlas_examples.project(chapter)["source"]
        for _, _, fn, _ in spec["units"]:
            assert any(re.search(r"\bfn " + re.escape(fn) + r"[<(]", text)
                       for f, text in source.items() if f.startswith("rust/src/")), (key, fn)
    with ZipFile(path) as archive:
        names = archive.namelist()
        assert len(set(names)) == len(names) and archive.testzip() is None
        for item in archive.infolist():
            name = item.filename
            parts = Path(name).parts
            assert not Path(name).is_absolute() and "\\" not in name
            assert not stat.S_ISLNK(item.external_attr >> 16), name
            assert not any(part.startswith(".") or part in {"target", "agent_files", "__pycache__", "venv",
                           "node_modules", "dist", "build"} for part in parts), name
            assert not name.endswith((".PLAN.md", ".pyc", ".whl", ".so", ".dll", ".dylib", ".exe", ".rlib")), name
            body = archive.read(item)
            assert all(marker not in body for marker in (b"/Users/", b"/private/tmp/", b"agent_files/", b".PLAN.md")), name
        for rel in atlas_examples.NATIVE:
            assert archive.read(prefix + rel) == (chapter / "examples" / rel).read_bytes(), (key, rel)
        if not clinical:
            for rel, text in source.items():
                assert archive.read(prefix + rel).decode() == text, (key, rel)
        archive.extractall(dest)
    print(f"{chapter.name} · {len(names)} ZIP entries, {path.stat().st_size:,} archived bytes, "
          f"{len(html):,} reader bytes", flush=True)
    return dest / prefix


def install(folder, workspace, key):
    venv.EnvBuilder().create(workspace / "env")
    python = workspace / "env" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    script = folder / "python_rust.py"
    rejected = run(folder, python, "-B", script, fail=True)
    name = "reviews_" + key
    assert name in rejected, (name, rejected)
    manifest = "rust/Cargo.toml"
    run(folder, "cargo", "fmt", "--all", "--manifest-path", manifest, "--", "--check")
    run(folder, "cargo", "test", "--locked", "--manifest-path", manifest)
    artifacts = run(folder, "cargo", "build", "--locked", "--manifest-path", manifest, "--message-format=json")
    binaries = [line["executable"] for line in map(json.loads, artifacts.splitlines()) if line.get("executable")]
    binary, = binaries
    wheels = workspace / "wheels"
    run(folder, "maturin", "build", "--locked", "--release", "-i", sys.executable,
        "--manifest-path", "rust/bindings/Cargo.toml", "--out", wheels)
    wheel, = wheels.glob("*.whl")
    run(folder, sys.executable, "-m", "pip", "--python", python, "install", "--no-index", "--no-deps", wheel)
    run(folder, python, "-I", "-c", "import importlib.machinery as m, inspect, sys, " + name + " as lib\n"
        "functions = [f for f in vars(lib).values() if inspect.isbuiltin(f)]\n"
        "assert functions and all(any(sys.modules[f.__module__].__file__.endswith(s) "
        "for s in m.EXTENSION_SUFFIXES) for f in functions)")
    return python, binary


def compare(key, first, other, label):
    if key == "chromatin":
        def fields(output):
            if output.lstrip().startswith("{"):
                return json.loads(output)
            return {k: list(map(float, xs)) for k, *xs in csv.reader(io.StringIO(output), delimiter="\t")}
        a, b = fields(first), fields(other)
        assert a.keys() == b.keys()
        for group in a:
            for x, y in zip(a[group], b[group], strict=True):
                assert math.isclose(x, y, rel_tol=1e-12, abs_tol=1e-13), (key, label, group, x, y)
    elif key == "regression":
        def metrics(output):
            rows = list(csv.DictReader(io.StringIO(output)))
            values = {(r["exercise"], r["metric"]): float(r["value"]) for r in rows}
            assert len(values) == len(rows) and values
            return values
        a, b = metrics(first), metrics(other)
        assert a.keys() == b.keys(), (label, a.keys() ^ b.keys())
        for field, x in a.items():
            assert abs(x - b[field]) <= 1e-8 + 1e-9 * abs(x), (label, field, x, b[field])
    elif first.splitlines() != other.splitlines():
        import difflib
        diff = list(difflib.unified_diff(first.splitlines(), other.splitlines(), n=1))
        raise AssertionError(f"{key} · {label}\n" + "\n".join(diff[:12]))


def check_aml(folder, python):
    case = folder / "aml"
    manifest = "analysis/aml_rust/Cargo.toml"
    run(case, "cargo", "test", "--offline", "--locked", "--manifest-path", manifest)
    run(case, "cargo", "build", "--offline", "--locked", "--manifest-path", manifest)
    output = run(case, "cargo", "run", "--offline", "--locked", "--manifest-path", manifest,
                 "--", "data/inputs/aml/models.csv")
    compare("LUMEN-301", output, run(case, python, "-B", "analysis/aml_python_rust.py"), "model coefficients")
    people = {}
    with (case / "data/inputs/aml/ADSL.csv").open() as f:
        for row in csv.DictReader(f):
            assert row["USUBJID"] not in people
            people[row["USUBJID"]] = row
    with (case / "data/inputs/aml/ADTTE.csv").open() as f:
        rows = [(int(r["AVAL"]), 1 - int(r["CNSR"])) for r in csv.DictReader(f)
                if r["PARAMCD"] == "OS" and people[r["USUBJID"]]["TRT01P"] == "Control"
                and people[r["USUBJID"]]["ITTFL"] == "Y"]
    risk = sum(t >= 118 for t, _ in rows)
    assert (risk, rows.count((118, 1)), rows.count((118, 0))) == (55, 1, 1)
    steps = [1 - rows.count((day, 1)) / sum(t >= day for t, _ in rows)
             for day in sorted({t for t, _ in rows if t <= 118})]
    assert f"{math.prod(steps):.6f}" == "0.915517"


def check_exercises(folder, spec, python, binary):
    key = spec["key"]
    if key == "clinical":
        print(run(folder.parent, python, "-B", ROOT / "clinical_trial_data/tests/rust_examples.py").strip())
        return
    ids = [unit[0] for unit in spec["units"]]
    def both(*args, fail=False):
        pure = run(folder, binary, *args, standalone=True, fail=fail)
        companion = run(folder, python, "-B", "python_rust.py", *args, fail=fail)
        if not fail:
            compare(key, pure, companion, ("Python + Rust", args))
        return pure

    both("bad-id", fail=True)
    args = ["--details"] if key == "regression" else []
    all_results = both(*args)
    compare(key, all_results,
            run(folder, "cargo", "run", "--locked", "--manifest-path", "rust/Cargo.toml", "--", *args),
            "cargo run")
    for lang, cmd in (("python", [sys.executable, "-B"]), ("r", ["Rscript", "--vanilla"])):
        name = spec.get(lang)
        if not name:
            continue
        if "{id}" in name:
            results = []
            for uid in ids:
                result = run(folder, *cmd, name.format(id=uid))
                compare(key, result, both(uid), (lang, uid))
                results.append(result)
            reference = "".join(results)
        else:
            reference = run(folder, *cmd, name, *args)
        compare(key, all_results, reference, lang)

    if key in {"grn", "pdcell", "trajectory", "immune", "cart", "nsclc"}:
        suffix = {"nsclc": "csv", "cart": "tsv", "immune": "tsv"}.get(key, "txt")
        compare(key, (folder / ("expected." + suffix)).read_text(), all_results, "expected")
    if key == "dee":
        with (folder / "data/calculations.csv").open() as f:
            for r in csv.DictReader(f):
                selected = both(r["id"])
                assert selected.startswith(r["id"] + "\t") and selected in all_results
    if key == "regression":
        check_aml(folder, python)

    # Individual commands must recover every output. GIST and several cohort tables
    # interleave exercises, so compare the multiset after dropping repeated headers.
    if "{id}" not in spec["python"]:
        from collections import Counter
        selected = []
        header = key in {"ras", "gist", "pdac", "rcc", "crc", "nsclc", "cart", "immune"}
        for uid in ids:
            one = both(uid, *args)
            if key == "grn" and uid.startswith("O"):
                assert uid in one, (key, uid)
            elif key == "immune" and uid == "hca":
                assert all(r["comparison"] == "match" for r in csv.DictReader(io.StringIO(one), delimiter="\t"))
            elif key == "chromatin":
                assert list(json.loads(one)) == [uid]
                compare(key, json.dumps({uid: json.loads(all_results)[uid]}), one, uid)
            elif key == "regression":
                assert {r["exercise"] for r in csv.DictReader(io.StringIO(one))} == {uid}
                selected.extend(one.splitlines()[1:])
            elif key == "trajectory" and uid in {"E04", "E11"}:
                assert uid in one and one.strip()
            else:
                if header:
                    assert one.splitlines()[0] == all_results.splitlines()[0]
                selected.extend(one.splitlines()[int(header):])
        if key != "chromatin":
            wanted = all_results.splitlines()[int(header or key == "regression"):]
            assert Counter(selected) == Counter(wanted), (key, "per-exercise coverage",
                (Counter(selected) - Counter(wanted)).most_common(2),
                (Counter(wanted) - Counter(selected)).most_common(2))

    if key == "nsclc":
        # Run the short, direct extension call that readers can paste into Python.
        snippet, = re.findall(r"```python\n(.*?)\n```", (folder / "README.md").read_text(), re.S)
        assert run(folder, python, "-I", "-c", snippet).splitlines() == [
            "2 6 1 0.833333", "4 4 1 0.625000", "7 2 1 0.312500"]
        observations = folder / "observations.csv"
        observations.write_text(observations.read_text().replace("8,T2,2,0,", "8,T2,1,0,"))
        changed = both()
        assert changed != all_results and "0.300000" in changed
        compare(key, changed, run(folder, sys.executable, "-B", "solve.py"), "changed censoring time")
        compare(key, changed, run(folder, "Rscript", "--vanilla", "solve.R"), "changed censoring time")
    elif key == "immune":
        path = folder / "hca.json"
        snapshot = json.loads(path.read_text())
        data = snapshot["summaries"]
        for edits in ({"catalog": "other"}, {"project": "other"}, {"summaries": []},
                      {"summaries": data + [data[0]]}, {"summaries": [dict(data[0], organ="lung"), *data[1:]]},
                      {"summaries": [dict(data[0], donorCount=data[0]["donorCount"] + 1), *data[1:]]}):
            path.write_text(json.dumps({**snapshot, **edits}))
            both("hca", fail=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("chapters", nargs="*", help="Optional chapter folders")
    parser.add_argument("--drafts", action="store_true", help="Include drafts that declare Python + Rust examples")
    parser.add_argument("--inspect", action="store_true", help="Only check coverage, sources and ZIP contents")
    args = parser.parse_args()
    projects = []
    for path in sorted(ROOT.glob("*/chapter.json")):
        chapter, meta = path.parent, json.loads(path.read_text())
        if chapter.is_symlink() or (meta["status"] != "published" and not args.drafts):
            continue
        if args.chapters and chapter.name not in args.chapters:
            continue
        if not {"examples", "practice"}.intersection(meta.get("resources", {})):
            continue
        if "Python + Rust" not in meta.get("exampleLanguages", []):
            print(f"{chapter.name} · no native Python extension listed")
            continue
        spec = ({"key": "clinical", "units": []} if chapter.name == "clinical_trial_data"
                else json.loads((chapter / "examples/reader.json").read_text()))
        projects.append((chapter, meta, spec))
    assert projects and set(args.chapters) <= {p.name for p, _, _ in projects}, "Choose a chapter with Python + Rust examples, using --drafts if needed"
    assert len(projects) == len({s["key"] for _, _, s in projects}), "Extension names must be unique"
    with tempfile.TemporaryDirectory(prefix="reviews examples ") as tmp:
        root = Path(tmp)
        os.environ.setdefault("CARGO_TARGET_DIR", str(root / "target"))
        for chapter, meta, spec in projects:
            work = root / chapter.name
            folder = unpack(chapter, meta, work / "extracted", spec)
            if args.inspect:
                continue
            python, binary = install(folder, work, spec["key"])
            check_exercises(folder, spec, python, binary)
            print(f"PASS {chapter.name} · installed wheel, standalone Rust, selection and reference checks", flush=True)


if __name__ == "__main__":
    main()
