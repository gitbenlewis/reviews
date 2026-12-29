use nsclc_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type LabResult<T> = Result<T, Box<dyn Error>>;

fn load(file: &str) -> LabResult<Vec<Row>> {
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let rows = csv::Reader::from_path(root.join(file))?
        .deserialize()
        .collect::<Result<_, _>>()?;
    Ok(rows)
}

fn main() -> LabResult<()> {
    let ids: Vec<u8> = env::args()
        .skip(1)
        .map(|s| s.parse().map_err(|_| "Use exercise numbers 1 through 10"))
        .collect::<Result<_, _>>()?;
    if ids.iter().any(|&id| !(1..=10).contains(&id)) {
        return Err("Use exercise numbers 1 through 10".into());
    }
    let selected = |id| ids.is_empty() || ids.contains(&id);
    let mut out = csv::Writer::from_writer(std::io::stdout());
    out.write_record(["exercise", "measure", "value"])?;
    let mut emit = |lab: u8, name: &str, value: Option<f64>| {
        out.write_record([
            lab.to_string(),
            name.to_string(),
            value
                .map(|v| format!("{v:.6}"))
                .unwrap_or_else(|| "NA".into()),
        ])
    };
    if selected(1) {
        let mut counts = HashMap::new();
        for row in load("flow.csv")? {
            counts.insert(row["id"].clone(), row["count"].parse::<u64>()?);
        }
        for group in ["attempted", "successful"] {
            emit(1, group, fraction(counts["positive"], counts[group]))?;
        }
        for row in load("landscape.csv")? {
            if !row["positive"].is_empty() {
                emit(
                    1,
                    &row["feature"],
                    fraction(row["positive"].parse()?, row["cohort_size"].parse()?),
                )?;
            }
        }
    }
    if selected(2) {
        let profiles: Vec<_> = load("profiles.csv")?
            .into_iter()
            .map(|r| (r["KRAS"].clone(), r["TP53"].clone()))
            .collect();
        for (key, n) in joint_counts(&profiles) {
            emit(2, &key, Some(n as f64))?;
        }
    }
    let observations = load("observations.csv")?;
    for id in (3..=10).filter(|&i| selected(i)) {
        let rows = observations.iter().filter(|r| r["lab"] == id.to_string());
        match id {
            5 => {
                let pairs: Vec<_> = rows.map(|r| (r["a"].clone(), r["b"].clone())).collect();
                let (evaluated, found) = paired_tests(&pairs);
                emit(id, "evaluable", Some(evaluated as f64))?;
                emit(id, "additional", Some(found as f64))?;
            }
            7 => {
                let mut donors = Vec::new();
                for r in rows {
                    donors.push((r["a"].parse()?, r["b"].parse()?));
                }
                let (pooled, mean) = donor_rates(&donors)?;
                emit(id, "pooled", Some(pooled))?;
                emit(id, "donor mean", Some(mean))?;
            }
            8 => {
                let mut times = Vec::new();
                let mut events = Vec::new();
                for r in rows {
                    times.push(r["a"].parse()?);
                    events.push(match r["b"].as_str() {
                        "0" => false,
                        "1" => true,
                        _ => return Err("Event must be 0 or 1".into()),
                    });
                }
                for step in km_steps(&times, &events)? {
                    emit(
                        id,
                        &format!("risk {}", step.time),
                        Some(step.at_risk as f64),
                    )?;
                    emit(id, &format!("survival {}", step.time), Some(step.survival))?;
                }
            }
            _ => {
                for r in rows {
                    let name = &r["item"];
                    let a = &r["a"];
                    let b = &r["b"];
                    let c = &r["c"];
                    match id {
                        3 => emit(
                            id,
                            &format!("{name} residual"),
                            Some(residual(a.parse()?, b.parse()?, c.parse()?)),
                        )?,
                        4 => emit(
                            id,
                            name,
                            Some(allele_fraction(a.parse()?, b.parse()?, c.parse()?)?),
                        )?,
                        6 => emit(
                            id,
                            name,
                            Some(expression(a.parse()?, b.parse()?, c.parse()?)),
                        )?,
                        9 => emit(id, name, Some(miss_probability(a.parse()?, b.parse()?)))?,
                        10 if detected(b, c) => emit(id, name, Some(a.parse::<u32>()? as f64))?,
                        _ => {}
                    }
                }
            }
        }
    }
    out.flush()?;
    Ok(())
}
