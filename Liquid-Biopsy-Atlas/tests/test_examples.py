"""Independent checks on the shared fictional exercises and their downloadable answers."""
import csv
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"
spec = importlib.util.spec_from_file_location("mrd_reference", EXAMPLES / "solve.py")
reference = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reference)


class ExerciseTests(unittest.TestCase):
    def test_sampling_and_repeated_read_probabilities(self):
        for n in (0, 1, 100, 1000, 2000):
            for p in (0, 0.001, 0.01, 1):
                with self.subTest(n=n, p=p):
                    zero, one, several = reference.count_templates(n, p)
                    self.assertAlmostEqual(zero + one + several, 1)
                    self.assertTrue(all(0 <= x <= 1 for x in (zero, one, several)))
                    for reads in (1, 5, 20):
                        self.assertEqual(reference.repeated_reads(n, p, reads), (n * reads, zero))
        zero, one, several = reference.count_templates(1000, 0.001)
        self.assertAlmostEqual(zero, 0.36769542477096373)
        self.assertAlmostEqual(one, 0.36806348825922297)
        self.assertAlmostEqual(several, 0.26424108696981335)
        self.assertEqual(reference.count_templates(0, 0.001), (1, 0, 0))
        with self.assertRaises(ValueError):
            reference.count_templates(10, math.nan)

    def test_serial_gap_uses_observed_dates(self):
        draws = [(150, "detected", True), (90, "failed", False), (30, "undetected", True)]
        self.assertEqual(reference.first_signal(draws, 210), (150, 60))
        self.assertEqual(reference.first_signal(draws, 120), (150, -30))
        self.assertEqual(reference.first_signal(draws, None), (150, None))
        self.assertEqual(reference.first_signal(draws[1:], 210), (None, None))
        draws[1] = (90, "detected", True)
        self.assertEqual(reference.first_signal(draws, 210), (90, 120))

    def test_below_quantification_is_detected_without_an_amount(self):
        signal = "below_quantification"
        draws = [(30, "failed", False), (90, signal, True), (150, "undetected", True)]
        self.assertEqual(reference.first_signal(draws, None), (90, None))
        people = [(365, None, None, 90, signal, True)]
        self.assertEqual(reference.landmark_counts(90, people), (0, 0, 0, 1, 1, 1))

    def test_predictive_values_and_unknowns(self):
        common = reference.predictive_table(1000, 100, 80, 95, 0)
        self.assertEqual(common[:7], (80, 45, 20, 855, 0, 80 / 125, 855 / 875))
        rare = reference.predictive_table(10000, 100, 80, 95, 0)
        self.assertEqual(rare[:7], (80, 495, 20, 9405, 0, 80 / 575, 9405 / 9425))
        partial = reference.predictive_table(1000, 100, 80, 95, 25)
        self.assertEqual(partial, (80, 45, 20, 830, 25, 0.64, None, 830 / 875, 855 / 875))
        self.assertIsNone(reference.predictive_table(100, 0, 80, 100, 0)[5])
        self.assertIsNone(reference.predictive_table(100, 100, 100, 95, 0)[6])
        with self.assertRaises(ValueError):
            reference.predictive_table(1000, 100, 80, 95, 856)

    def test_landmark_ties_and_late_draws(self):
        people = [
            (30, 30, None, 30, "detected", True),
            (30, None, 30, None, "not_collected", False),
            (30, None, None, 30, "detected", True),
            (60, None, None, 31, "detected", True),
            (60, None, None, 30, "failed", False),
            (29, None, None, None, "not_collected", False),
        ]
        self.assertEqual(reference.landmark_counts(30, people), (1, 1, 1, 3, 1, 1))

    def test_assignment_stage_changes_who_can_enter(self):
        self.assertEqual(reference.participant_flow(100, 80, 24, 50, 50, False),
                         (20, 56, 100, 100, 0, 0))
        self.assertEqual(reference.participant_flow(100, 80, 24, 10, 10, True),
                         (20, 56, 24, 20, 4, 80))
        with self.assertRaises(ValueError):
            reference.participant_flow(100, 80, 24, 10, 15, True)

    def test_manifest_and_shared_inputs(self):
        exercises = json.loads((ROOT / "data/exercises.json").read_text())
        reader = json.loads((EXAMPLES / "reader.json").read_text())
        self.assertEqual(reader["units"], [[e[k] for k in ("id", "title", "function", "expected")]
                                          for e in exercises])
        result = subprocess.check_output([sys.executable, "-B", EXAMPLES / "solve.py"], text=True)
        self.assertEqual(result, (EXAMPLES / "expected.tsv").read_text())
        values = {(lab, case, key): value for lab, case, key, value
                  in csv.reader(result.splitlines(), delimiter="\t")}
        self.assertEqual({lab for lab, _, _ in values}, {e["id"] for e in exercises})
        self.assertEqual(values["4", "fictional_P01", "scan_minus_detection_days"], "60")
        for day, wanted in ((30, (8, 7, 2)), (150, (5, 4, 1))):
            observed = tuple(int(values["6", f"fictional_day_{day}", name])
                             for name in ("eligible", "evaluable", "positive"))
            self.assertEqual(observed, wanted)


if __name__ == "__main__":
    unittest.main()
