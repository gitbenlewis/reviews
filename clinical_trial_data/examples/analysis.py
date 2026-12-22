"""Analyze the synthetic course extracts. Run from the project root with pandas.

These examples reproduce the default settings. A changed in-browser scenario
must be exported separately before you compare values. No internet is used.
"""
from pathlib import Path

import pandas as pd

ROOT = Path("data")
KEY = ["STUDYID", "USUBJID"]


def load(name):
    folder = "adam" if name.startswith("AD") else "sdtm"
    return pd.read_csv(ROOT / folder / f"{name}.csv", keep_default_na=False, na_values=[""])


# ADSL | Membership and assignment discrepancies
adsl = load("ADSL")
assert not adsl[KEY].isna().any().any() and not adsl.duplicated(KEY).any()
dosed = load("EX").query("EXDOSE > 0").sort_values(KEY + ["EXSTDTC", "EXSEQ"])
first = dosed.drop_duplicates(KEY)[KEY + ["EXTRT"]]
subjects = adsl.merge(first, how="left", on=KEY, validate="one_to_one")
assert subjects.SAFFL.eq("Y").equals(subjects.EXTRT.notna())
assert subjects.TRT01A.fillna("None").equals(subjects.EXTRT.fillna("None"))
print("Randomized and treated", adsl.groupby(["TRT01P", "SAFFL"]).size())
wrong_kit = subjects.loc[subjects.SAFFL.eq("Y") & subjects.TRT01P.ne(subjects.TRT01A)]
print("Investigate actual arm", wrong_kit[KEY + ["TRT01P", "TRT01A"]])

# ADAE | Episode-level and one-person-per-term summaries
ae = load("ADAE")
emergent = ae.loc[ae.TRTEMFL.eq("Y")].copy()
safety = adsl.loc[adsl.SAFFL.eq("Y")]
denom = safety.groupby("TRT01A").USUBJID.nunique().rename("treated")
counts = emergent.groupby(["TRT01A", "AEDECOD"]).agg(
    episodes=("AESEQ", "size"), participants=("USUBJID", "nunique")
).join(denom, on="TRT01A")
counts["pct"] = counts.participants / counts.treated * 100
print(counts.round(2))
# For a given term, include people with no event in the denominator.
assert (counts.participants <= counts.treated).all()
assert set(emergent.USUBJID) <= set(safety.USUBJID)

# ADLB | A subject-level shift table that preserves missing observations
lb = load("ADLB").query("PARAMCD == 'NEUT'")
base = lb.loc[lb.ABLFL.eq("Y"), KEY + ["BTOXGR"]]
worst = lb.loc[lb.WORSTFL.eq("Y"), KEY + ["ATOXGR"]]
shift = (safety[KEY].merge(base, "left", on=KEY, validate="one_to_one")
         .merge(worst, "left", on=KEY, validate="one_to_one"))
bands = shift[["BTOXGR", "ATOXGR"]].astype("Int64").astype("string").fillna("Missing")
print(pd.crosstab(bands.BTOXGR, bands.ATOXGR))
# A measured zero is a valid baseline. Percent change is undefined.
assert lb.loc[lb.BASE.eq(0), "PCHG"].isna().all()

# ADVS | Windowed weight change by actual treatment
vs = load("ADVS")
# A Celsius temperature has no meaningful ratio to zero. Use absolute change.
assert vs.loc[vs.PARAMCD.eq("TEMP"), "PCHG"].isna().all()
weight = vs.query("PARAMCD == 'WEIGHT' and AVISITN == 29 and ANL01FL == 'Y' and SAFFL == 'Y'")
assert not weight.duplicated(KEY).any()
print(weight.groupby("TRT01A").CHG.agg(["count", "mean", "std"]))

# ADEX | Union overlapping exposure intervals before summing days
ex = load("ADEX").sort_values(KEY + ["ADT", "AENDT"]).copy()
assert (ex.AENDT >= ex.ADT).all()
ex["running_end"] = ex.groupby(KEY).AENDT.cummax()
prior_end = ex.groupby(KEY).running_end.shift()
eligible_start = pd.concat([ex.ADT, prior_end + 1], axis=1).max(axis=1)
ex["additional_days"] = (ex.AENDT - eligible_start + 1).clip(lower=0)
duration = ex.groupby(KEY, as_index=False).additional_days.sum()
duration = duration.merge(safety[KEY + ["TRT01A"]], on=KEY, validate="one_to_one")
print(duration.groupby("TRT01A").additional_days.agg(["count", "median", "mean"]))

# ADCM | Keep participant-level and course-level counts separate
cm = load("ADCM").loc[lambda x: x.SAFFL.eq("Y")]
on_treatment = cm.loc[cm.ONTRTFL.eq("Y")]
print(on_treatment.groupby(["TRT01A", "CMCAT"]).agg(
    people=("USUBJID", "nunique"), courses=("CMSEQ", "size")
))

# ADRS | Two day-60 rates with a common randomized denominator
rs = load("ADRS")
flags = rs.loc[rs.PARAMCD.isin(["RESP", "CR"]) & rs.ITTFL.eq("Y")]
wide = flags.pivot(index=KEY, columns="PARAMCD", values="AVALC").reset_index()
analysis = adsl.query("ITTFL == 'Y'")[KEY + ["TRT01P"]].merge(
    wide, how="left", on=KEY, validate="one_to_one"
)
assert analysis[["RESP", "CR"]].isin(["Y", "N"]).all().all()
assert analysis.loc[analysis.CR.eq("Y"), "RESP"].eq("Y").all()
for param in ["RESP", "CR"]:
    print(param, analysis[param].eq("Y").groupby(analysis.TRT01P).agg(["sum", "size", "mean"]))

# ADTTE | Kaplan-Meier steps including simultaneous events and censors
tte = load("ADTTE")
assert not tte.duplicated(KEY + ["PARAMCD"]).any()
assert tte.CNSR.isin([0, 1]).all()
assert tte.AVAL.eq(tte.ADT - tte.STARTDT + 1).all()


def km_steps(rows):
    """Right-censored, unweighted data with no delayed entry."""
    steps = (rows.assign(event=1 - rows.CNSR).groupby("AVAL")
             .agg(exits=("event", "size"), events=("event", "sum")))
    steps["risk"] = len(rows) - steps.exits.cumsum().shift(fill_value=0)
    steps["survival"] = (1 - steps.events / steps.risk).cumprod()
    return steps


for (endpoint, arm), group in tte.groupby(["PARAMCD", "TRT01P"]):
    curve = km_steps(group)
    crossings = curve.index[curve.survival <= 0.5 + 1e-14]
    median = int(crossings[0]) if len(crossings) else "not reached"
    print(endpoint, arm, "n", len(group), "median days", median)

# Biomarkers | Trace FLT3-ITD into overall survival without excluding no-calls
gf = load("GF").query("GFSYM == 'FLT3'")[KEY + ["GFSTRESC"]]
os = tte.query("PARAMCD == 'OS'").merge(
    adsl[KEY + ["FLT3"]], how="left", on=KEY, validate="one_to_one"
).merge(gf, how="left", on=KEY, validate="one_to_one")
assert os.GFSTRESC.fillna("UNKNOWN").equals(os.FLT3)
for (status, arm), group in os.groupby(["FLT3", "TRT01P"]):
    steps = km_steps(group)
    day365 = steps.loc[steps.index <= 365, "survival"]
    survival = (day365.iloc[-1] if not day365.empty else 1.0) if group.AVAL.max() >= 365 else None
    print(status, arm, "n", len(group), "S(365)", survival)

# ORR | Separate fictional solid-tumor panel, current sum 42 mm, through day 180
scans = pd.DataFrame({
    "day57": ["PR", "CR", "PR", "SD", "PD", "NE"],
    "day113": ["PD", "CR", "PR", "PR", None, "NE"],
}, index=["S01", "S02", "S03", "S04", "S05", "S06"])
response = scans.isin(["CR", "PR"])
evaluable = scans.isin(["CR", "PR", "SD", "PD"]).any(axis=1)
for rule, flag in [("both", response.all(axis=1)), ("either", response.any(axis=1))]:
    print(rule, "all", flag.mean(), "evaluable only", flag[evaluable].mean())
