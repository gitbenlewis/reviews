//! Each function accepts the named columns of its own public table.
use std::collections::{HashMap, HashSet};

pub type Row = HashMap<String, String>;
pub type Answer = Result<Vec<String>, String>;

fn get<'a>(row: &'a Row, key: &str) -> Result<&'a str, String> {
    row.get(key)
        .map(String::as_str)
        .ok_or_else(|| format!("Missing column {key}"))
}

fn value(row: &Row, key: &str) -> Result<f64, String> {
    get(row, key)?
        .parse()
        .map_err(|_| format!("Expected a number in {key}"))
}

fn count(row: &Row, key: &str) -> Result<i64, String> {
    get(row, key)?
        .parse()
        .map_err(|_| format!("Expected a count in {key}"))
}

fn percentage(row: &Row, num: &str, den: &str) -> Result<f64, String> {
    let n = count(row, den)? as f64;
    if n <= 0. {
        return Err(format!("Expected a positive denominator in {den}"));
    }
    Ok(100.0 * count(row, num)? as f64 / n)
}

// Keep each study's population definition beside its reported percentage.
pub fn prevalence(rows: &[Row]) -> Answer {
    let mut lines = Vec::new();
    for r in rows {
        lines.push(format!(
            "{} {} to {} | {} conditions | {} people | {}%",
            get(r, "country")?,
            get(r, "start")?,
            get(r, "end")?,
            get(r, "conditions")?,
            get(r, "people")?,
            get(r, "percent")?
        ));
        lines.push(get(r, "method")?.into());
        lines.push(get(r, "definition")?.into());
    }
    Ok(lines)
}

pub fn survey(rows: &[Row]) -> Answer {
    rows.iter()
        .map(|r| {
            let crude = percentage(r, "positive", "tested")?;
            Ok(format!(
                "{} | crude {crude:.1}% | weighted {}% ({} to {})",
                get(r, "ages")?,
                get(r, "weighted")?,
                get(r, "low")?,
                get(r, "high")?
            ))
        })
        .collect()
}

pub fn sample_counts(rows: &[Row]) -> Answer {
    let mut records = HashMap::new();
    let mut participants = None;
    for r in rows {
        let group = get(r, "group")?;
        records.insert(group, count(r, "arrays")?);
        if group == "Lupus" {
            participants = Some(get(r, "people")?);
        }
    }
    let biological = records.get("Lupus").ok_or("Missing lupus samples")?
        + records.get("Healthy").ok_or("Missing healthy samples")?;
    let repeats = records
        .get("Technical repeats")
        .ok_or("Missing technical repeats")?;
    Ok(vec![
        format!(
            "Lupus participants {}",
            participants.ok_or("Missing people")?
        ),
        format!("Biological samples {biological}"),
        format!("Technical repeats {repeats}"),
        format!("All array records {}", records.values().sum::<i64>()),
    ])
}

pub fn reconcile(rows: &[Row], origins: &[Row]) -> Answer {
    let mut plotted = 0;
    let mut sourced = 0;
    for r in rows {
        plotted += count(r, "cells")?;
    }
    let mut lines = vec![format!("Pooled grid {plotted}")];
    for source in origins {
        sourced += count(source, "cells")?;
        lines.push(format!(
            "{} {}",
            get(source, "origin")?,
            get(source, "cells")?
        ));
    }
    let difference = plotted - sourced;
    if difference != 0 {
        return Err(format!(
            "The grid and source totals differ by {difference} cells"
        ));
    }
    lines.push(format!("Discrepancy {difference}"));
    Ok(lines)
}

pub fn associations(rows: &[Row]) -> Answer {
    let mut lines = Vec::new();
    let mut diseases: HashMap<_, HashSet<_>> = HashMap::new();
    let mut order = Vec::new();
    for r in rows {
        let key = (get(r, "marker")?, get(r, "allele")?);
        if !diseases.contains_key(&key) {
            order.push(key);
        }
        let disease = get(r, "condition")?;
        diseases.entry(key).or_default().insert(disease);
        lines.push(format!(
            "{} {} {disease} | OR {} | {} to {}",
            key.0,
            key.1,
            get(r, "odds")?,
            get(r, "low")?,
            get(r, "high")?
        ));
    }
    for key in order {
        lines.push(format!(
            "{} {} | phenotypes in this selection {}",
            key.0,
            key.1,
            diseases[&key].len()
        ));
    }
    Ok(lines)
}

pub fn contrasts(rows: &[Row]) -> Answer {
    rows.iter().map(|r|{
        let active=percentage(r,"active","total")?;
        let control=percentage(r,"control","placebo")?;
        let crude=active-control;
        Ok(format!("{} {} {} | {active:.1}% vs {control:.1}% | crude {crude:.1} pp | reported {:.1} pp ({:.1} to {:.1})",get(r,"trial")?,get(r,"measure")?,get(r,"role")?,value(r,"difference")?,value(r,"low")?,value(r,"high")?))
    }).collect()
}

pub fn rates(rows: &[Row]) -> Answer {
    let mut lines = Vec::new();
    for r in rows {
        let study = get(r, "study")?;
        let unit = get(r, "unit")?;
        if unit == "people" {
            let active = percentage(r, "active", "activeTotal")?;
            let control = percentage(r, "control", "controlTotal")?;
            lines.push(format!("{study} observed {active:.1}% vs {control:.1}%"));
        } else {
            lines.push(format!(
                "{study} {} | {} vs {} {unit}",
                get(r, "measure")?,
                get(r, "active")?,
                get(r, "control")?
            ));
        }
    }
    lines.push("Do not annualize participant fractions or combine the studies.".into());
    Ok(lines)
}

pub fn endpoints(rows: &[Row]) -> Answer {
    rows.iter()
        .map(|r| {
            Ok(format!(
                "{} | {} | {}/{} {} | {} | {}",
                get(r, "study")?,
                get(r, "disease")?,
                get(r, "met")?,
                get(r, "eligible")?,
                get(r, "outcome")?,
                get(r, "followUp")?,
                get(r, "role")?
            ))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn count_cells_before_checking() {
        let row = Row::from([("cells".into(), "3".into())]);
        let input = Row::from([("origin".into(), "A".into()), ("cells".into(), "6".into())]);
        assert!(reconcile(&[row.clone(), row.clone()], std::slice::from_ref(&input)).is_ok());
        assert!(reconcile(&[row], &[input]).is_err());
    }
    #[test]
    fn observed_zero_and_undefined() {
        let row = Row::from([
            ("numerator".into(), "0".into()),
            ("denominator".into(), "4".into()),
        ]);
        assert_eq!(percentage(&row, "numerator", "denominator"), Ok(0.0));
        assert!(percentage(&row, "denominator", "numerator").is_err());
        for bad in ["2.5", "NaN"] {
            let mut edited = row.clone();
            edited.insert("denominator".into(), bad.into());
            assert!(percentage(&edited, "numerator", "denominator").is_err());
        }
    }
}
