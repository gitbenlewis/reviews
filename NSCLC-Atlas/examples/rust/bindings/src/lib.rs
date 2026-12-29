use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn fraction(positive: u64, total: u64) -> Option<f64> {
    nsclc_lab::fraction(positive, total)
}

#[pyfunction]
fn joint_counts(profiles: Vec<(String, String)>) -> Vec<(String, usize)> {
    nsclc_lab::joint_counts(&profiles)
}

#[pyfunction]
fn residual(a: f64, b: f64, observed: f64) -> f64 {
    nsclc_lab::residual(a, b, observed)
}

#[pyfunction]
fn allele_fraction(purity: f64, carrier_fraction: f64, total_copies: f64) -> PyResult<f64> {
    nsclc_lab::allele_fraction(purity, carrier_fraction, total_copies)
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn paired_tests(results: Vec<(String, String)>) -> (usize, usize) {
    nsclc_lab::paired_tests(&results)
}

#[pyfunction]
fn expression(weight: f64, a: f64, b: f64) -> f64 {
    nsclc_lab::expression(weight, a, b)
}

#[pyfunction]
fn donor_rates(counts: Vec<(u64, u64)>) -> PyResult<(f64, f64)> {
    nsclc_lab::donor_rates(&counts).map_err(PyValueError::new_err)
}

/// Return (time, at risk, events, survival) at each distinct event time.
#[pyfunction]
fn km_steps(times: Vec<u32>, events: Vec<bool>) -> PyResult<Vec<(u32, usize, usize, f64)>> {
    let steps = nsclc_lab::km_steps(&times, &events).map_err(PyValueError::new_err)?;
    Ok(steps
        .into_iter()
        .map(|s| (s.time, s.at_risk, s.events, s.survival))
        .collect())
}

#[pyfunction]
fn miss_probability(frequency: f64, draws: u32) -> f64 {
    nsclc_lab::miss_probability(frequency, draws)
}

#[pyfunction]
fn detected(call: &str, coverage: &str) -> bool {
    nsclc_lab::detected(call, coverage)
}

#[pymodule]
fn reviews_nsclc(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(fraction, m)?)?;
    m.add_function(wrap_pyfunction!(joint_counts, m)?)?;
    m.add_function(wrap_pyfunction!(residual, m)?)?;
    m.add_function(wrap_pyfunction!(allele_fraction, m)?)?;
    m.add_function(wrap_pyfunction!(paired_tests, m)?)?;
    m.add_function(wrap_pyfunction!(expression, m)?)?;
    m.add_function(wrap_pyfunction!(donor_rates, m)?)?;
    m.add_function(wrap_pyfunction!(km_steps, m)?)?;
    m.add_function(wrap_pyfunction!(miss_probability, m)?)?;
    m.add_function(wrap_pyfunction!(detected, m)?)?;
    Ok(())
}
