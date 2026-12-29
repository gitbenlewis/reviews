"""Check the published values directly, independently of the fitting packages."""
import json
import math
from pathlib import Path
from statistics import fmean
import unittest

DATA = Path(__file__).resolve().parents[1] / "data"


def read(name):
    return json.loads((DATA / f"{name}.json").read_text())


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.p = read("pancreas")

    def distribution(self, values, tol=3e-8):
        self.assertTrue(all(0 <= x <= 1 for x in values))
        self.assertAlmostEqual(sum(values), 1, delta=tol)

    def test_linked_pancreas_rows(self):
        p = self.p
        n = len(p["xy"])
        for key in ("group", "times", "arrow", "keep", "boundary", "macro"):
            self.assertEqual(len(p[key]), n, key)
        for name, full, common in p["audit"]["cohort"]:
            self.assertLessEqual(common, full)
            label = "Fev+" if name == "Pre-endocrine" else name
            self.assertEqual(sum(p["groups"][i] == label for i in p["group"]), common)
        for j, root in enumerate(p["audit"]["roots"]):
            self.assertEqual(p["times"][root][j], 0)
            self.assertEqual(min(t[j] for t in p["times"]), 0)
        for time, membership in zip(p["times"], p["macro"]):
            self.assertEqual(len(time), len(p["audit"]["correlations"]))
            self.assertTrue(all(0 <= t <= 1 for t in time))
            self.assertEqual(len(membership), len(p["names"]))
            self.distribution(membership, 6e-6)
        for g in read("genes"):
            self.assertEqual("ms" in g, g["status"] != "outside")
            self.assertEqual("v" in g, g["status"] in ("included", "excluded"))
            self.assertEqual("refit" in g, "steady" in g)
            for key in ("s", "u", "ms", "mu", "v", "refit", "steady"):
                if key in g:
                    self.assertEqual(len(g[key]), n)
                    self.assertTrue(all(map(math.isfinite, g[key])))
            for x in g["s"] + g["u"]:
                self.assertTrue(x >= 0 and int(x) == x)

    def test_endpoint_sets(self):
        p = self.p
        self.assertEqual(p["ends"][-1], "Delta")
        self.assertCountEqual(p["automatic"], p["ends"][:-1])
        self.assertEqual(set(p["boundary"]), set(range(-1, len(p["ends"]))))
        for run, data in p["runs"].items():
            n = int(run[-1])
            self.assertLess(data["error"], 1e-9)
            self.assertLess(data["stepError"], 1e-9)
            for label, b, steps in zip(p["boundary"], data["p"], data["steps"], strict=True):
                self.assertEqual(len(b), n)
                self.distribution(b)
                if 0 <= label < n:
                    self.assertEqual(b[label], 1)
                    self.assertEqual(steps, 0)
                else:
                    self.assertTrue(steps >= 1 and math.isfinite(steps))
        # Removing Delta must change the stopping rule for former Delta representatives.
        changed = [i for i, k in enumerate(p["boundary"]) if k == 3]
        self.assertTrue(all(p["runs"]["velocity3"]["steps"][i] > 0 for i in changed))

    def test_sparse_velocity_first_step_equations(self):
        p = self.p
        ptr, cols, mass = p["ptr"], p["indices"], p["mass"]
        self.assertEqual(ptr[0], 0)
        self.assertEqual(ptr[-1], len(cols))
        self.assertEqual(len(cols), len(mass))
        self.assertEqual(len(ptr), len(p["boundary"])+1)
        for i, label in enumerate(p["boundary"]):
            j, k = ptr[i:i+2]
            weights = mass[j:k]
            self.distribution(weights)
            self.assertTrue(all(0 <= col < len(p["xy"]) for col in cols[j:k]))
            for n in (3, 4):
                if 0 <= label < n:
                    continue
                d = p["runs"]["velocity"+str(n)]
                edges = list(zip(weights, cols[j:k]))
                for z in range(n):
                    expected = sum(w*d["p"][dest][z] for w, dest in edges)
                    self.assertAlmostEqual(d["p"][i][z], expected, delta=3e-8)
                steps = 1 + sum(w*d["steps"][dest] for w, dest in edges)
                self.assertAlmostEqual(d["steps"][i], steps, delta=1.1e-4)

    def test_conditioned_marrow_paths(self):
        m = read("marrow")
        for run in ("main", "alternate"):
            self.assertEqual(len(m[run]), len(m["xy"]))
            for t, *values, entropy in m[run]:
                self.assertTrue(0 <= t <= 1)
                self.distribution(values, 2e-7)
                h = -sum(v*math.log(v) for v in values if v)
                self.assertAlmostEqual(h, entropy, delta=3e-6)
        c = m["curves"]
        for index, anchor in zip(c["selected"], c["anchors"], strict=True):
            path = c["paths"][index-1]
            self.assertEqual([path[0], path[-1]], [c["start"], anchor])
        for row in m["sling"]:
            for t, weight in zip(row[:3], row[3:], strict=True):
                self.assertEqual(t is None, weight == 0)
                self.assertTrue(t is None or 0 <= t <= 1)
                self.assertTrue(0 <= weight <= 1)

    def test_trend_families(self):
        report = read("trends")
        table = report["table"]
        self.assertEqual(report["tested"], len({row["gene"] for row in table}))
        self.assertEqual(report["converged"], sum(row["converged"] for row in table))
        for contrast in ("endpoints", "pattern", "position"):
            finite = []
            for row in table:
                p, q = (row[contrast+col] for col in ("P", "Q"))
                self.assertEqual(p is None, q is None)
                if p is not None:
                    self.assertTrue(row["converged"] and 0 <= p <= q <= 1)
                    finite.append((p, q))
            adjusted = 1
            for rank, (p, q) in reversed(list(enumerate(sorted(finite), 1))):
                adjusted = min(adjusted, p*len(table)/rank)
                self.assertTrue(math.isclose(q, adjusted, rel_tol=1.2e-5, abs_tol=1e-14))

    def test_training_baselines_and_losses(self):
        d = read("clones")
        rows = d["rows"]
        self.assertEqual(len(rows), d["audit"]["both"])
        self.assertEqual(sum(bool(r[4]+r[5]) for r in rows), d["audit"]["myeloid"])
        self.assertEqual(sum(bool(sum(r[4:7])) for r in rows), d["audit"]["mature"])
        self.assertTrue(all(r[2] > 0 and sum(r[4:8]) > 0 for r in rows))
        outcomes = [[v/sum(r[4:8]) for v in r[4:8]] for r in rows]
        for fold, group in {(r[0], r[1]) for r in rows}:
            train = [i for i, r in enumerate(rows) if r[0] != fold]
            within = [i for i in train if rows[i][1] == group]
            for start, subset in ((12, within if len(within) >= 10 else train), (16, train)):
                expected = [fmean(outcomes[i][j] for i in subset) for j in range(4)]
                for r in rows:
                    if r[:2] == [fold, group]:
                        for j, v in enumerate(expected):
                            self.assertAlmostEqual(v, r[start+j], delta=6e-9)
        for start, score in zip((8, 12, 16), d["scores"], strict=True):
            errors = []
            for r, truth in zip(rows, outcomes):
                pred = r[start:start+4]
                self.distribution(pred)
                errors.append(sum((y-x)**2 for x, y in zip(pred, truth)))
            self.assertAlmostEqual(fmean(errors), score, delta=1e-8)

    def test_interpolated_mass_and_holdout(self):
        d = read("transport")
        a, hold, b = [[x/sum(r) for x in r] for r in d["counts"]]
        n = len(hold)
        for name, run in d["runs"].items():
            if name == "mixture":
                expected = [(x+y)/2 for x, y in zip(a, b)]
            else:
                expected = [0.]*n
                for i, row in enumerate(run["mass"]):
                    if name != "growth":
                        self.assertAlmostEqual(sum(row), a[i], delta=3e-10)
                    for j, mass in enumerate(row):
                        self.assertGreaterEqual(mass, 0)
                        ties = d["bins"][n*i+j]
                        self.assertTrue(ties)
                        for k in ties:
                            expected[k] += mass/len(ties)
                for target, col in zip(b, zip(*run["mass"]), strict=True):
                    self.assertAlmostEqual(sum(col), target, delta=3e-10)
            self.distribution(run["distribution"])
            for x, y in zip(expected, run["distribution"], strict=True):
                self.assertAlmostEqual(x, y, delta=1e-9)
            distance = sum(abs(x-y) for x, y in zip(expected, hold))/2
            self.assertAlmostEqual(distance, run["tv"], delta=1e-8)

    def test_circular_distance(self):
        d = read("cycle")
        self.assertLessEqual(len(d["pairs"]), d["flagged"])
        self.assertLessEqual(d["flagged"], d["wells"])
        for pos, key in ((1, "error"), (2, "baseline")):
            def distance(row, cut):
                gap = abs((row[0]+cut)%1 - (row[pos]+cut)%1)
                return min(gap, 1-gap)
            for cut in (0, .27):
                self.assertAlmostEqual(fmean(distance(r, cut) for r in d["pairs"]),
                                       d[key], delta=1e-7)
