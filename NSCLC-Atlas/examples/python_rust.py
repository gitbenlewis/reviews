"""Python prepares each table. The compiled reviews_nsclc functions calculate the results."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_nsclc as lab
except ImportError as exc:
    raise SystemExit("Build reviews_nsclc in your active environment. See README.md under Python + Rust.") from exc


def read(name):
    with Path(__file__).with_name(name + ".csv").open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def emit(exercise, measure, value):
    print(exercise, measure, "NA" if value is None else f"{value:.6f}", sep=",")


def solve(selected):
    print("exercise,measure,value")
    if 1 in selected:
        counts = {row["id"]: int(row["count"]) for row in read("flow")}
        for key in ("attempted", "successful"):
            emit(1, key, lab.fraction(counts["positive"], counts[key]))
        for row in read("landscape"):
            if row["positive"]:
                emit(1, row["feature"], lab.fraction(int(row["positive"]), int(row["cohort_size"])))
    if 2 in selected:
        profiles = [(row["KRAS"], row["TP53"]) for row in read("profiles")]
        for key, count in lab.joint_counts(profiles):
            emit(2, key, count)

    rows = read("observations")
    for number in sorted(set(selected) - {1, 2}):
        group = [(r["item"], r["a"], r["b"], r["c"]) for r in rows if int(r["lab"]) == number]
        if number == 3:
            for name, a, b, c in group:
                emit(3, name + " residual", lab.residual(float(a), float(b), float(c)))
        elif number == 4:
            for name, a, b, c in group:
                emit(4, name, lab.allele_fraction(float(a), float(b), float(c)))
        elif number == 5:
            evaluated, additional = lab.paired_tests([(a, b) for _, a, b, _ in group])
            emit(5, "evaluable", evaluated)
            emit(5, "additional", additional)
        elif number == 6:
            for name, a, b, c in group:
                emit(6, name, lab.expression(float(a), float(b), float(c)))
        elif number == 7:
            pooled, mean = lab.donor_rates([(int(a), int(b)) for _, a, b, _ in group])
            emit(7, "pooled", pooled)
            emit(7, "donor mean", mean)
        elif number == 8:
            times = [int(a) for _, a, _, _ in group]
            if any(b not in ("0", "1") for _, _, b, _ in group):
                raise ValueError("Event must be 0 or 1")
            events = [b == "1" for _, _, b, _ in group]
            for day, at_risk, deaths, survival in lab.km_steps(times, events):
                emit(8, f"risk {day}", at_risk)
                emit(8, f"survival {day}", survival)
        elif number == 9:
            for name, a, b, _ in group:
                emit(9, name, lab.miss_probability(float(a), int(b)))
        elif number == 10:
            for name, month, call, coverage in group:
                if lab.detected(call, coverage):
                    emit(10, name, int(month))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", type=int, help="Exercise numbers 1 through 10")
    ids = parser.parse_args().exercise
    if any(number not in range(1, 11) for number in ids):
        parser.error("Use exercise numbers 1 through 10")
    solve(ids or range(1, 11))
