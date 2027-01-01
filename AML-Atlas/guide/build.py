"""Build the field guide from editable Unicode text, link rectangles and page artwork."""

import argparse
import json
import re
from io import BytesIO
from itertools import groupby
from pathlib import Path

from pypdf import PdfWriter
from pypdf.annotations import Link
from pypdf.generic import DecodedStreamObject, Fit, NameObject, TextStringObject

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parent / "AML-Reference.pdf"
FONTS = {"bold": "/F2+0", "title": "/F3+0", "regular": "/F4+0", "symbols": "/F5+0"}
INKS = {
    "ink": ".156863 .129412 .227451",
    "grey": ".380392 .352941 .439216",
    "violet": ".4 .231373 .615686",
    "teal": ".066667 .470588 .447059",
}


def encodings(fonts):
    # Each embedded subset has a different single-byte map, including the superscripts.
    result = {}
    for name, key in FONTS.items():
        cmap = fonts[key]["/ToUnicode"].get_data()
        pairs = re.findall(rb"<([0-9A-Fa-f]{2})>\s+<([0-9A-Fa-f]{4})>", cmap)
        result[name] = {chr(int(b, 16)): int(a, 16) for a, b in pairs if int(b, 16)}
    return result


def render(block, styles, codes):
    base, size, leading, color = styles[block["style"]]
    x, y = block["at"]
    text = block["text"]
    lines = [text] if isinstance(text, str) else text
    commands = [f"{INKS[color]} rg", f"BT 1 0 0 1 {x} {y} Tm {leading} TL"]
    if "origin" in block:
        left, bottom = block["origin"]
        commands.insert(0, f"q 1 0 0 1 {left} {bottom} cm")
    for i, line in enumerate(lines, 1):
        spacing = block.get("space", {}).get(str(i), 0)
        if spacing:
            commands.append(f"{spacing} Tw")
        for style, run in groupby(line, lambda char: base if char in codes[base] else "symbols"):
            try:
                raw = bytes(codes[style][char] for char in run)
            except KeyError as error:
                raise ValueError(f"Missing embedded glyph {error} in {line!r}") from error
            commands.append(f"{FONTS[style]} {size} Tf <{raw.hex()}> Tj")
        if spacing:
            commands.append("0 Tw")
        commands.append("T*")
    commands.append("ET")
    if "origin" in block:
        commands.append("Q")
    return " ".join(commands)


def build():
    pages = json.loads((HERE / "pages.json").read_text(encoding="utf-8"))
    styles = json.loads((HERE / "styles.json").read_text(encoding="utf-8"))
    pdf = PdfWriter(clone_from=HERE / "layout.pdf.in")
    pdf.add_metadata({
        "/Author": "Benjamin Lewis",
        "/Title": "Acute myeloid leukemia · Molecular and clinical reference",
        "/Subject": "AML biology, molecular classification and clinical evidence through 13 December 2026",
    })
    codes = encodings(pdf.pages[0]["/Resources"]["/Font"])
    for n, (page, source) in enumerate(zip(pdf.pages, pages, strict=True)):
        if source["page"] != n + 1:
            raise ValueError(f"Text and page artwork are out of order on page {n+1}")
        if "bookmark" in source:
            pdf.add_outline_item(source["bookmark"], n, fit=Fit.fit())
        text = "\n".join(render(block, styles, codes) for block in source["blocks"])
        stream = DecodedStreamObject()
        stream.set_data(page.get_contents().get_data() + b"\n" + text.encode("ascii") + b"\n")
        # Keep the editable layer byte-stable across different zlib builds.
        page.replace_contents(stream)
        for anchor in source["links"]:
            rect = tuple(anchor["box"])
            if "url" in anchor:
                link = Link(rect=rect, url=anchor["url"])
            else:
                link = Link(rect=rect, target_page_index=anchor["page"] - 1, fit=Fit.fit())
                link[NameObject("/Contents")] = TextStringObject(anchor["label"])
            pdf.add_annotation(n, link)
    result = BytesIO()
    pdf.write(result)
    return result.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare the saved PDF without writing")
    args = parser.parse_args()
    document = build()
    if args.check:
        if document != OUTPUT.read_bytes():
            raise SystemExit("Rebuild AML-Reference.pdf with python -B AML-Atlas/guide/build.py")
    else:
        OUTPUT.write_bytes(document)
