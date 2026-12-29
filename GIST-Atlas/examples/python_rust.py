"""Python reads the GIST tables and preserves their order. Rust calculates eligible fractions."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_gist as lab
except ImportError as exc:
    raise SystemExit("Build reviews_gist in your active environment. See README.md under Python + Rust.") from exc

HERE = Path(__file__).resolve().parent
DATA = HERE if (HERE / "counts.csv").exists() else HERE.parent / "output" / "data"


def read(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def columns(rows, *fields):
    return [tuple(int(r[key]) for key in fields) for r in rows]


def show(exercise, group, gene, measure, result):
    n, total, percent = result
    value = f"{percent:.4f}" if percent is not None else "NA"
    print(exercise, group, gene, measure, n, total, value, sep="\t")


def solve(ids):
    print("exercise", "group", "gene", "measure", "numerator", "denominator", "percent", sep="\t")
    if "e-specimen" in ids or "e-copy" in ids:
        rows = read("counts")
        if "e-specimen" in ids:
            units = lab.specimens(columns(rows, "detected", "tested", "peopleDetected", "peopleTested"))
        if "e-copy" in ids:
            losses = lab.copy_loss(columns(rows, "deepLoss", "fractional", "portalLoss", "paired"))
        for i, row in enumerate(rows):
            group, gene = row["subsetId"], row["gene"]
            if "e-specimen" in ids:
                tumors, people = units[i]
                show("unit", group, gene, "tumors", tumors)
                show("unit", group, gene, "people", people)
            if "e-copy" in ids:
                source, portal = losses[i]
                show("copy", group, gene, "source_minus_two", source)
                show("copy", group, gene, "portal_minus_two", portal)
    if "e-joint" in ids:
        rows = read("subsets")
        groups = columns(rows, "kitOnly", "pdgfraOnly", "both", "neither", "jointlyTested")
        for row, value in zip(rows, lab.either_gene(groups), strict=True):
            show("joint", row["id"], "KIT+PDGFRA", "either", value)
    if "e-yield" in ids:
        flow = {r["id"]: int(r["people"]) for r in read("plasma")}
        values = lab.plasma(flow["e-kit"], flow["e-analyzed"], flow["e-detectable"], flow["e-randomized"])
        for label, value in zip(("analyzed", "detectable", "randomized", "unavailable"), values, strict=True):
            show("plasma", "INTRIGUE", "all" if label == "unavailable" else "KIT", label, value)


if __name__ == "__main__":
    exercises = ["e-specimen", "e-copy", "e-joint", "e-yield"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
