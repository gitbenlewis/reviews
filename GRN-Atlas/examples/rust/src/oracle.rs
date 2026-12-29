//! Independent checks on the existing exports. CellOracle still owns all fits and simulations.
use super::{scores, LabResult, Prior};
use std::collections::{HashMap, HashSet};

// O1 checks the recorded release metadata. Only the original walkthrough hashes the raw files.
pub fn release_manifest(
    recorded: &str,
    installed: &str,
    entries: &[(String, String)],
) -> LabResult<usize> {
    if recorded != installed || recorded.is_empty() {
        return Err("CellOracle release mismatch");
    }
    let names: HashSet<_> = entries.iter().map(|r| &r.0).collect();
    let kinds: HashSet<_> = names
        .iter()
        .filter_map(|name| name.rsplit_once('.').map(|(_, suffix)| suffix))
        .collect();
    if names.len() != entries.len()
        || kinds != HashSet::from(["h5ad", "parquet", "csv"])
        || entries
            .iter()
            .any(|(_, sha)| sha.len() != 64 || !sha.bytes().all(|b| b.is_ascii_hexdigit()))
    {
        return Err("Check CellOracle input names and recorded digests");
    }
    Ok(names.len())
}

// O2 compares occupancy bins with group sizes. The number of genes is supplied metadata.
pub fn count_layer(
    cells: u64,
    genes: u64,
    groups: &[(String, u64, Vec<u64>)],
) -> LabResult<(u64, u64, usize)> {
    let mut total = 0;
    let mut labels = HashSet::new();
    for (name, n, bins) in groups {
        if !labels.insert(name) || bins.iter().sum::<u64>() != *n {
            return Err("Check group labels and cell counts");
        }
        total += n;
    }
    if total != cells {
        return Err("Group counts do not match the released cell count");
    }
    Ok((total, genes, labels.len()))
}

// O3 distinguishes the region prior from the additional target list on released links.
pub fn prior_support(links: &[Prior], source: &str, target: &str) -> (usize, usize, usize) {
    let pair = links.iter().filter(|r| r.1 == source && r.2 == target);
    let regions = pair.clone().filter(|r| r.3 > 0).count();
    let extra = pair.clone().filter(|r| r.3 == 0 && r.4).count();
    (pair.count(), regions, extra)
}

// O4 recomputes the smoothing settings. The exported PC count came from the PCA fit.
pub fn neighborhood(cells: u64, pcs: u64, recorded: u64) -> LabResult<(u64, u64, u64, u64)> {
    let k = (0.025 * cells as f64).floor() as u64;
    if k != recorded {
        return Err("Smoothing neighborhood disagrees with the cell count");
    }
    Ok((pcs, k, k * 8, k * 4))
}

// Cluster, total retained links and (target, rank, signed weight) for the selected factor.
pub type Network = (String, u64, Vec<(String, u64, f64)>);

// O5 checks the exported order after filtering. Unfiltered p-values are unavailable here.
pub fn ranked_targets(cap: u64, groups: &[Network]) -> LabResult<(usize, usize, usize)> {
    let (mut total, mut positive, mut negative) = (0, 0, 0);
    let mut clusters = HashSet::new();
    for (group, retained, targets) in groups {
        // The cap covers every retained link, even in groups with no links for this factor.
        if !clusters.insert(group) || *retained > cap {
            return Err("Duplicate cluster or retained links above the cap");
        }
        let mut genes = HashSet::new();
        let (mut previous_rank, mut previous_abs) = (0, f64::INFINITY);
        for (gene, rank, weight) in targets {
            if !genes.insert(gene)
                || *rank > *retained
                || *rank <= previous_rank
                || !weight.is_finite()
                || weight.abs() > previous_abs
            {
                return Err("Check unique targets, within-cluster ranks and absolute weights");
            }
            previous_rank = *rank;
            previous_abs = weight.abs();
            total += 1;
            positive += usize::from(*weight > 0.);
            negative += usize::from(*weight < 0.);
        }
    }
    Ok((total, positive, negative))
}

// O6 selects the smaller cap directly from the larger export, retaining signs and ranks.
pub fn cap_sensitivity(
    small_cap: u64,
    small: &[Network],
    large: &[Network],
) -> LabResult<(usize, usize)> {
    ranked_targets(small_cap, small)?;
    ranked_targets(10_000, large)?;
    let mut clusters = HashMap::new();
    let mut selected = HashMap::new();
    let mut extra = 0;
    for (group, count, targets) in large {
        clusters.insert(group, small_cap.min(*count));
        for (gene, rank, weight) in targets {
            if *rank <= small_cap {
                selected.insert((group, gene), (*rank, *weight));
            } else {
                extra += 1;
            }
        }
    }
    let retained = selected.len();
    for (group, count, targets) in small {
        if clusters.remove(group) != Some(*count) {
            return Err("Cluster or retained link count differs between caps");
        }
        for (gene, rank, weight) in targets {
            if selected.remove(&(group, gene)) != Some((*rank, *weight)) {
                return Err("Target, rank or sign differs between link caps");
            }
        }
    }
    if !clusters.is_empty() || !selected.is_empty() {
        return Err("Missing clusters or targets in the smaller network");
    }
    Ok((retained, extra))
}

// O7 and O9 use the same grid for each exported projection.
pub fn projection_runs(positions: usize, lengths: &[usize]) -> LabResult<()> {
    if lengths.is_empty() || lengths.iter().any(|&n| n != positions) {
        return Err("Expected projection runs with one vector per retained grid position");
    }
    Ok(())
}

// O7 averages lengths in the layout, separately for the projected change and its control.
pub fn projected_lengths(vectors: &[[f64; 6]]) -> LabResult<(f64, f64)> {
    if vectors.is_empty() {
        return Err("No projected vectors");
    }
    let n = vectors.len() as f64;
    let model = vectors.iter().map(|v| v[0].hypot(v[1])).sum::<f64>() / n;
    let control = vectors.iter().map(|v| v[2].hypot(v[3])).sum::<f64>() / n;
    Ok((model, control))
}

// O8 columns are position, x, y, fitted order and the two gradient coordinates.
pub fn retained_grid(size: u64, grid: &[[f64; 6]]) -> LabResult<(usize, u64, f64, f64)> {
    let mut positions = HashSet::new();
    let (mut low, mut high) = (f64::INFINITY, f64::NEG_INFINITY);
    if grid.is_empty() {
        return Err("No support for a reference gradient");
    }
    for row in grid {
        let id = row[0];
        if !row.iter().all(|v| v.is_finite())
            || id.fract() != 0.0
            || id < 0.0
            || id >= (size * size) as f64
            || !positions.insert(id as u64)
        {
            return Err("Invalid or duplicate retained grid position");
        }
        low = low.min(row[3]);
        high = high.max(row[3]);
    }
    Ok((positions.len(), size * size, low, high))
}

// O9 uses only the matched positions retained by the original mass masks.
pub fn signed_grid(grid: &[[f64; 6]], vectors: &[[f64; 6]]) -> LabResult<(usize, usize)> {
    if grid.len() != vectors.len() || grid.is_empty() {
        return Err("Expected one vector per retained grid position");
    }
    let (mut model, mut control) = (0, 0);
    for (row, fields) in grid.iter().zip(vectors) {
        let (x, y) = scores([row[4], row[5]], *fields)?;
        model += usize::from(x < 0.0);
        control += usize::from(y < 0.0);
    }
    Ok((model, control))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn check_signed_ranks_on_matched_targets() {
        let large = [(
            "g".into(),
            4,
            vec![("A".into(), 1, -0.3), ("B".into(), 3, 0.2)],
        )];
        let mut small = [("g".into(), 2, vec![("A".into(), 1, -0.3)])];
        assert_eq!(ranked_targets(4, &large), Ok((2, 1, 1)));
        assert_eq!(cap_sensitivity(2, &small, &large), Ok((1, 1)));
        small[0].2[0].2 = 0.3;
        assert!(cap_sensitivity(2, &small, &large).is_err());
        assert!(ranked_targets(2, &large).is_err());
    }

    #[test]
    fn enforce_caps_even_without_factor_targets() {
        let small = [("g".into(), 2001, vec![])];
        let large = [("g".into(), 10_000, vec![])];
        assert!(ranked_targets(2000, &small).is_err());
        assert!(cap_sensitivity(2000, &small, &large).is_err());
        assert!(cap_sensitivity(2000, &[], &large).is_err());
        assert!(cap_sensitivity(2000, &[("g".into(), 2000, vec![])], &large).is_ok());
    }

    #[test]
    fn repeated_target_is_not_an_extra_pair() {
        let small = [("g".into(), 2, vec![("A".into(), 1, -0.3)])];
        let large = [(
            "g".into(),
            4,
            vec![("A".into(), 1, -0.3), ("A".into(), 3, 0.2)],
        )];
        assert!(cap_sensitivity(2, &small, &large).is_err());
    }

    #[test]
    fn require_matched_runs() {
        assert!(projection_runs(2, &[]).is_err());
        assert!(projection_runs(2, &[2, 1]).is_err());
        assert!(projection_runs(2, &[2, 2]).is_ok());
    }

    #[test]
    fn retain_only_matched_vectors() {
        let g = [1., 1., -1., 0.1, 1., 0.];
        assert!(retained_grid(2, &[g, g]).is_err());
        assert!(signed_grid(&[g], &[]).is_err());
        assert_eq!(signed_grid(&[g], &[[-1., 0., 1., 0., -1., 1.]]), Ok((1, 0)));
        assert_eq!(neighborhood(101, 3, 2), Ok((3, 2, 16, 8)));
    }
}
