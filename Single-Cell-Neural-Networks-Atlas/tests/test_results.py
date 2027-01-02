"""Audit the marrow aggregates without model libraries or cell-level data."""
from collections import Counter
import json
from math import isclose, isfinite
from pathlib import Path
from statistics import mean
import unittest


DATA = Path(__file__).resolve().parents[1] / "data"
PRIMARY = {"pca", "scvi", "scanvi"}
BASE = PRIMARY | {"majority"}
DONOR = BASE | {"pca25", "scvi25", "scanvi25", "scvi2", "scanvi2", "scviz"}
CONTRASTS = {
    ("scvi", "pca"), ("scanvi", "pca"), ("scanvi", "scvi"), ("scviz", "scvi"),
    ("scvi2", "scvi"), ("scanvi2", "scanvi"),
} | {(m + "25", m) for m in PRIMARY}
GENES = 768
MIN_STRATUM = 20


def read(stem):
    return json.loads((DATA / f"{stem}.json").read_text(encoding="utf-8"))


def index(rows, *fields):
    result = {}
    for row in rows:
        key = tuple(row[field] for field in fields)
        if key in result:
            raise ValueError(f"Duplicate {fields} entry {key}")
        result[key] = row
    return result


class CohortTests(unittest.TestCase):
    def test_cohort_exposure(self):
        c = read("cohort")
        flow = c["flow"]
        self.assertEqual(len(index(flow, "fold")), c["donors"])
        self.assertEqual(sum(c["original_split"].values()), c["cells"])
        for field, total in (("cells", "cells"), ("sampled", "draw"), ("batches", "batches")):
            self.assertEqual(sum(r[field] for r in flow), c[total])
        for r in flow:
            self.assertEqual(r["sampled"], c["per_donor"])
            self.assertTrue(0 < r["labels"] <= c["labels_in_draw"] <= c["labels"])
            self.assertTrue(r["sampled"] <= r["cells"] and 0 < r["sites"] <= c["sites"])
        self.assertTrue(c["row_key_unique"] and c["batch_match"])
        self.assertEqual(c["count_layer"], "layers/counts")


class ResultTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cohort = read("cohort")
        cls.data = read("results")
        cls.flow = {r["fold"]: r for r in cls.cohort["flow"]}
        cls.donors = sorted(cls.flow)
        cls.sites = [f"site{i+1}" for i in range(cls.cohort["sites"])]
        cls.cells = [str(i+1) for i in range(len(cls.donors))]
        cls.folds = {"donor": cls.donors, "site": cls.sites, "cell": cls.cells}
        cls.metrics = index(cls.data["metrics"], "kind", "fold", "method")
        cls.labels = index(cls.data["label_counts"], "fold", "method", "label")
        cls.truth = {d: Counter() for d in cls.donors}
        for (d, method, label), row in cls.labels.items():
            if method == "pca":
                cls.truth[d][label] = row["n"]
        cls.common = set.intersection(*(set(c) for c in cls.truth.values()))
        cls.by_site = {(r["fold"], r["level"]): r["n"] for r in cls.data["checks"]
                       if r["likelihood"] == "nb" and r["stratum"] == "site"}

    def test_schema_and_coverage(self):
        self.assertEqual(set(self.data), {"metrics", "contrasts", "label_counts", "common",
                                          "checks", "markers", "costs"})
        expected = {(k, f, m) for k, folds in self.folds.items() for f in folds
                    for m in (DONOR if k == "donor" else BASE)}
        self.assertEqual(set(self.metrics), expected)
        self.assertEqual(set(self.labels), {(d, m, l) for d in self.donors
                                            for m in PRIMARY for l in self.truth[d]})
        names = {"kind", "fold", "method", "first", "second", "label", "likelihood",
                 "stratum", "level", "marker", "analysis"}
        counts = {"labeled", "n", "known", "unknown", "cal_only", "n_cal_supported", "classes",
                  "hits", "common_n", "missed", "unknown_rejected", "reference_only_calls",
                  "wins", "tp", "predicted", "n_train", "parameters"}
        for name in self.data.keys() - {"common"}:
            rows = self.data[name]
            for row in rows:
                for field, value in row.items():
                    if field in names:
                        self.assertIs(type(value), str, (name, field))
                        self.assertTrue(value.strip(), (name, field))
                    elif field == "supported":
                        self.assertIs(type(value), bool)
                    elif field in counts and not (field == "predicted" and name == "checks"):
                        self.assertIs(type(value), int, (name, field))
                        self.assertGreaterEqual(value, 0, (name, field))
                    elif field != "bins" and not (field == "common_f1" and row["common_n"] == 0):
                        self.assertIn(type(value), (int, float), (name, field))
                        self.assertTrue(isfinite(value), (name, field))

    def test_calibration_and_forced_calls(self):
        counts = "labeled n known unknown cal_only classes hits common_n missed unknown_rejected reference_only_calls".split()
        rates = "f1 accuracy known_accuracy confidence ece retained reject_f1".split()
        for key, r in self.metrics.items():
            with self.subTest(key=key):
                fields = set(counts + rates + ["kind", "fold", "method", "bins", "common_f1"])
                if r["method"] != "majority":
                    fields.update(("temperature", "threshold", "n_cal_supported"))
                    self.assertIn(r["temperature"], (.5, .75, 1., 1.5, 2., 3.))
                    self.assertTrue(0 < r["threshold"] <= 1)
                    if r["method"].startswith(("pca", "scvi")):
                        fields.add("C")
                        self.assertIn(r["C"], (.01, .1, 1.))
                self.assertEqual(set(r), fields)
                for name in rates:
                    self.assertTrue(0 <= r[name] <= 1, name)
                known = r["known"]
                self.assertTrue(0 < r["classes"] <= known)
                self.assertEqual(known + r["unknown"], r["n"])
                self.assertLessEqual(max(r["unknown_rejected"], r["cal_only"]), r["unknown"])
                self.assertLessEqual(r["reference_only_calls"], known - r["hits"])
                self.assertLessEqual(r["common_n"], min(len(self.common), r["classes"]))
                if r["common_n"]:
                    self.assertTrue(0 <= r["common_f1"] <= 1)
                    rest = r["classes"] * r["f1"] - r["common_n"] * r["common_f1"]
                    self.assertTrue(-1e-12 <= rest <= r["classes"] - r["common_n"] + 1e-12)
                else:
                    self.assertIsNone(r["common_f1"])
                self.assertAlmostEqual(r["accuracy"], r["hits"] / r["n"])
                self.assertAlmostEqual(r["known_accuracy"], r["hits"] / known)
                self.assertAlmostEqual(r["retained"], 1 - r["missed"] / known)
                bins = r["bins"]
                self.assertEqual(len(bins), 10)
                error = 0
                lower = upper = 0
                cutoff = r.get("threshold", 0)
                for i, (n, hits, mass) in enumerate(bins):
                    self.assertIs(type(n), int)
                    self.assertIs(type(hits), int)
                    self.assertTrue(0 <= hits <= n)
                    self.assertTrue(n*i/10 - 1e-10 <= mass <= n*(i+1)/10 + 1e-10)
                    if n:
                        error += n / known * abs(hits / n - mass / n)
                    if i < 9 and (i+1)/10 <= cutoff:
                        lower += n
                    if i/10 < cutoff:
                        upper += n
                self.assertTrue(lower <= r["missed"] <= upper)
                self.assertEqual(sum(b[0] for b in bins), known)
                self.assertEqual(sum(b[1] for b in bins), r["hits"])
                self.assertAlmostEqual(sum(b[2] for b in bins) / known, r["confidence"])
                self.assertAlmostEqual(error, r["ece"])
                if not r["missed"]:
                    self.assertAlmostEqual(r["reject_f1"], r["f1"])
                if r["method"] == "majority":
                    self.assertEqual(bins[-1], [known, r["hits"], known])
                    self.assertEqual(r["unknown_rejected"], 0)
                    self.assertEqual(r["reference_only_calls"], 0 if r["hits"] else known)
                    self.assertAlmostEqual(r["f1"], 2 * r["hits"] / (known + r["hits"]) / r["classes"])

    def test_donor_counts_and_common_labels(self):
        self.assertEqual(sorted(self.common), self.data["common"])
        self.assertEqual(len(set().union(*self.truth.values())), self.cohort["labels_in_draw"])
        for i, d in enumerate(self.donors):
            truth = self.truth[d]
            cal = self.donors[(i+1) % len(self.donors)]
            train = sum((self.truth[k] for k in self.donors if k not in (d, cal)), Counter())
            self.assertEqual(len(truth), self.flow[d]["labels"])
            self.assertEqual(sum(truth.values()), self.flow[d]["sampled"])
            supported = truth.keys() & train.keys()
            known = sum(truth[l] for l in supported)
            gaps = (truth.keys() - supported) & self.truth[cal].keys()
            majority = max(sorted(train), key=train.get)
            baseline = self.metrics["donor", d, "majority"]
            self.assertEqual(baseline["hits"], truth[majority])
            score = 2 * truth[majority] / (truth[majority] + known)
            self.assertAlmostEqual(baseline["common_f1"], score / len(self.common) if majority in self.common else 0)
            for m in DONOR:
                with self.subTest(fold=d, method=m):
                    r = self.metrics["donor", d, m]
                    self.assertEqual(r["known"], known)
                    self.assertEqual(r["classes"], len(supported))
                    self.assertEqual(r["common_n"], len(self.common))
                    self.assertEqual(r["cal_only"], sum(truth[l] for l in gaps))
                    if m.endswith("25"):
                        self.assertEqual(r["labeled"], sum(max(1, round(n/4)) for n in train.values()))
                    if m not in PRIMARY:
                        continue
                    scores = {}
                    calls = hits = 0
                    for label, n in truth.items():
                        item = self.labels[d, m, label]
                        self.assertEqual(set(item), {"fold", "method", "label", "n", "n_train",
                                                     "predicted", "tp", "supported"})
                        self.assertEqual(item["n"], n)
                        self.assertGreater(n, 0)
                        self.assertEqual(item["n_train"], train[label])
                        self.assertIs(item["supported"], label in supported)
                        tp, pred = item["tp"], item["predicted"]
                        self.assertTrue(0 <= tp <= min(n, pred))
                        if label in supported:
                            scores[label] = 2 * tp / (n + pred)
                        else:
                            self.assertEqual(pred, 0)
                        calls += pred
                        hits += tp
                    self.assertEqual(calls + r["reference_only_calls"], known)
                    self.assertEqual(hits, r["hits"])
                    self.assertAlmostEqual(r["f1"], mean(scores.values()))
                    self.assertAlmostEqual(r["common_f1"], mean(scores[l] for l in self.common))

    def test_split_exposure(self):
        for kind, folds in self.folds.items():
            self.assertEqual(sum(self.metrics[kind, f, "pca"]["n"] for f in folds), self.cohort["draw"])
            for i, f in enumerate(folds):
                test_n = self.cohort["per_donor"]
                if kind == "cell":
                    # Shuffled blocks expose sizes only. Their label counts are unavailable.
                    fit_n = self.cohort["draw"] - 2 * test_n
                else:
                    if kind == "site":
                        available = [d for d in self.donors if (d, f) not in self.by_site]
                        test_n = sum(self.by_site.get((d, f), 0) for d in self.donors)
                        cal = available[i % len(available)]
                    else:
                        available = [d for d in self.donors if d != f]
                        cal = self.donors[(i+1) % len(self.donors)]
                    train = sum((self.truth[d] for d in available if d != cal), Counter())
                    fit_n = sum(train.values())
                    cal_n = sum(n for l, n in self.truth[cal].items() if train[l])
                base = self.metrics[kind, f, "pca"]
                for m in DONOR if kind == "donor" else BASE:
                    with self.subTest(kind=kind, fold=f, method=m):
                        r = self.metrics[kind, f, m]
                        self.assertEqual(r["n"], test_n)
                        if not m.endswith("25"):
                            self.assertEqual(r["labeled"], fit_n)
                        for field in ("known", "unknown", "classes", "common_n", "cal_only"):
                            self.assertEqual(r[field], base[field], field)
                        if m != "majority":
                            self.assertEqual(r["n_cal_supported"], base["n_cal_supported"])
                            self.assertTrue(0 < r["n_cal_supported"] <= self.cohort["per_donor"])
                            if kind != "cell":
                                self.assertEqual(r["n_cal_supported"], cal_n)

    def test_equal_donor_contrasts(self):
        rows = index(self.data["contrasts"], "first", "second")
        self.assertEqual(set(rows), CONTRASTS)
        for (first, second), r in rows.items():
            with self.subTest(first=first, second=second):
                self.assertEqual(set(r), {"first", "second", "n", "wins", "mean", "low", "high"})
                deltas = [self.metrics["donor", d, first]["f1"] - self.metrics["donor", d, second]["f1"]
                          for d in self.donors]
                self.assertEqual(r["n"], len(deltas))
                self.assertEqual(r["wins"], sum(x > 0 for x in deltas))
                self.assertAlmostEqual(r["mean"], mean(deltas))
                self.assertTrue(min(deltas) - 1e-12 <= r["low"] <= r["high"] <= max(deltas) + 1e-12)

    def test_posterior_zero_counts(self):
        checks = index(self.data["checks"], "fold", "likelihood", "stratum", "level")
        expected = {}
        for d, info in self.flow.items():
            q, extra = divmod(info["sampled"], 4)
            sites = {s: n for (fold, s), n in self.by_site.items() if fold == d}
            self.assertTrue(set(sites) <= set(self.sites))
            self.assertEqual(len(sites), info["sites"])
            self.assertEqual(sum(sites.values()), info["sampled"])
            self.assertGreaterEqual(min(sites.values()), MIN_STRATUM)
            groups = {"depth": {f"Q{i+1}": q + (i < extra) for i in range(4)},
                      "site": sites, "label": {l: n for l, n in self.truth[d].items() if n >= MIN_STRATUM}}
            for likelihood in ("nb", "zinb"):
                zeros = Counter()
                for group, counts in groups.items():
                    for level, n in counts.items():
                        key = d, likelihood, group, level
                        expected[key] = n
                        r = checks[key]
                        self.assertEqual(set(r), {"fold", "likelihood", "stratum", "level", "n", "observed", "predicted"})
                        self.assertEqual(r["observed"], checks[d, "nb", group, level]["observed"], key)
                        for field in ("observed", "predicted"):
                            self.assertTrue(0 <= r[field] <= 1, key)
                            count = r[field] * n * GENES
                            self.assertAlmostEqual(count, round(count), msg=key)
                            zeros[group, field] += round(count)
                omitted = info["sampled"] - sum(groups["label"].values())
                for field in ("observed", "predicted"):
                    self.assertEqual(zeros["depth", field], zeros["site", field])
                    self.assertTrue(0 <= zeros["depth", field] - zeros["label", field] <= omitted * GENES)
        self.assertEqual({k: r["n"] for k, r in checks.items()}, expected)

    def test_marker_scales_and_panel_exposure(self):
        rows = index(self.data["markers"], "fold", "marker")
        markers = {marker for d, marker in rows}
        self.assertEqual(len(markers), self.cohort["proteins"])
        self.assertEqual(set(rows), {(d, m) for d in self.donors for m in markers})
        methods = ("mean", "ridge", "total")
        fields = {"fold", "marker", "n", "ref_mean", "ref_sd", "observed"}
        fields.update(m + suffix for m in methods for suffix in ("", "_rmse", "_expected"))
        for (d, marker), r in rows.items():
            with self.subTest(fold=d, marker=marker):
                self.assertEqual(set(r), fields)
                self.assertEqual(r["n"], self.flow[d]["sampled"])
                self.assertGreater(r["ref_sd"], 0)
                self.assertEqual(r["ref_mean"], r["mean_expected"])
                for m in methods:
                    estimate, error = r[m + "_expected"], r[m + "_rmse"]
                    self.assertGreaterEqual(estimate, 0)
                    self.assertAlmostEqual(r[m] * r["ref_sd"], error)
                    self.assertGreaterEqual(error + 1e-5, abs(estimate - r["observed"]))
                fit = self.metrics["donor", d, "majority"]["labeled"]
                paired = fit - fit // 4
                # Raw counts imply integral first and second moments before averaging.
                ref = r["ref_mean"]
                obs = r["observed"]
                cal = self.donors[(self.donors.index(d) + 1) % len(self.donors)]
                available = sum(rows[f, marker]["observed"] * rows[f, marker]["n"]
                                for f in self.donors if f not in (d, cal))
                self.assertLessEqual(round(paired * ref), round(available))
                for total in (paired * ref, paired * (ref**2 + r["ref_sd"]**2),
                              r["n"] * obs, r["n"] * (r["mean_rmse"]**2 + 2*ref*obs - ref**2)):
                    self.assertGreaterEqual(total, 0)
                    self.assertTrue(isclose(total, round(total), abs_tol=1e-6, rel_tol=1e-12), total)

    def test_cost_coverage(self):
        rows = index(self.data["costs"], "kind", "fold", "analysis", "method")
        main = {("main", "scvi"), ("main", "scanvi")}
        donor = main | {("main", "scanvi25"), ("repeat", "scvi"), ("repeat", "scanvi"),
                        ("zinb", "scvi"), ("paired", "total")}
        self.assertEqual(set(rows), {(k, f, a, m) for k, folds in self.folds.items() for f in folds
                                     for a, m in (donor if k == "donor" else main)})
        for key, r in rows.items():
            fields = {"kind", "fold", "analysis", "method", "parameters", "seconds", "process_peak_mib"}
            if r["analysis"] == "paired":
                fields.update(("efficiency_min", "efficiency_max"))
                self.assertTrue(0 < r["efficiency_min"] <= r["efficiency_max"], key)
            self.assertEqual(set(r), fields)
            self.assertGreater(min(r["parameters"], r["seconds"], r["process_peak_mib"]), 0, key)
