use grn_lab::*;
use std::{collections::HashMap, env, error::Error, path::PathBuf};

type Row = HashMap<String, String>;
type Input<T> = Result<T, Box<dyn Error>>;

fn root() -> PathBuf {
    env::var_os("CARGO_MANIFEST_DIR")
        .map(|folder| PathBuf::from(folder).join(".."))
        .unwrap_or_else(|| PathBuf::from("."))
}

fn rows(name: &str) -> Input<Vec<Row>> {
    let file = root().join(format!("{name}.csv"));
    Ok(csv::Reader::from_path(file)?
        .deserialize()
        .collect::<Result<_, _>>()?)
}

use serde_json::{from_value, Value};
use std::fs;

fn flag(code: &str) -> Input<bool> {
    match code {
        "1" => Ok(true),
        "0" => Ok(false),
        _ => Err("Expected a binary flag".into()),
    }
}

fn released_edges() -> Input<Vec<Prior>> {
    let mut links = Vec::new();
    for r in rows("released_edges")? {
        links.push((
            r["cluster"].clone(),
            r["source"].clone(),
            r["target"].clone(),
            r["prior_regions"].parse()?,
            flag(&r["extra_prior"])?,
        ));
    }
    Ok(links)
}

fn exercise(id: &str) -> Input<String> {
    let text = match id {
        "E01" | "E02" | "E08" => {
            let obs: HashMap<_, _> = rows("observations")?
                .into_iter()
                .map(|row| (row["id"].clone(), row))
                .collect();
            let fraction = |key: &str| -> Input<f64> {
                Ok(percent(
                    obs[key]["value"].parse()?,
                    obs[key]["denominator"].parse()?,
                )?)
            };
            if id == "E01" {
                format!("Motifs inside peaks {:.1}%", fraction("motif")?)
            } else if id == "E02" {
                format!(
                    "Cut fractions {:.2}% and {:.2}% | HbF cells {}% | RNA {}%",
                    fraction("WT")?,
                    fraction("D3")?,
                    obs["hbf"]["value"],
                    obs["hbg"]["value"]
                )
            } else {
                let table = rows("target_coverage")?;
                let c = table.first().ok_or("Missing target coverage")?;
                format!("SCENIC count ratio {:.2}% | STAT1 mapped {}/{} | shortlist union {}, common {}",
                        fraction("brain")?,c["mapped"],c["eligible"],c["union_size"],c["intersection_size"])
            }
        }
        "E03" => {
            let circuit: HashMap<_, _> = rows("circuit")?
                .into_iter()
                .map(|r| {
                    (
                        r["id"].clone(),
                        (r["source"].clone(), r["target"].clone(), r["sign"].clone()),
                    )
                })
                .collect();
            let path = ["R2", "R3", "R4", "R5"].map(|key| circuit[key].clone());
            format!("Path sign {:+}", path_sign(&path)?)
        }
        "E04" => {
            let mut kd = HashMap::new();
            for r in rows("decay")? {
                kd.insert(r["gene"].clone(), r["kd"].parse::<f64>()?);
            }
            let mut series = Vec::new();
            for r in rows("timecourse")? {
                series.push((r["hour"].parse()?, r["mean"].parse()?));
            }
            let (a, x) = decay(kd["CDKN1A"], 3)?;
            let (b, y) = decay(kd["DDB2"], 3)?;
            format!(
                "Half-times {a:.2} and {b:.2} h | at 3 h {x:.2}% and {y:.2}% | CDKN1A peak {} h",
                peak_hour(&series)?
            )
        }
        "E05" => {
            let mut stages = Vec::new();
            for r in rows("stages")? {
                stages.push((
                    r["stage"].clone(),
                    r["profiles"].parse()?,
                    r["donors"].parse()?,
                ));
            }
            let (n, d, total) = stage_counts(&stages, "P5")?;
            format!("P5 {n} profiles from {d} donors | {total} profiles overall")
        }
        "E06" => {
            let mut pairs = Vec::new();
            for r in rows("gene_pairs")? {
                pairs.push((
                    r["gene"].clone(),
                    r["partner"].clone(),
                    r["cross"].parse()?,
                    r["ss_gene"].parse()?,
                    r["ss_partner"].parse()?,
                    r["r"].parse()?,
                ));
            }
            let mut predictors = Vec::new();
            for r in rows("predictors")? {
                predictors.push((r["source"].clone(), r["importance"].parse()?));
            }
            let (r, k, hub, degree, best, importance) = connectivity(&pairs, &predictors)?;
            format!("r {r:.6} | ISG15 k {k:.4} | hub {hub} {degree:.4} | predictor {best} {importance:.4}")
        }
        "E07" => {
            let mut donors = Vec::new();
            for r in rows("donor_pairs")? {
                donors.push((
                    r["control_gene"].parse()?,
                    r["control_library"].parse()?,
                    r["stim_gene"].parse()?,
                    r["stim_library"].parse()?,
                ));
            }
            let (positive, n, mean, low, high) = paired_effect(&donors)?;
            format!(
                "Positive {positive}/{n} | mean {mean:.4} | leave-one-out {low:.4} to {high:.4}"
            )
        }
        "E09" => {
            let (triplet, n, pairs) = extra_only(&released_edges()?, true, false);
            format!("Complete triplet {triplet} | extra-only {n} rows across {pairs} pairs")
        }
        "E10" => {
            let mut shared = Vec::new();
            for r in rows("shared")? {
                shared.push((
                    r["source"].clone(),
                    r["target"].clone(),
                    r["CellOracle"].parse()?,
                    flag(&r["binding"])?,
                    flag(&r["perturbation"])?,
                    flag(&r["joint"])?,
                ));
            }
            let (a, b, binding, joint) = benchmark(&shared)?;
            let ap = |x: Option<f64>| {
                x.map(|v| format!("{v:.7}"))
                    .unwrap_or_else(|| "undefined".into())
            };
            format!(
                "1:10 baseline {:.2}% | first 25 hits {a} and {b} | binding AP {} | joint AP {}",
                percent(1., 11.)?,
                ap(binding),
                ap(joint)
            )
        }
        "E11" => {
            let (n, total, p) = target_overlap(&released_edges()?, "Gata1", "Ery_4", "MEP_0")?;
            format!("Gata1 overlap {n}/{total} = {p:.2}%")
        }
        "E12" => {
            let mut positions = Vec::new();
            for r in rows("vectors")? {
                let gradient = [r["gx"].parse()?, r["gy"].parse()?];
                let fields = [
                    r["dx"].parse()?,
                    r["dy"].parse()?,
                    r["control_x"].parse()?,
                    r["control_y"].parse()?,
                    r["score"].parse()?,
                    r["control_score"].parse()?,
                ];
                positions.push((r["position"].parse()?, gradient, fields));
            }
            let (position, score, control) = minimum_projection(&positions)?;
            let opposition = dot([-1., 0.], [1., 0.]);
            format!("Unit opposition {opposition} | minimum at grid {position} | score {score:.6} | control {control:.6}")
        }
        _ => return Err("Use E01 through E12 or O1 through O9".into()),
    };
    Ok(format!("{id}  {text}"))
}

fn array(value: &Value) -> Input<&Vec<Value>> {
    value
        .as_array()
        .ok_or_else(|| "Missing an exported array".into())
}

fn network(sim: &Value, cap: &str) -> Input<Vec<Network>> {
    let mut groups = Vec::new();
    for group in array(&sim["networks"][cap])? {
        let mut targets = Vec::new();
        for t in array(&group["targets"])? {
            targets.push((
                from_value(t["gene"].clone())?,
                from_value(t["rank"].clone())?,
                from_value(t["weight"].clone())?,
            ));
        }
        groups.push((
            from_value(group["cluster"].clone())?,
            from_value(group["retained"].clone())?,
            targets,
        ));
    }
    Ok(groups)
}

// These checks start at the two saved JSON exports. No CellOracle model is fitted here.
fn walkthrough(id: &str, source: &Value, sim: &Value) -> Input<String> {
    let text = match id {
        "O1" => {
            let versions = fs::read_to_string(root().join("celloracle-versions.txt"))?;
            let installed = versions
                .lines()
                .find_map(|r| r.strip_prefix("celloracle=="))
                .ok_or("Missing CellOracle version")?;
            let entries: Vec<_> = rows("celloracle-inputs")?
                .iter()
                .map(|r| (r["name"].clone(), r["sha256"].clone()))
                .collect();
            let n = release_manifest(
                sim["version"].as_str().ok_or("Missing version")?,
                installed,
                &entries,
            )?;
            format!("CellOracle {installed} | {n} recorded input digests")
        }
        "O2" => {
            let mut groups = Vec::new();
            for g in array(&source["groups"])? {
                let mut bins = Vec::new();
                for bin in array(&g["bins"])? {
                    bins.push(from_value(bin[2].clone())?);
                }
                groups.push((
                    from_value(g["cluster"].clone())?,
                    from_value(g["n"].clone())?,
                    bins,
                ));
            }
            let (cells, genes, n) = count_layer(
                from_value(source["n"].clone())?,
                from_value(source["genes"].clone())?,
                &groups,
            )?;
            format!("{cells} cells | {genes} genes | {n} groups")
        }
        "O3" => {
            let (total, regions, extra) = prior_support(&released_edges()?, "Cebpa", "Hp");
            format!("Cebpa to Hp | {total} released links | {regions} region-supported | {extra} extra-only")
        }
        "O4" => {
            let (pcs, k, sight, maximum) = neighborhood(
                from_value(source["n"].clone())?,
                from_value(sim["pcs"].clone())?,
                from_value(sim["k"].clone())?,
            )?;
            format!("{pcs} recorded PCs | k {k} | b_sight {sight} | b_maxl {maximum}")
        }
        "O5" => {
            let (total, positive, negative) = ranked_targets(2000, &network(sim, "2000")?)?;
            format!(
                "{} at cap 2000 | {total} links | {positive} positive | {negative} negative",
                sim["tf"].as_str().ok_or("Missing factor")?
            )
        }
        "O6" => {
            let small = network(sim, "2000")?;
            let large = network(sim, "10000")?;
            let (common, extra) = cap_sensitivity(2000, &small, &large)?;
            format!("Cap 2000 to 10000 | {common} targets retained | {extra} additional cluster-target pairs")
        }
        "O7" | "O9" => {
            let grid: Vec<[f64; 6]> = from_value(sim["grid"].clone())?;
            retained_grid(from_value(sim["size"].clone())?, &grid)?;
            let runs = array(&sim["runs"])?;
            let mut lengths = Vec::new();
            for run in runs {
                lengths.push(array(&run["vectors"])?.len());
            }
            projection_runs(grid.len(), &lengths)?;
            let mut reports = Vec::new();
            for run in runs {
                let vectors: Vec<[f64; 6]> = from_value(run["vectors"].clone())?;
                let label = format!("cap {} steps {}", run["cap"], run["steps"]);
                if id == "O7" {
                    let (x, y) = projected_lengths(&vectors)?;
                    reports.push(format!("{label} mean lengths {x:.6}/{y:.6}"));
                } else {
                    let (x, y) = signed_grid(&grid, &vectors)?;
                    reports.push(format!("{label} negative {x}/{y}"));
                }
            }
            format!("Model/control | {}", reports.join(" | "))
        }
        "O8" => {
            let grid: Vec<[f64; 6]> = from_value(sim["grid"].clone())?;
            let (n, total, low, high) = retained_grid(from_value(sim["size"].clone())?, &grid)?;
            format!("{n}/{total} retained positions | fitted order {low:.6} to {high:.6}")
        }
        _ => return Err("Use E01 through E12 or O1 through O9".into()),
    };
    Ok(format!("{id}  {text}"))
}

fn main() -> Input<()> {
    let mut explore = false;
    let mut ids = Vec::new();
    for arg in env::args().skip(1) {
        if arg == "--explore" {
            explore = true;
        } else {
            ids.push(arg);
        }
    }
    if ids.is_empty() {
        ids = (1..=12).map(|i| format!("E{i:02}")).collect();
    }
    let expected = if !explore && ids.iter().any(|id| id.starts_with('E')) {
        Some(fs::read_to_string(root().join("expected.txt"))?)
    } else {
        None
    };
    let mut exports = None;
    for id in ids {
        if id.starts_with('O') {
            if exports.is_none() {
                let data = root().join("data");
                exports = Some((
                    serde_json::from_slice(&fs::read(data.join("oracle.json"))?)?,
                    serde_json::from_slice(&fs::read(data.join("simulation.json"))?)?,
                ));
            }
            let (source, sim) = exports.as_ref().unwrap();
            println!("{}", walkthrough(&id, source, sim)?);
        } else {
            let line = exercise(&id)?;
            println!("{line}");
            if expected
                .as_ref()
                .is_some_and(|text| !text.lines().any(|r| r == line))
            {
                return Err(
                    "Results differ from expected.txt. Use --explore for changed inputs.".into(),
                );
            }
        }
    }
    Ok(())
}
