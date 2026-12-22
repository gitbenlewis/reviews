# 1. Read the fictional LUMEN-301 transfer
"""Run from the project root with Python 3.10+ and pandas.

This tutorial rebuilds selected tables in memory. It reads the exported ADaM
CSVs only at the end, to check the calculations against the offline application.
"""

from pathlib import Path

import pandas as pd

DATA = Path("data")
KEY = ["STUDYID", "USUBJID"]
EPOCH = pd.Timestamp("1960-01-01")
CUTOFF = (pd.Timestamp("2026-06-30") - EPOCH).days


def read(layer, table):
    # Blank fields denote missing values here. Preserve vendor strings like "<100".
    strings = dict.fromkeys(["ID", "ROWID", "USUBJID", "RESULT", "LBORRES", "LBSTRESC"], "string")
    return pd.read_csv(DATA / layer / f"{table}.csv", dtype=strings,
                       keep_default_na=False, na_values=[""])


def days(series):
    """Convert complete ISO dates to numeric ADaM dates in this study."""
    return (pd.to_datetime(series, format="%Y-%m-%d") - EPOCH).dt.days.astype("Int64")


dm = read("sdtm", "DM")
ds = read("sdtm", "DS")
ex = read("sdtm", "EX")
vendor = read("raw", "RAWLAB")

# 2. Resolve revisions and reshape the laboratory transfer into LB
# A new revision for one analyte must not replace another test on that accession.
accession = ["ID", "ACCESSION", "ANALYTE"]
final = vendor.loc[vendor.REV.eq(vendor.groupby(accession).REV.transform("max"))]
distinct = final.drop_duplicates(accession + ["RESULT", "UNIT", "DRAW"])
if distinct.duplicated(accession).any():
    raise ValueError("Conflicting final laboratory revisions need reconciliation")

lb = (final.sort_values("ROWID").drop_duplicates(accession, keep="last")
      .rename(columns={"ID": "USUBJID", "ACCESSION": "LBREFID", "RESULT": "LBORRES",
                       "UNIT": "LBORRESU", "DRAW": "LBDTC", "TIMING": "LBTPT",
                       "VISIT": "VISITNUM", "REASON": "LBREASND"})
      .merge(dm[KEY + ["RFSTDTC"]], on="USUBJID", how="left", validate="many_to_one")
      .sort_values(KEY + ["LBDTC", "ROWID"]).reset_index(drop=True))
lb["DOMAIN"] = "LB"
lb["LBSEQ"] = lb.groupby(KEY).cumcount() + 1
lb["LBTESTCD"] = lb.ANALYTE.map({"ANC": "NEUT", "PLT": "PLAT"})
lb["LBTEST"] = lb.LBTESTCD.map({"NEUT": "Neutrophils", "PLAT": "Platelets"})

# Unit conversion preserves the comparison operator and avoids imputing a limit.
parts = lb.LBORRES.str.extract(r"^(?P<op>[<>]=?)?(?P<amount>\d+(?:\.\d+)?)$")
divisor = lb.LBORRESU.map({"cells/uL": 1000, "10^9/L": 1})
if lb.LBTESTCD.isna().any() or (lb.LBORRES.notna() & (divisor.isna() | parts.amount.isna())).any():
    raise ValueError("Review unmapped tests, units or result formats before deriving LB")
scaled = pd.to_numeric(parts.amount) / divisor
lb["LBSTRESC"] = parts.op.fillna("") + scaled.astype("string").str.replace(r"\.0$", "", regex=True)
lb["LBSTRESN"] = scaled.where(parts.op.isna())
lb["LBSTRESU"] = lb.LBORRESU.map({"cells/uL": "10^9/L", "10^9/L": "10^9/L"})
lb["LBSTAT"] = lb.LBREASND.notna().map({True: "NOT DONE"})
difference = days(lb.LBDTC) - days(lb.RFSTDTC)
lb["LBDY"] = difference + difference.ge(0).astype("Int64")  # No day zero.

# 3. Construct ADSL from planned treatment, exposure and baseline findings
randomized = ds.loc[ds.DSDECOD.eq("RANDOMIZED"), KEY + ["DSSTDTC"]]
given = ex.loc[ex.EXDOSE.gt(0)].sort_values(KEY + ["EXSTDTC", "EXSEQ"])
exposure = given.groupby(KEY, as_index=False).agg(
    TRT01A=("EXTRT", "first"), first=("EXSTDTC", "min"), last=("EXENDTC", "max")
)
adsl = (dm[KEY + ["ARM", "AGE", "SEX", "DTHDTC"]].rename(columns={"ARM": "TRT01P"})
        .merge(randomized, on=KEY, how="left", validate="one_to_one")
        .merge(exposure, on=KEY, how="left", validate="one_to_one"))
adsl["RANDDT"], adsl["DTHDT"] = days(adsl.DSSTDTC), days(adsl.DTHDTC)
adsl["TRTSDT"], adsl["TRTEDT"] = days(adsl["first"]), days(adsl["last"])
adsl["ITTFL"] = adsl.RANDDT.notna().map({True: "Y", False: "N"})
adsl["SAFFL"] = adsl.TRTSDT.notna().map({True: "Y", False: "N"})

# The transfer contains only an FLT3-ITD and a targeted NPM1 assay.
gf = read("sdtm", "GF").merge(adsl[KEY + ["RANDDT"]], on=KEY, validate="many_to_one")
assays = (gf.loc[days(gf.GFDTC).le(gf.RANDDT)].sort_values(KEY + ["GFDTC", "GFSEQ"])
          .drop_duplicates(KEY + ["GFSYM"], keep="last")
          .pivot(index=KEY, columns="GFSYM", values="GFSTRESC"))
sc = read("sdtm", "SC")
risk = sc.loc[sc.SCTESTCD.eq("CYTORISK"), KEY + ["SCSTRESC"]].rename(columns={"SCSTRESC": "CYTORISK"})
adsl = (adsl.merge(assays, on=KEY, how="left", validate="one_to_one")
        .merge(risk, on=KEY, how="left", validate="one_to_one"))
adsl[["FLT3", "NPM1"]] = adsl[["FLT3", "NPM1"]].fillna("UNKNOWN")

# 4. Derive ADLB baseline, change, analysis visits and worst observed grade
treatment = ["TRT01P", "TRT01A", "SAFFL", "ITTFL"]
adlb = (lb.merge(adsl[KEY + treatment + ["TRTSDT"]], on=KEY, how="left", validate="many_to_one")
        .rename(columns={"LBTESTCD": "PARAMCD", "LBSTRESN": "AVAL", "LBSEQ": "SRCSEQ"}))
adlb["PARAM"] = adlb.LBTEST + " (10^9/L)"
adlb["ADT"], adlb["ADY"] = days(adlb.LBDTC), adlb.LBDY
adlb["SRCDOM"], adlb["SRCVAR"] = "LB", "LBSTRESN"
adlb["PRE"] = (adlb.ADT.lt(adlb.TRTSDT) |
               (adlb.ADT.eq(adlb.TRTSDT) & adlb.LBTPT.eq("PREDOSE"))).fillna(False)
series = KEY + ["PARAMCD"]  # A single analysis unit per parameter in this transfer.
baseline = (adlb.loc[adlb.PRE & adlb.AVAL.notna()]
            .sort_values(series + ["ADT", "SRCSEQ"]).drop_duplicates(series, keep="last")
            [series + ["SRCSEQ", "AVAL"]].rename(columns={"SRCSEQ": "BLSEQ", "AVAL": "BASE"}))
adlb = adlb.merge(baseline, on=series, how="left", validate="many_to_one")
at_base = adlb.SRCSEQ.eq(adlb.BLSEQ)
post = adlb.TRTSDT.notna() & ~adlb.PRE
adlb["ABLFL"] = at_base.map({True: "Y"})
adlb["CHG"] = (adlb.AVAL - adlb.BASE).where(post)
adlb["PCHG"] = 100 * adlb.CHG / adlb.BASE.mask(adlb.BASE.eq(0))

# The ±3-day windows do not overlap. Break ties by earlier day, then sequence.
adlb["AVISITN"] = pd.Series(pd.NA, index=adlb.index, dtype="Int64")
adlb.loc[at_base, "AVISITN"] = 0
for target in (8, 15, 29, 57, 85):
    adlb.loc[post & adlb.ADY.sub(target).abs().le(3), "AVISITN"] = target
adlb["AVISIT"] = ("Day " + adlb.AVISITN.astype("string")).mask(at_base, "Baseline")
adlb["DIST"] = (adlb.ADY - adlb.AVISITN).abs()
chosen = (adlb.loc[adlb.AVISITN.notna() & adlb.AVAL.notna()]
          .sort_values(["DIST", "ADY", "SRCSEQ"]).drop_duplicates(series + ["AVISITN"]))
adlb["ANL01FL"] = adlb.index.to_series().isin(chosen.index).map({True: "Y"})

# Synthetic low-count bands illustrate ordering only. They are not CTCAE criteria.
for source, name in [("AVAL", "ATOXGR"), ("BASE", "BTOXGR")]:
    adlb[name] = pd.Series(pd.NA, index=adlb.index, dtype="Int64")
    for code, limits in {"NEUT": [0.5, 1, 1.5, 2], "PLAT": [25, 50, 75, 150]}.items():
        values = adlb.loc[adlb.PARAMCD.eq(code) & adlb[source].notna(), source]
        adlb.loc[values.index, name] = sum(values.lt(x).astype(int) for x in limits)
worst = (adlb.loc[post & adlb.ATOXGR.notna()]
         .sort_values(["ATOXGR", "ADT", "SRCSEQ"], ascending=[False, True, True])
         .drop_duplicates(series))
adlb["WORSTFL"] = adlb.index.to_series().isin(worst.index).map({True: "Y"})

# 5. Build overall survival from dated evidence through the default cutoff
# Each candidate supplies a source pointer. Input order breaks same-date ties.
ss, vs, pr, cm, rs = [read("sdtm", name) for name in ["SS", "VS", "PR", "CM", "RS"]]
sources = [
    (ds.loc[ds.DSDECOD.eq("RANDOMIZED")], "DS", "DSSTDTC"),
    (ss.loc[ss.SSSTRESC.eq("ALIVE")], "SS", "SSDTC"),
    (lb.loc[lb.LBSTRESN.notna()], "LB", "LBDTC"),
    (vs.loc[vs.VSSTRESN.notna()], "VS", "VSDTC"),
    (given, "EX", "EXSTDTC"), (given, "EX", "EXENDTC"),
    (pr, "PR", "PRSTDTC"), (cm, "CM", "CMSTDTC"),
    (rs.loc[rs.RSSTRESC.notna() & rs.RSSTRESC.ne("NE")], "RS", "RSDTC"),
]
evidence = pd.concat([
    rows[KEY].assign(ALIVE=days(rows[field]), SRCDOM=domain, SRCVAR=field, SRCSEQ=rows[domain + "SEQ"])
    for rows, domain, field in sources
], ignore_index=True).merge(adsl[KEY + ["RANDDT"]], on=KEY, validate="many_to_one")
last = (evidence.loc[evidence.ALIVE.between(evidence.RANDDT, CUTOFF)]
        .sort_values("ALIVE", ascending=False, kind="stable").drop_duplicates(KEY))
os = adsl.loc[adsl.ITTFL.eq("Y") & adsl.RANDDT.le(CUTOFF)].merge(
    last.drop(columns="RANDDT"), on=KEY, how="left", validate="one_to_one")
death = os.DTHDT.between(os.RANDDT, CUTOFF).fillna(False)
os["STARTDT"], os["ADT"] = os.RANDDT, os.DTHDT.where(death, os.ALIVE)
os["AVAL"] = os.ADT - os.STARTDT + 1
os["CNSR"] = (~death).astype(int)
os["EVNTDESC"] = death.map({True: "Death", False: "Last known alive"})
os.loc[death, ["SRCDOM", "SRCVAR"]] = ["DM", "DTHDTC"]
os["SRCSEQ"] = os.SRCSEQ.mask(death)  # DM has one row per subject and no sequence.
os["PARAMCD"], os["PARAM"] = "OS", "Overall survival (days)"

# 6. Reconcile against the supplied CSVs and print two study summaries
def compare(actual, reference, row_key):
    """Align by business keys before comparing every column of the reference."""
    a = actual[reference.columns].set_index(row_key).sort_index().convert_dtypes()
    b = reference.set_index(row_key).sort_index().convert_dtypes()
    if not (a.index.is_unique and b.index.is_unique):
        raise ValueError(f"Duplicate business key in comparison by {row_key}")
    pd.testing.assert_frame_equal(a, b, check_dtype=False, check_exact=False, rtol=1e-10, atol=1e-10)


compare(lb, read("sdtm", "LB"), KEY + ["LBSEQ"])
compare(adsl, read("adam", "ADSL"), KEY)
compare(adlb, read("adam", "ADLB"), KEY + ["SRCSEQ"])
reference = read("adam", "ADTTE")
compare(os, reference.loc[reference.PARAMCD.eq("OS")], KEY)
print("All fields agree with the matching LB, ADSL, ADLB and OS records.")
print("Day 29 neutrophil change in 10^9/L by actual treatment, nonmissing selected values")
selected = adlb.loc[adlb.SAFFL.eq("Y") & adlb.ANL01FL.eq("Y") &
                    adlb.PARAMCD.eq("NEUT") & adlb.AVISITN.eq(29)]
print(selected.groupby("TRT01A").CHG.agg(["count", "mean"]).round(4))
print("Overall survival by planned treatment through 2026-06-30")
print(os.assign(event=1 - os.CNSR).groupby("TRT01P").event.agg(n="size", deaths="sum"))
