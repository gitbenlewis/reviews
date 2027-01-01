"""Build the static reader, evidence tables, examples and guide from reviewed local sources."""
import argparse
import base64
import csv
import io
import json
import zipfile
from pathlib import Path

from illustration import brain, cell_plate

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
TABLES = ("sources", "programs", "studies", "outcomes", "decisions", "timeline", "lessons", "glossary", "exercises")
SCRIPTS = ("views", "cases", "studies", "library", "app")
DOWNLOADS = (
    ("pdf/PD-cell-reference-guide.pdf", "Reference guide", "Illustrated review, both cases, study profiles, analyses and linked references."),
    ("data/PD-cell-evidence.zip", "Evidence tables", "CSV files, field definitions and a numbered source list. Includes study identifiers, populations, visit windows and decisions."),
    ("data/PD-cell-examples.zip", "Worked analyses", "Python, R, Rust and Python + Rust with published inputs, source notes and expected results."),
)


def load_data() -> dict:
    return {name: json.loads((ROOT / "data" / f"{name}.json").read_text(encoding="utf-8")) for name in TABLES}


def validate(data: dict) -> None:
    keys = {}
    for table, rows in data.items():
        if not rows:
            raise ValueError(f"No records in {table}")
        if any(set(row) != set(rows[0]) for row in rows):
            raise ValueError(f"Inconsistent fields in {table}")
        if "id" in rows[0]:
            keys[table] = {r["id"] for r in rows}
            if len(keys[table]) != len(rows) or "" in keys[table]:
                raise ValueError(f"Missing or duplicate identifier in {table}")
    for table, rows in data.items():
        for row in rows:
            if table != "sources" and (not row["refs"] or set(row["refs"]) - keys["sources"]):
                raise ValueError(f"Unresolved citation in {table}")
            if "lesson" in row and row["lesson"] not in keys["lessons"]:
                raise ValueError(f"Unknown lesson in {table}")
    for i, r in enumerate(data["sources"], 1):
        if r["number"] != i or not r["url"].startswith("https://") or not r["locator"]:
            raise ValueError(f"Invalid public source {r['id']}")
    for p in data["programs"]:
        if set(p["studies"]) != {s["id"] for s in data["studies"] if s["program"] == p["id"]}:
            raise ValueError(f"Inconsistent study links for {p['name']}")
    for r in data["lessons"]:
        if r["lab"] and r["lab"] not in keys["exercises"]:
            raise ValueError(f"Missing exercise for {r['id']}")
    for e in data["exercises"]:
        if set(e["input"]) - keys["outcomes"] or not e["result"] or not e["reason"]:
            raise ValueError(f"Missing source input or interpretation for {e['id']}")
    for m in data["outcomes"]:
        n = m["denominator"]
        if m["study"] not in keys["studies"] | {"quality"} or not m["unit"] or m["value"] is None:
            raise ValueError(f"Incomplete outcome {m['id']}")
        if m["unit"] in ("person", "people") and (not n or not 0 <= m["value"] <= n):
            raise ValueError(f"Invalid participant count for {m['id']}")


def csv_bytes(rows: list) -> bytes:
    out = io.StringIO(newline="")
    fields = list(rows[0])
    writer = csv.DictWriter(out, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    for row in rows:
        flat = {}
        for k, v in row.items():
            if k == "visual":
                v = json.dumps(v, ensure_ascii=False)
            elif isinstance(v, list):
                v = " ".join(v)
            flat[k] = v
        writer.writerow(flat)
    return out.getvalue().encode("utf-8")


def archive(entries: dict[str, bytes]) -> bytes:
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as bundle:
        for filename, payload in sorted(entries.items()):
            item = zipfile.ZipInfo(filename, (2026, 12, 28, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            bundle.writestr(item, payload, compress_type=zipfile.ZIP_DEFLATED)
    return out.getvalue()


def references(sources: list) -> bytes:
    lines = ["# Parkinson’s cell therapy atlas | Public sources", "",
             "Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)", "",
             "Reviewed 28 December 2026. Numbers match the reader and guide. Some titles are shortened. Registry dates refer to the version shown.", ""]
    for s in sources:
        lines.extend([f"{s['number']}. [{s['title']}]({s['url']}) · {s['by']} · {s['date']} · {s['kind']}. "
                      f"{s['locator']}. {s['note']}", ""])
    return "\n".join(lines).encode("utf-8")


def reader(data: dict, files: dict[str, bytes]) -> bytes:
    src = ROOT / "src"
    html = (src / "index.html").read_text(encoding="utf-8")
    downloads = []
    for path, title, description in DOWNLOADS:
        if path not in files:
            continue
        suffix = Path(path).suffix[1:]
        downloads.append(dict(name=title, detail=description, type=suffix.upper(), file=Path(path).name,
                              mime=f"application/{suffix}", content=base64.b64encode(files[path]).decode("ascii")))
    payload = json.dumps(dict(data, files=downloads), ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    replacements = {
        "__STYLES__": (src / "style.css").read_text(encoding="utf-8"),
        "__BRAIN__": brain(),
        "__CELLS__": cell_plate(),
        "__DATA__": payload.replace("<", r"\u003c"),
        "__SCRIPTS__": "\n".join((src / f"{name}.js").read_text(encoding="utf-8") for name in SCRIPTS),
    }
    for token, text in replacements.items():
        if html.count(token) != 1:
            raise ValueError(f"Expected one template marker {token}")
        html = html.replace(token, text)
    return html.encode("utf-8")


def outputs() -> dict[str, bytes]:
    from build_guide import guide
    data = load_data()
    validate(data)
    refs = references(data["sources"])
    tables = {f"{name}.csv": csv_bytes(rows) for name, rows in data.items()}
    evidence = {**tables, "dictionary.md": (ROOT / "data/dictionary.md").read_bytes(), "REFERENCES.md": refs}
    examples = {name: (ROOT / "examples" / name).read_bytes()
                for name in ("README.md", "exercises.py", "exercises.R", "expected.txt")}
    examples.update(atlas_examples.files(ROOT))
    examples.update({f"{name}.csv": tables[f"{name}.csv"] for name in ("outcomes", "decisions", "studies", "exercises", "sources")})
    files = {DOWNLOADS[0][0]: guide(data), DOWNLOADS[1][0]: archive(evidence), DOWNLOADS[2][0]: archive(examples)}
    return {"index.html": atlas_examples.embed(reader(data, files), ROOT), "REFERENCES.md": refs,
            **{f"output/{k}": v for k, v in files.items()},
            **{f"examples/{k}": v for k, v in examples.items() if k.endswith(".csv")}}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare generated outputs without writing")
    args = parser.parse_args()
    products = outputs()
    stale = []
    for name, expected in products.items():
        file = ROOT / name
        if args.check:
            if not file.exists() or file.read_bytes() != expected:
                stale.append(name)
        else:
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(expected)
    if stale:
        raise SystemExit("Stale or missing outputs: " + ", ".join(stale))
    print(f"{'Verified' if args.check else 'Built'} {len(products)} outputs.")


if __name__ == "__main__":
    main()
