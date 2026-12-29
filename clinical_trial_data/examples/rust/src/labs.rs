use crate::{dates::*, table::*};
use std::collections::{BTreeMap, BTreeSet};

#[derive(PartialEq, Clone, Copy)]
pub enum RevisionRule {
    EveryUnique,
    FinalUnique,
    Reconcile,
}

pub fn current(raw: &[Row], rule: RevisionRule) -> Result<Vec<&Row>> {
    let mut latest = BTreeMap::new();
    let mut seen = BTreeSet::new();
    for r in raw {
        let k = key(r, &["ID", "ACCESSION", "ANALYTE"])?;
        let rev = integer(r, "REV")?;
        if rule == RevisionRule::EveryUnique && !seen.insert((k.clone(), rev)) {
            return Err("Duplicate lab revision".into());
        }
        let (highest, group) = latest.entry(k).or_insert((rev, Vec::new()));
        if rev > *highest {
            group.clear();
            *highest = rev;
        }
        if rev == *highest {
            group.push(r);
        }
    }
    let mut chosen = Vec::new();
    for (_, (_, mut group)) in latest {
        group.sort_by_key(|r| &r["ROWID"]);
        let final_row = group.pop().unwrap();
        for other in group {
            if rule != RevisionRule::Reconcile
                || ["RESULT", "DRAW", "UNIT"]
                    .iter()
                    .any(|&k| final_row[k] != other[k])
            {
                return Err(format!(
                    "Conflicting final laboratory revision for {}",
                    final_row["ACCESSION"]
                ));
            }
        }
        chosen.push(final_row);
    }
    Ok(chosen)
}

pub fn test_code(name: &str) -> Result<(&'static str, &'static str)> {
    match name {
        "ANC" => Ok(("NEUT", "Neutrophils")),
        "PLT" => Ok(("PLAT", "Platelets")),
        _ => Err(format!("Unmapped analyte {name}")),
    }
}

/// Preserve a bound in the character result. It does not establish an exact measurement.
pub fn standard(raw: &str, unit: &str) -> Result<(String, Option<f64>)> {
    if raw.is_empty() {
        return Ok((String::new(), None));
    }
    let divisor = match unit {
        "cells/uL" => 1000.0,
        "10^9/L" => 1.0,
        _ => return Err(format!("Unmapped unit {unit}")),
    };
    let op = ["<=", ">=", "<", ">"]
        .into_iter()
        .find(|x| raw.starts_with(x))
        .unwrap_or("");
    let amount = &raw[op.len()..];
    let mut parts = amount.split('.');
    if parts
        .clone()
        .any(|s| s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()))
        || parts.nth(2).is_some()
    {
        return Err(format!("Unexpected laboratory result {raw}"));
    }
    let n = amount.parse::<f64>().map_err(|_| "Invalid result")? / divisor;
    if !n.is_finite() {
        return Err("Invalid lab measurement".into());
    }
    Ok((format!("{op}{n}"), op.is_empty().then_some(n)))
}

pub fn predose(draw: i32, timing: &str, dose: i32) -> bool {
    draw < dose || (draw == dose && timing == "PREDOSE")
}
pub fn change(x: Option<f64>, base: Option<f64>, post: bool) -> (Option<f64>, Option<f64>) {
    match (x, base, post) {
        (Some(x), Some(b), true) => (
            Some(x - b),
            if b != 0.0 {
                Some(100.0 * (x - b) / b)
            } else {
                None
            },
        ),
        _ => (None, None),
    }
}
pub fn grade(test: &str, x: Option<f64>) -> Option<usize> {
    let limits = if test == "NEUT" {
        [0.5, 1.0, 1.5, 2.0]
    } else {
        [25.0, 50.0, 75.0, 150.0]
    };
    x.map(|v| limits.iter().filter(|&&a| v < a).count())
}
pub fn visit_rank(day: i32, target: i32, seq: i32, early: bool) -> (i32, i32, i32) {
    ((day - target).abs(), if early { day } else { -day }, seq)
}

pub fn make_lb(t: &Tables) -> Result<Vec<Row>> {
    let dm = subjects(&t["DM"])?;
    let mut reports = current(&t["RAWLAB"], RevisionRule::Reconcile)?;
    reports.sort_by_key(|r| (&r["ID"], &r["DRAW"], &r["ROWID"]));
    let mut sequence = BTreeMap::new();
    let mut lb = Vec::new();
    for r in reports {
        let id = &r["ID"];
        let subject = dm
            .get(id.as_str())
            .ok_or_else(|| format!("No demographics for {id}"))?;
        let seq = sequence.entry(id).or_insert(0);
        *seq += 1;
        let (code, test) = test_code(&r["ANALYTE"])?;
        let (text, numeric) = standard(&r["RESULT"], &r["UNIT"])?;
        let when = study_day(Some(day(&r["DRAW"])?), optional_day(&subject["RFSTDTC"])?);
        let mut row = Row::new();
        for (src, dest) in [
            ("ID", "USUBJID"),
            ("ACCESSION", "LBREFID"),
            ("DRAW", "LBDTC"),
            ("TIMING", "LBTPT"),
            ("RESULT", "LBORRES"),
            ("UNIT", "LBORRESU"),
            ("VISIT", "VISITNUM"),
            ("REASON", "LBREASND"),
        ] {
            row.insert(dest.into(), r[src].clone());
        }
        for (field, value) in [
            ("STUDYID", subject["STUDYID"].as_str()),
            ("DOMAIN", "LB"),
            ("LBTESTCD", code),
            ("LBTEST", test),
            (
                "LBSTRESU",
                if r["UNIT"].is_empty() { "" } else { COUNT_UNIT },
            ),
            (
                "LBSTAT",
                if r["REASON"].is_empty() {
                    ""
                } else {
                    "NOT DONE"
                },
            ),
        ] {
            row.insert(field.into(), value.into());
        }
        row.insert("LBSEQ".into(), seq.to_string());
        row.insert("LBSTRESC".into(), text);
        row.insert(
            "LBSTRESN".into(),
            numeric.map(|v| v.to_string()).unwrap_or_default(),
        );
        row.insert(
            "LBDY".into(),
            when.map(|v| v.to_string()).unwrap_or_default(),
        );
        lb.push(row);
    }
    Ok(lb)
}

pub fn make_adlb(lb: &[Row], adsl: &[Row]) -> Result<Vec<Row>> {
    let people = subjects(adsl)?;
    let mut baseline = BTreeMap::new();
    for r in lb {
        let id = r["USUBJID"].as_str();
        let Some(dose) = maybe_int(people[id], "TRTSDT")? else {
            continue;
        };
        let when = day(&r["LBDTC"])?;
        if !predose(when, &r["LBTPT"], dose) {
            continue;
        }
        if let Some(x) = number(r, "LBSTRESN")? {
            let seq = integer(r, "LBSEQ")?;
            let b = baseline
                .entry((id, r["LBTESTCD"].as_str()))
                .or_insert((when, seq, x));
            if (when, seq) > (b.0, b.1) {
                *b = (when, seq, x);
            }
        }
    }
    let mut rows = Vec::new();
    let mut selected = BTreeMap::new();
    let mut worst = BTreeMap::new();
    for (i, r) in lb.iter().enumerate() {
        let id = r["USUBJID"].as_str();
        let person = people[id];
        let test = r["LBTESTCD"].as_str();
        let seq = integer(r, "LBSEQ")?;
        let when = day(&r["LBDTC"])?;
        let dy = maybe_int(r, "LBDY")?;
        let post = maybe_int(person, "TRTSDT")?.is_some_and(|d| !predose(when, &r["LBTPT"], d));
        let b = baseline.get(&(id, test));
        let is_base = b.is_some_and(|x| x.1 == seq);
        let base = b.map(|x| x.2);
        let x = number(r, "LBSTRESN")?;
        let (delta, pct) = change(x, base, post);
        let tox = grade(test, x);
        let mut visit = None;
        if is_base {
            visit = Some(0);
        } else if post {
            visit = dy.and_then(|d| [8, 15, 29, 57, 85].into_iter().find(|t| (d - t).abs() <= 3));
        }
        if let (Some(target), Some(_)) = (visit, x) {
            let rank = visit_rank(dy.ok_or("Visit lacks a study day")?, target, seq, true);
            let best = selected.entry((id, test, target)).or_insert((rank, i));
            if rank < best.0 {
                *best = (rank, i);
            }
        }
        if let (Some(g), true) = (tox, post) {
            let rank = (std::cmp::Reverse(g), when, seq);
            let best = worst.entry((id, test)).or_insert((rank, i));
            if rank < best.0 {
                *best = (rank, i);
            }
        }
        let mut row = Row::new();
        for k in ["STUDYID", "USUBJID", "TRT01P", "TRT01A", "SAFFL", "ITTFL"] {
            row.insert(k.into(), person[k].clone());
        }
        for (k, v) in [
            ("PARAMCD", test),
            ("ABLFL", if is_base { "Y" } else { "" }),
            ("SRCDOM", "LB"),
            ("SRCVAR", "LBSTRESN"),
            ("ANL01FL", ""),
            ("WORSTFL", ""),
            ("ADY", &r["LBDY"]),
            ("SRCSEQ", &r["LBSEQ"]),
        ] {
            row.insert(k.into(), v.into());
        }
        row.insert("PARAM".into(), format!("{} ({COUNT_UNIT})", r["LBTEST"]));
        row.insert("ADT".into(), when.to_string());
        row.insert(
            "AVISITN".into(),
            visit.map(|v| v.to_string()).unwrap_or_default(),
        );
        row.insert(
            "AVISIT".into(),
            match visit {
                Some(0) => "Baseline".into(),
                Some(v) => format!("Day {v}"),
                None => String::new(),
            },
        );
        for (k, v) in [("AVAL", x), ("BASE", base), ("CHG", delta), ("PCHG", pct)] {
            row.insert(k.into(), v.map(|n| n.to_string()).unwrap_or_default());
        }
        for (k, v) in [("ATOXGR", tox), ("BTOXGR", grade(test, base))] {
            row.insert(k.into(), v.map(|n| n.to_string()).unwrap_or_default());
        }
        rows.push(row);
    }
    for (_, i) in selected.into_values() {
        rows[i].insert("ANL01FL".into(), "Y".into());
    }
    for (_, i) in worst.into_values() {
        rows[i].insert("WORSTFL".into(), "Y".into());
    }
    Ok(rows)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn measured_zero_missing_and_bounds() {
        assert_eq!(change(Some(2.0), Some(0.0), true), (Some(2.0), None));
        assert_eq!(change(Some(2.0), None, true), (None, None));
        assert_eq!(standard("<100", "cells/uL").unwrap(), ("<0.1".into(), None));
        assert_eq!(standard("0", "cells/uL").unwrap(), ("0".into(), Some(0.0)));
        assert!(standard("100", "unmapped").is_err());
        assert!(standard("1e3", "cells/uL").is_err());
        assert!(predose(12, "PREDOSE", 12));
        assert!(!predose(12, "", 12));
        assert!(visit_rank(28, 29, 5, true) < visit_rank(30, 29, 1, true));
        assert!(visit_rank(28, 29, 5, false) > visit_rank(30, 29, 1, false));
        assert_eq!(grade("NEUT", Some(0.5)), Some(3));
    }
}
