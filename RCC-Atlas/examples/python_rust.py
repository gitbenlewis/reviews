"""Python selects RCC tables and labels. Rust checks denominators and summarizes observations."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_rcc as lab
except ImportError as exc:
    raise SystemExit("Build reviews_rcc in your active environment. See README.md under Python + Rust.") from exc

DATA = Path(__file__).resolve().parents[1] / "output" / "data"


def table(name):
    rows = {}
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            key = row["id"]
            if key in rows:
                raise ValueError(f"Duplicate {name} ID {key}")
            rows[key] = row
    return rows


def emit(exercise, group, measure, value, unit="", numerator="", denominator="", detail=""):
    print(exercise, group, measure, value, unit, numerator, denominator, detail, sep="\t")


def solve(ids):
    emit("exercise", "group", "measure", "value", "unit", "numerator", "denominator", "detail")
    if "e-eligibility" in ids:
        rows = {r["selection"]: r for r in table("mutations").values()
                if r["groupId"] == "g-hist-clear" and r["gene"] == "VHL"}
        labels = ("maf", "joint")
        counts = [tuple(int(rows[label][k]) for k in ("eligible", "included", "annotated")) for label in labels]
        results, removed, listed = lab.eligibility(counts)
        for label, (_, total, n), (pct, unlisted, excluded) in zip(labels, counts, results, strict=True):
            emit("e-eligibility", label, "Listed VHL", f"{pct:.4f}", "percent", n, total)
            emit("e-eligibility", label, "Unlisted", unlisted, "tumors")
            emit("e-eligibility", label, "Excluded", excluded, "tumors")
        emit("e-eligibility", "maf to joint", "Tumors removed", removed, "tumors")
        emit("e-eligibility", "maf to joint", "Listed events removed", listed, "tumors")

    if "e-units" in ids:
        obs = table("observations")
        for key in ("g-ob-people", "g-ob-tumors", "g-ob-regions"):
            row = obs[key]
            emit("e-units", "Primary", row["measurement"], row["count"], row["unit"])
        regions = int(obs["g-ob-regions"]["count"])
        tumors = int(obs["g-ob-tumors"]["count"])
        rows = [obs["g-ob-vhl"], obs["g-ob-pathway"]]
        measures = [(int(r["count"]), int(r["eligible"]), r["unit"]) for r in rows]
        mean, percentages, extra = lab.sampling_units(regions, tumors, measures)
        emit("e-units", "Primary", "Mean sampling", f"{mean:.4f}", "regions per tumor", regions, tumors)
        for r, pct in zip(rows, percentages, strict=True):
            emit("e-units", "Primary", r["measurement"], f"{pct:.4f}", "percent", r["count"], tumors)
        emit("e-units", "Primary", "Added by the pathway definition", extra, "tumors")
        for suffix in ("people", "primary", "pairs", "secondary"):
            r = obs["g-ob-matched-" + suffix]
            emit("e-units", "Matched spread", r["measurement"].replace("–", "-"), r["count"], r["unit"])

    if "e-branches" in ids:
        samples = [(r["feature"], r["region"], r["call"], r["truth"]) for r in table("sampling").values()]
        patterns = lab.branches(samples)
        for feature, groups, interpretation, _ in patterns:
            for label, sites in zip(("Detected", "Assessed absent", "Failed"), groups, strict=True):
                emit("e-branches", feature, label, len(sites), "regions", detail=",".join(sites))
            emit("e-branches", feature, "Observed pattern", "", detail=interpretation)
        for feature, _, _, sites in patterns:
            emit("e-branches", feature, "Fictional truth", len(sites), "regions", detail=",".join(sites))

    if "e-pairs" in ids:
        genes = [(r["symbol"], r["programs"], float(r["tumorRho"]), float(r["normalRho"]))
                 for r in table("pairs").values()]
        for program, n, tumor, adjacent in lab.summarize_pairs(genes):
            emit("e-pairs", program, "Genes included", n, "genes")
            emit("e-pairs", program, "Tumor", f"{tumor:.2f}", "median Spearman rho")
            emit("e-pairs", program, "Adjacent kidney", f"{adjacent:.2f}", "median Spearman rho")

    if "e-endpoints" in ids:
        trials = table("trials")
        arms = [trials["c-ls005-response"], trials["c-ls005-control"]]
        if any(not r["positive"] or not r["total"] for r in arms):
            raise ValueError("Each arm needs explicit response counts")
        counts = [(int(r["positive"]), int(r["total"])) for r in arms]
        first, second, delta = lab.endpoints(counts)
        for r, (n, total), pct in zip(arms, counts, (first, second), strict=True):
            emit("e-endpoints", r["regimen"], r["endpoint"], f"{pct:.4f}", "percent", n, total)
        emit("e-endpoints", "LITESPARK-005", "Belzutifan minus everolimus", f"{delta:.1f}", "percentage points")


if __name__ == "__main__":
    exercises = ["e-eligibility", "e-units", "e-branches", "e-pairs", "e-endpoints"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
