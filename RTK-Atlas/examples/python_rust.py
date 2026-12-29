"""Python selects the specimen groups. Rust computes both conditional denominators."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_rtk as lab
except ImportError as exc:
    raise SystemExit("Build reviews_rtk in your active environment. See README.md under Python + Rust.") from exc

here = Path(__file__).resolve().parent
data = here if (here / "pairs.csv").exists() else here.parent / "output" / "data"


def solve(ids):
    with (data / "pairs.csv").open(encoding="utf-8-sig", newline="") as handle:
        rows = [r for r in csv.DictReader(handle) if r["gene"] in ids and r["cohortId"] == "r-tcga-brca"]
    counts = [(int(r["both"]), int(r["mutationOnly"]), int(r["amplificationOnly"])) for r in rows]
    for row, (both, variant, amplified) in zip(rows, lab.conditional_counts(counts), strict=True):
        print(row["membership"], row["eligible"], f"{both}/{variant}", f"{both}/{amplified}")


if __name__ == "__main__":
    exercises = ["ERBB2"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
