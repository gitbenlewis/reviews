"""Check the offline exercises, worked results and human-study denominators."""

import csv
import io
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"
EXPECTED = (EXAMPLES / "expected.tsv").read_text(encoding="utf-8")
EXERCISES = json.loads((EXAMPLES / "exercises.json").read_text(encoding="utf-8"))
RSCRIPT = os.environ.get("RSCRIPT") or shutil.which("Rscript")


def read_input(name):
    with (EXAMPLES / "inputs" / name).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


class ExerciseTests(unittest.TestCase):
    def compare_program(self, command):
        header, *lines = EXPECTED.splitlines()
        for choice in [None, *(str(e["id"]) for e in EXERCISES)]:
            with self.subTest(exercise=choice or "all"):
                args = command + ([choice] if choice else [])
                output = subprocess.run(
                    args, cwd=ROOT.parent, check=True, capture_output=True,
                    text=True, encoding="utf-8", timeout=30,
                )
                selected = [line for line in lines if not choice or line.startswith(choice + "\t")]
                self.assertEqual(output.stdout.splitlines(), [header, *selected])

    def test_python(self):
        self.compare_program([sys.executable, "-B", str(EXAMPLES / "immune_lab.py")])

    @unittest.skipUnless(RSCRIPT, "Set RSCRIPT or add Rscript to PATH to check base R.")
    def test_r(self):
        self.compare_program([RSCRIPT, "--vanilla", str(EXAMPLES / "immune_lab.R")])

    @unittest.skipUnless(RSCRIPT, "Set RSCRIPT or add Rscript to PATH to check base R.")
    def test_relocated_scripts_and_changed_inputs(self):
        # Rscript encodes spaces in --file on some systems. Use a realistic extraction path.
        with TemporaryDirectory(prefix="immune lab ") as directory:
            stage = Path(directory)
            shutil.copytree(EXAMPLES / "inputs", stage / "inputs")
            for name in ("immune_lab.py", "immune_lab.R"):
                shutil.copyfile(EXAMPLES / name, stage / name)
            age = stage / "inputs/age.csv"
            age.write_text(age.read_text().replace("5,4,24,400,,", "5,0,,,,"), encoding="utf-8")
            risk = stage / "inputs/risk.csv"
            risk.write_text(risk.read_text().replace("Control,40,", "Control,0,"), encoding="utf-8")
            python = [sys.executable, "-B", str(stage / "immune_lab.py")]
            r = [RSCRIPT, "--vanilla", str(stage / "immune_lab.R")]
            output = subprocess.check_output(python, text=True, timeout=30)
            self.assertEqual(output, subprocess.check_output(r, text=True, timeout=30))
            rows = csv.DictReader(io.StringIO(output), delimiter="\t")
            values = {(row["group"], row["measure"]): row["value"] for row in rows}
            self.assertEqual(values["Older adults / PBMC RNA", "B cell pooled fraction"], "")
            self.assertEqual(values["Trial", "Relative risk reduction"], "")
            self.assertEqual(values["Trial", "Absolute risk reduction"], "-1")

    def test_simulation_inputs(self):
        self.assertEqual([e["id"] for e in EXERCISES], list(range(1, 7)))
        for exercise in EXERCISES:
            self.assertTrue(all(exercise[key] for key in ("title", "description", "method", "result", "limit")))
            self.assertEqual(exercise["origin"], "simulated")
            rows = read_input(exercise["input"])
            self.assertEqual({r["origin"] for r in rows}, {"simulated"})
        samples = read_input("tissue.csv")
        self.assertEqual({s["status"] for s in samples}, {"measured", "excluded", "unsampled"})
        for sample in samples:
            self.assertEqual(bool(sample["sample"]), sample["status"] != "unsampled")
            cells = [sample[key] for key in ("b_cells", "t_cells", "total")]
            if sample["status"] == "measured":
                b, t, total = map(int, cells)
                self.assertGreater(total, 0)
                self.assertTrue(0 <= b + t <= total)
            else:
                self.assertEqual(cells, ["", "", ""])
        visits = read_input("vaccine.csv")
        self.assertEqual(len({r["participant"] for r in visits}), len(visits))
        self.assertTrue({"0", ""} <= {r["day1_rna_log2"] for r in visits})
        for row in read_input("age.csv"):
            self.assertTrue(0 <= int(row["measured"]) <= int(row["eligible"]))
            if row["assay"] == "Whole blood":
                self.assertEqual(row["absolute_per_ul"] == "", int(row["measured"]) == 0)
                self.assertEqual((row["b_cells"], row["total"]), ("", ""))

    def test_hand_calculations(self):
        # Independent arithmetic anchors cover each exercise and the incomplete visits.
        results = {}
        for row in csv.DictReader(io.StringIO(EXPECTED), delimiter="\t"):
            key = (row["group"], row["measure"])
            self.assertNotIn(key, results)
            self.assertEqual(row["origin"], "simulated")
            results[key] = row["value"]
        self.assertEqual(results["First", "B cell count"], str(1200 * 20 // 100))
        self.assertEqual(results["Second", "B cell count"], str(2400 * 10 // 100))
        self.assertAlmostEqual(float(results["Blood", "B cell pooled fraction"]), 9100 / 110, places=4)
        self.assertEqual(results["Blood", "B cell mean of donor fractions"], "50")
        lung = ((0 + 10) / (25 + 75) + 0 / 20 + 10 / 30) / 3
        self.assertAlmostEqual(float(results["Lung", "B cell mean of donor fractions"]), 100 * lung, places=4)
        self.assertEqual(results["Lung", "Measured samples"], "4")
        self.assertEqual(results["Lung", "Contributors"], "3")
        self.assertEqual(results["Children / PBMC RNA", "B cell pooled fraction"], "10")
        self.assertEqual(results["Older adults / Whole blood", "Coverage"], "0")
        self.assertEqual(results["Older adults / Whole blood", "Reported mean B cell count"], "")
        self.assertEqual({group for group, m in results if m == "Antibody change"}, set("ABCF"))
        self.assertEqual(results["Cohort", "Pairs with RNA"], "3")
        self.assertEqual(float(results["Cohort", "Mean antibody change"]), (30 + 20 + 15 - 10) / 4)
        self.assertEqual(results["Day 20", "Recall contribution"], "0")
        self.assertEqual(float(results["Day 40", "Combined signal"]), 80 / 4 + 60)
        self.assertEqual(float(results["Day 60", "Combined signal"]), 80 / 8 + 60 / 2)
        self.assertEqual(float(results["Trial", "Absolute risk reduction"]), 4 - 1)
        self.assertEqual(float(results["Trial", "Relative risk reduction"]), 100 * (4 - 1) / 4)


class StudyTests(unittest.TestCase):
    def test_provenance_and_denominators(self):
        data = json.loads((ROOT / "data/studies/studies.json").read_text(encoding="utf-8"))
        sources = {s["id"] for s in data["sources"]}
        self.assertEqual(len(sources), len(data["sources"]))
        values = {}
        for study in data["studies"]:
            self.assertTrue(set(study["refs"]) <= sources)
            self.assertTrue(study["permissions"] and study["limit"])
            for row in study["rows"]:
                self.assertNotIn(row["id"], values)
                self.assertIn(row["ref"], study["refs"])
                self.assertTrue(all(row[key] for key in ("label", "unit", "denominator", "locator")))
                self.assertTrue(math.isfinite(row["value"]))
                values[row["id"]] = row["value"]
        for assay in ("age-rna", "age-atac"):
            by_age = sum(v for name, v in values.items() if name.startswith(assay + "-"))
            self.assertEqual(by_age, values[assay])
        self.assertLessEqual(values["age-atac"], values["age-rna"])
        self.assertLessEqual(values["tissue-immune"], values["tissue-passed"])
        for key in ("blood", "lung", "node"):
            self.assertLessEqual(values[f"hca-{key}-donors"], values[f"hca-{key}-specimens"])
            self.assertLessEqual(values[f"hca-{key}-donors"], values["tissue-donors"])
        for arm in ("tiv", "laiv"):
            self.assertLessEqual(values[f"resource-{arm}-response"], values[f"resource-{arm}-pairs"])
        for group in ("flu", "yf"):
            self.assertLessEqual(values[f"vaccine-{group}-rna"], values[f"vaccine-{group}"])
            self.assertLessEqual(values[f"vaccine-{group}-antibody"], values[f"vaccine-{group}"])


if __name__ == "__main__":
    unittest.main()
