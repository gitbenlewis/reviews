//! The original lesson numbers stay attached to their exercises even if the course is reordered.
use crate::{dates::*, labs::*, population::*, survival::*, table::*};
use std::collections::{BTreeMap, BTreeSet};

pub fn consent(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Consent and assignment");
    let starts = randomized(&t["DS"])?;
    let mut first = None;
    for (id, r) in subjects(&t["DM"])? {
        let agreed = day(&r["RFICDTC"])?;
        let start = *starts
            .get(id)
            .ok_or_else(|| format!("No assignment for {id}"))?;
        let dose = optional_day(&r["RFXSTDTC"])?;
        if agreed > start || dose.is_some_and(|d| d < start) {
            return Err(format!("Check chronology for {id}"));
        }
        first = Some(first.map_or(agreed, |n: i32| n.min(agreed)));
        if dose.is_none() {
            out.text(id, "ARM", &r["ARM"]);
            out.text(id, "DSSTDTC", &iso(start)?);
        }
    }
    out.text(
        "Trial",
        "earliest consent",
        &iso(first.ok_or("No consents")?)?,
    );
    Ok(out)
}

pub fn revision(t: &Tables) -> Result<Report> {
    let mut out = Report::new("S001-03 / ANC");
    let mut revisions = Vec::new();
    for r in t["RAWLAB"]
        .iter()
        .filter(|r| r["ID"] == ONE && r["ACCESSION"] == "S001-03" && r["ANALYTE"] == "ANC")
    {
        revisions.push((integer(r, "REV")?, r));
    }
    revisions.sort_by_key(|r| r.0);
    for (_, r) in &revisions {
        out.fields(&r["ROWID"], r, &["REV", "RESULT", "UNIT"]);
    }
    let issued = revisions.last().ok_or("Missing revision")?.1;
    let x = value(issued, "RESULT")? / 1000.0;
    let lb = t["LB"]
        .iter()
        .find(|r| r["USUBJID"] == ONE && r["LBREFID"] == "S001-03" && r["LBTESTCD"] == "NEUT")
        .ok_or("No LB record")?;
    let a = t["ADLB"]
        .iter()
        .find(|r| r["USUBJID"] == ONE && r["SRCDOM"] == "LB" && r["SRCSEQ"] == lb["LBSEQ"])
        .ok_or("No ADLB record")?;
    if x != value(lb, "LBSTRESN")? || x != value(a, "AVAL")? {
        return Err("Check accession and source sequence".into());
    }
    out.fields(ONE, a, &["PARAMCD", "ABLFL", "SRCSEQ"]);
    for k in ["AVAL", "BASE"] {
        out.numeric(ONE, k, number(a, k)?, COUNT_UNIT, 2);
    }
    Ok(out)
}

pub fn incomplete_dates(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Partial AE dates");
    for (r, study) in t["AE"].iter().zip(check_days(t)?) {
        if complete(&r["AESTDTC"])?.is_none() {
            let k = format!("{} AE {}", r["USUBJID"], r["AESEQ"]);
            out.text(&k, "AESTDTC", &r["AESTDTC"]);
            out.numeric(&k, "AESTDY", study.map(f64::from), "day", 0);
        }
    }
    Ok(out)
}

pub fn dose_links(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Collected and actual dose");
    let mut given = index(&t["EX"], &["USUBJID", "EXLNKID"])?;
    index(&t["EC"], &["USUBJID", "ECLNKID"])?;
    let mut holds = 0;
    for r in &t["EC"] {
        let matched = given.remove(&key(r, &["USUBJID", "ECLNKID"])?);
        if r["ECOCCUR"] == "N" {
            if matched.is_some() {
                return Err("A held dose appears in EX".into());
            }
            holds += 1;
            if holds <= 5 {
                out.fields(&r["ECLNKID"], r, &["USUBJID", "ECSTDTC", "ECENDTC"]);
            }
        } else if value(r, "ECDOSE")? != value(matched.ok_or("Missing exposure")?, "EXDOSE")? {
            return Err("Exposure doses disagree".into());
        }
    }
    if !given.is_empty() {
        return Err("Unmatched EX rows".into());
    }
    out.count("N", "left only", holds);
    out.count("Y", "matched", t["EC"].len() - holds);
    Ok(out)
}

pub fn populations(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Distinct participants");
    let people = subjects(&t["ADSL"])?;
    let mut cross = BTreeMap::new();
    for planned in ARMS {
        let mut n = 0;
        for r in people
            .values()
            .filter(|r| r["ITTFL"] == "Y" && r["TRT01P"] == planned)
        {
            n += 1;
            let actual = if r["TRT01A"].is_empty() {
                "No dose"
            } else {
                &r["TRT01A"]
            };
            *cross.entry((planned, actual)).or_insert(0) += 1;
        }
        out.count(planned, "randomized", n);
    }
    if people
        .values()
        .any(|r| r["SAFFL"] == "Y" && r["TRT01A"].is_empty())
    {
        return Err("Missing actual arm".into());
    }
    for arm in ARMS {
        out.count(
            arm,
            "treated",
            people
                .values()
                .filter(|r| r["SAFFL"] == "Y" && r["TRT01A"] == arm)
                .count(),
        );
        for actual in ["Control", "Experimental", "No dose"] {
            out.count(arm, actual, *cross.get(&(arm, actual)).unwrap_or(&0));
        }
    }
    Ok(out)
}

pub fn exposure(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Inclusive intervals");
    let mut intervals = Vec::new();
    for r in t["ADEX"].iter().filter(|r| r["USUBJID"] == ONE) {
        let (a, b) = (integer(r, "ADT")?, integer(r, "AENDT")?);
        if b - a + 1 != integer(r, "AVAL")? {
            return Err("Check inclusive duration".into());
        }
        intervals.push((a, b));
        out.fields(&r["SRCSEQ"], r, &["ADT", "AENDT", "AVAL"]);
    }
    let (days, span) = covered(&mut intervals)?;
    for (k, n) in [
        ("exposed", days),
        ("span", span),
        ("unexposed", span - days),
    ] {
        out.numeric(ONE, k, Some(n.into()), "days", 0);
    }
    Ok(out)
}

pub fn remission(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Randomization days 1 to 60");
    let starts = randomized(&t["DS"])?;
    let (mut broad, mut strict) = (BTreeSet::new(), BTreeSet::new());
    for r in &t["RS"] {
        let id = r["USUBJID"].as_str();
        let Some(&origin) = starts.get(id) else {
            continue;
        };
        let trial_day = day(&r["RSDTC"])? - origin + 1;
        if (1..=60).contains(&trial_day) {
            if matches!(r["RSSTRESC"].as_str(), "CR" | "CRh" | "CRi") {
                broad.insert(id);
            }
            if r["RSSTRESC"] == "CR" {
                strict.insert(id);
            }
        }
        if id == "LUMEN-301-011" && integer(r, "RSSEQ")? <= 3 {
            let label = format!("011 RS {}", r["RSSEQ"]);
            out.fields(&label, r, &["RSDTC", "RSDY", "RSSTRESC"]);
            out.numeric(&label, "trial day", Some(trial_day.into()), "day", 0);
        }
    }
    out.count("All", "remission", broad.len());
    out.count("All", "strict CR", strict.len());
    out.count("All", "randomized", starts.len());
    Ok(out)
}

pub fn vendor(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Latest vendor records");
    for r in current(&t["RAWLAB"], RevisionRule::EveryUnique)? {
        let (code, _) = test_code(&r["ANALYTE"])?;
        let (_, x) = standard(&r["RESULT"], &r["UNIT"])?;
        if r["ACCESSION"] == "S001-03" || r["RESULT"].starts_with('<') || !r["REASON"].is_empty() {
            let id = &r["ROWID"];
            out.fields(id, r, &["REV", "RESULT"]);
            out.text(id, "LBTESTCD", code);
            out.numeric(id, "LBSTRESN", x, COUNT_UNIT, 2);
            out.text(
                id,
                "LBSTAT",
                if r["REASON"] == "Specimen clotted" {
                    "NOT DONE"
                } else {
                    ""
                },
            );
        }
    }
    Ok(out)
}

pub fn visit(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Day 29 neutrophils");
    let dm = subjects(&t["DM"])?;
    let first = day(&dm.get(ONE).ok_or("Missing 001")?["RFXSTDTC"])?;
    let (mut pre, mut post) = (Vec::new(), Vec::new());
    for r in t["LB"]
        .iter()
        .filter(|r| r["USUBJID"] == ONE && r["LBTESTCD"] == "NEUT")
    {
        let Some(x) = number(r, "LBSTRESN")? else {
            continue;
        };
        let dt = day(&r["LBDTC"])?;
        let seq = integer(r, "LBSEQ")?;
        if predose(dt, &r["LBTPT"], first) {
            pre.push(((dt, seq), x));
        } else if let Some(dy) = maybe_int(r, "LBDY")? {
            if (dy - 29).abs() <= 3 {
                post.push((visit_rank(dy, 29, seq, true), x));
            }
        }
    }
    let ((_, bseq), base) = pre.into_iter().max_by_key(|r| r.0).ok_or("No baseline")?;
    let ((_, _, seq), x) = post
        .into_iter()
        .min_by_key(|r| r.0)
        .ok_or("No day-29 value")?;
    let (chg, pct) = change(Some(x), Some(base), true);
    out.numeric(ONE, "baseline sequence", Some(bseq.into()), "sequence", 0);
    out.numeric(ONE, "selected sequence", Some(seq.into()), "sequence", 0);
    out.numeric(ONE, "CHG", chg, COUNT_UNIT, 2);
    out.numeric(ONE, "PCHG", pct, "%", 2);
    Ok(out)
}

pub fn event_steps(t: &Tables) -> Result<Report> {
    let mut out = Report::new("OS");
    for (arm, rows) in os_by_arm(&t["ADTTE"])? {
        let curve = km(&rows);
        out.numeric(arm, "median", median(&curve).map(f64::from), "days", 0);
        for step in curve.iter().filter(|s| s.events > 0).take(4) {
            let group = format!("{arm} day {}", step.time);
            out.count(&group, "leaving", step.events + step.censored);
            out.count(&group, "events", step.events);
            out.count(&group, "at risk", step.risk);
            out.count(&group, "censored", step.censored);
            out.numeric(&group, "survival", Some(step.survival), "probability", 6);
            out.numeric(&group, "lower 95%", Some(step.bounds.0), "probability", 7);
            out.numeric(&group, "upper 95%", Some(step.bounds.1), "probability", 7);
        }
    }
    Ok(out)
}

pub fn incidence(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Upper digestive symptoms");
    let safety = index(t["ADSL"].iter().filter(|r| r["SAFFL"] == "Y"), &["USUBJID"])?;
    for arm in ARMS {
        let n = safety.values().filter(|r| r["TRT01A"] == arm).count();
        let mut people = BTreeSet::new();
        let mut episodes = 0;
        for r in t["ADAE"].iter().filter(|r| {
            r["TRTEMFL"] == "Y" && r["AEDECOD"] == "Upper digestive symptoms" && r["TRT01A"] == arm
        }) {
            let id = r["USUBJID"].as_str();
            if !safety.contains_key(&vec![id]) {
                return Err(format!("{id} outside safety set"));
            }
            people.insert(id);
            episodes += 1;
            if id == ONE {
                out.fields(
                    &format!("001 AE {}", r["AESEQ"]),
                    r,
                    &["AESTDTC", "AETOXGR"],
                );
            }
        }
        if n > 0 {
            out.count(arm, "treated", n);
            out.count(arm, "people", people.len());
            out.count(arm, "episodes", episodes);
            out.numeric(
                arm,
                "percent",
                Some(100.0 * people.len() as f64 / n as f64),
                "%",
                1,
            );
        }
    }
    Ok(out)
}

pub fn source_links(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Source link check");
    let lb = index(&t["LB"], &["USUBJID", "LBSEQ"])?;
    let unresolved = |r: &Row| {
        lb.get(&vec![&r["USUBJID"][..], &r["SRCSEQ"][..]])
            .is_none_or(|b| b["LBTESTCD"] != r["PARAMCD"])
    };
    let mut altered = t["ADLB"].first().ok_or("No record to alter")?.clone();
    altered.insert("SRCSEQ".into(), "-1".into());
    if unresolved(&altered) {
        out.fields(
            "Deliberate finding",
            &altered,
            &["STUDYID", "USUBJID", "SRCSEQ", "PARAMCD"],
        );
    }
    if t["ADLB"].iter().any(unresolved) {
        return Err("Unresolved link in original ADLB".into());
    }
    out.count("Original", "unresolved", 0);
    Ok(out)
}

pub fn rank_records(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Day 29 rank");
    let mut rows = Vec::new();
    let mut best = BTreeMap::new();
    for r in &t["ADLB"] {
        if maybe_int(r, "AVISITN")? != Some(29) || number(r, "AVAL")?.is_none() {
            continue;
        }
        let k = (&r["USUBJID"], &r["PARAMCD"]);
        let rank = visit_rank(integer(r, "ADY")?, 29, integer(r, "SRCSEQ")?, true);
        rows.push((k, rank, r));
        let chosen = best.entry(k).or_insert(rank);
        *chosen = (*chosen).min(rank);
    }
    // Sorting whole rows and reducing by minimum rank must choose the same source.
    rows.sort_by_key(|&(k, rank, _)| (k, rank));
    rows.dedup_by_key(|r| r.0);
    for (k, rank, r) in rows {
        if best[&k] != rank || r["ANL01FL"] != "Y" {
            return Err("Visit ranking disagrees".into());
        }
        out.numeric(
            &format!("{} {}", k.0, k.1),
            "SRCSEQ",
            Some(rank.2.into()),
            "sequence",
            0,
        );
    }
    Ok(out)
}

pub fn marker_risk(t: &Tables) -> Result<Report> {
    let mut out = Report::new("FLT3-ITD day 401");
    let tests = index(
        t["GF"]
            .iter()
            .filter(|r| r["GFSYM"] == "FLT3" && r["GFTESTCD"] == "DUPLCN"),
        &["USUBJID"],
    )?;
    let mut eligible = BTreeSet::new();
    for (id, r) in subjects(&t["ADSL"])? {
        let test = tests.get(&vec![id]).ok_or("Missing baseline FLT3 test")?;
        if r["FLT3"] != unknown(&test["GFSTRESC"]) || day(&test["GFDTC"])? > integer(r, "RANDDT")? {
            return Err(format!("Check FLT3 status and date for {id}"));
        }
        if r["FLT3"] == "POSITIVE" && r["ITTFL"] == "Y" {
            eligible.insert(id);
        }
    }
    let (mut at_risk, mut events, mut n) = (0, 0, 0);
    for r in t["ADTTE"]
        .iter()
        .filter(|r| r["PARAMCD"] == "OS" && eligible.contains(r["USUBJID"].as_str()))
    {
        n += 1;
        let x = observed(r)?;
        if x.experimental && x.time >= 401 {
            at_risk += 1;
            if x.time == 401 && x.event {
                events += 1;
                out.fields(&r["USUBJID"], r, &["AVAL", "EVNTDESC"]);
            }
        }
    }
    out.count("Both arms", "positive", n);
    out.count("Experimental", "at risk", at_risk);
    out.count("Experimental", "events", events);
    out.numeric(
        "Experimental",
        "multiplier",
        if at_risk > 0 {
            Some(1.0 - events as f64 / at_risk as f64)
        } else {
            None
        },
        "factor",
        6,
    );
    Ok(out)
}

pub fn clocks(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Inclusive durations for 001");
    let mut seen = BTreeSet::new();
    for r in t["ADTTE"].iter().filter(|r| r["USUBJID"] == ONE) {
        let endpoint = &r["PARAMCD"];
        let (start, end) = (integer(r, "STARTDT")?, integer(r, "ADT")?);
        let x = observed(r)?;
        if !seen.insert(endpoint) || x.time != end - start + 1 {
            return Err("Check endpoint key or duration".into());
        }
        out.text(endpoint, "STARTDT", &iso(start)?);
        out.text(endpoint, "ADT", &iso(end)?);
        out.numeric(endpoint, "AVAL", Some(x.time.into()), "days", 0);
        out.fields(endpoint, r, &["CNSR", "EVNTDESC"]);
    }
    for r in t["RS"].iter().filter(|r| r["USUBJID"] == ONE) {
        out.fields(&format!("RS {}", r["RSSEQ"]), r, &["RSDTC", "RSSTRESC"]);
    }
    Ok(out)
}
