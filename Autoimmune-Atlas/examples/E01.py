"""How does each study define who could be counted?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "population.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

for row in data:
    print(row["country"], row["start"], "to", row["end"], "|", row["conditions"],
          "conditions |", row["people"], "people |", row["percent"] + "%")
    print(row["method"])
    print(row["definition"])
