"""Check the installed exercise runners against the shared example answers."""
import argparse
import math
from pathlib import Path
import subprocess
import sys

BASE = Path(__file__).resolve().parent


def parse(text):
    values = {}
    for row in text.splitlines():
        key, value = row.split("\t")
        if key in values:
            raise ValueError(f"Duplicate output {key}")
        values[key] = float(value)
    return values


def compare(expected, values):
    if values.keys() != expected.keys():
        raise ValueError(f"Unexpected or missing keys {values.keys() ^ expected.keys()}")
    for key, answer in expected.items():
        # The deliberately ill-conditioned QR problem loses more absolute accuracy.
        rel, absolute = (2e-7, 5e-7) if key.startswith("E04.") else (1e-8, 1e-8)
        if not math.isclose(values[key], answer, rel_tol=rel, abs_tol=absolute):
            raise ValueError(f"{key} expected {answer}, got {values[key]}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", choices=["python", "r"])
    parser.add_argument("--rust", action="store_true")
    args = parser.parse_args()
    expected = parse((BASE / "expected.tsv").read_text(encoding="utf-8"))
    commands = {"python": [sys.executable, "-B", BASE / "atlas.py"],
                "r": ["Rscript", "--vanilla", BASE / "atlas.R"]}
    for lang, command in commands.items():
        if args.only and args.only != lang:
            continue
        answers = parse(subprocess.check_output(command, text=True))
        compare(expected, answers)
        print(f"{lang} passed {len(answers)} values across {len({k.split('.')[0] for k in answers})} exercises")
    if args.rust:
        subprocess.run([sys.executable, "-B", BASE / "call_rust.py"], check=True)
        print("Rust via Python passed")
