use crate::{dates::*, labs::*, population::*, survival::*, table::*};
use std::collections::{BTreeMap, BTreeSet};

pub fn assignments(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Rebuilt populations");
    let starts = randomized(&t["DS"])?;
    let given = treated(&t["EX"])?;
    let (mut itt, mut safety) = (0, 0);
    let (mut absent, mut different) = (BTreeSet::new(), BTreeSet::new());
    for (id, r) in subjects(&t["DM"])? {
        let assigned = starts.contains_key(id);
        itt += usize::from(assigned);
        if let Some(dose) = given.get(id) {
            safety += 1;
            if dose.arm != r["ARM"] {
                different.insert(id);
            }
        } else if assigned {
            absent.insert(id);
        }
    }
    out.count("All", "randomized", itt);
    out.count("All", "treated", safety);
    out.ids("All", "nonstarters", &absent);
    out.ids("All", "different arm", &different);
    Ok(out)
}

pub fn study_days(t: &Tables) -> Result<Report> {
    let mut out = Report::new("AE study day");
    let (mut incomplete, mut no_ref, mut first) = (0, 0, 0);
    for (r, study) in t["AE"].iter().zip(check_days(t)?) {
        if complete(&r["AESTDTC"])?.is_none() {
            incomplete += 1;
        } else if study.is_none() {
            no_ref += 1;
        }
        if r["USUBJID"] == ONE && first < 2 {
            first += 1;
            out.numeric(
                ONE,
                &format!("onset {first}"),
                study.map(f64::from),
                "day",
                0,
            );
        }
    }
    out.count("All", "incomplete onset", incomplete);
    out.count("All", "complete onset without reference", no_ref);
    Ok(out)
}

pub fn audit_labs(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Lab reconciliation");
    let mut lb = index(&t["LB"], &["USUBJID", "LBREFID", "LBTESTCD"])?;
    let reports = current(&t["RAWLAB"], RevisionRule::FinalUnique)?;
    let mut missing = 0;
    for r in &reports {
        let (test, _) = test_code(&r["ANALYTE"])?;
        let (_, x) = standard(&r["RESULT"], &r["UNIT"])?;
        let k = vec![r["ID"].as_str(), r["ACCESSION"].as_str(), test];
        let tab = lb
            .remove(&k)
            .ok_or_else(|| format!("No matching LB record for {k:?}"))?;
        if !close(x, number(tab, "LBSTRESN")?) {
            return Err(format!("LBSTRESN disagrees for {k:?}"));
        }
        missing += usize::from(x.is_none());
        if integer(r, "REV")? > 1 {
            out.numeric(&r["ROWID"], "revised result", x, COUNT_UNIT, 2);
        }
    }
    if !lb.is_empty() {
        return Err("Unmatched LB record".into());
    }
    out.count("All", "accepted", reports.len());
    out.count("All", "no exact value", missing);
    Ok(out)
}

pub fn baselines(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Neutrophil baseline");
    let safety = index(t["ADSL"].iter().filter(|r| r["SAFFL"] == "Y"), &["USUBJID"])?;
    let mut selected = BTreeMap::new();
    for r in t["LB"]
        .iter()
        .filter(|r| r["LBTESTCD"] == "NEUT" && r["LBSTRESU"] == COUNT_UNIT)
    {
        let id = r["USUBJID"].as_str();
        let Some(person) = safety.get(&vec![id]) else {
            continue;
        };
        let Some(x) = number(r, "LBSTRESN")? else {
            continue;
        };
        let draw = day(&r["LBDTC"])?;
        if predose(draw, &r["LBTPT"], integer(person, "TRTSDT")?) {
            let rank = (draw, integer(r, "LBSEQ")?);
            let best = selected.entry(id).or_insert((rank, x));
            if rank > best.0 {
                *best = (rank, x);
            }
        }
    }
    let missing = safety
        .keys()
        .map(|k| k[0])
        .filter(|id| !selected.contains_key(id))
        .collect();
    out.count("Treated", "selected", selected.len());
    out.numeric(
        ONE,
        "baseline",
        selected.get(ONE).map(|b| b.1),
        COUNT_UNIT,
        2,
    );
    out.ids("Treated", "missing", &missing);
    Ok(out)
}

pub fn changes(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Post-dose changes");
    let mut lab = index(&t["LB"], &["USUBJID", "LBSEQ"])?;
    let (mut changes, mut percentages, mut zero) = (0, 0, 0);
    for r in &t["ADLB"] {
        let src = lab
            .remove(&key(r, &["USUBJID", "SRCSEQ"])?)
            .ok_or("Missing or repeated LB source")?;
        if r["SRCDOM"] != "LB" {
            return Err("Expected LB source".into());
        }
        let dy = maybe_int(r, "ADY")?;
        let post = dy.is_some_and(|d| d >= 1 && !(d == 1 && src["LBTPT"] == "PREDOSE"));
        let base = number(r, "BASE")?;
        let (chg, pct) = change(number(r, "AVAL")?, base, post);
        if !close(chg, number(r, "CHG")?) || !close(pct, number(r, "PCHG")?) {
            return Err(format!("Check CHG and PCHG for {}", r["USUBJID"]));
        }
        changes += usize::from(chg.is_some());
        percentages += usize::from(pct.is_some());
        zero += usize::from(chg.is_some() && base == Some(0.0));
        if r["USUBJID"] == ONE && r["PARAMCD"] == "NEUT" && dy == Some(8) {
            out.numeric(ONE, "day 8 CHG", chg, COUNT_UNIT, 2);
            out.numeric(ONE, "day 8 PCHG", pct, "%", 2);
        }
    }
    out.count("All", "changes", changes);
    out.count("All", "percentages", percentages);
    out.count("All", "zero baseline changes", zero);
    Ok(out)
}

pub fn visit_ties(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Neutrophils within three days of day 29");
    let mut candidates = BTreeMap::new();
    for r in t["ADLB"].iter().filter(|r| r["PARAMCD"] == "NEUT") {
        let (Some(dy), Some(x)) = (maybe_int(r, "ADY")?, number(r, "AVAL")?) else {
            continue;
        };
        if (dy - 29).abs() <= 3 {
            let seq = integer(r, "SRCSEQ")?;
            candidates
                .entry(&r["USUBJID"])
                .or_insert_with(Vec::new)
                .push((dy, seq, x, r));
        }
    }
    let mut changed = 0;
    for (id, rows) in &candidates {
        let pick = |early| {
            rows.iter()
                .min_by_key(|&&(dy, seq, _, _)| visit_rank(dy, 29, seq, early))
                .unwrap()
        };
        let (first, last) = (pick(true), pick(false));
        if first.3["AVISITN"] != "29" || first.3["ANL01FL"] != "Y" {
            return Err(format!("Day-29 selection disagrees for {id}"));
        }
        if first.1 != last.1 {
            changed += 1;
            for (label, r) in [("early", first), ("late", last)] {
                out.numeric(id, &format!("{label} day"), Some(r.0.into()), "day", 0);
                out.numeric(id, &format!("{label} AVAL"), Some(r.2), COUNT_UNIT, 2);
            }
        }
    }
    out.count("All", "selected", candidates.len());
    out.count("All", "changed", changed);
    Ok(out)
}

pub fn emergence(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Treatment-emergent events");
    let pop = subjects(&t["ADSL"])?;
    let mut check = index(&t["ADAE"], &["USUBJID", "AESEQ"])?;
    let mut prior = BTreeMap::new();
    let mut segments = Vec::new();
    for r in &t["AE"] {
        let id = r["USUBJID"].as_str();
        let person = pop.get(id).ok_or("AE without ADSL")?;
        let group = (id, nonblank(r, "AEGRPID")?);
        let grade = integer(r, "AETOXGR")?;
        let (lo, mut hi) = onset_bounds(&r["AESTDTC"])?;
        if let Some(end) = optional_day(&r["AEENDTC"])? {
            hi = hi.min(end);
        }
        let start = maybe_int(person, "TRTSDT")?;
        let stop = maybe_int(person, "TRTEDT")?.map(|n| n + 30);
        let death = maybe_int(person, "DTHDT")?;
        if r["AESTDTC"].len() == 10 && start.is_some_and(|s| lo < s) {
            let max = prior.entry(group).or_insert(grade);
            *max = (*max).max(grade);
        }
        let overlap = start
            .zip(stop)
            .is_some_and(|(a, b)| hi >= a && lo <= death.unwrap_or(b).min(b) && lo <= hi);
        segments.push((r, person, group, grade, overlap));
    }
    let mut counts = BTreeMap::new();
    let mut example = 0;
    for (r, person, group, grade, overlap) in segments {
        let flag = overlap && prior.get(&group).is_none_or(|&g| grade > g);
        let reference = check
            .remove(&key(r, &["USUBJID", "AESEQ"])?)
            .ok_or("Missing or duplicate AE link")?;
        if flag != (reference["TRTEMFL"] == "Y") {
            return Err(format!("TRTEMFL disagrees for {group:?}"));
        }
        if flag {
            let (events, people) = counts
                .entry(&person["TRT01A"])
                .or_insert((0, BTreeSet::new()));
            *events += 1;
            people.insert(group.0);
            if group.0 == ONE {
                example += 1;
                out.text(ONE, &format!("episode {example}"), &r["AESEQ"]);
            }
        }
    }
    if !check.is_empty() {
        return Err("Unmatched ADAE record".into());
    }
    for (arm, (events, people)) in counts {
        out.count(arm, "events", events);
        out.count(arm, "people", people.len());
    }
    Ok(out)
}

pub fn censoring(t: &Tables) -> Result<Report> {
    let mut out = Report::new("OS evidence through 2026-06-30");
    let cut = day("2026-06-30")?;
    let starts = randomized(&t["DS"])?;
    let dm = subjects(&t["DM"])?;
    let (last, contact) = last_alive(t, &t["LB"], &starts, cut, false)?;
    let mut os = index(
        t["ADTTE"].iter().filter(|r| r["PARAMCD"] == "OS"),
        &["USUBJID"],
    )?;
    let (mut events, mut censored, mut shorter) = (0, 0, 0);
    for (id, start) in starts {
        let r = dm.get(id).ok_or("No DM for randomized person")?;
        if start > cut {
            continue;
        }
        let death = optional_day(&r["DTHDTC"])?;
        if death.is_some_and(|d| d < start) {
            return Err("Death before randomization".into());
        }
        let event = death.filter(|&d| d <= cut);
        let end = event.unwrap_or(last[id].when);
        let days = end - start + 1;
        let x = observed(os.remove(&vec![id]).ok_or("No OS record")?)?;
        if days != x.time || event.is_some() != x.event {
            return Err(format!("OS disagrees for {id}"));
        }
        if event.is_some() {
            events += 1;
        } else {
            censored += 1;
            shorter += usize::from(contact[id] < end);
        }
        if id == ONE {
            out.numeric(ONE, "OS", Some(days.into()), "days", 0);
        }
    }
    if !os.is_empty() {
        return Err("Unexpected OS records".into());
    }
    out.count("All", "events", events);
    out.count("All", "censors", censored);
    out.count("All", "shortened", shorter);
    Ok(out)
}

pub fn day365(t: &Tables) -> Result<Report> {
    let mut out = Report::new("OS at day 365");
    for (arm, rows) in os_by_arm(&t["ADTTE"])? {
        let at_risk = rows.iter().filter(|r| r.time >= 365).count();
        let survival = at_horizon(&km(&rows), 365);
        out.numeric(arm, "survival", survival, "probability", 6);
        out.count(arm, "at risk", at_risk);
        if survival.is_none() {
            out.text(arm, "support", "No observed follow-up at this horizon");
        }
    }
    Ok(out)
}

pub fn marker_deaths(t: &Tables) -> Result<Report> {
    let mut out = Report::new("FLT3-ITD and OS");
    let raw = t["RAWBIO"]
        .iter()
        .filter(|r| r["GENE"] == "FLT3" && r["TARGET"] == "Internal tandem duplication");
    let mut specimens = index(raw, &["ID", "SPECIMEN"])?;
    let people = subjects(&t["ADSL"])?;
    let mut last = BTreeMap::new();
    for test in t["GF"].iter().filter(|r| {
        r["GFSYM"] == "FLT3" && r["GFTESTCD"] == "DUPLCN" && r["GFTSTDTL"] == "DETECTION"
    }) {
        let id = test["USUBJID"].as_str();
        let r = specimens
            .remove(&key(test, &["USUBJID", "GFREFID"])?)
            .ok_or("Unmatched or duplicate specimen")?;
        let call = match (r["QC"].as_str(), r["CALL"].as_str()) {
            ("Pass", "Detected") => "POSITIVE",
            ("Pass", "Not detected") => "NEGATIVE",
            ("Pass", _) => return Err("Unexpected call for passing assay".into()),
            _ => "UNKNOWN",
        };
        if r["COLLECTED"] != test["GFDTC"] || call != unknown(&test["GFSTRESC"]) {
            return Err(format!("Check GF for {id}"));
        }
        let rand = integer(people.get(id).ok_or("Unmatched GF subject")?, "RANDDT")?;
        let rank = (day(&test["GFDTC"])?, integer(test, "GFSEQ")?);
        if rank.0 <= rand {
            let selected = last.entry(id).or_insert((rank, call));
            if rank > selected.0 {
                *selected = (rank, call);
            }
        }
    }
    if !specimens.is_empty() {
        return Err("Unmatched RAWBIO specimens".into());
    }
    let mut os = index(
        t["ADTTE"]
            .iter()
            .filter(|r| r["PARAMCD"] == "OS" && r["ITTFL"] == "Y"),
        &["USUBJID"],
    )?;
    let mut groups = BTreeMap::new();
    for (id, r) in people.into_iter().filter(|(_, r)| r["ITTFL"] == "Y") {
        let marker = last.get(id).map_or("UNKNOWN", |x| x.1);
        if marker != r["FLT3"] {
            return Err(format!("ADSL marker disagrees for {id}"));
        }
        let follow = observed(os.remove(&vec![id]).ok_or("No OS record")?)?;
        let (people, events) = groups.entry((&r["TRT01P"], marker)).or_insert((0, 0));
        *people += 1;
        *events += usize::from(follow.event);
    }
    if !os.is_empty() {
        return Err("Unexpected OS participant".into());
    }
    for ((arm, marker), (n, d)) in groups {
        let group = format!("{arm} {marker}");
        out.count(&group, "people", n);
        out.count(&group, "deaths", d);
    }
    Ok(out)
}
