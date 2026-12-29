use chromatin_lab::{Cytosine, Interval, Span};
use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn coordinates(region: Interval, first_build: &str, second_build: &str) -> PyResult<Vec<f64>> {
    chromatin_lab::coordinates(region, first_build, second_build).map_err(PyValueError::new_err)
}

#[pyfunction]
fn summits(atac: Vec<(i64, i64, i64)>) -> PyResult<Vec<f64>> {
    chromatin_lab::summits(&atac).map_err(PyValueError::new_err)
}

#[pyfunction]
fn accessibility(
    region: Interval,
    peaks: Vec<Interval>,
    frip: f64,
    replicates: Vec<(f64, f64, f64)>,
) -> PyResult<Vec<f64>> {
    chromatin_lab::accessibility(region, &peaks, frip, &replicates).map_err(PyValueError::new_err)
}

#[pyfunction]
fn percentages(counts: Vec<(f64, f64)>) -> PyResult<Vec<f64>> {
    chromatin_lab::percentages(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn null_contrasts(values: [f64; 3], pseudobulk_bound: f64) -> Vec<f64> {
    chromatin_lab::null_contrasts(values, pseudobulk_bound)
}

#[pyfunction]
fn histone_families(site: u32, position: u32, proteins: Vec<String>) -> Vec<f64> {
    chromatin_lab::histone_families(site, position, &proteins)
}

#[pyfunction]
fn evidence_levels(levels: [f64; 4], sites: Vec<(String, String, String, String)>) -> Vec<f64> {
    chromatin_lab::evidence_levels(levels, &sites)
}

#[pyfunction]
fn cutoffs(optimal: f64, conservative: f64) -> Vec<f64> {
    chromatin_lab::cutoffs(optimal, conservative)
}

#[pyfunction]
fn track_coverage(region: Interval, tracks: Vec<Vec<Interval>>) -> PyResult<Vec<f64>> {
    chromatin_lab::track_coverage(region, &tracks).map_err(PyValueError::new_err)
}

#[pyfunction]
fn strand_join(left: Vec<Cytosine>, right: Vec<Cytosine>) -> Vec<f64> {
    chromatin_lab::strand_join(&left, &right)
}

#[pyfunction]
fn depth_counts(left: Vec<Cytosine>, right: Vec<Cytosine>, depths: Vec<u64>) -> Vec<f64> {
    chromatin_lab::depth_counts(&left, &right, &depths)
}

#[pyfunction]
fn methylation(left: Vec<Cytosine>, right: Vec<Cytosine>) -> PyResult<Vec<f64>> {
    chromatin_lab::methylation(&left, &right).map_err(PyValueError::new_err)
}

#[pyfunction]
fn contact_yields(pairs: f64, unique: f64, contacts: f64) -> PyResult<Vec<f64>> {
    chromatin_lab::contact_yields(pairs, unique, contacts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn contact_classes(cis: f64, trans: f64, contacts: f64, long_cis: f64) -> PyResult<Vec<f64>> {
    chromatin_lab::contact_classes(cis, trans, contacts, long_cis).map_err(PyValueError::new_err)
}

#[pyfunction]
fn loop_overlaps(region: Span, loops: Vec<(Span, Span)>, domains: Vec<Span>) -> Vec<f64> {
    chromatin_lab::loop_overlaps(region, &loops, &domains)
}

#[pyfunction]
fn multiway(max_order: u32) -> PyResult<Vec<f64>> {
    chromatin_lab::multiway(max_order).map_err(PyValueError::new_err)
}

#[pyfunction]
fn ends_per_anchor(counts: Vec<(f64, f64)>) -> PyResult<Vec<f64>> {
    chromatin_lab::ends_per_anchor(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn three_layers(
    region: Interval,
    atac: Vec<Interval>,
    acetyl: Vec<Interval>,
    trimethyl: Vec<Interval>,
) -> PyResult<Vec<f64>> {
    chromatin_lab::three_layers(region, &atac, &acetyl, &trimethyl).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_chromatin(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(coordinates, m)?)?;
    m.add_function(wrap_pyfunction!(summits, m)?)?;
    m.add_function(wrap_pyfunction!(accessibility, m)?)?;
    m.add_function(wrap_pyfunction!(percentages, m)?)?;
    m.add_function(wrap_pyfunction!(null_contrasts, m)?)?;
    m.add_function(wrap_pyfunction!(histone_families, m)?)?;
    m.add_function(wrap_pyfunction!(evidence_levels, m)?)?;
    m.add_function(wrap_pyfunction!(cutoffs, m)?)?;
    m.add_function(wrap_pyfunction!(track_coverage, m)?)?;
    m.add_function(wrap_pyfunction!(strand_join, m)?)?;
    m.add_function(wrap_pyfunction!(depth_counts, m)?)?;
    m.add_function(wrap_pyfunction!(methylation, m)?)?;
    m.add_function(wrap_pyfunction!(contact_yields, m)?)?;
    m.add_function(wrap_pyfunction!(contact_classes, m)?)?;
    m.add_function(wrap_pyfunction!(loop_overlaps, m)?)?;
    m.add_function(wrap_pyfunction!(multiway, m)?)?;
    m.add_function(wrap_pyfunction!(ends_per_anchor, m)?)?;
    m.add_function(wrap_pyfunction!(three_layers, m)?)?;
    Ok(())
}
