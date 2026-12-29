//! Published counts and simulations remain separate even when they use the same genes.
use std::collections::{HashMap, HashSet};
type Counts = HashMap<String, u64>;
type Check<T> = Result<T, &'static str>;

fn count(c: &Counts, id: &str) -> Check<u64> {
    c.get(id)
        .copied()
        .ok_or("Check required IDs in cohorts.csv")
}

fn pct(n: u64, d: u64) -> Option<f64> {
    if d == 0 {
        None
    } else {
        Some(100.0 * n as f64 / d as f64)
    }
}

pub fn case_mix(c: &Counts) -> Check<Vec<Option<f64>>> {
    let all = count(c, "all")?;
    let malignant = count(c, "malignant")?;
    let mec = count(c, "mec")?;
    if count(c, "benign")? + malignant != all {
        return Err("Tumor counts do not reconcile");
    }
    Ok(vec![pct(mec, all), pct(mec, malignant)])
}

pub fn specimens(rows: &[(String, String, String)]) -> Check<(usize, usize, usize, usize, usize)> {
    let summarize = |include_repeat: bool| {
        let mut people = HashSet::new();
        let mut sites = HashSet::new();
        let mut unknown = HashSet::new();
        let mut specimens = 0;
        for (person, site, phase) in rows {
            if !include_repeat && phase == "Repeat biopsy at recurrence" {
                continue;
            }
            people.insert(person);
            if site == "Unknown" {
                unknown.insert(person);
            } else {
                sites.insert(site);
            }
            specimens += 1;
        }
        ((people, sites, unknown), specimens)
    };
    let (first, before) = summarize(false);
    let (all, after) = summarize(true);
    if first != all {
        return Err("The repeat biopsy changes the people or primary sites");
    }
    Ok((first.0.len(), first.1.len(), first.2.len(), before, after))
}

pub fn testing(rows: &[(String, String)]) -> (usize, usize, usize, usize, usize, usize) {
    let conclusive = |repeat: bool| {
        let mut positive = 0;
        let mut negative = 0;
        for (first, second) in rows {
            let call = if repeat { second } else { first };
            match call.as_str() {
                "ETV6::NTRK3" => positive += 1,
                "Negative" => negative += 1,
                _ => {}
            }
        }
        (positive, positive + negative)
    };
    let (a, n) = conclusive(false);
    let (b, m) = conclusive(true);
    let untested = rows.iter().filter(|(_, call)| call == "Not tested").count();
    let unresolved = rows.iter().filter(|(_, call)| call == "Unresolved").count();
    (a, n, b, m, untested, unresolved)
}

pub fn endpoint(visits: &[(u64, String)], horizon: u64) -> Check<(u64, bool)> {
    let observed = visits
        .iter()
        .filter(|(month, status)| *month <= horizon && status != "Missing");
    let first_event = observed
        .clone()
        .filter(|(_, status)| status == "Recurrence")
        .map(|v| v.0)
        .min();
    if let Some(month) = first_event {
        return Ok((month, true));
    }
    let last = observed
        .map(|v| v.0)
        .max()
        .ok_or("No observed visit in the window")?;
    Ok((last, false))
}

// Look up the percentages exactly as reported. There are no participant counts here.
pub fn outcomes(rows: &[(String, String, u64)]) -> Check<(u64, u64, u64)> {
    let lookup = |arm: &str, endpoint: &str| {
        rows.iter()
            .rev()
            .find(|(a, e, _)| a == arm && e == endpoint)
            .map(|r| r.2)
            .ok_or("Missing arm or endpoint")
    };
    Ok((
        lookup("Axitinib", "6-month PFS")?,
        lookup("Observation", "6-month PFS")?,
        lookup("Axitinib", "ORR")?,
    ))
}

pub fn origins(c: &Counts) -> Check<Vec<Option<f64>>> {
    let emc = count(c, "emc")?;
    let mutant = count(c, "mut")?;
    let variant = count(c, "q61r")?;
    let de_novo = count(c, "denovo")?;
    let precursor = count(c, "expa")?;
    let mutant_de_novo = count(c, "denovom")?;
    let mutant_precursor = count(c, "expam")?;
    if de_novo + precursor != emc || mutant_de_novo + mutant_precursor != mutant {
        return Err("Check the histology and origin totals");
    }
    Ok(vec![
        pct(mutant, emc),
        pct(variant, mutant),
        pct(variant, emc),
        pct(mutant_de_novo, de_novo),
        pct(mutant_precursor, precursor),
        pct(0, 0),
    ])
}

pub fn reverse(c: &Counts, profiles: &[(u64, u64)]) -> Check<(u64, u64, u64, u64, u64)> {
    let (mut both, mut hras, mut pik3ca) = (0, 0, 0);
    for &(h, p) in profiles {
        both += h * p;
        hras += h;
        pik3ca += p;
    }
    Ok((count(c, "sdcp")?, count(c, "sdcm")?, both, hras, pik3ca))
}

pub fn read_fractions(reads: &[(u64, u64)]) -> Check<Vec<Option<f64>>> {
    reads
        .iter()
        .map(|&(variant, depth)| {
            if variant > depth {
                return Err("Variant count exceeds depth");
            }
            Ok(pct(variant, depth))
        })
        .collect()
}

pub fn responses(c: &Counts) -> Check<(u64, u64, Vec<Option<f64>>)> {
    let treated = count(c, "protocol")? + count(c, "access")?;
    let partial = count(c, "pr")?;
    let stable = count(c, "sd")?;
    let evaluated = partial + stable + count(c, "pd")?;
    if treated != count(c, "tip")?
        || treated != evaluated + count(c, "ne")?
        || evaluated != count(c, "eval")?
    {
        return Err("Treatment and response groups do not reconcile");
    }
    Ok((
        treated,
        evaluated,
        vec![
            pct(partial, evaluated),
            pct(stable, evaluated),
            pct(partial + stable, evaluated),
        ],
    ))
}

pub fn selected_cases(
    c: &Counts,
    parent: &str,
    plan: &str,
) -> Check<(u64, u64, u64, u64, u64, u64)> {
    let evaluable = count(c, "fithe")?;
    let selected = count(c, "fitb")?;
    let salivary = count(c, "fits")?;
    if count(c, "fitpr")? + count(c, "fitsd")? != salivary
        || salivary > selected
        || selected > evaluable
    {
        return Err("Check the selected subgroup counts");
    }
    if parent != "fitb" || plan != "Sponsor forecast" {
        return Err("Check the selected subset and planned study");
    }
    Ok((
        count(c, "fit")?,
        count(c, "fite")?,
        count(c, "fith")?,
        evaluable,
        selected,
        salivary,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn assay_and_followup_gaps() {
        let calls = [
            ("Failed".into(), "ETV6::NTRK3".into()),
            ("Negative".into(), "Negative".into()),
            ("Unresolved".into(), "Unresolved".into()),
        ];
        assert_eq!(testing(&calls), (0, 1, 1, 2, 0, 1));
        let visits = [
            (24, "Recurrence".into()),
            (12, "Clear".into()),
            (18, "Missing".into()),
        ];
        assert_eq!(endpoint(&visits, 18), Ok((12, false)));
        assert_eq!(endpoint(&visits, 24), Ok((24, true)));
        assert!(endpoint(&visits, 10).is_err());
    }
    #[test]
    fn zero_missing_and_reversed_conditions() {
        assert_eq!(
            read_fractions(&[(0, 10), (0, 0), (12, 60)]).unwrap(),
            [Some(0.0), None, Some(20.0)]
        );
        assert!(read_fractions(&[(1, 0)]).is_err());
        let counts = Counts::from([("sdcp".into(), 13), ("sdcm".into(), 14)]);
        assert_eq!(
            reverse(&counts, &[(1, 1), (1, 0), (0, 1), (0, 1)]),
            Ok((13, 14, 1, 2, 3))
        );
    }
    #[test]
    fn repeats_keep_person_and_site() {
        let mut rows = vec![
            ("A".into(), "Unknown".into(), "Core".into()),
            (
                "A".into(),
                "Unknown".into(),
                "Repeat biopsy at recurrence".into(),
            ),
        ];
        assert_eq!(specimens(&rows), Ok((1, 0, 1, 1, 2)));
        rows[1].0 = "B".into();
        assert!(specimens(&rows).is_err());
    }
}
