"""Pass batches from the six CAR-T exercise tables to the compiled Rust library."""
import csv
from pathlib import Path
import sys

try:
    import reviews_cart as lab
except ImportError as exc:
    raise SystemExit("Build reviews_cart first. See the Python + Rust instructions in README.md.") from exc


def read(name):
    with (Path(__file__).parent / "data" / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def optional(text):
    return float(text) if text else None


def analyze(number):
    if number == 1:
        groups = read("remission")
        counts = [(int(r["n"]), int(r["N"])) for r in groups]
        yield from zip([r["population"] for r in groups], lab.response_fractions(counts))
    if number == 2:
        reports = [(r["report"], r["study"], r["population"]) for r in read("reports")]
        yield from zip(["reports", "studies", "survey_reports"], lab.linked_reports(reports))
    if number == 3:
        yield from lab.memberships([(r["variant"], r["feature"]) for r in read("features")])
    if number == 4:
        people = read("flow")
        for start in ("referral", "enrollment", "collection"):
            times = [(optional(p[start]), optional(p["infusion"])) for p in people]
            fraction, median = lab.access(times)
            yield start + "_to_infusion", fraction
            yield start + "_days_among_treated", median
    if number == 5:
        events = {"event": True, "censored": False}
        observations = [(float(r["months"]), events[r["status"]]) for r in read("km") if r["months"]]
        yield from zip(["observed_at_12", "km_at_12"], lab.follow_up(observations, 12))
    if number == 6:
        pairs = [(optional(r["baseline"]), optional(r["month3"])) for r in read("surveys")]
        yield from zip(["pairs", "difference_in_means", "paired_change"], lab.survey_changes(pairs))


if __name__ == "__main__":
    ids = sys.argv[1:] or list("123456")
    if set(ids) - set("123456"):
        raise SystemExit("Choose an exercise from 1 through 6")
    print("exercise", "metric", "value", sep="\t")
    for exercise in sorted(set(ids)):
        for metric, value in analyze(int(exercise)):
            print(exercise, metric, "NA" if value is None else f"{value:.6f}", sep="\t")
