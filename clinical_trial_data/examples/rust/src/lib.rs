//! Clinical teaching calculations operate on a single batch of CSV records.
mod analysis;
mod dates;
mod exercises;
mod labs;
mod lessons;
mod population;
mod survival;
mod table;
mod worked;
pub use table::{Reading, Result, Row, Tables};

pub struct Task {
    pub id: &'static str,
    pub inputs: &'static str,
    calculate: fn(&Tables) -> Result<table::Report>,
}

impl Task {
    pub fn run(&self, data: &Tables) -> Result<Vec<Reading>> {
        table::validate(data, self.inputs)?;
        Ok((self.calculate)(data)?.rows)
    }
}

macro_rules! task {
    ($id:literal, $tables:literal, $function:path) => {
        Task {
            id: $id,
            inputs: $tables,
            calculate: $function,
        }
    };
}

pub const TASKS: &[Task] = &[
    task!("lesson_01", "DM DS", lessons::consent),
    task!("lesson_02", "RAWLAB LB ADLB", lessons::revision),
    task!("lesson_03", "AE DM", lessons::incomplete_dates),
    task!("lesson_04", "EC EX", lessons::dose_links),
    task!("lesson_05", "ADSL", lessons::populations),
    task!("lesson_06", "ADEX", lessons::exposure),
    task!("lesson_07", "DS RS", lessons::remission),
    task!("lesson_08", "RAWLAB", lessons::vendor),
    task!("lesson_09", "LB DM", lessons::visit),
    task!("lesson_10", "ADTTE", lessons::event_steps),
    task!("lesson_11", "ADSL ADAE", lessons::incidence),
    task!("lesson_12", "ADLB LB", lessons::source_links),
    task!("lesson_13", "ADLB", lessons::rank_records),
    task!("lesson_14", "GF ADSL ADTTE", lessons::marker_risk),
    task!("lesson_15", "ADTTE RS", lessons::clocks),
    task!("exercise_01", "DM DS EX", exercises::assignments),
    task!("exercise_02", "AE DM", exercises::study_days),
    task!("exercise_03", "RAWLAB LB", exercises::audit_labs),
    task!("exercise_04", "LB ADSL", exercises::baselines),
    task!("exercise_05", "ADLB LB", exercises::changes),
    task!("exercise_06", "ADLB", exercises::visit_ties),
    task!("exercise_07", "AE ADSL ADAE", exercises::emergence),
    task!(
        "exercise_08",
        "DS DM SS EX PR CM LB VS RS ADTTE",
        exercises::censoring
    ),
    task!("exercise_09", "ADTTE", exercises::day365),
    task!(
        "exercise_10",
        "RAWBIO GF ADSL ADTTE",
        exercises::marker_deaths
    ),
    task!(
        "worked",
        "RAWLAB DM DS EX GF SC SS VS PR CM RS LB ADSL ADLB ADTTE",
        worked::rebuild
    ),
    task!(
        "analysis",
        "ADSL EX ADAE ADLB ADVS ADEX ADCM ADRS ADTTE GF scans",
        analysis::summarize
    ),
    task!("day29", "ADLB", analysis::day29),
    task!(
        "operations",
        "DM ADSL ADTTE RAWVITAL VS",
        analysis::operations
    ),
];

pub fn task(id: &str) -> Result<&'static Task> {
    TASKS.iter().find(|task|task.id==id).ok_or_else(||format!("Unknown task {id:?}. Use lesson_01 to lesson_15, exercise_01 to exercise_10, worked, analysis, day29 or operations."))
}
