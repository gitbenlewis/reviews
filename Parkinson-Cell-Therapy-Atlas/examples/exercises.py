"""Reproduce the eight atlas exercises from the included public summaries."""
import csv
from pathlib import Path


def rows(name: str) -> dict[str, dict]:
    with Path(__file__).with_name(name + ".csv").open(encoding="utf-8", newline="") as source:
        return {r["id"]: r for r in csv.DictReader(source)}


outcomes = rows("outcomes")
studies = rows("studies")
decisions = rows("decisions")
value = {k: float(r["value"]) for k, r in outcomes.items()}

# E01. Retain the medication state. These are overlapping analyses.
n = int(value["ky_eval"])
for state in ("off", "on"):
    key = "ky_" + state
    assert int(outcomes[key]["denominator"]) == n
    print(f"E01 {state.upper()} {value[key]:.0f}/{n} = {100*value[key]/n:.1f}%")

# E02. Figure 1 of the extension poster says every entrant was in exPDite.
assert studies["expdite"]["cohort"] == studies["extension"]["cohort"]
overlap = value["br_ext"]
unique = value["br_graft"] + value["br_ext"] - overlap
print(f"E02 {unique:.0f} unique recipients")

# E03. One study, one cohort, one unit. Do not replace published changes with
# differences of rounded visit means for cohorts where they disagree.
hours = value["br_thi"] - value["br_thi0"]
assert round(hours, 1) == value["br_dhi"]
print(f"E03 {hours:+.1f} hours/day at month 18")

# E04. Follow-up minus baseline, keeping PET and examinations separate.
print(f"E04 OFF {value['ky_off_pts']:.1f} points, ON {value['ky_on_pts']:.1f} points, "
      f"PET {value['ky_pet']:+.1f}%")

# E05. Keep the affected person count and the event count separate.
print(f"E05 ASPIRO {value['asp_sae']:.0f} events in {value['asp_people']:.0f} person, "
      f"STEM-PD {value['st_end']:.0f}/{value['st_graft']:.0f} at month 12")

# E06. Relative change of reported rounded means versus the published summary.
change = 100 * (value["ky_ki1"] - value["ky_ki0"]) / value["ky_ki0"]
print(f"E06 {change:.3f}% from rounded means, {value['ky_pet']:.1f}% reported")

# E07. Pilot lines are grouped within donors. No patient outcome is inferred.
print(f"E07 {value['qc_lines']:.0f} lines from {value['qc_donors']:.0f} donors")

# E08. Preserve calendar units and do not treat a planned visit as a result.
print("E08 " + " | ".join([decisions["japan"]["term"], studies["japanpm"]["window"],
                           studies["inspire"]["window"], studies["expdite2"]["window"]]))
