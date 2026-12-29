//! Keep state, cohort and measurement units attached to the published summaries.
use std::collections::HashMap;
pub type Outcomes = HashMap<String, (f64, String)>;
type Check<T> = Result<T, &'static str>;

fn value(data: &Outcomes, id: &str, unit: &str) -> Check<f64> {
    let (x, measured) = data.get(id).ok_or("Missing outcome in outcomes.csv")?;
    if measured != unit {
        return Err("Check outcome units in outcomes.csv");
    }
    Ok(*x)
}

pub fn examinations(data: &Outcomes, denominators: [u64; 2]) -> Check<Vec<(f64, u64, f64)>> {
    let eligible = value(data, "ky_eval", "people")?;
    let mut rates = Vec::new();
    for (id, n) in ["ky_off", "ky_on"].into_iter().zip(denominators) {
        if n == 0 || n as f64 != eligible {
            return Err("Both examinations must use the efficacy group");
        }
        let improved = value(data, id, "people")?;
        rates.push((improved, n, 100.0 * improved / eligible));
    }
    Ok(rates)
}

pub fn unique_recipients(data: &Outcomes, original: &str, extension: &str) -> Check<f64> {
    if original != extension {
        return Err("Check the extension cohort link");
    }
    let recipients = value(data, "br_graft", "people")?;
    let entrants = value(data, "br_ext", "people")?;
    // The extension poster states that every entrant was in the original study.
    let overlap = entrants;
    Ok(recipients + entrants - overlap)
}

pub fn diary_change(data: &Outcomes) -> Check<f64> {
    let baseline = value(data, "br_thi0", "hours/day")?;
    let follow_up = value(data, "br_thi", "hours/day")?;
    let reported = value(data, "br_dhi", "hours/day")?;
    let change = follow_up - baseline;
    if format!("{change:.1}").parse::<f64>() != Ok(reported) {
        return Err("The higher-dose visit means disagree with the reported change");
    }
    Ok(change)
}

pub fn clinical_measures(data: &Outcomes) -> Check<(f64, f64, f64)> {
    let off = value(data, "ky_off_pts", "points")?;
    let on = value(data, "ky_on_pts", "points")?;
    let pet = value(data, "ky_pet", "%")?;
    Ok((off, on, pet))
}

pub fn safety(data: &Outcomes) -> Check<(f64, f64, f64, f64)> {
    let events = value(data, "asp_sae", "events")?;
    let affected = value(data, "asp_people", "person")?;
    let assessed = value(data, "st_end", "people")?;
    let recipients = value(data, "st_graft", "people")?;
    Ok((events, affected, assessed, recipients))
}

pub fn imaging(data: &Outcomes) -> Check<(f64, f64)> {
    let baseline = value(data, "ky_ki0", "Ki")?;
    let follow_up = value(data, "ky_ki1", "Ki")?;
    if baseline == 0.0 {
        return Err("Relative change needs a nonzero baseline");
    }
    let change = 100.0 * (follow_up - baseline) / baseline;
    Ok((change, value(data, "ky_pet", "%")?))
}

pub fn donor_units(data: &Outcomes) -> Check<(f64, f64)> {
    let lines = value(data, "qc_lines", "lines")?;
    let donors = value(data, "qc_donors", "donors")?;
    Ok((lines, donors))
}

pub fn clocks(
    terms: &HashMap<String, String>,
    windows: &HashMap<String, String>,
) -> Check<Vec<String>> {
    let mut labels = vec![terms.get("japan").ok_or("Missing Japanese term")?.clone()];
    for study in ["japanpm", "inspire", "expdite2"] {
        labels.push(windows.get(study).ok_or("Missing study window")?.clone());
    }
    Ok(labels)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn paired_denominators_and_cohort() {
        let mut rows = Outcomes::new();
        for (id, n) in [
            ("ky_eval", 6.0),
            ("ky_off", 4.0),
            ("ky_on", 5.0),
            ("br_graft", 12.0),
            ("br_ext", 12.0),
        ] {
            rows.insert(id.into(), (n, "people".into()));
        }
        let states = examinations(&rows, [6, 6]).unwrap();
        assert!((states[0].2 - 200.0 / 3.0).abs() < 1e-12);
        assert!(examinations(&rows, [6, 7]).is_err());
        assert_eq!(unique_recipients(&rows, "same", "same"), Ok(12.0));
        assert!(unique_recipients(&rows, "A", "B").is_err());
    }
    #[test]
    fn rounded_means_and_reported_summaries() {
        let mut rows = Outcomes::from([
            ("ky_ki0".into(), (0.0032, "Ki".into())),
            ("ky_ki1".into(), (0.0043, "Ki".into())),
            ("ky_pet".into(), (44.7, "%".into())),
            ("br_thi0".into(), (10.9, "hours/day".into())),
            ("br_thi".into(), (13.6, "hours/day".into())),
            ("br_dhi".into(), (2.7, "hours/day".into())),
        ]);
        let (change, reported) = imaging(&rows).unwrap();
        assert!((change - 34.375).abs() < 1e-12);
        assert_eq!(reported, 44.7);
        assert!((diary_change(&rows).unwrap() - 2.7).abs() < 1e-12);
        rows.insert("br_dhi".into(), (2.6, "hours/day".into()));
        assert!(diary_change(&rows).is_err());
    }
    #[test]
    fn units_are_not_exchangeable() {
        let rows = Outcomes::from([
            ("qc_lines".into(), (7.0, "lines".into())),
            ("qc_donors".into(), (3.0, "lines".into())),
        ]);
        assert!(donor_units(&rows).is_err());
    }
}
