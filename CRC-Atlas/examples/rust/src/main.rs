use crc_lab::*;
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
        "e-ex-screening",
        "e-ex-overlap",
        "e-ex-selection",
        "e-ex-mixture",
        "e-ex-blood",
        "e-ex-response",
    ];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    println!("exercise\tgroup\tmeasure\tvalue\tunit\tnumerator\tdenominator\tdetail");
    if selected("e-ex-screening") {
        let id = "e-ex-screening";
        let rows = table("screening")?;
        for key in ["e-screen-100-80-95", "e-screen-1000-80-95"] {
            let r = &rows[key];
            let n = r["population"].parse()?;
            let cases = r["cancers"].parse()?;
            let group = format!("{cases} cancers among {n}");
            let (cells, denom, pct) = screening(
                n,
                cases,
                r["sensitivity"].parse()?,
                r["specificity"].parse()?,
            )?;
            let labels = [
                "True positive",
                "False positive",
                "False negative",
                "True negative",
            ];
            for (label, count) in labels.into_iter().zip(cells) {
                emit(id, &group, label, count, "people", None, "");
            }
            emit(
                id,
                &group,
                "Positive predictive value",
                format!("{pct:.4}"),
                "percent",
                Some((cells[0], denom)),
                "",
            );
        }
    }
    if selected("e-ex-overlap") {
        let id = "e-ex-overlap";
        let cohorts = table("cohorts")?;
        let assays = table("availability")?;
        let pairs = table("overlaps")?;
        for key in ["g-tcga-coad", "g-tcga-read"] {
            let study = &cohorts[key]["study"];
            let total = cohorts[key]["size"].parse()?;
            let rna = assays[&format!("{key}-rna")]["available"].parse()?;
            let maf = assays[&format!("{key}-maf")]["available"].parse()?;
            let pair = &pairs[&format!("{key}-rna-maf")];
            let either = pair["either"].parse()?;
            let recorded = [
                pair["both"].parse()?,
                pair["leftOnly"].parse()?,
                pair["rightOnly"].parse()?,
                pair["neither"].parse()?,
            ];
            let (cells, pct) = overlap(total, rna, maf, either, recorded)?;
            let labels = ["Both", "RNA only", "Masked mutations only", "Neither"];
            for (label, count) in labels.into_iter().zip(cells) {
                emit(id, study, label, count, "GDC cases", None, "");
            }
            let both = cells[0];
            emit(
                id,
                study,
                "Both among all cases",
                format!("{pct:.4}"),
                "percent",
                Some((both, total)),
                &format!("{rna} + {maf} - {either} = {both}"),
            );
        }
    }
    if selected("e-ex-selection") {
        let id = "e-ex-selection";
        let strata = table("strata")?;
        let group = &strata["g-msk-all"];
        let samples = group["samples"].parse()?;
        let mutations = table("mutations")?;
        for gene in ["KRAS", "TCF7L2"] {
            let r = &mutations[&format!("g-msk-all-{gene}-any")];
            let missing = r["noSequence"].parse()?;
            let omitted = r["offPanel"].parse()?;
            let detected = r["positive"].parse()?;
            let positive_people = r["positivePeople"].parse()?;
            let people = r["people"].parse()?;
            let (eligible, by_sample, by_person) = selection(
                samples,
                missing,
                omitted,
                r["eligible"].parse()?,
                detected,
                positive_people,
                people,
            )?;
            emit(id, gene, "No sequence", missing, "specimens", None, "");
            emit(
                id,
                gene,
                "Gene outside panel",
                omitted,
                "specimens",
                None,
                "",
            );
            emit(
                id,
                gene,
                "Positive with unspecified origin",
                &r["originUnspecified"],
                "specimens",
                None,
                "",
            );
            emit(
                id,
                gene,
                "Positive specimens",
                format!("{by_sample:.4}"),
                "percent",
                Some((detected, eligible)),
                &format!("{samples} - {missing} - {omitted} = {eligible} eligible"),
            );
            emit(
                id,
                gene,
                "Positive people",
                format!("{by_person:.4}"),
                "percent",
                Some((positive_people, people)),
                &format!("{people} of {} people eligible", group["people"]),
            );
        }
    }
    if selected("e-ex-mixture") {
        let id = "e-ex-mixture";
        let markers = table("mixture")?;
        let mut keys: Vec<_> = markers.keys().collect();
        keys.sort();
        let mut profiles = Vec::new();
        for key in &keys {
            let r = &markers[*key];
            profiles.push([
                r["epithelial"].parse()?,
                r["stromal"].parse()?,
                r["immune"].parse()?,
            ]);
        }
        for shares in [[60.0, 25.0, 15.0], [30.0, 55.0, 15.0]] {
            let group = format!("{}/{}/{}", shares[0], shares[1], shares[2]);
            for (key, ([a, b, c], total)) in keys.iter().zip(mixture(&profiles, shares)) {
                let r = &markers[*key];
                let detail = format!("epithelial {a:.2} + stromal {b:.2} + immune {c:.2}");
                emit(
                    id,
                    &group,
                    &r["marker"],
                    format!("{total:.2}"),
                    &r["unit"],
                    None,
                    &detail,
                );
            }
        }
    }
    if selected("e-ex-blood") {
        let id = "e-ex-blood";
        let rows = table("landmarks")?;
        for week in [4, 12] {
            let mut visits = Vec::new();
            for r in rows.values() {
                let event = if r["eventWeek"].is_empty() {
                    None
                } else {
                    Some(r["eventWeek"].parse()?)
                };
                visits.push((
                    r["code"].clone(),
                    event,
                    r["observedThrough"].parse()?,
                    r[&format!("week{week}")].clone(),
                ));
            }
            let groups = landmark(week, &visits)?;
            let label = format!("Week {week}");
            let measures = [
                "Recurrence by landmark",
                "Observation ended earlier",
                "Missing draw",
                "Included",
            ];
            for (measure, codes) in measures.into_iter().zip(&groups) {
                emit(
                    id,
                    &label,
                    measure,
                    codes.len(),
                    "people",
                    None,
                    &codes.join(","),
                );
            }
            let outcomes = [
                "Later recurrence",
                "Event-free through week 52",
                "Unknown at week 52",
            ];
            for (draw, cells) in ["Detected", "Undetected"]
                .into_iter()
                .zip(groups[4..].chunks(3))
            {
                for (measure, codes) in outcomes.into_iter().zip(cells) {
                    emit(
                        id,
                        &format!("{label} {draw}"),
                        measure,
                        codes.len(),
                        "people",
                        None,
                        &codes.join(","),
                    );
                }
            }
        }
    }
    if selected("e-ex-response") {
        let id = "e-ex-response";
        let rows = table("response")?;
        for key in ["e-response-icr", "e-response-inv"] {
            let r = &rows[key];
            let group = &r["assessor"];
            if r["positive"].is_empty() || r["eligible"].is_empty() {
                return Err("Each assessment needs explicit response counts".into());
            }
            let k = r["positive"].parse()?;
            let n = r["eligible"].parse()?;
            let treated = r["treated"].parse()?;
            let (outside, pct, lower, upper) = response(k, n, treated)?;
            emit(id, group, "Treated", treated, "people", None, &r["cutoff"]);
            emit(
                id,
                group,
                "Outside assessment denominator",
                outside,
                "people",
                None,
                "",
            );
            emit(
                id,
                group,
                "cCR12",
                format!("{pct:.4}"),
                "percent",
                Some((k, n)),
                &r["role"],
            );
            for (side, bound) in [("lower", lower), ("upper", upper)] {
                let label = r[side].parse::<i64>()?;
                let matched = if bound.round_ties_even() as i64 == label {
                    "yes"
                } else {
                    "no"
                };
                emit(
                    id,
                    group,
                    &format!("Exact 95% CI {side}"),
                    format!("{bound:.4}"),
                    "percent",
                    None,
                    &format!("Table 13 {label}% | rounded match {matched}"),
                );
            }
            if !r["noticeLower"].is_empty() {
                emit(
                    id,
                    group,
                    "FDA notice lower",
                    &r["noticeLower"],
                    "percent",
                    None,
                    "",
                );
            }
        }
    }
    Ok(())
}
