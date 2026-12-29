use pyo3::{exceptions::PyValueError, prelude::*};
use regression_lab::{
    Category, Component, Curve, Event, Exposure, FoldRow, Forecast, Metrics, Odds, Probability,
    Sample, Visit,
};

#[pyfunction]
fn score_forecasts(rows: Vec<Forecast>) -> PyResult<Metrics> {
    regression_lab::score_forecasts(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn line_intervals(points: Vec<(f64, f64)>) -> PyResult<Metrics> {
    regression_lab::line_intervals(&points).map_err(PyValueError::new_err)
}

#[pyfunction]
fn category_contrasts(rows: Vec<Category>) -> PyResult<Metrics> {
    regression_lab::category_contrasts(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn odds_and_rates(odds: Vec<Odds>, rates: Vec<Exposure>) -> PyResult<Metrics> {
    regression_lab::odds_and_rates(&odds, &rates).map_err(PyValueError::new_err)
}

#[pyfunction]
fn bias_variance(fixed: Vec<[f64; 3]>, curve: Vec<Curve>) -> PyResult<Metrics> {
    regression_lab::bias_variance(&fixed, &curve).map_err(PyValueError::new_err)
}

#[pyfunction]
fn feature_selection(components: Vec<Component>, genes: Vec<Sample>) -> PyResult<Metrics> {
    regression_lab::feature_selection(&components, &genes).map_err(PyValueError::new_err)
}

#[pyfunction]
fn partial_pooling(visits: Vec<Visit>) -> PyResult<Metrics> {
    regression_lab::partial_pooling(&visits).map_err(PyValueError::new_err)
}

#[pyfunction]
fn cox_efron(rows: Vec<Event>) -> PyResult<Metrics> {
    regression_lab::cox_efron(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn nested_validation(rows: Vec<FoldRow>) -> PyResult<Metrics> {
    regression_lab::nested_validation(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn calibration(rows: Vec<Probability>) -> PyResult<Metrics> {
    regression_lab::calibration(&rows).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_regression(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(score_forecasts, m)?)?;
    m.add_function(wrap_pyfunction!(line_intervals, m)?)?;
    m.add_function(wrap_pyfunction!(category_contrasts, m)?)?;
    m.add_function(wrap_pyfunction!(odds_and_rates, m)?)?;
    m.add_function(wrap_pyfunction!(bias_variance, m)?)?;
    m.add_function(wrap_pyfunction!(feature_selection, m)?)?;
    m.add_function(wrap_pyfunction!(partial_pooling, m)?)?;
    m.add_function(wrap_pyfunction!(cox_efron, m)?)?;
    m.add_function(wrap_pyfunction!(nested_validation, m)?)?;
    m.add_function(wrap_pyfunction!(calibration, m)?)?;
    Ok(())
}
