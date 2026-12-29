"""CSV and command-line interface shared by the two Python entry points."""
import csv
import math
from pathlib import Path
import sys


def read_inputs(path=Path(__file__).with_name("inputs.csv")):
    cases = {}
    with path.open(encoding="utf-8", newline="") as file:
        rows = csv.reader(file)
        if next(rows, None) != ["exercise", "parameter", "values"]:
            raise ValueError("Check the three headers in inputs.csv")
        for number, name, field in rows:
            values = list(map(float, field.split()))
            case = cases.setdefault(number, {})
            if not name or name in case or not all(map(math.isfinite, values)):
                raise ValueError(f"Check exercise {number}, parameter {name}")
            case[name] = values
    return cases


def run(functions):
    keys = {str(n): fn for n, fn in enumerate(functions, start=1)}
    selected = sys.argv[1:] or list(keys)
    if len(sys.argv) > 2 or selected[0] not in keys:
        raise SystemExit("Supply one exercise ID from 1 to 12, or omit it to run all.")
    try:
        cases = read_inputs()
        for number in selected:
            for name, value in keys[number](cases[number]):
                if not math.isfinite(value):
                    raise ValueError(f"Undefined result for {name}")
                print(f"{number}\t{name}\t{value:.10f}")
    except (ValueError, KeyError, ArithmeticError) as error:
        raise SystemExit(f"Check inputs.csv. {error}") from error
