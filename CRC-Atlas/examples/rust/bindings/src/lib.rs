use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn screening(
    population: i64,
    cases: i64,
    sensitivity: i64,
    specificity: i64,
) -> PyResult<([i64; 4], i64, f64)> {
    crc_lab::screening(population, cases, sensitivity, specificity).map_err(PyValueError::new_err)
}

#[pyfunction]
fn overlap(
    total: i64,
    rna: i64,
    maf: i64,
    either: i64,
    recorded: [i64; 4],
) -> PyResult<([i64; 4], f64)> {
    crc_lab::overlap(total, rna, maf, either, recorded).map_err(PyValueError::new_err)
}

#[pyfunction]
fn selection(
    samples: i64,
    missing: i64,
    omitted: i64,
    recorded: i64,
    positive: i64,
    positive_people: i64,
    people: i64,
) -> PyResult<(i64, f64, f64)> {
    crc_lab::selection(
        samples,
        missing,
        omitted,
        recorded,
        positive,
        positive_people,
        people,
    )
    .map_err(PyValueError::new_err)
}

#[pyfunction]
fn mixture(profiles: Vec<[f64; 3]>, shares: [f64; 3]) -> Vec<([f64; 3], f64)> {
    crc_lab::mixture(&profiles, shares)
}

#[pyfunction]
fn landmark(
    week: i64,
    visits: Vec<(String, Option<i64>, i64, String)>,
) -> PyResult<[Vec<String>; 10]> {
    crc_lab::landmark(week, &visits).map_err(PyValueError::new_err)
}

#[pyfunction]
fn response(k: i64, n: i64, treated: i64) -> PyResult<(i64, f64, f64, f64)> {
    crc_lab::response(k, n, treated).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_crc(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(screening, m)?)?;
    m.add_function(wrap_pyfunction!(overlap, m)?)?;
    m.add_function(wrap_pyfunction!(selection, m)?)?;
    m.add_function(wrap_pyfunction!(mixture, m)?)?;
    m.add_function(wrap_pyfunction!(landmark, m)?)?;
    m.add_function(wrap_pyfunction!(response, m)?)?;
    Ok(())
}
