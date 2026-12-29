"""Numerical checks on the four-route exercise set. See also tests/example_coverage.py."""
import csv
from fractions import Fraction
import json
from math import comb, factorial, log, sqrt
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"
sys.path.insert(0, str(EXAMPLES))
import exercises as lab
from inputs import read_inputs
sys.path.pop(0)

DATA = read_inputs()
RECORDS = json.loads((ROOT / "data/exercises.json").read_text(encoding="utf-8"))


def results(number, **changes):
    fn = getattr(lab, RECORDS[number - 1]["function"])
    return dict(fn({**DATA[str(number)], **changes}))


def beta(a, b):
    return Fraction(factorial(a - 1) * factorial(b - 1), factorial(a + b - 1))


def predictive(k, n, a, b):
    return comb(n, k) * beta(a + k, b + n - k) / beta(a, b)


class Calculations(unittest.TestCase):
    def test_reader_and_expected_table(self):
        reader = json.loads((EXAMPLES / "reader.json").read_text(encoding="utf-8"))
        self.assertEqual(reader["key"], "bayes")
        self.assertTrue(reader["nested"] and reader["selectOriginal"])
        self.assertEqual([r["id"] for r in RECORDS], list(map(str, range(1, 13))))
        self.assertEqual(reader["units"], [[r[k] for k in ("id", "title", "function", "expected")]
                                          for r in RECORDS])
        self.assertEqual(set(DATA), {r["id"] for r in RECORDS})
        with (EXAMPLES / "expected.tsv").open(encoding="utf-8") as stream:
            rows = list(csv.reader(stream, delimiter="\t"))
        actual = {(key, name): value for key in DATA for name, value in results(int(key)).items()}
        self.assertEqual(list(actual), [(key, name) for key, name, _ in rows])
        for key, name, value in rows:
            self.assertAlmostEqual(float(value), actual[key, name], delta=1e-10)

    def test_sequential_and_batch_agree_including_empty_prefix(self):
        sample = DATA["1"]["outcomes"]
        a, b = DATA["1"]["prior"]
        for end in range(len(sample) + 1):
            seq = sample[:end]
            r = results(1, outcomes=seq)
            self.assertEqual((r["posterior_a"], r["posterior_b"]), (a, b))
            self.assertEqual(r, results(1, outcomes=seq[::-1]))
            self.assertEqual(r["next_success"], a / (a + b))
            if end < len(sample):
                a += sample[end]
                b += 1 - sample[end]
        self.assertEqual(r["rate_above_half"], 163/256)
        self.assertEqual(r["comparison_next"], 23/45)
        for name, p in (("rate_lower_90", 0.05), ("rate_upper_90", 0.95)):
            self.assertAlmostEqual(lab.beta_cdf(r[name], 5, 4), p, delta=1e-12)

    def test_conditioning_and_undefined_flag(self):
        r = results(2)
        self.assertEqual(r["affected_given_flag"], 90/585)
        self.assertAlmostEqual(r["posterior_odds"], 18/99)
        self.assertEqual(results(2, sensitivity=[0], false_positive=[0]),
                         {"true_flags": 0, "false_flags": 0})
        self.assertEqual(results(2, false_positive=[0])["affected_given_flag"], 1)

    def test_prior_predictive_tail_is_computed_before_update(self):
        r = results(3)
        for name in ("low", "uniform", "high"):
            a, b = map(int, DATA["3"][name])
            tail = sum(predictive(k, 10, a, b) for k in range(8, 11))
            self.assertAlmostEqual(r[name + "_prior_tail"], float(tail), delta=1e-12)
        self.assertEqual(r["low_mean"], 1/2)
        self.assertEqual(r["uniform_mean"], 3/4)
        self.assertAlmostEqual(results(3, sample=[0, 10])["low_prior_tail"], 1)

    def test_predictive_loss_and_smallest_tie(self):
        pmf = [predictive(k, 10, 5, 4) for k in range(11)]
        losses = [sum(p * (4 * max(0, k - c) + max(0, c - k)) for k, p in enumerate(pmf))
                  for c in range(11)]
        r = results(4)
        self.assertEqual((r["capacity"], r["expected_loss"]), (losses.index(min(losses)), min(losses)))
        self.assertLess(sum(pmf[:8]), Fraction(4, 5))
        self.assertGreaterEqual(sum(pmf[:9]), Fraction(4, 5))
        self.assertAlmostEqual(r["fixed_over_flexible"], 35/24)
        for n in range(1, 20, 2):
            tied = results(4, sample=[0, 0], batch=[n], shortage_cost=[1])
            self.assertEqual(tied["capacity"], n // 2)
        one = results(4, batch=[1])
        self.assertAlmostEqual(one["predictive_variance"], one["plugin_variance"])

    def test_count_units_and_zero_exposure(self):
        r = results(5)
        self.assertEqual(r["mean_count"], r["mean_count_minutes"])
        self.assertEqual(r["count_variance"], 8.25)
        self.assertEqual(results(5, count=[0])["signals_per_hour"], 0.5)
        self.assertEqual(results(5, count=[0], hours=[0])["signals_per_hour"], 2)
        with self.assertRaises(ValueError):
            results(5, hours=[0])

    def test_prediction_variance_includes_noise(self):
        r = results(6)
        self.assertEqual(r["posterior_slope"], 7/14)
        for sd in (0.5, 1, 3):
            r = results(6, noise_sd=[sd])
            self.assertAlmostEqual(r["new_response_variance"] - r["mean_response_variance"], sd**2)
        with self.assertRaises(ValueError):
            results(6, y=[1])

    def test_excluding_every_site_prevents_leakage(self):
        sites = list(zip(map(int, DATA["7"]["successes"]), map(int, DATA["7"]["trials"])))
        self.assertEqual(results(7)["pooled_mean"], 66/107)
        for i, (y, n) in enumerate(sites):
            training = sites[:i] + sites[i+1:]
            weights = lab.site_weights(training)
            self.assertAlmostEqual(sum(weights), 1)
            new = sum(w * a / (a + b) for w, (a, b) in zip(weights, lab.GRID))
            before = results(7, site=[i + 1])
            changed = DATA["7"]["successes"].copy()
            changed[i] = 0 if y else n
            after = results(7, site=[i + 1], successes=changed)
            self.assertAlmostEqual(new, before["unseen_site_next"])
            self.assertEqual(before["unseen_site_next"], after["unseen_site_next"])
            self.assertNotEqual(before["new_site_next"], after["new_site_next"])
            self.assertNotEqual(before["known_site_next"], after["known_site_next"])
            self.assertNotEqual(before["held_out_mass"], after["held_out_mass"])
            self.assertAlmostEqual(before["held_out_log_score"], log(before["held_out_mass"]))

    def test_switch_tails_condition_on_different_events(self):
        # Two constant strings and two one-switch strings at each interior total.
        lower = sum((1 if k in (0, 12) else 2) * beta(8+k, 20-k) / beta(8, 8)
                    for k in range(13))
        upper = 2 * beta(14, 14) / beta(8, 8)
        r = results(8)
        self.assertAlmostEqual(r["clustered_predictive_tail"], float(lower), delta=1e-12)
        self.assertAlmostEqual(r["alternating_predictive_tail"], float(upper), delta=1e-12)
        for name in ("clustered", "alternating"):
            self.assertEqual(r[name + "_conditional_tail"], 2/comb(12, 6))

    def test_replay_and_failure_despite_high_acceptance(self):
        r = results(9)
        self.assertEqual(r, results(9))
        self.assertEqual(r["target_mean"], 5/9)
        size = len(DATA["9"]["starts"]) * DATA["9"]["retained"][0]
        theoretical_error = sqrt((2/81) / size)
        self.assertLess(abs(r["independent_mean"] - 5/9), 4 * theoretical_error)
        self.assertAlmostEqual(r["independent_mcse"], theoretical_error, delta=0.1 * theoretical_error)
        self.assertGreater(r["narrow_acceptance"], r["regular_acceptance"])
        self.assertGreater(r["narrow_spread"], 0.5)
        self.assertGreater(r["narrow_spread"], r["regular_spread"])
        with self.assertRaises(ValueError):
            results(9, starts=[0, 0.5])

    def test_updated_mixture_weights(self):
        r = results(10)
        self.assertEqual([r[f"power_{p}_mean"] for p in (0, 50, 100)], [1/3, 1/2, 9/16])
        history = predictive(3, 10, 15, 7)
        w = history / (history + Fraction(1, 11))
        self.assertAlmostEqual(r["current_history_weight"], float(w), delta=1e-12)
        self.assertAlmostEqual(r["current_mixture_mean"], float(w * Fraction(18, 32) + (1-w)/3))
        self.assertGreater(r["aligned_history_weight"], r["current_history_weight"])

    def test_two_look_paths_by_rational_arithmetic(self):
        r = results(11)
        self.assertEqual((r["early_boundary"], r["final_boundary"]), (8, 14))
        for name, p in (("null", Fraction(1, 2)), ("alternative", Fraction(7, 10))):
            pmf = [comb(10, y) * p**y * (1-p)**(10-y) for y in range(11)]
            paths = [(i, j, a*b) for i, a in enumerate(pmf) for j, b in enumerate(pmf)]
            single = sum(w for i, j, w in paths if i + j >= 14)
            two = sum(w for i, j, w in paths if i >= 8 or i + j >= 14)
            expected = sum(w * (10 if i >= 8 else 20) for i, _, w in paths)
            for key, value in (("final_only", single), ("two_looks", two), ("expected_n", expected)):
                self.assertAlmostEqual(r[f"{name}_{key}"], float(value), delta=1e-12)
        self.assertEqual(results(11, threshold=[1])["null_two_looks"], 0)

    def test_nested_fictional_outcomes_and_arm_reversal(self):
        record = json.loads((ROOT / "data/inputs/aml.json").read_text())
        self.assertTrue(record["synthetic"])
        for arm, values in record["arms"].items():
            for endpoint in ("RESP", "CR"):
                self.assertEqual(DATA["12"][f"{endpoint}_{arm}".lower()], [values[endpoint], values["n"]])
        r = results(12)
        reverse = results(12, **{f"{endpoint}_{arm}": DATA["12"][f"{endpoint}_{other}"]
                                for endpoint in ("resp", "cr") for arm, other in
                                (("experimental", "control"), ("control", "experimental"))})
        for label in ("resp", "cr"):
            y, n = map(int, DATA["12"][label + "_experimental"])
            z, m = map(int, DATA["12"][label + "_control"])
            # Integrate the control CDF term by term over the experimental density.
            exact = sum(predictive(j, m+1, 1+y, 1+n-y) for j in range(z+1, m+2))
            self.assertAlmostEqual(r[label + "_above_zero"], float(exact), delta=1e-10)
            self.assertAlmostEqual(r[label + "_above_zero"] + reverse[label + "_above_zero"], 1)
            self.assertAlmostEqual(r[label + "_lower_90"], -reverse[label + "_upper_90"])
        with self.assertRaises(ValueError):
            results(12, cr_experimental=[46, 60])

    def test_quadrature_refinement_and_uniform_difference(self):
        rule = list(lab.quadrature(100))
        for d in (-0.7, 0, 0.15, 0.8, 1):
            exact = (1-d)**2/2 if d >= 0 else 1 - (1+d)**2/2
            self.assertAlmostEqual(lab.difference_tail((1, 1), (1, 1), d, rule), exact, delta=1e-12)
        r = results(12)
        for name, a, c in (("resp", 46, 41), ("cr", 40, 37)):
            refined = lab.difference_tail((a, 62-a), (c, 62-c), 0.05, rule)
            self.assertAlmostEqual(r[name + "_above_margin"], refined, delta=1e-10)

    def test_five_point_margin_by_exact_polynomial_integration(self):
        # Substitute t = (1 + 19u)/20 into f_E(t) F_C(t - 1/20) dt. Expand
        # t^(a-1) and (1 - t + 1/20)^(n-j). Each term integrates to a Beta
        # function times a rational coefficient, independently of the quadrature.
        r = results(12)
        for name, a, c in (("resp", 46, 41), ("cr", 40, 37)):
            b, n = 62 - a, 61
            numerator = sum(comb(n, j) * comb(a-1, i) * comb(n-j, k)
                            * 19**(b+j+i+k) * beta(j+i+1, b+k)
                            for j in range(c, n+1) for i in range(a) for k in range(n-j+1))
            exact = numerator / (20**(a+b+n-1) * beta(a, b))
            self.assertAlmostEqual(r[name + "_above_margin"], float(exact), delta=1e-12)


class CommandLine(unittest.TestCase):
    def test_independent_copy_reads_changed_inputs(self):
        commands = [[sys.executable, "-B", "exercises.py"]]
        if shutil.which("Rscript"):
            commands.append(["Rscript", "--vanilla", "exercises.R"])
        # Copy no result file. Each command must recompute the estimate from inputs.
        with tempfile.TemporaryDirectory(prefix="Bayes examples ") as path:
            folder = Path(path)
            for file in ("exercises.py", "exercises.R", "inputs.py"):
                shutil.copyfile(EXAMPLES / file, folder / file)
            source = (EXAMPLES / "inputs.csv").read_text()
            changed = source.replace("4,sample,3 5", "4,sample,0 0").replace(
                "4,batch,10", "4,batch,9").replace("4,shortage_cost,4", "4,shortage_cost,1")
            (folder / "inputs.csv").write_text(changed)
            for cmd in commands:
                answer = subprocess.check_output([*cmd, "4"], text=True, cwd=folder)
                self.assertIn("4\tcapacity\t4.0000000000\n", answer)
                failed = subprocess.run([*cmd, "bad-id"], cwd=folder, capture_output=True)
                self.assertNotEqual(failed.returncode, 0)
            (folder / "inputs.csv").write_text(changed + "4,batch,9\n")
            with self.assertRaises(ValueError):
                read_inputs(folder / "inputs.csv")


if __name__ == "__main__":
    unittest.main()
