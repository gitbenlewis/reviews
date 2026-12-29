use dee_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type LabResult<T> = Result<T, Box<dyn Error>>;

fn read(name: &str) -> LabResult<Vec<Row>> {
    let file = format!("data/{name}.csv");
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));

    let mut reader = csv::Reader::from_path(root.join(file))?;
    Ok(reader.deserialize().collect::<Result<_, _>>()?)
}

fn main() -> LabResult<()> {
    let ids: Vec<_> = env::args().skip(1).collect();
    let calculations = read("calculations")?;
    for id in &ids {
        if !calculations
            .iter()
            .any(|r| &r["id"] == id || &r["lab"] == id)
        {
            return Err(format!(
                "Unknown ID {id}. Choose a lab or calculation from data/calculations.csv."
            )
            .into());
        }
    }
    let mut facts = HashMap::new();
    for row in read("facts")? {
        facts.insert(row["id"].clone(), row["value"].parse::<f64>()?);
    }
    for row in calculations {
        let id = &row["id"];
        if !ids.is_empty() && !ids.contains(id) && !ids.contains(&row["lab"]) {
            continue;
        }
        let mut inputs = Vec::new();
        for key in row["keys"].split_whitespace() {
            inputs.push(
                *facts
                    .get(key)
                    .ok_or_else(|| format!("{id} needs measurement {key}"))?,
            );
        }
        let result = calculate(&row["op"], &inputs)?;
        let display = format!("{result:.1}");
        if display.parse::<f64>()? != row["expected"].parse::<f64>()? {
            return Err(format!("{id}: unexpected result {result}").into());
        }
        println!("{id}\t{display}\t{}", row["unit"]);
    }
    Ok(())
}
