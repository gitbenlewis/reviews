"""Check agreement between the offline page, PDF, extracted examples and data tables."""
import base64
import csv
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
import zipfile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]


class Release(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reader = (ROOT/"index.html").read_text(encoding="utf-8")
        payload = re.search(r'<script id="records" type="application/json">(.*?)</script>', cls.reader, re.S)
        cls.d = json.loads(payload[1])
        cls.files = {k:ROOT/v for k,v in json.loads((ROOT/"chapter.json").read_bytes())["resources"].items()}

    def test_offline_bytes_and_source_tables(self):
        self.assertNotRegex(self.reader, r'<(?:script|img|iframe)\b[^>]*\bsrc\s*=\s*["\']https?://')
        bundles = self.d["downloads"]
        self.assertEqual({x["file"] for x in bundles}, {p.name for k,p in self.files.items() if k!="offline"})
        for file in bundles:
            content = base64.b64decode(file["data"],validate=True)
            self.assertEqual(len(content),file["size"])
            self.assertTrue(content == next(p for p in self.files.values() if p.name==file["file"]).read_bytes())
        with zipfile.ZipFile(self.files["evidence"]) as z:
            for f in (ROOT/"data").glob("*.json"):
                self.assertTrue(z.read("tables/"+f.name) == f.read_bytes())
                self.assertTrue(json.loads(f.read_bytes()) == self.d[f.stem])
            def rows(key):
                return list(csv.DictReader(io.StringIO(z.read(key+".csv").decode("utf-8"))))
            self.assertEqual(len(rows("interactions")),sum(len(r["positives"]) for r in self.d["chat"]["runs"].values()))
            self.assertEqual(len(rows("priorities")),sum(len(r["rows"]) for r in self.d["multi"]["runs"].values()))
            self.assertEqual([s["url"] for s in rows("sources")],[s["url"] for s in self.d["sources"]])

    def test_archive_members(self):
        sheets = {"primary.csv","sources.csv","pairs.csv","tgfb2.csv","README.md"}
        tables = {"tables/"+f.name for f in (ROOT/"data").glob("*.json")}
        allowed = {
            "examples":sheets|{"explore.py","explore.R","expected.txt","skin.csv"},
            "evidence":sheets|tables|{"analysis.md","versions.csv","inputs.csv","interactions.csv","activities.csv",
                                     "contrasts.csv","priorities.csv"}
        }
        for kind, expected in allowed.items():
            with zipfile.ZipFile(self.files[kind]) as z:
                self.assertIsNone(z.testzip())
                self.assertEqual(sorted(z.namelist()),sorted(expected))
                for name in z.namelist():
                    self.assertNotRegex(z.read(name),rb"\b[ACGT]{16}-[0-9]+\b|\bHN[0-9]+\b|\.PLAN\.md|site-packages/")

    def test_python_example_and_alias_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            with zipfile.ZipFile(self.files["examples"]) as z:
                z.extractall(directory)
            expected = (Path(directory)/"expected.txt").read_text()
            program = [sys.executable, "-B"]
            result = subprocess.check_output(program+["explore.py"],cwd=directory,text=True)
            self.assertEqual(result,expected)
            for case in ["harmonize(['ACKR3','CXCR7'])","align(['a'],[dict(group='a'),dict(group='a')])"]:
                output = subprocess.run(program+["-c","import explore; explore."+case],cwd=directory,
                                        capture_output=True,text=True)
                self.assertNotEqual(output.returncode,0)
                self.assertIn("ValueError",output.stderr)

    def test_pdf_figures_and_citations(self):
        pdf = PdfReader(self.files["guide"])
        text = " ".join(p.extract_text() for p in pdf.pages)
        self.assertIn(f'{self.d["vignette"]["scores"][0]["corrected"]:.9f}',text)
        self.assertIn(f'{self.d["chat"]["runs"]["LS"]["weight"][0][6]:.6f}',text)
        self.assertIn("WORKED EXAMPLES", text)
        self.assertNotRegex(text, r"(?i)answer key|independent work|worked answers")
        for e in self.d["exercises"]:
            self.assertIn(e["id"],text)
        pages = {p.indirect_reference.idnum for p in pdf.pages}
        urls = set()
        for page in pdf.pages:
            for annot in page.get("/Annots",[]):
                link = annot.get_object()
                if "/Dest" in link:
                    self.assertIn(link["/Dest"][0].idnum,pages)
                if "/A" in link:
                    urls.add(link["/A"]["/URI"])
        self.assertTrue({s["url"] for s in self.d["sources"]} <= urls)
