//! Rebuild each record before consulting the corresponding exported reference.
use crate::{analysis::selected_change, dates::*, labs::*, population::*, survival::*, table::*};

pub fn make_adsl(t: &Tables) -> Result<Vec<Row>> {
    let starts = randomized(&t["DS"])?;
    let doses = treated(&t["EX"])?;
    let calls = baseline_calls(&t["GF"], &starts)?;
    let risk = index(
        t["SC"].iter().filter(|r| r["SCTESTCD"] == "CYTORISK"),
        &["USUBJID"],
    )?;
    let mut rows = Vec::new();
    for (id, p) in subjects(&t["DM"])? {
        let dose = doses.get(id);
        let start = starts.get(id).copied();
        let mut r = Row::new();
        for field in ["STUDYID", "USUBJID", "AGE", "SEX"] {
            r.insert(field.into(), p[field].clone());
        }
        for (k, v) in [
            ("TRT01P", p["ARM"].as_str()),
            ("TRT01A", dose.map_or("", |d| d.arm)),
            ("ITTFL", flag(start.is_some())),
            ("SAFFL", flag(dose.is_some())),
            (
                "CYTORISK",
                risk.get(&vec![id]).map_or("", |r| r["SCSTRESC"].as_str()),
            ),
        ] {
            r.insert(k.into(), v.into());
        }
        for (k, v) in [
            ("RANDDT", start),
            ("DTHDT", optional_day(&p["DTHDTC"])?),
            ("TRTSDT", dose.map(|d| d.start)),
            ("TRTEDT", dose.map(|d| d.end)),
        ] {
            r.insert(k.into(), v.map(|d| d.to_string()).unwrap_or_default());
        }
        for gene in ["FLT3", "NPM1"] {
            r.insert(
                gene.into(),
                calls.get(&(id, gene)).unwrap_or(&"UNKNOWN").to_string(),
            );
        }
        rows.push(r);
    }
    Ok(rows)
}

pub fn make_os(t: &Tables, lb: &[Row], adsl: &[Row]) -> Result<Vec<Row>> {
    let cutoff = day("2026-06-30")?;
    let starts = randomized(&t["DS"])?;
    let (last, _) = last_alive(t, lb, &starts, cutoff, true)?;
    let mut os = Vec::new();
    for a in adsl.iter().filter(|r| r["ITTFL"] == "Y") {
        let start = integer(a, "RANDDT")?;
        if start > cutoff {
            continue;
        }
        let death = maybe_int(a, "DTHDT")?.filter(|d| (start..=cutoff).contains(d));
        let e = &last[a["USUBJID"].as_str()];
        let end = death.unwrap_or(e.when);
        let (domain, field, seq, reason, censor) = if death.is_some() {
            ("DM", "DTHDTC", "", "Death", "0")
        } else {
            (e.domain, e.field, e.seq, "Last known alive", "1")
        };
        let mut row = Row::new();
        for k in ["STUDYID", "USUBJID", "TRT01P", "TRT01A", "SAFFL", "ITTFL"] {
            row.insert(k.into(), a[k].clone());
        }
        for (k, v) in [
            ("PARAMCD", "OS"),
            ("PARAM", "Overall survival (days)"),
            ("CNSR", censor),
            ("EVNTDESC", reason),
            ("SRCDOM", domain),
            ("SRCVAR", field),
            ("SRCSEQ", seq),
        ] {
            row.insert(k.into(), v.into());
        }
        for (k, v) in [("STARTDT", start), ("ADT", end), ("AVAL", end - start + 1)] {
            row.insert(k.into(), v.to_string());
        }
        os.push(row);
    }
    Ok(os)
}

fn reconcile<'a>(
    name: &str,
    actual: &[Row],
    reference: impl IntoIterator<Item = &'a Row>,
    keys: &[&str],
) -> Result<()> {
    let rows = index(actual, keys)?;
    let expected = index(reference, keys)?;
    if !rows.keys().eq(expected.keys()) {
        return Err(format!("Business keys disagree in {name}"));
    }
    for (k, row) in rows {
        let target = expected[&k];
        if !row.keys().eq(target.keys()) {
            return Err(format!("Columns disagree in {name}"));
        }
        for (field, v) in row {
            if v == &target[field] {
                continue;
            }
            if matches!(
                field.as_str(),
                "LBSTRESN" | "AVAL" | "BASE" | "CHG" | "PCHG"
            ) && close(number(row, field)?, number(target, field)?)
            {
                continue;
            }
            return Err(format!(
                "{name} {k:?} {field}: derived {v:?}, exported {:?}",
                target[field]
            ));
        }
    }
    Ok(())
}

pub fn rebuild(t: &Tables) -> Result<Report> {
    // 1. Read the same fictional transfer, keeping text IDs and date precision.
    let mut out = Report::new("1 Transfer");
    out.count("RAWLAB", "reports", t["RAWLAB"].len());
    // 2. Resolve revisions, standardize units and assign source sequences.
    let lb = make_lb(t)?;
    out.section("2 LB");
    out.count("LB", "records", lb.len());
    // 3. Determine actual treatment and eligible baseline assays.
    let adsl = make_adsl(t)?;
    out.section("3 ADSL");
    out.count("ADSL", "participants", adsl.len());
    // 4. Select baseline, visit and worst observed low-count grade.
    let adlb = make_adlb(&lb, &adsl)?;
    out.section("4 ADLB");
    out.count("ADLB", "records", adlb.len());
    // 5. Resolve death or last alive evidence through the cutoff.
    let os = make_os(t, &lb, &adsl)?;
    out.section("5 OS");
    out.count("OS", "participants", os.len());
    // 6. Only now compare all reference fields, then summarize the rebuilt rows.
    reconcile("LB", &lb, &t["LB"], &["STUDYID", "USUBJID", "LBSEQ"])?;
    reconcile("ADSL", &adsl, &t["ADSL"], &["STUDYID", "USUBJID"])?;
    reconcile("ADLB", &adlb, &t["ADLB"], &["STUDYID", "USUBJID", "SRCSEQ"])?;
    reconcile(
        "OS",
        &os,
        t["ADTTE"].iter().filter(|r| r["PARAMCD"] == "OS"),
        &["STUDYID", "USUBJID"],
    )?;
    out.section("6 Reconciliation");
    selected_change(&adlb, &mut out)?;
    for arm in ARMS {
        let group: Vec<_> = os.iter().filter(|r| r["TRT01P"] == arm).collect();
        out.count(arm, "randomized", group.len());
        out.count(
            arm,
            "deaths",
            group.iter().filter(|r| r["CNSR"] == "0").count(),
        );
    }
    Ok(out)
}
