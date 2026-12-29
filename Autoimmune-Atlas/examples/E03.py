"""How many independent participants supplied the lupus samples?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "arrays.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

arrays = {row["group"]: int(row["arrays"]) for row in data}
participants = next(row["people"] for row in data if row["group"] == "Lupus")
print("Lupus participants", participants)
print("Biological samples", arrays["Lupus"] + arrays["Healthy"])
print("Technical repeats", arrays["Technical repeats"])
print("All array records", sum(arrays.values()))
