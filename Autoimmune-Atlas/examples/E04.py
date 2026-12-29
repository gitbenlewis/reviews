"""Can the plotted cell count be reconciled with the source totals?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "bins.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

plotted = sum(int(row["cells"]) for row in data)
with (inputs / "origins.csv").open(encoding="utf-8") as handle:
    sources = list(csv.DictReader(handle))
total = sum(int(row["cells"]) for row in sources)
print("Pooled grid", plotted)
for row in sources:
    print(row["origin"], row["cells"])
print("Discrepancy", plotted - total)
if plotted != total:
    raise ValueError("The source totals and map describe different numbers of cells")
