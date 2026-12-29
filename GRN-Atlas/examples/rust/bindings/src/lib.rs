use grn_lab::{Network, Pair, Prior, Ranked};
use pyo3::{exceptions::PyValueError, prelude::*};

#[pyfunction]
fn percent(value: f64, total: f64) -> PyResult<f64> {
    grn_lab::percent(value, total).map_err(PyValueError::new_err)
}

#[pyfunction]
fn path_sign(edges: Vec<(String, String, String)>) -> PyResult<i32> {
    grn_lab::path_sign(&edges).map_err(PyValueError::new_err)
}

#[pyfunction]
fn decay(kd: f64, hours: i32) -> PyResult<(f64, f64)> {
    grn_lab::decay(kd, hours).map_err(PyValueError::new_err)
}

#[pyfunction]
fn peak_hour(series: Vec<(f64, f64)>) -> PyResult<f64> {
    grn_lab::peak_hour(&series).map_err(PyValueError::new_err)
}

#[pyfunction]
fn stage_counts(stages: Vec<(String, u64, u64)>, name: &str) -> PyResult<(u64, u64, u64)> {
    grn_lab::stage_counts(&stages, name).map_err(PyValueError::new_err)
}

#[pyfunction]
fn connectivity(
    pairs: Vec<Pair>,
    predictors: Vec<(String, f64)>,
) -> PyResult<(f64, f64, String, f64, String, f64)> {
    grn_lab::connectivity(&pairs, &predictors).map_err(PyValueError::new_err)
}

#[pyfunction]
fn paired_effect(counts: Vec<(u64, u64, u64, u64)>) -> PyResult<(usize, usize, f64, f64, f64)> {
    grn_lab::paired_effect(&counts).map_err(PyValueError::new_err)
}

#[pyfunction]
fn extra_only(links: Vec<Prior>, tf_region: bool, region_gene: bool) -> (u8, usize, usize) {
    grn_lab::extra_only(&links, tf_region, region_gene)
}

#[pyfunction]
fn benchmark(shared: Vec<Ranked>) -> PyResult<(usize, usize, Option<f64>, Option<f64>)> {
    grn_lab::benchmark(&shared).map_err(PyValueError::new_err)
}

#[pyfunction]
fn target_overlap(
    links: Vec<Prior>,
    source: &str,
    first: &str,
    second: &str,
) -> PyResult<(usize, usize, f64)> {
    grn_lab::target_overlap(&links, source, first, second).map_err(PyValueError::new_err)
}

#[pyfunction]
fn dot(vector: [f64; 2], gradient: [f64; 2]) -> f64 {
    grn_lab::dot(vector, gradient)
}

#[pyfunction]
fn minimum_projection(rows: Vec<(u32, [f64; 2], [f64; 6])>) -> PyResult<(u32, f64, f64)> {
    grn_lab::minimum_projection(&rows).map_err(PyValueError::new_err)
}

#[pyfunction]
fn release_manifest(
    recorded: &str,
    installed: &str,
    entries: Vec<(String, String)>,
) -> PyResult<usize> {
    grn_lab::release_manifest(recorded, installed, &entries).map_err(PyValueError::new_err)
}

#[pyfunction]
fn count_layer(
    cells: u64,
    genes: u64,
    groups: Vec<(String, u64, Vec<u64>)>,
) -> PyResult<(u64, u64, usize)> {
    grn_lab::count_layer(cells, genes, &groups).map_err(PyValueError::new_err)
}

#[pyfunction]
fn prior_support(links: Vec<Prior>, source: &str, target: &str) -> (usize, usize, usize) {
    grn_lab::prior_support(&links, source, target)
}

#[pyfunction]
fn neighborhood(cells: u64, pcs: u64, recorded: u64) -> PyResult<(u64, u64, u64, u64)> {
    grn_lab::neighborhood(cells, pcs, recorded).map_err(PyValueError::new_err)
}

#[pyfunction]
fn ranked_targets(cap: u64, groups: Vec<Network>) -> PyResult<(usize, usize, usize)> {
    grn_lab::ranked_targets(cap, &groups).map_err(PyValueError::new_err)
}

#[pyfunction]
fn cap_sensitivity(
    small_cap: u64,
    small: Vec<Network>,
    large: Vec<Network>,
) -> PyResult<(usize, usize)> {
    grn_lab::cap_sensitivity(small_cap, &small, &large).map_err(PyValueError::new_err)
}

#[pyfunction]
fn projection_runs(positions: usize, lengths: Vec<usize>) -> PyResult<()> {
    grn_lab::projection_runs(positions, &lengths).map_err(PyValueError::new_err)
}

#[pyfunction]
fn projected_lengths(vectors: Vec<[f64; 6]>) -> PyResult<(f64, f64)> {
    grn_lab::projected_lengths(&vectors).map_err(PyValueError::new_err)
}

#[pyfunction]
fn retained_grid(size: u64, grid: Vec<[f64; 6]>) -> PyResult<(usize, u64, f64, f64)> {
    grn_lab::retained_grid(size, &grid).map_err(PyValueError::new_err)
}

#[pyfunction]
fn signed_grid(grid: Vec<[f64; 6]>, vectors: Vec<[f64; 6]>) -> PyResult<(usize, usize)> {
    grn_lab::signed_grid(&grid, &vectors).map_err(PyValueError::new_err)
}

#[pymodule]
fn reviews_grn(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(percent, m)?)?;
    m.add_function(wrap_pyfunction!(path_sign, m)?)?;
    m.add_function(wrap_pyfunction!(decay, m)?)?;
    m.add_function(wrap_pyfunction!(peak_hour, m)?)?;
    m.add_function(wrap_pyfunction!(stage_counts, m)?)?;
    m.add_function(wrap_pyfunction!(connectivity, m)?)?;
    m.add_function(wrap_pyfunction!(paired_effect, m)?)?;
    m.add_function(wrap_pyfunction!(extra_only, m)?)?;
    m.add_function(wrap_pyfunction!(benchmark, m)?)?;
    m.add_function(wrap_pyfunction!(target_overlap, m)?)?;
    m.add_function(wrap_pyfunction!(dot, m)?)?;
    m.add_function(wrap_pyfunction!(minimum_projection, m)?)?;
    m.add_function(wrap_pyfunction!(release_manifest, m)?)?;
    m.add_function(wrap_pyfunction!(count_layer, m)?)?;
    m.add_function(wrap_pyfunction!(prior_support, m)?)?;
    m.add_function(wrap_pyfunction!(neighborhood, m)?)?;
    m.add_function(wrap_pyfunction!(ranked_targets, m)?)?;
    m.add_function(wrap_pyfunction!(cap_sensitivity, m)?)?;
    m.add_function(wrap_pyfunction!(projection_runs, m)?)?;
    m.add_function(wrap_pyfunction!(projected_lengths, m)?)?;
    m.add_function(wrap_pyfunction!(retained_grid, m)?)?;
    m.add_function(wrap_pyfunction!(signed_grid, m)?)?;
    Ok(())
}
