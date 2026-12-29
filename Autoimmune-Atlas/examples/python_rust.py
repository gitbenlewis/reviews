"""Read the original tables in Python and pass each batch to the native calculation."""
import csv
from pathlib import Path
import sys

try:
    import reviews_autoimmune as lab
except ImportError as exc:
    raise SystemExit("Build reviews_autoimmune first. See the Python + Rust instructions in README.md.") from exc


def read(name):
    with (Path(__file__).parent / "inputs" / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


examples = {
    "E01": lambda: lab.prevalence(read("population")),
    "E02": lambda: lab.survey(read("nhanes")),
    "E03": lambda: lab.sample_counts(read("arrays")),
    "E04": lambda: lab.reconcile(read("bins"), read("origins")),
    "E05": lambda: lab.associations(read("genetics")),
    "E06": lambda: lab.contrasts(read("tulip")),
    "E07": lambda: lab.rates(read("diabetes")),
    "E08": lambda: lab.endpoints(read("cells")),
}

if __name__ == "__main__":
    for exercise in sys.argv[1:] or examples:
        if exercise not in examples:
            raise SystemExit("Choose an exercise from E01 through E08")
        for line in examples[exercise]():
            print(line)
