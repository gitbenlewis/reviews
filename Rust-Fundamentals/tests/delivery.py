"""Verify the printable guide against the executable cases and numbered sources."""

import json
from pathlib import Path
import sys

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.cases import CASES, FIXES, RESULTS
from src.markup import NUMBERS, diagnostic_source, passages, tokens
from src.review import AUTHOR, PAGES
from src.sources import url
from src.verify import DIAGNOSTICS


def outcome(record):
    if "error" in record:
        return record["error"]
    unit = "row" if record["rows"] == 1 else "rows"
    return f"{record['rows']} {unit}, {int(record['bytes']):,} B"


def main():
    meta = json.loads((ROOT / "chapter.json").read_text())
    pdf = PdfReader(ROOT / meta["resources"]["guide"])
    assert pdf.metadata.author == AUTHOR and pdf.metadata.title.startswith(meta["title"])
    pages = {p.indirect_reference.idnum: i for i, p in enumerate(pdf.pages)}
    assert [pdf.get_destination_page_number(mark) for mark in pdf.outline] == list(range(len(pages)))
    labels = [mark.title for mark in pdf.outline]
    text, external, index = [], [], []
    links = 0
    for i, page in enumerate(pdf.pages):
        extracted = " ".join(page.extract_text().split())
        assert extracted and "\ufffd" not in extracted, labels[i]
        text.append(extracted)
        internal, urls = [], []
        for ref in page.annotations or []:
            item = ref.get_object()
            if "/Dest" in item:
                internal.append(pages[item["/Dest"][0].idnum])
            else:
                assert item["/A"]["/S"] == "/URI"
                urls.append(item["/A"]["/URI"])
        assert internal == (list(range(2, len(pages))) if i == 1 else [1]), labels[i]
        links += len(internal)
        external.append(urls)
        if labels[i].startswith("Primary references"):
            index.extend(urls)
    assert index == [url(key) for key in NUMBERS]
    assert set().union(*external) == set(index) | {diagnostic_source(key) for key in FIXES}

    for i, sheet in enumerate(PAGES, 2):
        assert sheet["title"] == labels[i] and sheet["title"] in text[i]
        expected = [url(k) for p in passages(sheet) for kind, k in tokens(p) if kind == "cite"]
        assert external[i] == expected, labels[i]
        if sheet["key"] == "conversion":
            assert "1_u64 << 53" in text[i] and f"{2**53:,}" in text[i]
        if sheet["key"] == "boundary":
            for ratio in ((1 + 9) / (2 + 90), (1 / 2 + 9 / 90) / 2):
                assert f"{ratio:.2%}" in text[i]

    cases = text[labels.index("All manifest outcomes")]
    assert f"{2**64 - 1:,}" in cases
    assert RESULTS.keys() == CASES.keys()
    for key, actual in RESULTS.items():
        assert actual["loop"] == actual["try_fold"]
        row = [CASES[key][0], outcome(actual["loop"]), outcome(actual["map_while"])]
        assert " ".join(row) in cases, row
    assert FIXES.keys() == DIAGNOSTICS.keys()
    for key, (_, output) in DIAGNOSTICS.items():
        assert FIXES[key][-1] == output
        assert any(f"Output {output} diagnostics/{key}/" in page for page in text), key

    print(f"PASS · {len(text)} guide pages, {links} internal links, {len(index)} ordered references")
    print("PASS · source targets, arithmetic boundaries, case results and compiler outputs")


if __name__ == "__main__":
    main()
