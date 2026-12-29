use pdac_lab::Measures;
use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn assignments(rows: Vec<[i64; 7]>) -> PyResult<Vec<Measures>> {
    rows.into_iter()
        .map(pdac_lab::assignments)
        .collect::<Result<_, _>>()
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn conditional(rows: Vec<[i64; 7]>) -> PyResult<Vec<Measures>> {
    rows.into_iter()
        .map(pdac_lab::conditional)
        .collect::<Result<_, _>>()
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn dosage(rows: Vec<[i64; 6]>) -> PyResult<Vec<Measures>> {
    rows.into_iter()
        .map(pdac_lab::dosage)
        .collect::<Result<_, _>>()
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn published(rows: Vec<Option<[i64; 2]>>) -> PyResult<Vec<Measures>> {
    rows.into_iter()
        .map(pdac_lab::published)
        .collect::<Result<_, _>>()
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn mixture(rows: Vec<[i64; 4]>) -> PyResult<Vec<Measures>> {
    rows.into_iter()
        .map(pdac_lab::mixture)
        .collect::<Result<_, _>>()
        .map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_pdac(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(assignments, m)?)?;
    m.add_function(wrap_pyfunction!(conditional, m)?)?;
    m.add_function(wrap_pyfunction!(dosage, m)?)?;
    m.add_function(wrap_pyfunction!(published, m)?)?;
    m.add_function(wrap_pyfunction!(mixture, m)?)?;
    Ok(())
}
