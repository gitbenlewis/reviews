"""Read the local GIST summaries. Write tab-separated results to standard output."""

import csv
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE if (HERE / "counts.csv").exists() else HERE.parent / "output/data"


def read(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def show(exercise, group, gene, measure, n, total):
    if not 0 <= n <= total:
        raise ValueError(f"Inconsistent fraction for {group} {measure}")
    percent = f"{100 * n / total:.4f}" if total else "NA"
    print(exercise, group, gene, measure, n, total, percent, sep="\t")


def main():
    print("exercise", "group", "gene", "measure", "numerator", "denominator", "percent", sep="\t")
    for row in read("counts"):
        group, gene = row["subsetId"], row["gene"]
        # A person contributes once to the second calculation even with several positive tumors.
        show("unit", group, gene, "tumors", int(row["detected"]), int(row["tested"]))
        show("unit", group, gene, "people", int(row["peopleDetected"]), int(row["peopleTested"]))

        source = int(row["deepLoss"])
        grouped = source + int(row["fractional"])
        if grouped != int(row["portalLoss"]):
            raise ValueError(f"Recheck the source and portal loss codes for {group} {gene}")
        show("copy", group, gene, "source_minus_two", source, int(row["paired"]))
        show("copy", group, gene, "portal_minus_two", grouped, int(row["paired"]))

    for row in read("subsets"):
        eligible = int(row["jointlyTested"])
        union = int(row["kitOnly"]) + int(row["pdgfraOnly"]) + int(row["both"])
        if union != eligible - int(row["neither"]):
            raise ValueError(f"Check set membership for {row['id']}")
        show("joint", row["id"], "KIT+PDGFRA", "either", union, eligible)

    # Different denominators answer different questions about the same 213 participants.
    flow = {r["id"]: int(r["people"]) for r in read("plasma")}
    for base in ("analyzed", "detectable", "randomized"):
        show("plasma", "INTRIGUE", "KIT", base, flow["e-kit"], flow["e-" + base])
    show("plasma", "INTRIGUE", "all", "unavailable",
         flow["e-randomized"] - flow["e-analyzed"], flow["e-randomized"])


if __name__ == "__main__":
    main()
