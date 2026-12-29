//! Each output carries its population, unit, and denominator when applicable.
use std::collections::{BTreeMap, HashMap};

pub type Record = HashMap<String, String>;
pub type Measure = (String, String, Option<f64>, String, String, String, String);
pub type Table = Result<Vec<Measure>, String>;

fn field<'a>(row: &'a Record, k: &str) -> Result<&'a str, String> {
    row.get(k)
        .map(String::as_str)
        .ok_or_else(|| format!("Missing field {k}"))
}
fn num(r: &Record, k: &str) -> Result<f64, String> {
    field(r, k)?
        .parse()
        .map_err(|_| format!("Missing or invalid {k}"))
}
fn integer(r: &Record, k: &str) -> Result<f64, String> {
    field(r, k)?
        .parse::<i64>()
        .map(|x| x as f64)
        .map_err(|_| format!("Expected an integer in {k}"))
}
fn positive(value: f64, k: &str) -> Result<f64, String> {
    if value <= 0. {
        return Err(format!("{k} must be positive"));
    }
    Ok(value)
}
fn result(
    group: &str,
    name: &str,
    value: Option<f64>,
    unit: &str,
    numerator: &str,
    denominator: &str,
    basis: &str,
) -> Measure {
    (
        group.into(),
        name.into(),
        value,
        unit.into(),
        numerator.into(),
        denominator.into(),
        basis.into(),
    )
}

pub fn counts(rows: &[Record]) -> Table {
    rows.iter()
        .map(|r| {
            let absolute = integer(r, "lymphocytes_per_ul")? * num(r, "b_percent")? / 100.;
            Ok(result(
                field(r, "sample")?,
                "B cell count",
                Some(absolute),
                "cells/uL",
                "",
                "",
                "",
            ))
        })
        .collect()
}

pub fn tissue(rows: &[Record]) -> Table {
    let mut sites = Vec::new();
    for r in rows {
        let site = field(r, "tissue")?;
        if !sites.contains(&site) {
            sites.push(site);
        }
    }
    let mut out = Vec::new();
    for site in sites {
        let mut donors: BTreeMap<&str, [f64; 3]> = BTreeMap::new();
        let mut samples = 0;
        for r in rows {
            if field(r, "tissue")? != site || field(r, "status")? != "measured" {
                continue;
            }
            let cells = donors.entry(field(r, "donor")?).or_default();
            for (i, key) in ["total", "b_cells", "t_cells"].iter().enumerate() {
                cells[i] += integer(r, key)?;
            }
            samples += 1;
        }
        let total: f64 = donors.values().fold(0.0, |sum, d| sum + d[0]);
        out.push(result(
            site,
            "Measured samples",
            Some(samples as f64),
            "samples",
            "",
            "",
            "",
        ));
        out.push(result(
            site,
            "Contributors",
            Some(donors.len() as f64),
            "donors",
            "",
            "",
            "",
        ));
        out.push(result(
            site,
            "Recovered cells",
            Some(total),
            "cells",
            "",
            "",
            "",
        ));
        if donors.values().any(|d| d[0] <= 0.) {
            return Err("Each measured donor needs recovered cells".into());
        }
        for (i, label) in [(1, "B"), (2, "T")] {
            let cells: f64 = donors.values().fold(0.0, |sum, d| sum + d[i]);
            let pooled = if total > 0. {
                Some(100. * cells / total)
            } else {
                None
            };
            // Pool repeated samples within each donor before averaging across donors.
            let weighted = (!donors.is_empty()).then(|| {
                100. * donors.values().map(|d| d[i] / d[0]).sum::<f64>() / donors.len() as f64
            });
            out.push(result(
                site,
                &format!("{label} cell pooled fraction"),
                pooled,
                "%",
                &cells.to_string(),
                &total.to_string(),
                "recovered immune cells",
            ));
            out.push(result(
                site,
                &format!("{label} cell mean of donor fractions"),
                weighted,
                "%",
                "",
                &donors.len().to_string(),
                "donors",
            ));
        }
    }
    Ok(out)
}

pub fn coverage(rows: &[Record]) -> Table {
    let mut out = Vec::new();
    for r in rows {
        let assay = field(r, "assay")?;
        let group = format!("{} / {assay}", field(r, "group")?);
        let n = integer(r, "measured")?;
        let coverage = 100. * n / positive(integer(r, "eligible")?, "eligible")?;
        out.push(result(
            &group,
            "Coverage",
            Some(coverage),
            "%",
            field(r, "measured")?,
            field(r, "eligible")?,
            "eligible people",
        ));
        if assay == "PBMC RNA" {
            let pct = if n > 0. {
                Some(100. * integer(r, "b_cells")? / positive(integer(r, "total")?, "total")?)
            } else {
                None
            };
            out.push(result(
                &group,
                "B cell pooled fraction",
                pct,
                "%",
                field(r, "b_cells")?,
                field(r, "total")?,
                "recovered PBMCs",
            ));
        } else {
            let absolute = if n > 0. {
                Some(num(r, "absolute_per_ul")?)
            } else {
                None
            };
            out.push(result(
                &group,
                "Reported mean B cell count",
                absolute,
                "cells/uL",
                "",
                field(r, "measured")?,
                "measured people",
            ));
        }
    }
    Ok(out)
}

pub fn paired_changes(rows: &[Record]) -> Table {
    let mut out = Vec::new();
    let mut paired = Vec::new();
    let mut rna = 0;
    for r in rows {
        if field(r, "baseline_au")?.is_empty() || field(r, "day28_au")?.is_empty() {
            continue;
        }
        let delta = num(r, "day28_au")? - num(r, "baseline_au")?;
        paired.push(delta);
        if !field(r, "day1_rna_log2")?.is_empty() {
            rna += 1;
        }
        out.push(result(
            field(r, "participant")?,
            "Antibody change",
            Some(delta),
            "AU",
            "",
            "",
            "",
        ));
    }
    let n = paired.len();
    let mean = (n > 0).then(|| paired.iter().sum::<f64>() / n as f64);
    out.push(result(
        "Cohort",
        "Antibody pairs",
        Some(n as f64),
        "people",
        "",
        &rows.len().to_string(),
        "enrolled people",
    ));
    out.push(result(
        "Cohort",
        "Pairs with RNA",
        Some(rna as f64),
        "people",
        "",
        &n.to_string(),
        "people with antibody pairs",
    ));
    out.push(result(
        "Cohort",
        "Mean antibody change",
        mean,
        "AU",
        "",
        &n.to_string(),
        "people with antibody pairs",
    ));
    Ok(out)
}

pub fn decay(rows: &[Record]) -> Table {
    let mut out = Vec::new();
    for r in rows {
        let day = integer(r, "day")?;
        let half = positive(num(r, "half_life_days")?, "half_life_days")?;
        let original = num(r, "initial_au")? * 2f64.powf(-day / half);
        let elapsed = day - integer(r, "recall_day")?;
        let recall = if elapsed < 0. {
            0.
        } else {
            num(r, "recall_au")? * 2f64.powf(-elapsed / half)
        };
        for (name, v) in [
            ("Initial contribution", original),
            ("Recall contribution", recall),
            ("Combined signal", original + recall),
        ] {
            out.push(result(
                &format!("Day {day}"),
                name,
                Some(v),
                "AU",
                "",
                "",
                "",
            ));
        }
    }
    Ok(out)
}

pub fn risk(rows: &[Record]) -> Table {
    let mut out = Vec::new();
    let months = field(rows.first().ok_or("Missing trial arms")?, "months")?;
    let mut rates = HashMap::new();
    for r in rows {
        if field(r, "months")? != months {
            return Err("Compare risks at the same follow-up time.".into());
        }
        let arm = field(r, "arm")?;
        let events = integer(r, "events")?;
        let people = positive(integer(r, "people")?, "people")?;
        rates.insert(arm, events / people);
        out.push(result(
            arm,
            &format!("Risk at {months} months"),
            Some(100. * events / people),
            "%",
            field(r, "events")?,
            field(r, "people")?,
            "people followed",
        ));
    }
    let control = *rates.get("Control").ok_or("Missing control group")?;
    let delta = control - rates.get("Vaccine").ok_or("Missing vaccine group")?;
    out.push(result(
        "Trial",
        "Absolute risk reduction",
        Some(100. * delta),
        "percentage points",
        "",
        "",
        "",
    ));
    out.push(result(
        "Trial",
        "Relative risk reduction",
        if control == 0. {
            None
        } else {
            Some(100. * delta / control)
        },
        "%",
        "",
        "",
        "control risk",
    ));
    Ok(out)
}

/// Validate the release and the filter behind each key before comparing any totals.
pub fn hca_scope(
    catalog: &str,
    project: &str,
    groups: &[(String, String)],
) -> Result<(), &'static str> {
    if catalog != "dcp60" || project != "04e4292c-f62f-4098-ae9b-fd69ae002a90" {
        return Err("Check the selected Human Cell Atlas catalog and project");
    }
    let mut sites = vec![
        ("all", "all sites"),
        ("blood", "blood"),
        ("lung", "lung"),
        ("node", "lymph node"),
    ];
    for (key, name) in groups {
        let index = sites
            .iter()
            .position(|s| *s == (key.as_str(), name.as_str()))
            .ok_or("Unknown or repeated Human Cell Atlas filter")?;
        sites.swap_remove(index);
    }
    if !sites.is_empty() {
        return Err("Missing Human Cell Atlas site");
    }
    Ok(())
}

/// Compare a public summary with its archived counts. Never pool organ groups.
pub fn compare_hca(
    project_count: u64,
    donors: u64,
    specimens: u64,
    expected: (u64, u64),
) -> Result<bool, &'static str> {
    if project_count != 1 {
        return Err("Expected one project. Check the catalog and filters.");
    }
    Ok((donors, specimens) == expected)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn site_filters_follow_the_release() {
        let check = |sites: &[(String, String)]| {
            hca_scope("dcp60", "04e4292c-f62f-4098-ae9b-fd69ae002a90", sites)
        };
        let mut sites = [
            ("blood", "blood"),
            ("node", "lymph node"),
            ("lung", "lung"),
            ("all", "all sites"),
        ]
        .map(|(key, name)| (key.to_owned(), name.to_owned()));
        assert!(check(&sites).is_ok());
        assert!(check(&sites[1..]).is_err());
        sites[1].1 = "lung".into();
        assert!(check(&sites).is_err());
        sites[1] = sites[0].clone();
        assert!(check(&sites).is_err());
    }

    #[test]
    fn independent_groups() {
        assert_eq!(compare_hca(1, 12, 21, (12, 21)), Ok(true));
        assert_eq!(compare_hca(1, 12, 22, (12, 21)), Ok(false));
        assert!(compare_hca(2, 12, 21, (12, 21)).is_err());
    }
    #[test]
    fn excluded_site_has_zero_cells_and_unknown_fractions() {
        let row = Record::from([
            ("tissue".into(), "Blood".into()),
            ("status".into(), "excluded".into()),
        ]);
        let records = tissue(&[row]).unwrap();
        assert_eq!(records[2].2.unwrap().to_string(), "0");
        assert_eq!(records[3].2, None);
        assert_eq!(records[3].4, "0");
        assert_eq!(records[3].5, "0");
    }

    #[test]
    fn zero_control_risk() {
        let arm = |name: &str| {
            Record::from([
                ("arm".into(), name.into()),
                ("months".into(), "6".into()),
                ("events".into(), "0".into()),
                ("people".into(), "30".into()),
            ])
        };
        let mut rows = [arm("Control"), arm("Vaccine")];
        let values = risk(&rows).unwrap();
        assert_eq!(values[2].2, Some(0.));
        assert_eq!(values[3].2, None);
        rows[1].insert("people".into(), "30.5".into());
        assert!(risk(&rows).is_err());
        rows[1].insert("people".into(), "30".into());
        rows[1].insert("months".into(), "3".into());
        assert!(risk(&rows).is_err());
    }
    #[test]
    fn unmatched_visit() {
        let row = Record::from([
            ("baseline_au".into(), "0".into()),
            ("day28_au".into(), "".into()),
        ]);
        let values = paired_changes(&[row]).unwrap();
        assert_eq!(values[0].2, Some(0.));
        assert_eq!(values[2].2, None);
    }
}
