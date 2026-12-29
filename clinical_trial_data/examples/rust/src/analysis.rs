use crate::{dates::*, population::*, survival::*, table::*};
use std::collections::{BTreeMap, BTreeSet};

fn mean(values: &[f64]) -> Option<f64> {
    (!values.is_empty()).then(|| values.iter().sum::<f64>() / values.len() as f64)
}

pub fn selected_change(adlb: &[Row], out: &mut Report) -> Result<()> {
    let selected = adlb.iter().filter(|r| {
        r["PARAMCD"] == "NEUT" && r["AVISITN"] == "29" && r["ANL01FL"] == "Y" && r["SAFFL"] == "Y"
    });
    let mut groups = BTreeMap::new();
    for r in index(selected, &["STUDYID", "USUBJID"])?.into_values() {
        let chg = number(r, "CHG")?;
        let expected = number(r, "AVAL")?
            .zip(number(r, "BASE")?)
            .map(|(v, b)| v - b);
        if !close(chg, expected) {
            return Err(format!("Check selected change for {}", r["USUBJID"]));
        }
        let values = groups.entry(&r["TRT01A"]).or_insert_with(Vec::new);
        if let Some(x) = chg {
            values.push(x);
        }
    }
    for (arm, values) in groups {
        out.count(arm, "measured changes", values.len());
        out.numeric(arm, "mean change", mean(&values), COUNT_UNIT, 4);
    }
    Ok(())
}

pub fn day29(t: &Tables) -> Result<Report> {
    let mut out = Report::new("Day 29 neutrophil change");
    selected_change(&t["ADLB"], &mut out)?;
    Ok(out)
}

pub fn membership(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADSL");
    let doses = treated(&t["EX"])?;
    let mut counts = BTreeMap::new();
    for (id, r) in subjects(&t["ADSL"])? {
        let first = doses.get(id);
        let actual = first.map_or("", |d| d.arm);
        if r["SAFFL"] != flag(first.is_some()) || r["TRT01A"] != actual {
            return Err(format!("Check first positive EX for {id}"));
        }
        *counts.entry((&r["TRT01P"], &r["SAFFL"])).or_insert(0) += 1;
        if first.is_some() && r["TRT01P"] != actual {
            out.fields(id, r, &["STUDYID", "TRT01P", "TRT01A"]);
        }
    }
    for ((arm, flag), n) in counts {
        out.count(arm, &format!("SAFFL {flag}"), n);
    }
    Ok(())
}

pub fn episodes(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADAE");
    let safety = index(t["ADSL"].iter().filter(|r| r["SAFFL"] == "Y"), &["USUBJID"])?;
    let mut groups = BTreeMap::new();
    for r in t["ADAE"].iter().filter(|r| r["TRTEMFL"] == "Y") {
        let id = r["USUBJID"].as_str();
        if !safety.contains_key(&vec![id]) {
            return Err("Emergent event outside safety set".into());
        }
        let (n, people) = groups
            .entry((&r["TRT01A"], &r["AEDECOD"]))
            .or_insert((0, BTreeSet::new()));
        *n += 1;
        people.insert(id);
    }
    for ((arm, term), (n, people)) in groups {
        let denom = safety.values().filter(|r| &r["TRT01A"] == arm).count();
        if people.len() > denom {
            return Err("Participants exceed safety denominator".into());
        }
        let label = format!("{arm} / {term}");
        out.count(&label, "episodes", n);
        out.count(&label, "participants", people.len());
        out.count(&label, "treated", denom);
        out.numeric(
            &label,
            "percent",
            Some(100.0 * people.len() as f64 / denom as f64),
            "%",
            2,
        );
    }
    Ok(())
}

pub fn shifts(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADLB");
    let neut = t["ADLB"].iter().filter(|r| r["PARAMCD"] == "NEUT");
    let baseline = index(neut.clone().filter(|r| r["ABLFL"] == "Y"), &["USUBJID"])?;
    let worst = index(neut.clone().filter(|r| r["WORSTFL"] == "Y"), &["USUBJID"])?;
    for r in neut {
        if number(r, "BASE")? == Some(0.0) && number(r, "PCHG")?.is_some() {
            return Err("PCHG at zero baseline".into());
        }
    }
    let mut counts = BTreeMap::new();
    let mut bases = BTreeSet::new();
    let mut ends = BTreeSet::new();
    for r in t["ADSL"].iter().filter(|r| r["SAFFL"] == "Y") {
        let k = vec![r["USUBJID"].as_str()];
        let before = baseline
            .get(&k)
            .map(|r| r["BTOXGR"].as_str())
            .filter(|s| !s.is_empty())
            .unwrap_or("Missing");
        let after = worst
            .get(&k)
            .map(|r| r["ATOXGR"].as_str())
            .filter(|s| !s.is_empty())
            .unwrap_or("Missing");
        bases.insert(before);
        ends.insert(after);
        *counts.entry((before, after)).or_insert(0) += 1;
    }
    for b in bases {
        for &a in &ends {
            out.count(
                &format!("baseline {b}"),
                &format!("worst {a}"),
                *counts.get(&(b, a)).unwrap_or(&0),
            );
        }
    }
    Ok(())
}

pub fn weight(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADVS");
    if t["ADVS"]
        .iter()
        .any(|r| r["PARAMCD"] == "TEMP" && !r["PCHG"].is_empty())
    {
        return Err("A Celsius ratio is undefined".into());
    }
    let selected = t["ADVS"].iter().filter(|r| {
        r["PARAMCD"] == "WEIGHT" && r["AVISITN"] == "29" && r["ANL01FL"] == "Y" && r["SAFFL"] == "Y"
    });
    let mut groups = BTreeMap::new();
    for r in index(selected, &["USUBJID"])?.into_values() {
        let group = groups.entry(&r["TRT01A"]).or_insert_with(Vec::new);
        if let Some(x) = number(r, "CHG")? {
            group.push(x);
        }
    }
    for (arm, values) in groups {
        let n = values.len();
        let avg = mean(&values);
        let sd = (n > 1).then(|| {
            (values
                .iter()
                .map(|v| (v - avg.unwrap()).powi(2))
                .sum::<f64>()
                / (n - 1) as f64)
                .sqrt()
        });
        out.count(arm, "measured changes", n);
        out.numeric(arm, "mean", avg, "kg", 6);
        out.numeric(arm, "sample SD", sd, "kg", 6);
    }
    Ok(())
}

pub fn duration(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADEX");
    let mut intervals = BTreeMap::new();
    for r in &t["ADEX"] {
        intervals
            .entry(&r["USUBJID"])
            .or_insert_with(Vec::new)
            .push((integer(r, "ADT")?, integer(r, "AENDT")?));
    }
    let mut groups = BTreeMap::new();
    for r in t["ADSL"].iter().filter(|r| r["SAFFL"] == "Y") {
        if let Some(visits) = intervals.get_mut(&r["USUBJID"]) {
            let (days, _) = covered(visits)?;
            groups
                .entry(&r["TRT01A"])
                .or_insert_with(Vec::new)
                .push(f64::from(days));
        }
    }
    for (arm, mut days) in groups {
        days.sort_by(f64::total_cmp);
        let n = days.len();
        let middle = (days[(n - 1) / 2] + days[n / 2]) / 2.0;
        out.count(arm, "people", n);
        out.numeric(arm, "median", Some(middle), "days", 1);
        out.numeric(arm, "mean", mean(&days), "days", 6);
    }
    Ok(())
}

pub fn medications(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADCM");
    let mut groups = BTreeMap::new();
    for r in t["ADCM"]
        .iter()
        .filter(|r| r["SAFFL"] == "Y" && r["ONTRTFL"] == "Y")
    {
        let (n, people) = groups
            .entry((&r["TRT01A"], &r["CMCAT"]))
            .or_insert((0, BTreeSet::new()));
        *n += 1;
        people.insert(&r["USUBJID"]);
    }
    for ((arm, category), (n, people)) in groups {
        let group = format!("{arm} / {category}");
        out.count(&group, "people", people.len());
        out.count(&group, "courses", n);
    }
    Ok(())
}

pub fn response_rates(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADRS");
    let flags = index(
        t["ADRS"]
            .iter()
            .filter(|r| matches!(r["PARAMCD"].as_str(), "RESP" | "CR") && r["ITTFL"] == "Y"),
        &["USUBJID", "PARAMCD"],
    )?;
    let mut groups = BTreeMap::new();
    for r in t["ADSL"].iter().filter(|r| r["ITTFL"] == "Y") {
        let id = r["USUBJID"].as_str();
        let mut broad = false;
        for param in ["RESP", "CR"] {
            let answer = &flags.get(&vec![id, param]).ok_or("Missing response flag")?["AVALC"];
            if !matches!(answer.as_str(), "Y" | "N") {
                return Err("Expected binary response flag".into());
            }
            if param == "RESP" {
                broad = answer == "Y";
            } else if answer == "Y" && !broad {
                return Err("Strict CR outside broad remission".into());
            }
            let (n, total) = groups.entry((param, &r["TRT01P"])).or_insert((0, 0));
            *n += usize::from(answer == "Y");
            *total += 1;
        }
    }
    for ((param, arm), (n, total)) in groups {
        let group = format!("{param} {arm}");
        out.count(&group, "responders", n);
        out.count(&group, "randomized", total);
        out.numeric(
            &group,
            "rate",
            Some(n as f64 / total as f64),
            "proportion",
            6,
        );
    }
    Ok(())
}

pub fn endpoints(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ADTTE");
    let mut groups = BTreeMap::new();
    for r in index(&t["ADTTE"], &["USUBJID", "PARAMCD"])?.into_values() {
        let x = observed(r)?;
        if x.time != integer(r, "ADT")? - integer(r, "STARTDT")? + 1 {
            return Err("Noninclusive duration".into());
        }
        groups
            .entry((&r["PARAMCD"], &r["TRT01P"]))
            .or_insert_with(Vec::new)
            .push(x);
    }
    for ((endpoint, arm), data) in groups {
        let curve = km(&data);
        let group = format!("{endpoint} {arm}");
        out.count(&group, "people", data.len());
        out.numeric(&group, "median", median(&curve).map(f64::from), "days", 0);
    }
    Ok(())
}

pub fn biomarkers(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("Biomarkers");
    let tests = index(
        t["GF"].iter().filter(|r| r["GFSYM"] == "FLT3"),
        &["USUBJID"],
    )?;
    let people = subjects(&t["ADSL"])?;
    let mut groups = BTreeMap::new();
    for r in t["ADTTE"].iter().filter(|r| r["PARAMCD"] == "OS") {
        let id = r["USUBJID"].as_str();
        let call = tests
            .get(&vec![id])
            .map_or("UNKNOWN", |r| unknown(&r["GFSTRESC"]));
        if call != people.get(id).ok_or("Missing subject")?["FLT3"] {
            return Err(format!("Check biomarker for {id}"));
        }
        groups
            .entry((call, &r["TRT01P"]))
            .or_insert_with(Vec::new)
            .push(observed(r)?);
    }
    for ((call, arm), data) in groups {
        let group = format!("{call} {arm}");
        out.count(&group, "people", data.len());
        out.numeric(
            &group,
            "S(365)",
            at_horizon(&km(&data), 365),
            "probability",
            6,
        );
    }
    Ok(())
}

pub fn solid_panel(t: &Tables, out: &mut Report) -> Result<()> {
    out.section("ORR");
    let scans = index(&t["scans"], &["id"])?;
    for both in [true, false] {
        let group = if both { "both" } else { "either" };
        let (mut responded, mut evaluable) = (0, 0);
        for r in scans.values() {
            let visits = [&r["day57"], &r["day113"]];
            let successes = visits.map(|v| matches!(v.as_str(), "PR" | "CR"));
            if visits
                .iter()
                .any(|v| matches!(v.as_str(), "PR" | "CR" | "SD" | "PD"))
            {
                evaluable += 1;
            }
            let response = if both {
                successes.iter().all(|&v| v)
            } else {
                successes.iter().any(|&v| v)
            };
            responded += usize::from(response);
        }
        out.count(group, "responders", responded);
        for (name, n) in [("all", scans.len()), ("evaluable", evaluable)] {
            out.count(group, &format!("{name} scans"), n);
            out.numeric(
                group,
                name,
                if n > 0 {
                    Some(responded as f64 / n as f64)
                } else {
                    None
                },
                "proportion",
                6,
            );
        }
    }
    Ok(())
}

pub fn summarize(t: &Tables) -> Result<Report> {
    let mut out = Report::default();
    membership(t, &mut out)?;
    episodes(t, &mut out)?;
    shifts(t, &mut out)?;
    weight(t, &mut out)?;
    duration(t, &mut out)?;
    medications(t, &mut out)?;
    response_rates(t, &mut out)?;
    endpoints(t, &mut out)?;
    biomarkers(t, &mut out)?;
    solid_panel(t, &mut out)?;
    Ok(out)
}

pub fn operations(t: &Tables) -> Result<Report> {
    let mut out = Report::new("CSV input checks");
    let people = subjects(&t["ADSL"])?;
    for (id, r) in subjects(&t["DM"])? {
        let sid = nonblank(r, "SUBJID")?;
        if !id.ends_with(&format!("-{sid}")) {
            return Err(format!("Lost text identifier {sid}"));
        }
        let a = people.get(id).ok_or("Missing ADSL subject")?;
        if optional_day(&r["RFXSTDTC"])? != maybe_int(a, "TRTSDT")? {
            return Err(format!("First dose date disagrees for {id}"));
        }
    }
    out.count(
        "ADSL",
        "treated",
        people.values().filter(|r| r["SAFFL"] == "Y").count(),
    );
    // Pivot each wide measurement pair and reconcile the resulting observations by source fields.
    let mut vs = index(&t["VS"], &["USUBJID", "VSDTC", "VISITNUM", "VSTESTCD"])?;
    for r in &t["RAWVITAL"] {
        for (k, test, unit) in [("WEIGHT_KG", "WEIGHT", "kg"), ("TEMP_C", "TEMP", "C")] {
            let id = vec![r["ID"].as_str(), &r["OBSERVED"], &r["VISIT"], test];
            let tab = vs.remove(&id).ok_or_else(|| format!("No VS for {id:?}"))?;
            if tab["VSTPT"] != r["TIMING"]
                || tab["VSSTRESU"] != unit
                || !close(number(tab, "VSSTRESN")?, number(r, k)?)
            {
                return Err(format!("VS disagrees for {}", r["ROWID"]));
            }
        }
    }
    if !vs.is_empty() {
        return Err("Extra VS records".into());
    }
    out.count("VS", "matched observations", t["VS"].len());
    out.section("OS by planned arm");
    let groups = os_by_arm(&t["ADTTE"])?;
    for (arm, records) in &groups {
        let steps = km(records);
        out.numeric(arm, "S(365)", at_horizon(&steps, 365), "probability", 6);
        if *arm == "Control" {
            if let Some(step) = steps.iter().find(|s| s.time == 118) {
                let group = "Control day 118";
                out.count(group, "at risk", step.risk);
                out.count(group, "events", step.events);
                out.count(group, "censored", step.censored);
                out.count(group, "remaining", step.risk - step.events - step.censored);
                out.numeric(
                    group,
                    "multiplier",
                    Some(1.0 - step.events as f64 / step.risk as f64),
                    "factor",
                    6,
                );
                out.numeric(group, "survival", Some(step.survival), "probability", 6);
            }
        }
    }
    let rows: Vec<_> = groups.into_values().flatten().collect();
    compare_arms(&rows, &mut out);
    Ok(out)
}
