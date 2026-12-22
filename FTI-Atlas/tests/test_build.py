"""Check the atlas build in disposable copies, including all embedded downloads."""

import base64
import csv
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build

TABLES = "proteins pathways drugs complexes timeline trials biomarkers resistance combinations sources".split()


class AtlasBuild(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        shutil.copytree(ROOT / "data", self.root / "data")

    def run_builder(self, *args, failure=""):
        result = subprocess.run([sys.executable, "-B", "build.py", *args], cwd=self.root,
                                text=True, capture_output=True)
        if failure:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(failure, result.stderr)
        else:
            self.assertEqual(result.returncode, 0, result.stderr)

    def test_offline_delivery(self):
        for name in ("build.py", "build_guide.py"):
            shutil.copyfile(ROOT / name, self.root / name)
        shutil.copytree(ROOT / "src", self.root / "src")
        self.run_builder()
        self.run_builder("--check")
        html = (self.root / "index.html").read_text(encoding="utf-8")
        payload, _ = json.JSONDecoder().raw_decode(html.split("const D=", 1)[1])
        data = build.read_data(self.root)
        structures = self.root / "data/structures"
        for drug in payload["drugs"]:
            mime, image = drug.pop("image").split(",", 1)
            self.assertEqual(mime, "data:image/png;base64")
            self.assertEqual(base64.b64decode(image, validate=True), (structures / drug["structure"]).read_bytes())
        for model in payload["complexes"]:
            self.assertEqual(model.pop("model"), json.loads((structures / model["file"]).read_bytes()))
        downloads = payload.pop("downloads")
        self.assertEqual(payload, data)
        sources = {s["id"]: s for s in data["sources"]}
        references = (self.root / "REFERENCES.md").read_text(encoding="utf-8")
        for key, source in sources.items():
            self.assertIn("**" + key + "**", references)
            self.assertIn(source["url"], references)

        tables = [name + ".csv" for name in TABLES]
        with zipfile.ZipFile(self.root / "output/data/FTI-evidence.zip") as archive:
            self.assertEqual(archive.namelist(), tables)
            for name in TABLES:
                path = self.root / "output/data" / (name + ".csv")
                self.assertEqual(archive.read(path.name), path.read_bytes())
                with path.open(encoding="utf-8-sig", newline="") as stream:
                    rows = list(csv.DictReader(stream))
                for row in rows:
                    if "refs" in row:
                        row["refs"] = row["refs"].splitlines()
                        for field in ("locator", "url"):
                            self.assertEqual(row.pop(field + "s").splitlines(),
                                             [sources[key][field] for key in row["refs"]])
                    if "nodes" in row:
                        row["nodes"] = row["nodes"].splitlines()
                self.assertEqual(rows, data[name], path.name)
        self.assertCountEqual([x["name"] for x in downloads], tables + ["FTI-evidence.zip", "FTI-reference-guide.pdf"])
        for item in downloads:
            folder = "pdf" if item["name"].endswith(".pdf") else "data"
            expected = (self.root / "output" / folder / item["name"]).read_bytes()
            self.assertEqual(base64.b64decode(item["href"].split(",", 1)[1], validate=True), expected)

        # A second build with unrelated working files must leave every deliverable identical.
        for name in ("agent_files/plans/local.PLAN.md", "src/other.js", "data/private.json",
                     "data/structures/extra.png", "output/data/notes.csv"):
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("PRIVATE_MARKER", encoding="utf-8")
        self.run_builder("--check")
        css = self.root / "src/style.css"
        with css.open("a", encoding="utf-8") as stream:
            stream.write("\n/* changed */\n")
        self.run_builder("--check", failure="index.html")
        self.assertEqual(html, (self.root / "index.html").read_text(encoding="utf-8"))
        source = {"example": "</script>/*APP*/"}
        rendered = build.standalone(self.root, source).decode()
        embedded = rendered.split("const D=", 1)[1].split("</script>", 1)[0]
        self.assertEqual(json.loads(embedded.rstrip(";")), source)

    def test_broken_records(self):
        path = self.root / "data/biology.json"
        original = path.read_bytes()
        cases = [
            (("sources", 1, "id"), "b-iso", "duplicate record ID"),
            (("sources", 1, "url"), "file:///private", "URL"),
            (("sources", 1, "locator"), "", "locator"),
            (("proteins", 0, "refs"), ["b-missing"], "Unknown or repeated source"),
            (("proteins", 0, "role"), "downstream", "alternative prenylation"),
            (("proteins", 0, "pathway"), "missing", "pathway"),
            (("chapters", 0, "quiz", "correct"), -1, "quiz"),
            (("chapters", 0, "quiz", "correct"), False, "quiz"),
            (("chapters", 0, "number"), 1, "chapter"),
        ]
        for keys, value, message in cases:
            with self.subTest(keys=keys, value=value):
                data = json.loads(original)
                row = data
                for key in keys[:-1]:
                    row = row[key]
                row[keys[-1]] = value
                path.write_text(json.dumps(data), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, message):
                    build.read_data(self.root)

    def test_structure_provenance(self):
        data = build.read_data(self.root)
        data["drugs"][0]["structure"] = "../private.png"
        with self.assertRaisesRegex(ValueError, "filename"):
            build.embed_structures(self.root, data)
        row = data["complexes"][0]
        path = self.root / "data/structures" / row["file"]
        model = json.loads(path.read_bytes())
        model["contacts"][0]["distance"] += 0.1
        path.write_text(json.dumps(model), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Contact distance"):
            build.checked_model(self.root, row)


if __name__ == "__main__":
    unittest.main()
