"""Check scientific joins, release boundaries and exported evidence without network access."""

import base64
import csv
import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build


class ExportTests(unittest.TestCase):
    def test_assay_csv(self):
        data = json.loads((ROOT / "data/reference.json").read_bytes())
        # Keep a measured zero distinct from a missing measurement.
        data["assays"] = [row for row in data["assays"] if row["id"] in ("r-test-her2-stain", "r-test-flt3")]
        payload = build.evidence_csv("assays", data)
        rows = {row["id"]: row for row in csv.DictReader(io.StringIO(payload.decode("utf-8-sig")))}
        self.assertEqual(rows["r-test-her2-stain"]["positive"], "0")
        self.assertEqual(rows["r-test-flt3"]["positive"], "")
        sources = {r["id"]: r for r in data["sources"]}
        for r in rows.values():
            for k in ("url", "locator"):
                self.assertEqual(r[k + "s"].splitlines(), [sources[s][k] for s in r["refs"].splitlines()])

    def test_structure(self):
        model = json.loads((ROOT / "data/structures/1S78.json").read_bytes())
        receptor = next(r for r in json.loads((ROOT / "data/reference.json").read_bytes())["receptors"]
                        if r["gene"] == "ERBB2")
        row = dict(file="1S78.json", pdb="1S78", refs=["pdb1S78"], chain="A", resolution="3.25", accession="P04626")
        self.assertEqual(build.checked_model(ROOT, row, receptor), model)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "data/structures/1S78.json"
            path.parent.mkdir(parents=True)
            model["contacts"][0]["distance"] += 1
            path.write_text(json.dumps(model), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Contact distance"):
                build.checked_model(Path(directory), row, receptor)
            for attribute, value, message in (("trace", {}, "chain trace"), ("privateNotes", "draft", "model fields")):
                path.write_text(json.dumps({**model, attribute: value}), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, message):
                    build.checked_model(Path(directory), row, receptor)
            model["residues"]["A"][1][2] = model["residues"]["A"][0][2]
            path.write_text(json.dumps(model), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "reference mapping"):
                build.checked_model(Path(directory), row, receptor)
        with self.assertRaisesRegex(ValueError, "Invalid structure file"):
            build.checked_model(ROOT, {**row, "file": "../../build.py"}, receptor)

    def test_refocus_co_detection(self):
        therapy = json.loads((ROOT / "data/therapy.json").read_bytes())
        therapy["resistance"] = [r for r in therapy["resistance"] if r["id"] == "t-res-fgfr"]
        rows = csv.DictReader(io.StringIO(build.evidence_csv("resistance", therapy).decode("utf-8-sig")))
        fgfr = next(row for row in rows if row["id"] == "t-res-fgfr")
        self.assertIn("Five had both (A, B, D, F and H", fgfr["observation"])
        self.assertIn("S092375342600013X-mmc1.xlsx", fgfr["urls"])
        self.assertIn("Table S1", fgfr["locators"])

    def test_source_id_matches_link(self):
        with self.assertRaisesRegex(ValueError, "accession"):
            build.check_source({"id": "p20602996", "year": "2010", "url": "https://pubmed.ncbi.nlm.nih.gov/26723242/"})

    def test_portable_html(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            src = root / "src"
            src.mkdir()
            (src / "index.html").write_text("<style>/*STYLE*/</style><script>const D=/*DATA*/;/*APP*/</script>")
            (src / "app.js").write_text("void 0")
            (src / "style.css").write_text("p { color: navy }")
            (src / "opening.js").write_text("function renderOpening() {}")
            (src / "opening.css").write_text("h1 { color: teal }")
            (src / "kit.js").write_text("function renderKIT() {}")
            (src / "kit.css").write_text(".kit-example { color: navy }")
            for name in ("biology", "pharmacology"):
                (src / f"{name}.js").write_text(f"// {name} lab script")
                (src / f"{name}.css").write_text(f"/* {name} lab style */")
            (src / "learning.js").write_text("function renderInvestigation() {}")
            (src / "learning.css").write_text(".investigation { color: navy }")
            (root / "agent_files").mkdir()
            (root / "agent_files/notes.txt").write_text("private marker")
            document = build.standalone(root, {"title": "</script><p>text", "sample": "α"}).decode()
            self.assertEqual(document.count("</script>"), 1)
            self.assertIn(r"\u003c/script>", document)
            self.assertNotIn("private marker", document)
            self.assertIn("function renderKIT()", document)
            self.assertIn(".kit-example", document)
            self.assertIn("function renderInvestigation()", document)
            self.assertIn("α", document)

    def test_deterministic_archive(self):
        data = json.loads((ROOT / "data/reference.json").read_bytes())
        tables = [(name + ".csv", build.evidence_csv(name, data)) for name in ("sources", "cohorts", "pairs")]
        payload = build.archive(tables)
        self.assertEqual(payload, build.archive(tables))
        with zipfile.ZipFile(io.BytesIO(payload)) as bundle:
            self.assertEqual(bundle.namelist(), [name for name, _ in tables])
            for name, body in tables:
                self.assertEqual(bundle.read(name), body)


class IntegratedTests(unittest.TestCase):
    def test_broken_joins(self):
        changes = [
            ("chapters", "privateNotes", "editorial only", "chapter fields"),
            ("pathways", "experimentId", "missing", "Pathway"),
            ("cases", "trialIds", ["absent"], "case links"),
            ("pairs", "eligible", -1, "partition"),
            ("trials", "positive", -1, "fraction"),
            ("assays", "refs", ["unknown"], "Unknown source"),
            ("measurements", "drugId", "t-drug-imatinib", "Measurement and intervention"),
            ("measurements", "unit", "", "pharmacology measurement"),
            ("investigations", "chapter", 0, "investigation or chapter"),
            ("investigations", "chapter", 22, "investigation or chapter"),
            ("trials", "registry", "NCT00000000", "registry links"),
        ]
        for table, key, value, message in changes:
            with self.subTest(table=table):
                data = build.read_data(ROOT)
                data[table][0][key] = value
                with self.assertRaisesRegex(ValueError, message):
                    build.validate(data)

    def test_missing_investigation(self):
        data = build.read_data(ROOT)
        data["investigations"] = [row for row in data["investigations"] if row["id"] != "A1"]
        with self.assertRaisesRegex(ValueError, "Missing investigation for A1"):
            build.validate(data)

    def test_family_context(self):
        data = build.read_data(ROOT)
        data["tissues"] = [row for row in data["tissues"] if row["gene"] != "STYK1"]
        with self.assertRaisesRegex(ValueError, "tissue example"):
            build.validate(data)

    def test_distinct_kit_assays(self):
        data = build.read_data(ROOT)
        rows = {row["id"]: row for row in data["assays"]}
        protein, exon = (rows["r-test-kit-" + key] for key in ("protein", "exon11"))
        self.assertEqual((protein["positive"], protein["total"]), (91, 94))
        self.assertEqual((exon["positive"], exon["total"]), (38, 94))
        self.assertIn("p14606094", set(protein["refs"]) & set(exon["refs"]))
        self.assertNotEqual(protein["method"], exon["method"])

    def test_downloads(self):
        data = build.read_data(ROOT)
        data["scratch"] = [{"id": "extra-private-marker"}]
        guide = (ROOT / "output/pdf" / build.GUIDE).read_bytes()
        files = build.downloads(data, guide)
        self.assertEqual(len(files), len(data["downloads"]))
        expected = {name + ".csv" for name in build.TABLES}
        with zipfile.ZipFile(io.BytesIO(files["output/data/" + build.EVIDENCE])) as archive:
            self.assertCountEqual(archive.namelist(), expected)
            for name in expected:
                self.assertEqual(archive.read(name), files["output/data/" + name])
                self.assertNotIn(b"extra-private-marker", archive.read(name))
        with zipfile.ZipFile(io.BytesIO(files["output/data/" + build.EXAMPLES])) as example:
            self.assertCountEqual(example.namelist(), ["README.md", "compare.py", "pairs.csv", *build.atlas_examples.NATIVE])
            self.assertEqual(example.read("pairs.csv"), files["output/data/pairs.csv"])
        for item in data["downloads"]:
            name = item["name"]
            folder = "pdf" if name == build.GUIDE else "data"
            self.assertEqual(base64.b64decode(item["uri"].split(",", 1)[1]), files["output/" + folder + "/" + name])


if __name__ == "__main__":
    unittest.main()
