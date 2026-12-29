"""Python selects CRC studies and displays results from the shared Rust calculations."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_crc as lab
except ImportError as exc:
    raise SystemExit("Build reviews_crc in your active environment. See README.md under Python + Rust.") from exc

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
    if "e-ex-screening" in ids:
        rows = table("screening")
        for key in ("e-screen-100-80-95", "e-screen-1000-80-95"):
            row = rows[key]
            n, cases = int(row["population"]), int(row["cancers"])
            group = f"{cases} cancers among {n}"
            cells, denom, pct = lab.screening(n, cases, int(row["sensitivity"]), int(row["specificity"]))
            labels = ("True positive", "False positive", "False negative", "True negative")
            for label, count in zip(labels, cells, strict=True):
                emit("e-ex-screening", group, label, count, "people")
            emit("e-ex-screening", group, "Positive predictive value", f"{pct:.4f}", "percent", cells[0], denom)

    if "e-ex-overlap" in ids:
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
            recorded = [int(pair[k]) for k in ("both", "leftOnly", "rightOnly", "neither")]
            cells, pct = lab.overlap(total, rna, maf, either, recorded)
            labels = ("Both", "RNA only", "Masked mutations only", "Neither")
            for label, count in zip(labels, cells, strict=True):
                emit("e-ex-overlap", study, label, count, "GDC cases")
            emit("e-ex-overlap", study, "Both among all cases", f"{pct:.4f}", "percent", cells[0], total,
                 f"{rna} + {maf} - {either} = {cells[0]}")

    if "e-ex-selection" in ids:
        group = table("strata")["g-msk-all"]
        mutations = table("mutations")
        samples = int(group["samples"])
        for gene in ("KRAS", "TCF7L2"):
            r = mutations[f"g-msk-all-{gene}-any"]
            missing, omitted = int(r["noSequence"]), int(r["offPanel"])
            detected, affected, people = int(r["positive"]), int(r["positivePeople"]), int(r["people"])
            eligible, specimen_pct, people_pct = lab.selection(
                samples, missing, omitted, int(r["eligible"]), detected, affected, people)
            emit("e-ex-selection", gene, "No sequence", missing, "specimens")
            emit("e-ex-selection", gene, "Gene outside panel", omitted, "specimens")
            emit("e-ex-selection", gene, "Positive with unspecified origin", int(r["originUnspecified"]), "specimens")
            emit("e-ex-selection", gene, "Positive specimens", f"{specimen_pct:.4f}", "percent", detected, eligible,
                 f"{samples} - {missing} - {omitted} = {eligible} eligible")
            emit("e-ex-selection", gene, "Positive people", f"{people_pct:.4f}", "percent", affected, people,
                 f"{people} of {group['people']} people eligible")

    if "e-ex-mixture" in ids:
        markers = table("mixture")
        rows = [markers[key] for key in sorted(markers)]
        fields = ("epithelial", "stromal", "immune")
        profiles = [[float(r[field]) for field in fields] for r in rows]
        for shares in ((60, 25, 15), (30, 55, 15)):
            group = "/".join(map(str, shares))
            for r, (parts, total) in zip(rows, lab.mixture(profiles, shares), strict=True):
                detail = " + ".join(f"{name} {x:.2f}" for name, x in zip(fields, parts, strict=True))
                emit("e-ex-mixture", group, r["marker"], f"{total:.2f}", r["unit"], detail=detail)

    if "e-ex-blood" in ids:
        rows = table("landmarks").values()
        for week in (4, 12):
            visits = [(r["code"], int(r["eventWeek"]) if r["eventWeek"] else None,
                       int(r["observedThrough"]), r[f"week{week}"]) for r in rows]
            groups = lab.landmark(week, visits)
            label = f"Week {week}"
            measures = ("Recurrence by landmark", "Observation ended earlier", "Missing draw", "Included")
            for measure, codes in zip(measures, groups[:4], strict=True):
                emit("e-ex-blood", label, measure, len(codes), "people", detail=",".join(codes))
            outcomes = ("Later recurrence", "Event-free through week 52", "Unknown at week 52")
            for draw, cells in (("Detected", groups[4:7]), ("Undetected", groups[7:])):
                for measure, codes in zip(outcomes, cells, strict=True):
                    emit("e-ex-blood", f"{label} {draw}", measure, len(codes), "people", detail=",".join(codes))

    if "e-ex-response" in ids:
        rows = table("response")
        for key in ("e-response-icr", "e-response-inv"):
            r = rows[key]
            group = r["assessor"]
            if not r["positive"] or not r["eligible"]:
                raise ValueError(f"{group} needs explicit response counts")
            k, n, treated = int(r["positive"]), int(r["eligible"]), int(r["treated"])
            outside, pct, lower, upper = lab.response(k, n, treated)
            emit("e-ex-response", group, "Treated", treated, "people", detail=r["cutoff"])
            emit("e-ex-response", group, "Outside assessment denominator", outside, "people")
            emit("e-ex-response", group, "cCR12", f"{pct:.4f}", "percent", k, n, r["role"])
            for side, bound in (("lower", lower), ("upper", upper)):
                label = int(r[side])
                match = "yes" if round(bound) == label else "no"
                emit("e-ex-response", group, f"Exact 95% CI {side}", f"{bound:.4f}", "percent",
                     detail=f"Table 13 {label}% | rounded match {match}")
            if r["noticeLower"]:
                emit("e-ex-response", group, "FDA notice lower", int(r["noticeLower"]), "percent")


if __name__ == "__main__":
    exercises = ["e-ex-screening", "e-ex-overlap", "e-ex-selection", "e-ex-mixture", "e-ex-blood", "e-ex-response"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
