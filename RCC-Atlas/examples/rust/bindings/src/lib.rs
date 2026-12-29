use pyo3::{exceptions::PyValueError, prelude::*};
use rcc_lab::{EligibilitySummary, Pattern};

#[pyfunction]
fn eligibility(groups: [(i64, i64, i64); 2]) -> PyResult<EligibilitySummary> {
    rcc_lab::eligibility(groups).map_err(PyValueError::new_err)
}

#[pyfunction]
fn sampling_units(
    regions: i64,
    tumors: i64,
    measures: [(i64, i64, String); 2],
) -> PyResult<(f64, Vec<f64>, i64)> {
    rcc_lab::sampling_units(regions, tumors, measures).map_err(PyValueError::new_err)
}

#[pyfunction]
fn branches(samples: Vec<(String, String, String, String)>) -> PyResult<Vec<Pattern>> {
    rcc_lab::branches(&samples).map_err(PyValueError::new_err)
}

#[pyfunction]
fn summarize_pairs(
    genes: Vec<(String, String, f64, f64)>,
) -> PyResult<Vec<(String, usize, f64, f64)>> {
    rcc_lab::summarize_pairs(&genes).map_err(PyValueError::new_err)
}

#[pyfunction]
fn endpoints(arms: [(i64, i64); 2]) -> PyResult<(f64, f64, f64)> {
    rcc_lab::endpoints(arms).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_rcc(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(eligibility, m)?)?;
    m.add_function(wrap_pyfunction!(sampling_units, m)?)?;
    m.add_function(wrap_pyfunction!(branches, m)?)?;
    m.add_function(wrap_pyfunction!(summarize_pairs, m)?)?;
    m.add_function(wrap_pyfunction!(endpoints, m)?)?;
    Ok(())
}
