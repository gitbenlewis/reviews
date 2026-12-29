"""Python reads public outcomes and study records. Rust checks units and calculates the comparisons."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_pdcell as lab
except ImportError as exc:
    raise SystemExit("Build reviews_pdcell in your active environment. See README.md under Python + Rust.") from exc


def rows(name):
    with Path(__file__).with_name(name + ".csv").open(encoding="utf-8", newline="") as source:
        return {r["id"]: r for r in csv.DictReader(source)}


def solve(ids):
    outcomes = rows("outcomes")
    studies = rows("studies")
    data = {key: (float(r["value"]), r["unit"]) for key, r in outcomes.items()}

    if "E01" in ids:
        eligible = [int(outcomes[key]["denominator"]) for key in ("ky_off", "ky_on")]
        results = lab.examinations(data, eligible)
        for state, (n, d, pct) in zip(("OFF", "ON"), results, strict=True):
            print(f"E01 {state} {n:.0f}/{d} = {pct:.1f}%")
    if "E02" in ids:
        unique = lab.unique_recipients(data, studies["expdite"]["cohort"], studies["extension"]["cohort"])
        print(f"E02 {unique:.0f} unique recipients")
    if "E03" in ids:
        change = lab.diary_change(data)
        print(f"E03 {change:+.1f} hours/day at month 18")
    if "E04" in ids:
        off, on, pet = lab.clinical_measures(data)
        print(f"E04 OFF {off:.1f} points, ON {on:.1f} points, PET {pet:+.1f}%")
    if "E05" in ids:
        events, affected, assessed, recipients = lab.safety(data)
        print(f"E05 ASPIRO {events:.0f} events in {affected:.0f} person, "
              f"STEM-PD {assessed:.0f}/{recipients:.0f} at month 12")
    if "E06" in ids:
        change, reported = lab.imaging(data)
        print(f"E06 {change:.3f}% from rounded means, {reported:.1f}% reported")
    if "E07" in ids:
        lines, donors = lab.donor_units(data)
        print(f"E07 {lines:.0f} lines from {donors:.0f} donors")
    if "E08" in ids:
        terms = {key: r["term"] for key, r in rows("decisions").items()}
        windows = {key: r["window"] for key, r in studies.items()}
        print("E08 " + " | ".join(lab.clocks(terms, windows)))


if __name__ == "__main__":
    exercises = ["E01", "E02", "E03", "E04", "E05", "E06", "E07", "E08"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
