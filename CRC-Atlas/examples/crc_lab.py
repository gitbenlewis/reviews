"""Reproduce six CRC Atlas exercises with the extracted CSV files."""

import csv
from math import comb, fsum
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "output" / "data"


def table(name):
    rows = {}
    with (DATA / f"{name}.csv").open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            key = row["id"]
            if key in rows:
                raise ValueError(f"Duplicate {key} in {name}")
            rows[key] = row
    return rows


def emit(exercise, group, measure, value, unit, numerator="", denominator="", detail=""):
    print("e-ex-" + exercise, group, measure, value, unit, numerator, denominator, detail, sep="\t")


def percent(exercise, group, measure, n, total, detail=""):
    if not (0 <= n <= total and total > 0):
        raise ValueError(f"Invalid fraction for {group}, {measure}")
    emit(exercise, group, measure, f"{100 * n / total:.4f}", "percent", n, total, detail)


def screening():
    rows = table("screening")
    for key in ("e-screen-100-80-95", "e-screen-1000-80-95"):
        row = rows[key]
        n = int(row["population"])
        cases = int(row["cancers"])
        group = f"{cases} cancers among {n}"
        tp, rem_tp = divmod(cases * int(row["sensitivity"]), 100)
        tn, rem_tn = divmod((n - cases) * int(row["specificity"]), 100)
        if rem_tp or rem_tn:
            raise ValueError(f"Fractional screening counts for {group}")
        fp = n - cases - tn
        for label, count in (("True positive", tp), ("False positive", fp),
                             ("False negative", cases - tp), ("True negative", tn)):
            emit("screening", group, label, count, "people")
        percent("screening", group, "Positive predictive value", tp, tp + fp)


def overlap():
    cohorts = table("cohorts")
    assays = table("availability")
    pairs = table("overlaps")
    for key in ("g-tcga-coad", "g-tcga-read"):
        study = cohorts[key]["study"]
        total = int(cohorts[key]["size"])
        rna = int(assays[key + "-rna"]["available"])
        maf = int(assays[key + "-maf"]["available"])
        pair = pairs[key + "-rna-maf"]
        either = int(pair["either"])
        both = rna + maf - either
        cells = (both, rna - both, maf - both, total - either)
        recorded = tuple(int(pair[k]) for k in ("both", "leftOnly", "rightOnly", "neither"))
        if min(cells) < 0 or cells != recorded:
            raise ValueError(f"Assay counts do not reconcile for {study}")
        for label, count in zip(("Both", "RNA only", "Masked mutations only", "Neither"), cells):
            emit("overlap", study, label, count, "GDC cases")
        percent("overlap", study, "Both among all cases", both, total,
                f"{rna} + {maf} - {either} = {both}")


def selection():
    group = table("strata")["g-msk-all"]
    mutations = table("mutations")
    samples = int(group["samples"])
    for gene in ("KRAS", "TCF7L2"):
        row = mutations[f"g-msk-all-{gene}-any"]
        missing, omitted = int(row["noSequence"]), int(row["offPanel"])
        eligible = samples - missing - omitted
        if eligible != int(row["eligible"]):
            raise ValueError(f"Specimen counts do not reconcile for {gene}")
        emit("selection", gene, "No sequence", missing, "specimens")
        emit("selection", gene, "Gene outside panel", omitted, "specimens")
        emit("selection", gene, "Positive with unspecified origin",
             int(row["originUnspecified"]), "specimens")
        percent("selection", gene, "Positive specimens", int(row["positive"]), eligible,
                f"{samples} - {missing} - {omitted} = {eligible} eligible")
        people = int(row["people"])
        percent("selection", gene, "Positive people", int(row["positivePeople"]), people,
                f"{people} of {group['people']} people eligible")


def mixture():
    markers = table("mixture")
    fields = ("epithelial", "stromal", "immune")
    for shares in ((60, 25, 15), (30, 55, 15)):
        group = "/".join(map(str, shares))
        for key in sorted(markers):
            row = markers[key]
            parts = [float(row[field]) * share / 100 for field, share in zip(fields, shares)]
            detail = " + ".join(f"{field} {x:.2f}" for field, x in zip(fields, parts))
            emit("mixture", group, row["marker"], f"{sum(parts):.2f}", row["unit"], detail=detail)


def blood():
    rows = sorted(table("landmarks").values(), key=lambda row: row["code"])
    outcomes = ("Later recurrence", "Event-free through week 52", "Unknown at week 52")
    for week in (4, 12):
        exclusions = {"Recurrence by landmark": [], "Observation ended earlier": [], "Missing draw": []}
        groups = {result: {name: [] for name in outcomes} for result in ("Detected", "Undetected")}
        included = []
        for row in rows:
            code = row["code"]
            event = int(row["eventWeek"]) if row["eventWeek"] else None
            end = int(row["observedThrough"])
            result = row[f"week{week}"]
            if event is not None and event <= week:
                exclusions["Recurrence by landmark"].append(code)
            elif end < week:
                exclusions["Observation ended earlier"].append(code)
            elif not result:
                exclusions["Missing draw"].append(code)
            else:
                included.append(code)
                if event is not None and event <= 52:
                    outcome = "Later recurrence"
                elif end >= 52:
                    outcome = "Event-free through week 52"
                else:
                    outcome = "Unknown at week 52"
                groups[result][outcome].append(code)
        label = f"Week {week}"
        for measure, codes in {**exclusions, "Included": included}.items():
            emit("blood", label, measure, len(codes), "people", detail=",".join(codes))
        for result, counts in groups.items():
            for measure, codes in counts.items():
                emit("blood", f"{label} {result}", measure, len(codes), "people", detail=",".join(codes))


def lower_limit(k, n):
    """Solve P(X >= k) = 0.025 for the binomial probability in these small samples."""
    if k == 0:
        return 0.0
    lo, hi = 0.0, 1.0
    for _ in range(60):
        p = (lo + hi) / 2
        tail = fsum(comb(n, i) * p**i * (1 - p)**(n - i) for i in range(k, n + 1))
        if tail < 0.025:
            lo = p
        else:
            hi = p
    return (lo + hi) / 2


def response():
    rows = table("response")
    for key in ("e-response-icr", "e-response-inv"):
        row = rows[key]
        group = row["assessor"]
        if not row["positive"] or not row["eligible"]:
            raise ValueError(f"{group} needs explicit response counts")
        k, n, treated = int(row["positive"]), int(row["eligible"]), int(row["treated"])
        if not 0 <= k <= n <= treated or n == 0:
            raise ValueError(f"Invalid response counts for {group}")
        emit("response", group, "Treated", treated, "people", detail=row["cutoff"])
        emit("response", group, "Outside assessment denominator", treated - n, "people")
        percent("response", group, "cCR12", k, n, row["role"])
        # Invert the upper tail for successes, then for failures and reflect it.
        bounds = lower_limit(k, n), 1 - lower_limit(n - k, n)
        for side, bound in zip(("lower", "upper"), bounds):
            label = int(row[side])
            match = "yes" if round(100 * bound) == label else "no"
            emit("response", group, f"Exact 95% CI {side}", f"{100 * bound:.4f}", "percent",
                 detail=f"Table 13 {label}% | rounded match {match}")
        if row["noticeLower"]:
            emit("response", group, "FDA notice lower", int(row["noticeLower"]), "percent")


if __name__ == "__main__":
    print("exercise", "group", "measure", "value", "unit", "numerator", "denominator", "detail", sep="\t")
    screening()
    overlap()
    selection()
    mixture()
    blood()
    response()
