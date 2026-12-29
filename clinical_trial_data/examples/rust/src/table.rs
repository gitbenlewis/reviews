//! One teaching study per batch. Keep source strings (including leading zeros) until used.
use std::collections::{BTreeMap, BTreeSet};

pub type Row = BTreeMap<String, String>;
pub type Tables = BTreeMap<String, Vec<Row>>;
pub type Result<T> = std::result::Result<T, String>;
pub const ONE: &str = "LUMEN-301-001";
pub const COUNT_UNIT: &str = "10^9/L";
pub const ARMS: [&str; 2] = ["Control", "Experimental"];

pub fn validate(t: &Tables, inputs: &str) -> Result<()> {
    let mut study = None;
    for name in inputs.split_whitespace() {
        let rows = t.get(name).ok_or_else(|| format!("Missing table {name}"))?;
        let columns = match name {
            "DM" => "AGE SEX ARM RFICDTC RFSTDTC RFXSTDTC DTHDTC",
            "DS" => "DSSEQ DSDECOD DSSTDTC",
            "EC" => "ECLNKID ECOCCUR ECDOSE ECSTDTC ECENDTC",
            "EX" => "EXSEQ EXLNKID EXDOSE EXSTDTC EXENDTC EXTRT",
            "RAWLAB" => "ROWID ACCESSION REV ANALYTE RESULT UNIT DRAW VISIT TIMING REASON",
            "RAWBIO" => "SPECIMEN GENE TARGET QC CALL COLLECTED",
            "RAWVITAL" => "ROWID OBSERVED VISIT TIMING WEIGHT_KG TEMP_C",
            "LB" => "LBSEQ LBREFID LBTESTCD LBSTRESU LBSTRESN LBDTC LBDY LBTPT",
            "GF" => "GFSEQ GFREFID GFSYM GFTESTCD GFTSTDTL GFSTRESC GFDTC",
            "SC" => "SCTESTCD SCSTRESC",
            "SS" => "SSSEQ SSSTRESC SSDTC",
            "VS" => "VSSEQ VSSTRESN VSDTC VSSTRESU VSTESTCD VSORRES VISITNUM VSTPT",
            "RS" => "RSSEQ RSDTC RSDY RSSTRESC",
            "CM" => "CMSEQ CMSTDTC",
            "PR" => "PRSEQ PRSTDTC",
            "AE" => "AESEQ AEGRPID AESTDTC AEENDTC AESTDY AETOXGR",
            "ADSL" => "RANDDT TRT01P TRT01A TRTSDT TRTEDT ITTFL SAFFL DTHDT FLT3",
            "ADLB" => "PARAMCD AVAL ADT ADY AVISITN ABLFL BASE CHG PCHG ANL01FL ATOXGR BTOXGR WORSTFL SRCDOM SRCSEQ SAFFL TRT01A",
            "ADAE" => "TRT01A AESEQ AEDECOD TRTEMFL AESTDTC AETOXGR",
            "ADCM" => "TRT01A SAFFL ONTRTFL CMCAT CMSEQ",
            "ADVS" => "TRT01A SAFFL PARAMCD AVISITN ANL01FL CHG PCHG",
            "ADEX" => "ADT AENDT AVAL SRCSEQ",
            "ADRS" => "ITTFL PARAMCD AVALC",
            "ADTTE" => "PARAMCD STARTDT ADT AVAL CNSR EVNTDESC TRT01P ITTFL",
            "scans" => "day57 day113",
            _ => return Err(format!("Unrecognized input {name}")),
        };
        let id = if name == "scans" {
            "id"
        } else if name.starts_with("RAW") {
            "ID"
        } else {
            "USUBJID"
        };
        let required: Vec<_> = columns.split_whitespace().collect();
        for (i, r) in rows.iter().enumerate() {
            if let Some(field) = required.iter().find(|&&field| !r.contains_key(field)) {
                return Err(format!("{name} row {} lacks {field}", i + 1));
            }
            nonblank(r, id)?;
            if id == "USUBJID" {
                let code = nonblank(r, "STUDYID")?;
                if study.replace(code).is_some_and(|s| s != code) {
                    return Err("Keep studies separate when using USUBJID within a study".into());
                }
            }
        }
    }
    Ok(())
}

pub fn nonblank<'a>(r: &'a Row, k: &str) -> Result<&'a str> {
    r.get(k)
        .filter(|s| !s.is_empty())
        .map(String::as_str)
        .ok_or_else(|| format!("Missing {k}"))
}

pub fn key<'a>(r: &'a Row, fields: &[&str]) -> Result<Vec<&'a str>> {
    fields.iter().map(|k| nonblank(r, k)).collect()
}

pub fn index<'a>(
    rows: impl IntoIterator<Item = &'a Row>,
    fields: &[&str],
) -> Result<BTreeMap<Vec<&'a str>, &'a Row>> {
    let mut lookup = BTreeMap::new();
    for r in rows {
        let id = key(r, fields)?;
        if lookup.insert(id.clone(), r).is_some() {
            return Err(format!("Duplicate key {fields:?} = {id:?}"));
        }
    }
    Ok(lookup)
}

pub fn subjects(rows: &[Row]) -> Result<BTreeMap<&str, &Row>> {
    let mut by_id = BTreeMap::new();
    for r in rows {
        let id = nonblank(r, "USUBJID")?;
        if by_id.insert(id, r).is_some() {
            return Err(format!("Duplicate USUBJID {id}"));
        }
    }
    Ok(by_id)
}

pub fn integer(r: &Row, k: &str) -> Result<i32> {
    nonblank(r, k)?
        .parse()
        .map_err(|_| format!("Expected integer {k}, got {}", r[k]))
}
pub fn maybe_int(r: &Row, k: &str) -> Result<Option<i32>> {
    if r[k].is_empty() {
        Ok(None)
    } else {
        integer(r, k).map(Some)
    }
}
pub fn number(r: &Row, k: &str) -> Result<Option<f64>> {
    if r[k].is_empty() {
        return Ok(None);
    }
    r[k].parse::<f64>()
        .ok()
        .filter(|x| x.is_finite())
        .map(Some)
        .ok_or_else(|| format!("Expected finite number for {k}, got {}", r[k]))
}
pub fn value(r: &Row, k: &str) -> Result<f64> {
    number(r, k)?.ok_or_else(|| format!("Missing {k}"))
}

pub fn close(x: Option<f64>, y: Option<f64>) -> bool {
    match (x, y) {
        (None, None) => true,
        (Some(a), Some(b)) => (a - b).abs() <= 1e-10 + 1e-10 * b.abs(),
        _ => false,
    }
}
pub fn flag(yes: bool) -> &'static str {
    if yes {
        "Y"
    } else {
        "N"
    }
}
pub fn unknown(call: &str) -> &str {
    if call.is_empty() {
        "UNKNOWN"
    } else {
        call
    }
}

/// A numeric result crosses the Python boundary before display rounding.
/// A missing number has no label. Text results use the label slot.
pub type Reading = (String, String, String, Option<f64>, String, String, usize);
#[derive(Default)]
pub struct Report {
    section: String,
    pub rows: Vec<Reading>,
}
impl Report {
    pub fn new(section: &str) -> Self {
        Self {
            section: section.to_owned(),
            rows: Vec::new(),
        }
    }
    pub fn section(&mut self, s: &str) {
        self.section = s.into();
    }
    pub fn text(&mut self, group: &str, field: &str, v: &str) {
        self.rows.push((
            self.section.clone(),
            group.into(),
            field.into(),
            None,
            v.into(),
            String::new(),
            0,
        ));
    }
    pub fn count(&mut self, group: &str, field: &str, x: usize) {
        self.numeric(group, field, Some(x as f64), "count", 0);
    }
    pub fn numeric(&mut self, group: &str, field: &str, x: Option<f64>, unit: &str, digits: usize) {
        self.rows.push((
            self.section.clone(),
            group.into(),
            field.into(),
            x,
            String::new(),
            unit.into(),
            digits,
        ));
    }
    pub fn fields(&mut self, group: &str, r: &Row, fields: &[&str]) {
        for &k in fields {
            self.text(group, k, &r[k]);
        }
    }
    pub fn ids(&mut self, group: &str, field: &str, ids: &BTreeSet<&str>) {
        self.text(
            group,
            field,
            &ids.iter().copied().collect::<Vec<_>>().join(" "),
        );
    }
}
