"""One linked set of teaching records for the HTML course and printable column guide."""
import csv
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PERSON = "LUMEN-301-001"
DATE_FIELDS = {"RANDDT", "TRTSDT", "TRTEDT", "DTHDT", "ADT", "ASTDT", "AENDT", "STARTDT"}

# Table, title, key within participant, featured columns, related tables, record interpretation.
RECORDS = [
    ("DM", "Demographics", {}, "SUBJID AGE SEX ARM ACTARM", "RAWEDC DS EX ADSL",
     "The 33-year-old participant was assigned to the experimental arm and received it. The local code 001 is only part of the full participant key."),
    ("DS", "Disposition", {"DSSEQ": "1"}, "DSSEQ DSDECOD DSSTDTC DSSTDY", "RAWDISP DM ADSL ADTTE",
     "Randomization on 1 January 2025 starts the survival clock. It is study day -1 relative to the first dose on 2 January."),
    ("EC", "Exposure as collected", {"ECSEQ": "1"}, "ECTRT ECOCCUR ECDOSE ECSTDTC", "RAWDOSE EX ADEX",
     "The site recorded kit E and two tablets per dose. The administration took place, so this interval also has a standardized exposure record."),
    ("EX", "Exposure", {"EXSEQ": "1"}, "EXTRT EXDOSE EXDOSU EXSTDTC EXENDTC", "RAWDOSE EC DM ADEX",
     "The participant took two tablets of the experimental treatment by mouth once daily from 2 through 10 January 2025. This row covers nine days."),
    ("AE", "Adverse events", {"AESEQ": "2"}, "AESEQ AETERM AESEV AESER AESTDTC", "RAWAE ADAE ADSL",
     "Fatigue began before treatment and worsened from mild to moderate on the first dosing day. This second segment was not classified as serious."),
    ("CM", "Concomitant and prior medications", {"CMSEQ": "1"}, "CMSEQ CMTRT CMSTDTC CMENDTC", "RAWMED EX ADCM",
     "Supportive medicine A began before the first dose and continued through 26 January. The course therefore overlaps study treatment."),
    ("LB", "Laboratory test results", {"LBSEQ": "11"}, "LBSEQ LBTESTCD LBSTRESN LBSTRESU LBDTC", "RAWLAB ADLB RAWRESP",
     "On 29 January the neutrophil count was 0.8 billion cells per liter. The lab reported it in the target unit, so the number is unchanged."),
    ("VS", "Vital signs", {"VSSEQ": "11"}, "VSSEQ VSTESTCD VSSTRESN VSSTRESU VSDTC", "RAWVITAL ADVS",
     "The site measured 83.4 kg on 29 January. Weight and temperature share one source form and become separate standardized records."),
    ("GF", "Genomics findings", {"GFSEQ": "1"}, "GFREFID GFSYM GFTESTCD GFSTRESC", "RAWBIO ADSL ADTTE",
     "The assay detected an FLT3 internal tandem duplication in specimen BM-001. This result defines a subgroup. Survival time comes from separate records."),
    ("SC", "Subject characteristics", {"SCSEQ": "1"}, "SCTESTCD SCSTRESC SCDTC", "RAWEDC ADSL GF",
     "The site recorded an adverse cytogenetic category before dosing. Here ADVERSE describes a baseline risk group, separate from any adverse event."),
    ("RS", "Disease response and clinical classification", {"RSSEQ": "1"}, "RSSEQ RSCAT RSSTRESC RSDTC RSDY", "RAWRESP ADRS ADTTE",
     "An independent assessor recorded complete remission with partial hematologic recovery on 29 January. This was day 28 from first dose and day 29 from randomization."),
    ("PR", "Procedures", {"PRSEQ": "1"}, "PRSEQ PRTRT PRSTDTC PRSTDY", "RAWPROC EX ADTTE",
     "The participant underwent a donor stem cell transplant on 1 May 2025. The primary overall survival analysis continues follow-up after the procedure."),
    ("SS", "Subject status", {"SSSEQ": "11"}, "SSSEQ SSSTRESC SSDTC SSDY", "RAWSTATUS DM ADTTE",
     "Death was documented on 5 February 2026. This is study day 400 from first dose and day 401 when counting inclusively from randomization."),
    ("ADSL", "Subject-level analysis", {}, "TRT01P TRT01A ITTFL SAFFL FLT3", "DM DS EX GF SC",
     "The participant belongs to both the randomized and safety populations. Compare planned with actual treatment before assigning a group for a summary."),
    ("ADEX", "Exposure analysis", {"SRCSEQ": "1", "PARAMCD": "EXDAYS"}, "PARAMCD ADT AENDT AVAL SRCSEQ", "EC EX ADSL",
     "The first dose interval lasted nine days. Subtract 2 January from 10 January and add one to include both dates. The two tablets are the dose per administration."),
    ("ADAE", "Adverse event analysis", {"AESEQ": "2"}, "AESEQ ASTDT AETOXGR AESER TRTEMFL", "RAWAE AE ADSL",
     "The second fatigue segment qualifies because the grade rose on the first dosing day. An event can be treatment-emergent without meeting seriousness criteria."),
    ("ADCM", "Concomitant medication analysis", {"CMSEQ": "1"}, "CMSEQ ASTDT AENDT PREFL ONTRTFL", "RAWMED CM EX ADSL",
     "Both flags are Y. The medicine started before study treatment, and the participant was still taking it when study treatment began."),
    ("ADLB", "Laboratory analysis", {"PARAMCD": "NEUT", "SRCSEQ": "11"}, "PARAMCD ADY AVISIT AVAL BASE CHG", "RAWLAB LB ADSL",
     "The day-28 result represents the Day 29 window. The neutrophil count fell from 1.32 to 0.80 billion cells per liter, a change of -0.52 or about -39.39%."),
    ("ADVS", "Vital signs analysis", {"PARAMCD": "WEIGHT", "SRCSEQ": "11"}, "PARAMCD ADY AVISIT AVAL BASE CHG", "RAWVITAL VS ADSL",
     "At the selected visit, weight fell from 84 to 83.4 kg. The change is about -0.6 kg or -0.71%. The stored decimals reflect computer arithmetic."),
    ("ADRS", "Disease response analysis", {"PARAMCD": "OVRLRESP", "SRCSEQ": "1"}, "PARAMCD ADY AVALC ANL01FL", "RAWRESP RS ADSL ADTTE",
     "The adjudicated response is a text category. This assessment contributes to the day-60 remission analysis. Strict complete remission was first seen later, on 26 February."),
    ("ADTTE", "Time-to-event analysis", {"PARAMCD": "OS"}, "PARAMCD STARTDT ADT AVAL CNSR", "DS DM SS ADSL",
     "Overall survival runs from randomization on 1 January 2025 to death on 5 February 2026. Counting both dates gives 401 days. The event was observed."),
    ("RAWEDC", "Electronic data capture enrollment form", {"ROWID": "EDC-001-01"}, "SITE AGE_YRS PLAN CONSENT", "DM SC ADSL",
     "The site recorded one enrollment form. The assigned arm E becomes Experimental in DM. Actual treatment must be checked separately against the administration records."),
    ("RAWDISP", "Disposition log", {"ROWID": "DISP-001-01"}, "EVENT YEAR MONTH DAY", "DS ADSL ADTTE",
     "The site entered the randomization date in three pieces. Combining them gives 2025-01-01, the origin of overall survival."),
    ("RAWDOSE", "Treatment administration log", {"ROWID": "DOSE-001-01"}, "KIT TABLETS START END", "EC EX ADEX",
     "The site reported two tablets of kit E per administration. The row identifier lets you match these dates to the collected and standardized exposure intervals."),
    ("RAWAE", "Adverse event form", {"ROWID": "AE-001-02"}, "EPISODE TERM ONSET GRADE SERIOUS", "AE ADAE",
     "The site recorded worsening of episode A to grade 2 on 2 January. The original mild segment and this later segment have different row identifiers."),
    ("RAWMED", "Medication history", {"ROWID": "MED-001-01"}, "PRODUCT PURPOSE START END", "CM ADCM",
     "A supportive drug was already in use at the start of study treatment. This single record supplies the medication dates used to derive two different flags."),
    ("RAWLAB", "Laboratory vendor result", {"ROWID": "LAB-001-12"}, "ACCESSION ANALYTE RESULT UNIT DRAW", "LB ADLB RAWRESP",
     "The 29 January draw yielded an absolute neutrophil count of 0.8 billion cells per liter. The earlier baseline result came from a different specimen, S001-03."),
    ("RAWVITAL", "Vital signs form", {"ROWID": "VITAL-001-06"}, "OBSERVED VISIT WEIGHT_KG TEMP_C", "VS ADVS",
     "At visit 6 the site captured both weight and temperature. Follow the weight field into the example VS record and then into the Day 29 analysis."),
    ("RAWBIO", "Molecular laboratory report", {"ROWID": "BIO-001-01"}, "SPECIMEN GENE TARGET CALL", "GF ADSL",
     "The lab detected an internal tandem duplication in FLT3. The sample was collected on 25 December and the report was issued five days later."),
    ("RAWRESP", "Response assessment", {"ROWID": "RESP-001-01"}, "ASSESSED MARROW_PCT ANC PLT", "RS ADRS LB",
     "The committee recorded remission with partial recovery. The supporting measurements and review result appear together here. RS carries the assessment result."),
    ("RAWPROC", "Procedure log", {"ROWID": "PROC-001-01"}, "PROCEDURE DATE", "PR ADTTE",
     "One donor stem cell transplant was recorded on 1 May 2025. This date identifies the procedure, while the separate follow-up log records survival status."),
    ("RAWSTATUS", "Vital status follow-up", {"ROWID": "STATUS-001-11"}, "CONTACT STATE", "SS DM ADTTE",
     "This dated contact documents death. Compare the status record and the separately reconciled death date in DM before calculating survival."),
]

# The same field can carry a different unit, date anchor or selection rule in another table.
CONTEXT = {
    "RAWLAB": {"REASON": "Reason a test could not be performed. Here the laboratory supplied a result."},
    "RAWDISP": {"REASON": "Reason or milestone recorded by the site, here the randomization event itself."},
    "RAWRESP": {"REASON": "Explanation if assessment was inadequate. This review was evaluable."},
    "ADLB": {"AVAL": "The standardized neutrophil count in billions per liter from LBSTRESN.",
             "ANL01FL": "Y selects this measurement for the Day 29 window. Day 28 wins a tie with day 30.",
             "BASE": "The selected pre-dose count from LB sequence 5, carried forward for comparison.",
             "WORSTFL": "Blank because another post-dose count was selected for the worst grade."},
    "ADVS": {"AVAL": "Measured weight in kilograms from VSSTRESN.",
             "ANL01FL": "Y selects this weight for the Day 29 analysis window."},
    "ADRS": {"ANL01FL": "On OVRLRESP rows, Y marks an evaluable assessment within the induction window."},
    "ADEX": {"AVAL": "Number of days in this interval, calculated as AENDT minus ADT plus one.",
             "ADT": "First day of the analyzed dose interval. The interval ends on AENDT.",
             "SRCVAR": "EXENDTC supplies the end date. Duration uses the interval start as well."},
    "ADTTE": {"AVAL": "Overall survival in days, calculated as ADT minus STARTDT plus one.",
              "ADT": "Date of death for this record. A censored record would use the censoring date.",
              "SRCSEQ": "Blank because the source is DM. This table already has one row per participant.",
              "PARAMCD": "OS stands for overall survival. This row uses randomization as the origin."},
}


def column_guide():
    fields = {}
    for line in (ROOT / "src/columns.txt").read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        parts, name, *note = line.split("|")
        code = parts.replace(".", "")
        if code in fields:
            raise ValueError(f"Duplicate column definition for {code}")
        fields[code] = [parts.replace(".", " · "), name, *note]

    tables = {}
    for key, name, selectors, featured, related, story in RECORDS:
        layer = "raw" if key.startswith("RAW") else "adam" if key.startswith("AD") else "sdtm"
        where = {"ID" if layer == "raw" else "USUBJID": PERSON, **selectors}
        with (ROOT / "data" / layer / f"{key}.csv").open(encoding="utf-8", newline="") as f:
            values, = (r for r in csv.DictReader(f) if all(r[k] == v for k, v in where.items()))
        dates = {k: (date(1960, 1, 1) + timedelta(days=int(v))).isoformat()
                 for k, v in values.items() if k in DATE_FIELDS and v}
        notes = CONTEXT.get(key, {}).copy()
        if values.get("SRCSEQ"):
            domain = values["SRCDOM"]
            notes["SRCSEQ"] = (f"Find {domain}SEQ = {values['SRCSEQ']} in {domain} for this person. "
                               f"The source field is {values['SRCVAR']}.")
        for field in values:
            if len(fields[field]) != 3:
                raise ValueError(f"Missing teaching note for {key}.{field}")
        tables[key] = dict(name=name, layer=layer, values=values, dates=dates, notes=notes,
                           featured=featured.split(), related=related.split(), story=story)
    return dict(person=PERSON, fields=fields, tables=tables)
