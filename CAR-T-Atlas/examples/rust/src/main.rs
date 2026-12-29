use cart_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Result<T> = std::result::Result<T, Box<dyn Error>>;
type Record = HashMap<String, String>;
fn read(name: &str) -> Result<Vec<Record>> {
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let path = root.join("data").join(name);
    Ok(csv::Reader::from_path(path)?
        .deserialize()
        .collect::<std::result::Result<_, _>>()?)
}

fn optional(field: &str) -> Result<Option<f64>> {
    Ok((!field.is_empty()).then(|| field.parse()).transpose()?)
}
fn main() -> Result<()> {
    let ids: Vec<String> = env::args().skip(1).collect();
    if ids
        .iter()
        .any(|s| !matches!(s.as_str(), "1" | "2" | "3" | "4" | "5" | "6"))
    {
        return Err("Choose an exercise from 1 through 6".into());
    }
    println!("exercise\tmetric\tvalue");
    for id in 1..=6 {
        if !ids.is_empty() && !ids.contains(&id.to_string()) {
            continue;
        }
        let emit = |key: &str, v: Option<f64>| {
            println!(
                "{id}\t{key}\t{}",
                v.map(|x| format!("{x:.6}")).unwrap_or_else(|| "NA".into())
            )
        };
        match id {
            1 => {
                let groups = read("remission.csv")?;
                let mut counts = Vec::new();
                for row in &groups {
                    counts.push((row["n"].parse()?, row["N"].parse()?));
                }
                for (row, v) in groups.iter().zip(response_fractions(&counts)) {
                    emit(&row["population"], v);
                }
            }
            2 => {
                let rows: Vec<_> = read("reports.csv")?
                    .iter()
                    .map(|r| {
                        (
                            r["report"].clone(),
                            r["study"].clone(),
                            r["population"].clone(),
                        )
                    })
                    .collect();
                let (papers, studies, surveys) = linked_reports(&rows);
                emit("reports", Some(papers as f64));
                emit("studies", Some(studies as f64));
                emit("survey_reports", Some(surveys as f64));
            }
            3 => {
                let rows: Vec<_> = read("features.csv")?
                    .iter()
                    .map(|r| (r["variant"].clone(), r["feature"].clone()))
                    .collect();
                for (key, n) in memberships(&rows) {
                    emit(&key, Some(n as f64));
                }
            }
            4 => {
                let people = read("flow.csv")?;
                for milestone in ["referral", "enrollment", "collection"] {
                    let mut times = Vec::new();
                    for person in &people {
                        times.push((
                            optional(&person[milestone])?,
                            optional(&person["infusion"])?,
                        ));
                    }
                    let (fraction, median) = access(&times);
                    emit(&format!("{milestone}_to_infusion"), fraction);
                    emit(&format!("{milestone}_days_among_treated"), median);
                }
            }
            5 => {
                let mut observations = Vec::new();
                for row in read("km.csv")? {
                    if let Some(t) = optional(&row["months"])? {
                        let event = match row["status"].as_str() {
                            "event" => true,
                            "censored" => false,
                            _ => return Err("Use event or censored".into()),
                        };
                        observations.push((t, event));
                    }
                }
                let (known, km) = follow_up(&observations, 12.0);
                emit("observed_at_12", known);
                emit("km_at_12", km);
            }
            6 => {
                let mut surveys = Vec::new();
                for row in read("surveys.csv")? {
                    surveys.push((optional(&row["baseline"])?, optional(&row["month3"])?));
                }
                let (n, contrast, within) = survey_changes(&surveys);
                emit("pairs", Some(n as f64));
                emit("difference_in_means", contrast);
                emit("paired_change", within);
            }
            _ => unreachable!(),
        }
    }
    Ok(())
}
