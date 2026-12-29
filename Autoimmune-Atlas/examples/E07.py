"""Are 43 and 72 annualized rates or percentages during follow-up?"""
import csv
from pathlib import Path

inputs = Path(__file__).resolve().parent / "inputs"
with (inputs / "diabetes.csv").open(encoding="utf-8") as handle:
    data = list(csv.DictReader(handle))

for row in data:
    if row["unit"] == "people":
        active = 100 * int(row["active"]) / int(row["activeTotal"])
        placebo = 100 * int(row["control"]) / int(row["controlTotal"])
        print(row["study"], "observed", f"{active:.1f}% vs {placebo:.1f}%")
    else:
        print(row["study"], row["measure"], "|", row["active"], "vs", row["control"], row["unit"])
print("Do not annualize participant fractions or combine the studies.")
