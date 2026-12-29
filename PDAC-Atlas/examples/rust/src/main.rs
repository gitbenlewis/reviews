use pdac_lab::*;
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

fn show(id: &str, results: Measures) {
    for (label, counts) in results {
        if let Some((n, total, percent)) = counts {
            let value = percent
                .map(|p| format!("{p:.4}"))
                .unwrap_or_else(|| "NA".into());
            println!("{id}\t{label}\t{n}\t{total}\t{value}");
        } else {
            println!("{id}\t{label}\tNA\tNA\tNA");
        }
    }
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &[
        "e-exercise-compare",
        "e-exercise-pair",
        "e-exercise-dosage",
        "e-exercise-contrasts",
        "e-exercise-compute",
    ];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    println!("record\tmeasure\tnumerator\tdenominator\tpercent");
    if selected("e-exercise-compare") {
        for r in read("alleles")? {
            let counts = [
                r["calls"].parse()?,
                r["labeled"].parse()?,
                r["shared"].parse()?,
                r["tested"].parse()?,
                r["withLabel"].parse()?,
                r["flaggedLabelOnly"].parse()?,
                r["unlabeledMultiCall"].parse()?,
            ];
            show(&r["id"], assignments(counts)?);
        }
    }
    if selected("e-exercise-pair") {
        for r in read("counts")? {
            let counts = [
                r["detected"].parse()?,
                r["tested"].parse()?,
                r["both"].parse()?,
                r["geneOnly"].parse()?,
                r["partnerOnly"].parse()?,
                r["neither"].parse()?,
                r["joint"].parse()?,
            ];
            show(&r["id"], conditional(counts)?);
        }
    }
    if selected("e-exercise-dosage") {
        for r in read("dosage")? {
            let counts = [
                r["eligible"].parse()?,
                r["unavailable"].parse()?,
                r["baseline"].parse()?,
                r["higher"].parse()?,
                r["gained"].parse()?,
                r["gainTested"].parse()?,
            ];
            show(&r["id"], dosage(counts)?);
        }
    }
    if selected("e-exercise-contrasts") {
        for r in read("contrasts")? {
            let counts = if r["numerator"].is_empty() {
                None
            } else {
                Some([r["numerator"].parse()?, r["denominator"].parse()?])
            };
            show(&r["id"], published(counts)?);
        }
    }
    if selected("e-exercise-compute") {
        for r in read("purity")? {
            let counts = [
                r["tumorPct"].parse()?,
                r["carrierPct"].parse()?,
                r["mutantCopies"].parse()?,
                r["totalCopies"].parse()?,
            ];
            show(&r["id"], mixture(counts)?);
        }
    }
    Ok(())
}
