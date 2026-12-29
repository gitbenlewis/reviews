use immune_lab::{Measure, Record};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

#[pyfunction]
fn counts(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::counts(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn tissue(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::tissue(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn coverage(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::coverage(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn paired_changes(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::paired_changes(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn decay(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::decay(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn risk(rows: Vec<Record>) -> PyResult<Vec<Measure>> {
    immune_lab::risk(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn hca_scope(catalog: &str, project: &str, groups: Vec<(String, String)>) -> PyResult<()> {
    immune_lab::hca_scope(catalog, project, &groups).map_err(PyValueError::new_err)
}

#[pyfunction]
fn compare_hca(projects: u64, donors: u64, specimens: u64, expected: (u64, u64)) -> PyResult<bool> {
    immune_lab::compare_hca(projects, donors, specimens, expected).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_immune(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(counts, m)?)?;
    m.add_function(wrap_pyfunction!(tissue, m)?)?;
    m.add_function(wrap_pyfunction!(coverage, m)?)?;
    m.add_function(wrap_pyfunction!(paired_changes, m)?)?;
    m.add_function(wrap_pyfunction!(decay, m)?)?;
    m.add_function(wrap_pyfunction!(risk, m)?)?;
    m.add_function(wrap_pyfunction!(hca_scope, m)?)?;
    m.add_function(wrap_pyfunction!(compare_hca, m)?)?;
    Ok(())
}
