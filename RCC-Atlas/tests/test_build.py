"""Regression checks for the offline RCC review and exported measurements."""

import base64
import csv
import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


def keyed(rows):
    return {r["id"]: r for r in rows}


class Review(unittest.TestCase):
    def setUp(self):
        self.data = build.read_data()

    def test_cosmic_313_safety_sets_distinguish_cause_and_report(self):
        exported = build.evidence_csv(self.data, "trials").decode("utf-8-sig")
        trials = keyed(csv.DictReader(io.StringIO(exported)))
        initial = trials["c-cosmic313"]["safety"]
        self.assertIn("any cause", initial)
        self.assertIn("337/426", initial)
        self.assertIn("236/424", initial)
        for key in ("c-cosmic313-update", "c-cosmic313-os"):
            self.assertIn("treatment-related", trials[key]["safety"])
            self.assertIn("426 versus 423", trials[key]["safety"])

    def test_corrected_cohort_one_safety_in_trial_export(self):
        exported = build.evidence_csv(self.data, "trials").decode("utf-8-sig")
        row = keyed(csv.DictReader(io.StringIO(exported)))["c-ncc-update"]
        self.assertIn("Grade 3–4 treatment-related adverse events affected 20 of 40", row["safety"])
        self.assertIn("13 of 40 to stop both drugs", row["safety"])
        self.assertIn("c-39426859", row["refs"])
        self.assertIn("c-ncc-toxicity", row["refs"])

    def test_keynote_follow_up_and_risk_sets(self):
        exported = build.evidence_csv(self.data, "trials").decode("utf-8-sig")
        trials = keyed(csv.DictReader(io.StringIO(exported)))
        self.assertIn("141 deaths", trials["c-kn564-os"]["limitation"])
        dfs = trials["c-kn564-final-dfs"]
        self.assertIn("197 events", dfs["estimate"])
        self.assertIn("264 among 498", dfs["estimate"])
        survival = trials["c-kn564-final-os"]
        self.assertIn("86/496 versus 118/498", survival["estimate"])
        self.assertIn("227 versus 204 at risk", survival["estimate"])
        self.assertIn("58/488 versus 1/496", survival["safety"])
        self.assertIn("c-kn-slides", survival["refs"])

    def test_prosper_population_and_version(self):
        exported = build.evidence_csv(self.data, "trials").decode("utf-8-sig")
        trial = keyed(csv.DictReader(io.StringIO(exported)))["c-prosper"]
        self.assertIn("125/381 versus 133/399", trial["estimate"])
        self.assertIn("17/366 versus 0/387", trial["safety"])
        self.assertIn("Figure 2 gives HR 0.94", trial["uncertainty"])
        self.assertIn("registry give HR 0.95", trial["uncertainty"])
        self.assertIn("c-prosper-f2", trial["refs"])

    def test_exported_response_uses_measurable_disease_and_preserves_zero(self):
        payload = build.evidence_csv(self.data, "trials").decode("utf-8-sig")
        rows = keyed(csv.DictReader(io.StringIO(payload)))
        for key, expected in (("c-ls005-response", ("82", "373")), ("c-ls005-control", ("13", "364")),
                              ("c-ncc-chr", ("0", "7")), ("c-sameta", ("", ""))):
            self.assertEqual((rows[key]["positive"], rows[key]["total"]), expected)
        trials = keyed(self.data["trials"])
        trials["c-ls005-response"]["total"] = None
        with self.assertRaisesRegex(ValueError, "c-ls005-response"):
            build.validate(self.data)
        trials["c-ls005-response"]["total"] = 373
        trials["c-sameta"].update(positive=0, total=1, endpoint="Objective response")
        with self.assertRaisesRegex(ValueError, "c-sameta"):
            build.validate(self.data)

    def test_joint_assays_must_form_a_subset_even_if_row_totals_balance(self):
        row = keyed(self.data["mutations"])["g-hist-clear-joint-vhl"]
        row.update(annotated=256, unlisted=row["included"] - 256)
        with self.assertRaisesRegex(ValueError, "subset"):
            build.validate_cohorts(self.data)

    def test_file_intersection_uses_cases_with_either_assay(self):
        row = keyed(self.data["overlaps"])["g-kich-copy-rna"]
        self.assertEqual(row["both"], row["leftCount"] + row["rightCount"] - row["either"])
        row["neither"] += 1
        with self.assertRaisesRegex(ValueError, "intersections"):
            build.validate_cohorts(self.data)

    def test_failed_assay_keeps_truth_separate(self):
        row = keyed(self.data["sampling"])["e-core-c-pbrm1"]
        self.assertEqual((row["call"], row["truth"]), (None, 1))
        row["call"] = 0
        with self.assertRaisesRegex(ValueError, "e-core-c-pbrm1"):
            build.validate_labs(self.data)

    def test_blocking_hif2_pairing_does_not_restore_turnover(self):
        row = keyed(self.data["oxygen"])["m-oxygen-101"]
        self.assertEqual((row["turnover"], row["hif1Active"], row["hif2Active"]), (False, True, False))
        row["turnover"] = True
        with self.assertRaisesRegex(ValueError, "m-oxygen-101"):
            build.validate_labs(self.data)

    def test_deposited_atoms_and_omissions(self):
        rows = keyed(self.data["measurements"])
        self.assertIsNone(rows["m-1lm8-54"]["distance"])
        self.assertEqual(rows["m-1lm8-60"]["state"], "Partial")
        self.assertIn("CG", rows["m-1lm8-60"]["missingAtoms"])
        for key, expected in (("m-1lm8-98", ("OH", "O", 2.700)), ("m-7w80-252", ("CG", "F2", 3.099))):
            r = rows[key]
            self.assertEqual((r["proteinAtom"], r["targetAtom"], r["distance"]), expected)
        model = self.data["structures"][0]
        raw = (build.ROOT / "data/structures" / (model["pdb"] + ".pdb")).read_bytes()
        with self.assertRaisesRegex(ValueError, "digest"):
            build.read_model(raw + b"\n", model, [])

    def test_citation_join_preserves_locators_and_rejects_unresolved_references(self):
        first = self.data["chapters"][0]["sections"][0]
        cited = keyed(self.data["sources"])[first["refs"][0]]
        self.data["sources"].append(dict(cited, id="extra", locator="Additional table note."))
        first["refs"].append("extra")
        before = first["refs"][:-1]
        build.resolve_sources(self.data)
        self.assertEqual(first["refs"], before)
        self.assertIn("Additional table note.", cited["locator"])
        first["refs"] = ["unknown"]
        with self.assertRaisesRegex(ValueError, "Missing citation"):
            build.resolve_sources(self.data)


class Distributions(unittest.TestCase):
    def test_embedded_downloads_and_zip_members_match_standalone_files(self):
        html = (build.ROOT / "index.html").read_text(encoding="utf-8")
        data = json.loads(html.split("<script>const D=", 1)[1].split(";</script>", 1)[0])
        files = {p.name: p for p in (build.ROOT / "output").glob("*/*") if p.is_file()}
        self.assertCountEqual([d["name"] for d in data["downloads"]], files.keys())
        for item in data["downloads"]:
            raw = base64.b64decode(item["uri"].split(";base64,", 1)[1], validate=True)
            self.assertEqual(raw, files[item["name"]].read_bytes(), item["name"])
        with zipfile.ZipFile(files[build.EVIDENCE]) as z:
            csvs = [k + ".csv" for k in build.TABLES]
            self.assertCountEqual(z.namelist(), ["README.md", *csvs])
            for name in csvs:
                self.assertEqual(z.read(name), files[name].read_bytes(), name)
        with zipfile.ZipFile(files[build.EXAMPLES]) as z:
            for name in z.namelist():
                self.assertEqual(z.read(name), (build.ROOT / name).read_bytes(), name)

    def test_extracted_programs_reproduce_worked_examples(self):
        with tempfile.TemporaryDirectory(prefix="RCC examples ") as folder:
            with zipfile.ZipFile(build.ROOT / "output/data" / build.EXAMPLES) as z:
                z.extractall(folder)
            scripts = Path(folder) / "examples"
            result = subprocess.check_output([sys.executable, "-B", scripts / "rcc_lab.py"], cwd=folder)
            rows = csv.DictReader(io.StringIO(result.decode("utf-8")), delimiter="\t")
            entries = {(r["group"], r["measure"]): r for r in rows}
            self.assertEqual(entries["joint", "Listed VHL"]["value"], "55.5799")
            self.assertEqual(entries["Primary", "Mean sampling"]["value"], "11.3774")
            self.assertEqual(entries["PBRM1", "Observed pattern"]["detail"],
                             "Regional variation, exclusivity unresolved")
            self.assertEqual(entries["All genes", "Tumor"]["value"], "0.43")
            difference = entries["LITESPARK-005", "Belzutifan minus everolimus"]
            self.assertEqual((difference["value"], difference["unit"]), ("18.4", "percentage points"))
            if not shutil.which("Rscript"):
                self.skipTest("Use Rscript on PATH to verify agreement with base R")
            self.assertEqual(result, subprocess.check_output(
                ["Rscript", "--vanilla", scripts / "rcc_lab.R"], cwd=folder))


if __name__ == "__main__":
    unittest.main()
