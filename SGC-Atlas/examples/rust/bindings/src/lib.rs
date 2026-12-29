use pyo3::{exceptions::PyValueError, prelude::*};
use std::collections::HashMap;

#[pyfunction]
fn case_mix(counts: HashMap<String, u64>) -> PyResult<Vec<Option<f64>>> {
    sgc_lab::case_mix(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn specimens(rows: Vec<(String, String, String)>) -> PyResult<(usize, usize, usize, usize, usize)> {
    sgc_lab::specimens(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn testing(rows: Vec<(String, String)>) -> (usize, usize, usize, usize, usize, usize) {
    sgc_lab::testing(&rows)
}

#[pyfunction]
fn endpoint(visits: Vec<(u64, String)>, horizon: u64) -> PyResult<(u64, bool)> {
    sgc_lab::endpoint(&visits, horizon).map_err(PyValueError::new_err)
}

#[pyfunction]
fn outcomes(rows: Vec<(String, String, u64)>) -> PyResult<(u64, u64, u64)> {
    sgc_lab::outcomes(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn origins(counts: HashMap<String, u64>) -> PyResult<Vec<Option<f64>>> {
    sgc_lab::origins(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn reverse(
    counts: HashMap<String, u64>,
    profiles: Vec<(u64, u64)>,
) -> PyResult<(u64, u64, u64, u64, u64)> {
    sgc_lab::reverse(&counts, &profiles).map_err(PyValueError::new_err)
}

#[pyfunction]
fn read_fractions(reads: Vec<(u64, u64)>) -> PyResult<Vec<Option<f64>>> {
    sgc_lab::read_fractions(&reads).map_err(PyValueError::new_err)
}

#[pyfunction]
fn responses(counts: HashMap<String, u64>) -> PyResult<(u64, u64, Vec<Option<f64>>)> {
    sgc_lab::responses(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn selected_cases(
    counts: HashMap<String, u64>,
    parent: &str,
    plan: &str,
) -> PyResult<(u64, u64, u64, u64, u64, u64)> {
    sgc_lab::selected_cases(&counts, parent, plan).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_sgc(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(case_mix, m)?)?;
    m.add_function(wrap_pyfunction!(specimens, m)?)?;
    m.add_function(wrap_pyfunction!(testing, m)?)?;
    m.add_function(wrap_pyfunction!(endpoint, m)?)?;
    m.add_function(wrap_pyfunction!(outcomes, m)?)?;
    m.add_function(wrap_pyfunction!(origins, m)?)?;
    m.add_function(wrap_pyfunction!(reverse, m)?)?;
    m.add_function(wrap_pyfunction!(read_fractions, m)?)?;
    m.add_function(wrap_pyfunction!(responses, m)?)?;
    m.add_function(wrap_pyfunction!(selected_cases, m)?)?;
    Ok(())
}
