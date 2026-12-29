use mrd_lab::*;
use std::{collections::HashMap, env, error::Error, path::Path};

type Row = HashMap<String, String>;
type Lab<T> = Result<T, Box<dyn Error>>;

fn read(name: &str) -> Lab<Vec<Row>> {
    let manifest = env::var_os("CARGO_MANIFEST_DIR");
    let root = manifest
        .as_deref()
        .and_then(|p| Path::new(p).parent())
        .unwrap_or(Path::new("."));
    let mut path = root.join(name);
    if !path.exists() && name != "inputs.csv" {
        path = root.join("../data").join(name);
    }
    let rows = csv::Reader::from_path(path)?
        .deserialize()
        .collect::<Result<_, _>>()?;
    Ok(rows)
}

fn day(value: &str) -> Lab<Option<u32>> {
    Ok(if value.is_empty() {
        None
    } else {
        Some(value.parse()?)
    })
}

fn probability(value: Option<f64>) -> String {
    value.map_or("NA".into(), |x| format!("{x:.8}"))
}

fn emit(id: u8, case: &str, name: &str, value: impl std::fmt::Display) {
    println!("{id}\tfictional_{case}\t{name}\t{value}");
}

fn main() -> Lab<()> {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.len() > 1
        || args
            .iter()
            .any(|a| !matches!(a.as_str(), "1" | "2" | "4" | "5" | "6" | "8"))
    {
        return Err("Choose 1, 2, 4, 5, 6 or 8.".into());
    }
    let selected = |id: &str| args.is_empty() || args[0] == id;
    let input: Row = read("inputs.csv")?
        .into_iter()
        .map(|r| (r["fictional_input"].clone(), r["value"].clone()))
        .collect();
    let count = |key: &str| -> Lab<u32> {
        Ok(input
            .get(key)
            .ok_or_else(|| format!("Missing input {key}"))?
            .parse()?)
    };

    if selected("1") || selected("2") {
        let n = count("templates")?;
        let p = input["target_probability"].parse()?;
        if selected("1") {
            let (zero, one, two) = count_templates(n, p)?;
            for (name, value) in [("zero", zero), ("one", one), ("at_least_two", two)] {
                emit(1, "templates", name, probability(Some(value)));
            }
        }
        if selected("2") {
            for copies in [1, 5, 20] {
                let case = format!("{copies}x");
                let (reads, zero) = repeated_reads(n, p, copies)?;
                emit(2, &case, "reads", reads);
                emit(2, &case, "zero", probability(Some(zero)));
            }
        }
    }

    let mut events = HashMap::new();
    let mut visits = HashMap::new();
    if selected("4") || selected("6") {
        for row in read("events.csv")? {
            let id = row["fictional_id"].clone();
            let outcome = (
                row["last_day"].parse::<u32>()?,
                day(&row["recurrence_day"])?,
                day(&row["death_day"])?,
            );
            if events.insert(id, outcome).is_some() {
                return Err("Duplicate person in events.".into());
            }
        }
        for row in read("draws.csv")? {
            let id = row["fictional_id"].clone();
            let key = (id.clone(), row["planned_day"].parse::<u32>()?);
            let draw = (
                day(&row["actual_day"])?,
                row["status"].clone(),
                row["evaluable"] == "1",
            );
            if !events.contains_key(&id) || visits.insert(key, draw).is_some() {
                return Err("Unmatched or duplicate scheduled visit.".into());
            }
        }
    }
    if selected("4") {
        let draws = visits
            .iter()
            .filter(|((id, _), _)| id == "P01")
            .map(|(_, v)| v.clone())
            .collect::<Vec<_>>();
        let scan = events.get("P01").ok_or("Missing P01")?.1;
        let (first, gap) = first_signal(&draws, scan);
        emit(
            4,
            "P01",
            "first_detection_day",
            first.map_or("NA".into(), |x| x.to_string()),
        );
        emit(
            4,
            "P01",
            "scan_minus_detection_days",
            gap.map_or("NA".into(), |x| x.to_string()),
        );
    }
    if selected("5") {
        for name in ["common", "rare", "incomplete"] {
            let size = count(if name == "rare" {
                "total_rare"
            } else {
                "total_common"
            })?;
            let unknown = if name == "incomplete" {
                count("unresolved_negatives")?
            } else {
                0
            };
            let t = predictive_table(
                size,
                count("recurrences")?,
                count("sensitivity_percent")?,
                count("specificity_percent")?,
                unknown,
            )?;
            for (label, value) in [
                ("TP", t.tp),
                ("FP", t.fp),
                ("FN", t.fn_count),
                ("known_TN", t.known_tn),
                ("unknown", t.unknown),
            ] {
                emit(5, name, label, value);
            }
            for (label, value) in [
                ("PPV", t.ppv),
                ("NPV", t.npv),
                ("low_NPV", t.low_npv),
                ("high_NPV", t.high_npv),
            ] {
                emit(5, name, label, probability(value));
            }
        }
    }
    if selected("6") {
        for d in [30, 150] {
            let people = events
                .iter()
                .map(|(id, &(last, event, death))| {
                    let (actual, status, usable) = visits
                        .get(&(id.clone(), d))
                        .cloned()
                        .unwrap_or((None, "not_collected".into(), false));
                    (last, event, death, actual, status, usable)
                })
                .collect::<Vec<_>>();
            let labels = [
                "prior_recurrence",
                "prior_death",
                "lost",
                "eligible",
                "evaluable",
                "positive",
            ];
            for (label, value) in labels.into_iter().zip(landmark_counts(d, &people)) {
                emit(6, &format!("day_{d}"), label, value);
            }
        }
    }
    if selected("8") {
        for design in ["strategy", "selected"] {
            let counts = participant_flow(
                count("entered")?,
                count("evaluable")?,
                count("detected")?,
                count(&format!("{design}_a"))?,
                count(&format!("{design}_b"))?,
                design == "selected",
            )?;
            let labels = [
                "unevaluable",
                "undetected",
                "assignment_pool",
                "randomized",
                "unassigned_in_pool",
                "not_randomized",
            ];
            for (label, value) in labels.into_iter().zip(counts) {
                emit(8, design, label, value);
            }
        }
    }
    Ok(())
}
