"""Run any exercise from its number, or run the complete set. Requires NumPy."""

import argparse
import csv
from itertools import combinations
from math import exp, log, sqrt, tan, pi
from pathlib import Path
import sys

import numpy as np


ROOT = Path(__file__).resolve().parent


def read(name):
    data = np.genfromtxt(ROOT / "inputs" / f"{name}.csv", delimiter=",", names=True,
                         encoding="utf-8", dtype=None, ndmin=1)
    for key in data.dtype.names:
        values = data[key]
        if values.dtype.kind in "if" and not np.isfinite(values).all():
            raise ValueError(f"{name}.{key} contains missing or nonfinite values")
        if values.dtype.kind == "U" and (values == "").any():
            raise ValueError(f"{name}.{key} contains missing values")
    return data


def fit(X, y):
    coef, _, rank, _ = np.linalg.lstsq(X, y, rcond=None)
    if rank < X.shape[1]:
        raise ValueError("Rank-deficient design")
    return coef


def ridge(X, y, test, penalty):
    """Training-only scaling. Minimize RSS/(2n) + penalty * sum(slopes**2)/2."""
    center, scale = X.mean(axis=0), X.std(axis=0)
    if (scale == 0).any():
        raise ValueError("A predictor has zero training variance")
    Z = (X - center) / scale
    augmented = np.vstack([Z, sqrt(len(y) * penalty) * np.eye(Z.shape[1])])
    slopes = fit(augmented, np.r_[y - y.mean(), np.zeros(Z.shape[1])])
    return y.mean() + ((test - center) / scale) @ slopes


def exercise1(detail):
    d = read("bike")
    dates = d["date"].astype("datetime64[D]")
    if np.isnat(dates).any() or (np.diff(dates) != np.timedelta64(1, "D")).any():
        raise ValueError("Expected consecutive, unique forecast dates")
    if (d["split"] != np.where(dates < np.datetime64("2012-07-01"), "development", "final")).any():
        raise ValueError("Wrong forecast split")
    if (d["seasonal"][7:] != d["actual"][:-7]).any():
        raise ValueError("Seasonal forecast differs from the available seven-day lag")
    scores = {}
    for split in ("development", "final"):
        rows = d[d["split"] == split]
        y = rows["actual"]
        if len(y) == 0 or np.ptp(y) == 0:
            raise ValueError("R-squared needs observations with different totals in each split")
        errors = {}
        for model in ("seasonal", "ols", "ridge", "boost"):
            e = rows[model] - y
            errors[model] = abs(e)
            key = f"{split}.{model}"
            scores[key + ".mae"] = abs(e).mean()
            scores[key + ".rmse"] = sqrt((e ** 2).mean())
            scores[key + ".bias"] = e.mean()
            scores[key + ".r2"] = 1 - (e ** 2).sum() / ((y - y.mean()) ** 2).sum()
            for day, error in zip(rows["date"], e):
                detail[f"{day}.{model}.error"] = error
        scores[split + ".ridge_minus_seasonal_mae"] = (errors["ridge"] - errors["seasonal"]).mean()
    return scores


def exercise2(detail):
    d = read("line")
    X = np.column_stack([np.ones(len(d)), d["x"]])
    df = len(d) - X.shape[1]
    if df != 1:
        raise ValueError("This worked t quantile applies to one residual degree of freedom")
    # Student t with one degree of freedom is Cauchy.
    critical = tan(pi * (0.975 - 0.5))
    out = {}
    for prefix, shift in [("base", 0), ("moved", 2)]:
        y = d["y"].copy()
        y[-1] += shift
        beta = fit(X, y)
        residual = y - X @ beta
        leverage = (np.linalg.qr(X)[0] ** 2).sum(axis=1)
        rss = residual @ residual
        out[prefix + ".intercept"], out[prefix + ".slope"] = beta
        out[prefix + ".rss"] = rss
        for i, (e, h) in enumerate(zip(residual, leverage), 1):
            out[f"{prefix}.residual.{i}"] = e
            out[f"{prefix}.leverage.{i}"] = h
        for kind, extra in [("mean", 0), ("individual", 1)]:
            out[f"{prefix}.{kind}_width"] = 2 * critical * sqrt(rss / df * (leverage[1] + extra))
    return out


def exercise3(detail):
    d = read("categories")
    train = d["split"] == "train"
    levels, counts = np.unique(d["level"][train], return_counts=True)
    kept = levels[counts >= 3]
    if set(kept) != {"A", "B"}:
        raise ValueError("The worked contrast needs common levels A and B")
    labels = np.where(np.isin(d["level"], kept), d["level"], "other")
    x = d["x"]
    other = (labels == "other").astype(float)
    predictions, out = [], {}
    for reference, contrast, sign in [("A", "B", 1), ("B", "A", -1)]:
        indicator = (labels == contrast).astype(float)
        X = np.column_stack([np.ones(len(d)), x, indicator, other, x * indicator, x * other])
        beta = fit(X[train], d["y"][train])
        predictions.append(X @ beta)
        for value in (1, 4):
            out[f"reference_{reference}.B_minus_A.at_{value}"] = sign * (beta[2] + beta[4] * value)
    out["largest_change"] = abs(predictions[0] - predictions[1]).max()
    for level, value in zip(d["level"][~train], predictions[0][~train]):
        out[f"test.{level}"] = value
    return out


def glm(X, y, *, trials=None, offset=None):
    """Fisher scoring for the grouped logit and log-rate fits in exercise 4."""
    beta = np.zeros(X.shape[1])
    for _ in range(50):
        linear = X @ beta
        if trials is not None:
            p = 1 / (1 + np.exp(-linear))
            mean, weight = trials * p, trials * p * (1 - p)
        else:
            mean = weight = np.exp(linear + offset)
        if (weight <= 0).any() or not np.isfinite(weight).all():
            break
        root = np.sqrt(weight)
        step = fit(X * root[:, None], (y - mean) / root)
        beta += step
        if abs(step).max() < 1e-11:
            return beta
    raise ValueError("GLM fit did not converge. Check separation and exposure")


def exercise4(detail):
    odds = read("odds")
    events, trials = odds["events"], odds["trials"]
    if ((trials <= 0) | (events < 0) | (events > trials) | (trials % 1 != 0) | (events % 1 != 0)).any():
        raise ValueError("Invalid events or trials")
    if sorted(zip(odds["high"], odds["x"])) != [(0, 0), (0, 1), (1, 0), (1, 1)]:
        raise ValueError("Expected one odds row per binary high and x combination")
    # In this 2 x 2 main-effects model, fitted counts preserve both margins.
    # A shift onto the diagonal and off the other cells must put all counts strictly inside (0, trials).
    diag = odds["high"] == odds["x"]
    lower = np.r_[-events[diag], events[~diag] - trials[~diag]].max()
    upper = np.r_[trials[diag] - events[diag], events[~diag]].min()
    if lower >= upper:
        raise ValueError("Complete or quasi-complete separation prevents a finite logit fit")
    X = np.column_stack([np.ones(len(odds)), odds["high"], odds["x"]])
    beta = glm(X, events, trials=trials)
    out = {"odds_ratio": exp(beta[2])}
    for row, eta in zip(odds, X @ beta):
        key = f"high_{row['high']}.x_{row['x']}"
        out[key + ".odds"] = exp(eta)
        out[key + ".p"] = 1 / (1 + exp(-eta))

    rates = read("exposure")
    if (rates["weeks"] <= 0).any() or ((rates["count"] < 0) | (rates["count"] % 1 != 0)).any():
        raise ValueError("Exposure must be positive and counts must be nonnegative integers")
    if set(rates["x"]) != {0, 1}:
        raise ValueError("Expected both binary exposure groups")
    if any(rates["count"][rates["x"] == x].sum() == 0 for x in (0, 1)):
        raise ValueError("An exposure group with zero total events has no finite log rate")
    X = np.column_stack([np.ones(len(rates)), rates["x"]])
    intercept, slope = glm(X, rates["count"], offset=np.log(rates["weeks"]))
    out["rate_ratio"] = exp(slope)
    for x in (0, 1):
        rate = exp(intercept + slope * x)
        out[f"x_{x}.rate"] = rate
        for weeks in (10, 20):
            out[f"x_{x}.count_{weeks}"] = rate * weeks
    return out


def exercise5(detail):
    d = read("bias")
    out = {}
    for name in ("fixed", "moderate", "unstable"):
        predictions = d[name]
        out[name + ".bias2"] = (predictions.mean() - 10) ** 2
        out[name + ".variance"] = predictions.var()
        out[name + ".noise"] = 4
        out[name + ".mse"] = ((predictions[:, None] - [8, 12]) ** 2).mean()

    curve = read("curve")
    draws = [curve[curve["draw"] == i] for i in np.unique(curve["draw"])]
    x, truth = draws[0]["x"], draws[0]["truth"]
    if any(not np.array_equal(d["x"], x) or not np.array_equal(d["truth"], truth) for d in draws):
        raise ValueError("Draws must share a fixed grid and truth")
    independent = np.stack([d["test_y"] for d in draws])
    for name, degree, penalty in [("linear", 1, 0), ("quadratic", 2, 0), ("degree8", 8, 0),
                                  ("ridge_005", 8, 0.05), ("ridge_1", 8, 1)]:
        X = x[:, None] ** np.arange(1, degree + 1)
        predictions = np.stack([ridge(X, d["train_y"], X, penalty) for d in draws])
        bias2 = ((predictions.mean(axis=0) - truth) ** 2).mean()
        variance = predictions.var(axis=0).mean()
        observed = ((predictions - independent) ** 2).mean(axis=1)
        gap = observed - ((predictions - truth) ** 2).mean(axis=1) - 1
        out[name + ".bias2"] = bias2
        out[name + ".variance"] = variance
        out[name + ".expected"] = bias2 + variance + 1
        out[name + ".test_mse"] = observed.mean()
        out[name + ".gap_se"] = gap.std(ddof=1) / sqrt(len(draws))
        out[name + ".first_center"] = predictions[0, np.argmin(abs(x))]
        for i, values in enumerate(predictions, 1):
            detail[f"{name}.draw_{i}.center"] = values[np.argmin(abs(x))]
    return out


def exercise6(detail):
    d = read("components")
    train = d["split"] == "train"
    X = np.column_stack([d["x1"], d["x2"]])
    X -= X[train].mean(axis=0)
    _, singular, Vt = np.linalg.svd(X[train], full_matrices=False)
    out = {"pc1.fraction": singular[0] ** 2 / (singular @ singular),
           "pc1.projector_12": Vt[0, 0] * Vt[0, 1]}
    for k in (1, 2):
        scores = X @ Vt[:k].T
        design = np.column_stack([np.ones(len(X)), scores])
        beta = fit(design[train], d["y"][train])
        prediction = design[~train] @ beta
        out[f"pcr{k}.rmse"] = sqrt(((prediction - d["y"][~train]) ** 2).mean())
        for row, value in zip(d["id"][~train], prediction):
            detail[f"pcr{k}.row_{row}"] = value

    genes = read("genes")
    names = [s for s in genes.dtype.names if s.startswith("g")]
    X = np.column_stack([genes[s] for s in names])
    y = genes["y"]

    def screen(rows):
        centered = X[rows] - X[rows].mean(axis=0)
        response = y[rows] - y[rows].mean()
        corr = (centered.T @ response) / (np.linalg.norm(centered, axis=0) * np.linalg.norm(response))
        return np.argsort(-abs(corr), kind="stable")[:3]

    leaked = screen(np.ones(len(y), dtype=bool))
    selected = []
    predictions = {key: np.empty(len(y)) for key in ("baseline", "honest", "leaked")}
    for fold in np.unique(genes["fold"]):
        test = genes["fold"] == fold
        predictions["baseline"][test] = y[~test].mean()
        chosen = screen(~test)
        selected.append(set(chosen))
        for key, columns in [("honest", chosen), ("leaked", leaked)]:
            design = np.column_stack([np.ones(len(y)), X[:, columns]])
            predictions[key][test] = design[test] @ fit(design[~test], y[~test])
            for rank, column in enumerate(columns, 1):
                detail[f"{key}.fold_{fold}.rank_{rank}"] = column + 1
    for key, prediction in predictions.items():
        out[key + ".rmse"] = sqrt(((prediction - y) ** 2).mean())
    out["honest.mean_jaccard"] = np.mean([len(a & b) / len(a | b) for a, b in combinations(selected, 2)])
    return out


def exercise7(detail):
    d = read("visits")
    out = {"icc": 1 / (1 + 4)}
    for split in ("later", "new"):
        errors = {"pooled": [], "partial": []}
        if split == "later":
            errors["separate"] = []
        for person in np.unique(d["person"][d["split"] == split]):
            rows = d[d["person"] == person]
            past, future = rows[rows["split"] == "past"], rows[rows["split"] == split]
            n = len(past)
            if (n > 0) != (split == "later") or (n and past["visit"].max() >= future["visit"].min()):
                raise ValueError("History must precede later visits and exclude new people")
            weight = n / (n + 4)
            partial = 10 + weight * (past["y"].mean() - 10) if n else 10
            out[f"{person}.weight"], out[f"{person}.prediction"] = weight, partial
            errors["pooled"].append(abs(future["y"] - 10))
            errors["partial"].append(abs(future["y"] - partial))
            if n:
                errors["separate"].append(abs(future["y"] - past["y"].mean()))
            for v, error in zip(future["visit"], errors["partial"][-1]):
                detail[f"{person}.visit_{v}.absolute_error"] = error
        for key, values in errors.items():
            out[f"{split}.{key}.row_mae"] = np.concatenate(values).mean()
            out[f"{split}.{key}.person_mae"] = np.mean([v.mean() for v in values])
    return out


def exercise8(detail):
    d = read("events")
    x = d["x"]
    if (len(np.unique(d["id"])) != len(d) or (d["entry"] >= d["time"]).any()
            or not np.isin(d["event"], [0, 1]).all() or not np.isin(x, [0, 1]).all()):
        raise ValueError("Invalid event table")
    events = d["event"] == 1
    groups = []
    km = 1.0
    for time in np.unique(d["time"][events]):
        risk = (d["entry"] < time) & (time <= d["time"])
        failed = (d["time"] == time) & events
        deaths = failed.sum()
        km *= 1 - deaths / risk.sum()
        detail[f"day_{time}.at_risk"] = risk.sum()
        detail[f"day_{time}.events"] = deaths
        detail[f"day_{time}.km"] = km
        groups.append((time, risk, failed, deaths))
    if not groups or not (groups[0][0] <= 8 <= d["time"].max()):
        raise ValueError("Day 8 needs event data and follow-up support")

    def efron(beta):
        # Each tied death removes another fraction of the tied risk weights.
        weight = np.exp(x * beta)
        score = info = loglik = hazard8 = 0.0
        for time, risk, failed, deaths in groups:
            score += x[failed].sum()
            start = beta * x[failed].sum()
            for j in range(deaths):
                w = weight * (risk - (j / deaths) * failed)
                denom = w.sum()
                p = (w @ x) / denom
                score -= p
                info += p * (1 - p)  # weighted variance for binary x
                start -= log(denom)
                if time <= 8:
                    hazard8 += 1 / denom
            if time == groups[0][0]:
                first = exp(start)
            loglik += start
        return score, info, loglik, first, hazard8

    beta = 0.0
    _, _, null_ll, null_first, _ = efron(beta)
    for _ in range(50):
        score, info, ll, first, hazard8 = efron(beta)
        if info <= 0 or not np.isfinite(info):
            raise ValueError("No information for the Cox coefficient")
        if abs(score / info) < 1e-11:
            break
        beta += score / info
    else:
        raise ValueError("Cox fit did not converge")
    se = 1 / sqrt(info)
    limit = 1.959963984540054 * se
    return {"null_first": null_first, "null_loglik": null_ll, "first": first, "loglik": ll,
            "beta": beta, "se": se, "hr": exp(beta), "hr_low": exp(beta - limit),
            "hr_high": exp(beta + limit), "hazard8": hazard8, "s0_day8": exp(-hazard8),
            "s1_day8": exp(-hazard8 * exp(beta)), "example_081": 0.81 ** 0.5, "example_036": 0.36 ** 0.5}


def exercise9(detail):
    d = read("folds")
    X = np.column_stack([d[k] for k in ("x1", "x2", "x3")])
    people, visit, folds, y = (d[k] for k in ("person", "visit", "fold", "y"))
    if len(set(zip(people, visit))) != len(d):
        raise ValueError("Duplicate person and visit")
    def overlap(ids):
        return sum(np.isin(people[ids == f], people[ids != f]).sum() for f in np.unique(ids))

    group_overlap = overlap(folds)
    if group_overlap:
        raise ValueError("Person crosses grouped folds")

    # In this exercise visit numbers refer to common, synchronized waves.
    last = visit == visit.max()
    out = {"row_split.overlap_rows": overlap(d["row_fold"]), "group_split.overlap_rows": group_overlap,
           "temporal.last_training_wave": visit[~last].max(), "temporal.test_wave": visit[last].min()}

    prediction = np.empty(len(d))
    baseline = np.empty(len(d))
    for outer in np.unique(folds):
        test = folds == outer
        inner_mae = {}
        for penalty in (10, 1, 0.1, 0.001):
            errors = []
            for inner in np.unique(folds[~test]):
                valid = folds == inner
                train = ~test & ~valid
                fitted = ridge(X[train], y[train], X[valid], penalty)
                errors.extend(abs(fitted - y[valid]))
            inner_mae[penalty] = np.mean(errors)
            detail[f"fold_{outer}.lambda_{penalty}.inner_mae"] = inner_mae[penalty]
        chosen = min(inner_mae, key=inner_mae.get)
        out[f"fold_{outer}.lambda"] = chosen
        out[f"fold_{outer}.inner_mae"] = inner_mae[chosen]
        prediction[test] = ridge(X[~test], y[~test], X[test], chosen)
        baseline[test] = y[~test].mean()
        out[f"fold_{outer}.outer_mae"] = abs(prediction[test] - y[test]).mean()
    for person, v, actual, estimate, ref in zip(people, visit, y, prediction, baseline):
        key = f"{person}.visit_{v}"
        detail[key + ".ridge"] = estimate
        detail[key + ".ridge_error"] = estimate - actual
        detail[key + ".baseline_error"] = ref - actual
    errors, ref_errors = abs(prediction - y), abs(baseline - y)
    out["ridge.mae"], out["baseline.mae"] = errors.mean(), ref_errors.mean()
    out["paired_change"] = (errors - ref_errors).mean()
    return out


def exercise10(detail):
    d = read("probability")
    p, y = d["p"], d["y"]
    if ((p <= 0) | (p >= 1)).any() or set(y) != {0, 1}:
        raise ValueError("Log-odds and AUC require interior probabilities and both binary classes")
    out = {"prevalence": y.mean()}
    sharpened = p ** 2 / (p ** 2 + (1 - p) ** 2)
    for name, score in [("original", p), ("sharpened", sharpened)]:
        positive, negative = score[y == 1], score[y == 0]
        pairs = positive[:, None] - negative
        out[name + ".auc"] = ((pairs > 0) + 0.5 * (pairs == 0)).mean()
        out[name + ".brier"] = ((score - y) ** 2).mean()
        out[name + ".log_loss"] = -(y * np.log(score) + (1 - y) * np.log1p(-score)).mean()
        design = np.column_stack([np.ones(len(y)), np.log(score / (1 - score))])
        intercept, slope = glm(design, y, trials=np.ones(len(y)))
        out[name + ".calibration_intercept"] = intercept
        out[name + ".calibration_slope"] = slope
        pred = score >= 0.5
        for label, actual, decision in [("tp", 1, True), ("fp", 0, True), ("tn", 0, False), ("fn", 1, False)]:
            out[f"{name}.{label}"] = ((y == actual) & (pred == decision)).sum()
        for i, value in enumerate(np.unique(score), 1):
            selected = score == value
            key = f"{name}.bin_{i}"
            out[key + ".forecast"] = value
            out[key + ".observed"] = y[selected].mean()
            detail[key + ".n"] = selected.sum()
        for site in np.unique(d["site"]):
            selected = d["site"] == site
            out[f"{name}.{site}.brier"] = ((score[selected] - y[selected]) ** 2).mean()
            detail[f"{name}.{site}.n"] = selected.sum()
            detail[f"{name}.{site}.events"] = y[selected].sum()
    return out


EXERCISES = [exercise1, exercise2, exercise3, exercise4, exercise5,
             exercise6, exercise7, exercise8, exercise9, exercise10]


def run(numbers, details=False, check=True):
    values = {}
    for number in numbers:
        detail = {}
        result = EXERCISES[number - 1](detail)
        values.update({(number, key): value for key, value in result.items()})
        if details:
            values.update({(number, "detail." + key): value for key, value in detail.items()})
    if not all(np.isfinite(v) for v in values.values()):
        raise ValueError("Nonfinite result")
    if check:
        with (ROOT / "expected.csv").open(encoding="utf-8") as stream:
            expected = {(int(r["exercise"]), r["metric"]): float(r["value"])
                        for r in csv.DictReader(stream) if int(r["exercise"]) in numbers}
        actual = {k: v for k, v in values.items() if not k[1].startswith("detail.")}
        if actual.keys() != expected.keys():
            raise ValueError("The set of metrics differs from expected.csv")
        for key, value in actual.items():
            if not abs(value - expected[key]) <= 1e-8 + 1e-9 * abs(expected[key]):
                raise ValueError(f"{key} gave {value} instead of {expected[key]}")
    return values


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", type=int, nargs="?", choices=range(1, 11))
    parser.add_argument("--details", action="store_true", help="include row or fold diagnostics")
    parser.add_argument("--explore", action="store_true", help="skip comparison with expected.csv")
    args = parser.parse_args()
    ids = [args.exercise] if args.exercise else range(1, 11)
    values = run(ids, args.details, not args.explore)
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["exercise", "metric", "value"])
    for (number, key), value in values.items():
        writer.writerow([number, key, format(value, ".17g")])
