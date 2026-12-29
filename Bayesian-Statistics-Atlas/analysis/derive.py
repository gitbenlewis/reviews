"""Reconcile fictional course flags with the regression extract and retain aggregates only."""
import argparse
import csv
from collections import Counter
import hashlib
import json
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
SOURCES = ("clinical_trial_data/data/adam/ADSL.csv",
           "clinical_trial_data/data/adam/ADRS.csv",
           "Regression-Atlas/data/inputs/aml/models.csv")
ARMS = ("Experimental", "Control")
ENDPOINTS = ("RESP", "CR")


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def subject(row):
    key = row["STUDYID"], row["USUBJID"]
    if key[0] != "LUMEN-301" or not key[1].strip():
        raise ValueError("Missing participant or unexpected study")
    return key


def reconcile(adsl, adrs, projection):
    people, flags, check = {}, {}, {}
    for row in adsl:
        if row["ITTFL"] != "Y":
            continue
        key = subject(row)
        if key in people or row["TRT01P"] not in ARMS or not row["RANDDT"]:
            raise ValueError("Duplicate participant, unknown assignment or missing randomization date")
        people[key] = row["TRT01P"]
    if set(people.values()) != set(ARMS):
        raise ValueError("Expected randomized participants in both planned arms")
    for row in adrs:
        endpoint = row["PARAMCD"]
        if endpoint not in ENDPOINTS or row["ANL01FL"] != "Y":
            continue
        key = subject(row)
        if row["ITTFL"] != "Y":
            if key in people:
                raise ValueError("Population flag disagrees")
            continue
        if key not in people or row["TRT01P"] != people[key]:
            raise ValueError("Unmatched key or inconsistent planned arm")
        if (key, endpoint) in flags or row["AVALC"] not in {"Y", "N"}:
            raise ValueError("Duplicate selected endpoint or unknown response")
        if row["AVALC"] == "Y" and not (1 <= int(row["ADY"]) <= 60):
            raise ValueError("Positive response outside the day-60 window")
        flags[key, endpoint] = int(row["AVALC"] == "Y")
    for row in projection:
        if row["id"] in check:
            raise ValueError("Duplicate regression key")
        check[row["id"]] = tuple(row[k] for k in ("experimental", *ENDPOINTS))
    if set(check) != {key[1] for key in people}:
        raise ValueError("Regression participant keys differ")
    counts = Counter()
    for key, arm in people.items():
        if any((key, endpoint) not in flags for endpoint in ENDPOINTS):
            raise ValueError("Missing selected endpoint, cannot replace with zero")
        if flags[key, "CR"] > flags[key, "RESP"]:
            raise ValueError("CR must be nested in RESP")
        if check[key[1]] != (str(int(arm == ARMS[0])), *(str(flags[key, e]) for e in ENDPOINTS)):
            raise ValueError("Regression projection disagrees on arm or response")
        for endpoint in ENDPOINTS:
            counts[arm, endpoint] += flags[key, endpoint]
    totals = Counter(people.values())
    return {"randomized": len(people), "selected": len(flags), "regressionMatches": len(check),
            "duplicates": 0, "missing": 0,
            "arms": {arm: {"n": totals[arm], **{e: counts[arm, e] for e in ENDPOINTS}} for arm in ARMS}}


def aggregate(repo):
    paths = [repo / file for file in SOURCES]
    return {"study": "LUMEN-301", "synthetic": True, "studyCutoff": "2026-06-30",
            "window": "By day 60", "reviewed": "2026-12-29",
            "inputRevision": "d3ea05a9006b6af86080376d00d66b3ee06b35db",
            "sha256": {key: hashlib.sha256(p.read_bytes()).hexdigest()
                       for key, p in zip(SOURCES, paths)},
            **reconcile(*(rows(p) for p in paths))}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repository", type=Path, default=BASE.parent)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = aggregate(args.repository)
    dest = BASE / "data/inputs/aml.json"
    body = json.dumps(payload, indent=2) + "\n"
    if args.check:
        if dest.read_text() != body:
            raise SystemExit("Course data changed. Reconcile definitions and provenance before rebuilding.")
    else:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(body)
    print(body)
