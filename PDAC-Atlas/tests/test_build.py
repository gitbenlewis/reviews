"""Scientific and packaging checks for the offline pancreatic cancer reader."""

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
        data["chapters"] = [dict(sections=[dict(refs=["b", "c", "a"])], quizzes=[])]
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
                    for nct in re.findall(r"NCT\d{8}", record["registry"]):
                        self.assertIn("https://clinicaltrials.gov/study/" + nct, record["urls"].splitlines())

    def test_zero_responses_and_unreported_counts_remain_distinct(self):
        data = copy.deepcopy(self.data)
        data["trials"][0].update(positive=0, total=18)
        data["trials"][1].update(positive=None, total=None)
        build.validate_tables(data)
        a, b = table(build.evidence_csv(data, "trials"))[:2]
        self.assertEqual((a["positive"], a["total"]), ("0", "18"))
        self.assertEqual((b["positive"], b["total"]), ("", ""))
        for a, n in [(0, 0), (1, None), (None, 1), (4, 3)]:
            data["trials"][0].update(positive=a, total=n)
            with self.assertRaisesRegex(ValueError, "response denominator"):
                build.validate_tables(data)

    def test_orthogonal_groupings_each_partition_the_study(self):
        groups = self.data["subsets"]
        study = next(g for g in groups if g["axis"] == "Study")
        cohort = next(r for r in self.data["cohorts"] if r["id"] == study["cohortId"])
        self.assertEqual(study["people"], cohort["people"])
        for axis in ("At diagnosis", "Specimen"):
            ids = {g["id"] for g in groups if g["axis"] == axis}
            for table_name, identity in (("subsets", None), ("counts", "gene"), ("alleles", "allele"),
                                         ("dosage", "genomeDoubled")):
                rows = self.data[table_name]
                key = "subsetId" if identity else "id"
                for total in (r for r in rows if r[key] == study["id"]):
                    parts = [r for r in rows if r[key] in ids and (not identity or r[identity] == total[identity])]
                    for k, value in total.items():
                        if isinstance(value, int):
                            self.assertEqual(sum(r[k] for r in parts), value, (axis, total["id"], k))

    def test_differing_assay_and_label_denominators(self):
        for name, field, value, message in [
            ("counts", "both", -1, "denominator"),
            ("alleles", "flaggedLabelOnly", self.data["alleles"][0]["labeled"] + 1, "overlap"),
            ("dosage", "gainTested", self.data["dosage"][0]["eligible"] + 1, "dosage"),
            ("dosage", "unavailable", -1, "dosage"),
        ]:
            data = {**self.data, name: copy.deepcopy(self.data[name])}
            data[name][0][field] = value
            with self.assertRaisesRegex(ValueError, message):
                build.validate_counts(data)
        broken = dict(self.data, counts=self.data["counts"][1:])
        with self.assertRaisesRegex(ValueError, "MSK selection"):
            build.validate_counts(broken)

    def test_no_count_inferred_from_a_percentage_or_missing_blood_result(self):
        percent = next(row for row in self.data["contrasts"] if row["reportedPercent"] is not None)
        self.assertIsNone(percent["denominator"])
        with self.assertRaisesRegex(ValueError, "percentage-only"):
            build.validate_counts(dict(self.data, contrasts=[dict(percent, numerator=0)]))
        for row in table(self.csv["liquid.csv"]):
            if row["plasma"] == "Detected":
                self.assertGreater(float(row["variantPct"]), 0)
            else:
                self.assertEqual(row["variantPct"], "")
        missed = next(r for r in self.data["liquid"] if r["plasma"] == "Not detected")
        with self.assertRaisesRegex(ValueError, "plasma values"):
            build.validate_labs(dict(self.data, liquid=[dict(missed, variantPct=0)]))

    def test_structure_identity_and_nearest_atoms(self):
        readings = {(r["pdb"], r["position"]): r for r in self.data["measurements"]}
        gap = readings["5US4", 61]
        self.assertEqual((gap["observed"], gap["distance"], gap["nucleotideDistance"]), ("", None, None))
        self.assertNotIn("61", self.data["coordinates"]["5US4"]["sites"])
        self.assertEqual(readings["7RPZ", 12]["observed"], "ASP")
        self.assertEqual(readings["6OIM", 12]["proteinAtom"], "SG")
        for key in ("distance", "nucleotideDistance", "ligandAtom", "nucleotideAtom"):
            rows = copy.deepcopy(self.data["measurements"])
            target = next(r for r in rows if r["pdb"] == "7RPZ" and r["position"] == 12)
            target[key] = None
            with self.assertRaisesRegex(ValueError, "nearest modeled atoms"):
                build.read_coordinates(build.ROOT, dict(self.data, measurements=rows))

    def test_equal_mixture_signals_can_have_different_causes(self):
        examples = {r["id"]: r for r in self.data["purity"]}
        a, b = examples["e-sparse"], examples["e-branch"]
        self.assertNotEqual(a["tumorPct"], b["tumorPct"])
        self.assertNotEqual(a["carrierPct"], b["carrierPct"])
        for r in (a, b):
            total = r["tumorPct"] * r["totalCopies"] + (100 - r["tumorPct"]) * 2
            self.assertEqual(r["tumorPct"] * r["carrierPct"] * r["mutantCopies"], 6 * total)
        with self.assertRaisesRegex(ValueError, "mixture"):
            build.validate_labs(dict(self.data, purity=[dict(a, totalCopies=1, mutantCopies=2)]))
        lesson = self.data["trialReads"][0]
        with self.assertRaisesRegex(ValueError, "trial comparison"):
            build.validate_labs(dict(self.data, trialReads=[dict(lesson, first="not-a-report")]))

    def test_stages_and_correct_answers_survive_csv_export(self):
        cases = table(self.csv["cases.csv"])
        for case in self.data["cases"]:
            observed = [row for row in cases if row["id"] == case["id"]]
            self.assertEqual([r["observation"] for r in observed], [r["observation"] for r in case["stages"]])
        for name in ("specimens", "quizzes"):
            for original, row in zip(build.rows(self.data, name), table(self.csv[name + ".csv"]), strict=True):
                self.assertEqual(row["choices"].splitlines()[int(row["correct"])],
                                 original["choices"][original["correct"]])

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
        self.assertEqual(examples.keys(), {"README.md", "pdac_lab.py", "pdac_lab.R"}
                         | {k + ".csv" for k in build.EXAMPLE_TABLES} | set(build.atlas_examples.NATIVE))
        with tempfile.TemporaryDirectory(prefix="PDAC lab ") as tmp:
            root = Path(tmp)
            for name, payload in examples.items():
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_bytes(payload)
                if name.endswith(".csv"):
                    self.assertEqual(self.csv[name], payload)
            py = subprocess.check_output([sys.executable, "-B", root / "pdac_lab.py"], text=True)
            for row in csv.DictReader(io.StringIO(py), delimiter="\t"):
                if row["measure"] == "reported_percent_only":
                    self.assertEqual([row[k] for k in ("numerator", "denominator", "percent")], ["NA"] * 3)
                    continue
                n, d = int(row["numerator"]), int(row["denominator"])
                self.assertEqual(row["percent"], f"{100 * n / d:.4f}" if d else "NA")
            if shutil.which("Rscript"):
                r = subprocess.check_output(["Rscript", "--vanilla", root / "pdac_lab.R"], text=True)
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
