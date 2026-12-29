//! GRN checks from exported observations, sufficient statistics and fitted summaries.
mod oracle;
pub use oracle::*;
use std::collections::{HashMap, HashSet};

pub type LabResult<T> = Result<T, &'static str>;

pub fn percent(value: f64, total: f64) -> LabResult<f64> {
    if total <= 0.0 {
        return Err("A percentage requires a positive denominator");
    }
    Ok(100.0 * value / total)
}

pub fn path_sign(edges: &[(String, String, String)]) -> LabResult<i32> {
    if edges.is_empty() || edges.windows(2).any(|pair| pair[0].1 != pair[1].0) {
        return Err("Disconnected path");
    }
    let mut sign = 1;
    for (_, _, direction) in edges {
        match direction.as_str() {
            "positive" => (),
            "negative" => sign *= -1,
            _ => return Err("Path sign unavailable"),
        }
    }
    Ok(sign)
}

pub fn decay(kd: f64, hours: i32) -> LabResult<(f64, f64)> {
    if kd <= 0.0 || kd >= 1.0 {
        return Err("The decay fraction must be between zero and one");
    }
    let remaining = 1.0 - kd;
    Ok((0.5_f64.ln() / remaining.ln(), 100.0 * remaining.powi(hours)))
}

pub fn peak_hour(series: &[(f64, f64)]) -> LabResult<f64> {
    let peak = series
        .iter()
        .rev()
        .max_by(|a, b| a.1.total_cmp(&b.1))
        .ok_or("No samples")?;
    Ok(peak.0)
}

pub fn stage_counts(stages: &[(String, u64, u64)], name: &str) -> LabResult<(u64, u64, u64)> {
    let stage = stages.iter().find(|r| r.0 == name).ok_or("Missing stage")?;
    Ok((stage.1, stage.2, stages.iter().map(|r| r.1).sum()))
}

// Each directed pair supplies the centered cross-product, two sums of squares and a reference r.
pub type Pair = (String, String, f64, f64, f64, f64);
pub fn connectivity(
    pairs: &[Pair],
    predictors: &[(String, f64)],
) -> LabResult<(f64, f64, String, f64, String, f64)> {
    let mut degrees = HashMap::new();
    let mut order = Vec::new();
    let mut selected = None;
    for (gene, partner, cross, ss_gene, ss_partner, reported) in pairs {
        let rho = cross / (ss_gene * ss_partner).sqrt();
        if gene == partner
            || !rho.is_finite()
            || !reported.is_finite()
            || (rho - reported).abs() > 1e-7
        {
            return Err("Check correlation inputs");
        }
        if !degrees.contains_key(gene) {
            order.push(gene);
        }
        *degrees.entry(gene.clone()).or_insert(0.0) += ((1.0 + rho) / 2.0).powi(4);
        if gene == "ISG15" && partner == "IFIT1" {
            selected = Some(rho);
        }
    }
    let r = selected.ok_or("Missing ISG15 and IFIT1 pair")?;
    let hub = order
        .into_iter()
        .rev()
        .max_by(|a, b| degrees[*a].total_cmp(&degrees[*b]))
        .unwrap();
    let best = predictors
        .iter()
        .rev()
        .max_by(|a, b| a.1.total_cmp(&b.1))
        .ok_or("Missing predictors")?;
    Ok((
        r,
        degrees["ISG15"],
        hub.clone(),
        degrees[hub],
        best.0.clone(),
        best.1,
    ))
}

// Each donor contributes one log2 CPM difference.
pub fn paired_effect(counts: &[(u64, u64, u64, u64)]) -> LabResult<(usize, usize, f64, f64, f64)> {
    let n = counts.len();
    if n < 2 {
        return Err("At least two donors are needed for leave-one-out estimates");
    }
    let level = |gene: u64, library: u64| (1.0 + 1e6 * gene as f64 / library as f64).log2();
    let mut changes = Vec::new();
    for &(control, library, stim, treated_library) in counts {
        if library == 0 || treated_library == 0 {
            return Err("No counts in a donor library");
        }
        changes.push(level(stim, treated_library) - level(control, library));
    }
    let positives = changes.iter().filter(|&&d| d > 0.0).count();
    let total = changes.iter().sum::<f64>();
    let omitted = changes.iter().map(|d| (total - d) / (n - 1) as f64);
    let low = omitted.clone().fold(f64::INFINITY, f64::min);
    let high = omitted.fold(f64::NEG_INFINITY, f64::max);
    Ok((positives, n, total / n as f64, low, high))
}

// Cluster, source, target, candidate regions and supplementary-prior flag.
pub type Prior = (String, String, String, u32, bool);

pub fn extra_only(links: &[Prior], tf_region: bool, region_gene: bool) -> (u8, usize, usize) {
    let extra = links.iter().filter(|r| r.3 == 0 && r.4);
    let pairs: HashSet<_> = extra.clone().map(|r| (&r.1, &r.2)).collect();
    (
        u8::from(tf_region && region_gene),
        extra.count(),
        pairs.len(),
    )
}

// A positive label contributes at the end of its entire tied score block.
pub type Ranked = (String, String, f64, bool, bool, bool);
fn average_precision(rows: &[Ranked], label: fn(&Ranked) -> bool) -> Option<f64> {
    let (mut start, mut hits, mut sum) = (0, 0, 0.0);
    while start < rows.len() {
        let mut end = start + 1;
        while end < rows.len() && rows[end].2 == rows[start].2 {
            end += 1;
        }
        let found = rows[start..end].iter().filter(|r| label(r)).count();
        hits += found;
        sum += found as f64 * hits as f64 / end as f64;
        start = end;
    }
    if hits > 0 {
        Some(sum / hits as f64)
    } else {
        None
    }
}

pub fn benchmark(shared: &[Ranked]) -> LabResult<(usize, usize, Option<f64>, Option<f64>)> {
    let mut ranked = shared.to_vec();
    if ranked
        .iter()
        .any(|r| !r.2.is_finite() || r.5 != (r.3 && r.4))
    {
        return Err("Check joint references and scores");
    }
    ranked.sort_by(|a, b| b.2.total_cmp(&a.2).then(a.0.cmp(&b.0)).then(a.1.cmp(&b.1)));
    let first = ranked.iter().take(25);
    Ok((
        first.clone().filter(|r| r.3).count(),
        first.filter(|r| r.4).count(),
        average_precision(&ranked, |r| r.3),
        average_precision(&ranked, |r| r.5),
    ))
}

pub fn target_overlap(
    links: &[Prior],
    source: &str,
    first: &str,
    second: &str,
) -> LabResult<(usize, usize, f64)> {
    let targets = |cluster: &str| {
        links
            .iter()
            .filter(|r| r.0 == cluster && r.1 == source)
            .map(|r| &r.2)
            .collect::<HashSet<_>>()
    };
    let a = targets(first);
    let b = targets(second);
    let common = a.intersection(&b).count();
    let union = a.union(&b).count();
    Ok((common, union, percent(common as f64, union as f64)?))
}

pub fn dot(vector: [f64; 2], gradient: [f64; 2]) -> f64 {
    vector[0] * gradient[0] + vector[1] * gradient[1]
}

// Stored scores are rounded. Recompute both before reporting the signed projections.
fn scores(gradient: [f64; 2], fields: [f64; 6]) -> LabResult<(f64, f64)> {
    let [dx, dy, cx, cy, model, control] = fields;
    let x = dot([dx, dy], gradient);
    let y = dot([cx, cy], gradient);
    if !((x - model).abs() <= 1e-7 && (y - control).abs() <= 1e-7) {
        return Err("Check projected vectors and reference alignment");
    }
    Ok((x, y))
}

pub fn minimum_projection(rows: &[(u32, [f64; 2], [f64; 6])]) -> LabResult<(u32, f64, f64)> {
    let mut best = None;
    let mut minimum = f64::INFINITY;
    for &(position, gradient, fields) in rows {
        let (model, control) = scores(gradient, fields)?;
        if fields[4] < minimum {
            minimum = fields[4];
            best = Some((position, model, control));
        }
    }
    best.ok_or("No retained grid positions")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tied_scores_and_empty_reference() {
        let tied = [
            ("B".into(), "T".into(), 0.5, true, false, false),
            ("A".into(), "T".into(), 0.5, false, false, false),
        ];
        assert_eq!(benchmark(&tied).unwrap(), (1, 0, Some(0.5), None));
        let mut invalid = tied;
        invalid[0].5 = true;
        assert!(benchmark(&invalid).is_err());
    }

    #[test]
    fn direction_matters() {
        let mut edges = [
            ("a".into(), "b".into(), "negative".into()),
            ("b".into(), "c".into(), "positive".into()),
        ];
        assert_eq!(path_sign(&edges), Ok(-1));
        edges[1].0 = "d".into();
        assert!(path_sign(&edges).is_err());
        let row = (2, [1., -1.], [-1., 1., 2., 1., -2., 1.]);
        assert_eq!(minimum_projection(&[row]), Ok((2, -2., 1.)));
        assert!(minimum_projection(&[(2, [-1., 1.], row.2)]).is_err());
        assert!(paired_effect(&[(1, 1, 1, 1)]).is_err());
    }
}
