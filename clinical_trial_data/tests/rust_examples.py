"""Exercise both CSV paths from the course root or an extracted ZIP with the local wheel installed."""
import csv
from fractions import Fraction
import importlib.machinery
import io
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import reviews_clinical as native

ROOT = Path.cwd() if Path("examples/rust/Cargo.toml").exists() else Path(__file__).resolve().parents[1]
ONE = "LUMEN-301-001"


def read(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def build():
    run = subprocess.run(
        ["cargo", "build", "--locked", "--manifest-path", "examples/rust/Cargo.toml", "--message-format=json"],
        cwd=ROOT, check=True, stdout=subprocess.PIPE, text=True,
    )
    return next(row["executable"] for row in map(json.loads, run.stdout.splitlines())
                if row.get("executable") and row["target"]["name"] == "clinical-lab")


def compare(commands, *ids, root=ROOT, error=None):
    answers = []
    for command in commands:
        r = subprocess.run([*command, *ids], cwd=root, text=True, capture_output=True)
        if error:
            assert r.returncode and error in r.stderr, (command, r.stderr)
            continue
        assert r.returncode == 0, (command, r.stderr)
        data = list(csv.DictReader(io.StringIO(r.stdout)))
        assert data and list(data[0]) == ["id", "section", "group", "measure", "value", "display", "unit"]
        answers.append(data)
    if error:
        return
    assert answers[0] == answers[1], "Standalone and extension outputs differ"
    rows = {}
    for r in answers[0]:
        task = r["section"] if r["id"] == "analysis" else r["id"]
        key = (task, r["group"], r["measure"])
        assert key not in rows, key
        assert r["display"] == "NA" if not r["value"] else r["display"]
        rows[key] = r
    if ids:
        assert {r["id"] for r in answers[0]} == set(ids)
    return rows


def check(rows, task, group, field, expected, display=None, unit=None):
    row = rows[task, group, field]
    if isinstance(expected, float):
        assert math.isclose(float(row["value"]), expected, abs_tol=1e-10, rel_tol=1e-10), row
    else:
        assert row["value"] == str(expected), row
    if display is not None:
        assert row["display"] == display, row
    if unit is not None:
        assert row["unit"] == unit, row


def references(rows):
    # The original lesson and interview outputs are independent of the extension.
    lesson = lambda n, *args: check(rows, f"lesson_{n:02}", *args)
    exercise = lambda n, *args: check(rows, f"exercise_{n:02}", *args)
    lesson(1, "Trial", "earliest consent", "2024-12-22")
    lesson(2, ONE, "BASE", 1.32, "1.32", "10^9/L")
    lesson(3, "LUMEN-301-009 AE 1", "AESTDY", "", "NA", "day")
    lesson(4, "N", "left only", 14)
    lesson(5, "Control", "Experimental", 1)
    lesson(6, ONE, "exposed", 9 + 16 + 28, "53", "days")
    lesson(6, ONE, "unexposed", 3)
    lesson(7, "All", "remission", 85)
    lesson(7, "All", "strict CR", 75)
    lesson(8, "LAB-006-01", "RESULT", "<100")
    lesson(8, "LAB-006-01", "LBSTRESN", "", "NA")
    lesson(8, "LAB-006-07", "LBSTAT", "NOT DONE")
    lesson(9, ONE, "selected sequence", 11)
    lesson(9, ONE, "CHG", 0.80 - 1.32, "-0.52", "10^9/L")
    lesson(9, ONE, "PCHG", 100 * (0.80 - 1.32) / 1.32, "-39.39", "%")
    lesson(10, "Control day 9", "survival", 59 / 60, "0.983333", "probability")
    lesson(10, "Control", "median", 427)
    lesson(10, "Experimental", "median", "", "NA")
    lesson(11, "Experimental", "people", 17)
    lesson(11, "Experimental", "episodes", 18)
    lesson(11, "Experimental", "percent", 100 * 17 / 60, "28.3", "%")
    lesson(12, "Deliberate finding", "SRCSEQ", -1)
    lesson(12, "Original", "unresolved", 0)
    winners = {f'{r["USUBJID"]} {r["PARAMCD"]}': r["SRCSEQ"] for r in read("data/adam/ADLB.csv")
               if r["AVISITN"] == "29" and r["AVAL"] and r["ANL01FL"] == "Y"}
    assert {g: r["value"] for (k, g, m), r in rows.items() if k == "lesson_13" and m == "SRCSEQ"} == winners
    lesson(14, "Experimental", "multiplier", 11 / 12, "0.916667")
    for endpoint, n in zip(("OS", "EFS", "RFS", "DOR"), (401, 253, 225, 197)):
        lesson(15, endpoint, "AVAL", n, str(n), "days")
    exercise(1, "All", "randomized", 120)
    exercise(1, "All", "treated", 117)
    exercise(1, "All", "different arm", "LUMEN-301-003")
    exercise(2, "All", "incomplete onset", 5)
    exercise(2, "All", "complete onset without reference", 1)
    exercise(2, ONE, "onset 1", -5)
    exercise(2, ONE, "onset 2", 1)
    exercise(3, "All", "no exact value", 4)
    exercise(3, "LAB-001-06", "revised result", 1320 / 1000)
    exercise(4, "Treated", "missing", "LUMEN-301-006 LUMEN-301-007")
    exercise(5, "All", "changes", 1974)
    exercise(5, "All", "percentages", 1950)
    exercise(5, "All", "zero baseline changes", 24)
    exercise(6, "All", "changed", 1)
    exercise(6, ONE, "early day", 28)
    exercise(6, ONE, "late day", 30)
    exercise(7, "Control", "events", 104)
    exercise(7, "Control", "people", 46)
    exercise(7, "Experimental", "events", 122)
    exercise(7, "Experimental", "people", 49)
    exercise(8, "All", "events", 54)
    exercise(8, "All", "censors", 66)
    exercise(8, "All", "shortened", 20)
    for arm, n, d, rate, risk, total, shown in [
        ("Control", 54, 29, Fraction(9532512, 15531385), 34, -0.22, "-0.0041"),
        ("Experimental", 55, 25, Fraction(30562, 44935), 37, 2.63, "0.0478"),
    ]:
        exercise(9, arm, "survival", float(rate), f"{float(rate):.6f}", "probability")
        exercise(9, arm, "at risk", risk)
        for task in ("worked", "day29"):
            check(rows, task, arm, "measured changes", n)
            check(rows, task, arm, "mean change", total / n, shown, "10^9/L")
        check(rows, "worked", arm, "deaths", d)
    for group, n, d in [("Control NEGATIVE", 41, 20), ("Control POSITIVE", 16, 8), ("Control UNKNOWN", 3, 1),
                        ("Experimental NEGATIVE", 36, 16), ("Experimental POSITIVE", 23, 9), ("Experimental UNKNOWN", 1, 0)]:
        exercise(10, group, "people", n)
        exercise(10, group, "deaths", d)

    assert {r["section"] for r in rows.values() if r["id"] == "worked"} == {
        "1 Transfer", "2 LB", "3 ADSL", "4 ADLB", "5 OS", "6 Reconciliation"}
    check(rows, "ADSL", "LUMEN-301-003", "TRT01A", "Experimental")
    check(rows, "ADAE", "Experimental / Upper digestive symptoms", "participants", 17)
    check(rows, "ADLB", "baseline Missing", "worst Missing", 1)
    check(rows, "ADVS", "Control", "sample SD", 0.6740400331804992, "0.674040", "kg")
    check(rows, "ADEX", "Experimental", "median", 56, "56.0", "days")
    check(rows, "ADCM", "Control / SUPPORTIVE CARE", "courses", 59)
    check(rows, "ADRS", "RESP Experimental", "rate", 45 / 60)
    check(rows, "ADTTE", "OS Experimental", "median", "", "NA", "days")
    check(rows, "Biomarkers", "POSITIVE Experimental", "S(365)", 0.7211870255348517)
    check(rows, "ORR", "both", "all", 2 / 6)
    check(rows, "ORR", "either", "evaluable", 4 / 5)
    for name, n in (("at risk", 55), ("events", 1), ("censored", 1), ("remaining", 53)):
        check(rows, "operations", "Control day 118", name, n)
    check(rows, "operations", "Control day 118", "multiplier", 54 / 55, "0.981818")
    # R survival::survdiff(rho = 0) and coxph(ties = "breslow") on the original ITT OS rows.
    check(rows, "operations", "Log-rank", "chi-square", 1.1018729303395325)
    check(rows, "operations", "Log-rank", "p", 0.2938554415366627)
    for name, x in [("HR", 0.751788321989224), ("lower 95%", 0.4401476505664274), ("upper 95%", 1.2840820128246371)]:
        check(rows, "operations", "Experimental vs Control", name, x)


def write(root, file, rows):
    with (root / file).open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)


def changed_inputs(commands):
    with tempfile.TemporaryDirectory() as temp:
        copy = Path(temp)
        for layer in ("adam", "sdtm", "raw"):
            shutil.copytree(ROOT / "data" / layer, copy / "data" / layer)
        (copy / "examples").mkdir()
        shutil.copyfile(ROOT / "examples/scans.csv", copy / "examples/scans.csv")
        lb = read("data/sdtm/LB.csv")
        next(r for r in lb if r["USUBJID"] == ONE and r["LBSEQ"] == "11")["LBSTRESN"] = "1.0"
        write(copy, "data/sdtm/LB.csv", lb)
        changed = compare(commands, "lesson_09", root=copy)
        check(changed, "lesson_09", ONE, "CHG", 1 - 1.32, "-0.32")
        compare(commands, "worked", root=copy, error="LBSTRESN")
        tte = read("data/adam/ADTTE.csv")
        censor = next(r for r in tte if r["PARAMCD"] == "OS" and r["TRT01P"] == "Control"
                      and r["AVAL"] == "118" and r["CNSR"] == "1")
        censor["AVAL"] = "117"
        write(copy, "data/adam/ADTTE.csv", tte)
        shifted = compare(commands, "operations", root=copy)
        check(shifted, "operations", "Control day 118", "at risk", 54)
        check(shifted, "operations", "Control day 118", "multiplier", 53 / 54)
        censor["CNSR"] = "2"
        write(copy, "data/adam/ADTTE.csv", tte)
        compare(commands, "exercise_09", root=copy, error="CNSR")
        adsl = read("data/adam/ADSL.csv")
        write(copy, "data/adam/ADSL.csv", adsl + [adsl[0]])
        compare(commands, "lesson_05", root=copy, error="Duplicate USUBJID")
        raw = read("data/raw/RAWLAB.csv")
        write(copy, "data/raw/RAWLAB.csv", raw + [dict(raw[0], RESULT="123")])
        compare(commands, "worked", root=copy, error="Conflicting final laboratory revision")


if __name__ == "__main__":
    module = sys.modules[native.day29.__module__]
    assert any(module.__file__.endswith(s) for s in importlib.machinery.EXTENSION_SUFFIXES)
    commands = [[build()], [sys.executable, "-B", str(ROOT / "examples/python_rust.py")]]
    output = compare(commands)
    references(output)
    compare(commands, "lesson_01", "exercise_01")
    compare(commands, "exercise_99", error="lesson_01")
    changed_inputs(commands)
    try:
        native.day29({"ADLB": [{"USUBJID": ONE}]})
    except ValueError as e:
        assert "lacks" in str(e)
    else:
        raise AssertionError("Malformed extension input accepted")
    print(f"{len(output)} identical readings across {len({r['id'] for r in output.values()})} commands. "
          "Reference values, missing states, altered inputs and errors passed.")
