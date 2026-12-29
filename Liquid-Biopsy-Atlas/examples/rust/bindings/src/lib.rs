use mrd_lab::{Draw, Person};
use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn count_templates(n: u32, p: f64) -> PyResult<(f64, f64, f64)> {
    mrd_lab::count_templates(n, p).map_err(PyValueError::new_err)
}

#[pyfunction]
fn repeated_reads(n: u32, p: f64, copies: u32) -> PyResult<(u64, f64)> {
    mrd_lab::repeated_reads(n, p, copies).map_err(PyValueError::new_err)
}

#[pyfunction]
fn first_signal(draws: Vec<Draw>, scan: Option<u32>) -> (Option<u32>, Option<i64>) {
    mrd_lab::first_signal(&draws, scan)
}

type TableRow = (
    u32,
    u32,
    u32,
    u32,
    u32,
    Option<f64>,
    Option<f64>,
    Option<f64>,
    Option<f64>,
);

#[pyfunction]
fn predictive_table(
    total: u32,
    events: u32,
    sensitivity_pct: u32,
    specificity_pct: u32,
    unknown: u32,
) -> PyResult<TableRow> {
    let t = mrd_lab::predictive_table(total, events, sensitivity_pct, specificity_pct, unknown)
        .map_err(PyValueError::new_err)?;
    Ok((
        t.tp, t.fp, t.fn_count, t.known_tn, t.unknown, t.ppv, t.npv, t.low_npv, t.high_npv,
    ))
}

#[pyfunction]
fn landmark_counts(day: u32, people: Vec<Person>) -> [usize; 6] {
    mrd_lab::landmark_counts(day, &people)
}

#[pyfunction]
fn participant_flow(
    entered: u32,
    evaluable: u32,
    detected: u32,
    arm_a: u32,
    arm_b: u32,
    selected: bool,
) -> PyResult<[u32; 6]> {
    mrd_lab::participant_flow(entered, evaluable, detected, arm_a, arm_b, selected)
        .map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_mrd(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(count_templates, m)?)?;
    m.add_function(wrap_pyfunction!(repeated_reads, m)?)?;
    m.add_function(wrap_pyfunction!(first_signal, m)?)?;
    m.add_function(wrap_pyfunction!(predictive_table, m)?)?;
    m.add_function(wrap_pyfunction!(landmark_counts, m)?)?;
    m.add_function(wrap_pyfunction!(participant_flow, m)?)?;
    Ok(())
}
