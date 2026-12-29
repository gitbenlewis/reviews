"""Independent arithmetic, isolated extraction, and deliberate changes to teaching inputs."""

import csv
from contextlib import contextmanager
import importlib.util
from io import BytesIO, StringIO
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile


ATLAS = Path(__file__).resolve().parents[1]
SOURCE = ATLAS / "examples"
RSCRIPT = os.environ.get("RSCRIPT") or shutil.which("Rscript")
HAS_NUMPY = importlib.util.find_spec("numpy") is not None


def records(path):
    with path.open(encoding="utf-8", newline="") as source:
        return list(csv.DictReader(source))


def metrics(rows):
    values = {(int(r["exercise"]), r["metric"]): float(r["value"]) for r in rows}
    if len(values) != len(rows) or not all(math.isfinite(v) for v in values.values()):
        raise AssertionError("Duplicate or nonfinite output")
    return values


class ExerciseInputs(unittest.TestCase):
    def test_rebuilds_with_and_without_companion_table(self):
        script = SOURCE / "generate_inputs.py"
        with tempfile.TemporaryDirectory() as root:
            for name, args in [("standalone", []), ("full", ["--bike", ATLAS / "data/predictions/bike.csv"])]:
                target = Path(root) / name
                subprocess.run([sys.executable, "-B", script, target, *args], cwd=root, check=True)
                self.assertEqual({p.name for p in (SOURCE / "inputs").glob("*.csv")},
                                 {p.name for p in target.glob("*.csv")})
                for path in target.glob("*.csv"):
                    with self.subTest(source=name, table=path.name):
                        reference = records(SOURCE / "inputs" / path.name)
                        rebuilt = records(path)
                        self.assertEqual(len(reference), len(rebuilt))
                        for a, b in zip(reference, rebuilt):
                            self.assertEqual(a.keys(), b.keys())
                            for key, value in a.items():
                                if value != b[key]:
                                    # Normal draws can differ by a few last-place bits across math libraries.
                                    self.assertTrue(math.isclose(float(value), float(b[key]), abs_tol=1e-13,
                                                                 rel_tol=1e-13), (key, value, b[key]))

    def test_saved_forecast_subset_and_scores(self):
        saved = records(SOURCE / "inputs/bike.csv")
        full = records(ATLAS / "data/predictions/bike.csv")
        self.assertEqual(saved, [{key: row[key] for key in saved[0]} for row in full])
        scores = json.loads((ATLAS / "data/forecast.json").read_text())["scores"]
        expected = metrics(records(SOURCE / "expected.csv"))
        for split, models in scores.items():
            for model, stats in models.items():
                for measure, value in stats.items():
                    self.assertAlmostEqual(expected[1, f"{split}.{model}.{measure}"], value, places=8)

    def test_shared_glm_and_calibration_results_match_the_labs(self):
        lab = json.loads((ATLAS / "data/links.json").read_text())
        key = metrics(records(SOURCE / "expected.csv"))
        counts = records(SOURCE / "inputs/exposure.csv")
        self.assertEqual([float(r["weeks"]) for r in counts], lab["exposure"])
        self.assertEqual([int(r["count"]) for r in counts], lab["counts"])
        for row, estimate in zip(counts, lab["expected"]):
            self.assertAlmostEqual(key[4, f"x_{row['x']}.count_{row['weeks']}"], estimate)
        for high, value in enumerate(lab["doubled"]):
            self.assertAlmostEqual(key[4, f"high_{high}.x_1.p"], value)
        for name, scale in [("original", 1), ("sharpened", 2)]:
            model = next(m for m in lab["calibration"] if m["scale"] == scale)
            for measure, value in [("auc", model["auc"]), ("brier", model["brier"]),
                                   ("log_loss", model["logloss"]), ("calibration_slope", model["cal"][1])]:
                self.assertAlmostEqual(key[10, f"{name}.{measure}"], value)

    def test_constructed_examples(self):
        expected = metrics(records(SOURCE / "expected.csv"))
        self.assertAlmostEqual(expected[2, "base.slope"], 1.5)
        self.assertAlmostEqual(expected[2, "base.rss"], 1.5)
        self.assertAlmostEqual(expected[2, "base.individual_width"], 2 * expected[2, "base.mean_width"])
        self.assertAlmostEqual(expected[3, "largest_change"], 0)
        self.assertAlmostEqual(expected[3, "test.E"], 9)
        self.assertAlmostEqual(expected[4, "high_0.x_1.p"], 2 / 11)
        self.assertAlmostEqual(expected[4, "high_1.x_1.p"], 2 / 3)
        self.assertAlmostEqual(expected[4, "x_1.count_20"], 2 * expected[4, "x_1.count_10"])
        for name, mse in [("fixed", 8), ("moderate", 6), ("unstable", 20)]:
            self.assertEqual(expected[5, name + ".mse"], mse)
            self.assertEqual(sum(expected[5, name + "." + k] for k in ("bias2", "variance", "noise")), mse)
        for name in ("linear", "quadratic", "degree8", "ridge_005", "ridge_1"):
            gap = expected[5, name + ".test_mse"] - expected[5, name + ".expected"]
            self.assertLess(abs(gap), 3 * expected[5, name + ".gap_se"])
        self.assertAlmostEqual(expected[6, "pc1.projector_12"], 0.5)
        self.assertAlmostEqual(expected[7, "later.partial.person_mae"], 4 / 3)
        self.assertAlmostEqual(expected[7, "later.partial.row_mae"], 1.5)
        self.assertAlmostEqual(expected[8, "null_first"], 1 / (8 * 7))
        self.assertAlmostEqual(expected[8, "s1_day8"], expected[8, "s0_day8"] ** expected[8, "hr"])
        self.assertAlmostEqual(expected[9, "paired_change"], expected[9, "ridge.mae"] - expected[9, "baseline.mae"])
        self.assertAlmostEqual(expected[10, "original.brier"], 0.15)
        self.assertAlmostEqual(expected[10, "original.auc"], expected[10, "sharpened.auc"])
        for label, count in [("tp", 16), ("tn", 16), ("fp", 4), ("fn", 4)]:
            self.assertEqual(expected[10, "original." + label], count)
            self.assertEqual(expected[10, "sharpened." + label], count)


@unittest.skipUnless(HAS_NUMPY, "Paired scripts need a Python environment with NumPy")
class ExtractedExercises(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.cwd = Path(temp.name)
        cls.root = cls.cwd / "extracted exercises"
        # Include only the files a reader receives, then run from outside the extracted directory.
        archive = BytesIO()
        with ZipFile(archive, "w") as z:
            for path in [*SOURCE.glob("*.py"), *SOURCE.glob("*.R"), *SOURCE.glob("*.csv"),
                         *SOURCE.glob("*.md"), *SOURCE.glob("inputs/*.csv")]:
                z.write(path, path.relative_to(SOURCE))
        with ZipFile(archive) as z:
            z.extractall(cls.root)
        cls.commands = {"python": [sys.executable, "-B", cls.root / "exercises.py"]}
        if RSCRIPT:
            cls.commands["R"] = [RSCRIPT, "--vanilla", cls.root / "exercises.R"]
        cls.base = cls.execute("python", "--details")

    @classmethod
    def execute(cls, language, *args, failure=None):
        cmd = [*cls.commands[language], *map(str, args)]
        result = subprocess.run(cmd, cwd=cls.cwd, text=True, capture_output=True, timeout=60)
        if failure:
            if result.returncode == 0 or failure.lower() not in result.stderr.lower():
                raise AssertionError(f"{language} expected error '{failure}', received {result.stderr}")
            return
        if result.returncode:
            raise AssertionError(f"{language} failed with {result.stderr}")
        return metrics(list(csv.DictReader(StringIO(result.stdout))))

    @contextmanager
    def changed(self, relative, modify):
        path = self.root / relative
        original = path.read_bytes()
        rows = records(path)
        modify(rows)
        try:
            with path.open("w", newline="", encoding="utf-8") as stream:
                writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
                writer.writeheader()
                writer.writerows(rows)
            yield
        finally:
            path.write_bytes(original)

    def test_python_recomputes_every_answer(self):
        expected = metrics(records(self.root / "expected.csv"))
        self.assertEqual({k for k in self.base if not k[1].startswith("detail.")}, expected.keys())
        for k, value in expected.items():
            self.assertAlmostEqual(self.base[k], value, delta=1e-10 + 1e-11 * abs(value))
        first = next(row for row in records(self.root / "inputs/bike.csv") if row["split"] == "final")
        self.assertEqual(self.base[1, f"detail.{first['date']}.seasonal.error"],
                         float(first["seasonal"]) - float(first["actual"]))
        self.assertEqual(self.base[8, "detail.day_3.km"], 0.75)
        self.assertEqual(self.base[8, "detail.day_8.km"], 0.375)

    @unittest.skipUnless(RSCRIPT, "Set RSCRIPT or put Rscript on PATH for independent R verification")
    def test_all_python_and_r_answers_and_diagnostics_match(self):
        other = self.execute("R", "--details")
        self.assertEqual(self.base.keys(), other.keys())
        for k, value in self.base.items():
            self.assertAlmostEqual(other[k], value, delta=1e-10 + 1e-11 * abs(value), msg=str(k))

    def test_answer_key_is_checked_but_never_used_as_predictions(self):
        def spoil(rows):
            next(r for r in rows if r["metric"] == "base.slope")["value"] = "100"

        with self.changed("expected.csv", spoil):
            for language in self.commands:
                with self.subTest(language=language):
                    self.execute(language, 2, failure="base.slope")
                    actual = self.execute(language, 2, "--explore")
                    self.assertAlmostEqual(actual[2, "base.slope"], 1.5)

    def test_invalid_inputs_fail_before_scoring(self):
        cases = [
            (1, "bike", {"split": "final"}, "forecast split"),
            (1, "bike", {"date": "2011-10-06"}, "consecutive"),
            (4, "exposure", {"weeks": "0"}, "exposure"),
            (4, "exposure", {"x": "2"}, "binary exposure groups"),
            (4, "odds", {"events": "20"}, "events or trials"),
            (4, "odds", {"x": "1"}, "binary high and x combination"),
            (7, "visits", {"visit": "5"}, "history"),
            (8, "events", {"entry": "3"}, "event table"),
            (9, "folds", {"fold": "2"}, "person crosses"),
            (10, "probability", {"p": "1.1"}, "probabilities"),
        ]
        for number, name, update, failure in cases:
            with self.changed(f"inputs/{name}.csv", lambda rows: rows[0].update(update)):
                for language in self.commands:
                    with self.subTest(language=language, name=name, update=update):
                        self.execute(language, number, "--explore", failure=failure)

    def test_glm_rejects_separation_and_all_zero_rate_groups(self):
        cases = [
            ("odds", "events", [0, 11, 0, 9], "separation"),  # complete separation by x
            ("odds", "events", [0, 2, 5, 9], "separation"),   # quasi-separation by high + x
            ("exposure", "count", [0, 11, 0, 19], "zero total events"),
        ]
        for name, key, counts, failure in cases:
            def replace_counts(rows):
                for row, value in zip(rows, counts, strict=True):
                    row[key] = str(value)

            with self.changed(f"inputs/{name}.csv", replace_counts):
                for language in self.commands:
                    with self.subTest(language=language, counts=counts):
                        self.execute(language, 4, "--explore", failure=failure)

    def test_glm_accepts_zero_cells_with_finite_estimates(self):
        def change_odds(rows):
            # The off-diagonal cells have all the events, which no additive logit can separate.
            for row in rows:
                row["trials"] = "10"
                row["events"] = "0" if row["high"] == row["x"] else "10"

        with self.changed("inputs/odds.csv", change_odds), self.changed(
                "inputs/exposure.csv", lambda rows: rows[0].update(count="0")):
            for language in self.commands:
                with self.subTest(language=language):
                    values = self.execute(language, 4, "--explore")
                    self.assertAlmostEqual(values[4, "odds_ratio"], 1)
                    self.assertAlmostEqual(values[4, "high_0.x_0.p"], 0.5)
                    self.assertAlmostEqual(values[4, "x_0.rate"], 11 / 30)
                    self.assertAlmostEqual(values[4, "rate_ratio"], 30 / 11)

    def test_new_entry_at_an_event_time_is_excluded(self):
        with self.changed("inputs/events.csv", lambda rows: rows[-1].update(entry="7")):
            for language in self.commands:
                values = self.execute(language, 8, "--details", "--explore")
                self.assertEqual(values[8, "detail.day_7.at_risk"], self.base[8, "detail.day_7.at_risk"] - 1)
                self.assertEqual(values[8, "detail.day_8.at_risk"], self.base[8, "detail.day_8.at_risk"])
                self.assertNotAlmostEqual(values[8, "beta"], self.base[8, "beta"])

    def test_outer_labels_cannot_change_their_own_selection_or_predictions(self):
        def perturb(rows):
            for i, row in enumerate(rows):
                if row["fold"] == "1":
                    row["y"] = str(120 + i)

        for name, number in [("genes", 6), ("folds", 9)]:
            path = f"inputs/{name}.csv"
            people = {r.get("person") for r in records(self.root / path) if r["fold"] == "1"}
            with self.changed(path, perturb):
                for language in self.commands:
                    with self.subTest(language=language, name=name):
                        values = self.execute(language, number, "--explore", "--details")
                        if number == 6:
                            for rank in (1, 2, 3):
                                key = (6, f"detail.honest.fold_1.rank_{rank}")
                                self.assertEqual(values[key], self.base[key])
                            self.assertNotEqual(values[6, "leaked.rmse"], self.base[6, "leaked.rmse"])
                        else:
                            self.assertNotEqual(values[9, "fold_1.outer_mae"], self.base[9, "fold_1.outer_mae"])
                            self.assertEqual(values[9, "fold_1.lambda"], self.base[9, "fold_1.lambda"])
                            self.assertAlmostEqual(values[9, "fold_1.inner_mae"], self.base[9, "fold_1.inner_mae"])
                            for person in people:
                                for v in (1, 2, 3):
                                    key = (9, f"detail.{person}.visit_{v}.ridge")
                                    self.assertAlmostEqual(values[key], self.base[key])

    @unittest.skipUnless(importlib.util.find_spec("statsmodels"), "statsmodels required for PHReg check")
    def test_independent_efron_fit(self):
        import numpy as np
        from statsmodels.duration.hazard_regression import PHReg

        events = records(self.root / "inputs/events.csv")
        time, x, status, entry = [np.array([float(r[k]) for r in events]) for k in ("time", "x", "event", "entry")]
        fit = PHReg(time, x[:, None], status=status, entry=entry, ties="efron").fit()
        self.assertAlmostEqual(fit.params[0], self.base[8, "beta"], places=10)
        self.assertAlmostEqual(fit.bse[0], self.base[8, "se"], places=10)
        self.assertAlmostEqual(fit.llf, self.base[8, "loglik"], places=10)

    @unittest.skipUnless(importlib.util.find_spec("sklearn"), "scikit-learn required for pipeline check")
    def test_independent_grouped_pipeline_with_scaled_ridge_penalty(self):
        import numpy as np
        from sklearn.linear_model import Ridge
        from sklearn.pipeline import make_pipeline
        from sklearn.preprocessing import StandardScaler

        rows = records(self.root / "inputs/folds.csv")
        X = np.array([[float(row[key]) for key in ("x1", "x2", "x3")] for row in rows])
        y = np.array([float(row["y"]) for row in rows])
        folds = np.array([int(row["fold"]) for row in rows])
        for outer in np.unique(folds):
            test = folds == outer
            penalty = self.base[9, f"fold_{outer}.lambda"]
            fit = make_pipeline(StandardScaler(), Ridge(alpha=(~test).sum() * penalty)).fit(X[~test], y[~test])
            for index, value in zip(np.flatnonzero(test), fit.predict(X[test])):
                row = rows[index]
                metric = f"detail.{row['person']}.visit_{row['visit']}.ridge"
                self.assertAlmostEqual(value, self.base[9, metric], places=10)


if __name__ == "__main__":
    unittest.main()
