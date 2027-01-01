import base64
import csv
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
import zipfile

from pypdf import PdfReader

import build
from export import tables, exercise_inputs


class Products(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.load()
        cls.files = build.outputs()

    def test_generated_files_and_offline_payload(self):
        for rel, expected in self.files.items():
            with self.subTest(rel=rel):
                self.assertEqual((build.ROOT / rel).read_bytes(), expected)
        reader = self.files["index.html"].decode()
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/GRN-Atlas/">'
        self.assertEqual(reader.count(canonical), 1)
        self.assertNotRegex(reader.replace(canonical, ''), r'<(?:script|link|img)\b[^>]*(?:src|href)="https?://')
        payload = json.loads(reader.split('<script type="application/json" id="atlas">',1)[1].split('</script>',1)[0])
        files = payload.pop("files")
        self.assertEqual(payload, self.data)
        expected = {Path(rel).name:buf for rel,buf in self.files.items() if rel.startswith("output/")}
        actual = {item["file"]:base64.b64decode(item["bytes"],validate=True) for item in files}
        self.assertEqual(set(actual),set(expected))
        for name, content in actual.items():
            self.assertTrue(content==expected[name],name)

    def test_evidence_and_exercise_archives(self):
        cases = (("GRN-evidence.zip",tables(self.data),{"inputs.csv","REFERENCES.md","dictionary.md"}),
                 ("GRN-examples.zip",exercise_inputs(self.data),set(build.EXAMPLES)|set(build.atlas_examples.NATIVE)|
                  {"REFERENCES.md", "rust/src/oracle.rs", "data/oracle.json", "data/simulation.json"}))
        for name, mapping, extras in cases:
            with zipfile.ZipFile(io.BytesIO(self.files["output/data/"+name])) as archive:
                self.assertIsNone(archive.testzip())
                self.assertEqual(set(archive.namelist()),set(k+".csv" for k in mapping)|extras)
                for entry in archive.namelist():
                    if "/" in entry:
                        self.assertEqual(name, "GRN-examples.zip")
                        self.assertIn(entry, extras)
                        self.assertEqual(archive.read(entry), (build.ROOT / ("" if entry.startswith("data/") else "examples") / entry).read_bytes())
                    if entry.endswith(".csv"):
                        reader = csv.DictReader(io.StringIO(archive.read(entry).decode("utf-8")))
                        self.assertTrue(reader.fieldnames)
                        self.assertEqual(len(reader.fieldnames),len(set(reader.fieldnames)))
                        for row in reader:
                            self.assertNotIn(None,row)
                            self.assertNotIn(None,row.values())
                for k,rows in mapping.items():
                    self.assertTrue(archive.read(k+".csv")==build.csv_bytes(rows),k)

    def test_release_boundary(self):
        paths = [str(build.ROOT).encode(), b"agent_files/", b".PLAN.md", b"/Users/", b"/private/tmp/"]
        for name, data in self.files.items():
            contents = [data]
            if name.endswith(".zip"):
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    contents.extend(z.read(p) for p in z.namelist())
            for part in contents:
                for private in paths:
                    self.assertFalse(private in part,name)
        for name in ("analysis/inputs.csv","examples/celloracle-inputs.csv"):
            with (build.ROOT/name).open(encoding="utf-8") as f:
                metadata = list(csv.DictReader(f))
            self.assertEqual(len(metadata),len({r["name"] for r in metadata}))
            for r in metadata:
                self.assertTrue(r["url"].startswith("https://"))
                self.assertRegex(r["sha256"],r"^[0-9a-f]{64}$")

    def test_pdf_destinations_and_sources(self):
        pdf = PdfReader(io.BytesIO(self.files["output/pdf/GRN-reference-guide.pdf"]), strict=True)
        self.assertTrue(pdf.outline)
        pages = {p.indirect_reference.idnum for p in pdf.pages}
        links = set()
        contents = []
        for page in pdf.pages:
            doc = page.extract_text()
            self.assertTrue(doc.strip())
            self.assertNotRegex(doc, r"\x00|�")
            contents.append(doc)
            for ref in page.get("/Annots",[]):
                item = ref.get_object()
                if "/Dest" in item:
                    self.assertIn(item["/Dest"][0].idnum, pages)
                else:
                    links.add(item["/A"]["/URI"])
                left,low,right,high = item["/Rect"]
                self.assertTrue(0 <= left < right <= page.mediabox.width)
                self.assertTrue(0 <= low < high <= page.mediabox.height)
        for rec in self.data["methods"]+self.data["sources"]:
            self.assertIn(rec["url"],links)
        printed = "\n".join(contents)
        for row in self.data["lessons"]+self.data["exercises"]:
            self.assertIn(row["title"].lower(), " ".join(printed.split()).lower())
        for s in ("Gata1", "Ube2c", "0.18903", "Undefined", "STAT1", "CDKN1A", "DDB2", "0.938 (prediction)"):
            self.assertIn(s, printed)

    def test_extracted_python_and_r(self):
        with TemporaryDirectory() as tmp:
            with zipfile.ZipFile(io.BytesIO(self.files["output/data/GRN-examples.zip"])) as z:
                z.extractall(tmp)
            path = Path(tmp)
            expected = (path/"expected.txt").read_text()
            self.assertEqual(set(re.findall(r"^E\d+",expected,re.M)),{r["id"] for r in self.data["exercises"]})
            commands = [[sys.executable,"-B",path/"answers.py"]]
            if shutil.which("Rscript"):
                commands.append(["Rscript","--vanilla",path/"answers.R"])
            for command in commands:
                job = subprocess.run(command, capture_output=True, text=True, check=False, timeout=60)
                self.assertEqual(job.returncode,0,job.stderr)
                self.assertEqual(job.stdout,expected)
