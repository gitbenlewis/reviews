use immune_lab::*;
use serde_json::Value;
use std::{env, error::Error, fs, path::Path};

type Result<T> = std::result::Result<T, Box<dyn Error>>;

#[cfg(feature = "online")]
fn refresh(source: &Value, organ: &str) -> Result<Value> {
    use serde_json::json;
    let mut filters = json!({"projectId":{"is":[source["project"]]}});
    if organ != "all sites" {
        filters["organ"] = json!({"is":[organ]});
    }
    let config = ureq::Agent::config_builder()
        .timeout_global(Some(std::time::Duration::from_secs(30)))
        .build();
    let body = ureq::Agent::new_with_config(config)
        .get("https://service.azul.data.humancellatlas.org/index/summary")
        .query(
            "catalog",
            source["catalog"].as_str().ok_or("Missing catalog")?,
        )
        .query("filters", filters.to_string())
        .call()?
        .body_mut()
        .read_to_string()?;
    Ok(serde_json::from_str(&body)?)
}

fn hca(root: &Path, online: bool) -> Result<()> {
    let source: Value = serde_json::from_str(&fs::read_to_string(root.join("hca.json"))?)?;
    let summaries = source["summaries"].as_array().ok_or("Missing summaries")?;
    let groups: Vec<_> = summaries
        .iter()
        .map(|r| {
            (
                r["key"].as_str().unwrap_or_default().to_owned(),
                r["organ"].as_str().unwrap_or_default().to_owned(),
            )
        })
        .collect();
    hca_scope(
        source["catalog"].as_str().ok_or("Missing catalog")?,
        source["project"].as_str().ok_or("Missing project")?,
        &groups,
    )?;
    let path = if root.join("studies/studies.json").exists() {
        root.join("studies/studies.json")
    } else {
        root.join("../data/studies/studies.json")
    };
    let archive: Value = serde_json::from_str(&fs::read_to_string(path)?)?;
    let study = archive["studies"]
        .as_array()
        .ok_or("Missing studies")?
        .iter()
        .find(|s| s["id"] == "tissue")
        .ok_or("Missing tissue table")?;
    let rows = study["rows"].as_array().ok_or("Missing tissue rows")?;
    let value = |id: &str| {
        rows.iter()
            .find(|r| r["id"] == id)
            .and_then(|r| r["value"].as_u64())
            .ok_or("Missing archived count")
    };
    println!("site\tdonors\tspecimens\tcomparison");
    let mut changed = false;
    for (row, (key, organ)) in summaries.iter().zip(&groups) {
        let summary = if online {
            #[cfg(feature = "online")]
            {
                refresh(&source, organ)?
            }
            #[cfg(not(feature = "online"))]
            {
                return Err("Use --features online before -- hca-online to refresh".into());
            }
        } else {
            row.clone()
        };
        let donors = summary["donorCount"]
            .as_u64()
            .ok_or("Missing donor count")?;
        let specimens = summary["specimenCount"]
            .as_u64()
            .ok_or("Missing specimen count")?;
        let archived_donors = if key == "all" {
            value("tissue-donors")?
        } else {
            value(&format!("hca-{key}-donors"))?
        };
        let expected = (archived_donors, value(&format!("hca-{key}-specimens"))?);
        let ok = compare_hca(
            summary["projectCount"]
                .as_u64()
                .ok_or("Missing project count")?,
            donors,
            specimens,
            expected,
        )?;
        println!(
            "{organ}\t{donors}\t{specimens}\t{}",
            if ok { "match" } else { "changed" }
        );
        changed |= !ok;
    }
    if changed {
        return Err("Review the archive release and filters before changing the atlas.".into());
    }
    Ok(())
}

fn main() -> Result<()> {
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let args: Vec<_> = env::args().skip(1).collect();
    if args == ["hca"] || args == ["hca-online"] {
        return hca(root, args[0] == "hca-online");
    }
    type Calculation = fn(&[Record]) -> Table;
    let programs: [(&str, Calculation); 6] = [
        ("counts", counts),
        ("tissue", tissue),
        ("age", coverage),
        ("vaccine", paired_changes),
        ("decay", decay),
        ("risk", risk),
    ];
    let ids: Vec<_> = if args.is_empty() {
        (1..=6).collect()
    } else {
        args.iter()
            .map(|a| {
                a.parse::<usize>()
                    .ok()
                    .filter(|n| (1..=6).contains(n))
                    .ok_or("Use 1 through 6 or hca")
            })
            .collect::<std::result::Result<_, _>>()?
    };
    println!("exercise\tgroup\tmeasure\tvalue\tunit\tnumerator\tdenominator\tbasis\torigin");
    for id in ids {
        let (name, calculate) = programs[id - 1];
        let path = root.join("inputs").join(format!("{name}.csv"));
        let input = csv::Reader::from_path(path)?
            .deserialize()
            .collect::<std::result::Result<Vec<Record>, _>>()?;
        for (group, label, value, unit, num, den, basis) in calculate(&input)? {
            let text = value
                .map(|v| {
                    format!("{v:.4}")
                        .trim_end_matches('0')
                        .trim_end_matches('.')
                        .to_owned()
                })
                .unwrap_or_default();
            println!("{id}\t{group}\t{label}\t{text}\t{unit}\t{num}\t{den}\t{basis}\tsimulated");
        }
    }
    Ok(())
}
