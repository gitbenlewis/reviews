use pyo3::{exceptions::PyValueError, prelude::*};

/// Each pair contains an operation and its ordered measurements. Return unrounded values.
#[pyfunction]
fn calculate(rows: Vec<(String, Vec<f64>)>) -> PyResult<Vec<f64>> {
    rows.iter()
        .map(|(op, values)| dee_lab::calculate(op, values).map_err(PyValueError::new_err))
        .collect()
}

#[pymodule]
fn reviews_dee(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(calculate, m)?)?;
    Ok(())
}
