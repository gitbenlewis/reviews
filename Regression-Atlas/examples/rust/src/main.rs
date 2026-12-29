use regression_lab::*;
use std::{collections::HashMap, env, error::Error, path::PathBuf, str::FromStr};

type Input<T> = Result<T, Box<dyn Error>>;

fn root() -> PathBuf {
    env::var_os("CARGO_MANIFEST_DIR")
        .map(|folder| PathBuf::from(folder).join(".."))
        .unwrap_or_else(|| PathBuf::from("."))
}

struct Row<'a> {
    fields: HashMap<String, String>,
    headers: &'a csv::StringRecord,
}

impl Row<'_> {
    fn value<T: FromStr>(&self, key: &str) -> Input<T> {
        let text = self
            .fields
            .get(key)
            .ok_or_else(|| format!("Missing column {key}"))?;
        if text.is_empty() || text.parse::<f64>().is_ok_and(|v| !v.is_finite()) {
            return Err(format!("Missing or nonfinite {key}").into());
        }
        text.parse()
            .map_err(|_| format!("Invalid {key} value {text}").into())
    }
}

fn read<T>(name: &str, parse: impl Fn(Row) -> Input<T>) -> Input<Vec<T>> {
    let mut reader = csv::Reader::from_path(root().join(format!("{name}.csv")))?;
    let headers = reader.headers()?.clone();
    reader
        .deserialize()
        .map(|record| {
            parse(Row {
                fields: record?,
                headers: &headers,
            })
        })
        .collect()
}

fn calculate(number: u8) -> Input<Metrics> {
    let result = match number {
        1 => {
            let forecasts = read("inputs/bike", |r| {
                Ok((
                    r.value("date")?,
                    r.value("split")?,
                    r.value("actual")?,
                    [
                        r.value("seasonal")?,
                        r.value("ols")?,
                        r.value("ridge")?,
                        r.value("boost")?,
                    ],
                ))
            })?;
            score_forecasts(&forecasts)?
        }
        2 => {
            let points = read("inputs/line", |r| Ok((r.value("x")?, r.value("y")?)))?;
            line_intervals(&points)?
        }
        3 => {
            let rows = read("inputs/categories", |r| {
                Ok((
                    r.value("split")?,
                    r.value("level")?,
                    r.value("x")?,
                    r.value("y")?,
                ))
            })?;
            category_contrasts(&rows)?
        }
        4 => {
            let odds = read("inputs/odds", |r| {
                Ok((
                    r.value("high")?,
                    r.value("x")?,
                    r.value("events")?,
                    r.value("trials")?,
                ))
            })?;
            let rates = read("inputs/exposure", |r| {
                Ok((r.value("x")?, r.value("weeks")?, r.value("count")?))
            })?;
            odds_and_rates(&odds, &rates)?
        }
        5 => {
            let fixed = read("inputs/bias", |r| {
                Ok([
                    r.value("fixed")?,
                    r.value("moderate")?,
                    r.value("unstable")?,
                ])
            })?;
            let curve = read("inputs/curve", |r| {
                Ok((
                    r.value("draw")?,
                    r.value("x")?,
                    r.value("truth")?,
                    r.value("train_y")?,
                    r.value("test_y")?,
                ))
            })?;
            bias_variance(&fixed, &curve)?
        }
        6 => {
            let components = read("inputs/components", |r| {
                Ok((
                    r.value("id")?,
                    r.value("split")?,
                    r.value("x1")?,
                    r.value("x2")?,
                    r.value("y")?,
                ))
            })?;
            let genes = read("inputs/genes", |r| {
                let predictors = r
                    .headers
                    .iter()
                    .filter(|key| key.starts_with('g'))
                    .map(|key| r.value(key))
                    .collect::<Input<Vec<f64>>>()?;
                Ok((r.value("fold")?, r.value("y")?, predictors))
            })?;
            feature_selection(&components, &genes)?
        }
        7 => {
            let visits = read("inputs/visits", |r| {
                Ok((
                    r.value("person")?,
                    r.value("visit")?,
                    r.value("split")?,
                    r.value("y")?,
                ))
            })?;
            partial_pooling(&visits)?
        }
        8 => {
            let events = read("inputs/events", |r| {
                Ok((
                    r.value("id")?,
                    r.value("entry")?,
                    r.value("time")?,
                    r.value("event")?,
                    r.value("x")?,
                ))
            })?;
            cox_efron(&events)?
        }
        9 => {
            let folds = read("inputs/folds", |r| {
                Ok((
                    r.value("person")?,
                    r.value("visit")?,
                    r.value("fold")?,
                    r.value("row_fold")?,
                    [r.value("x1")?, r.value("x2")?, r.value("x3")?],
                    r.value("y")?,
                ))
            })?;
            nested_validation(&folds)?
        }
        10 => {
            let probabilities = read("inputs/probability", |r| {
                Ok((r.value("site")?, r.value("p")?, r.value("y")?))
            })?;
            calibration(&probabilities)?
        }
        _ => return Err("Use exercise numbers 1 through 10".into()),
    };
    if result.values().any(|v| !v.is_finite()) {
        return Err("Nonfinite result".into());
    }
    Ok(result)
}

fn main() -> Input<()> {
    let (mut details, mut explore) = (false, false);
    let mut selected = None;
    for arg in env::args().skip(1) {
        match arg.as_str() {
            "--details" => details = true,
            "--explore" => explore = true,
            _ => {
                let id = arg
                    .parse::<u8>()
                    .map_err(|_| "Use exercise numbers 1 through 10")?;
                if !(1..=10).contains(&id) || selected.replace(id).is_some() {
                    return Err(
                        "Choose one exercise from 1 through 10, or omit the number to run all"
                            .into(),
                    );
                }
            }
        }
    }
    let mut results = Vec::new();
    for id in (1..=10).filter(|id| selected.is_none() || selected == Some(*id)) {
        for (key, value) in calculate(id)? {
            if details || !key.starts_with("detail.") {
                results.push((id, key, value));
            }
        }
    }
    if !explore {
        let expected = read("expected", |r| {
            Ok((
                (r.value::<u8>("exercise")?, r.value::<String>("metric")?),
                r.value::<f64>("value")?,
            ))
        })?;
        let mut reference: HashMap<_, _> = expected
            .into_iter()
            .filter(|((id, _), _)| selected.is_none() || selected == Some(*id))
            .collect();
        for (id, key, value) in &results {
            if key.starts_with("detail.") {
                continue;
            }
            let truth = reference
                .remove(&(*id, key.clone()))
                .ok_or_else(|| format!("Missing expected value for {id}.{key}"))?;
            if (value - truth).abs() > 1e-8 + 1e-9 * truth.abs() {
                return Err(format!(
                    "{id}.{key} gave {value} instead of {truth}. Use --explore for changed inputs."
                )
                .into());
            }
        }
        if !reference.is_empty() {
            return Err("The set of metrics differs from expected.csv".into());
        }
    }
    let mut writer = csv::Writer::from_writer(std::io::stdout());
    writer.write_record(["exercise", "metric", "value"])?;
    for (id, key, value) in results {
        writer.write_record([id.to_string(), key, value.to_string()])?;
    }
    writer.flush()?;
    Ok(())
}
