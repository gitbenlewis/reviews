"""Check downloadable public artifacts and independent numeric implementations."""

import base64
import csv
import hashlib
import io
import json
import math
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

from PIL import Image
from pypdf import PdfReader

import build

ROOT = build.ROOT
DATA = build.load_data()
INDEX = (ROOT / "index.html").read_text(encoding="utf-8")


def payload(name):
    start = f'<script id="{name}" type="application/json">'
    return json.loads(INDEX.split(start, 1)[1].split("</script>", 1)[0])


def run(*args, cwd=ROOT, data=None):
    return subprocess.run(args, input=data, text=True, stdout=subprocess.PIPE, cwd=cwd, check=True).stdout


class ReaderTests(unittest.TestCase):
    def test_offline_inputs_match(self):
        self.assertEqual(payload("evidence"), DATA)
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/Chromatin-Atlas/">'
        self.assertEqual(INDEX.count(canonical), 1)
        self.assertNotRegex(INDEX.replace(canonical, ''), r'<(?:script|link|img|iframe)\b[^>]*\s(?:src|href)="https?://')
        self.assertNotRegex(INDEX, r'agent_files|\.PLAN\.md|/Users/|/private/tmp/|127\.0\.0\.1')
        assets = payload("assets")
        for key, name in (("pdf", build.GUIDE), ("examples", build.EXAMPLES), ("evidence", build.EVIDENCE),
                          ("molecule", "src/nucleosome.webp")):
            a = assets[key]
            content = base64.b64decode(a["content"], validate=True)
            self.assertEqual(a["name"], Path(name).name)
            self.assertEqual(len(content), a["bytes"])
            self.assertEqual(content, (ROOT / name).read_bytes(), name)
        self.assertEqual(build.bibliography(DATA), (ROOT / "REFERENCES.md").read_bytes())

    def test_cover(self):
        meta = json.loads((ROOT / "chapter.json").read_text())
        with Image.open(ROOT.parent / "assets/covers" / meta["artwork"]) as art:
            self.assertEqual(art.format, "WEBP")
            self.assertEqual(art.size, (560, 560))
            art.load()

    def test_download_contents(self):
        with ZipFile(ROOT / build.EXAMPLES) as lab, ZipFile(ROOT / build.EVIDENCE) as evidence:
            for archive in (lab, evidence):
                self.assertIsNone(archive.testzip())
                members = archive.namelist()
                self.assertEqual(len(members), len(set(members)))
                manifest = {}
                for line in archive.read("SHA256SUMS.txt").decode().splitlines():
                    digest, name = line.split("  ", 1)
                    manifest[name] = digest
                self.assertEqual(set(members), manifest.keys() | {"SHA256SUMS.txt"})
                for name, digest in manifest.items():
                    self.assertFalse(PurePosixPath(name).is_absolute())
                    self.assertNotRegex(name, r"\.\.|agent_files|\.PLAN|__pycache__|\\")
                    contents = archive.read(name)
                    self.assertEqual(hashlib.sha256(contents).hexdigest(), digest)
                    self.assertNotRegex(contents.decode(), r"agent_files|\.PLAN\.md|/Users/|/private/tmp/")
                    if name.endswith(".csv"):
                        reader = csv.reader(io.StringIO(contents.decode()))
                        header = next(reader)
                        self.assertEqual(len(header), len(set(header)), name)
                        for row in reader:
                            self.assertEqual(len(row), len(header), name)
            for name in build.LAB_INPUTS:
                path = f"data/{name}.csv"
                self.assertEqual(lab.read(path), evidence.read(path), path)

    def test_guide_navigation(self):
        pdf = PdfReader(ROOT / build.GUIDE)
        self.assertIn("Chromatin", pdf.metadata.title)
        pages = {p.indirect_reference.idnum for p in pdf.pages}
        urls, destinations = set(), set()
        for p in pdf.pages:
            for annotation in p.get("/Annots", []):
                a = annotation.get_object()
                left, bottom, right, top = a["/Rect"]
                self.assertTrue(0 <= left < right <= p.mediabox.width)
                self.assertTrue(0 <= bottom < top <= p.mediabox.height)
                if "/Dest" in a:
                    destinations.add(a["/Dest"][0].idnum)
                else:
                    self.assertEqual(a["/A"]["/S"], "/URI")
                    urls.add(a["/A"]["/URI"])
        self.assertTrue(destinations and destinations <= pages)
        self.assertEqual(urls, {s["url"] for s in DATA["sources"]} | {
            "https://creativecommons.org/licenses/by/4.0/",
            "https://gitbenlewis.github.io/reviews/",
            "https://gitbenlewis.github.io/reviews/#methodology",
        })
        self.assertEqual(pdf.metadata.author, "Benjamin Lewis")
        text = "\n".join(p.extract_text() for p in pdf.pages)
        self.assertNotRegex(text, r"\ufffd|agent_files|\.PLAN\.md|/Users/")
        self.assertNotRegex(text, r"(?i)two checks|guided cases?|check your reasoning")
        self.assertIn("CpG identity after remapping", text)
        for item in DATA["lessons"] + DATA["exercises"] + DATA["cases"]:
            self.assertRegex(text, r"\b" + re.escape(item["id"]) + r"\b")

    def test_worked_results(self):
        with tempfile.TemporaryDirectory() as dest:
            with ZipFile(ROOT / build.EXAMPLES) as archive:
                archive.extractall(dest)
            python = json.loads(run(sys.executable, "-B", "analyze.py", cwd=dest))
            r_output = run("Rscript", "--vanilla", "analyze.R", cwd=dest)
            r = {k: list(map(float, xs)) for k, *xs in (row.split("\t") for row in r_output.splitlines())}
        js = json.loads(run("node", "tests/metrics.cjs", data=json.dumps(payload("evidence"))))
        for output in (python, r, js):
            self.assertEqual(set(output), {x["id"] for x in DATA["exercises"]})
        for lab in DATA["exercises"]:
            key = lab["id"]
            for field, a, b, c in zip(lab["fields"], python[key], r[key], js[key], strict=True):
                for other in (b, c):
                    self.assertTrue(math.isclose(a, other, rel_tol=1e-12, abs_tol=1e-13),
                                    (key, field["label"], a, other))
