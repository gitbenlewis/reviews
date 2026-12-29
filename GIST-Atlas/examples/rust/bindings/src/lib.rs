use gist_lab::Fraction;
use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn specimens(rows: Vec<(u64, u64, u64, u64)>) -> PyResult<Vec<(Fraction, Fraction)>> {
    gist_lab::specimens(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn copy_loss(rows: Vec<(u64, u64, u64, u64)>) -> PyResult<Vec<(Fraction, Fraction)>> {
    gist_lab::copy_loss(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn either_gene(rows: Vec<(u64, u64, u64, u64, u64)>) -> PyResult<Vec<Fraction>> {
    gist_lab::either_gene(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn plasma(kit: u64, analyzed: u64, detectable: u64, randomized: u64) -> PyResult<Vec<Fraction>> {
    gist_lab::plasma(kit, analyzed, detectable, randomized).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_gist(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(specimens, m)?)?;
    m.add_function(wrap_pyfunction!(copy_loss, m)?)?;
    m.add_function(wrap_pyfunction!(either_gene, m)?)?;
    m.add_function(wrap_pyfunction!(plasma, m)?)?;
    Ok(())
}
