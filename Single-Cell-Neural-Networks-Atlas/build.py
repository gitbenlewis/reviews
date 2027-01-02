"""Assemble the portable reader, bibliographic index and downloads without network access."""
import argparse
import base64
import html
import json
from pathlib import Path
import subprocess
import sys

from export import ROOT, SCRIPTS, archives, citations, load

MODULES = "core figures overview targets models analysis count compare library app".split()
META = json.loads((ROOT/"chapter.json").read_text(encoding="utf-8"))


def references(d):
    rows = ["# Sources and provenance", "",
            "Benjamin Lewis · Neural networks for single-cell analysis · Literature through 31 December 2026",
            "", "See [access, evidence types and search scope](data/README.md) and the [analysis protocol](analysis/README.md). "
            "The [Python package inventory](data/packages.json) links each version to its distribution metadata.", ""]
    parent = None
    titles = {r["id"]: r.get("name") or r.get("title") for r in d["models"]+d["comparisons"]}
    for s in citations(d):
        name = "Review and analysis" if s["owner"]=="review" else titles[s["section"]]
        if parent!=name:
            rows += [f"## {name}", ""]
            parent = name
        rows += [f"**{s['id']}** · [{s['title']}]({s['url']}) · {s['status']}", "",
                 f"{s['locator']}. {s['support']}".replace(".. ", ". "), ""]
    return "\n".join(rows).encode("utf-8")


def assemble(d,files):
    downloads = []
    for code,title in (("guide","Reference guide"),("evidence","Evidence tables"),("examples","Python examples")):
        path = META["resources"][code]
        contents = files[path]
        downloads.append(dict(key=code,name=title,file=Path(path).name,size=len(contents),
                              mime="application/pdf" if code=="guide" else "application/zip",
                              data=base64.b64encode(contents).decode("ascii")))
    records = json.dumps(dict(d,downloads=downloads),ensure_ascii=False,allow_nan=False,separators=(",",":"))
    src = ROOT/"src"
    template = (src/"index.html").read_text(encoding="utf-8")
    script = "\n".join((src/f"{s}.js").read_text(encoding="utf-8") for s in MODULES)
    return (template.replace("{{TITLE}}",html.escape(META["title"]))
            .replace("{{SUMMARY}}",html.escape(META["summary"]))
            .replace("/*STYLE*/",(src/"style.css").read_text(encoding="utf-8"))
            .replace("/*JS*/",script)
            .replace("/*RECORDS*/",records.replace("<","\\u003c")).encode("utf-8"))


def build(d):
    expected = b"".join(subprocess.check_output([sys.executable,"-B",str(ROOT/"examples"/name)])
                        for name in SCRIPTS)
    files = archives(d, expected)
    files["examples/expected.txt"] = expected
    files["REFERENCES.md"] = references(d)
    pdf = META["resources"]["guide"]
    files["index.html"] = assemble(d,{**files,pdf:(ROOT/pdf).read_bytes()})
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args = parser.parse_args()
    changed = []
    for rel,content in build(load()).items():
        path = ROOT/rel
        if not path.exists() or path.read_bytes()!=content:
            changed.append(rel)
            if not args.check:
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(content)
    if changed and args.check:
        raise SystemExit("Rebuild changed outputs: "+", ".join(changed))
    print("Wrote "+", ".join(changed) if changed else "All generated files agree.")
