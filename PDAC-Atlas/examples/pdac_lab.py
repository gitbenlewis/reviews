"""Reproduce descriptive counts and a fictional mixture model with standard Python."""

import csv
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE if (HERE / "counts.csv").exists() else HERE.parent / "output" / "data"
writer = csv.writer(sys.stdout, delimiter="\t", lineterminator="\n")


def rows(name):
    with (DATA / (name + ".csv")).open(encoding="utf-8-sig", newline="") as handle:
        yield from csv.DictReader(handle)


def report(row, measure, n, total):
    if not 0 <= n <= total:
        raise ValueError(f"Invalid component count for {row['id']}")
    pct = f"{100 * n / total:.4f}" if total else "NA"
    writer.writerow((row["id"], measure, n, total, pct))


writer.writerow(("record", "measure", "numerator", "denominator", "percent"))
for r in rows("alleles"):
    a, b, both = (int(r[k]) for k in ("calls", "labeled", "shared"))
    report(r, "call", a, int(r["tested"]))
    report(r, "annotation", b, int(r["withLabel"]))
    # The discordant fractions here are conditional on each positive group.
    report(r, "call_only_among_calls", a - both, a)
    report(r, "label_only_among_labeled", b - both, b)
    report(r, "flagged_among_label_only", int(r["flaggedLabelOnly"]), b - both)
    report(r, "multiple_unlabeled_among_call_only", int(r["unlabeledMultiCall"]), a - both)

for r in rows("counts"):
    both, gene, partner, neither = (int(r[k]) for k in ("both", "geneOnly", "partnerOnly", "neither"))
    joint = int(r["joint"])
    if both + gene + partner + neither != joint:
        raise ValueError("The joint table does not partition tested tumors")
    report(r, "sequence", int(r["detected"]), int(r["tested"]))
    report(r, "joint", both, joint)
    report(r, "partner_given_gene", both, gene + both)

for r in rows("dosage"):
    known = int(r["eligible"]) - int(r["unavailable"])
    if int(r["baseline"]) + int(r["higher"]) != known:
        raise ValueError("Review missing dosage categories")
    report(r, "higher_dosage", int(r["higher"]), known)
    report(r, "gain_after_selection", int(r["gained"]), int(r["gainTested"]))

for r in rows("contrasts"):
    if r["numerator"] == "":
        writer.writerow((r["id"], "reported_percent_only", "NA", "NA", "NA"))
    else:
        report(r, "published_fraction", int(r["numerator"]), int(r["denominator"]))

for r in rows("purity"):
    # Use 10,000 cells so integer percentage inputs produce integer copy counts.
    tumor_cells = 100 * int(r["tumorPct"])
    carriers = tumor_cells * int(r["carrierPct"]) // 100
    mutant = carriers * int(r["mutantCopies"])
    total = tumor_cells * int(r["totalCopies"]) + (10000 - tumor_cells) * 2
    report(r, "expected_variant_fraction", mutant, total)
