"""Six fictional MRD exercises. No external packages or clinical inputs."""

import argparse
import csv
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EXERCISES = ("1", "2", "4", "5", "6", "8")
POSITIVE = ("detected", "below_quantification", "quantified")


def count_templates(n, p):
    if n < 0 or not 0 <= p <= 1:
        raise ValueError("Use nonnegative template counts and a probability from 0 to 1.")
    if not n:
        return 1.0, 0.0, 0.0
    zero = (1 - p) ** n
    one = n * p * (1 - p) ** (n - 1)
    return zero, one, max(0.0, math.fsum((1, -zero, -one)))


def repeated_reads(n, p, repeats):
    if repeats < 1:
        raise ValueError("Each template needs at least one read.")
    zero, _, _ = count_templates(n, p)
    return n * repeats, zero


def first_signal(draws, scan):
    days = [day for day, status, evaluable in draws
            if day is not None and evaluable and status in POSITIVE]
    first = min(days, default=None)
    gap = None if scan is None or first is None else scan - first
    return first, gap


def predictive_table(total, events, sensitivity, specificity, unresolved):
    """Mask some negative results' outcomes. Bound NPV over their possible outcomes."""
    if not (0 <= events <= total and 0 <= sensitivity <= 100 and 0 <= specificity <= 100):
        raise ValueError("Check the population, recurrence count and percentages.")
    tp, remainder1 = divmod(events * sensitivity, 100)
    tn, remainder2 = divmod((total - events) * specificity, 100)
    if remainder1 or remainder2 or not 0 <= unresolved <= tn:
        raise ValueError("Choose whole people and a feasible missing-outcome count.")
    fn = events - tp
    fp = total - events - tn
    negative = tn + fn
    known_tn = tn - unresolved
    ppv = tp / (tp + fp) if tp + fp else None
    npv = tn / negative if negative and not unresolved else None
    low = known_tn / negative if negative else None
    high = (known_tn + unresolved) / negative if negative else None
    return tp, fp, fn, known_tn, unresolved, ppv, npv, low, high


def landmark_counts(day, people):
    """Classify by information available at the landmark, using one row per person."""
    recurrence = deaths = lost = eligible = evaluable = positives = 0
    for last, event, death, actual, status, usable in people:
        if event is not None and event <= day and (death is None or event <= death):
            recurrence += 1
        elif death is not None and death <= day:
            deaths += 1
        elif last < day:
            lost += 1
        else:
            eligible += 1
            if usable and actual is not None and actual <= day:
                evaluable += 1
                positives += status in POSITIVE
    return recurrence, deaths, lost, eligible, evaluable, positives


def participant_flow(entered, evaluable, detected, arm_a, arm_b, selected):
    if not (0 <= detected <= evaluable <= entered and min(arm_a, arm_b) >= 0):
        raise ValueError("Check the nested participant counts.")
    pool = detected if selected else entered
    randomized = arm_a + arm_b
    if randomized > pool:
        raise ValueError("Randomized participants exceed the eligible pool.")
    return entered - evaluable, evaluable - detected, pool, randomized, pool - randomized, entered - randomized


def read(name):
    # The ZIP is flat. In the repository the shared fictional tables are in data/.
    path = ROOT / name
    if not path.exists() and name != "inputs.csv":
        path = ROOT.parent / "data" / name
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def day_or_none(value):
    return int(value) if value else None


def observations():
    events = {}
    for row in read("events.csv"):
        key = row["fictional_id"]
        if key in events:
            raise ValueError(f"Duplicate person {key}")
        events[key] = (int(row["last_day"]), day_or_none(row["recurrence_day"]),
                       day_or_none(row["death_day"]))
    visits = {}
    for row in read("draws.csv"):
        key = row["fictional_id"], int(row["planned_day"])
        if key[0] not in events or key in visits:
            raise ValueError(f"Unmatched or duplicate scheduled visit {key}")
        visits[key] = (day_or_none(row["actual_day"]), row["status"], row["evaluable"] == "1")
    return events, visits


def scenarios(selected):
    values = {r["fictional_input"]: r["value"] for r in read("inputs.csv")}
    if "1" in selected or "2" in selected:
        n, p = int(values["templates"]), float(values["target_probability"])
        if "1" in selected:
            yield "1", "templates", (n, p), ("zero", "one", "at_least_two")
        if "2" in selected:
            for repeats in (1, 5, 20):
                yield "2", f"{repeats}x", (n, p, repeats), ("reads", "zero")
    if "4" in selected or "6" in selected:
        events, visits = observations()
    if "4" in selected:
        timeline = [v for (person, _), v in visits.items() if person == "P01"]
        yield "4", "P01", (timeline, events["P01"][1]), ("first_detection_day", "scan_minus_detection_days")
    if "5" in selected:
        for name in ("common", "rare", "incomplete"):
            size = values["total_rare" if name == "rare" else "total_common"]
            masked = int(values["unresolved_negatives"]) if name == "incomplete" else 0
            args = (int(size), int(values["recurrences"]), int(values["sensitivity_percent"]),
                    int(values["specificity_percent"]), masked)
            yield "5", name, args, ("TP", "FP", "FN", "known_TN", "unknown", "PPV", "NPV", "low_NPV", "high_NPV")
    if "6" in selected:
        for day in (30, 150):
            people = [record + visits.get((key, day), (None, "not_collected", False))
                      for key, record in events.items()]
            yield "6", f"day_{day}", (day, people), ("prior_recurrence", "prior_death", "lost",
                                                     "eligible", "evaluable", "positive")
    if "8" in selected:
        for name in ("strategy", "selected"):
            keys = ("entered", "evaluable", "detected", name + "_a", name + "_b")
            args = tuple(int(values[k]) for k in keys) + (name == "selected",)
            yield "8", name, args, ("unevaluable", "undetected", "assignment_pool",
                                    "randomized", "unassigned_in_pool", "not_randomized")


def run(solvers):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="?", choices=EXERCISES)
    choice = parser.parse_args().exercise
    for lab, case, args, names in scenarios((choice,) if choice else EXERCISES):
        for name, value in zip(names, solvers[lab](*args), strict=True):
            output = "NA" if value is None else f"{value:.8f}" if isinstance(value, float) else str(value)
            print(lab, "fictional_" + case, name, output, sep="\t")


if __name__ == "__main__":
    run({"1": count_templates, "2": repeated_reads, "4": first_signal, "5": predictive_table,
         "6": landmark_counts, "8": participant_flow})
