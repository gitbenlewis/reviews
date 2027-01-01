"""Verify clinical denominators, laboratory inputs and offline CRC downloads."""

import base64
import csv
import io
import json
from copy import deepcopy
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
    return {row["id"]: row for row in rows}


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.read_data()

    def table(self, name):
        raw = build.evidence_csv(self.data, name).decode("utf-8-sig")
        return keyed(csv.DictReader(io.StringIO(raw)))

    def test_distinct_analyses_and_observed_zero(self):
        trials = self.table("trials")
        for key, expected in (("c-azur-icr", ("54", "116")), ("c-azur-inv", ("98", "144")),
                              ("c-azur-orr", ("121", "154")), ("c-azur-pcr", ("12", "15")),
                              ("c-destiny1-b", ("0", "15")), ("c-atomic", ("", "")),
                              ("c-azur2", ("", "")), ("c-circulate-us", ("", ""))):
            row = trials[key]
            self.assertEqual((row["positive"], row["total"]), expected, key)
        self.assertIn("291/346", trials["c-atomic"]["safety"])
        self.assertIn("240/334", trials["c-atomic"]["safety"])
        self.assertNotEqual(trials["c-circulate-us"]["registry"], trials["c-circulate"]["registry"])
        self.assertEqual(trials["c-azur-icr"]["registry"], trials["c-azur-inv"]["registry"])

    def test_assigned_and_observed_populations_in_trial_exports(self):
        trials = self.table("trials")
        foxtrot = trials["c-foxtrot"]
        self.assertEqual(foxtrot["registry"], "NCT00647530")
        self.assertIn("c-foxtrot-reg", foxtrot["refs"])
        self.assertIn("118/699", foxtrot["estimate"])
        self.assertIn("76/354", foxtrot["estimate"])
        self.assertIn(f"{699 - 8} with clinical follow-up, 30", foxtrot["safety"])
        rapido = trials["c-rapido-local"]
        self.assertIn("431 versus 426", rapido["population"])
        self.assertIn(f"26/{426 + 2}", rapido["estimate"])
        self.assertIn("294 had forms", trials["c-opra-grade"]["population"])
        self.assertIn("160 participants", trials["c-ipacs"]["population"])

    def test_heracles_screening_and_response(self):
        trial = self.table("trials")["c-heracles"]
        self.assertEqual((trial["positive"], trial["total"]), ("8", "27"))
        self.assertIn("914 screened", trial["population"])
        self.assertIn("flow diagram 912", trial["population"])
        self.assertIn("c-heracles-flow", trial["refs"])
        self.assertIn("c-heracles-notice", trial["refs"])

    def test_codebreak_300_corrected_publication_matches_fda_comparison(self):
        trials = self.table("trials")
        trial, agency = trials["c-codebreak300"], trials["c-codebreak300-fda"]
        self.assertEqual(trial["registry"], agency["registry"])
        self.assertIn("c-cb300-correction", trial["refs"])
        for row in (trial, agency):
            self.assertIn("2.0 months", row["estimate"])
            self.assertIn("0.48 (95% CI 0.30–0.78)", row["uncertainty"])
        self.assertIn("0.036", trial["uncertainty"])
        self.assertIn("0.03125", trial["uncertainty"])

    def test_dynamic_iii_results_and_follow_up_populations(self):
        trials = self.table("trials")
        for key, initial, analysis, safety in (
            ("c-dynamic3", 355 + 351, 353 + 349, ("30/353", "46/349")),
            ("c-dynamic3-pos", 131 + 131, 129 + 130, ("21/129", "18/130")),
        ):
            row = trials[key]
            self.assertIn(f"{initial} were", row["population"])
            self.assertIn(f"included {analysis}", row["population"])
            for total in safety:
                self.assertIn(total, row["safety"])
            self.assertEqual((row["positive"], row["total"]), ("", ""))
            for ref in ("c-d3-flow", "c-d3-rfs", "c-d3-ae"):
                self.assertIn(ref, row["refs"])

    def test_regulatory_changes_stay_separate(self):
        actions = self.table("actions")
        self.assertLess(actions["c-fda-bw-accelerated"]["date"], actions["c-fda-bw"]["date"])
        withdrawn = actions["c-fda-adag-withdrawal"]
        self.assertLess(actions["c-fda-adag-original"]["date"], withdrawn["date"])
        self.assertIn("withdraw", withdrawn["regimen"].lower())
        self.assertIn("sotorasib", actions["c-fda-soto"]["regimen"].lower())

    def test_response_cannot_use_whole_treated_group(self):
        data = dict(self.data, response=deepcopy(self.data["response"]))
        central = keyed(data["response"])["e-response-icr"]
        self.assertEqual((central["lower"], central["noticeLower"]), (37, 27))
        central["eligible"] = central["treated"]
        with self.assertRaisesRegex(ValueError, "AZUR-1"):
            build.validate_labs(data)

    def test_recurrence_on_landmark_precludes_an_eligible_draw(self):
        data = dict(self.data, landmarks=deepcopy(self.data["landmarks"]))
        participant = keyed(data["landmarks"])["e-course-A"]
        participant["eventWeek"] = 4
        with self.assertRaisesRegex(ValueError, "week 4"):
            build.validate_labs(data)

    def test_independent_screening_selectors_cannot_reach_an_absent_setting(self):
        data = dict(self.data, screening=self.data["screening"][1:])
        with self.assertRaisesRegex(ValueError, "screening combination"):
            build.validate_labs(data)

    def test_tissue_pair_missing_and_observed_zero_stay_distinct(self):
        rows = self.table("expression")
        measured = rows["g-htan-TP63-Primary-Metastasis"]
        missing = rows["g-htan-MUC2-Primary-Metastasis"]
        self.assertEqual(float(measured["difference"]), 0)
        self.assertGreater(int(measured["paired"]), 0)
        self.assertEqual((missing["difference"], missing["paired"]), ("", "0"))
        data = dict(self.data, expression=deepcopy(self.data["expression"]))
        keyed(data["expression"])[missing["id"]]["difference"] = 0
        with self.assertRaisesRegex(ValueError, "zero and missing"):
            build.validate_cohorts(data)

    def test_off_panel_cannot_enter_denominator(self):
        data = dict(self.data, mutations=deepcopy(self.data["mutations"]))
        result = keyed(data["mutations"])["g-msk-all-TCF7L2-any"]
        self.assertGreater(result["eligible"], result["people"])
        result["eligible"] += result["offPanel"]
        with self.assertRaisesRegex(ValueError, "TCF7L2"):
            build.validate_cohorts(data)

    def test_deposited_atoms_alignment_and_omissions(self):
        rows = keyed(self.data["measurements"])
        self.assertIsNone(rows["m-1jpw-550"]["distance"])
        self.assertIn("CG", rows["m-1yy9-2"]["missingAtoms"])
        for key, expected in (("m-1yy9-468", (492, "Ser", 2.599)), ("m-5sx4-468", (492, "Ser", 3.234)),
                              ("m-5sx5-468", (492, "Arg", 2.807)), ("m-1th1-435", (435, "Lys", 2.839))):
            r = rows[key]
            self.assertEqual((r["reference"], r["residue"], r["distance"]), expected)
        model = self.data["structures"][0]
        raw = (build.ROOT / "data/structures" / (model["pdb"] + ".pdb")).read_bytes()
        with self.assertRaisesRegex(ValueError, "coordinates"):
            build.read_model(raw + b"\n", model, [])

    def test_citations_keep_distinct_locators_and_reject_unknown_keys(self):
        data = deepcopy(self.data)
        first = data["chapters"][0]["sections"][0]
        cited = keyed(data["sources"])[first["refs"][0]]
        data["sources"].append(dict(cited, id="additional", locator="Additional table note."))
        original = first["refs"].copy()
        first["refs"].append("additional")
        build.resolve_sources(data)
        self.assertEqual(first["refs"], original)
        self.assertIn("Additional table note.", cited["locator"])
        first["refs"] = ["unknown"]
        with self.assertRaisesRegex(ValueError, "Missing citation"):
            build.resolve_sources(data)

    def test_spreadsheet_text_and_signed_numeric_values(self):
        row = dict(self.data["sources"][0], title=" =1+1")
        with self.assertRaisesRegex(ValueError, "sources.title"):
            build.evidence_csv({"sources": [row]}, "sources")
        self.assertLess(float(self.table("expression")["g-htan-KRT20-Primary-Metastasis"]["difference"]), 0)


class Distributions(unittest.TestCase):
    def test_standalone_reader_matches_both_archives_and_files(self):
        html = (build.ROOT / "index.html").read_text(encoding="utf-8")
        data = json.loads(html.split("<script>const D=", 1)[1].split(";</script>", 1)[0])
        files = {p.name: p for p in (build.ROOT / "output").glob("*/*") if p.is_file() and not p.name.startswith(".")}
        self.assertCountEqual([d["name"] for d in data["downloads"]], files)
        for item in data["downloads"]:
            raw = base64.b64decode(item["uri"].split(";base64,", 1)[1], validate=True)
            self.assertEqual(raw, files[item["name"]].read_bytes(), item["name"])
        with zipfile.ZipFile(files[build.EVIDENCE]) as z:
            csvs = [k + ".csv" for k in build.TABLES]
            self.assertCountEqual(z.namelist(), ["README.md", *csvs])
            for name in csvs:
                self.assertEqual(z.read(name), files[name].read_bytes(), name)
        with zipfile.ZipFile(files[build.EXAMPLES]) as z:
            scripts = ["examples/" + name for name in ("README.md", "crc_lab.py", "crc_lab.R", *build.atlas_examples.NATIVE)]
            self.assertCountEqual(z.namelist(), scripts + ["output/data/" + k + ".csv" for k in build.EXAMPLE_TABLES])
            for name in z.namelist():
                self.assertEqual(z.read(name), (build.ROOT / name).read_bytes(), name)

    def test_extracted_programs_reproduce_the_worked_examples(self):
        with tempfile.TemporaryDirectory(prefix="CRC examples ") as folder:
            with zipfile.ZipFile(build.ROOT / "output/data" / build.EXAMPLES) as z:
                z.extractall(folder)
            scripts = Path(folder) / "examples"
            result = subprocess.check_output([sys.executable, "-B", scripts / "crc_lab.py"], cwd=folder)
            rows = csv.DictReader(io.StringIO(result.decode("utf-8")), delimiter="\t")
            answers = {(r["group"], r["measure"]): r["value"] for r in rows}
            for item, value in [
                (("100 cancers among 20000", "Positive predictive value"), "7.4419"),
                (("TCGA-COAD", "Both"), "427"), (("TCGA-READ", "Both"), "152"),
                (("TCF7L2", "Positive people"), "13.5556"), (("30/55/15", "Matrix marker"), "50.25"),
                (("Week 4", "Included"), "10"), (("Week 12", "Included"), "8"),
                (("Week 12 Detected", "Unknown at week 52"), "1"),
                (("Independent central review", "Exact 95% CI lower"), "37.2381"),
                (("Investigator assessment", "Exact 95% CI upper"), "75.5724"),
            ]:
                self.assertEqual(answers[item], value, item)
            if not shutil.which("Rscript"):
                self.skipTest("Rscript on PATH is needed for independent base R comparison")
            self.assertEqual(result, subprocess.check_output(
                ["Rscript", "--vanilla", scripts / "crc_lab.R"], cwd=folder))


if __name__ == "__main__":
    unittest.main()
