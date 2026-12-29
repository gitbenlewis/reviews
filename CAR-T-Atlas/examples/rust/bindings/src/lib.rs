use pyo3::prelude::*;

#[pyfunction]
fn response_fractions(rows: Vec<(u64, u64)>) -> Vec<Option<f64>> {
    cart_lab::response_fractions(&rows)
}

#[pyfunction]
fn linked_reports(rows: Vec<(String, String, String)>) -> (usize, usize, usize) {
    cart_lab::linked_reports(&rows)
}

#[pyfunction]
fn memberships(rows: Vec<(String, String)>) -> Vec<(String, usize)> {
    cart_lab::memberships(&rows)
}

#[pyfunction]
fn access(rows: Vec<(Option<f64>, Option<f64>)>) -> (Option<f64>, Option<f64>) {
    cart_lab::access(&rows)
}

#[pyfunction]
fn follow_up(rows: Vec<(f64, bool)>, horizon: f64) -> (Option<f64>, Option<f64>) {
    cart_lab::follow_up(&rows, horizon)
}

#[pyfunction]
fn survey_changes(rows: Vec<(Option<f64>, Option<f64>)>) -> (usize, Option<f64>, Option<f64>) {
    cart_lab::survey_changes(&rows)
}

#[pymodule]
fn reviews_cart(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(response_fractions, m)?)?;
    m.add_function(wrap_pyfunction!(linked_reports, m)?)?;
    m.add_function(wrap_pyfunction!(memberships, m)?)?;
    m.add_function(wrap_pyfunction!(access, m)?)?;
    m.add_function(wrap_pyfunction!(follow_up, m)?)?;
    m.add_function(wrap_pyfunction!(survey_changes, m)?)?;
    Ok(())
}
