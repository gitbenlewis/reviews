"""Can you recover a reported effect from the response counts alone?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "tulip.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

for row in data:
    active = 100 * int(row["active"]) / int(row["total"])
    placebo = 100 * int(row["control"]) / int(row["placebo"])
    print(row["trial"], row["measure"], row["role"],
          f'| {active:.1f}% vs {placebo:.1f}% | crude {active - placebo:.1f} pp',
          f'| reported {float(row["difference"]):.1f} pp ({float(row["low"]):.1f} to {float(row["high"]):.1f})')
