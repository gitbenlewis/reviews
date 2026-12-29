"""Python reads PDAC tables. Rust returns fractions with separate missing-count and missing-rate states."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_pdac as lab
except ImportError as exc:
    raise SystemExit("Build reviews_pdac in your active environment. See README.md under Python + Rust.") from exc

HERE = Path(__file__).resolve().parent
DATA = HERE if (HERE / "counts.csv").exists() else HERE.parent / "output" / "data"


def read(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def columns(rows, *fields):
    return [tuple(int(r[key]) for key in fields) for r in rows]


def report(rows, answers):
    for row, measures in zip(rows, answers, strict=True):
        for name, counts in measures:
            if counts is None:
                print(row["id"], name, "NA", "NA", "NA", sep="\t")
            else:
                n, total, pct = counts
                print(row["id"], name, n, total, "NA" if pct is None else f"{pct:.4f}", sep="\t")


def solve(ids):
    print("record", "measure", "numerator", "denominator", "percent", sep="\t")
    if "e-exercise-compare" in ids:
        rows = read("alleles")
        counts = columns(rows, "calls", "labeled", "shared", "tested", "withLabel", "flaggedLabelOnly", "unlabeledMultiCall")
        report(rows, lab.assignments(counts))
    if "e-exercise-pair" in ids:
        rows = read("counts")
        counts = columns(rows, "detected", "tested", "both", "geneOnly", "partnerOnly", "neither", "joint")
        report(rows, lab.conditional(counts))
    if "e-exercise-dosage" in ids:
        rows = read("dosage")
        counts = columns(rows, "eligible", "unavailable", "baseline", "higher", "gained", "gainTested")
        report(rows, lab.dosage(counts))
    if "e-exercise-contrasts" in ids:
        rows = read("contrasts")
        counts = [(int(r["numerator"]), int(r["denominator"])) if r["numerator"] else None for r in rows]
        report(rows, lab.published(counts))
    if "e-exercise-compute" in ids:
        rows = read("purity")
        counts = columns(rows, "tumorPct", "carrierPct", "mutantCopies", "totalCopies")
        report(rows, lab.mixture(counts))


if __name__ == "__main__":
    exercises = ["e-exercise-compare", "e-exercise-pair", "e-exercise-dosage", "e-exercise-contrasts", "e-exercise-compute"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
