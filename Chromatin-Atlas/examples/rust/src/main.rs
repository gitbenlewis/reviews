use chromatin_lab::*;
use std::{collections::HashMap, env, error::Error, path::PathBuf};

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

fn span(row: &Row, suffix: &str) -> Input<Span> {
    Ok((
        row[&format!("chrom{suffix}")].clone(),
        row[&format!("start{suffix}")].parse()?,
        row[&format!("end{suffix}")].parse()?,
    ))
}

fn main() -> Input<()> {
    let ids: Vec<_> = (1..=20).map(|i| format!("X{i:02}")).collect();
    let mut selected: Vec<_> = env::args().skip(1).collect();
    if selected.is_empty() {
        selected = ids.clone();
    }
    if selected.iter().any(|key| !ids.contains(key)) {
        return Err("Use exercise IDs X01 through X20".into());
    }

    let region = span(rows("region")?.first().ok_or("Missing region")?, "")?;
    let interval = (region.1, region.2);
    let mut tracks: HashMap<String, Vec<Interval>> = HashMap::new();
    let mut atac = Vec::new();
    for r in rows("peaks")? {
        let (start, end) = (r["start"].parse()?, r["end"].parse()?);
        tracks
            .entry(r["track"].clone())
            .or_default()
            .push((start, end));
        if r["track"] == "ATAC-seq" {
            atac.push((start, end, r["offset"].parse()?));
        }
    }
    let track = |name: &str| tracks.get(name).map(Vec::as_slice).unwrap_or_default();
    let mut qc = HashMap::new();
    for r in rows("qc")? {
        qc.insert(
            (r["file"].clone(), r["field"].clone()),
            r["value"].parse::<f64>()?,
        );
    }
    let q = |file: &str, field: &str| qc[&(file.to_string(), field.to_string())];
    let hic = |field: &str| q("ENCFF080DPJ", field);
    let mut r = HashMap::new();
    for row in rows("reported")? {
        r.insert(row["key"].clone(), row["value"].parse::<f64>()?);
    }
    let mut left = Vec::new();
    let mut right = Vec::new();
    if selected
        .iter()
        .any(|id| matches!(id.as_str(), "X11" | "X12" | "X13"))
    {
        for row in rows("wgbs")?.iter().filter(|r| r["reference"] == "CG") {
            let file = match row["file"].as_str() {
                "ENCFF750NZN" => &mut left,
                "ENCFF610YDF" => &mut right,
                _ => continue,
            };
            file.push((
                row["chrom"].clone(),
                row["start"].parse()?,
                row["strand"].clone(),
                row["coverage"].parse()?,
                row["percent"].parse()?,
                row["called"] == "CG",
            ));
        }
    }
    let mut output = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for id in selected.iter().filter(|id| seen.insert(*id)) {
        let values = match id.as_str() {
            "X01" => {
                let builds: HashMap<_, _> = rows("files")?
                    .into_iter()
                    .map(|r| (r["id"].clone(), r["assembly"].clone()))
                    .collect();
                coordinates(interval, &builds["ENCFF333TAT"], &builds["ENCFF001TOL"])?
            }
            "X02" => summits(&atac)?,
            "X03" => {
                let replicates = ["ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI"].map(|file| {
                    (
                        q(file, "mito_reads"),
                        q(file, "non_mito_reads"),
                        q(file, "tss_enrichment"),
                    )
                });
                accessibility(
                    interval,
                    track("ATAC-seq"),
                    q("ENCFF333TAT", "frip"),
                    &replicates,
                )?
            }
            "X04" => percentages(&[(r["v2In"], r["v2All"]), (r["multiIn"], r["multiAll"])])?,
            "X05" => null_contrasts([r["wilcox"], r["lrClusters"], r["lrPeaks"]], r["pseudo"]),
            "X06" => {
                let k4 = rows("sites")?
                    .into_iter()
                    .find(|row| {
                        row["accession"] == "P68431" && row["site"] == "4" && row["label"] == "me3"
                    })
                    .ok_or("Missing P68431 K4me3")?;
                let proteins: Vec<_> = rows("proteins")?
                    .into_iter()
                    .map(|row| row["family"].clone())
                    .collect();
                histone_families(
                    k4["site"].parse()?,
                    k4["sequencePosition"].parse()?,
                    &proteins,
                )
            }
            "X07" => {
                let sites: Vec<_> = rows("sites")?
                    .into_iter()
                    .map(|row| {
                        (
                            row["accession"].clone(),
                            row["sequencePosition"].clone(),
                            row["label"].clone(),
                            row["level"].clone(),
                        )
                    })
                    .collect();
                evidence_levels([r["ltp"], r["htp"], r["isd"], r["iss"]], &sites)
            }
            "X08" => percentages(
                &["ENCFF038DDS", "ENCFF909PMV"].map(|f| (q(f, "nreads_in_peaks"), q(f, "nreads"))),
            )?,
            "X09" => cutoffs(
                q("ENCFF843VHC", "N_optimal"),
                q("ENCFF843VHC", "N_conservative"),
            ),
            "X10" => track_coverage(
                interval,
                &["H3K27ac", "H3K4me3", "H3K27me3"].map(|name| track(name).to_vec()),
            )?,
            "X11" => strand_join(&left, &right),
            "X12" => depth_counts(&left, &right, &[1, 5, 10]),
            "X13" => methylation(&left, &right)?,
            "X14" => percentages(&[(r["discordant"], r["tested"]), (r["selected"], r["subset"])])?,
            "X15" => contact_yields(
                hic("sequenced_read_pairs"),
                hic("total_unique"),
                hic("hic_contacts"),
            )?,
            "X16" => contact_classes(
                hic("intra_chromosomal"),
                hic("inter_chromosomal"),
                hic("hic_contacts"),
                hic("long_range_greater_than_20kb"),
            )?,
            "X17" => {
                let mut loops = Vec::new();
                for row in rows("loops")? {
                    loops.push((span(&row, "1")?, span(&row, "2")?));
                }
                let domains = rows("domains")?
                    .iter()
                    .map(|r| span(r, ""))
                    .collect::<Input<Vec<_>>>()?;
                loop_overlaps(region.clone(), &loops, &domains)
            }
            "X18" => multiway(5)?,
            "X19" => ends_per_anchor(&[
                (r["h1Loops"], r["h1Anchors"]),
                (r["hffLoops"], r["hffAnchors"]),
            ])?,
            "X20" => three_layers(
                interval,
                track("ATAC-seq"),
                track("H3K27ac"),
                track("H3K4me3"),
            )?,
            _ => unreachable!(),
        };
        if !values.iter().all(|v| v.is_finite()) {
            return Err("Nonfinite output".into());
        }
        let numbers = values
            .iter()
            .map(f64::to_string)
            .collect::<Vec<_>>()
            .join(", ");
        output.push(format!("  \"{id}\": [{numbers}]"));
    }
    println!("{{\n{}\n}}", output.join(",\n"));
    Ok(())
}
