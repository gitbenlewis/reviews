use pyo3::{exceptions::PyValueError, prelude::*};
use std::collections::HashMap;

#[pyfunction]
fn cohort_change(counts: Vec<(String, u64, u64)>) -> PyResult<(u64, f64, f64)> {
    trajectory_lab::cohort_change(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn unspliced_fraction(molecules: Vec<(u64, u64)>) -> PyResult<Vec<f64>> {
    trajectory_lab::unspliced_fraction(&molecules).map_err(PyValueError::new_err)
}

#[pyfunction]
fn root_cells(cells: Vec<(u32, f64, f64)>) -> PyResult<(u32, u32)> {
    trajectory_lab::root_cells(&cells).map_err(PyValueError::new_err)
}

#[pyfunction]
fn discussion(id: &str, markdown: &str) -> PyResult<String> {
    trajectory_lab::discussion(id, markdown).map_err(PyValueError::new_err)
}

#[pyfunction]
fn derivative(u: f64, s: f64, beta: f64, gamma: f64) -> f64 {
    trajectory_lab::derivative(u, s, beta, gamma)
}

#[pyfunction]
fn check_masks(masks: HashMap<String, String>) -> PyResult<()> {
    trajectory_lab::check_masks(&masks).map_err(PyValueError::new_err)
}

#[pyfunction]
fn transition_row(weights: Vec<f64>) -> (usize, f64) {
    trajectory_lab::transition_row(&weights)
}

#[pyfunction]
fn stopping_rules(to_x: f64, to_b: f64, x_to_a: f64) -> PyResult<(f64, f64, f64, f64)> {
    trajectory_lab::stopping_rules(to_x, to_b, x_to_a).map_err(PyValueError::new_err)
}

#[pyfunction]
fn entropy(probabilities: Vec<f64>) -> PyResult<(f64, f64)> {
    trajectory_lab::entropy(&probabilities).map_err(PyValueError::new_err)
}

#[pyfunction]
fn missing_tests(position_p: Vec<Option<f64>>) -> usize {
    trajectory_lab::missing_tests(&position_p)
}

#[pyfunction]
fn largest_conditional(mass: Vec<f64>) -> PyResult<f64> {
    trajectory_lab::largest_conditional(&mass).map_err(PyValueError::new_err)
}

#[pyfunction]
fn total_variation(states: Vec<(u64, f64)>) -> PyResult<f64> {
    trajectory_lab::total_variation(&states).map_err(PyValueError::new_err)
}

#[pyfunction]
fn recovery(assigned: u64, cells: u64, both: u64, clones: u64) -> PyResult<(f64, f64)> {
    trajectory_lab::recovery(assigned, cells, both, clones).map_err(PyValueError::new_err)
}

#[pyfunction]
fn family_loss(families: Vec<([u64; 4], [f64; 4])>) -> PyResult<f64> {
    trajectory_lab::family_loss(&families).map_err(PyValueError::new_err)
}

#[pyfunction]
fn circular_error(turns: Vec<(f64, f64)>) -> PyResult<f64> {
    trajectory_lab::circular_error(&turns).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_trajectory(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(cohort_change, m)?)?;
    m.add_function(wrap_pyfunction!(unspliced_fraction, m)?)?;
    m.add_function(wrap_pyfunction!(root_cells, m)?)?;
    m.add_function(wrap_pyfunction!(discussion, m)?)?;
    m.add_function(wrap_pyfunction!(derivative, m)?)?;
    m.add_function(wrap_pyfunction!(check_masks, m)?)?;
    m.add_function(wrap_pyfunction!(transition_row, m)?)?;
    m.add_function(wrap_pyfunction!(stopping_rules, m)?)?;
    m.add_function(wrap_pyfunction!(entropy, m)?)?;
    m.add_function(wrap_pyfunction!(missing_tests, m)?)?;
    m.add_function(wrap_pyfunction!(largest_conditional, m)?)?;
    m.add_function(wrap_pyfunction!(total_variation, m)?)?;
    m.add_function(wrap_pyfunction!(recovery, m)?)?;
    m.add_function(wrap_pyfunction!(family_loss, m)?)?;
    m.add_function(wrap_pyfunction!(circular_error, m)?)?;
    Ok(())
}
