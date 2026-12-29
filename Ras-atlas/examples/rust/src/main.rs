use ras_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type LabResult<T> = Result<T, Box<dyn Error>>;

fn read(name: &str) -> LabResult<Vec<Row>> {
    let file = format!("../data/examples/{name}.csv");
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));

    let mut reader = csv::Reader::from_path(root.join(file))?;
    let rows: Vec<Row> = reader.deserialize().collect::<Result<_, _>>()?;
    if rows.is_empty() || rows.iter().any(|r| r["origin"] != "synthetic") {
        return Err(format!("Expected synthetic data in {name}").into());
    }
    Ok(rows)
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &[
        "r-ex-variants",
        "r-ex-mixtures",
        "r-ex-clones",
        "r-ex-dependencies",
        "r-ex-screen",
        "r-ex-rna",
        "r-ex-phospho",
        "r-ex-cells",
        "r-ex-plasma",
    ];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    println!("synthetic_lab\titem\tmetric\tvalue");
    if selected("r-ex-variants") {
        for r in read("variants")? {
            let key = format!(
                "{}:c.{}{}>{}",
                r["transcript"], r["position"], r["reference"], r["alternate"]
            );
            let protein = annotate(
                r["position"].parse()?,
                &r["codon"],
                r["reference"].parse()?,
                r["alternate"].parse()?,
            )?;
            println!("variants\t{key}\t{}\t{protein}", r["gene"]);
        }
    }
    if selected("r-ex-mixtures") {
        for r in read("mixtures")? {
            let (vaf, estimate, flag) = mixture(
                r["alternate_reads"].parse()?,
                r["total_reads"].parse()?,
                r["purity"].parse()?,
                r["tumor_copies"].parse()?,
                r["mutant_copies"].parse()?,
            )?;
            let metric = if flag { "ccf_check" } else { "ccf" };
            println!("mixtures\t{}\tvaf\t{vaf:.6}", r["scenario"]);
            println!("mixtures\t{}\t{metric}\t{estimate:.6}", r["scenario"]);
        }
    }
    if selected("r-ex-clones") {
        for r in read("clones")? {
            let (lo, hi) = overlap(r["fraction_a"].parse()?, r["fraction_b"].parse()?);
            println!("clones\t{}\toverlap_min\t{lo:.6}", r["specimen"]);
            println!("clones\t{}\toverlap_max\t{hi:.6}", r["specimen"]);
        }
    }
    if selected("r-ex-dependencies") {
        let mut models = Vec::new();
        for r in read("dependencies")? {
            models.push((
                r["lineage"].clone(),
                r["kras_group"].clone(),
                r["kras_gene_effect"].parse()?,
            ));
        }
        for (lineage, hot, reference, difference) in dependencies(&models)? {
            println!("dependencies\t{lineage}\thotspot_n\t{hot}");
            println!("dependencies\t{lineage}\treference_n\t{reference}");
            println!("dependencies\t{lineage}\tmean_difference\t{difference:.6}");
        }
    }
    if selected("r-ex-screen") {
        let rows = read("screen")?;
        let mut guides = Vec::new();
        for r in &rows {
            guides.push((
                r["target"].clone(),
                r["start_reads"].parse()?,
                r["end_reads"].parse()?,
            ));
        }
        for (r, change) in rows.iter().zip(screen(&guides)?) {
            println!("screen\t{}\tadjusted_log2_ratio\t{change:.6}", r["guide"]);
        }
    }
    if selected("r-ex-rna") {
        for r in read("rna")? {
            let change = rna(
                r["before_reads"].parse()?,
                r["before_library"].parse()?,
                r["after_reads"].parse()?,
                r["after_library"].parse()?,
            )?;
            println!("rna\t{}_{}\tlog2_ratio\t{change:.6}", r["pair"], r["gene"]);
        }
    }
    if selected("r-ex-phospho") {
        let mut signals = Vec::new();
        for r in read("phospho")? {
            signals.push((
                r["hour"].clone(),
                r["phospho_signal"].parse()?,
                r["protein_signal"].parse()?,
            ));
        }
        for ((hour, _, _), relative) in signals.iter().zip(phospho(&signals)?) {
            println!("phospho\t{hour}\trelative_to_baseline\t{relative:.6}");
        }
    }
    if selected("r-ex-cells") {
        let mut cells = Vec::new();
        for r in read("cells")? {
            if r["cell_type"] == "epithelial" {
                cells.push((
                    r["donor"].clone(),
                    r["dusp6_counts"].parse()?,
                    r["total_counts"].parse()?,
                ));
            }
        }
        for (donor, cpm) in donor_rates(&cells)? {
            println!("cells\t{donor}\tcounts_per_million\t{cpm:.6}");
        }
    }
    if selected("r-ex-plasma") {
        let mut draws = Vec::new();
        for r in read("plasma")? {
            draws.push((
                r["draw"].clone(),
                r["mutant_molecules"].parse()?,
                r["informative_molecules"].parse()?,
            ));
        }
        for ((name, _, _), (observed, zero)) in draws.iter().zip(plasma(&draws)?) {
            println!("plasma\t{name}\tobserved_fraction\t{observed:.6}");
            println!("plasma\t{name}\tp_zero_if_unchanged\t{zero:.6}");
        }
    }
    Ok(())
}
