"""Build the GRN Atlas from the reviewed local records. The build never needs a server."""
import argparse
import base64
import csv
import io
import json
from pathlib import Path
import zipfile

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
SCRIPTS = ("core", "art", "overview", "oracle", "biology", "cases", "methods", "library", "app")
TABLES = ("sources", "sections", "cases", "lessons", "methods", "exercises", "glossary", "evidence",
          "nodes", "edges", "runs", "datasets", "p53", "decay", "binding", "sustained", "erythroid", "workflows", "walkthrough")
DATA = ("oracle", "interferon", "bulk", "benchmark", "simulation")
DOWNLOADS = (
    ("pdf/GRN-reference-guide.pdf", "Illustrated guide", "CellOracle, seven learning paths, cases, the method selector, exercises with answers and a linked source register."),
    ("data/GRN-evidence.zip", "Evidence tables", "Original summaries, fitted coefficients, network tables, time courses, matched rankings, references and field definitions."),
    ("data/GRN-examples.zip", "Analysis examples", "Python, R, Rust and Python + Rust for twelve exercises. A separate Python walkthrough fits CellOracle models. Rust checks the exported summaries."),
)
EXAMPLES = ("README.md", "answers.py", "answers.R", "expected.txt", "celloracle_walkthrough.py",
            "celloracle-inputs.csv", "celloracle-versions.txt")


def load():
    return {key: json.loads((ROOT / "data" / (key+".json")).read_text(encoding="utf-8"))
            for key in TABLES + DATA}


def check(d):
    ids = {}
    for name in TABLES:
        rows = d[name]
        if not rows or any(set(r) != set(rows[0]) for r in rows):
            raise ValueError(f"Check fields in {name}")
        if "id" in rows[0]:
            ids[name] = {r["id"] for r in rows}
            if len(ids[name]) != len(rows) or not all(ids[name]):
                raise ValueError(f"Missing or repeated key in {name}")
    for i, src in enumerate(d["sources"], 1):
        if i != src["id"] or not src["url"].startswith("https://") or not src["locator"]:
            raise ValueError(f"Check source {i}")
    for name in TABLES + DATA:
        if name in ("sources", "sections"):
            continue
        rows = d[name] if name in TABLES else [d[name]]
        for r in rows:
            if not r.get("refs") or set(r["refs"]) - ids["sources"]:
                raise ValueError(f"Missing reference in {name}")
            for key, targets in (("lesson", "lessons"), ("lab", "exercises"), ("exercise", "exercises")):
                if key in r and r[key] not in ids[targets]:
                    raise ValueError(f"Bad {key} in {name}")
            if "options" in r and not 0 <= r["answer"] < len(r["options"]):
                raise ValueError("Missing answer for "+r["id"])
    for r in d["edges"]:
        if {r["source"], r["target"]} - ids["nodes"]:
            raise ValueError("Unknown node for "+r["id"])


def render(d, files, scripts=SCRIPTS):
    src = ROOT / "src"
    html = (src / "index.html").read_text(encoding="utf-8")
    status = json.loads((ROOT / "chapter.json").read_text())["status"]
    downloads = []
    for file, name, desc in DOWNLOADS:
        if file in files:
            kind = Path(file).suffix[1:]
            downloads.append(dict(name=name, description=desc, file=Path(file).name, type=kind.upper(),
                                  mime="application/"+kind, size=len(files[file]),
                                  bytes=base64.b64encode(files[file]).decode("ascii")))
    payload = json.dumps(dict(d, files=downloads), ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    substitutions = {"__CSS__": (src / "style.css").read_text(encoding="utf-8"),
                     "__STATUS__": "Local draft" if status == "draft" else "Educational review",
                     "__DATA__": payload.replace("<", r"\u003c"),
                     "__APP__": "\n".join((src / f"{s}.js").read_text(encoding="utf-8") for s in scripts)}
    for label, content in substitutions.items():
        if html.count(label) != 1:
            raise ValueError("Template mismatch for " + label)
        html = html.replace(label, content)
    return html.encode("utf-8")


def csv_bytes(rows):
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    for r in rows:
        writer.writerow({k: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
                         if isinstance(v, (list, dict)) else v for k, v in r.items()})
    return output.getvalue().encode("utf-8")


def bundle(files):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as z:
        for name, content in sorted(files.items()):
            item = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            z.writestr(item, content, compress_type=zipfile.ZIP_DEFLATED)
    return output.getvalue()


def references(sources):
    lines = ["# Gene regulatory networks | Source register", "",
             "Reviewed 28 December 2026. Numbers match the reader, datasets and printable guide. "
             "Several sources may describe the same experiment. An analysis of the supplied data is distinct from a published estimate.", ""]
    for s in sources:
        lines += [f"{s['id']}. [{s['title']}]({s['url']}) · {s['author']} · {s['venue']}, {s['year']}. "
                  f"{s['locator']}. {s['note']}", ""]
    return "\n".join(lines).encode("utf-8")


def outputs():
    from build_guide import guide
    from export import tables, exercise_inputs

    data = load()
    check(data)
    refs = references(data["sources"])
    evidence = {name+".csv": csv_bytes(rows) for name, rows in tables(data).items()}
    evidence.update({"REFERENCES.md": refs, "inputs.csv": (ROOT / "analysis" / "inputs.csv").read_bytes(),
                      "dictionary.md": (ROOT / "data" / "dictionary.md").read_bytes()})
    inputs = {name+".csv": csv_bytes(rows) for name, rows in exercise_inputs(data).items()}
    examples = {name: (ROOT / "examples" / name).read_bytes() for name in EXAMPLES}
    examples.update(atlas_examples.files(ROOT, extra=("rust/src/oracle.rs",)))
    for name in ("data/oracle.json", "data/simulation.json"):
        examples[name] = (ROOT / name).read_bytes()
    examples.update(inputs)
    examples["REFERENCES.md"] = refs
    files = {DOWNLOADS[0][0]: guide(data), DOWNLOADS[1][0]: bundle(evidence), DOWNLOADS[2][0]: bundle(examples)}
    return {"index.html": atlas_examples.embed(render(data, files), ROOT), "REFERENCES.md": refs,
            **{"output/"+path: buf for path, buf in files.items()},
            **{"examples/"+path: buf for path, buf in inputs.items()}}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true", help="Compare the generated files without changing the checkout")
    args = cli.parse_args()
    generated = outputs()
    changes = []
    for filename, body in generated.items():
        path = ROOT / filename
        if not path.exists() or path.read_bytes() != body:
            changes.append(filename)
            if not args.check:
                path.parent.mkdir(exist_ok=True, parents=True)
                path.write_bytes(body)
    if args.check and changes:
        raise SystemExit("Missing or stale products: " + ", ".join(changes))
    print(f"{len(generated)} products verified. {len(changes)} written.")
