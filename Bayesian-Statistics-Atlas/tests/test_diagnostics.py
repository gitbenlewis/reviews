"""Checks for the fixed Lab 9 experiments, including deliberate failures."""
import json
import math
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from analysis import diagnostics as lab


class DiagnosticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(lab.RECORD.read_text(encoding="utf-8"))

    def test_exact_answer_and_grid_refinement(self):
        target = self.data["target"]
        self.assertEqual(target["posterior"], [5, 4])
        self.assertAlmostEqual(target["mean"], 5/9)
        self.assertAlmostEqual(target["sd"]**2, 2/81)
        self.assertAlmostEqual(target["aboveHalf"], 163/256)
        errors = []
        for cells in (200, 2000, 4000):
            approximation = lab.midpoint_grid(cells)
            errors.append(abs(approximation["aboveHalf"] - 163/256))
            self.assertLess(abs(approximation["mean"] - 5/9), 1e-7)
        self.assertLess(errors[2], errors[1])
        self.assertLess(errors[1], min(1e-7, errors[0]))

    def test_replay_all_transitions_on_probability_scale(self):
        seeds = set()
        for run in self.data["runs"].values():
            warmup, kept = run["warmup"], run["retained"]
            self.assertEqual(run["index"], list(range(warmup + 1, warmup + kept + 1)))
            self.assertEqual([c["id"] for c in run["chains"]], [1, 2, 3, 4])
            for chain in run["chains"]:
                self.assertNotIn(chain["seed"], seeds)
                seeds.add(chain["seed"])
                rng = np.random.Generator(np.random.PCG64(chain["seed"]))
                states = np.asarray(chain["warmup"] + chain["draws"])
                self.assertEqual(len(chain["warmup"]), warmup)
                self.assertEqual(len(chain["draws"]), kept)
                self.assertTrue(np.all((states > 0) & (states < 1)))
                if run["proposalSD"] is None:
                    self.assertEqual(warmup, 0)
                    self.assertIsNone(chain["acceptance"])
                    self.assertIsNone(chain["start"])
                    np.testing.assert_array_equal(states, rng.beta(5, 4, kept))
                    continue
                before = np.r_[chain["start"], states[:-1]]
                proposed = before + run["proposalSD"] * rng.standard_normal(len(states))
                u = 1 - rng.random(len(states))
                # The common normalizing constant cancels in a density ratio.
                old = before**4 * (1-before)**3
                new = proposed**4 * (1-proposed)**3
                accept = (proposed > 0) & (proposed < 1) & (u*old <= new)
                np.testing.assert_array_equal(states, np.where(accept, proposed, before))
                self.assertEqual(chain["acceptance"], accept[warmup:].mean())

    def test_simulated_means_and_real_mixing_failure(self):
        for key, run in self.data["runs"].items():
            draws = np.array([c["draws"] for c in run["chains"]])
            summary = lab.diagnostics(draws)
            self.assertEqual(run["flagged"], key == "stuck")
            for field, value in summary.items():
                self.assertAlmostEqual(run[field], value, delta=1e-8)
            self.assertAlmostEqual(run["mcse"], draws.std(ddof=1) / math.sqrt(run["essMean"]))
            self.assertEqual(run["rhat"], max(run["rhatFolded"], run["rhatRank"]))
            if key == "stuck":
                self.assertGreaterEqual(run["rhat"], self.data["rhatLimit"])
                self.assertLess(run["essBulk"], 100 * len(draws))
                self.assertGreater(np.ptp(draws.mean(axis=1)), 0.5)
            else:
                se = math.sqrt(2/(81*draws.size)) if key == "independent" else run["mcse"]
                self.assertLess(abs(draws.mean() - 5/9), 5 * se)

    def test_unavailable_diagnostics(self):
        x = np.tile(np.arange(40, dtype=float), (4, 1))
        for broken in (x[:1], x[:, :11], np.tile([0., 1.], (4, 20))):
            with self.subTest(shape=broken.shape):
                result = lab.diagnostics(broken)
                self.assertTrue(result["flagged"])
                self.assertIsNone(result["rhat"])
                self.assertIsNone(result["mcse"])
        for value in (0.5, np.nan, np.inf):
            broken = x.copy()
            broken[0, :20] = value
            result = lab.diagnostics(broken)
            self.assertTrue(result["flagged"])
            self.assertIsNone(result["essBulk"])

    def test_scale_disagreement_needs_folding(self):
        # Symmetry forces all four chain means to agree despite unequal spread.
        z = np.random.default_rng(76).normal(size=(4, 2, 256))
        draws = np.concatenate((z, -z), axis=2).reshape(4, -1)
        draws[2:] *= 10
        result = lab.diagnostics(draws)
        self.assertLess(result["rhatRank"], 1.01)
        self.assertGreater(result["rhatFolded"], 1.01)
        self.assertTrue(result["flagged"])

    def test_calibration_ranks_from_finite_binomial_sums(self):
        sbc = self.data["sbc"]
        rng = np.random.Generator(np.random.PCG64(sbc["seed"]))
        p = rng.beta(2, 2, sbc["replicates"])
        y = rng.binomial(5, p)
        np.testing.assert_array_equal(p, sbc["truth"])
        np.testing.assert_array_equal(y, sbc["successes"])
        u = rng.random((len(y), sbc["draws"]))
        for key in ("correct", "omitted"):
            # For integer shapes I_p(a,b) is a binomial upper tail.
            cdf = np.empty_like(p)
            for successes in range(6):
                a = 2 + successes
                b = 2 + (5 - successes if key == "correct" else 0)
                n = a + b - 1
                x = p[y == successes]
                cdf[y == successes] = sum(math.comb(n,k) * x**k * (1-x)**(n-k)
                                          for k in range(a, n+1))
            ranks = (u < cdf[:, None]).sum(axis=1)
            np.testing.assert_array_equal(sbc[key]["ranks"], ranks)
            np.testing.assert_array_equal(sbc[key]["counts"], np.bincount(ranks // 10, minlength=10))
        correct = np.asarray(sbc["correct"]["ranks"])
        omitted = np.asarray(sbc["omitted"]["ranks"])
        self.assertTrue(np.all(omitted <= correct))
        np.testing.assert_array_equal(omitted[y == 5], correct[y == 5])
        self.assertLess(abs(correct.mean() - 49.5), 5 * math.sqrt((100**2 - 1) / (12 * len(y))))
        self.assertGreater(sbc["omitted"]["counts"][0], sbc["expected"] + 5*sbc["binSD"])


if __name__ == "__main__":
    unittest.main()
