from copy import deepcopy
import unittest

import numpy as np
from numpy.testing import assert_allclose as close

from examples import atlas as a


class Capstones(unittest.TestCase):
    def test_wine_holdout_independence(self):
        x, y, folds, ids, names = a.wine_data()
        self.assertFalse(set(names) & {"class", "id", "fold"})
        test = folds == "test"
        ref = a.wine()
        self.assertFalse(set(ref["train"]) & set(ref["test"]))
        with self.assertRaises(ValueError):
            a.choose(x, y, folds)
        train = x[~test]
        close(ref["model"]["mean"], train.mean(0))
        close(ref["model"]["sd"], train.std(0, ddof=1))
        for f in ref["validation"]:
            actual = x[~test & (folds != f["fold"])]
            close(f["mean"], actual.mean(0))
            close(f["sd"], actual.std(0, ddof=1))
        x[test] *= np.arange(1, x.shape[1]+1) * 111
        y[test] = y[test] % 3 + 1
        other = a.wine((x, y, folds, ids, names))
        k = ref["chosen"]
        self.assertEqual(k, other["chosen"])
        close(ref["scores"], other["scores"])
        v, w = (m["model"]["axes"][:, :k] for m in (ref, other))
        close(v @ v.T, w @ w.T, atol=1e-13)
        close(ref["model"]["mean"], other["model"]["mean"])
        close(ref["model"]["sd"], other["model"]["sd"])
        self.assertFalse(np.allclose(ref["standardized"], other["standardized"]))

    def test_independent_wine_score(self):
        x, y, fold, _, _ = a.wine_data()
        r = a.wine()
        k = r["chosen"]
        self.assertEqual(k, np.argmax(r["scores"][1:-1]) + 1)
        train = fold != "test"
        z = (x - x[train].mean(0)) / x[train].std(0, ddof=1)
        _, eigenvectors = np.linalg.eigh(z[train].T @ z[train])
        projected = z @ eigenvectors[:, -k:]
        means = np.array([projected[(y == c) & train].mean(0) for c in (1, 2, 3)])
        pred = np.array([np.linalg.norm(means - v, axis=1).argmin()+1 for v in projected[~train]])
        close(pred, r["results"]["pca"]["prediction"])
        for result in r["results"].values():
            truth = y[~train]
            correct = result["prediction"] == truth
            close(result["correct"], correct.sum())
            close(result["confusion"].sum(1), np.bincount(truth)[1:])
            close(result["balanced"], np.mean([correct[truth == j].mean() for j in (1, 2, 3)]))

    def test_airway_pairs_and_units(self):
        x, metadata, genes = a.airway_data()
        self.assertTrue(all(s["albut"] == "untrt" for s in metadata))
        for i, s in enumerate(metadata):
            self.assertEqual(int(s["run"][3:]) - 1039508, int(s["gsm"][3:]) - 1275862)
            self.assertEqual(s["dex"], "trt" if int(s["run"][3:]) % 4 == 1 else "untrt")
        counts = a.read("airway_counts")
        for i, m in enumerate(metadata):
            close((2**x[i] - 1)*int(m["assigned"])/1e6,
                  [int(row[m["run"]]) for row in counts], atol=1e-9)
        close(x[:, genes.index("ENSG00000000005")], 0)
        study = a.airway()
        close(study["differences"].mean(0), study["contrast"], atol=1e-12)
        close(study["design"].T @ study["residual"], 0, atol=1e-12)
        self.assertEqual(study["rank"], len(study["lines"])+1)
        broken = deepcopy(metadata)
        broken[1]["dex"] = broken[0]["dex"]
        with self.assertRaises(ValueError):
            a.paired(broken)

    def test_airway_transfer(self):
        x, sample, genes = a.airway_data()
        ref = a.airway()
        held = np.array([s["split"] == "test" for s in sample])
        self.assertEqual({s["cell"] for s in sample if s["split"] == "test"}, {"N061011"})
        x[held] += np.arange(x.shape[1]) * 9
        other = a.airway((x, sample, genes))
        v, w = ref["transfer"], other["transfer"]
        close(v["mean"], w["mean"])
        close(v["axes"] @ v["axes"].T, w["axes"] @ w["axes"].T, atol=1e-12)
        self.assertFalse(np.allclose(v["scores"][held], w["scores"][held]))
        self.assertFalse(np.allclose(ref["exploratory"]["mean"], other["exploratory"]["mean"]))
