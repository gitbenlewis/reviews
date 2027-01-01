import base64
import csv
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import DOWNLOADS, TABLES, load_data, atlas_examples


class Delivery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.payload = json.loads(cls.html.split('id="data">', 1)[1].split("</script>", 1)[0])
        cls.source = load_data()
        cls.pdf = PdfReader(ROOT / "output" / DOWNLOADS[0][0])

    def test_standalone_and_public_only(self):
        for k in TABLES:
            self.assertEqual(self.payload[k], self.source[k], k)
        self.assertNotIn("local draft", self.html.lower())
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/Parkinson-Cell-Therapy-Atlas/">'
        self.assertEqual(self.html.count(canonical), 1)
        self.assertNotRegex(self.html.replace(canonical, ''), r'<(?:script|iframe|img|link|video|audio)\b[^>]+(?:src|href)="https?://')
        self.assertNotRegex(self.html, r'\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(')
        for marker in ("__STYLES__", "__DATA__", "__SCRIPTS__", "__BRAIN__", "__CELLS__"):
            self.assertNotIn(marker, self.html)
        for text in (self.html, (ROOT / "REFERENCES.md").read_text(), self.pdf.metadata.title):
            self.assertNotRegex(text, r"agent_files|\.PLAN\.md|/Users/|file:///|/private/tmp|localhost")

    def test_all_embedded_downloads_equal_shipped_files(self):
        files = {entry["file"]: entry for entry in self.payload["files"]}
        self.assertEqual(set(files), {Path(path).name for path, _, _ in DOWNLOADS})
        for path, _, _ in DOWNLOADS:
            stored = ROOT / "output" / path
            self.assertEqual(base64.b64decode(files[stored.name]["content"], validate=True), stored.read_bytes())

    def test_evidence_archive(self):
        with zipfile.ZipFile(ROOT / "output" / DOWNLOADS[1][0]) as z:
            self.assertEqual(set(z.namelist()), {k+".csv" for k in TABLES} | {"dictionary.md", "REFERENCES.md"})
            self.assertEqual(z.read("REFERENCES.md"), (ROOT / "REFERENCES.md").read_bytes())
            self.assertEqual(z.read("dictionary.md"), (ROOT / "data/dictionary.md").read_bytes())
            for k, rows in self.source.items():
                archived = list(csv.DictReader(io.StringIO(z.read(k+".csv").decode("utf-8"))))
                self.assertEqual(len(archived), len(rows))
                for exported, source in zip(archived, rows):
                    self.assertEqual(set(exported), set(source))
                    for key, value in source.items():
                        cell = exported[key]
                        if key == "visual":
                            self.assertEqual(json.loads(cell), value)
                        elif isinstance(value, list):
                            self.assertEqual(cell.split(), value)
                        else:
                            self.assertEqual(cell, "" if value is None else str(value))

    def test_print_links_and_lesson_text(self):
        ids = {page.indirect_reference.idnum for page in self.pdf.pages}
        seen = set()
        text = []
        for page in self.pdf.pages:
            content = page.extract_text()
            if text:
                self.assertIn("EVIDENCE REVIEW", content)
            else:
                self.assertIn("NARRATIVE REVIEW", content)
                self.assertIn("Benjamin Lewis", content)
                self.assertEqual(self.pdf.metadata.author, "Benjamin Lewis")
            self.assertNotIn("\ufffd", content)
            self.assertNotRegex(content, r"agent_files|/Users/|\.PLAN\.md")
            text.append(content)
            line_links = {}
            for ref in page["/Annots"]:
                link = ref.get_object()
                x0, y0, x1, y1 = link["/Rect"]
                self.assertTrue(0 <= x0 < x1 <= page.mediabox.width and 0 <= y0 < y1 <= page.mediabox.height)
                for left, right in line_links.setdefault(y0, []):
                    self.assertTrue(x1 <= left or x0 >= right, f"Overlapping links on page {len(text)}")
                line_links[y0].append((x0, x1))
                if "/Dest" in link:
                    self.assertIn(link["/Dest"][0].idnum, ids)
                else:
                    seen.add(link["/A"]["/URI"])
        flat = re.sub(r"\s+", " ", " ".join(text))
        for l in self.source["lessons"]:
            self.assertIn(l["title"], flat)
            self.assertIn(l["limit"], flat)
        for e in self.source["exercises"]:
            self.assertIn(e["result"], flat)
            self.assertIn(e["reason"], flat)
        extra = {"https://gitbenlewis.github.io/reviews/", "https://gitbenlewis.github.io/reviews/#methodology",
                 "https://pmc.ncbi.nlm.nih.gov/articles/PMC12095070/#Fig1"}
        self.assertEqual(seen, {r["url"] for r in self.source["sources"]} | extra)
        self.assertEqual(len(self.pdf.outline), len(self.pdf.pages))

    def check_script(self, command):
        with tempfile.TemporaryDirectory() as tmp:
            with zipfile.ZipFile(ROOT / "output" / DOWNLOADS[2][0]) as z:
                allowed = {"README.md","exercises.py","exercises.R","expected.txt","outcomes.csv",
                           "studies.csv","exercises.csv","decisions.csv","sources.csv", *atlas_examples.NATIVE}
                self.assertEqual(set(z.namelist()), allowed)
                for key in allowed:
                    self.assertEqual(z.read(key), (ROOT / "examples" / key).read_bytes())
                z.extractall(tmp)
            result = subprocess.run(command, cwd=tmp, text=True, capture_output=True, check=True)
            self.assertEqual(result.stdout, (Path(tmp)/"expected.txt").read_text())
            self.assertEqual(result.stderr, "")

    def test_example_archive_python(self):
        self.check_script([sys.executable, "-B", "exercises.py"])

    @unittest.skipUnless(shutil.which("Rscript"), "Rscript is unavailable")
    def test_example_archive_r(self):
        self.check_script(["Rscript", "--vanilla", "exercises.R"])

    def test_clean_build_and_check_mode(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for module in ("atlas_examples.py", "atlas_examples.js"):
                shutil.copyfile(ROOT.parent / "scripts" / module, folder / module)
            for name in ("build.py", "build_guide.py", "illustration.py"):
                shutil.copy(ROOT / name, folder)
            for name in ("src", "data", "examples"):
                shutil.copytree(ROOT / name, folder/name, ignore=shutil.ignore_patterns("*.csv"))
            # A clean rebuild must not consume an existing generated table or a private plan.
            cmd = [sys.executable, "-B", "build.py"]
            subprocess.run(cmd, cwd=folder, capture_output=True, check=True)
            subprocess.run(cmd+["--check"], cwd=folder, capture_output=True, check=True)
            for relative in ("index.html", "REFERENCES.md", *("output/"+p for p, _, _ in DOWNLOADS)):
                self.assertEqual((folder/relative).read_bytes(), (ROOT/relative).read_bytes())
            page = folder / "index.html"
            page.write_bytes(b"")
            (folder/"examples/outcomes.csv").unlink()
            result = subprocess.run(cmd+["--check"], cwd=folder, text=True, capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("index.html", result.stderr)
            self.assertIn("examples/outcomes.csv", result.stderr)
            self.assertEqual(page.read_bytes(), b"")
            self.assertFalse((folder/"examples/outcomes.csv").exists())


if __name__ == "__main__":
    unittest.main()
