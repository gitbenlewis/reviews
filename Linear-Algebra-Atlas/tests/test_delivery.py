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

import numpy as np

import build

ROOT = build.ROOT
META = json.loads((ROOT / "chapter.json").read_text(encoding="utf-8"))
FILES = {name: ROOT / path for name, path in META["resources"].items()}


def records(name):
    return json.loads((ROOT / "data" / f"{name}.json").read_text(encoding="utf-8"))


class LessonContract(unittest.TestCase):
    def test_relationships(self):
        data = build.data_for_reader(records("results"))
        build.validate(data)
        parts = data["lessons"]
        exercises = {e["id"] for e in data["exercises"]}
        labs = {b["id"] for b in data["labs"]}
        used = set()
        for part in parts:
            self.assertIn(part["part"], exercises)
            local = {b["id"] for b in data["labs"] if (b["id"] + 1)//2 == part["part"]}
            self.assertTrue(local and local <= {l["lab"] for l in part["lessons"]})
            for l in part["lessons"]:
                self.assertIn(l["lab"], labs)
                self.assertTrue(l["work"] and l["checks"] and l["python"] and l["r"])
                self.assertEqual(len(l["checks"]), 2, "Calculation and interpretation")
                used.add(l["lab"])
                for c in l["checks"]:
                    self.assertNotIn(c["why"], c["options"])
        self.assertEqual(labs, used)
        self.assertTrue(all(g["lab"] in labs for g in data["reference"]))

    @unittest.skipUnless(shutil.which("Rscript"), "Install-free paired check needs an existing Rscript")
    def test_matching_snippets(self):
        snippets = [l for p in records("lessons") for l in p["lessons"]]
        commands = ["options(digits=17)"]
        for lesson in snippets:
            commands.append("cat(as.numeric(t({" + lesson["r"] + "})), '\\n')")
        answer = subprocess.run(["Rscript", "--vanilla", "-"], text=True, input="\n".join(commands),
                                check=True, capture_output=True).stdout.splitlines()
        for lesson, line in zip(snippets, answer, strict=True):
            expr = lesson["python"].splitlines()
            namespace = {"np": np}
            exec("\n".join(expr[:-1]), namespace)
            py = np.asarray(eval(expr[-1], namespace)).ravel()
            np.testing.assert_allclose(py, np.fromstring(line, sep=" "), atol=1e-11, err_msg=lesson["title"])


class Delivery(unittest.TestCase):
    def test_archive_languages(self):
        with ZipFile(FILES["examples"]) as archive:
            members = archive.namelist()
        languages = set()
        if any(n.endswith(".py") and not n.endswith("python_rust.py") for n in members):
            languages.add("Python")
        if any(n.endswith(".R") for n in members):
            languages.add("R")
        if any(n.endswith("rust/src/main.rs") for n in members):
            languages.add("Rust")
        if any(n.endswith("python_rust.py") for n in members):
            self.assertTrue(any(n.endswith("rust/bindings/src/lib.rs") for n in members))
            languages.add("Python + Rust")
        self.assertEqual(languages, set(META["exampleLanguages"]))
        self.assertIn("examples/project.rs", members)
        self.assertIn("examples/call_rust.py", members)

    def test_bundles_and_provenance(self):
        self.assertEqual(META["status"], "published")
        html = FILES["offline"].read_text(encoding="utf-8")
        self.assertNotIn("Local draft", html)
        package = json.loads(re.search(r'id="bundles">([^<]+)</script>', html).group(1))
        template = base64.b64decode(package["offline"]).decode("utf-8")
        restored = template.replace('id="bundles">{}', 'id="bundles">' + build.encode(package), 1)
        self.assertTrue(restored == html, "Offline reader should reproduce its own bytes")
        for key in ("guide", "evidence", "examples"):
            self.assertEqual(base64.b64decode(package[key]), FILES[key].read_bytes(), key)
        self.assertNotRegex(html, r"(/Users/|agent_files/|[.]PLAN[.]md|<script[^>]+ src=)")
        with ZipFile(FILES["examples"]) as ex, ZipFile(FILES["evidence"]) as ev:
            for z in (ex, ev):
                self.assertIsNone(z.testzip())
                self.assertEqual(len(z.namelist()), len(set(z.namelist())))
                for member in z.namelist():
                    path = Path(member)
                    self.assertIn(path.parts[0], ("examples", "data"))
                    self.assertNotIn("..", path.parts)
                    self.assertNotRegex(member, r"agent_files|[.]PLAN[.]md|__pycache__|[.]pyc")
                    content = z.read(member)
                    self.assertNotIn(b"/Users/", content)
                    self.assertEqual(content, (ROOT / path).read_bytes())
                    content.decode("utf-8")
                self.assertIn("data/LGPL-2.1.txt", z.namelist())
                for key in ("wine", "airway"):
                    source = json.loads(z.read("data/manifest.json"))[key]
                    self.assertTrue(source["license"] and source["retrieved"] and source["changes"])
            for name in set(ex.namelist()) & set(ev.namelist()):
                self.assertEqual(ex.read(name), ev.read(name))

    def test_clean_extraction(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "tests") as folder:
            tmp = Path(folder)
            with ZipFile(FILES["examples"]) as archive:
                archive.extractall(tmp)
            command = [sys.executable, "-B", "examples/check.py"]
            if not shutil.which("Rscript"):
                command.extend(["--only", "python"])
            if shutil.which("rustc"):
                command.append("--rust")
            subprocess.run(command, cwd=tmp, check=True, stdout=subprocess.PIPE)
            change = tmp / "data/teaching.csv"
            rows = list(csv.reader(io.StringIO(change.read_text(encoding="utf-8"))))
            rows[1][1] = str(int(rows[1][1])+1)
            with change.open("w", newline="") as file:
                csv.writer(file).writerows(rows)
            commands = [[sys.executable, "-B", "examples/atlas.py", "E01"]]
            if shutil.which("Rscript"):
                commands.append(["Rscript", "--vanilla", "examples/atlas.R", "E01"])
            for c in commands:
                out = subprocess.check_output(c, cwd=tmp, text=True)
                self.assertIn("E01.first\t15\n", out)
