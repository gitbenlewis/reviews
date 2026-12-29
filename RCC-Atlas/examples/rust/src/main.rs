use rcc_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type LabResult<T> = Result<T, Box<dyn Error>>;

fn table(name: &str) -> LabResult<HashMap<String, Row>> {
    let file = format!("../output/data/{name}.csv");
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));

    let mut reader = csv::Reader::from_path(root.join(file))?;
    let mut rows = HashMap::new();
    for record in reader.deserialize() {
        let row: Row = record?;
        let id = row["id"].clone();
        if rows.insert(id.clone(), row).is_some() {
            return Err(format!("Duplicate {name} ID {id}").into());
        }
    }
    Ok(rows)
}

fn emit(
    exercise: &str,
    group: &str,
    measure: &str,
    value: impl std::fmt::Display,
    unit: &str,
    counts: Option<(i64, i64)>,
    detail: &str,
) {
    let (n, total) = counts
        .map(|(n, d)| (n.to_string(), d.to_string()))
        .unwrap_or_default();
    println!("{exercise}\t{group}\t{measure}\t{value}\t{unit}\t{n}\t{total}\t{detail}");
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &[
        "e-eligibility",
        "e-units",
        "e-branches",
        "e-pairs",
        "e-endpoints",
    ];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    println!("exercise\tgroup\tmeasure\tvalue\tunit\tnumerator\tdenominator\tdetail");
    if selected("e-eligibility") {
        let id = "e-eligibility";
        let mutations = table("mutations")?;
        let counts = |selection: &str| -> LabResult<_> {
            let r = mutations
                .values()
                .find(|r| {
                    r["selection"] == selection
                        && r["groupId"] == "g-hist-clear"
                        && r["gene"] == "VHL"
                })
                .ok_or("Missing VHL selection")?;
            Ok((
                r["eligible"].parse()?,
                r["included"].parse()?,
                r["annotated"].parse()?,
            ))
        };
        let groups = [counts("maf")?, counts("joint")?];
        let (rates, removed, listed) = eligibility(groups)?;
        for ((selection, (_, total, n)), (pct, unlisted, excluded)) in
            ["maf", "joint"].into_iter().zip(groups).zip(rates)
        {
            emit(
                id,
                selection,
                "Listed VHL",
                format!("{pct:.4}"),
                "percent",
                Some((n, total)),
                "",
            );
            emit(id, selection, "Unlisted", unlisted, "tumors", None, "");
            emit(id, selection, "Excluded", excluded, "tumors", None, "");
        }
        emit(
            id,
            "maf to joint",
            "Tumors removed",
            removed,
            "tumors",
            None,
            "",
        );
        emit(
            id,
            "maf to joint",
            "Listed events removed",
            listed,
            "tumors",
            None,
            "",
        );
    }
    if selected("e-units") {
        let id = "e-units";
        let obs = table("observations")?;
        for key in ["g-ob-people", "g-ob-tumors", "g-ob-regions"] {
            let row = &obs[key];
            emit(
                id,
                "Primary",
                &row["measurement"],
                &row["count"],
                &row["unit"],
                None,
                "",
            );
        }
        let regions = obs["g-ob-regions"]["count"].parse()?;
        let tumors = obs["g-ob-tumors"]["count"].parse()?;
        let measure = |key: &str| -> LabResult<_> {
            let r = &obs[key];
            Ok((
                r["count"].parse()?,
                r["eligible"].parse()?,
                r["unit"].clone(),
            ))
        };
        let (mean, percentages, extra) = sampling_units(
            regions,
            tumors,
            [measure("g-ob-vhl")?, measure("g-ob-pathway")?],
        )?;
        emit(
            id,
            "Primary",
            "Mean sampling",
            format!("{mean:.4}"),
            "regions per tumor",
            Some((regions, tumors)),
            "",
        );
        for (key, pct) in ["g-ob-vhl", "g-ob-pathway"].into_iter().zip(percentages) {
            let r = &obs[key];
            emit(
                id,
                "Primary",
                &r["measurement"],
                format!("{pct:.4}"),
                "percent",
                Some((r["count"].parse()?, tumors)),
                "",
            );
        }
        emit(
            id,
            "Primary",
            "Added by the pathway definition",
            extra,
            "tumors",
            None,
            "",
        );
        for suffix in ["people", "primary", "pairs", "secondary"] {
            let r = &obs[&format!("g-ob-matched-{suffix}")];
            emit(
                id,
                "Matched spread",
                &r["measurement"].replace('–', "-"),
                &r["count"],
                &r["unit"],
                None,
                "",
            );
        }
    }
    if selected("e-branches") {
        let id = "e-branches";
        let samples: Vec<_> = table("sampling")?
            .into_values()
            .map(|r| {
                (
                    r["feature"].clone(),
                    r["region"].clone(),
                    r["call"].clone(),
                    r["truth"].clone(),
                )
            })
            .collect();
        let patterns = branches(&samples)?;
        for (feature, groups, interpretation, _) in &patterns {
            for (label, sites) in ["Detected", "Assessed absent", "Failed"]
                .into_iter()
                .zip(groups)
            {
                emit(
                    id,
                    feature,
                    label,
                    sites.len(),
                    "regions",
                    None,
                    &sites.join(","),
                );
            }
            emit(
                id,
                feature,
                "Observed pattern",
                "",
                "",
                None,
                interpretation,
            );
        }
        for (feature, _, _, sites) in patterns {
            emit(
                id,
                &feature,
                "Fictional truth",
                sites.len(),
                "regions",
                None,
                &sites.join(","),
            );
        }
    }
    if selected("e-pairs") {
        let id = "e-pairs";
        let mut genes = Vec::new();
        for row in table("pairs")?.into_values() {
            genes.push((
                row["symbol"].clone(),
                row["programs"].clone(),
                row["tumorRho"].parse()?,
                row["normalRho"].parse()?,
            ));
        }
        for (program, n, tumor, adjacent) in summarize_pairs(&genes)? {
            emit(id, &program, "Genes included", n, "genes", None, "");
            emit(
                id,
                &program,
                "Tumor",
                format!("{tumor:.2}"),
                "median Spearman rho",
                None,
                "",
            );
            emit(
                id,
                &program,
                "Adjacent kidney",
                format!("{adjacent:.2}"),
                "median Spearman rho",
                None,
                "",
            );
        }
    }
    if selected("e-endpoints") {
        let id = "e-endpoints";
        let trials = table("trials")?;
        let arms = [&trials["c-ls005-response"], &trials["c-ls005-control"]];
        let counts = |r: &Row| -> LabResult<_> {
            if r["positive"].is_empty() || r["total"].is_empty() {
                return Err("Each arm needs explicit response counts".into());
            }
            Ok((r["positive"].parse()?, r["total"].parse()?))
        };
        let groups = [counts(arms[0])?, counts(arms[1])?];
        let (first, second, delta) = endpoints(groups)?;
        for ((r, group), pct) in arms.into_iter().zip(groups).zip([first, second]) {
            emit(
                id,
                &r["regimen"],
                &r["endpoint"],
                format!("{pct:.4}"),
                "percent",
                Some(group),
                "",
            );
        }
        emit(
            id,
            "LITESPARK-005",
            "Belzutifan minus everolimus",
            format!("{delta:.1}"),
            "percentage points",
            None,
            "",
        );
    }
    Ok(())
}
