"""Exercise the standalone reader, reference destinations and downloadable bundles."""
import base64
import csv
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build


class Delivery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.load()
        cls.files = build.build()
        cls.html = cls.files["index.html"].decode()
        body = re.search(r'<script id="data" type="application/json">(.*?)</script>', cls.html, re.S)
        payload = json.loads(body[1])
        cls.downloads = {k: base64.b64decode(v, validate=True) for k, v in payload.pop("downloads").items()}
        cls.embedded = payload
        cls.scripts = {key + ext for key in ["common", *(lab["id"] for lab in cls.data["labs"])]
                       for ext in (".py", ".R")}

    def test_reader_and_outputs(self):
        self.assertEqual(self.data, self.embedded)
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/DEE-Atlas/">'
        self.assertEqual(self.html.count(canonical), 1)
        self.assertNotRegex(self.html.replace(canonical, ''), r'<(?:img|script|iframe)\b[^>]*\bsrc=|<link\b|/Users/|agent_files/')
        targets = {k + ".csv" for k in self.data}
        for name, content in self.files.items():
            self.assertTrue((ROOT / name).read_bytes() == content, name)
            if name.startswith("output/"):
                targets.add(Path(name).name)
                self.assertTrue(self.downloads[Path(name).name] == content, name)
        self.assertEqual(self.downloads.keys(), targets)
        for name, rows in self.data.items():
            table = io.StringIO(self.downloads[name + ".csv"].decode(), newline="")
            self.assertEqual(list(csv.DictReader(table)), [{k: str(v) for k, v in r.items()} for r in rows], name)

    def test_rebuild_uses_only_named_inputs(self):
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work)
            inputs = ["chapter.json", "build.py", "build_guide.py", "data/dictionary.md",
                      "src/index.html", "src/style.css", "examples/README.md"]
            inputs.extend(f"data/{s}.json" for s in build.TABLES)
            inputs.extend(f"src/{s}.js" for s in build.SCRIPTS)
            inputs.extend(f"examples/{s}" for s in self.scripts)
            inputs.extend(f"examples/{s}" for s in (*build.atlas_examples.NATIVE, "reader.json"))
            for module in ("atlas_examples.py", "atlas_examples.js"):
                shutil.copyfile(ROOT.parent / "scripts" / module, folder / module)
            for name in inputs:
                (folder / name).parent.mkdir(exist_ok=True, parents=True)
                shutil.copyfile(ROOT / name, folder / name)
            for name in ("agent_files/plans/notes.md", "data/other.json", "examples/notes.R",
                         "examples/data/extra.csv", "src/scratch.js"):
                (folder / name).parent.mkdir(exist_ok=True, parents=True)
                (folder / name).write_text("UNRELATED_INPUT", encoding="utf-8")
            subprocess.run([sys.executable, "-B", "build.py"], cwd=folder, check=True, stdout=subprocess.PIPE)
            for name, content in self.files.items():
                self.assertTrue((folder / name).read_bytes() == content, name)
            (folder / "index.html").write_text("stale", encoding="utf-8")
            check = subprocess.run([sys.executable, "-B", "build.py", "--check"], cwd=folder, capture_output=True)
            self.assertNotEqual(check.returncode, 0)
            self.assertIn(b"Rebuild index.html", check.stderr)
            self.assertEqual((folder / "index.html").read_text(), "stale")

    def test_evidence_bundle(self):
        with ZipFile(io.BytesIO(self.downloads["DEE-evidence.zip"])) as z:
            self.assertIsNone(z.testzip())
            csvs = {k + ".csv" for k in self.data}
            self.assertCountEqual(z.namelist(), csvs | {"REFERENCES.md", "dictionary.md"})
            for name in csvs:
                self.assertTrue(self.downloads[name] == z.read(name), name)
            self.assertEqual((ROOT / "data/dictionary.md").read_bytes(), z.read("dictionary.md"))
            refs = z.read("REFERENCES.md").decode().splitlines()
            for n, s in enumerate(self.data["sources"], 1):
                line = next(line for line in refs if line.startswith(f"{n}. "))
                self.assertIn(s["url"], line)
                self.assertIn(s["locator"], line)

    def test_extracted_examples(self):
        with ZipFile(io.BytesIO(self.downloads["DEE-examples.zip"])) as z, tempfile.TemporaryDirectory() as work:
            tables = {"facts", "sources", "labs", "calculations"}
            expected = self.scripts | set(build.atlas_examples.NATIVE) | {"README.md", "data/dictionary.md"} | {f"data/{t}.csv" for t in tables}
            self.assertCountEqual(z.namelist(), expected)
            self.assertIsNone(z.testzip())
            for name in expected:
                self.assertTrue((ROOT / "examples" / name).read_bytes() == z.read(name), name)
            z.extractall(work)
            for lab in self.data["labs"]:
                key = lab["id"]
                expected_rows = [f"{r['id']}\t{r['expected']:.1f}\t{r['unit']}" for r in self.data["calculations"]
                                 if r["lab"] == key]
                for cmd in ([sys.executable, "-B", key + ".py"], ["Rscript", "--vanilla", key + ".R"]):
                    output = subprocess.check_output(cmd, cwd=work, text=True)
                    self.assertEqual(output.splitlines(), expected_rows, cmd[-1])

    def test_guide_links_and_coverage(self):
        pdf = PdfReader(io.BytesIO(self.downloads["DEE-reference-guide.pdf"]))
        pages = {page.indirect_reference.idnum for page in pdf.pages}
        links, text = set(), []
        for page in pdf.pages:
            content = page.extract_text()
            self.assertIn("DEE", content)
            text.append(content)
            for obj in page["/Annots"]:
                a = obj.get_object()
                if "/Dest" in a:
                    self.assertIn(a["/Dest"][0].idnum, pages)
                else:
                    self.assertEqual(a["/A"]["/S"], "/URI")
                    links.add(a["/A"]["/URI"])
                x0, y0, x1, y1 = a["/Rect"]
                self.assertTrue(0 <= x0 < x1 <= page.mediabox.width and 0 <= y0 < y1 <= page.mediabox.height)
        self.assertIn("Benjamin Lewis", text[0])
        self.assertEqual(pdf.metadata.author, "Benjamin Lewis")
        library = {"https://gitbenlewis.github.io/reviews/", "https://gitbenlewis.github.io/reviews/#methodology"}
        self.assertEqual(links, {s["url"] for s in self.data["sources"]} | library)
        whole = " ".join(" ".join(text).split())
        for group in ("lessons", "cases", "studies", "labs"):
            for row in self.data[group]:
                self.assertIn(row["title"].replace("–", "-"), whole, row["id"])
        self.assertNotIn("Check your understanding", whole)
        for row in self.data["steps"]:
            self.assertIn(row["heading"].replace("–", "-"), whole, row["id"])


if __name__ == "__main__":
    unittest.main()
