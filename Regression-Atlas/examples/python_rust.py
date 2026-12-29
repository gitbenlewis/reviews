"""Python reads the teaching tables and calls the compiled reviews_regression functions."""
import argparse
import csv
import math
import sys
from pathlib import Path

try:
    import reviews_regression as lab
except ImportError as exc:
    raise SystemExit("Build reviews_regression in your active environment. See README.md under Python + Rust.") from exc

ROOT = Path(__file__).resolve().parent


def rows(name):
    with (ROOT / "inputs" / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        data = list(csv.DictReader(stream))
    for row in data:
        if any(value in (None, "") or value.lower() in {"nan", "inf", "-inf", "infinity", "-infinity"}
               for value in row.values()):
            raise ValueError(f"Missing or nonfinite input in {name}")
    return data


def calculate(number):
    if number == 1:
        forecasts = [(r["date"], r["split"], float(r["actual"]),
                      [float(r[k]) for k in ("seasonal", "ols", "ridge", "boost")]) for r in rows("bike")]
        return lab.score_forecasts(forecasts)
    if number == 2:
        return lab.line_intervals([(float(r["x"]), float(r["y"])) for r in rows("line")])
    if number == 3:
        data = [(r["split"], r["level"], float(r["x"]), float(r["y"])) for r in rows("categories")]
        return lab.category_contrasts(data)
    if number == 4:
        odds = [(int(r["high"]), int(r["x"]), float(r["events"]), float(r["trials"])) for r in rows("odds")]
        rates = [(int(r["x"]), float(r["weeks"]), float(r["count"])) for r in rows("exposure")]
        return lab.odds_and_rates(odds, rates)
    if number == 5:
        fixed = [[float(r[k]) for k in ("fixed", "moderate", "unstable")] for r in rows("bias")]
        curve = [(int(r["draw"]), float(r["x"]), float(r["truth"]), float(r["train_y"]), float(r["test_y"]))
                 for r in rows("curve")]
        return lab.bias_variance(fixed, curve)
    if number == 6:
        components = [(int(r["id"]), r["split"], float(r["x1"]), float(r["x2"]), float(r["y"]))
                      for r in rows("components")]
        samples = rows("genes")
        names = [column for column in samples[0] if column.startswith("g")]
        genes = [(int(r["fold"]), float(r["y"]), [float(r[k]) for k in names]) for r in samples]
        return lab.feature_selection(components, genes)
    if number == 7:
        visits = [(r["person"], int(r["visit"]), r["split"], float(r["y"])) for r in rows("visits")]
        return lab.partial_pooling(visits)
    if number == 8:
        events = [(r["id"], float(r["entry"]), float(r["time"]), int(r["event"]), int(r["x"]))
                  for r in rows("events")]
        return lab.cox_efron(events)
    if number == 9:
        folds = [(r["person"], int(r["visit"]), int(r["fold"]), int(r["row_fold"]),
                  [float(r[k]) for k in ("x1", "x2", "x3")], float(r["y"])) for r in rows("folds")]
        return lab.nested_validation(folds)
    if number == 10:
        probabilities = [(r["site"], float(r["p"]), int(r["y"])) for r in rows("probability")]
        return lab.calibration(probabilities)


def run(numbers, details, explore):
    results = {}
    for number in numbers:
        for key, value in calculate(number).items():
            if not math.isfinite(value):
                raise ValueError(f"Nonfinite {number}.{key}")
            if details or not key.startswith("detail."):
                results[number, key] = value
    if not explore:
        with (ROOT / "expected.csv").open(encoding="utf-8", newline="") as stream:
            expected = {(int(r["exercise"]), r["metric"]): float(r["value"])
                        for r in csv.DictReader(stream) if int(r["exercise"]) in numbers}
        if {key for key in results if not key[1].startswith("detail.")} != expected.keys():
            raise ValueError("The set of metrics differs from expected.csv")
        for key, ref in expected.items():
            if not abs(results[key] - ref) <= 1e-8 + 1e-9 * abs(ref):
                raise ValueError(f"{key} gave {results[key]} instead of {ref}. Use --explore for changed inputs.")
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["exercise", "metric", "value"])
    for (number, key), value in results.items():
        writer.writerow([number, key, format(value, ".17g")])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="?", type=int, choices=range(1, 11))
    parser.add_argument("--details", action="store_true", help="Include row and fold diagnostics")
    parser.add_argument("--explore", action="store_true", help="Skip comparison with expected.csv")
    args = parser.parse_args()
    run([args.exercise] if args.exercise else range(1, 11), args.details, args.explore)
