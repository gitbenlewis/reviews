"""Assemble the offline teaching reader and deterministic, explicitly scoped archives."""
import argparse
import base64
import csv
import io
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "scripts"))
import atlas_examples

TABLES = ("studies", "results", "assays", "draws", "events")
RECORDS = ("units", "lessons", "labs", "cases", "teaching", "glossary", "exercises")
REFS = ("sources", "trials_sources")
SCRIPTS = ("common", "figures", "labs", "app")
ARCHIVE_FILES = (
    *(f"data/{key}.csv" for key in TABLES),
    *(f"data/{key}.json" for key in (*REFS, "teaching", "exercises")),
    "data/dictionary.md", "methods/search.md", "methods/trials.md",
)
EXAMPLES = ("README.md", "reader.json", "solve.py", "solve.R", "inputs.csv", "expected.tsv")


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def data():
    d = {k: json.loads(read(f"data/{k}.json")) for k in (*RECORDS, *REFS)}
    d["sources"].extend(d.pop("trials_sources"))
    for key in TABLES:
        d[key] = list(csv.DictReader(io.StringIO(read(f"data/{key}.csv"))))
    return d


def archive(entries):
    stream = io.BytesIO()
    with ZipFile(stream, "w", compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name, buf in sorted(entries.items()):
            info = ZipInfo(name, (2026, 12, 29, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, buf, compress_type=ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def packages():
    examples = atlas_examples.files(ROOT, extra=EXAMPLES)
    for name in ("draws.csv", "events.csv"):
        examples[name] = (ROOT / "data" / name).read_bytes()
    evidence = {name: (ROOT / name).read_bytes() for name in ARCHIVE_FILES}
    return {"examples": archive(examples), "evidence": archive(evidence)}


def reader(downloads):
    html = read("src/shell.html")
    payload = json.dumps(data(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    bundle = {k: base64.b64encode(v).decode("ascii") for k, v in downloads.items()}
    slots = {"STYLE": read("src/style.css"), "RECORDS": payload,
             "SCRIPTS": "\n".join(read(f"src/{name}.js") for name in SCRIPTS),
             "BUNDLE": json.dumps(bundle)}
    for k, v in slots.items():
        html = html.replace(f"<!--{k}-->", v)
    return atlas_examples.embed(html, ROOT)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--print-input", action="store_true", help="Provide the reader to the PDF renderer.")
    args = parser.parse_args()
    if args.print_input:
        sys.stdout.buffer.write(reader({}).encode())
        return
    meta = json.loads(read("chapter.json"))
    downloads = packages()
    paths = {k: ROOT / name for k, name in meta["resources"].items()}
    outputs = {paths[k]: blob for k, blob in downloads.items()}
    if not paths["guide"].is_file():
        raise SystemExit("Run node build_guide.cjs before building the standalone reader.")
    downloads["guide"] = paths["guide"].read_bytes()
    outputs[paths["offline"]] = reader(downloads).encode()
    for file, content in outputs.items():
        if args.check:
            if not file.is_file() or file.read_bytes() != content:
                raise SystemExit(f"Out of date: {file.relative_to(ROOT)}")
        else:
            file.parent.mkdir(exist_ok=True, parents=True)
            file.write_bytes(content)
        print("Verified" if args.check else "Built", file.relative_to(ROOT), len(content), "bytes")


if __name__ == "__main__":
    main()
