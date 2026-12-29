use rtk_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type LabResult<T> = Result<T, Box<dyn Error>>;

fn read(name: &str) -> LabResult<Vec<Row>> {
    let file = format!("{name}.csv");
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let root = if root.join(&file).is_file() {
        root.to_owned()
    } else {
        root.join("../output/data")
    };
    let mut reader = csv::Reader::from_path(root.join(file))?;
    Ok(reader.deserialize().collect::<Result<_, _>>()?)
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &["ERBB2"];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }

    let rows: Vec<_> = read("pairs")?
        .into_iter()
        .filter(|r| r["gene"] == "ERBB2" && r["cohortId"] == "r-tcga-brca")
        .collect();
    let mut counts = Vec::new();
    for row in &rows {
        counts.push((
            row["both"].parse()?,
            row["mutationOnly"].parse()?,
            row["amplificationOnly"].parse()?,
        ));
    }
    for (row, (both, variant, amplified)) in rows.iter().zip(conditional_counts(&counts)) {
        println!(
            "{} {} {both}/{variant} {both}/{amplified}",
            row["membership"], row["eligible"]
        );
    }
    Ok(())
}
