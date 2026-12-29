use clinical_lab::{task, Reading, Tables};
use pyo3::{exceptions::PyValueError, prelude::*};

// Each function receives a Python dict mapping a table name to a list of CSV row dicts.
macro_rules! expose {
    ($module:ident,$function:ident,$id:literal) => {{
        #[pyfunction]
        fn $function(tables: Tables) -> PyResult<Vec<Reading>> {
            task($id)
                .and_then(|item| item.run(&tables))
                .map_err(PyValueError::new_err)
        }
        $module.add_function(wrap_pyfunction!($function, $module)?)?;
    }};
}

#[pymodule]
fn reviews_clinical(m: &Bound<'_, PyModule>) -> PyResult<()> {
    expose!(m, consent, "lesson_01");
    expose!(m, revision, "lesson_02");
    expose!(m, incomplete_dates, "lesson_03");
    expose!(m, dose_links, "lesson_04");
    expose!(m, populations, "lesson_05");
    expose!(m, exposure, "lesson_06");
    expose!(m, remission, "lesson_07");
    expose!(m, vendor, "lesson_08");
    expose!(m, visit, "lesson_09");
    expose!(m, event_steps, "lesson_10");
    expose!(m, incidence, "lesson_11");
    expose!(m, source_links, "lesson_12");
    expose!(m, rank_records, "lesson_13");
    expose!(m, marker_risk, "lesson_14");
    expose!(m, clocks, "lesson_15");
    expose!(m, assignments, "exercise_01");
    expose!(m, study_days, "exercise_02");
    expose!(m, audit_labs, "exercise_03");
    expose!(m, baselines, "exercise_04");
    expose!(m, changes, "exercise_05");
    expose!(m, visit_ties, "exercise_06");
    expose!(m, emergence, "exercise_07");
    expose!(m, censoring, "exercise_08");
    expose!(m, day365, "exercise_09");
    expose!(m, marker_deaths, "exercise_10");
    expose!(m, rebuild, "worked");
    expose!(m, summarize, "analysis");
    expose!(m, day29, "day29");
    expose!(m, operations, "operations");
    Ok(())
}
