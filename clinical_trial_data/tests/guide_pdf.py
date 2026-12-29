"""Check rendered record contents, reading order, bookmarks and links against the offline course."""
import json
from pathlib import Path
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
document = PdfReader(root / "output/pdf/CDISC_Cheat_Sheet.pdf")
source = (root / "CDISC_Interactive_Masterclass.html").read_text(encoding="utf-8")
app, _ = json.JSONDecoder().raw_decode(source.split("const D=", 1)[1])
guide = app["columns"]
pages = {name: i for i, name in enumerate(guide["tables"], 5)}
assert len(document.pages) == len(pages) + 4
locations = {p.indirect_reference.idnum: i for i, p in enumerate(document.pages, 1)}
outline = document.outline[:4] + document.outline[4]
assert [document.get_destination_page_number(x)+1 for x in outline] == list(locations.values())
internal = {}
external = []
for index, page in enumerate(document.pages, 1):
    assert (page.mediabox.width, page.mediabox.height) == (612, 792)
    internal[index] = []
    for ref in page.get("/Annots", []):
        a = ref.get_object()
        left, bottom, right, top = a["/Rect"]
        assert 0 <= left < right <= 612 and 0 <= bottom < top <= 792
        if "/Dest" in a:
            internal[index].append(locations[a["/Dest"][0].idnum])
        else:
            url = a["/A"]["/URI"]
            assert url.startswith("https://")
            external.append(url)
assert internal[1] == [pages[n] for n in "DM EX DS AE LB RS ADSL ADAE ADLB ADTTE".split()] + [4]
assert internal[2] == internal[3] == [4]
assert set(pages.values()) <= set(internal[4]) and 1 in internal[4]
assert any(url.endswith("CDISC_Interactive_Masterclass.html#code/day29") for url in external)
for command in ("cargo run --locked --manifest-path examples/rust/Cargo.toml -- day29",
                "python3 -B examples/python_rust.py day29"):
    assert command in document.pages[1].extract_text()
    assert command in (root / "src/cheatsheet.html").read_text(encoding="utf-8")


def compact(s):
    return "".join(s.split())


checked = 0
for table, ordinal in pages.items():
    spec = guide["tables"][table]
    assert set(internal[ordinal]) == {4, *(pages[t] for t in spec["related"])}, table
    text = document.pages[ordinal-1].extract_text()
    assert guide["person"] in text and f"data/{spec['layer']}/{table}.csv" in text
    rendered = compact(text.split("How to read this record", 1)[1])
    for key, value in spec["values"].items():
        parts, label, default = guide["fields"][key]
        note = spec["notes"].get(key, default)
        cell = (spec["dates"][key]+" Stored "+value) if key in spec["dates"] else value or "Blank"
        expected = compact(key + (parts if parts != key else "") + label + cell + note)
        assert rendered.startswith(expected), (table, key, rendered[:170], expected)
        rendered = rendered[len(expected):]
        checked += 1
    assert rendered.startswith("Related"), (table, rendered[:80])
print(f"{len(document.pages)} Letter pages, {len(outline)} bookmarks, "
      f"{sum(map(len, internal.values()))} internal links, {len(external)} source links, "
      f"{checked} decoded columns and values checked.")
