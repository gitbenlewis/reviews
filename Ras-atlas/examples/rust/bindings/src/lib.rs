use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn annotate(position: usize, codon: &str, reference: char, alternate: char) -> PyResult<String> {
    ras_lab::annotate(position, codon, reference, alternate).map_err(PyValueError::new_err)
}

#[pyfunction]
fn mixture(
    alternate: u64,
    total: u64,
    purity: f64,
    tumor_copies: u64,
    mutant_copies: u64,
) -> PyResult<(f64, f64, bool)> {
    ras_lab::mixture(alternate, total, purity, tumor_copies, mutant_copies)
        .map_err(PyValueError::new_err)
}

#[pyfunction]
fn overlap(a: f64, b: f64) -> (f64, f64) {
    ras_lab::overlap(a, b)
}

#[pyfunction]
fn dependencies(models: Vec<(String, String, f64)>) -> PyResult<Vec<(String, usize, usize, f64)>> {
    ras_lab::dependencies(&models).map_err(PyValueError::new_err)
}

#[pyfunction]
fn screen(guides: Vec<(String, u64, u64)>) -> PyResult<Vec<f64>> {
    ras_lab::screen(&guides).map_err(PyValueError::new_err)
}

#[pyfunction]
fn rna(before: u64, before_library: u64, after: u64, after_library: u64) -> PyResult<f64> {
    ras_lab::rna(before, before_library, after, after_library).map_err(PyValueError::new_err)
}

#[pyfunction]
fn phospho(signals: Vec<(String, f64, f64)>) -> PyResult<Vec<f64>> {
    ras_lab::phospho(&signals).map_err(PyValueError::new_err)
}

#[pyfunction]
fn donor_rates(cells: Vec<(String, u64, u64)>) -> PyResult<Vec<(String, f64)>> {
    ras_lab::donor_rates(&cells).map_err(PyValueError::new_err)
}

#[pyfunction]
fn plasma(draws: Vec<(String, u64, u64)>) -> PyResult<Vec<(f64, f64)>> {
    ras_lab::plasma(&draws).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_ras(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(annotate, m)?)?;
    m.add_function(wrap_pyfunction!(mixture, m)?)?;
    m.add_function(wrap_pyfunction!(overlap, m)?)?;
    m.add_function(wrap_pyfunction!(dependencies, m)?)?;
    m.add_function(wrap_pyfunction!(screen, m)?)?;
    m.add_function(wrap_pyfunction!(rna, m)?)?;
    m.add_function(wrap_pyfunction!(phospho, m)?)?;
    m.add_function(wrap_pyfunction!(donor_rates, m)?)?;
    m.add_function(wrap_pyfunction!(plasma, m)?)?;
    Ok(())
}
