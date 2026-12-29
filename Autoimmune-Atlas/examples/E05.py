"""Which marker appears in more than one disease comparison?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "genetics.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

from collections import defaultdict

traits = defaultdict(set)
for row in data:
    key = (row["marker"], row["allele"])
    traits[key].add(row["condition"])
    print(*key, row["condition"], "| OR", row["odds"], "|", row["low"], "to", row["high"])
for key, diseases in traits.items():
    print(*key, "| phenotypes in this selection", len(diseases))
