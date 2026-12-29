use clinical_lab::{task, Row, Tables, TASKS};
use std::{env, error::Error, io, process::ExitCode};

fn run() -> Result<(), Box<dyn Error>> {
    let mut ids: Vec<_> = env::args().skip(1).collect();
    if ids.is_empty() {
        ids = TASKS.iter().map(|item| item.id.to_owned()).collect();
    }
    let mut out = csv::Writer::from_writer(io::stdout());
    out.write_record([
        "id", "section", "group", "measure", "value", "display", "unit",
    ])?;
    for id in ids {
        let item = task(&id)?;
        let mut batch = Tables::new();
        for name in item.inputs.split_whitespace() {
            let layer = if name.starts_with("RAW") {
                "raw"
            } else if name.starts_with("AD") {
                "adam"
            } else {
                "sdtm"
            };
            let path = if name == "scans" {
                "examples/scans.csv".to_owned()
            } else {
                format!("data/{layer}/{name}.csv")
            };
            let mut input = csv::Reader::from_path(&path).map_err(|e| format!("{path}: {e}"))?;
            let columns = input.headers()?;
            if columns
                .iter()
                .collect::<std::collections::BTreeSet<_>>()
                .len()
                != columns.len()
            {
                return Err(format!("Duplicate column in {path}").into());
            }
            let records = input.deserialize::<Row>().collect::<Result<_, _>>()?;
            batch.insert(name.into(), records);
        }
        for (section, group, measure, n, label, unit, digits) in
            item.run(&batch).map_err(|e| format!("{id}: {e}"))?
        {
            let value = n.map(|x| x.to_string()).unwrap_or(label);
            let display = match n {
                Some(x) => format!("{x:.digits$}"),
                None if value.is_empty() => "NA".into(),
                None => value.clone(),
            };
            out.write_record([&id, &section, &group, &measure, &value, &display, &unit])?;
        }
    }
    out.flush()?;
    Ok(())
}
fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("{e}");
            ExitCode::FAILURE
        }
    }
}
