"""Read the public inputs and compare each result with the reviewed display value."""
import csv
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"


def rows(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8", newline="") as stream:
        return {r["id"]: r for r in csv.DictReader(stream)}


def values():
    return {key: float(row["value"]) for key, row in rows("facts").items()}


def check(key, result):
    row = rows("calculations")[key]
    if round(result, 1) != float(row["expected"]):
        raise ValueError(f"{key}: unexpected result {result}")
    print(f"{key}\t{result:.1f}\t{row['unit']}")
