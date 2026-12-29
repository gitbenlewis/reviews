use gist_lab::*;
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

fn show(id: &str, group: &str, gene: &str, measure: &str, (n, total, percent): Fraction) {
    let value = percent
        .map(|p| format!("{p:.4}"))
        .unwrap_or_else(|| "NA".into());
    println!("{id}\t{group}\t{gene}\t{measure}\t{n}\t{total}\t{value}");
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &["e-specimen", "e-copy", "e-joint", "e-yield"];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    println!("exercise\tgroup\tgene\tmeasure\tnumerator\tdenominator\tpercent");
    if selected("e-specimen") || selected("e-copy") {
        for r in read("counts")? {
            let (group, gene) = (&r["subsetId"], &r["gene"]);
            if selected("e-specimen") {
                let (tumors, people) = specimens(&[(
                    r["detected"].parse()?,
                    r["tested"].parse()?,
                    r["peopleDetected"].parse()?,
                    r["peopleTested"].parse()?,
                )])?[0];
                show("unit", group, gene, "tumors", tumors);
                show("unit", group, gene, "people", people);
            }
            if selected("e-copy") {
                let (source, portal) = copy_loss(&[(
                    r["deepLoss"].parse()?,
                    r["fractional"].parse()?,
                    r["portalLoss"].parse()?,
                    r["paired"].parse()?,
                )])?[0];
                show("copy", group, gene, "source_minus_two", source);
                show("copy", group, gene, "portal_minus_two", portal);
            }
        }
    }
    if selected("e-joint") {
        for r in read("subsets")? {
            let union = either_gene(&[(
                r["kitOnly"].parse()?,
                r["pdgfraOnly"].parse()?,
                r["both"].parse()?,
                r["neither"].parse()?,
                r["jointlyTested"].parse()?,
            )])?[0];
            show("joint", &r["id"], "KIT+PDGFRA", "either", union);
        }
    }
    if selected("e-yield") {
        let mut flow = HashMap::new();
        for r in read("plasma")? {
            flow.insert(r["id"].clone(), r["people"].parse()?);
        }
        let values = plasma(
            flow["e-kit"],
            flow["e-analyzed"],
            flow["e-detectable"],
            flow["e-randomized"],
        )?;
        for (label, value) in ["analyzed", "detectable", "randomized", "unavailable"]
            .into_iter()
            .zip(values)
        {
            show(
                "plasma",
                "INTRIGUE",
                if label == "unavailable" { "all" } else { "KIT" },
                label,
                value,
            );
        }
    }
    Ok(())
}
