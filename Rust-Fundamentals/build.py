"""Regenerate the Rust chapter, including both offline downloads."""

import argparse
import json
from pathlib import Path

from src.bundle import archive
from src.guide import guide
from src.markup import NUMBERS
from src.reader import html
from src.review import DATE, ROOT
from src.sources import SOURCES, url


def sources() -> str:
    links = "\n".join(f"{n}. [{SOURCES[key][0]}]({url(key)})" for key, n in NUMBERS.items())
    return f"""# Rust fundamentals · source index

Benjamin Lewis · {DATE}

The numbering matches the reader and PDF. The Rust Book explains the idioms, the Reference describes language rules, and the library and tool documentation specify the APIs. The online documents can change. The worked examples were checked with rustc and Cargo 1.101.0 on Apple silicon macOS. The edition comparison holds the compiler fixed.

## Worked material

The tab-separated manifests, byte counts, rounding comparison and erroneous programs are synthetic examples. The decimal units and error order are conventions of [manifest-tools](examples/README.md). The [source package](examples/rust/) includes the strict loop, the fallible fold and a deliberately lossy iterator. The [output records](src/results.json) come from running those programs. The trace replays successive prefixes and preserves large integer values as decimal text.

The donor illustration applies the formulas in the linked NSCLC Atlas source to two constructed count pairs. The counts are independent of that atlas’s data. The package does not install or run its Python binding.

## Primary documentation and code

{links}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare generated outputs without writing")
    parser.add_argument("--layout", action="store_true", help="show the printable page positions")
    args = parser.parse_args()
    meta = json.loads((ROOT / "chapter.json").read_text())
    resources = meta["resources"]
    bundle = archive()
    pdf = guide(report=args.layout)
    files = {
        Path(resources["examples"]): bundle,
        Path(resources["guide"]): pdf,
        Path("SOURCES.md"): sources().encode(),
        Path(meta["entry"]): html(pdf, bundle).encode(),
    }
    stale = []
    for rel, data in files.items():
        dest = ROOT / rel
        if not dest.is_file() or data != dest.read_bytes():
            if args.check:
                stale.append(str(rel))
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
        print(f"{rel} · {len(data):,} bytes")
    if stale:
        raise SystemExit("Regenerate " + ", ".join(stale))


if __name__ == "__main__":
    main()
