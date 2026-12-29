"""Build a self-contained reader and its companion files from reviewed, local inputs."""
import argparse
import base64
import csv
import io
import json
import math
from pathlib import Path
import zipfile

from build_guide import guide

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
TABLES = ("sources", "measurements", "teaching", "cases", "patterns", "studies", "exercises", "glossary")
SCRIPTS = ("app", "figures", "compare", "practice", "patterns", "evidence", "library", "routes")


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def load():
    data = {}
    for name in TABLES:
        for table, rows in json.loads(read(f"data/{name}.json")).items():
            if not rows or table in data:
                raise ValueError(f"Missing or duplicate table {table}")
            data[table] = rows
    validate(data)
    return data


def validate(data):
    ids = {k: {r["id"] for r in rows} for k, rows in data.items()}
    for k, rows in data.items():
        if len(ids[k]) != len(rows):
            raise ValueError(f"Duplicate ID in {k}")
        for row in rows:
            if row.keys() != rows[0].keys() or not row["id"] or None in row.values():
                raise ValueError(f"Incomplete {k} record")
            if k != "sources":
                refs = set(row["refs"].split())
                if not refs or refs - ids["sources"]:
                    raise ValueError(f"Unresolved citation for {row['id']}")
    if ids["questions"] & ids["steps"]:
        raise ValueError("Duplicate answer key across lessons and cases")
    for row in data["lessons"]:
        if row["next"] not in ids["lessons"] or not row["exampleRefs"] or set(row["exampleRefs"].split()) - ids["sources"]:
            raise ValueError(f"Unknown lesson reference {row['id']}")
    for table in ("questions", "steps"):
        for row in data[table]:
            if row["a"] == row["b"] or row["answer"] not in ("A", "B"):
                raise ValueError(f"Check choices {row['id']}")
    for table, field, target in [("questions", "lesson", "lessons"), ("cases", "lab", "labs"),
                                 ("steps", "caseId", "cases"), ("cases", "chapter", "lessons"),
                                 ("patterns", "lesson", "lessons"), ("calculations", "lab", "labs"),
                                 ("labs", "lesson", "lessons")]:
        for row in data[table]:
            if row[field] not in ids[target]:
                raise ValueError(f"Unresolved {field} from {row['id']}")
    for case in data["cases"]:
        steps = [r["step"] for r in data["steps"] if r["caseId"] == case["id"]]
        if not steps or steps != list(range(1, len(steps)+1)):
            raise ValueError(f"Check case order {case['id']}")
    for row in data["facts"]:
        if not row["unit"] or type(row["value"]) not in (float, int) or not math.isfinite(row["value"]):
            raise ValueError(f"Missing measurement or unit {row['id']}")
        if row["unit"] in {"patients", "people", "participants", "children", "infants", "recordings", "events", "event"}:
            if not isinstance(row["value"], int) or row["value"] < 0:
                raise ValueError(f"Invalid count {row['id']}")
        if row["unit"] == "%" and not 0 <= row["value"] <= 100:
            raise ValueError(f"Out of range percentage {row['id']}")
    facts = {r["id"]: r for r in data["facts"]}
    for lab in data["labs"]:
        inputs = set(lab["inputs"].split())
        tasks = [r for r in data["calculations"] if r["lab"] == lab["id"]]
        if not tasks or inputs - ids["facts"] or any(set(t["keys"].split()) - inputs for t in tasks):
            raise ValueError(f"Unresolved calculation input for {lab['id']}")
        for task in tasks:
            args = [facts[key] for key in task["keys"].split()]
            if len({r["unit"] for r in args}) != 1:
                raise ValueError(f"Check input units for {task['id']}")
            if task["op"] in ("pct", "share", "gap") and len({r["refs"] for r in args}) != 1:
                raise ValueError(f"Fraction spans separate reports for {task['id']}")
            if task["op"] in ("pct", "gap"):
                for a, b in zip(args[::2], args[1::2]):
                    if b["value"] <= 0 or not 0 <= a["value"] <= b["value"]:
                        raise ValueError(f"Invalid fraction for {task['id']}")
            if task["op"] == "share" and sum(r["value"] for r in args) <= 0:
                raise ValueError(f"Empty partition for {task['id']}")
            if task["op"] == "change" and args[0]["value"] <= 0:
                raise ValueError(f"Invalid baseline for {task['id']}")
            if task["op"] == "both" and len({r["value"] for r in args}) != 1:
                raise ValueError(f"Cannot infer overlap for {task['id']}")
    for row in data["sources"]:
        if not row["url"].startswith("https://") or not row["locator"]:
            raise ValueError(f"Incomplete reference {row['id']}")
        if row["correction"] and row["correction"] not in ids["sources"]:
            raise ValueError(f"Missing correction for {row['id']}")


def render(data, downloads):
    payload = dict(data, downloads={Path(k).name: base64.b64encode(v).decode("ascii")
                                    for k, v in downloads.items()})
    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    edition = "28 Dec 2026"
    if json.loads(read("chapter.json"))["status"] == "draft":
        edition = "Draft · " + edition
    return (read("src/index.html").replace("/*STYLE*/", read("src/style.css"))
            .replace("/*EDITION*/", edition)
            .replace("/*SCRIPT*/", "\n".join(read(f"src/{s}.js") for s in SCRIPTS))
            .replace("/*DATA*/", encoded)).encode()


def csv_bytes(rows):
    out = io.StringIO(newline="")
    writer = csv.DictWriter(out, fieldnames=rows[0].keys(), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue().encode("utf-8")


def archive(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, value in sorted(files.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, value, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buf.getvalue()


def references(data):
    numbers = {s["id"]: n for n, s in enumerate(data["sources"], 1)}
    lines = ["# DEE Atlas · Public references", "",
             "Reviewed through 28 December 2026. Numbers correspond to the reader and printable guide. "
             "Select a title to reach the original record. Study populations and analysis windows "
             "are described in the accompanying evidence tables.", ""]
    for i, s in enumerate(data["sources"], 1):
        update = s["correction"]
        suffix = f" Correction [{numbers[update]}]." if update else ""
        lines.append(f"{i}. {s['author']} ({s['year']}). [{s['title']}]({s['url']}). "
                     f"{s['venue']}. {s['kind']}. {s['locator']}.{suffix}")
    return ("\n".join(lines)+"\n").encode()


def build():
    data = load()
    tables = {name + ".csv": csv_bytes(rows) for name, rows in data.items()}
    dictionary = read("data/dictionary.md").encode()
    files = {"REFERENCES.md": references(data)}
    evidence = {**tables, **files, "dictionary.md": dictionary}
    example_files = {"data/"+k+".csv": tables[k+".csv"] for k in ("facts", "sources", "labs", "calculations")}
    example_files["data/dictionary.md"] = dictionary
    files.update({"examples/"+name: value for name, value in example_files.items()})
    for stem in ["common"]+[lab["id"] for lab in data["labs"]]:
        for ext in (".py", ".R"):
            example_files[stem+ext] = read("examples/"+stem+ext).encode()
    example_files.update(atlas_examples.files(ROOT))
    example_files["README.md"] = read("examples/README.md").encode()
    downloads = {
        "output/data/DEE-evidence.zip": archive(evidence),
        "output/data/DEE-examples.zip": archive(example_files),
        "output/pdf/DEE-reference-guide.pdf": guide(data),
    }
    files.update(downloads)
    files["index.html"] = atlas_examples.embed(render(data, {**downloads, **tables}), ROOT)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare rebuilt bytes without writing")
    check = parser.parse_args().check
    for name, content in build().items():
        target = ROOT / name
        if check:
            if not target.exists() or target.read_bytes() != content:
                raise SystemExit(f"Rebuild {name}")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        print("Verified" if check else "Built", name, len(content), "bytes")


if __name__ == "__main__":
    main()
