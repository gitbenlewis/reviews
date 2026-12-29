use std::{collections::HashMap, env, error::Error, path::PathBuf};
use trajectory_lab::*;

type Row = HashMap<String, String>;
type Input<T> = Result<T, Box<dyn Error>>;

fn root() -> PathBuf {
    env::var_os("CARGO_MANIFEST_DIR")
        .map(|folder| PathBuf::from(folder).join(".."))
        .unwrap_or_else(|| PathBuf::from("."))
}

fn rows(name: &str) -> Input<Vec<Row>> {
    let file = root().join(format!("data/{name}.csv"));
    Ok(csv::Reader::from_path(file)?
        .deserialize()
        .collect::<Result<_, _>>()?)
}

fn emit(name: &str, values: &[f64]) {
    print!("{name}");
    for value in values {
        print!(" {value:.6}");
    }
    println!();
}

fn main() -> Input<()> {
    let selected: Vec<_> = env::args().skip(1).collect();
    let ids: Vec<_> = (1..=16).map(|n| format!("E{n:02}")).collect();
    if selected.iter().any(|id| !ids.contains(id)) {
        return Err("Use exercise IDs E01 through E16".into());
    }
    for id in ids
        .iter()
        .filter(|id| selected.is_empty() || selected.contains(id))
    {
        match id.as_str() {
            "E01" | "E02" => {
                let mut cohort = Vec::new();
                for row in rows("cohorts")? {
                    cohort.push((
                        row["annotation"].clone(),
                        row["full"].parse()?,
                        row["shared"].parse()?,
                    ));
                }
                let (removed, full, shared) = cohort_change(&cohort)?;
                if id == "E01" {
                    emit("E01_removed", &[removed as f64]);
                } else {
                    emit("E02_delta", &[full, shared]);
                    let mut counts = Vec::new();
                    for row in rows("molecules")? {
                        counts.push((row["spliced"].parse()?, row["unspliced"].parse()?));
                    }
                    emit("E02_unspliced", &unspliced_fraction(&counts)?);
                }
            }
            "E03" => {
                let mut cells = Vec::new();
                for row in rows("pancreas")? {
                    cells.push((
                        row["cell"].parse()?,
                        row["dpt_low"].parse()?,
                        row["dpt_beta"].parse()?,
                    ));
                }
                let (a, b) = root_cells(&cells)?;
                emit("E03_roots", &[a as f64, b as f64]);
            }
            "E04" | "E11" => {
                if !selected.is_empty() {
                    let text = std::fs::read_to_string(root().join("exercises.md"))?;
                    println!("{}", discussion(id, &text)?);
                }
            }
            "E05" => emit("E05_derivative", &[derivative(4., 6., 2., 1.)]),
            "E06" => {
                let masks = rows("velocity_genes")?
                    .into_iter()
                    .map(|r| (r["gene"].clone(), r["mask"].clone()))
                    .collect();
                check_masks(&masks)?;
            }
            "E07" | "E12" => {
                let table = if id == "E07" {
                    "first_row"
                } else {
                    "coupling_row"
                };
                let mass = rows(table)?
                    .iter()
                    .map(|r| r["mass"].parse())
                    .collect::<Result<Vec<_>, _>>()?;
                if id == "E07" {
                    let (n, total) = transition_row(&mass);
                    emit("E07_row", &[n as f64, total]);
                } else {
                    emit("E12_conditional", &[largest_conditional(&mass)?]);
                }
            }
            "E08" => {
                let (a, b, c, d) = stopping_rules(0.6, 0.4, 0.5)?;
                emit("E08_continue", &[a, b]);
                emit("E08_rescale", &[c, d]);
            }
            "E09" => {
                let (h, effective) = entropy(&[0.25; 4])?;
                emit("E09_entropy", &[h, effective]);
            }
            "E10" => {
                let mut tests = Vec::new();
                for row in rows("gene_tests")? {
                    let p = &row["positionP"];
                    tests.push(if p.is_empty() { None } else { Some(p.parse()?) });
                }
                emit("E10_missing_tests", &[missing_tests(&tests) as f64]);
            }
            "E13" => {
                let table = rows("transport")?;
                for model in ["mixture", "balanced", "diffuse", "growth"] {
                    let mut states = Vec::new();
                    for r in &table {
                        states.push((r["n175"].parse()?, r[model].parse()?));
                    }
                    emit(&format!("E13_{model}"), &[total_variation(&states)?]);
                }
            }
            "E14" => {
                let mut audit = HashMap::new();
                for row in rows("recovery")? {
                    audit.insert(row["metric"].clone(), row["value"].parse::<u64>()?);
                }
                let (cells, clones) = recovery(
                    audit["assignedEarly"],
                    audit["earlyCells"],
                    audit["both"],
                    audit["earlyClones"],
                )?;
                emit("E14_recovery", &[cells, clones]);
            }
            "E15" => {
                let table = rows("clones")?;
                for model in ["pred", "base", "pool"] {
                    let mut families = Vec::new();
                    for row in &table {
                        let (mut observed, mut predicted) = ([0; 4], [0.0; 4]);
                        for (i, group) in ["M", "N", "O", "U"].iter().enumerate() {
                            observed[i] = row[&format!("later_{group}")].parse()?;
                            predicted[i] = row[&format!("{model}_{group}")].parse()?;
                        }
                        families.push((observed, predicted));
                    }
                    emit(&format!("E15_{model}"), &[family_loss(&families)?]);
                }
            }
            "E16" => {
                let table = rows("cycle")?;
                for field in ["prediction", "baseline"] {
                    let mut pairs = Vec::new();
                    for r in &table {
                        pairs.push((r["reference"].parse()?, r[field].parse()?));
                    }
                    emit(&format!("E16_{field}"), &[circular_error(&pairs)?]);
                }
            }
            _ => unreachable!(),
        }
    }
    Ok(())
}
