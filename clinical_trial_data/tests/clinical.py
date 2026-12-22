"""Audit the synthetic LUMEN-301 safety and measurement analyses.

Run python tests/clinical.py with Python 3.10+ and Node on PATH.
Only the comparison side runs the live JavaScript. Python reconstructs the
decisions from the SDTM CSVs, without reading any analysis or summary files.
"""

import calendar
import csv
import json
import math
import subprocess
from bisect import bisect_right
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EPOCH = date(1960, 1, 1)
TARGETS = (8, 15, 29, 57, 85)
LIMITS = {"NEUT": (0.5, 1, 1.5, 2), "PLAT": (25, 50, 75, 150)}
BANDS = ("0", "1", "2", "3", "4", "Missing")
ARMS = ("Control", "Experimental", "All")


def number(day):
    return (day - EPOCH).days if day else None


def study_day(day, first):
    if not day or not first:
        return None
    return (day - first).days + int(day >= first)


def grade(code, value):
    """The illustrative low-count bands assign an exact threshold to the better grade."""
    return str(4 - bisect_right(LIMITS[code], value)) if value is not None else None


@dataclass
class Participant:
    arm: str | None
    start: date | None
    stop: date | None
    death: date | None
    follow_up: date
    rows: dict


def sources():
    records = defaultdict(lambda: defaultdict(list))
    for domain in ("DM", "DS", "EX", "AE", "LB", "VS"):
        path = ROOT / "data" / "sdtm" / f"{domain}.csv"
        with path.open(encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                records[r["USUBJID"]][domain].append(r)

    people, subjects = {}, []
    for uid, rows in records.items():
        dm, = rows["DM"]
        rand, = [r for r in rows["DS"] if r["DSDECOD"] == "RANDOMIZED"]
        death = date.fromisoformat(dm["DTHDTC"]) if dm["DTHDTC"] else None
        # In this trial RFPENDTC is the reconciled death or last contact.
        # Use it as a separate check on the engine's survival-status evidence.
        follow_up = date.fromisoformat(dm["RFPENDTC"])
        doses = set()
        arm = None
        for r in sorted(rows["EX"], key=lambda x: (x["EXSTDTC"], int(x["EXSEQ"]))):
            if float(r["EXDOSE"]) <= 0:
                continue
            arm = arm or r["EXTRT"]
            start = date.fromisoformat(r["EXSTDTC"])
            stop = date.fromisoformat(r["EXENDTC"] or r["EXSTDTC"])
            # Count distinct treated dates, including both ends. Gaps stay gaps.
            doses.update(start + timedelta(days=i) for i in range((stop - start).days + 1))
        first, last = min(doses, default=None), max(doses, default=None)
        people[uid] = Participant(arm, first, last, death, follow_up, rows)
        subjects.append([uid, dm["ARM"], arm, "Y", "Y" if doses else "N",
                         number(date.fromisoformat(rand["DSSTDTC"])), number(first), number(last),
                         number(death), len(doses)])
    return people, subjects


def events(people, settings):
    """Keep every AE segment. An uncertain date is imputed only for a qualifying onset."""
    records, qualifying = [], []
    for uid, person in people.items():
        first = person.start
        if first:
            limit = person.stop + timedelta(days=settings["aeDays"])
            if person.death:
                limit = min(limit, person.death)
        prior = defaultdict(list)
        for r in person.rows["AE"]:
            onset = r["AESTDTC"]
            if first and len(onset) == 10 and date.fromisoformat(onset) < first:
                if r["AEGRPID"] and r["AETOXGR"]:
                    prior[r["AEGRPID"]].append(int(r["AETOXGR"]))

        for r in person.rows["AE"]:
            onset, seq = r["AESTDTC"], int(r["AESEQ"])
            end = date.fromisoformat(r["AEENDTC"]) if r["AEENDTC"] else None
            linked = prior[r["AEGRPID"]]
            eligible = not linked or (settings["worsening"] and int(r["AETOXGR"]) > max(linked))
            when = date.fromisoformat(onset) if len(onset) == 10 else None
            flag = None
            if first and eligible:
                # Enumerate the actual days compatible with a reported month.
                # Death, a known earlier AE end and the risk window all constrain it.
                if len(onset) == 7 and settings["partial"] == "possible":
                    year, month = map(int, onset.split("-"))
                    days = (date(year, month, i) for i in range(1, calendar.monthrange(year, month)[1] + 1))
                    when = next((d for d in days if first <= d <= limit and (not end or d <= end)), None)
                if when and first <= when <= limit and (not end or when <= end):
                    flag = "Y"
                    qualifying.append((uid, seq, when, r))
            imputed = "D" if when and len(onset) == 7 else None
            records.append([uid, seq, onset, number(when), imputed, number(end),
                            study_day(when, first), flag, person.arm, "AE", seq, "AESTDTC"])
    return records, qualifying


def safety(people, qualifying, settings, category, arm):
    """Build a separate first-event clock for each term, group or severity filter."""
    field, target, minimum = category
    members = {u: p for u, p in people.items() if p.start and arm in ("All", p.arm)}
    episodes, first = [], {}
    for uid, seq, onset, r in qualifying:
        if uid not in members or int(r["AETOXGR"]) < minimum or (field and r[field] != target):
            continue
        episodes.append([uid, seq])
        first[uid] = min(first.get(uid, (onset, seq)), (onset, seq))

    times = []
    for uid, p in members.items():
        last = min(p.stop + timedelta(days=settings["aeDays"]), p.follow_up)
        stop, seq = first.get(uid, (last, None))
        if stop > last:
            raise AssertionError(f"{uid} first event after end of observation")
        times.append([uid, number(p.start), number(stop), (stop - p.start).days + 1, seq])
    years = sum(row[3] for row in times) / 365.25
    rate = len(first) * 100 / years if years else None
    return [len(first), len(members), years, rate], episodes, times


@dataclass
class Draw:
    seq: int
    when: date
    value: float | None
    day: int | None
    pre: bool
    target: int | None


def measurements(people, domain, settings):
    records, shifts = [], {}
    for uid, p in people.items():
        series = defaultdict(list)
        for r in p.rows[domain]:
            code = r[domain + "TESTCD"]
            # A clotted sample has no reported unit. Its test still belongs
            # to the study's standard count series and has no numeric result.
            unit = r[domain + "STRESU"] or ("10^9/L" if code in LIMITS else "")
            result = r[domain + "STRESN"]
            value = float(result) if result != "" else None
            when = date.fromisoformat(r[domain + "DTC"])
            day = study_day(when, p.start)
            pre = day is not None and (day < 0 or (day == 1 and r[domain + "TPT"] == "PREDOSE"))
            target = None
            if day is not None and not pre:
                nearest = min(TARGETS, key=lambda t: abs(day - t))
                if abs(day - nearest) <= settings["window"]:
                    target = nearest
            series[code, unit].append(Draw(int(r[domain + "SEQ"]), when, value, day, pre, target))

        for (code, unit), draws in series.items():
            numeric = [d for d in draws if d.value is not None]
            eligible = [d for d in numeric if d.pre and (settings["baseline"] != "prior" or d.day < 0)]
            choose = min if settings["baseline"] == "first" else max
            baseline = choose(eligible, key=lambda d: (d.when, d.seq), default=None)
            base = baseline.value if baseline else None
            post = [d for d in numeric if d.day is not None and not d.pre]

            winners = set()
            for target in TARGETS:
                candidates = [d for d in post if d.target == target]
                if candidates:
                    direction = 1 if settings["tie"] == "early" else -1
                    best = min(candidates, key=lambda d: (abs(d.day - target), direction * d.day, d.seq))
                    winners.add(best.seq)

            # All post-dose measurements can contribute to worst grade, even
            # outside the analysis windows. Equal grades use the earliest draw.
            if domain == "LB":
                worst = min(post, key=lambda d: (-int(grade(code, d.value)), d.when, d.seq), default=None)
                shifts[uid, code] = (grade(code, base) or "Missing",
                                     grade(code, worst.value) if worst else "Missing")
            for d in draws:
                chosen = d is baseline
                visit = 0 if chosen else d.target
                usable = d.day is not None and not d.pre and d.value is not None
                change = d.value - base if usable and base is not None else None
                pct = 100 * change / base if code != "TEMP" and change is not None and base != 0 else None
                row = [uid, d.seq, code, number(d.when), d.day, d.value, visit, "Y" if chosen else None,
                       base, change, pct, "Y" if chosen or d.seq in winners else None,
                       domain, domain + "STRESN"]
                if domain == "LB":
                    row += [grade(code, d.value), grade(code, base), "Y" if d is worst else None]
                records.append(row)
    return records, shifts


def shift_table(people, shifts, test, arm):
    # Each treated person contributes exactly once, including a person without
    # any laboratory measurements. Missing evidence must never become grade 0.
    cells = Counter(shifts.get((uid, test), ("Missing", "Missing"))
                    for uid, p in people.items() if p.start and arm in ("All", p.arm))
    table = []
    for before in BANDS:
        counts = [cells[before, after] for after in BANDS]
        table.append([before, *counts, sum(counts)])
    return table


# Collect observations only. Capture the actual shift table before it is
# formatted for the browser, with placeholder controls for its HTML layout.
LOADER = r"""
const fs = require('node:fs');
const {compute, Study} = require('./src/export.cjs');
const {settings, filters, arms} = JSON.parse(fs.readFileSync(0, 'utf8'));
const model = compute(settings), ad = model.adam;
const clinical = fs.readFileSync('src/clinical.js', 'utf8');
const renderShift = new Function('M', 'test', 'arm', `
  const pageMap={}, blank=()=>'', tag=blank, head=blank, combo=blank, box=blank, btn=x=>x;
  let grid;
  function table(headers, rows) {
    const value = x => Number(String(x).replace(/<[^>]*>/g, ''));
    grid = [headers.slice(1, -1), rows.map(([b,...cells]) => [b, ...cells.map(value)])];
  }
  ${clinical}
  shiftTest=test; shiftArm=arm; shiftPanel();
  return grid;`);
const out = {
  subjects: ad.ADSL.map(r => [r.USUBJID, r.TRT01P, r.TRT01A, r.ITTFL, r.SAFFL,
    r.RANDDT, r.TRTSDT, r.TRTEDT, r.DTHDT,
    Study.intervals(model.patients[r.USUBJID].analysis.ADEX || [])]),
  events: ad.ADAE.map(r => [r.USUBJID, r.AESEQ, r.AESTDTC, r.ASTDT, r.ASTDTF, r.AENDT,
    r.ASTDY, r.TRTEMFL, r.TRT01A, r.SRCDOM, r.SRCSEQ, r.SRCVAR]),
  shifts: [], safety: []
};
for (const name of ['LB', 'VS']) {
  out[name] = ad['AD' + name].map(r => [r.USUBJID, r.SRCSEQ, r.PARAMCD, r.ADT, r.ADY,
    r.AVAL, r.AVISITN, r.ABLFL, r.BASE, r.CHG, r.PCHG, r.ANL01FL, r.SRCDOM, r.SRCVAR,
    ...(name === 'LB' ? [r.ATOXGR, r.BTOXGR, r.WORSTFL] : [])]);
}
for (const test of ['NEUT','PLAT']) {
  for (const arm of arms) out.shifts.push(renderShift(model, test, arm));
}
for (const [field, value, minimum] of filters) {
  const summary = Study.safety(model, r => +r.AETOXGR >= minimum && (!field || r[field] === value));
  out.safety.push(arms.map(arm => {
    const s = summary[arm];
    return [[s.n, s.N, s.years, s.rate], s.rows.map(r => [r.USUBJID, r.AESEQ]),
      s.days.map(d => [d.id, d.start, d.end, d.days, d.first?.AESEQ ?? null])];
  }));
}
process.stdout.write(JSON.stringify(out));
"""


def compare(label, expected, actual):
    if expected == actual:
        return
    if len(expected) == len(actual) and all(
        x == y or (isinstance(x, float) and isinstance(y, (float, int))
                   and math.isclose(x, y, rel_tol=1e-12, abs_tol=1e-12))
        for x, y in zip(expected, actual)
    ):
        return
    raise AssertionError(f"{label} expected {expected}, found {actual}")


def check_rows(label, expected, actual, key_size=2):
    def index(rows):
        keyed = {tuple(r[:key_size]): r for r in rows}
        if len(keyed) != len(rows):
            raise AssertionError(f"{label} duplicate key")
        return keyed

    target, observed = index(expected), index(actual)
    if target.keys() != observed.keys():
        raise AssertionError(f"{label} differing keys {target.keys() ^ observed.keys()}")
    for key in target:
        compare(f"{label} {key}", target[key], observed[key])


def main():
    people, subjects = sources()
    filters = [(None, None, grade) for grade in range(1, 5)]
    filters += [("AESER", "Y", 1), ("AEREL", "RELATED", 1),
                ("AESER", "Y", 4), ("AEREL", "RELATED", 3)]
    for field in ("AEDECOD", "AEBODSYS", "AETOXGR"):
        categories = {r[field] for p in people.values() for r in p.rows["AE"]}
        filters.extend((field, v, 1) for v in sorted(categories))

    # Cross each set of controls separately. The safety extract is independent
    # of visit selection, efficacy follow-up cutoff and biomarker subgroup.
    labs = list(product(("latest", "prior", "first"), ("early", "late"), (3, 0, 1, 2, 5, 7)))
    risks = list(product((30, 0, 7, 14, 28, 60), ("possible", "exclude"), (True, False)))
    n_draws = n_events = n_tables = n_rates = n_times = 0
    for i, (baseline, tie, window) in enumerate(labs):
        days, partial, worsening = risks[i % len(risks)]
        settings = dict(baseline=baseline, tie=tie, window=window, aeDays=days,
                        partial=partial, worsening=worsening)
        if i >= len(risks):
            settings.update(cutoff="2025-06-28", marker="POSITIVE")
        request = dict(settings=settings, filters=filters, arms=ARMS)
        data = json.loads(subprocess.check_output(["node", "-e", LOADER], cwd=ROOT,
                                                  input=json.dumps(request), text=True))
        try:
            check_rows("ADSL and exposed days", subjects, data["subjects"], 1)
            labs_in_scope, shifts = measurements(people, "LB", settings)
            vital_signs, _ = measurements(people, "VS", settings)
            check_rows("ADLB", labs_in_scope, data["LB"])
            check_rows("ADVS", vital_signs, data["VS"])
            n_draws += len(labs_in_scope) + len(vital_signs)
            for (test, arm), (headers, observed) in zip(product(LIMITS, ARMS), data["shifts"], strict=True):
                compare(f"{test} shift columns", list(BANDS), headers)
                expected = shift_table(people, shifts, test, arm)
                check_rows(f"{test} shift {arm}", expected, observed, 1)
                n_tables += 1

            records, qualifying = events(people, settings)
            check_rows("ADAE", records, data["events"])
            n_events += len(records)
            for category, results in zip(filters, data["safety"], strict=True):
                for arm, (summary, rows, times) in zip(ARMS, results, strict=True):
                    expected, episodes, risk_time = safety(people, qualifying, settings, category, arm)
                    label = f"{arm} {category}"
                    check_rows(label + " episodes", episodes, rows)
                    check_rows(label + " time at risk", risk_time, times, 1)
                    compare(label + " n, N, person-years, rate", expected, summary)
                    n_rates += 1
                    n_times += len(times)
        except AssertionError as e:
            raise AssertionError(f"{settings}: {e}") from e

    print(f"{len(labs)} lab and {len(risks)} distinct safety scenarios. "
          f"{n_draws:,} measurements, {n_events:,} event rows, {n_tables:,} shift tables, "
          f"{n_rates:,} incidence summaries and {n_times:,} person-time records agree.")


if __name__ == "__main__":
    main()
