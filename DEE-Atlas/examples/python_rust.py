"""Read DEE operations and input values in Python. Rust returns unrounded answers."""
import argparse
from common import check, rows, values

try:
    import reviews_dee as lab
except ImportError as exc:
    raise SystemExit("Build reviews_dee in your active environment. See README.md under Python + Rust.") from exc


def solve(ids):
    calculations = rows("calculations")
    known = set(calculations) | {r["lab"] for r in calculations.values()}
    if not set(ids) <= known:
        raise SystemExit("Choose a lab or calculation ID from data/calculations.csv.")
    selected = [r for r in calculations.values() if not ids or r["id"] in ids or r["lab"] in ids]
    facts = values()
    inputs = [(r["op"], [facts[k] for k in r["keys"].split()]) for r in selected]
    results = lab.calculate(inputs)
    for row, result in zip(selected, results, strict=True):
        check(row["id"], result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Lab or calculation IDs, for example X08 or M22")
    solve(parser.parse_args().exercise)
