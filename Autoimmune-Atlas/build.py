"""Build a portable atlas from local evidence and source files."""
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
STAMP = (2026, 12, 29, 0, 0, 0)


def archive(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as bundle:
        for name, body in sorted(files.items()):
            item = zipfile.ZipInfo(name, STAMP)
            item.external_attr = 0o100644 << 16
            item.create_system = 3
            bundle.writestr(item, body, compress_type=zipfile.ZIP_DEFLATED)
    return buf.getvalue()


def csv_bytes(rows):
    out = io.StringIO()
    columns = list(dict.fromkeys(k for row in rows for k in row))
    writer = csv.DictWriter(out, fieldnames=columns, lineterminator="\n")
    writer.writeheader()
    for row in rows:
        writer.writerow({k: json.dumps(v, ensure_ascii=False) if isinstance(v, (list, dict)) else v
                         for k, v in row.items()})
    return out.getvalue().encode()


def content():
    data = {p.stem: json.loads(p.read_text()) for p in sorted((ROOT / "data").rglob("*.json"))}
    data["chapter"] = json.loads((ROOT / "chapter.json").read_text())
    return data


def tables(data):
    yield from ((name, rows) for name, rows in data.items() if isinstance(rows, list))
    yield "directory", (dict(row, groupName=data["portfolio"]["groups"][row["group"] - 1],
                             scope=row.get("category", "Profile"))
                        for row in data["portfolio"]["terms"])
    yield "bins", [dict(x=x, y=y, cells=n, source="joint") for x, y, n in data["synovium"]["grid"]]
    yield "origins", [dict(origin=k, cells=v, source="joint") for k, v in data["synovium"]["sources"].items()]


def build(check=False):
    def output(name, body):
        path = ROOT / name
        if check:
            if not path.is_file() or path.read_bytes() != body:
                raise SystemExit(f"Stale output: {name}")
        else:
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(body)

    data = content()
    refs = []
    notes = ["# Autoimmune diseases · References", "",
             "Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)", "",
             "Public sources reviewed through 29 December 2026. Use the study population and analysis specified in the reader. Correction links accompany the original records.", ""]
    for n, (key, row) in enumerate(data["sources"].items(), 1):
        refs.append(dict(number=n, key=key, **row))
        correction = f' [Correction]({row["correction"]})' if row.get("correction") else ""
        notes.append(f'{n}. [{row["title"]}]({row["url"]}) · {row["by"]} · {row["date"]}. {row["where"]}{correction}')
    bibliography = ("\n".join(notes) + "\n").encode()
    output("REFERENCES.md", bibliography)
    downloads = {}
    csvs = {name: csv_bytes(list(rows)) for name, rows in tables(data)}
    inputs = {k for x in data["exercises"] for k in x["input"].split()}
    examples = {}
    for name in sorted(inputs):
        examples[f"inputs/{name}.csv"] = csvs[name]
        output(f"examples/inputs/{name}.csv", csvs[name])
    for x in data["exercises"]:
        key = f'E{x["id"]:02}'
        for ext in ("py", "R"):
            fname = key + "." + ext
            examples[fname] = (ROOT / "examples" / fname).read_bytes()
        expected = key + ".txt"
        examples[expected] = (ROOT / "examples" / expected).read_bytes()
        x["expected"] = examples[expected].decode()
    notes = {"sources.csv": csv_bytes(refs), "REFERENCES.md": bibliography,
             "dictionary.md": (ROOT / "data/dictionary.md").read_bytes()}
    examples["README.md"] = (ROOT / "examples/README.md").read_bytes()
    examples.update(atlas_examples.files(ROOT))
    downloads["examples"] = archive({**examples, **notes})
    downloads["evidence"] = archive({**{name + ".csv": body for name, body in csvs.items()}, **notes})
    for key, body in downloads.items():
        output(f"output/data/Autoimmune-{key}.zip", body)
    data["downloads"] = {key: base64.b64encode(body).decode() for key, body in downloads.items()}
    src = ROOT / "src"
    html = (src / "reader.html").read_text()
    code = "\n".join((src / name).read_text() for name in ("plates.js", "anatomy.js", "cases.js", "app.js", "learn.js", "directory.js", "investigate.js", "library.js"))
    html = html.replace("/* CSS */", (src / "reader.css").read_text()).replace("/* CODE */", code + "\nrender();")
    # Escape '<' inside JSON so even source titles cannot end a script element.
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    output("index.html", atlas_examples.embed(html.replace("/* DATA */", payload), ROOT).encode())
    print("Verified" if check else "Built", data["chapter"]["title"], "·", len(refs), "sources")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    build(parser.parse_args().check)
