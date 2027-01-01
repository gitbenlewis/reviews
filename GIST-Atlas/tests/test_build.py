"""Scientific and packaging checks for the offline GIST reader."""

import base64
import copy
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

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


def contents(payload):
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        return {name: archive.read(name) for name in archive.namelist()}


def table(payload):
    return list(csv.DictReader(io.StringIO(payload.decode("utf-8-sig"), newline="")))


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.read_data()
        cls.files = build.add_downloads(build.ROOT, cls.data, b"test payload")
        cls.csv = contents(cls.files["output/data/" + build.EVIDENCE])

    def test_first_citation_orders_sources_and_consolidates_locators(self):
        data = {name: [] for name in build.TABLES}
        data["sources"] = [
            dict(id="a", url="https://example.org/study", locator="Table 1."),
            dict(id="b", url="https://example.org/protocol", locator="Design."),
            dict(id="c", url="https://example.org/study", locator="Figure 2."),
        ]
        data["chapters"] = [dict(sections=[dict(refs=["b", "c", "a"])])]
        build.resolve_sources(data)
        self.assertEqual([s["id"] for s in data["sources"]], ["b", "a"])
        self.assertEqual(data["sources"][1]["locator"], "Table 1. Figure 2.")
        section = data["chapters"][0]["sections"][0]
        self.assertEqual(section["refs"], ["b", "a"])
        section["refs"] = ["unknown"]
        with self.assertRaisesRegex(ValueError, "Missing citation"):
            build.resolve_sources(data)

    def test_exported_sources_and_registrations_resolve(self):
        sources = {s["id"]: s for s in table(self.csv["sources.csv"])}
        self.assertEqual([s["id"] for s in self.data["sources"]], list(sources))
        for name, payload in self.csv.items():
            if name == "sources.csv":
                continue
            for record in table(payload):
                refs = record["refs"].splitlines()
                self.assertTrue(refs, name)
                self.assertEqual(record["urls"].splitlines(), [sources[k]["url"] for k in refs])
                self.assertEqual(record["locators"].splitlines(), [sources[k]["locator"] for k in refs])
                if name == "trials.csv" and record["registry"]:
                    for nct in record["registry"].split(", "):
                        self.assertRegex(nct, r"^NCT\d{8}$")
                        self.assertIn("https://clinicaltrials.gov/study/" + nct, record["urls"].splitlines())

    def test_persist5_distinguishes_event_attribution(self):
        trial = next(row for row in table(self.csv["trials.csv"]) if row["id"] == "c-persist5")
        self.assertIn("45 of 91", trial["safety"])
        self.assertIn("17 with events attributed to imatinib", trial["safety"])
        self.assertIn("PMC6440723", trial["urls"])

    def test_zero_responses_and_unreported_counts_remain_distinct(self):
        trials = {row["id"]: row for row in table(self.csv["trials.csv"])}
        self.assertEqual((trials["c-cassier"]["positive"], trials["c-cassier"]["total"]), ("0", "31"))
        self.assertEqual((trials["c-insight"]["positive"], trials["c-insight"]["total"]), ("", ""))
        data = copy.deepcopy(self.data)
        for a, n in [(0, 0), (1, None), (None, 1), (4, 3)]:
            data["trials"][0].update(positive=a, total=n)
            with self.assertRaisesRegex(ValueError, "response denominator"):
                build.validate_tables(data)

    def test_aggregate_units_and_overlap(self):
        for field, value in [("fractional", -1), ("peopleTested", 1000), ("portalLoss", -1),
                             ("overlap", 900), ("detected", 1000)]:
            data = copy.deepcopy(self.data)
            data["counts"][0][field] = value
            with self.assertRaisesRegex(ValueError, "populations or events"):
                build.validate_counts(data)
        data = copy.deepcopy(self.data)
        data["subsets"][0]["both"] += 1
        with self.assertRaisesRegex(ValueError, "partition"):
            build.validate_counts(data)
        data = copy.deepcopy(self.data)
        data["plasma"][-1]["people"] = data["plasma"][-2]["people"] + 1
        with self.assertRaisesRegex(ValueError, "nested"):
            build.validate_counts(data)

    def test_each_gene_selectable_for_every_group(self):
        data = copy.deepcopy(self.data)
        data["counts"].append(dict(data["counts"][0], id="different-id"))
        with self.assertRaisesRegex(ValueError, "Repeated gene"):
            build.validate_counts(data)
        data["counts"].pop()
        data["counts"].pop()
        with self.assertRaisesRegex(ValueError, "gene selector"):
            build.validate_counts(data)

    def test_model_absence_and_alternate_positions(self):
        data = copy.deepcopy(self.data)
        rows = {r["id"]: r for r in data["measurements"]}
        val = rows["m-1t46-654"]
        self.assertEqual((val["distance"], val["alternateDistance"]), (3.899, 2.902))
        val["alternateDistance"] = val["distance"]
        with self.assertRaisesRegex(ValueError, "nearest modeled atoms"):
            build.read_coordinates(build.ROOT, data)
        val["alternateDistance"] = 2.902
        for key in ("m-1t46-557", "m-1t45-557"):
            rows[key]["distance"] = 0
            with self.assertRaisesRegex(ValueError, "Unmeasurable"):
                build.read_coordinates(build.ROOT, data)
            rows[key]["distance"] = None

    def test_teaching_examples_respect_their_scope(self):
        risk = {r["id"]: r for r in self.data["risk"]}
        gastric, bowel = risk["e-gastric"], risk["e-jejunal"]
        for key in ("diameter", "mitoses", "rupture"):
            self.assertEqual(gastric[key], bowel[key])
        self.assertEqual((gastric["rate"], bowel["rate"]), (3.6, 24))
        for case_id in ("e-rupture", "e-pretreated", "e-rectal"):
            self.assertIsNone(risk[case_id]["rate"])
        for row in self.data["imaging"]:
            decrease = 1 - row["followMm"] / row["baselineMm"]
            if row["newLesion"]:
                self.assertEqual((row["recist"], row["choi"]), ("Progression", "Progression"))
            elif not row["matched"]:
                self.assertEqual(row["choi"], "Withheld")
            elif row["nodule"]:
                self.assertEqual(row["choi"], "Progression")
            else:
                self.assertEqual(row["recist"] == "Partial response", decrease >= 0.30)
                density = 1 - row["followHu"] / row["baselineHu"]
                self.assertEqual(row["choi"] == "Partial response", decrease >= 0.10 or density >= 0.15)

    def test_stages_and_specimen_interpretations_survive_csv_export(self):
        cases = table(self.csv["cases.csv"])
        for case in self.data["cases"]:
            observed = [row for row in cases if row["id"] == case["id"]]
            self.assertEqual([r["observation"] for r in observed], [r["observation"] for r in case["stages"]])
        for original, row in zip(self.data["specimens"], table(self.csv["specimens.csv"]), strict=True):
            self.assertEqual(row["interpretation"], original["interpretation"])
            self.assertEqual(row["explanation"], original["explanation"])

    def test_only_declared_downloads_are_embedded(self):
        self.assertEqual(set(self.csv), {name + ".csv" for name in build.TABLES})
        files = {Path(path).name: payload for path, payload in self.files.items()}
        self.assertEqual(sorted(files), sorted(item["name"] for item in self.data["downloads"]))
        for item in self.data["downloads"]:
            self.assertEqual(base64.b64decode(item["uri"].partition(",")[2], validate=True), files[item["name"]])
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            shutil.copytree(build.ROOT / "examples", root / "examples")
            (root / "examples/notes.txt").write_text("Extra file outside the bundle.")
            self.assertEqual(build.add_downloads(root, dict(self.data), b"test payload"), self.files)

    def test_archive_runs_in_a_separate_folder(self):
        examples = contents(self.files["output/data/" + build.EXAMPLES])
        self.assertEqual(examples.keys(), {"README.md", "gist_lab.py", "gist_lab.R"}
                         | {k + ".csv" for k in build.EXAMPLE_TABLES} | set(build.atlas_examples.NATIVE))
        with tempfile.TemporaryDirectory(prefix="GIST lab ") as tmp:
            root = Path(tmp)
            for name, payload in examples.items():
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_bytes(payload)
                if name.endswith(".csv"):
                    self.assertEqual(self.csv[name], payload)
            py = subprocess.check_output([sys.executable, "-B", root / "gist_lab.py"], text=True)
            for row in csv.DictReader(io.StringIO(py), delimiter="\t"):
                n, d = int(row["numerator"]), int(row["denominator"])
                self.assertEqual(row["percent"], f"{100 * n / d:.4f}" if d else "NA")
            if shutil.which("Rscript"):
                r = subprocess.check_output(["Rscript", "--vanilla", root / "gist_lab.R"], text=True)
                self.assertEqual(py, r)

    def test_spreadsheet_and_script_boundaries(self):
        data = copy.deepcopy(self.data)
        data["sources"][0]["title"] = "  =1+2"
        with self.assertRaisesRegex(ValueError, "spreadsheet prefix"):
            build.evidence_csv(data, "sources")
        payload = {"title": "</script><b>Example</b>"}
        html = build.standalone(build.ROOT, payload).decode()
        self.assertNotIn(payload["title"], html)
        serialized = re.search(r"const D=(.*?);</script>", html).group(1)
        self.assertEqual(json.loads(serialized), payload)


if __name__ == "__main__":
    unittest.main()
