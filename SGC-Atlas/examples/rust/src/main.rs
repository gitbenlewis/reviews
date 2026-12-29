use sgc_lab::*;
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

fn counts() -> LabResult<HashMap<String, u64>> {
    let mut counts = HashMap::new();
    for r in read("cohorts")? {
        counts.insert(r["id"].clone(), r["value"].parse()?);
    }
    Ok(counts)
}

fn percent(value: Option<f64>) -> String {
    value
        .map(|p| format!("{p:.1}%"))
        .unwrap_or_else(|| "undefined".into())
}

fn show(values: Vec<Option<f64>>) {
    println!(
        "{}",
        values
            .into_iter()
            .map(percent)
            .collect::<Vec<_>>()
            .join(" / ")
    );
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &[
        "X01", "X02", "X03", "X04", "X05", "X06", "X07", "X08", "X09", "X10",
    ];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    if selected("X01") {
        show(case_mix(&counts()?)?);
    }
    if selected("X02") {
        let rows: Vec<_> = read("specimens")?
            .into_iter()
            .map(|r| {
                (
                    r["person"].clone(),
                    r["primary"].clone(),
                    r["phase"].clone(),
                )
            })
            .collect();
        let (people, sites, missing, before, after) = specimens(&rows)?;
        println!("{people} people, {sites} known sites, {missing} unknown, {before} specimens -> {after} specimens");
    }
    if selected("X03") {
        let rows: Vec<_> = read("testing")?
            .into_iter()
            .map(|r| (r["rna"].clone(), r["repeat"].clone()))
            .collect();
        let (a, n, b, m, untested, unresolved) = testing(&rows);
        println!(
            "{a}/{n} confirmed -> {b}/{m} confirmed, {untested} untested, {unresolved} unresolved"
        );
    }
    if selected("X04") {
        let mut visits = Vec::new();
        for r in read("visits")? {
            visits.push((r["month"].parse()?, r["distant"].clone()));
        }
        let display =
            |(m, event)| format!("{m} months {}", if event { "detected" } else { "censored" });
        println!(
            "{} -> {}",
            display(endpoint(&visits, 18)?),
            display(endpoint(&visits, 24)?)
        );
    }
    if selected("X05") {
        let mut rows = Vec::new();
        for r in read("accOutcomes")? {
            rows.push((
                r["arm"].clone(),
                r["endpoint"].clone(),
                r["percent"].parse()?,
            ));
        }
        let (ax, obs, orr) = outcomes(&rows)?;
        println!("{ax}% vs {obs}% PFS, {orr}% axitinib ORR");
    }
    if selected("X06") {
        show(origins(&counts()?)?);
    }
    if selected("X07") {
        let mut profiles = Vec::new();
        for r in read("profiles")? {
            profiles.push((r["hras"].parse()?, r["pik3ca"].parse()?));
        }
        let (n, d, both, hras, pik3ca) = reverse(&counts()?, &profiles)?;
        println!("{n}/{d} published, {both}/{hras} vs {both}/{pik3ca} simulated");
    }
    if selected("X08") {
        let mut reads = Vec::new();
        for r in read("reads")? {
            reads.push((r["variant"].parse()?, r["depth"].parse()?));
        }
        show(read_fractions(&reads)?);
    }
    if selected("X09") {
        let (treated, evaluable, values) = responses(&counts()?)?;
        println!(
            "{treated} treated, {evaluable} evaluable, {} PR, {} SD, {} PR + SD",
            percent(values[0]),
            percent(values[1]),
            percent(values[2])
        );
    }
    if selected("X10") {
        let subset = read("cohorts")?
            .into_iter()
            .find(|r| r["id"] == "fits")
            .ok_or("Missing selected subset")?;
        let plan = read("evidence")?
            .into_iter()
            .find(|r| r["id"] == "plan")
            .ok_or("Missing study plan")?;
        let (n, d, h, he, chosen, sgc) =
            selected_cases(&counts()?, &subset["parent"], &plan["kind"])?;
        println!("All {n} treated, {d} evaluable. HRAS {h} treated, {he} evaluable. {chosen} selected, {sgc} salivary. SGC ORR unavailable.");
    }
    Ok(())
}
