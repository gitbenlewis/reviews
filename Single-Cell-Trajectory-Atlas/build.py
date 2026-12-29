"""Build the offline atlas from local tables and deterministic downloads."""
import argparse
import base64
import json
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
MODULES = ["core", "graphics", "home", "pancreas", "fates", "evidence", "library", "app"]
DOWNLOADS = [
    ("pdf/Trajectory-reference-guide.pdf", "Illustrated guide", "application/pdf"),
    ("data/Trajectory-evidence.zip", "Evidence tables", "application/zip"),
    ("data/Trajectory-examples.zip", "Python, R, Rust and Python + Rust", "application/zip"),
]


def load():
    return {p.stem: json.loads(p.read_text()) for p in sorted((ROOT / "data").glob("*.json"))}


def references(d):
    lines = ["# Evidence and sources", "",
             "Source numbers match the offline reader and the printable guide. The [input manifest](analysis/inputs.csv) records upstream files and SHA-256 values. [Analysis notes](analysis/README.md) describe local calculations.", ""]
    for item in d["sources"]:
        lines += [f'{item["id"]}. [{item["title"]}]({item["url"]}) · {item["kind"]}. {item["note"]}']
    return "\n".join(lines)+"\n"


def reader(d):
    download = []
    for path, name, mime in DOWNLOADS:
        target = ROOT / "output" / path
        raw = target.read_bytes()
        download.append({"name":name, "file":target.name, "mime":mime, "size":len(raw),
                         "data":base64.b64encode(raw).decode("ascii")})
    src = ROOT/"src"
    js = "\n".join((src / (part+".js")).read_text() for part in MODULES)
    records = json.dumps(dict(d, downloads=download), ensure_ascii=False, allow_nan=False, separators=(",",":"))
    return ((src/"index.html").read_text().replace("/*STYLE*/", (src/"style.css").read_text())
            .replace("/*JS*/", js).replace("/*RECORDS*/", records.replace("<", "\\u003c")))


def write(path, data, check):
    path = ROOT / path
    if check:
        if not path.is_file() or path.read_bytes() != data:
            raise SystemExit("Stale " + path.name)
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    from export import archives
    d = load()
    write("REFERENCES.md", references(d).encode(), check)
    for name, contents in archives(d):
        write("output/data/"+name,contents,check)
    write("index.html",atlas_examples.embed(reader(d), ROOT).encode(),check)
    print("Verified reader, source list and both archives." if check else "Built reader, sources and archives.")


if __name__ == "__main__":
    main()
