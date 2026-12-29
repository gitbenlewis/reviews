//! Run in the extracted examples directory next to inputs.csv.
use bayes_lab::*;
use std::collections::HashMap;
use std::env;
use std::error::Error;

const CALCULATIONS: [fn(&Inputs) -> Answer; 12] = [
    five_results,
    flagged_items,
    prior_surprise,
    batch_capacity,
    signal_rate,
    normal_slope,
    site_prediction,
    switch_counts,
    chain_comparison,
    historical_weight,
    stopping_rule,
    arm_difference,
];

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<_> = env::args().skip(1).collect();
    let ids: Vec<_> = (1..=CALCULATIONS.len()).map(|i| i.to_string()).collect();
    if args.len() > 1 || args.first().is_some_and(|id| !ids.contains(id)) {
        return Err("Supply one exercise ID from 1 to 12, or omit it to run all.".into());
    }

    let mut cases: HashMap<String, Inputs> = HashMap::new();
    let mut reader = csv::Reader::from_path("inputs.csv")?;
    if !reader
        .headers()?
        .iter()
        .eq(["exercise", "parameter", "values"])
    {
        return Err("Check the three headers in inputs.csv".into());
    }
    for record in reader.records() {
        let record = record?;
        let case = cases.entry(record[0].to_owned()).or_default();
        let key = record[1].to_owned();
        let fields: Vec<f64> = record[2]
            .split_whitespace()
            .map(str::parse)
            .collect::<Result<_, _>>()?;
        if key.is_empty()
            || !fields.iter().all(|x| x.is_finite())
            || case.insert(key, fields).is_some()
        {
            return Err("Check input names and values in inputs.csv".into());
        }
    }
    for (id, calculate) in ids.iter().zip(CALCULATIONS) {
        if args.is_empty() || args.contains(id) {
            let case = cases
                .get(id)
                .ok_or_else(|| format!("Missing exercise {id}"))?;
            for (key, value) in calculate(case)? {
                if !value.is_finite() {
                    return Err(format!("Undefined result for {key}").into());
                }
                println!("{id}\t{key}\t{value:.10}");
            }
        }
    }
    Ok(())
}
