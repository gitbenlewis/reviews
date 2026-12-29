//! Bind the standalone calculations directly. Inputs are named numeric vectors.
use bayes_lab::{Inputs, Metrics};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

#[pyfunction]
fn five_results(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::five_results(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn flagged_items(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::flagged_items(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn prior_surprise(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::prior_surprise(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn batch_capacity(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::batch_capacity(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn signal_rate(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::signal_rate(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn normal_slope(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::normal_slope(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn site_prediction(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::site_prediction(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn switch_counts(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::switch_counts(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn chain_comparison(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::chain_comparison(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn historical_weight(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::historical_weight(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn stopping_rule(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::stopping_rule(&data).map_err(PyValueError::new_err)
}

#[pyfunction]
fn arm_difference(data: Inputs) -> PyResult<Metrics> {
    bayes_lab::arm_difference(&data).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_bayes(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(five_results, m)?)?;
    m.add_function(wrap_pyfunction!(flagged_items, m)?)?;
    m.add_function(wrap_pyfunction!(prior_surprise, m)?)?;
    m.add_function(wrap_pyfunction!(batch_capacity, m)?)?;
    m.add_function(wrap_pyfunction!(signal_rate, m)?)?;
    m.add_function(wrap_pyfunction!(normal_slope, m)?)?;
    m.add_function(wrap_pyfunction!(site_prediction, m)?)?;
    m.add_function(wrap_pyfunction!(switch_counts, m)?)?;
    m.add_function(wrap_pyfunction!(chain_comparison, m)?)?;
    m.add_function(wrap_pyfunction!(historical_weight, m)?)?;
    m.add_function(wrap_pyfunction!(stopping_rule, m)?)?;
    m.add_function(wrap_pyfunction!(arm_difference, m)?)?;
    Ok(())
}
