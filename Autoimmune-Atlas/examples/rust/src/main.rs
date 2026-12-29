use autoimmune_lab::*;
use std::{env, error::Error, path::Path};

fn read(name: &str) -> Result<Vec<Row>, Box<dyn Error>> {
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let file = root.join("inputs").join(name);
    Ok(csv::Reader::from_path(file)?
        .deserialize()
        .collect::<Result<_, _>>()?)
}

fn main() -> Result<(), Box<dyn Error>> {
    let mut ids: Vec<_> = env::args().skip(1).collect();
    if ids.is_empty() {
        ids = (1..=8).map(|i| format!("E{i:02}")).collect();
    }
    for id in ids {
        let lines = match id.as_str() {
            "E01" => prevalence(&read("population.csv")?),
            "E02" => survey(&read("nhanes.csv")?),
            "E03" => sample_counts(&read("arrays.csv")?),
            "E04" => reconcile(&read("bins.csv")?, &read("origins.csv")?),
            "E05" => associations(&read("genetics.csv")?),
            "E06" => contrasts(&read("tulip.csv")?),
            "E07" => rates(&read("diabetes.csv")?),
            "E08" => endpoints(&read("cells.csv")?),
            _ => return Err("Choose an exercise from E01 through E08".into()),
        }?;
        for line in lines {
            println!("{line}");
        }
    }
    Ok(())
}
