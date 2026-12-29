"""Check the LUMEN-301 teaching projection, risk sets, folds and standalone downloads."""
import csv
from datetime import date
import importlib.util
from io import StringIO
import json
import math
import os
from pathlib import Path
import shutil
from statistics import mean
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
INPUTS = DATA / "inputs/aml"
CUTOFF = (date(2026, 6, 30) - date(1960, 1, 1)).days
MODEL_PYTHON = all(importlib.util.find_spec(k) for k in ("scipy", "statsmodels", "pandas", "sklearn"))


def rows(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


class Case(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.a = json.loads((DATA / "aml.json").read_text(encoding="utf-8"))
        cls.people = {p["USUBJID"]: p for p in cls.a["people"]}
        cls.compact = {r["id"]: r for r in rows(INPUTS / "models.csv")}

    def test_project_only_the_course_fields(self):
        for name, codes in (("ADSL", None), ("ADLB", {"NEUT"}), ("ADRS", {"RESP", "CR"}), ("ADTTE", None)):
            original = rows(ROOT.parent / "clinical_trial_data/data/adam" / (name + ".csv"))
            kept = rows(INPUTS / (name + ".csv"))
            projection = [{k: r[k] for k in kept[0]} for r in original if not codes or r["PARAMCD"] in codes]
            self.assertEqual(kept, projection, name)

    def test_assignment_flags_and_cutoff(self):
        subjects = [r for r in rows(INPUTS / "ADSL.csv") if r["ITTFL"] == "Y"]
        self.assertEqual(self.a["n"], len(subjects))
        self.assertEqual(len(self.people), len(subjects))
        self.assertEqual(len(self.compact), len(rows(INPUTS / "models.csv")))
        self.assertEqual(self.people.keys(), self.compact.keys())
        flags = {(r["USUBJID"], r["PARAMCD"]): r["AVALC"] for r in rows(INPUTS / "ADRS.csv")
                 if r["ANL01FL"] == "Y"}
        time = {(r["USUBJID"], r["PARAMCD"]): r for r in rows(INPUTS / "ADTTE.csv")}
        for s in subjects:
            uid = s["USUBJID"]
            p, x = self.people[uid], self.compact[uid]
            self.assertEqual((int(x["age"]), p["AGE"]), (int(s["AGE"]), int(s["AGE"])))
            self.assertEqual(int(x["experimental"]), int(s["TRT01P"] == "Experimental"))
            self.assertEqual(p["TRT01A"], s["TRT01A"] or "Untreated")
            self.assertEqual(p["afterCutoff"], int(s["DTHDT"] or 0) > CUTOFF)
            for code in ("RESP", "CR"):
                self.assertEqual(flags[uid, code], p[code])
                self.assertEqual(int(x[code]), int(p[code] == "Y"))
            for code in ("OS", "EFS"):
                r = time[uid, code]
                days = int(r["ADT"]) - int(s["RANDDT"]) + 1
                self.assertEqual(r["STARTDT"], s["RANDDT"])
                self.assertLessEqual(int(r["ADT"]), CUTOFF)
                self.assertEqual(int(x[code + "_days"]), days)
                self.assertEqual(days, p[code + "AVAL"])
                self.assertEqual(int(x[code + "_event"]), 1 - int(r["CNSR"]))
            died = bool(s["DTHDT"]) and int(s["DTHDT"]) <= CUTOFF
            self.assertEqual(bool(int(x["OS_event"])), died)
            if died:
                self.assertEqual(time[uid, "OS"]["ADT"], s["DTHDT"])
        self.assertEqual(self.a["completeDeaths"] - self.a["afterCutoff"], self.a["OS"]["events"])

    def test_every_survival_step(self):
        for code in ("OS", "EFS"):
            for name, arm in zip(self.a["arms"], self.a[code]["arms"], strict=True):
                people = [p for p in self.people.values() if p["TRT01P"] == name]
                times = sorted({p[code + "AVAL"] for p in people})
                self.assertEqual(times, [r["day"] for r in arm["steps"]])
                n, survival = len(people), 1
                for r in arm["steps"]:
                    group = [p for p in people if p[code + "AVAL"] == r["day"]]
                    d = sum(p[code + "CNSR"] == 0 for p in group)
                    self.assertEqual((r["n"], r["d"], r["c"]), (n, d, len(group) - d))
                    survival *= (n - d) / n
                    self.assertAlmostEqual(survival, r["s"], places=12)
                    n -= len(group)
                self.assertEqual(n, 0)

    def test_fold_predictions_and_pair_weighting(self):
        predictions = rows(DATA / "predictions/aml.csv")
        folds = {r["USUBJID"]: r["fold"] for r in rows(DATA / "splits/aml.csv")}
        self.assertEqual(folds.keys(), self.people.keys())
        self.assertEqual({r["USUBJID"]: r["fold"] for r in predictions}, folds)
        for code in ("RESP", "CR"):
            for model, suffix in [("reference", "_ref"), ("model", "_prob")]:
                errors, loss, comparisons = [], [], []
                for k in sorted(set(folds.values())):
                    prevalence = mean(r[code] == "Y" for r in predictions if r["fold"] != k)
                    yes, no = [], []
                    for r in predictions:
                        if r["fold"] != k:
                            continue
                        y, p = int(r[code] == "Y"), float(r[code + suffix])
                        (yes if y else no).append(p)
                        if model == "reference":
                            self.assertAlmostEqual(p, prevalence)
                        else:
                            self.assertAlmostEqual(p, self.people[r["USUBJID"]][code + suffix])
                        errors.append((y - p) ** 2)
                        loss.append(-math.log(p if y else 1 - p))
                    comparisons.extend((a > b) + .5 * (a == b) for a in yes for b in no)
                metric = self.a[code][model]
                self.assertEqual(metric["pairs"], len(comparisons))
                self.assertAlmostEqual(metric["auc"], mean(comparisons))
                self.assertAlmostEqual(metric["brier"], mean(errors))
                self.assertAlmostEqual(metric["logLoss"], mean(loss))

    def test_selected_visits_and_training_means(self):
        lab = self.a["lab"]
        source = {(r["USUBJID"], r["AVISIT"]): r for r in rows(INPUTS / "ADLB.csv")
                  if r["ANL01FL"] == r["SAFFL"] == "Y"}
        held = rows(DATA / "predictions/aml_neut.csv")
        self.assertEqual(len(source), len(held))
        self.assertEqual(set(source), {(r["USUBJID"], r["AVISIT"]) for r in held})
        for r in held:
            p = self.people[r["USUBJID"]]
            s = source[r["USUBJID"], r["AVISIT"]]
            self.assertEqual(p["fold"], int(r["fold"]))
            self.assertEqual((p["SAFFL"], p["TRT01A"]), ("Y", r["TRT01A"]))
            self.assertIn([s["AVISIT"], float(s["AVAL"]), float(s["ADY"])], p["visits"])
            training = [float(t["AVAL"]) for (uid, visit), t in source.items()
                        if self.people[uid]["fold"] != p["fold"] and visit == r["AVISIT"]]
            self.assertAlmostEqual(float(r["reference"]), mean(training))
        self.assertAlmostEqual(lab["group"] / (lab["group"] + lab["residual"]), lab["icc"])
        for field, key in (("population", "error"), ("reference", "reference")):
            by_person = {}
            for r in held:
                by_person.setdefault(r["USUBJID"], []).append(abs(float(r[field]) - float(r["AVAL"])))
            self.assertAlmostEqual(mean(map(mean, by_person.values())), lab[key]["person"])
            self.assertAlmostEqual(mean(e for group in by_person.values() for e in group), lab[key]["row"])


class Reproduction(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(prefix="Regression case ")
        cls.addClassCleanup(cls.tmp.cleanup)
        cls.folder = Path(cls.tmp.name)
        for name in ("examples", "evidence"):
            with ZipFile(ROOT / "output/data" / f"Regression-{name}.zip") as z:
                z.extractall(cls.folder / name)
        cls.root = cls.folder / "examples/aml"
        cls.env = dict(os.environ, CARGO_TARGET_DIR=str(cls.folder / "target"))
        cls.a = json.loads((cls.folder / "evidence/data/aml.json").read_text(encoding="utf-8"))

    def command(self, *args, ok=True):
        res = subprocess.run(args, cwd=self.root, env=self.env, capture_output=True, text=True)
        if ok:
            self.assertEqual(res.returncode, 0, res.stderr)
        else:
            self.assertNotEqual(res.returncode, 0)
        return res.stdout

    def compare(self, text):
        output = list(csv.DictReader(StringIO(text)))
        want = {(code, term) for code in ("RESP", "CR", "OS", "EFS") for term in ("age10", "experimental")}
        self.assertCountEqual([(r["endpoint"], r["term"]) for r in output], want)
        for row in output:
            effects = self.a[row["endpoint"]]["effects"]
            idx = -1 if row["term"] == "experimental" else -2
            for column, key in zip(["beta", "se", "ratio", "lower", "upper"], ["beta", "se", "ratio", "low", "high"]):
                self.assertAlmostEqual(float(row[column]), effects[key][idx], delta=2e-6)

    def test_aml_files_agree_across_downloads(self):
        for file in self.root.rglob("*"):
            if file.is_file():
                other = self.folder / "evidence" / file.relative_to(self.root)
                self.assertEqual(file.read_bytes(), other.read_bytes())

    @unittest.skipUnless(MODEL_PYTHON, "requires the statistical Python environment")
    def test_python_contrasts(self):
        self.compare(self.command(sys.executable, "-B", "analysis/aml.py", "--contrasts"))

    @unittest.skipUnless(shutil.which("Rscript"), "requires R with survival and jsonlite")
    def test_r_contrasts(self):
        self.compare(self.command("Rscript", "--vanilla", "analysis/aml.R", "--contrasts"))

    @unittest.skipUnless(shutil.which("cargo"), "requires the Rust toolchain")
    def test_rust_and_bridge(self):
        args = ("--locked", "--offline", "--manifest-path", "analysis/aml_rust/Cargo.toml")
        self.command("cargo", "test", *args)
        self.command("cargo", "build", *args)
        exe = Path(self.env["CARGO_TARGET_DIR"]) / "debug" / ("aml-models.exe" if os.name == "nt" else "aml-models")
        rust = (exe,)
        bridge = (sys.executable, "-B", "analysis/aml_python_rust.py")
        output = self.command(*rust)
        self.assertEqual(output, self.command(*bridge))
        self.compare(output)
        original = (self.root / "data/inputs/aml/models.csv").read_text().splitlines()
        copy = self.folder / "changed rows.csv"
        fields = original[1].split(",")
        fields[1] = str(int(fields[1]) + 1)
        copy.write_text("\n".join([original[0], ",".join(fields), *original[2:]]) + "\n")
        changed = self.command(*rust, copy)
        self.assertNotEqual(output, changed)
        self.assertEqual(changed, self.command(*bridge, copy))
        for lines in ([r + (",experimental" if i == 0 else ",1") for i, r in enumerate(original)],
                      original + [original[1]], [original[0], original[1] + ",0", *original[2:]],
                      [original[0], original[1].rsplit(",", 1)[0] + ",2", *original[2:]]):
            copy.write_text("\n".join(lines) + "\n")
            for cmd in (rust, bridge):
                self.assertFalse(self.command(*cmd, copy, ok=False).strip())


if __name__ == "__main__":
    unittest.main()
