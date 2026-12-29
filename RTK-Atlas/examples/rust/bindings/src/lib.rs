use pyo3::prelude::*;

#[pyfunction]
fn conditional_counts(rows: Vec<(u64, u64, u64)>) -> Vec<(u64, u64, u64)> {
    rtk_lab::conditional_counts(&rows)
}

#[pymodule]
fn reviews_rtk(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(conditional_counts, m)?)?;
    Ok(())
}
