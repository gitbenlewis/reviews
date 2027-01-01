"""Check the offline RAS build and reject broken evidence in disposable copies."""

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


TABLES = ("sources chapters timeline isoforms variants assays pathways drugs complexes combinations "
          "trials cases biomarkers resistance authorizations cohorts frequencies comutations exercises").split()
EXAMPLES = ["examples/README.md", "examples/ras_lab.py", "examples/ras_lab.R"] + [
    f"data/examples/{name}.csv"
    for name in "variants mixtures clones dependencies screen rna phospho cells plasma".split()
]


class Review(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        shutil.copytree(ROOT / "data", self.root / "data")
        shutil.copytree(ROOT / "examples", self.root / "examples")

    def test_relapse_mutations_count_each_child_once(self):
        data = build.read_data(self.root)
        row = next(trial for trial in data["trials"] if trial["id"] == "c-all")
        # One child carried mutations in both KRAS and FLT3 (Irving et al., Table 1).
        self.assertEqual((row["positive"], row["total"]), (30 + 30 + 10 + 9 - 1, 206))
        self.assertIn("78/206", row["estimate"])
        self.assertIn("abstract gives 76", row["estimate"])

    def test_codebreak_300_corrected_dose_comparisons(self):
        data = build.read_data(self.root)
        row = next(trial for trial in data["trials"] if trial["id"] == "c-cb300")
        self.assertEqual(row["registry"], "NCT05198934")
        self.assertIn("c-cb300-correction", row["refs"])
        self.assertIn("2.0 months with standard care", row["estimate"])
        self.assertIn("0.48 (95% CI 0.30–0.78)", row["uncertainty"])
        self.assertIn("0.59 (0.37–0.95)", row["uncertainty"])
        self.assertIn("0.03125", row["uncertainty"])

    def test_data_and_links(self):
        data = build.read_data(self.root)
        self.assertEqual([s["id"] for s in data["sources"][:12]], [
            "p9690470", "p8332195", "p9219684", "p8413257", "pdb6OIM", "p28630043",
            "p34096690", "p34919824", "p16434492", "p33750196", "p32430388", "p26841430",
        ])
        self.assertEqual([c["number"] for c in data["chapters"]], list(range(1, 23)))
        self.assertEqual(set(data["examples"]), set(EXAMPLES[3:]))
        rates = {(r["gene"], r["condition"]): (r["value"], r["lower"], r["upper"])
                 for r in data["assays"] if r["group"] == "johnson-2017"}
        self.assertEqual(rates, {
            ("KRAS", "alone"): (6, 4, 7), ("KRAS", "raf-rbd"): (11, 10, 13),
            ("NRAS", "alone"): (6, 4, 8), ("NRAS", "raf-rbd"): (6, 5, 7),
            ("HRAS", "alone"): (16, 13, 19), ("HRAS", "raf-rbd"): (14, 12, 15),
        })
        original = {r["id"]: (r["positive"], r["total"]) for r in data["trials"]}
        self.assertEqual([original[k] for k in ("c-lung", "c-colorectal", "c-leukemia", "c-head-neck")],
                         [(46, 124), (6, 62), (257, 2502), (11, 20)])

    def test_invalid_sources_chapters_and_rates(self):
        self.rejected("biology", [
            (("sources", 1, "id"), "p14243400", "duplicate record ID"),
            (("sources", 0, "url"), "file:///private", "URL"),
            (("sources", 0, "url"), "https://pubmed.ncbi.nlm.nih.gov/999999999/", "identifier"),
            (("sources", 0, "locator"), "", "locator"),
            (("chapters", 0, "number"), 2, "numbering"),
            (("chapters", 0, "sections", 0, "refs"), ["p9999999999"], "Unknown source"),
            (("chapters", 0, "takeaway"), " ", "takeaway"),
            (("chapters", 0, "sections", 0, "text"), "", "text"),
            (("variants", 0, "isoforms"), ["b-hras"], "isoform"),
            (("assays", 0, "upper"), 1, "interval"),
            (("assays", 0, "uncertainty"), "95% CI", "68%"),
            (("assays", 0, "unit"), "s⁻¹", "units"),
        ])

    def rejected(self, category, changes):
        path = self.root / "data" / f"{category}.json"
        original = path.read_bytes()
        for keys, value, message in changes:
            with self.subTest(keys=keys, value=value):
                obj = json.loads(original)
                row = obj
                for key in keys[:-1]:
                    row = row[key]
                row[keys[-1]] = value
                path.write_text(json.dumps(obj), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, message):
                    build.read_data(self.root)
        path.write_bytes(original)

    def test_inconsistent_clinical_and_cohort_records(self):
        self.rejected("clinical", [
            (("trials", 0, "positive"), -1, "numerator"),
            (("trials", 0, "total"), None, "denominator"),
            (("trials", 0, "positive"), True, "numerator"),
            (("trials", 0, "estimate"), "46/1240 (3.7%)", "estimate"),
            (("trials", 0, "estimate"), "46/124 (73.1%)", "percentage"),
            (("trials", 0, "statusDate"), "2027-01", "verification month"),
            (("cases", 0, "trialIds"), ["c-missing"], "Unknown trial"),
            (("authorizations", 0, "date"), "2027-01-01", "cutoff"),
        ])
        self.rejected("research", [
            (("frequencies", 0, "eligible"), 0, "denominator"),
            (("frequencies", 0, "cohortId"), "r-missing", "cohort"),
            (("comutations", 0, "both"), -1, "co-occurrence"),
            (("exercises", 0, "file"), "../extra.csv", "Exercise files"),
        ])
        self.rejected("therapy", [
            (("complexes", 0, "accession"), "P01116", "accession"),
            (("complexes", 0, "variant"), "K999R", "variant"),
            (("drugs", 2, "date"), "1990-05-01", "Study update date"),
        ])
        pilot = self.root / "data/evidence.csv"
        pilot.write_text(pilot.read_text().replace("46,124,", "45,124,"), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "pilot observation"):
            build.read_data(self.root)

    def test_cohort_selectors(self):
        data = build.read_data(self.root)
        sources = {s["id"]: s for s in data["sources"]}
        row = next(r for r in data["comutations"] if r["neither"])
        row["neither"] -= 1
        row["partnerOnly"] += 1
        with self.assertRaisesRegex(ValueError, "partner total"):
            build.check_cohorts(data, sources)
        data["comutations"].remove(row)
        with self.assertRaisesRegex(ValueError, "Missing co-occurrence table"):
            build.check_cohorts(data, sources)

    def test_structure_integrity(self):
        data = build.read_data(self.root)
        structure = next(r for r in data["complexes"] if r["pdb"] == "6OIM")
        path = self.root / "data/structures/6OIM.json"
        original = path.read_bytes()
        for fields, value, message in [
            (("contacts", 0, "distance"), 99, "Contact distance"),
            (("bonds", 0, 0), -1, "atom index"),
            (("residues", "A", 0, 0), 55, "residue mapping"),
            (("residues", "A", 11, 1), "GLY", "Substitution"),
        ]:
            with self.subTest(fields=fields):
                obj = json.loads(original)
                row = obj
                for key in fields[:-1]:
                    row = row[key]
                row[fields[-1]] = value
                path.write_text(json.dumps(obj), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, message):
                    build.checked_model(self.root, structure)
        path.write_bytes(original)
        data["drugs"][0]["structure"] = "../private.png"
        with self.assertRaisesRegex(ValueError, "drawing filename"):
            build.embed_structures(self.root, data)

    def test_example_data_and_archive(self):
        data = build.read_data(self.root)
        files = build.evidence_files(self.root, data)
        path = self.root / "output.zip"
        path.write_bytes(files["output/data/RAS-examples.zip"])
        with zipfile.ZipFile(path) as archive:
            expected = EXAMPLES + ["examples/" + n for n in build.atlas_examples.NATIVE]
            self.assertEqual(archive.namelist(), expected)
            for name in expected:
                self.assertEqual(archive.read(name), (self.root / name).read_bytes())
            extracted = self.root / "RAS examples"
            archive.extractall(extracted)
        py = subprocess.check_output([sys.executable, "-B", extracted / "examples/ras_lab.py"], cwd=self.root)
        if shutil.which("Rscript"):
            r = subprocess.check_output(["Rscript", "--vanilla", extracted / "examples/ras_lab.R"], cwd=self.root)
            self.assertEqual(py.splitlines(), r.splitlines())
        sample = self.root / "data/examples/variants.csv"
        sample.write_text(sample.read_text().replace("synthetic", "clinical", 1), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "synthetic"):
            build.read_data(self.root)

    def test_csv_roundtrip(self):
        data = build.read_data(self.root)
        sources = {s["id"]: s for s in data["sources"]}
        archive = self.root / "tables.zip"
        files = build.evidence_files(self.root, data)
        archive.write_bytes(files["output/data/RAS-evidence.zip"])
        with zipfile.ZipFile(archive) as bundle:
            self.assertEqual(bundle.namelist(), [name + ".csv" for name in TABLES])
            for name in TABLES:
                content = files["output/data/" + name + ".csv"]
                self.assertEqual(bundle.read(name + ".csv"), content)
                rows = list(csv.DictReader(content.decode("utf-8-sig").splitlines(keepends=True)))
                for row in rows:
                    if "refs" in row:
                        refs = row["refs"].splitlines()
                        for field in ("locator", "url"):
                            self.assertEqual(row.pop(field + "s").splitlines(), [sources[key][field] for key in refs])
                if name == "chapters":
                    self.assertEqual(len(rows), sum(len(c["sections"]) for c in data["chapters"]))
                    for row in rows:
                        ch = data["chapters"][int(row["number"]) - 1]
                        section = ch["sections"][int(row["section"]) - 1]
                        self.assertEqual((row["chapter"], row["takeaway"], row["text"]),
                                         (ch["title"], ch["takeaway"], section["text"]))
                else:
                    self.assertEqual(len(rows), len(data[name]))
                    for row, original in zip(rows, data[name]):
                        for key, value in original.items():
                            if isinstance(value, list):
                                self.assertEqual(row[key].splitlines(), value)
                            else:
                                self.assertEqual(row[key], "" if value is None else str(value))

    def test_delivery(self):
        for name in ("build.py", "build_guide.py"):
            shutil.copyfile(ROOT / name, self.root / name)
        for module in ("atlas_examples.py", "atlas_examples.js"):
            shutil.copyfile(ROOT.parent / "scripts" / module, self.root / module)
        shutil.copytree(ROOT / "src", self.root / "src")
        cmd = [sys.executable, "-B", "build.py"]
        subprocess.run(cmd, cwd=self.root, check=True)
        html = (self.root / "index.html").read_text(encoding="utf-8")
        payload, _ = json.JSONDecoder().raw_decode(html.split("const D=", 1)[1])
        downloads = payload.pop("downloads")
        expected = build.read_data(self.root)
        structures = self.root / "data/structures"
        self.assertEqual(payload.pop("structures"), {
            r["pdb"]: json.loads((structures / r["file"]).read_bytes()) for r in expected["complexes"]})
        images = payload.pop("images")
        self.assertEqual(set(images), {r["structure"] for r in expected["drugs"] if r["structure"]})
        for name, uri in images.items():
            self.assertTrue(uri.startswith("data:image/png;base64,"))
            self.assertEqual(base64.b64decode(uri.split(",", 1)[1], validate=True), (structures / name).read_bytes())
        self.assertEqual(payload, expected)
        references = (self.root / "REFERENCES.md").read_text(encoding="utf-8")
        for source in payload["sources"]:
            self.assertIn("**" + source["id"] + "**", references)
            self.assertIn(source["url"], references)
        self.assertCountEqual([x["name"] for x in downloads], [name + ".csv" for name in TABLES] +
                              ["RAS-evidence.zip", "RAS-examples.zip", "RAS-reference-guide.pdf"])
        for item in downloads:
            folder = "pdf" if item["name"].endswith(".pdf") else "data"
            content = (self.root / "output" / folder / item["name"]).read_bytes()
            self.assertEqual(base64.b64decode(item["uri"].split(",", 1)[1], validate=True), content)

        # Unrelated local files must not enter any page, table, archive or guide.
        for name in ("agent_files/plans/local.PLAN.md", "examples/extra.py", "src/other.js",
                     "data/examples/extra.csv", "data/private.json", "data/structures/extra.png", "output/data/notes.csv"):
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("PRIVATE_MARKER", encoding="utf-8")
        subprocess.run(cmd + ["--check"], cwd=self.root, check=True)
        stale = self.root / "output/data/assays.csv"
        stale.write_bytes(b"older table")
        missing = self.root / "output/data/RAS-examples.zip"
        missing.rename(self.root / "prior-examples.zip")
        with (self.root / "src/style.css").open("a", encoding="utf-8") as stream:
            stream.write("\n/* changed */\n")
        result = subprocess.run(cmd + ["--check"], cwd=self.root, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("index.html", result.stderr)
        self.assertIn(stale.name, result.stderr)
        self.assertIn(missing.name, result.stderr)
        self.assertFalse(missing.exists())
        self.assertEqual(stale.read_bytes(), b"older table")
        self.assertEqual(html, (self.root / "index.html").read_text(encoding="utf-8"))
        special = {"text": "</script><script>/*APP*/"}
        rendered = build.standalone(self.root, special).decode()
        self.assertEqual(json.loads(rendered.split("const D=", 1)[1].split("</script>", 1)[0].rstrip(";")), special)


if __name__ == "__main__":
    unittest.main()
