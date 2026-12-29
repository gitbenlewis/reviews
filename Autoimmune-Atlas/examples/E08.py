"""Which outcomes were assessed for each disease after cell therapy?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "cells.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

for row in data:
    print(row["study"], "|", row["disease"], "|", row["met"] + "/" + row["eligible"],
          row["outcome"], "|", row["followUp"], "|", row["role"])
