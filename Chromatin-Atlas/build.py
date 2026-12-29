"""Build or verify the offline Chromatin Atlas. Only the named public inputs are read."""

import argparse
import base64
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path

from build_guide import make_guide
from tables import csv_bytes, data_tables, reference_tables

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
GUIDE = "output/pdf/Chromatin-reference-guide.pdf"
EXAMPLES = "output/data/Chromatin-examples.zip"
EVIDENCE = "output/data/Chromatin-evidence.zip"
DATA = (
    "guide", "lessons", "assays", "structure", "formats", "chemistries", "histones", "sites",
    "locus", "contacts", "wgbs", "files", "sources", "examples/reported", "exercises", "cases",
)
SCRIPTS = ("metrics", "app", "home", "course", "locus", "histones", "methylation",
           "structure", "library", "navigation")
LAB_INPUTS = ("region", "files", "experiments", "libraries", "qc", "reported", "peaks", "loops",
              "domains", "wgbs", "proteins", "sites", "modifications", "published-histones")


def load_data():
    return {Path(name).name: json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf-8"))
            for name in DATA}


def zip_bytes(members):
    hashes = "".join(f"{hashlib.sha256(members[k]).hexdigest()}  {k}\n" for k in sorted(members))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as archive:
        for name, content in sorted({**members, "SHA256SUMS.txt": hashes.encode()}.items()):
            item = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buf.getvalue()


def archives(data):
    tables = data_tables(data)
    sources = data["sources"]
    common = {
        "dictionary.md": (ROOT / "data/dictionary.md").read_bytes(),
        "sources.csv": csv_bytes(list(sources[0]), (row.values() for row in sources)),
        "exercises.csv": csv_bytes(
            ["exercise", "title", "index", "field", "decimals", "unit", "method", "sources"],
            ([lab["id"], lab["title"], i, field["label"], field["decimals"], field["unit"].strip(),
              lab["method"], " | ".join(lab["sources"])]
             for lab in data["exercises"] for i, field in enumerate(lab["fields"], 1))),
    }
    examples = {name: (ROOT / "examples" / name).read_bytes() for name in ("README.md", "analyze.py", "analyze.R")}
    examples.update(atlas_examples.files(ROOT))
    examples.update({"data/" + name + ".csv": tables[name + ".csv"] for name in LAB_INPUTS})
    evidence = {"data/" + name: content for name, content in {**tables, **reference_tables(data)}.items()}
    return zip_bytes({**common, **examples}), zip_bytes({**common, **evidence})


def bibliography(data):
    lines = [
        "# Chromatin Atlas references",
        "",
        "Public evidence reviewed through 28 December 2026. Numbers match the offline reader and reference "
        "guide. A source record can be opened directly with the fragment `#source-N` in the local reader. "
        "Releases and live documentation may change. See the [data dictionary](data/dictionary.md) "
        "for attribution and transformations.",
        "",
    ]
    for s in data["sources"]:
        title = s["title"].replace("[", r"\[").replace("]", r"\]")
        info = " · ".join(filter(None, (s["by"], s["venue"], s["year"], s["type"])))
        doi = f" [DOI](https://doi.org/{s['doi']})" if s["doi"] else ""
        lines.extend([f"### {s['number']} · {s['id']}", "", f"[{title}]({s['url']}){doi}", "",
                      info, "", s["locator"], ""])
        if s["related"]:
            related = next(v for v in data["sources"] if v["id"] == s["related"])
            lines.extend([f"Related {related['type'].lower()} · [{related['number']}]({related['url']})", ""])
    return ("\n".join(lines).rstrip() + "\n").encode()


def asset(name, content, media_type):
    return {"name": Path(name).name, "type": media_type, "bytes": len(content),
            "content": base64.b64encode(content).decode("ascii")}


def render(data, assets):
    src = ROOT / "src"

    def inline(value):
        return json.dumps(value, separators=(",", ":"), ensure_ascii=False, allow_nan=False).replace("<", r"\u003c")

    payloads = {
        "CSS": (src / "style.css").read_text(encoding="utf-8"),
        "DATA": inline(data),
        "ASSETS": inline(assets),
        "SCRIPT": "\n".join((src / (name + ".js")).read_text(encoding="utf-8") for name in SCRIPTS),
    }
    template = (src / "index.html").read_text(encoding="utf-8")
    return re.sub(r"\{\{([A-Z]+)\}\}", lambda m: payloads[m[1]], template).encode()


def outputs():
    data = load_data()
    art = (ROOT / "src/nucleosome.webp").read_bytes()
    examples, evidence = archives(data)
    guide = make_guide(data, art, examples)
    assets = {"examples": asset(EXAMPLES, examples, "application/zip"),
              "evidence": asset(EVIDENCE, evidence, "application/zip"),
              "pdf": asset(GUIDE, guide, "application/pdf"),
              "molecule": asset("nucleosome.webp", art, "image/webp")}
    return {EXAMPLES: examples, EVIDENCE: evidence, GUIDE: guide,
            "REFERENCES.md": bibliography(data), "index.html": atlas_examples.embed(render(data, assets), ROOT)}


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--check", action="store_true", help="Compare all generated artifacts without writing")
    check = args.parse_args().check
    changed = []
    for name, content in outputs().items():
        path = ROOT / name
        if not path.exists() or path.read_bytes() != content:
            changed.append(name)
            if not check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(content)
        print(f"{name} · {len(content):,} bytes")
    if check and changed:
        raise SystemExit("Missing or stale artifacts: " + ", ".join(changed))
    print("Local build matches." if check else f"Built locally. {len(changed)} files updated.")


if __name__ == "__main__":
    main()
