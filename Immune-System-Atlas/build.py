"""Build the offline edition and its two portable data archives with Python 3.10+."""

import argparse
import base64
import csv
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUTPUT = ROOT / "output" / "data"
EDITION = "2026-12-28"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def b64(blob):
    return base64.b64encode(blob).decode("ascii")


def load():
    core = read(DATA / "foundations.json")
    clinical = read(DATA / "applications.json")
    cases = read(DATA / "cases.json")
    studies = read(DATA / "studies" / "studies.json")
    outline = read(DATA / "map.json")
    sources = core["sources"] + clinical["sources"] + cases["sources"] + studies["sources"]
    for number, record in enumerate(sources, 1):
        record["number"] = number
    inputs = {}
    for file in sorted((ROOT / "examples/inputs").glob("*.csv")):
        with file.open(encoding="utf-8-sig", newline="") as stream:
            inputs[file.stem] = list(csv.DictReader(stream))
    return dict(parts=outline["parts"], reference=read(DATA / "reference.json"), chapters=core["chapters"] + clinical["chapters"],
                cases=cases["cases"], encounters=read(DATA / "encounters.json"),
                cells=read(DATA / "cells.json"), labs=read(DATA / "labs.json"),
                terms=sorted(core["terms"] + clinical["terms"], key=lambda t: t["term"].casefold()),
                sources=sources, studies=studies["studies"], observations=studies["observations"],
                structures=read(DATA / "structures.json"),
                exercises=read(ROOT / "examples" / "exercises.json"), inputs=inputs)


def validate(book):
    for key in ("chapters", "labs", "cases", "exercises"):
        ids = [r["id"] for r in book[key]]
        if ids != list(range(1, len(ids) + 1)):
            raise ValueError(f"Nonsequential or duplicate {key} identifiers")
    src = {r["id"] for r in book["sources"]}
    if len(src) != len(book["sources"]):
        raise ValueError("Source identifiers must be unique")
    icons = set(read(DATA / "map.json")["icons"])
    used = set()
    labs = {l["id"] for l in book["labs"]}
    chapters = {c["id"] for c in book["chapters"]}
    if len(chapters) != sum(len(p["topics"]) for p in book["parts"]):
        raise ValueError("Incomplete coverage of the chapter index")
    for ch in book["chapters"]:
        for paragraph in [*ch["sections"], ch["zoom"]]:
            if not paragraph["refs"]:
                raise ValueError(f"Missing sources in {ch['title']}")
            used.update(paragraph["refs"])
        for step in ch["figure"]["steps"]:
            if step["icon"] not in icons:
                raise ValueError(step)
        if ch["lab"] not in labs:
            raise ValueError(ch["lab"])
    for obj in [*book["cells"], *book["cases"], *book["labs"], *book["studies"], *book["observations"], *book["encounters"], *book["reference"]]:
        used.update(obj["refs"])
        if not set(obj.get("chapters", [])).issubset(chapters):
            raise ValueError(obj["title"])
    if used - src:
        raise ValueError(f"Missing source records {used-src}")
    if len({t["term"].casefold() for t in book["terms"]}) != len(book["terms"]):
        raise ValueError("Duplicate glossary terms")


def csv_data(rows):
    out = io.StringIO(newline="")
    writer = csv.DictWriter(out, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    for row in rows:
        writer.writerow({k: " | ".join(map(str, v)) if isinstance(v, list) else v for k, v in row.items()})
    return out.getvalue().encode("utf-8")


def archive(files):
    manifest = "".join(f"{hashlib.sha256(files[name]).hexdigest()}  {name}\n" for name in sorted(files))
    out = io.BytesIO()
    with ZipFile(out, "w") as zipfile:
        for name, content in sorted({**files, "SHA256SUMS": manifest.encode()}.items()):
            info = ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zipfile.writestr(info, content, compress_type=ZIP_DEFLATED, compresslevel=9)
    return out.getvalue()


def tables(book):
    result = {}
    for key in ("sources", "terms", "cells", "labs"):
        result[key+".csv"] = csv_data(book[key])
    result["chapters.csv"] = csv_data([
        dict(id=c["id"], part=(c["id"]-1)//6+1, title=c["title"], lead=c["lead"],
             summary=c["summary"], lab=c["lab"],
             refs=sorted({r for s in [*c["sections"], c["zoom"]] for r in s["refs"]}))
        for c in book["chapters"]])
    result["diagrams.csv"] = csv_data([
        dict(chapter=c["id"], title=c["figure"]["title"], step=i, label=step["label"],
             detail=step["detail"], caption=c["figure"]["caption"])
        for c in book["chapters"] for i, step in enumerate(c["figure"]["steps"], 1)])
    result["fictional-cases.csv"] = csv_data([
        {**c, "origin": "fictional"} for c in book["cases"]])
    result["observations.csv"] = csv_data(book["observations"])
    result["airway-stories.csv"] = csv_data([
        dict(case=e["id"], step=i, stage=row[0], timing=row[1], title=row[2],
             story=row[3], focus=row[4], refs=e["refs"])
        for e in book["encounters"] for i, row in enumerate(e["stages"], 1)])
    result["reference-cards.csv"] = csv_data([
        dict(title=t["title"], subject=r[0], observation=r[1], interpretation=r[2], refs=t["refs"])
        for t in book["reference"] for r in t["rows"]])
    result["studies.csv"] = csv_data([{k: v for k, v in s.items() if k != "rows"} for s in book["studies"]])
    for s in book["studies"]:
        result[f"study-{s['id']}.csv"] = csv_data([{"study": s["id"], **r} for r in s["rows"]])
    result["structures.csv"] = csv_data([
        dict(pdb=m["code"], resolution_angstrom=m["resolution"], chain=c["key"], label=c["label"],
             observed_alpha_carbons=c["count"], author_ranges=[p["first"]+"–"+p["last"] for p in c["segments"]],
             unobserved_author_numbers=c["missing"], source=m["url"])
        for m in book["structures"] for c in m["chains"]])
    return result


def make_archives(book):
    evidence = tables(book)
    evidence["README.md"] = (DATA / "dictionary.md").read_bytes()
    for name in ("README.md", "studies.json", "verify_hca.py"):
        evidence["studies/" + name] = (DATA / "studies" / name).read_bytes()
    directory = ROOT / "examples"
    examples = {n: (directory / n).read_bytes() for n in (
        "README.md", "immune_lab.R", "immune_lab.py", "exercises.json", "expected.tsv")}
    examples.update({"inputs/"+f.name: f.read_bytes() for f in sorted((directory / "inputs").glob("*.csv"))})
    examples.update(atlas_examples.files(ROOT, extra=("hca.json",)))
    for name in ("studies/studies.json", "studies/verify_hca.py"):
        examples[name] = evidence[name]
    products = {"Immune-System-evidence.zip": archive(evidence),
                "Immune-System-examples.zip": archive(examples)}
    products.update({n: v for n, v in evidence.items() if n.startswith("study-") and n.endswith(".csv")})
    products.update({n.split("/")[-1]: v for n, v in examples.items() if n.startswith("inputs/")})
    return products


def bibliography(book):
    lines = ["# Immune System Atlas references", "",
             "Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)", "",
             "Review date 28 December 2026. Numbers match the reader and guide. Entries identify the "
             "location used for a claim. A paper may appear more than once for different passages. "
             "Fictional cases and simulated examples are marked separately.", ""]
    for r in book["sources"]:
        lines.extend([f'{r["number"]}. [{r["title"]}]({r["url"]}) · {r["author"]} · {r["venue"]} '
                      f'({r["year"]}) · {r["kind"]}. {r["locator"]} · `{r["id"]}`'])
    return "\n".join(lines)+"\n"


def html(book, files):
    meta = read(ROOT / "chapter.json")
    cover = (ROOT.parent / "assets/covers" / meta["artwork"]).read_bytes()
    payload = dict(book, cover="data:image/webp;base64,"+b64(cover),
                   files={name: b64(value) for name, value in files.items()})
    src = ROOT / "src"
    script = "\n".join((src / name).read_text(encoding="utf-8")
                       for name in ["art.js", "reader.js", "labs.js"])
    code = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return ((src / "shell.html").read_text(encoding="utf-8")
            .replace("/* STYLES */", (src / "atlas.css").read_text(encoding="utf-8"))
            .replace("<!-- STATUS -->", "Local draft" if meta["status"] == "draft" else "Field guide")
            .replace("/* CODE */", script+"\nrender();")
            .replace("/* PAYLOAD */", code))


def build(check=False):
    book = load()
    validate(book)
    files = make_archives(book)
    targets = {ROOT / "index.html": atlas_examples.embed(html(book, files), ROOT).encode(),
               ROOT / "REFERENCES.md": bibliography(book).encode()}
    targets.update({OUTPUT / name: value for name, value in files.items() if name.endswith(".zip")})
    stale = []
    for file, content in targets.items():
        if file.is_file() and file.read_bytes() == content:
            continue
        if check:
            stale.append(str(file.relative_to(ROOT)))
        else:
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
    if stale:
        raise SystemExit("Stale outputs: " + ", ".join(stale))
    print("Reader and archives", "verified" if check else "built", "·", EDITION)
    print(", ".join(f"{len(book[k])} {k}" for k in ("chapters", "cases", "labs", "terms", "sources")))


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--check", action="store_true", help="Compare the reader and archives without writing")
    build(args.parse_args().check)
