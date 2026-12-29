"""Reproduce the ERBB2 comparison from the local specimen counts."""
import csv
from pathlib import Path

here = Path(__file__).resolve().parent
data = here if (here / "pairs.csv").exists() else here.parent / "output" / "data"

with (data / "pairs.csv").open(encoding="utf-8-sig", newline="") as handle:
    for row in csv.DictReader(handle):
        if row["gene"] != "ERBB2" or row["cohortId"] != "r-tcga-brca":
            continue
        both = int(row["both"])
        variant = both + int(row["mutationOnly"])
        amplified = both + int(row["amplificationOnly"])
        print(row["membership"], row["eligible"], f"{both}/{variant}", f"{both}/{amplified}")
