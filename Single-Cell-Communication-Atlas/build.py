"""Assemble the offline chapter from reviewed summaries and local downloads."""
import argparse
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ("expression chat nichenet vignette context paired contrast assay multi spatial "
        "library lessons exercises sources").split()
MODULES = "core art home receptor chat niche compare paired multi spatial library app".split()
DOWNLOADS = (
    ("pdf/Communication-reference-guide.pdf", "Illustrated guide", "application/pdf"),
    ("data/Communication-evidence.zip", "Evidence tables", "application/zip"),
    ("data/Communication-examples.zip", "Python and R examples", "application/zip"),
)


def load():
    return {stem: json.loads((ROOT / "data" / (stem + ".json")).read_text(encoding="utf-8")) for stem in DATA}


def references(d):
    lines = ["# Sources and provenance", "",
             "Reviewed on 29 December 2026. Numbers match the reader. See the [input manifest](analysis/inputs.csv) "
             "and [calculation notes](analysis/README.md) for transformations and inclusion rules.", ""]
    for row in d["sources"]:
        lines.append(f'{row["id"]}. {row["author"]}. [{row["title"]}]({row["url"]}). {row["kind"]}. {row["note"]}')
    return "\n".join(lines) + "\n"


def assemble(d):
    downloads = []
    for name, title, kind in DOWNLOADS:
        path = ROOT / "output" / name
        contents = path.read_bytes()
        downloads.append(dict(file=path.name, name=title, mime=kind, size=len(contents),
                              data=base64.b64encode(contents).decode("ascii")))
    records = json.dumps(dict(d, downloads=downloads), separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    src = ROOT / "src"
    script = "\n".join((src / f"{s}.js").read_text(encoding="utf-8") for s in MODULES)
    return ((src / "index.html").read_text(encoding="utf-8")
            .replace("/*STYLE*/", (src / "style.css").read_text(encoding="utf-8"))
            .replace("/*JS*/", script).replace("/*RECORDS*/", records.replace("<", "\\u003c")))


def main():
    from export import archives
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check

    def write(path, contents):
        if check:
            if not path.is_file() or path.read_bytes() != contents:
                raise SystemExit(f"Stale {path.relative_to(ROOT)}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(contents)

    d = load()
    write(ROOT / "REFERENCES.md", references(d).encode())
    for name, contents in archives(d):
        write(ROOT / "output" / "data" / name, contents)
    write(ROOT / "index.html", assemble(d).encode())
    print("Verified reader, references and archives." if check else "Built communication atlas.")


if __name__ == "__main__":
    main()
