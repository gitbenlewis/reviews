"""Reconstruct LUMEN-301 time-to-event records from the SDTM CSVs.

Run with Python 3.10+ and Node on PATH, using python tests/endpoints.py.
Only the comparison side calls the JavaScript engine. The Python calculation
uses calendar dates, independent source selection and the written study rules.
This tests agreement with a teaching analysis plan, not regulatory fitness.
"""

import csv
import json
import subprocess
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EPOCH = date(1960, 1, 1)
DAY = timedelta(days=1)
ENDPOINTS = ("OS", "EFS", "RFS", "DOR")


@dataclass(frozen=True)
class Evidence:
    when: date
    domain: str
    variable: str
    seq: int | None
    response: str = ""


@dataclass
class History:
    randomization: Evidence
    death: Evidence | None
    reviews: list[Evidence]
    contacts: list[Evidence]
    other_alive: list[Evidence]
    transplants: list[Evidence]
    new_therapy: list[Evidence]


def histories():
    """Index observations by participant, retaining the contributing SDTM row."""
    by_id = defaultdict(lambda: defaultdict(list))
    for domain in ("DM", "DS", "SS", "LB", "VS", "EX", "CM", "PR", "RS"):
        with (ROOT / "data" / "sdtm" / f"{domain}.csv").open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                by_id[row["USUBJID"]][domain].append(row)
    return {subject: history(rows) for subject, rows in by_id.items()}


def history(rows):
    def dated(domain, field, keep=lambda row: True):
        return [
            Evidence(date.fromisoformat(r[field]), domain, field, int(r[domain + "SEQ"]),
                     r.get("RSSTRESC", ""))
            for r in rows[domain] if r[field] and keep(r)
        ]

    rand, = dated("DS", "DSSTDTC", lambda r: r["DSDECOD"] == "RANDOMIZED")
    dm, = rows["DM"]
    death = Evidence(date.fromisoformat(dm["DTHDTC"]), "DM", "DTHDTC", None) if dm["DTHDTC"] else None
    deaths = dated("DS", "DSSTDTC", lambda r: r["DSDECOD"] == "DEATH")
    if [r.when for r in deaths] != ([death.when] if death else []):
        raise ValueError(f"Reconcile death dates for {dm['USUBJID']} before using them")
    reviews = sorted(dated("RS", "RSDTC", lambda r: r["RSTESTCD"] == "OVRLRESP"),
                     key=lambda x: (x.when, x.seq))
    contacts = dated("SS", "SSDTC", lambda r: r["SSSTRESC"] == "ALIVE")
    # Other contemporaneous evidence can be later than a formal survival call.
    # The string "0" is an observed value. Blank, unperformed tests are excluded.
    other = dated("LB", "LBDTC", lambda r: r["LBSTRESN"] != "")
    other += dated("VS", "VSDTC", lambda r: r["VSSTRESN"] != "")
    other += dated("EX", "EXSTDTC") + dated("EX", "EXENDTC")
    other += dated("PR", "PRSTDTC") + dated("CM", "CMSTDTC")
    transplants = dated("PR", "PRSTDTC", lambda r: r["PRTRT"] == "STEM CELL TRANSPLANT")
    therapy = dated("CM", "CMSTDTC", lambda r: r["CMCAT"] == "SUBSEQUENT THERAPY")
    return History(rand, death, reviews, contacts, other, transplants, therapy)


def expected(h, endpoint, p):
    """Return dates, event flag, reason and source pointer, or None if ineligible."""
    rand = h.randomization.when
    landmark = rand + 59 * DAY  # Randomization is trial day 1.
    cutoff = date.fromisoformat(p["cutoff"])
    if rand > cutoff:
        return None

    # Alternative rules stop before an intercurrent event, never on its date.
    # A ceiling on usable evidence is not automatically a censoring date.
    limits = [(cutoff, "")]
    if p["therapy"] == "censor":
        limits.extend((x.when - DAY, "subsequent therapy") for x in h.new_therapy)
    if p["transplant"] == "censor":
        limits.extend((x.when - DAY, "transplant") for x in h.transplants)
    end, reason = min(limits, key=lambda x: x[0])

    allowed = {"CR"} if p["response"] == "strict" or endpoint == "DOR" else {"CR", "CRh", "CRi"}
    assessments = [x for x in h.reviews if rand <= x.when <= end and x.response not in ("", "NE")]
    # EFS tests success by day 60. A later CR can still start a duration clock.
    qualifies_until = min(landmark, end) if endpoint == "EFS" else end
    remission = next((x for x in assessments if x.when <= qualifies_until and x.response in allowed), None)
    if endpoint in ("RFS", "DOR") and remission is None:
        return None
    origin = remission if endpoint in ("RFS", "DOR") else h.randomization
    start = origin.when

    def row(when, censored, label, source, field=None):
        # SRCSEQ is absent for one-row DM. For induction failure the evidence
        # is an assessment result, even when the assigned event date is earlier.
        return [(start - EPOCH).days, (when - EPOCH).days, (when - start).days + 1,
                int(censored), label, source.domain, field or source.variable, source.seq]

    if endpoint == "EFS" and remission is None:
        # All tested cutoffs permit full induction follow-up. In this trial every
        # alternative intervention limit occurs after the induction landmark.
        if end < landmark:
            raise ValueError("Specify a pending-induction rule before testing earlier cutoffs")
        if h.death and h.death.when <= landmark:
            when = rand if p["failure"] == "origin" else h.death.when
            return row(when, False, "Death before remission", h.death)
        induction = [x for x in assessments if x.when <= landmark]
        if not induction:
            # Alive at the landmark with no adequate assessment. A later death
            # contributes to OS without changing this day-1 EFS censor.
            return row(rand, True, "No evaluable response", h.randomization)
        when = rand if p["failure"] == "origin" else landmark
        return row(when, False, "Induction failure", induction[-1], "RSSTRESC")

    # A recorded inadequate post-remission review (NE) triggers the optional
    # stop rule. Detecting unrecorded visits would also need a visit schedule.
    if endpoint != "OS" and p["gap"] == "stop":
        gap = next((r for r in h.reviews
                    if remission.when < r.when <= end and r.response == "NE"), None)
        if gap:
            end, reason = gap.when - DAY, "missed assessment"

    # Hematologic relapse wins a same-date tie with death. OS ignores relapse.
    events = []
    if endpoint != "OS":
        events = [r for r in assessments if remission.when < r.when <= end and r.response == "RELAPSE"]
    if h.death and start <= h.death.when <= end:
        events.append(h.death)
    if events:
        event = min(events, key=lambda r: r.when)
        return row(event.when, False, "Death" if event.domain == "DM" else "Hematologic relapse", event)

    # The order below resolves same-day provenance ties. Retain the eligible
    # observation that actually determines the date so the learner can audit it.
    candidates = [origin]
    if endpoint == "EFS":
        candidates.append(remission)
    use_review = endpoint != "OS" and (
        reason == "missed assessment" or p["censor"] == "assessment" or
        (p["censor"] == "standard" and endpoint in ("EFS", "DOR"))
    )
    if use_review:
        label = "Last adequate assessment"
        candidates += assessments
    elif p["censor"] == "contact":
        label = "Last contact or origin"
        candidates += h.contacts
    else:
        label = "Last known alive"
        candidates += h.contacts + h.other_alive + assessments
    chosen = max((x for x in candidates if start <= x.when <= end), key=lambda r: r.when)
    return row(chosen.when, True, label + (" before " + reason if reason else ""), chosen)


def scenarios():
    # Cycle the cutoffs across the full rule grid. Include the primary settings,
    # first mature landmark, final extract and both sides of participant 001's death.
    cutoffs = ["2025-06-28", "2025-09-10", "2026-06-30", "2026-09-30",
               "2026-02-04", "2026-02-05", "2025-07-01"]
    options = {
        "response": ("broad", "strict"), "transplant": ("censor", "follow"),
        "therapy": ("censor", "follow"), "gap": ("keep", "stop"),
        "censor": ("standard", "assessment", "contact"), "failure": ("landmark", "origin")
    }
    return [dict(zip(options, values), cutoff=cutoffs[i % len(cutoffs)])
            for i, values in enumerate(product(*options.values()))]


def main():
    patients = histories()
    settings = scenarios()
    # Request only engine results. Python independently constructs every input
    # from the exported tabulations, with no use of ADaM files or fitted curves.
    loader = """
const {compute} = require('./src/export.cjs');
const settings = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
for (const p of settings) {
  const rows = compute(p).adam.ADTTE;
  console.log(JSON.stringify(rows.map(r => [r.USUBJID, r.PARAMCD, r.STARTDT, r.ADT,
    r.AVAL, r.CNSR, r.EVNTDESC, r.SRCDOM, r.SRCVAR, r.SRCSEQ])));
}
"""
    output = subprocess.check_output(["node", "-e", loader], cwd=ROOT,
                                     input=json.dumps(settings), text=True)
    checks = exclusions = 0
    for p, line in zip(settings, output.splitlines(), strict=True):
        records = json.loads(line)
        actual = {(subject, ep): fields for subject, ep, *fields in records}
        if len(actual) != len(records):
            raise AssertionError(f"Duplicate participant and endpoint pair under {p}")
        for subject, h in patients.items():
            for ep in ENDPOINTS:
                forecast = expected(h, ep, p)
                observed = actual.pop((subject, ep), None)
                checks += 1
                exclusions += int(forecast is None)
                if forecast != observed:
                    raise AssertionError(f"{subject} {ep} {p} expected {forecast}, found {observed}")
        if actual:
            raise AssertionError(f"Unexpected participants or endpoints under {p}: {list(actual)}")
    print(f"{len(settings)} rule combinations, {checks:,} participant-endpoint checks, "
          f"{exclusions:,} expected exclusions. Dates, durations, flags, reasons and sources agree.")


if __name__ == "__main__":
    main()
