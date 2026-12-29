//! Summaries of the released trajectory tables. No model is refitted here.
use std::collections::HashMap;

pub type LabResult<T> = Result<T, &'static str>;

pub fn cohort_change(counts: &[(String, u64, u64)]) -> LabResult<(u64, f64, f64)> {
    let full: u64 = counts.iter().map(|r| r.1).sum();
    let shared: u64 = counts.iter().map(|r| r.2).sum();
    let delta = counts
        .iter()
        .find(|r| r.0 == "Delta")
        .ok_or("Missing Delta annotation")?;
    if shared == 0 || full < shared {
        return Err("Expected a nonempty shared cohort within the full cohort");
    }
    Ok((
        full - shared,
        delta.1 as f64 / full as f64,
        delta.2 as f64 / shared as f64,
    ))
}

pub fn unspliced_fraction(molecules: &[(u64, u64)]) -> LabResult<Vec<f64>> {
    molecules
        .iter()
        .map(|&(spliced, unspliced)| {
            let total = spliced + unspliced;
            if total == 0 {
                return Err("No molecules in this release");
            }
            Ok(unspliced as f64 / total as f64)
        })
        .collect()
}

// Each row contains the display ID and the two diffusion pseudotimes.
pub fn root_cells(cells: &[(u32, f64, f64)]) -> LabResult<(u32, u32)> {
    if cells.iter().any(|r| !r.1.is_finite() || !r.2.is_finite()) {
        return Err("Both orderings must be available");
    }
    let low = cells
        .iter()
        .min_by(|a, b| a.1.total_cmp(&b.1))
        .ok_or("No cells")?;
    let beta = cells.iter().min_by(|a, b| a.2.total_cmp(&b.2)).unwrap();
    if low.2 <= beta.2 {
        return Err("The expected root reversal is absent");
    }
    Ok((low.0, beta.0))
}

// E04 and E11 are discussions. Return the original prompt and explanation.
pub fn discussion(id: &str, markdown: &str) -> LabResult<String> {
    let heading = format!("{id} · ");
    markdown
        .split("## ")
        .find(|s| s.starts_with(&heading))
        .map(|text| text.trim().to_string())
        .ok_or("No matching discussion in exercises.md")
}

pub fn derivative(u: f64, s: f64, beta: f64, gamma: f64) -> f64 {
    beta * u - gamma * s
}

pub fn check_masks(masks: &HashMap<String, String>) -> LabResult<()> {
    for (gene, expected) in [
        ("Cpe", "included"),
        ("Gcg", "excluded"),
        ("Sst", "unfitted"),
        ("Mki67", "outside"),
    ] {
        if masks.get(gene).map(String::as_str) != Some(expected) {
            return Err(
                "Check the inclusion, exclusion, unfitted and outside labels in velocity_genes.csv",
            );
        }
    }
    Ok(())
}

pub fn transition_row(weights: &[f64]) -> (usize, f64) {
    (weights.len(), weights.iter().sum())
}

// Continuing through D and deleting D give different distributions.
pub fn stopping_rules(to_x: f64, to_b: f64, x_to_a: f64) -> LabResult<(f64, f64, f64, f64)> {
    let a = to_x * x_to_a;
    let d = to_x * (1.0 - x_to_a);
    let retained = a + to_b;
    if retained == 0.0 {
        return Err("Cannot rescale zero retained mass");
    }
    Ok((a, to_b + d, a / retained, to_b / retained))
}

pub fn entropy(probabilities: &[f64]) -> LabResult<(f64, f64)> {
    if probabilities.iter().any(|&p| !p.is_finite() || p < 0.0)
        || (probabilities.iter().sum::<f64>() - 1.0).abs() > 1e-12
    {
        return Err("Use a probability distribution");
    }
    let h = probabilities
        .iter()
        .filter(|&&p| p > 0.0)
        .map(|p| -p * p.ln())
        .sum::<f64>();
    Ok((h, h.exp()))
}

pub fn missing_tests(position_p: &[Option<f64>]) -> usize {
    position_p.iter().filter(|p| p.is_none()).count()
}

pub fn largest_conditional(mass: &[f64]) -> LabResult<f64> {
    let total = mass.iter().sum::<f64>();
    if total <= 0.0 {
        return Err("Conditional probability is undefined for zero mass");
    }
    Ok(mass.iter().copied().fold(0.0, f64::max) / total)
}

pub fn total_variation(states: &[(u64, f64)]) -> LabResult<f64> {
    let total = states.iter().map(|r| r.0).sum::<u64>();
    if total == 0 {
        return Err("No observations at day 17.5");
    }
    Ok(states
        .iter()
        .map(|&(count, estimate)| (estimate - count as f64 / total as f64).abs())
        .sum::<f64>()
        / 2.0)
}

pub fn recovery(assigned: u64, cells: u64, both: u64, clones: u64) -> LabResult<(f64, f64)> {
    if cells == 0 || clones == 0 {
        return Err("Need both early cells and early clones");
    }
    Ok((assigned as f64 / cells as f64, both as f64 / clones as f64))
}

// One row per family, with later counts and predictions in M, N, O, U order.
pub fn family_loss(families: &[([u64; 4], [f64; 4])]) -> LabResult<f64> {
    if families.is_empty() {
        return Err("No recovered families");
    }
    let mut sum = 0.0;
    for (counts, prediction) in families {
        let total: u64 = counts.iter().sum();
        if total == 0 {
            return Err("A family has no later observations");
        }
        sum += prediction
            .iter()
            .zip(counts)
            .map(|(p, &n)| (p - n as f64 / total as f64).powi(2))
            .sum::<f64>();
    }
    Ok(sum / families.len() as f64)
}

pub fn circular_error(turns: &[(f64, f64)]) -> LabResult<f64> {
    if turns.is_empty() {
        return Err("No paired angles");
    }
    let distance: f64 = turns
        .iter()
        .map(|(observed, estimated)| {
            let gap = (observed - estimated).abs();
            gap.min(1.0 - gap)
        })
        .sum();
    Ok(distance / turns.len() as f64)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn absent_values_are_distinct_from_zero() {
        assert_eq!(missing_tests(&[None, Some(0.0), Some(1.0)]), 1);
        assert!(largest_conditional(&[0.0]).is_err());
        assert!(check_masks(&HashMap::new()).is_err());
        assert_eq!(entropy(&[0.0, 1.0]).unwrap().1, 1.0);
    }

    #[test]
    fn equal_families_and_shorter_arc() {
        let families = [
            ([1, 0, 0, 0], [0., 1., 0., 0.]),
            ([90, 0, 0, 0], [1., 0., 0., 0.]),
        ];
        assert_eq!(family_loss(&families).unwrap(), 1.0);
        assert!((circular_error(&[(0.98, 0.02)]).unwrap() - 0.04).abs() < 1e-12);
        assert_eq!(derivative(1., 6., 2., 1.), -4.0);
        assert_eq!(root_cells(&[(8, 1., 0.), (9, 0., 1.)]).unwrap(), (9, 8));
        assert!(root_cells(&[(1, 0., 0.)]).is_err());
    }
}
