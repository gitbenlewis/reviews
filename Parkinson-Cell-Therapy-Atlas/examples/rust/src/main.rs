use pdcell_lab::*;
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

    let mut reader = csv::Reader::from_path(root.join(file))?;
    Ok(reader.deserialize().collect::<Result<_, _>>()?)
}

fn main() -> LabResult<()> {
    const IDS: &[&str] = &["E01", "E02", "E03", "E04", "E05", "E06", "E07", "E08"];
    let ids: Vec<_> = env::args().skip(1).collect();
    if let Some(id) = ids.iter().find(|id| !IDS.contains(&id.as_str())) {
        return Err(format!("Unknown exercise {id}. Choose {}", IDS.join(", ")).into());
    }
    let selected = |id: &str| ids.is_empty() || ids.iter().any(|x| x == id);

    let mut data = Outcomes::new();
    let mut denominators = HashMap::new();
    for row in read("outcomes")? {
        data.insert(
            row["id"].clone(),
            (row["value"].parse()?, row["unit"].clone()),
        );
        denominators.insert(row["id"].clone(), row["denominator"].clone());
    }
    let studies = read("studies")?;
    if selected("E01") {
        let eligible = [
            denominators["ky_off"].parse()?,
            denominators["ky_on"].parse()?,
        ];
        for (state, (n, d, pct)) in ["OFF", "ON"]
            .into_iter()
            .zip(examinations(&data, eligible)?)
        {
            println!("E01 {state} {n:.0}/{d} = {pct:.1}%");
        }
    }
    if selected("E02") {
        let cohorts: HashMap<_, _> = studies
            .iter()
            .map(|r| (r["id"].as_str(), r["cohort"].as_str()))
            .collect();
        let unique = unique_recipients(&data, cohorts["expdite"], cohorts["extension"])?;
        println!("E02 {unique:.0} unique recipients");
    }
    if selected("E03") {
        let change = diary_change(&data)?;
        println!("E03 {change:+.1} hours/day at month 18");
    }
    if selected("E04") {
        let (off, on, pet) = clinical_measures(&data)?;
        println!("E04 OFF {off:.1} points, ON {on:.1} points, PET {pet:+.1}%");
    }
    if selected("E05") {
        let (events, affected, assessed, recipients) = safety(&data)?;
        println!("E05 ASPIRO {events:.0} events in {affected:.0} person, STEM-PD {assessed:.0}/{recipients:.0} at month 12");
    }
    if selected("E06") {
        let (change, reported) = imaging(&data)?;
        println!("E06 {change:.3}% from rounded means, {reported:.1}% reported");
    }
    if selected("E07") {
        let (lines, donors) = donor_units(&data)?;
        println!("E07 {lines:.0} lines from {donors:.0} donors");
    }
    if selected("E08") {
        let terms = read("decisions")?
            .iter()
            .map(|r| (r["id"].clone(), r["term"].clone()))
            .collect();
        let windows = studies
            .iter()
            .map(|r| (r["id"].clone(), r["window"].clone()))
            .collect();
        println!("E08 {}", clocks(&terms, &windows)?.join(" | "));
    }
    Ok(())
}
