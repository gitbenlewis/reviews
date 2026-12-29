use autoimmune_lab::Row;
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

#[pyfunction]
fn prevalence(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::prevalence(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn survey(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::survey(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn sample_counts(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::sample_counts(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn reconcile(rows: Vec<Row>, origins: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::reconcile(&rows, &origins).map_err(PyValueError::new_err)
}

#[pyfunction]
fn associations(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::associations(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn contrasts(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::contrasts(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn rates(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::rates(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn endpoints(rows: Vec<Row>) -> PyResult<Vec<String>> {
    autoimmune_lab::endpoints(&rows).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_autoimmune(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(prevalence, m)?)?;
    m.add_function(wrap_pyfunction!(survey, m)?)?;
    m.add_function(wrap_pyfunction!(sample_counts, m)?)?;
    m.add_function(wrap_pyfunction!(reconcile, m)?)?;
    m.add_function(wrap_pyfunction!(associations, m)?)?;
    m.add_function(wrap_pyfunction!(contrasts, m)?)?;
    m.add_function(wrap_pyfunction!(rates, m)?)?;
    m.add_function(wrap_pyfunction!(endpoints, m)?)?;
    Ok(())
}
