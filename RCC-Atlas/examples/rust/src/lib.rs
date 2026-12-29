//! Keep each assay's population, unit and missing measurements explicit.
use std::collections::{BTreeMap, BTreeSet};
type Check<T> = Result<T, &'static str>;

fn proportion(n: i64, total: i64) -> Check<f64> {
    if n < 0 || n > total || total == 0 {
        return Err("Invalid numerator or denominator");
    }
    Ok(n as f64 / total as f64)
}

/// Per-assay percentages and counts, followed by the changes in included and listed tumors.
pub type EligibilitySummary = (Vec<(f64, i64, i64)>, i64, i64);

// Input order is MAF, then joint profiling. Each row holds eligible, included and listed counts.
pub fn eligibility(groups: [(i64, i64, i64); 2]) -> Check<EligibilitySummary> {
    let [maf, joint] = groups;
    let mut results = Vec::new();
    for (eligible, included, listed) in groups {
        if included > eligible || eligible != maf.0 {
            return Err("Check the common clear cell population");
        }
        results.push((
            100.0 * proportion(listed, included)?,
            included - listed,
            eligible - included,
        ));
    }
    Ok((results, maf.1 - joint.1, maf.2 - joint.2))
}

pub fn sampling_units(
    regions: i64,
    tumors: i64,
    measures: [(i64, i64, String); 2],
) -> Check<(f64, Vec<f64>, i64)> {
    let mut percentages = Vec::new();
    for (count, eligible, unit) in &measures {
        if unit != "tumors" || *eligible != tumors {
            return Err("Check the tumor denominator");
        }
        percentages.push(100.0 * proportion(*count, tumors)?);
    }
    let [vhl, pathway] = measures;
    Ok((
        regions as f64 / tumors as f64,
        percentages,
        pathway.0 - vhl.0,
    ))
}

// Feature, observed regions by status, interpretation and the separate simulated truth.
pub type Pattern = (String, [Vec<String>; 3], String, Vec<String>);

pub fn branches(samples: &[(String, String, String, String)]) -> Check<Vec<Pattern>> {
    let mut regions = BTreeSet::new();
    let mut groups = BTreeMap::new();
    for (feature, region, call, truth) in samples {
        regions.insert(region);
        let rows = groups.entry(feature).or_insert_with(BTreeMap::new);
        if rows.insert(region, (call, truth)).is_some() {
            return Err("Duplicate feature and region");
        }
    }
    let mut results = Vec::new();
    for (feature, rows) in groups {
        if rows.len() != regions.len() {
            return Err("Expected one call per region");
        }
        let mut status: [Vec<String>; 3] = Default::default();
        let mut positive = Vec::new();
        for (region, (call, truth)) in rows {
            let index = match call.as_str() {
                "1" => 0,
                "0" => 1,
                "" => 2,
                _ => return Err("Expected 1, 0 or a blank call"),
            };
            status[index].push(region.clone());
            if truth == "1" {
                positive.push(region.clone());
            }
        }
        let [detected, absent, failed] = &status;
        let interpretation = match (detected.len(), absent.len(), failed.len()) {
            (1.., 1.., 1..) => "Regional variation, exclusivity unresolved".into(),
            (_, _, 1..) => "Incomplete testing".into(),
            (0, _, _) => "No detections".into(),
            (_, 0, _) => "Shared across sampled regions".into(),
            (1, _, _) => format!("Private to {}", detected[0]),
            _ => "Shared by some regions".into(),
        };
        results.push((feature.clone(), status, interpretation, positive));
    }
    Ok(results)
}

fn median(mut values: Vec<f64>) -> Check<f64> {
    if values.is_empty() || values.iter().any(|x| !(-1.0..=1.0).contains(x)) {
        return Err("Use one or more valid Spearman correlations");
    }
    values.sort_by(f64::total_cmp);
    let n = values.len();
    Ok((values[(n - 1) / 2] + values[n / 2]) / 2.0)
}

pub fn summarize_pairs(
    genes: &[(String, String, f64, f64)],
) -> Check<Vec<(String, usize, f64, f64)>> {
    let mut symbols = BTreeSet::new();
    if genes.iter().any(|g| !symbols.insert(&g.0)) {
        return Err("Each gene must contribute one pair of coefficients");
    }
    let mut results = Vec::new();
    for program in ["All genes", "Glycolysis", "Oxidative phosphorylation"] {
        let mut tumor = Vec::new();
        let mut adjacent = Vec::new();
        for (_, programs, t, n) in genes {
            if program == "All genes" || programs.split(" | ").any(|p| p == program) {
                tumor.push(*t);
                adjacent.push(*n);
            }
        }
        results.push((
            program.to_owned(),
            tumor.len(),
            median(tumor)?,
            median(adjacent)?,
        ));
    }
    Ok(results)
}

pub fn endpoints(arms: [(i64, i64); 2]) -> Check<(f64, f64, f64)> {
    let [(a, n), (b, m)] = arms;
    let first = proportion(a, n)?;
    let second = proportion(b, m)?;
    Ok((100.0 * first, 100.0 * second, 100.0 * (first - second)))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn population_and_units() {
        let (rates, removed, listed) = eligibility([(488, 463, 255), (488, 457, 254)]).unwrap();
        assert!(rates[0].0 < rates[1].0);
        assert_eq!((removed, listed), (6, 1));
        assert!(eligibility([(488, 463, 255), (487, 457, 254)]).is_err());
        assert!(sampling_units(
            1206,
            106,
            [(77, 106, "tumors".into()), (95, 101, "people".into())]
        )
        .is_err());
        let (_, _, delta) = endpoints([(82, 373), (13, 364)]).unwrap();
        assert!((delta - 48075.0 / 2611.0).abs() < 1e-13);
        assert!(endpoints([(0, 0), (1, 2)]).is_err());
    }
    #[test]
    fn failed_region_changes_interpretation() {
        let mut rows = vec![
            ("F".into(), "A".into(), "0".into(), "0".into()),
            ("F".into(), "B".into(), "1".into(), "1".into()),
            ("F".into(), "C".into(), "".into(), "1".into()),
        ];
        assert_eq!(
            branches(&rows).unwrap()[0].2,
            "Regional variation, exclusivity unresolved"
        );
        rows[2].2 = "0".into();
        assert_eq!(branches(&rows).unwrap()[0].2, "Private to B");
        rows.push(rows[1].clone());
        assert!(branches(&rows).is_err());
    }
    #[test]
    fn multi_program_membership() {
        let rows = [
            (
                "A".into(),
                "Glycolysis | Oxidative phosphorylation".into(),
                0.3,
                0.8,
            ),
            ("B".into(), "Glycolysis".into(), 0.7, 0.2),
        ];
        let results = summarize_pairs(&rows).unwrap();
        assert_eq!(results[1].2, 0.5);
        assert_eq!(results[2].1, 1);
        assert!(median(vec![1.1]).is_err());
    }
}
