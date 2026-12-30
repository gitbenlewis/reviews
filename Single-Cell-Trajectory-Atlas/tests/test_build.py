"""Cross-check the reader, citations, printable guide and portable examples."""
import csv
from io import StringIO
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from urllib.parse import urlparse
import zipfile

ROOT = Path(__file__).resolve().parents[1]


class Delivery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = {p.stem: json.loads(p.read_text()) for p in (ROOT/"data").glob("*.json")}
        cls.resources = json.loads((ROOT/"chapter.json").read_text())["resources"]

    def test_links_and_exercises(self):
        d = self.records
        ids = {}
        for key in ("sources", "cases", "paths", "labs", "lessons"):
            ids[key] = {r["id"] for r in d[key]}
            self.assertEqual(len(ids[key]), len(d[key]), key)
        self.assertEqual({l["id"][0] for l in d["lessons"]}, ids["paths"])
        for s in d["sources"]:
            url = urlparse(s["url"])
            self.assertTrue(url.netloc and url.scheme == "https")
        for r in d["lessons"] + d["cases"]:
            self.assertTrue(r["refs"] and set(r["refs"]) <= ids["sources"])
        for r in d["cases"] + d["tools"] + d["labs"]:
            self.assertIn(r["lesson"], ids["lessons"])
        for tool in d["tools"]:
            self.assertIn(tool["link"], ids["sources"])
        for key in ("lessons", "labs"):
            self.assertEqual({r["example"] for r in d[key]}, ids["cases"])
        for topic in d["lessons"]:
            self.assertTrue(topic["note"])
            self.assertNotIn("?", topic["title"])
        for lab in d["labs"]:
            self.assertTrue(lab["context"] and lab["result"] and lab["interpretation"])
            self.assertNotIn("choices", lab)
        with (ROOT/"analysis/inputs.csv").open() as stream:
            seen = set()
            for f in csv.DictReader(stream):
                self.assertIn(int(f["source"]), ids["sources"])
                self.assertNotIn(f["name"], seen)
                seen.add(f["name"])
                self.assertRegex(f["sha256"], "^[0-9a-f]{64}$")
                self.assertTrue(f["url"].startswith("https://"))

    def test_rebuild(self):
        subprocess.run([sys.executable, "-B", "build.py", "--check"], cwd=ROOT, check=True)
        html = (ROOT/self.resources["offline"]).read_text()
        self.assertNotRegex(html, r'<(?:script|iframe|img)\b[^>]*\bsrc=["\x27]https?://')
        self.assertNotIn(str(ROOT), html)
        self.assertNotIn(".PLAN.md", html)

    def test_evidence_schema(self):
        with zipfile.ZipFile(ROOT/self.resources["evidence"]) as z:
            self.assertIsNone(z.testzip())
            self.assertEqual(len(z.namelist()), len(set(z.namelist())))
            for name in z.namelist():
                self.assertEqual(Path(name).name, name)
                self.assertIn(Path(name).suffix, {".csv", ".md", ".json"})
                if not name.endswith(".csv"):
                    continue
                rows = csv.reader(StringIO(z.read(name).decode()))
                header = next(rows)
                self.assertEqual(len(set(header)), len(header), name)
                self.assertTrue(all(header))
                for row in rows:
                    self.assertEqual(len(row), len(header), name)
            self.assertEqual(z.read("inputs.csv"), (ROOT/"analysis/inputs.csv").read_bytes())
            metadata = json.loads(z.read("metadata.json"))
            self.assertEqual(metadata["pancreas"], self.records["pancreas"]["audit"])
            self.assertEqual(metadata["lineage"], self.records["clones"]["audit"])

    def check_examples(self, cmd):
        with tempfile.TemporaryDirectory() as folder:
            with zipfile.ZipFile(ROOT/self.resources["examples"]) as z:
                self.assertIsNone(z.testzip())
                z.extractall(folder)
            run = subprocess.run(cmd, check=True, cwd=folder, capture_output=True, text=True)
            self.assertEqual(run.stdout.split(), (Path(folder)/"expected.txt").read_text().split())
            notes = (Path(folder)/"exercises.md").read_text()
            for lab in self.records["labs"]:
                self.assertIn(lab["result"], notes)
                self.assertIn(lab["interpretation"], notes)

    def test_python_examples(self):
        self.check_examples([sys.executable, "-B", "check.py"])

    @unittest.skipUnless(shutil.which("Rscript"), "Requires base R")
    def test_r_examples(self):
        self.check_examples(["Rscript", "--vanilla", "check.R"])

    def test_reference_guide(self):
        try:
            from pypdf import PdfReader
        except ImportError:
            self.skipTest("Requires pypdf")
        pdf = PdfReader(ROOT/self.resources["guide"])
        pages = {p.indirect_reference.idnum for p in pdf.pages}
        external, contents = set(), []
        for page in pdf.pages:
            text = page.extract_text()
            self.assertTrue(text.strip())
            contents.append(text)
            for ref in page.get("/Annots", []):
                link = ref.get_object()
                if "/A" in link:
                    external.add(str(link["/A"]["/URI"]))
                if "/Dest" in link:
                    self.assertIn(link["/Dest"][0].idnum, pages)
        for s in self.records["sources"]:
            self.assertIn(s["url"], external)
        body = "\n".join(contents)
        self.assertIn("Worked examples", body)
        self.assertNotRegex(body, r"(?i)practice and answer key|learning path|online exercise")
        for row in self.records["lessons"] + self.records["labs"]:
            self.assertIn(row["id"], body)
