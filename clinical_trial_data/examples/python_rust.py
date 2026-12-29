"""Read the extracted CSVs and send one batch to the named Rust function for each task."""
import argparse
import csv
import sqlite3
import sys
from pathlib import Path

try:
    import reviews_clinical as native
except ImportError as exc:
    raise SystemExit(
        "Build reviews_clinical in your virtual environment. From examples/rust/bindings "
        "run maturin develop --release --locked. See the practice README."
    ) from exc


def tables(names):
    batch = {}
    for name in names.split():
        layer = "raw" if name.startswith("RAW") else "adam" if name.startswith("AD") else "sdtm"
        path = Path("examples/scans.csv") if name == "scans" else Path("data", layer, name + ".csv")
        with path.open(encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream)
            if len(set(reader.fieldnames)) != len(reader.fieldnames):
                raise ValueError(f"Duplicate column in {path}")
            batch[name] = list(reader)
    return batch


def lesson_01():
    return native.consent(tables("DM DS"))


def lesson_02():
    return native.revision(tables("RAWLAB LB ADLB"))


def lesson_03():
    return native.incomplete_dates(tables("AE DM"))


def lesson_04():
    return native.dose_links(tables("EC EX"))


def lesson_05():
    return native.populations(tables("ADSL"))


def lesson_06():
    batch = tables("ADEX")
    batch["ADEX"] = [r for r in batch["ADEX"] if r["USUBJID"] == "LUMEN-301-001"]
    return native.exposure(batch)


def lesson_07():
    return native.remission(tables("DS RS"))


def lesson_08():
    return native.vendor(tables("RAWLAB"))


def lesson_09():
    return native.visit(tables("LB DM"))


def lesson_10():
    batch = tables("ADTTE")
    batch["ADTTE"] = [r for r in batch["ADTTE"] if r["PARAMCD"] == "OS" and r["ITTFL"] == "Y"]
    return native.event_steps(batch)


def lesson_11():
    return native.incidence(tables("ADSL ADAE"))


def lesson_12():
    return native.source_links(tables("ADLB LB"))


def lesson_13():
    batch = tables("ADLB")
    candidates = [r for r in batch["ADLB"] if r["AVISITN"] == "29" and r["AVAL"]]
    rows = native.rank_records({"ADLB": candidates})
    # Independent SQL check of every winning row, as in the original lesson.
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE visits (id TEXT, test TEXT, day INTEGER, seq INTEGER)")
        db.executemany("INSERT INTO visits VALUES (?, ?, ?, ?)", [
            (r["USUBJID"], r["PARAMCD"], r["ADY"], r["SRCSEQ"]) for r in candidates
        ])
        winners = db.execute("""
            SELECT id, test, seq FROM (
                SELECT *, ROW_NUMBER() OVER (
                    PARTITION BY id, test ORDER BY ABS(day - 29), day, seq
                ) AS rank FROM visits
            ) WHERE rank = 1 ORDER BY id, test
        """).fetchall()
        assert [(group, int(value)) for _, group, _, value, *_ in rows] == [
            (f"{sid} {test}", seq) for sid, test, seq in winners
        ]
    finally:
        db.close()
    return rows


def lesson_14():
    return native.marker_risk(tables("GF ADSL ADTTE"))


def lesson_15():
    batch = tables("ADTTE RS")
    for table in batch:
        batch[table] = [r for r in batch[table] if r["USUBJID"] == "LUMEN-301-001"]
    return native.clocks(batch)


def exercise_01():
    return native.assignments(tables("DM DS EX"))


def exercise_02():
    return native.study_days(tables("AE DM"))


def exercise_03():
    return native.audit_labs(tables("RAWLAB LB"))


def exercise_04():
    return native.baselines(tables("LB ADSL"))


def exercise_05():
    return native.changes(tables("ADLB LB"))


def exercise_06():
    return native.visit_ties(tables("ADLB"))


def exercise_07():
    return native.emergence(tables("AE ADSL ADAE"))


def exercise_08():
    return native.censoring(tables("DS DM SS EX PR CM LB VS RS ADTTE"))


def exercise_09():
    batch = tables("ADTTE")
    batch["ADTTE"] = [r for r in batch["ADTTE"] if r["PARAMCD"] == "OS" and r["ITTFL"] == "Y"]
    return native.day365(batch)


def exercise_10():
    return native.marker_deaths(tables("RAWBIO GF ADSL ADTTE"))


def worked():
    return native.rebuild(tables("RAWLAB DM DS EX GF SC SS VS PR CM RS LB ADSL ADLB ADTTE"))


def analysis():
    return native.summarize(tables("ADSL EX ADAE ADLB ADVS ADEX ADCM ADRS ADTTE GF scans"))


def day29():
    batch = tables("ADLB")
    batch["ADLB"] = [r for r in batch["ADLB"] if r["PARAMCD"] == "NEUT" and r["AVISITN"] == "29"]
    return native.day29(batch)


def operations():
    return native.operations(tables("DM ADSL ADTTE RAWVITAL VS"))


TASKS = {
    "lesson_01": lesson_01,
    "lesson_02": lesson_02,
    "lesson_03": lesson_03,
    "lesson_04": lesson_04,
    "lesson_05": lesson_05,
    "lesson_06": lesson_06,
    "lesson_07": lesson_07,
    "lesson_08": lesson_08,
    "lesson_09": lesson_09,
    "lesson_10": lesson_10,
    "lesson_11": lesson_11,
    "lesson_12": lesson_12,
    "lesson_13": lesson_13,
    "lesson_14": lesson_14,
    "lesson_15": lesson_15,
    "exercise_01": exercise_01,
    "exercise_02": exercise_02,
    "exercise_03": exercise_03,
    "exercise_04": exercise_04,
    "exercise_05": exercise_05,
    "exercise_06": exercise_06,
    "exercise_07": exercise_07,
    "exercise_08": exercise_08,
    "exercise_09": exercise_09,
    "exercise_10": exercise_10,
    "worked": worked,
    "analysis": analysis,
    "day29": day29,
    "operations": operations,
}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", help="Lesson, exercise or walkthrough IDs")
    selected = parser.parse_args().ids or TASKS
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(("id", "section", "group", "measure", "value", "display", "unit"))
    for task in selected:
        if task not in TASKS:
            parser.error("Use lesson_01 to lesson_15, exercise_01 to exercise_10, worked, analysis, day29 or operations.")
        for section, group, measure, value, label, unit, digits in TASKS[task]():
            display = (label or "NA") if value is None else f"{value:.{digits}f}"
            raw = label if value is None else int(value) if value.is_integer() else value
            writer.writerow((task, section, group, measure, raw, display, unit))
