use pyo3::{exceptions::PyValueError, prelude::*};
use std::collections::HashMap;

#[pyfunction]
fn examinations(
    data: HashMap<String, (f64, String)>,
    denominators: [u64; 2],
) -> PyResult<Vec<(f64, u64, f64)>> {
    pdcell_lab::examinations(&data, denominators).map_err(PyValueError::new_err)
}

#[pyfunction]
fn unique_recipients(
    data: HashMap<String, (f64, String)>,
    original: &str,
    extension: &str,
) -> PyResult<f64> {
    pdcell_lab::unique_recipients(&data, original, extension).map_err(PyValueError::new_err)
}

#[pyfunction]
fn diary_change(data: HashMap<String, (f64, String)>) -> PyResult<f64> {
    pdcell_lab::diary_change(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn clinical_measures(data: HashMap<String, (f64, String)>) -> PyResult<(f64, f64, f64)> {
    pdcell_lab::clinical_measures(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn safety(data: HashMap<String, (f64, String)>) -> PyResult<(f64, f64, f64, f64)> {
    pdcell_lab::safety(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn imaging(data: HashMap<String, (f64, String)>) -> PyResult<(f64, f64)> {
    pdcell_lab::imaging(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn donor_units(data: HashMap<String, (f64, String)>) -> PyResult<(f64, f64)> {
    pdcell_lab::donor_units(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn clocks(
    terms: HashMap<String, String>,
    windows: HashMap<String, String>,
) -> PyResult<Vec<String>> {
    pdcell_lab::clocks(&terms, &windows).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_pdcell(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(examinations, m)?)?;
    m.add_function(wrap_pyfunction!(unique_recipients, m)?)?;
    m.add_function(wrap_pyfunction!(diary_change, m)?)?;
    m.add_function(wrap_pyfunction!(clinical_measures, m)?)?;
    m.add_function(wrap_pyfunction!(safety, m)?)?;
    m.add_function(wrap_pyfunction!(imaging, m)?)?;
    m.add_function(wrap_pyfunction!(donor_units, m)?)?;
    m.add_function(wrap_pyfunction!(clocks, m)?)?;
    Ok(())
}
