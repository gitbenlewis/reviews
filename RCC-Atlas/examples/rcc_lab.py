"""Reproduce five RCC Atlas exercises from the extracted evidence tables."""

import csv
from collections import defaultdict
from pathlib import Path
from statistics import median

DATA = Path(__file__).resolve().parents[1] / "output" / "data"


def table(name):
    rows = {}
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            key = row["id"]
            if key in rows:
                raise ValueError(f"Duplicate {name} ID {key}")
            rows[key] = row
    return rows


def emit(exercise, group, measure, value, unit="", numerator="", denominator="", detail=""):
    print(exercise, group, measure, value, unit, numerator, denominator, detail, sep="\t")


def proportion(exercise, group, measure, n, total):
    if not 0 <= n <= total or total == 0:
        raise ValueError(f"Invalid counts for {group}")
    fraction = n / total
    emit(exercise, group, measure, f"{100 * fraction:.4f}", "percent", n, total)
    return fraction


def eligibility():
    selected = {row["selection"]: row for row in table("mutations").values()
                if row["groupId"] == "g-hist-clear" and row["gene"] == "VHL"}
    for selection in ("maf", "joint"):
        row = selected[selection]
        eligible, included, listed = (int(row[k]) for k in ("eligible", "included", "annotated"))
        if included > eligible or eligible != int(selected["maf"]["eligible"]):
            raise ValueError("Check the common clear cell population")
        proportion("e-eligibility", selection, "Listed VHL", listed, included)
        emit("e-eligibility", selection, "Unlisted", included - listed, "tumors")
        emit("e-eligibility", selection, "Excluded", eligible - included, "tumors")
    for key, label in (("included", "Tumors removed"), ("annotated", "Listed events removed")):
        removed = int(selected["maf"][key]) - int(selected["joint"][key])
        emit("e-eligibility", "maf to joint", label, removed, "tumors")


def sampling_units():
    obs = table("observations")
    for key in ("people", "tumors", "regions"):
        row = obs["g-ob-" + key]
        emit("e-units", "Primary", row["measurement"], row["count"], row["unit"])
    regions = int(obs["g-ob-regions"]["count"])
    tumors = int(obs["g-ob-tumors"]["count"])
    emit("e-units", "Primary", "Mean sampling", f"{regions / tumors:.4f}",
         "regions per tumor", regions, tumors)
    for key in ("g-ob-vhl", "g-ob-pathway"):
        row = obs[key]
        if row["unit"] != "tumors" or int(row["eligible"]) != tumors:
            raise ValueError(f"Check the tumor denominator for {key}")
        proportion("e-units", "Primary", row["measurement"], int(row["count"]), tumors)
    extra = int(obs["g-ob-pathway"]["count"]) - int(obs["g-ob-vhl"]["count"])
    emit("e-units", "Primary", "Added by the pathway definition", extra, "tumors")
    # The companion series reuses participants from the primary study.
    for suffix in ("people", "primary", "pairs", "secondary"):
        row = obs["g-ob-matched-" + suffix]
        label = row["measurement"].replace("\u2013", "-")
        emit("e-units", "Matched spread", label, row["count"], row["unit"])


def classify(detected, absent, failed):
    if failed:
        if detected and absent:
            return "Regional variation, exclusivity unresolved"
        return "Incomplete testing"
    if not detected:
        return "No detections"
    if not absent:
        return "Shared across sampled regions"
    if len(detected) == 1:
        return "Private to " + detected[0]
    return "Shared by some regions"


def branches():
    samples = table("sampling")
    regions = {row["region"] for row in samples.values()}
    groups = defaultdict(list)
    for row in samples.values():
        groups[row["feature"]].append(row)

    for feature in sorted(groups):
        rows = groups[feature]
        calls = {row["region"]: row["call"] for row in rows}
        if calls.keys() != regions or len(calls) != len(rows) or set(calls.values()) - {"1", "0", ""}:
            raise ValueError(f"Expected one call (1, 0 or blank) per region for {feature}")
        sites_by_status = []
        for code, status in (("1", "Detected"), ("0", "Assessed absent"), ("", "Failed")):
            sites = sorted(region for region in regions if calls[region] == code)
            sites_by_status.append(sites)
            emit("e-branches", feature, status, len(sites), "regions", detail=",".join(sites))
        emit("e-branches", feature, "Observed pattern", "", detail=classify(*sites_by_status))

    # Reveal the model only after all inferences from the observed tests.
    for feature in sorted(groups):
        sites = sorted(row["region"] for row in groups[feature] if row["truth"] == "1")
        emit("e-branches", feature, "Fictional truth", len(sites), "regions", detail=",".join(sites))


def summarize_pairs():
    genes = table("pairs").values()
    if len({row["symbol"] for row in genes}) != len(genes):
        raise ValueError("Each gene must contribute one pair of coefficients")
    for program in ("All genes", "Glycolysis", "Oxidative phosphorylation"):
        selected = [row for row in genes
                    if program == "All genes" or program in row["programs"].split(" | ")]
        emit("e-pairs", program, "Genes included", len(selected), "genes")
        for field, tissue in (("tumorRho", "Tumor"), ("normalRho", "Adjacent kidney")):
            coefficients = [float(row[field]) for row in selected]
            if not all(-1 <= value <= 1 for value in coefficients):
                raise ValueError(f"Invalid {field} in {program}")
            emit("e-pairs", program, tissue, f"{median(coefficients):.2f}", "median Spearman rho")


def endpoints():
    trials = table("trials")
    fractions = []
    for key in ("c-ls005-response", "c-ls005-control"):
        arm = trials[key]
        if not arm["positive"] or not arm["total"]:
            raise ValueError(f"{key} needs explicit response counts")
        fractions.append(proportion("e-endpoints", arm["regimen"], arm["endpoint"],
                                    int(arm["positive"]), int(arm["total"])))
    difference = 100 * (fractions[0] - fractions[1])
    emit("e-endpoints", "LITESPARK-005", "Belzutifan minus everolimus",
         f"{difference:.1f}", "percentage points")


if __name__ == "__main__":
    emit("exercise", "group", "measure", "value", "unit", "numerator", "denominator", "detail")
    eligibility()
    sampling_units()
    branches()
    summarize_pairs()
    endpoints()
