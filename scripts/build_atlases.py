"""Build the standalone myeloid atlases, or check the shipped editions without writing."""

import argparse
import csv
import io
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AML = ROOT / "AML-Atlas"
MDS = ROOT / "MDS-Atlas"
PAGES = "https://gitbenlewis.github.io/reviews/"
FIELDS = (
    "name nct phase design outcome sponsor drug status setting eligibility population enrollment "
    "prior arms primary secondary cr crh cri composite orr mrd dor os efs hr lo hi metric rate "
    "toxicity cutoff interpretation cite source extra registry atlas_cutoff"
).split()


def replace_once(text: str, marker: str, replacement: str) -> str:
    if text.count(marker) != 1:
        raise ValueError(f"Expected one atlas template marker {marker!r}")
    return text.replace(marker, replacement)


def trial_csv(script: str) -> bytes:
    data, _ = json.JSONDecoder().raw_decode(script.split("const D=", 1)[1])
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=FIELDS)
    writer.writeheader()
    for trial in data["trials"] + data["menin"]:
        code = trial["nct"]
        registry = f"https://clinicaltrials.gov/study/{code}" if code.startswith("NCT") else trial["extra"]
        writer.writerow(dict(trial, registry=registry, atlas_cutoff=data["atlas_cutoff"]))
    return output.getvalue().encode("utf-8-sig")


def standalone(folder: Path, script: str) -> bytes:
    html = (folder / "index.html").read_text(encoding="utf-8")
    css = (folder / "atlas.css").read_text(encoding="utf-8")
    if folder == MDS:
        html = replace_once(
            html, "Loading the figures and exercises…",
            f'Open the <a href="{PAGES}MDS-Atlas/">interactive web version</a> if this viewer shows a static preview.',
        )
        html = replace_once(html, '<a href="MDS-Atlas.html" download="MDS-Atlas.html">Download offline HTML</a>', "")
    html = replace_once(html, '<link rel="stylesheet" href="atlas.css">', f"<style>{css}</style>")
    html = replace_once(html, '<script src="atlas.js"></script>', f"<script>{script}</script>")
    if ".chatgpt.site" in html:
        raise ValueError(f"Legacy publication link in {folder.name}")
    return html.encode("utf-8")


def check_guide(script: str) -> None:
    from pypdf import PdfReader

    pages = script.split("const pages=[", 1)[1].split("let current=", 1)[0]
    destinations = {PAGES + "AML-Atlas/#" + name for name in re.findall(r"\['([^']+)',", pages)}
    sources = json.loads((AML / "guide/pages.json").read_text(encoding="utf-8"))
    pdf = PdfReader(AML / "AML-Reference.pdf")
    if pdf.metadata.author != "Benjamin Lewis":
        raise ValueError("Check the guide attribution")
    for page, source in zip(pdf.pages, sources, strict=True):
        body = "".join("".join(block["text"]) for block in source["blocks"])
        if "".join(page.extract_text().split()) != "".join(body.split()):
            raise ValueError(f"Check text or missing glyphs on guide page {source['page']}")
        links = [item.get_object().get("/A", {}).get("/URI", "") for item in page.get("/Annots", [])]
        if page.page_number == 0 and PAGES not in links:
            raise ValueError("Missing library link on the guide cover")
        atlas = {u for u in links if u.startswith(PAGES) and u != PAGES}
        if not atlas or not atlas <= destinations or any(".chatgpt.site" in u for u in links):
            raise ValueError(f"Check atlas links on guide page {page.page_number + 1}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify downloads and the rebuilt guide without writing")
    args = parser.parse_args()

    script = (AML / "atlas.js").read_text(encoding="utf-8")
    table = trial_csv(script)
    embedded = json.dumps(table.decode("utf-8"), ensure_ascii=False).replace("<", r"\u003c")
    offline = replace_once(script, "const offlineCSV=null", "const offlineCSV=" + embedded)
    aml = standalone(AML, offline)
    mds = standalone(MDS, (MDS / "atlas.js").read_text(encoding="utf-8"))
    files = {AML / "AML-Atlas.html": aml, AML / "AML-Trials.csv": table, MDS / "MDS-Atlas.html": mds}
    archive = AML / "AML-Atlas.zip"
    guide = [sys.executable, "-B", str(AML / "guide/build.py")]
    subprocess.run(guide + (["--check"] if args.check else []), check=True)
    if args.check:
        for path, expected in files.items():
            if path.read_bytes() != expected:
                raise SystemExit(f"Stale {path.name}. Run python scripts/build_atlases.py")
        # Deflate bytes may vary across zlib versions. Compare the actual release payload.
        with zipfile.ZipFile(archive) as bundle:
            if bundle.namelist() != ["AML-Atlas.html"] or bundle.read("AML-Atlas.html") != aml:
                raise SystemExit(f"Unexpected contents in {archive.name}")
        check_guide(script)
        print("Standalone atlases, trial CSV, ZIP contents and guide links verified.")
        return

    for path, content in files.items():
        path.write_bytes(content)
    with zipfile.ZipFile(archive, "w") as bundle:
        entry = zipfile.ZipInfo("AML-Atlas.html")
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        bundle.writestr(entry, aml, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


if __name__ == "__main__":
    main()
