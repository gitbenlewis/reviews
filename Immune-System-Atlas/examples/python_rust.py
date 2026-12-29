"""Run the simulated tables or separately compare Human Cell Atlas aggregate counts."""
import csv
import json
from pathlib import Path
import sys

try:
    import reviews_immune as lab
except ImportError as exc:
    raise SystemExit("Build reviews_immune first. See the Python + Rust instructions in README.md.") from exc


ROOT = Path(__file__).resolve().parent
PROGRAMS = {
    "1": ("counts", lab.counts),
    "2": ("tissue", lab.tissue),
    "3": ("age", lab.coverage),
    "4": ("vaccine", lab.paired_changes),
    "5": ("decay", lab.decay),
    "6": ("risk", lab.risk),
}


def hca(online):
    directory = ROOT / "studies" if (ROOT / "studies").exists() else ROOT.parent / "data/studies"
    source = json.loads((ROOT / "hca.json").read_text(encoding="utf-8"))
    lab.hca_scope(source["catalog"], source["project"],
                  [(row["key"], row["organ"]) for row in source["summaries"]])
    archive = json.loads((directory / "studies.json").read_text(encoding="utf-8"))
    study = next(s for s in archive["studies"] if s["id"] == "tissue")
    values = {r["id"]: r["value"] for r in study["rows"]}
    if online:
        sys.path.insert(0, str(directory))
        import verify_hca
        if (source["catalog"], source["project"]) != (verify_hca.CATALOG, verify_hca.PROJECT):
            raise ValueError("Check the selected catalog and project")
    print("site", "donors", "specimens", "comparison", sep="\t")
    changed = False
    for row in source["summaries"]:
        key = row["key"]
        if online:
            donors, specimens = verify_hca.summary(None if key == "all" else row["organ"])
            projects = 1  # summary rejects any other project count.
        else:
            projects, donors, specimens = row["projectCount"], row["donorCount"], row["specimenCount"]
        expected = (values["tissue-donors" if key == "all" else f"hca-{key}-donors"],
                    values[f"hca-{key}-specimens"])
        ok = lab.compare_hca(projects, donors, specimens, expected)
        changed |= not ok
        print(row["organ"], donors, specimens, "match" if ok else "changed", sep="\t")
    if changed:
        raise SystemExit("Review the archive release and filters before changing the atlas.")


def exercises(ids):
    if set(ids) - PROGRAMS.keys():
        raise SystemExit("Use 1 through 6 or hca")
    print("exercise", "group", "measure", "value", "unit", "numerator", "denominator", "basis", "origin", sep="\t")
    for number in ids:
        name, compute = PROGRAMS[number]
        with (ROOT / "inputs" / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
            rows = list(csv.DictReader(stream))
        for group, label, value, unit, num, den, basis in compute(rows):
            result = "" if value is None else f"{value:.4f}".rstrip("0").rstrip(".")
            print(number, group, label, result, unit, num, den, basis, "simulated", sep="\t")


if __name__ == "__main__":
    if sys.argv[1:] in (["hca"], ["hca-online"]):
        hca(sys.argv[1] == "hca-online")
    else:
        exercises(sys.argv[1:] or PROGRAMS)
