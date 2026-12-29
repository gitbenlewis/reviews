"""Run the six simulated exercises, or select one by number."""

import csv
import sys
from pathlib import Path
from statistics import mean


INPUTS = Path(__file__).resolve().parent / "inputs"


def read(name):
    with (INPUTS / name).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def emit(exercise, group, measure, value, unit, numerator="", denominator="", basis=""):
    result = "" if value is None else f"{value:.4f}".rstrip("0").rstrip(".")
    print(exercise, group, measure, result, unit, numerator, denominator, basis,
          "simulated", sep="\t")


def counts():
    for row in read("counts.csv"):
        absolute = int(row["lymphocytes_per_ul"]) * float(row["b_percent"]) / 100
        emit(1, row["sample"], "B cell count", absolute, "cells/uL")


def tissue():
    rows = read("tissue.csv")
    for site in dict.fromkeys(row["tissue"] for row in rows):
        samples = [r for r in rows if r["tissue"] == site and r["status"] == "measured"]
        donors = {}
        for sample in samples:
            donors.setdefault(sample["donor"], []).append(sample)
        total = sum(int(r["total"]) for r in samples)
        emit(2, site, "Measured samples", len(samples), "samples")
        emit(2, site, "Contributors", len(donors), "donors")
        emit(2, site, "Recovered cells", total, "cells")
        for field, label in (("b_cells", "B"), ("t_cells", "T")):
            cells = sum(int(r[field]) for r in samples)
            # A donor with two samples still contributes only one fraction.
            fractions = [
                sum(int(r[field]) for r in group) / sum(int(r["total"]) for r in group)
                for group in donors.values()
            ]
            pooled = 100 * cells / total if total else None
            weighted = 100 * mean(fractions) if fractions else None
            emit(2, site, f"{label} cell pooled fraction", pooled, "%",
                 cells, total, "recovered immune cells")
            emit(2, site, f"{label} cell mean of donor fractions", weighted, "%",
                 denominator=len(donors), basis="donors")


def age():
    for row in read("age.csv"):
        group = f"{row['group']} / {row['assay']}"
        eligible, measured = int(row["eligible"]), int(row["measured"])
        emit(3, group, "Coverage", 100 * measured / eligible, "%",
             measured, eligible, "eligible people")
        if row["assay"] == "PBMC RNA":
            fraction = 100 * int(row["b_cells"]) / int(row["total"]) if measured else None
            emit(3, group, "B cell pooled fraction", fraction, "%",
                 row["b_cells"], row["total"], "recovered PBMCs")
        else:
            count = float(row["absolute_per_ul"]) if measured else None
            emit(3, group, "Reported mean B cell count", count, "cells/uL",
                 denominator=measured, basis="measured people")


def vaccine():
    rows = read("vaccine.csv")
    paired = [r for r in rows if r["baseline_au"] != "" and r["day28_au"] != ""]
    changes = []
    for row in paired:
        change = float(row["day28_au"]) - float(row["baseline_au"])
        changes.append(change)
        emit(4, row["participant"], "Antibody change", change, "AU")
    with_rna = sum(r["day1_rna_log2"] != "" for r in paired)
    emit(4, "Cohort", "Antibody pairs", len(paired), "people",
         denominator=len(rows), basis="enrolled people")
    emit(4, "Cohort", "Pairs with RNA", with_rna, "people",
         denominator=len(paired), basis="people with antibody pairs")
    emit(4, "Cohort", "Mean antibody change", mean(changes) if paired else None, "AU",
         denominator=len(paired), basis="people with antibody pairs")


def decay():
    for row in read("decay.csv"):
        day, half_life = int(row["day"]), float(row["half_life_days"])
        original = float(row["initial_au"]) * 2 ** (-day / half_life)
        elapsed = day - int(row["recall_day"])
        added = 0 if elapsed < 0 else float(row["recall_au"]) * 2 ** (-elapsed / half_life)
        emit(5, f"Day {day}", "Initial contribution", original, "AU")
        emit(5, f"Day {day}", "Recall contribution", added, "AU")
        emit(5, f"Day {day}", "Combined signal", original + added, "AU")


def risk():
    arms = read("risk.csv")
    if len({r["months"] for r in arms}) != 1:
        raise ValueError("Compare risks at the same follow-up time.")
    risks = {}
    for row in arms:
        events, people = int(row["events"]), int(row["people"])
        risks[row["arm"]] = events / people
        emit(6, row["arm"], f"Risk at {row['months']} months", 100 * events / people, "%",
             events, people, "people followed")
    reduction = risks["Control"] - risks["Vaccine"]
    relative = 100 * reduction / risks["Control"] if risks["Control"] else None
    emit(6, "Trial", "Absolute risk reduction", 100 * reduction, "percentage points")
    emit(6, "Trial", "Relative risk reduction", relative, "%", basis="control risk")


if __name__ == "__main__":
    exercises = [counts, tissue, age, vaccine, decay, risk]
    if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] not in list("123456")):
        sys.exit("Usage: python3 immune_lab.py [1-6]")
    print("exercise", "group", "measure", "value", "unit", "numerator", "denominator",
          "basis", "origin", sep="\t")
    if len(sys.argv) == 2:
        exercises[int(sys.argv[1]) - 1]()
    else:
        for exercise in exercises:
            exercise()
