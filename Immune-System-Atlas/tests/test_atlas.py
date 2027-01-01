"""Check source resolution, teaching logic, guide links and extracted reader materials."""

import base64
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build


def simplify(value):
    return "".join(c for c in value.casefold() if c.isalnum())


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book = build.load()
        cls.reader = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.payload = json.loads(cls.reader.split('id="data">', 1)[1].split("</script>", 1)[0])

    def test_reader_matches_teaching_material(self):
        build.validate(self.book)
        for key, value in self.book.items():
            with self.subTest(key=key):
                self.assertEqual(value, self.payload[key])
        meta = build.read(ROOT / "chapter.json")
        cover = ROOT.parent / "assets" / "covers" / meta["artwork"]
        self.assertEqual(cover.read_bytes(), base64.b64decode(self.payload["cover"].split(",")[1]))
        self.assertEqual("Local draft" in self.reader, meta["status"] == "draft")
        self.assertNotRegex(self.reader, r"agent_files/|file:///|/Users/|<script[^>]*\bsrc=")

    def test_navigation_and_explanations(self):
        d = self.book
        ids = {c["id"] for c in d["chapters"]}
        labs = {lab["id"] for lab in d["labs"]}
        self.assertEqual(len(labs), len({row["slug"] for row in d["labs"]}))
        sources = {s["id"]: s for s in d["sources"]}
        for src in sources.values():
            self.assertTrue(all(src[k] for k in ("author","title","venue","year","locator","kind")))
            self.assertTrue(src["url"].startswith("https://"))
        for term in d["terms"]:
            self.assertIn(term["chapter"], ids)
        for c in d["chapters"]:
            self.assertTrue(c["lead"] and c["summary"] and c["sections"] and c["zoom"]["text"])
            self.assertNotIn("quiz", c)
        for c in d["cases"]:
            self.assertTrue(c["limit"] and c["observe"] and c["reason"])
        for c in [*d["cases"], *d["studies"], *d["exercises"], *d["reference"]]:
            self.assertIn(c["lab"], labs)
        for story in d["encounters"]:
            self.assertIn(story["id"], {c["id"] for c in d["cases"]})
            for row in story["stages"]:
                self.assertTrue(set(row[4:]).issubset(build.read(ROOT / "data/map.json")["icons"]))

    def test_local_markdown_links(self):
        for file in ROOT.rglob("*.md"):
            if "agent_files" in file.parts:
                continue
            for url in re.findall(r"\]\(([^)]+)\)",file.read_text(encoding="utf-8")):
                if not url.startswith(("http://","https://","#")):
                    target = file.parent / url.split("#")[0]
                    self.assertTrue(target.is_file(),(file.name,url))

    def test_model_gaps_and_annotation(self):
        for model in self.book["structures"]:
            for chain in model["chains"]:
                self.assertEqual(chain["count"],sum(len(s["points"]) for s in chain["segments"]))
                for s in chain["segments"]:
                    self.assertNotIn(s["first"],chain["missing"])
                    self.assertNotIn(s["last"],chain["missing"])
        tcr = next(m for m in self.book["structures"] if m["code"]=="1AO7")
        beta = next(c for c in tcr["chains"] if c["key"]=="E")
        self.assertTrue(beta["missing"])
        self.assertGreater(len(beta["segments"]),1)

    def test_archive_contents_and_links(self):
        for name, data in self.payload["files"].items():
            if not name.endswith(".zip"):
                continue
            local = ROOT / "output/data" / name
            self.assertEqual(local.read_bytes(),base64.b64decode(data))
            with ZipFile(local) as z:
                self.assertIsNone(z.testzip())
                names = set(z.namelist())
                manifest = {}
                for line in z.read("SHA256SUMS").decode().splitlines():
                    digest, member = line.split("  ",1)
                    manifest[member] = digest
                    self.assertEqual(hashlib.sha256(z.read(member)).hexdigest(),digest)
                self.assertEqual(names, set(manifest) | {"SHA256SUMS"})
                for path in names:
                    self.assertNotIn("agent_files",path)
                    self.assertFalse(Path(path).is_absolute() or ".." in Path(path).parts)
                    if path.endswith(".md"):
                        for url in re.findall(r"\]\(([^)]+)\)",z.read(path).decode()):
                            if not url.startswith(("https://","#")):
                                self.assertIn((Path(path).parent / url.split("#")[0]).as_posix(),names)
                if "studies.csv" in names:
                    for study in self.book["studies"]:
                        file = "study-"+study["id"]+".csv"
                        source = z.read(file)
                        self.assertEqual(source,base64.b64decode(self.payload["files"][file]))
                        rows = list(csv.DictReader(io.StringIO(source.decode())))
                        expected = [{"study":study["id"], **{k:str(v) for k,v in r.items()}}
                                    for r in study["rows"]]
                        self.assertEqual(rows, expected)
                else:
                    for e in self.book["exercises"]:
                        self.assertEqual(z.read("inputs/"+e["input"]),base64.b64decode(self.payload["files"][e["input"]]))

    def test_unpacked_programs(self):
        commands = [[sys.executable, "-B", "immune_lab.py"]]
        if shutil.which("Rscript"):
            commands.append(["Rscript", "--vanilla", "immune_lab.R"])
        with tempfile.TemporaryDirectory(prefix="Immune examples ") as tmp:
            with ZipFile(ROOT / "output/data/Immune-System-examples.zip") as z:
                z.extractall(tmp)
            for command in commands:
                output = subprocess.check_output(command, cwd=tmp, timeout=40)
                self.assertEqual(output, (Path(tmp) / "expected.tsv").read_bytes())

    def test_print_links_and_content(self):
        file = ROOT / "output/pdf/Immune-System-reference-guide.pdf"
        pdf = PdfReader(file)
        pages = pdf.pages
        by_id = pdf.named_destinations
        links = set()
        for page in pages:
            for ref in page.get("/Annots", []):
                note = ref.get_object()
                if "/Dest" in note:
                    self.assertIn(note["/Dest"], by_id)
                if "/A" in note:
                    links.add(note["/A"]["/URI"])
        self.assertIn("benjamin lewis", pages[0].extract_text().casefold())
        self.assertTrue({"https://gitbenlewis.github.io/reviews/", "https://gitbenlewis.github.io/reviews/#methodology"} <= links)
        loc = pdf.get_destination_page_number(by_id["/observations"])
        for item in self.book["observations"]:
            self.assertIn(simplify(item["title"]), simplify(pages[loc].extract_text()))
        for src in self.book["sources"]:
            self.assertIn(src["url"], links)
            self.assertIn(f'/ref-{src["number"]}', by_id)
        for c in self.book["chapters"]:
            loc = pdf.get_destination_page_number(by_id[f'/ch-{c["id"]}'])
            lesson = simplify(pages[loc].extract_text())
            self.assertIn(simplify(c["title"]),lesson)
            self.assertIn(simplify(c["summary"]),lesson)
        for c in self.book["cases"]:
            loc = pdf.get_destination_page_number(by_id[f'/case-{c["id"]}'])
            content = simplify(pages[loc].extract_text())
            for field in ("observe", "reason", "limit"):
                self.assertIn(simplify(c[field]), content)
        raw = file.read_bytes()
        self.assertNotRegex(raw,rb"file:///|/Users/|guide\.invalid|agent_files/")
        # The stable identifiers for tagged table headers must still resolve.
        definitions = set(re.findall(rb"/ID \((node\d+)\)",raw))
        self.assertTrue(definitions)
        for group in re.findall(rb"/Headers \[(.*?)\]",raw):
            self.assertTrue(set(re.findall(rb"\((node\d+)\)",group)) <= definitions)


if __name__ == "__main__":
    unittest.main()
