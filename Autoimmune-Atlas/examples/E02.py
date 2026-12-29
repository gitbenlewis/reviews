"""Why does simple division miss the survey estimate?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "nhanes.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

for row in data:
    crude = 100 * int(row["positive"]) / int(row["tested"])
    print(f'{row["ages"]} | crude {crude:.1f}% | weighted {row["weighted"]}% '
          f'({row["low"]} to {row["high"]})')
