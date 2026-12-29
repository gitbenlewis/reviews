"""Independently vary all six exercises in a temporary extraction of the example ZIP."""
import csv
from decimal import Decimal
from io import StringIO
import json
from pathlib import Path
import sys
import tempfile

CHAPTER = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(CHAPTER.parent / "tests"))
from example_coverage import install, run, unpack


def recalculate(directory, python, rust):
    commands = [[sys.executable, "-B", "solve.py"], ["Rscript", "--vanilla", "solve.R"],
                [rust], [python, "-B", "python_rust.py"]]
    outputs = [run(directory, *command) for command in commands]
    assert len(set(outputs)) == 1, "Cross-language output mismatch"
    return outputs[0]


def change(directory, name, edits):
    path = directory / name
    content = path.read_text()
    for before, after in edits:
        assert before in content, before
        content = content.replace(before, after)
    path.write_text(content)


def check(directory):
    root = Path(directory)
    meta = json.loads((CHAPTER / "chapter.json").read_text())
    project = json.loads((CHAPTER / "examples/reader.json").read_text())
    folder = unpack(CHAPTER, meta, root / "examples", project)
    python, binary = install(folder, root, project["key"])
    assert recalculate(folder, python, binary) == (folder / "expected.tsv").read_text()
    change(folder, "inputs.csv", [("templates,1000", "templates,100"),
                                  ("unresolved_negatives,25", "unresolved_negatives,10"),
                                  ("selected_a,10", "selected_a,9")])
    change(folder, "draws.csv", [
        ("P01,D90,90,,plasma,ctDNA,not_collected,0", "P01,D90,90,90,plasma,ctDNA,below_quantification,1"),
        ("P04,D30,30,30,plasma,ctDNA,failed,0", "P04,D30,30,30,plasma,ctDNA,below_quantification,1")])
    output = recalculate(folder, python, binary)
    values = {(lab, case, key): value for lab, case, key, value in csv.reader(StringIO(output), delimiter="\t")}
    zero = Decimal("0.999") ** 100
    one = Decimal("0.1") * Decimal("0.999") ** 99
    assert values["1", "fictional_templates", "zero"] == f"{zero:.8f}"
    assert values["1", "fictional_templates", "at_least_two"] == f"{1 - zero - one:.8f}"
    assert values["2", "fictional_20x", "reads"] == "2000"
    assert values["2", "fictional_20x", "zero"] == f"{zero:.8f}"
    assert values["4", "fictional_P01", "scan_minus_detection_days"] == "120"
    assert values["5", "fictional_incomplete", "low_NPV"] == f"{Decimal(845)/875:.8f}"
    assert values["5", "fictional_incomplete", "NPV"] == "NA"
    assert values["6", "fictional_day_30", "positive"] == "3"
    assert values["6", "fictional_day_30", "evaluable"] == "8"
    assert values["8", "fictional_selected", "randomized"] == "19"
    assert values["8", "fictional_selected", "unassigned_in_pool"] == "5"
    print("PASS default and changed inputs across Python, R, Rust and Python + Rust")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temporary:
        check(temporary)
