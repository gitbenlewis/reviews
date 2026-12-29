//! Descriptive calculations for the NSCLC exercises. Inputs have no implied clinical units.
use std::collections::BTreeSet;

pub fn fraction(positive: u64, total: u64) -> Option<f64> {
    if total == 0 {
        None
    } else {
        Some(positive as f64 / total as f64)
    }
}

// KRAS first, then TP53. An untested sample belongs to none of these four cells.
pub fn joint_counts(profiles: &[(String, String)]) -> Vec<(String, usize)> {
    [("1", "1"), ("1", "0"), ("0", "1"), ("0", "0")]
        .into_iter()
        .map(|(k, t)| {
            let n = profiles.iter().filter(|(a, b)| a == k && b == t).count();
            (format!("{k}{t}"), n)
        })
        .collect()
}

pub fn residual(a: f64, b: f64, observed: f64) -> f64 {
    (a + b) / 2.0 - observed
}

pub fn allele_fraction(
    purity: f64,
    carrier_fraction: f64,
    total_copies: f64,
) -> Result<f64, &'static str> {
    let total = purity * total_copies + 2.0 * (1.0 - purity);
    if total == 0.0 {
        return Err("No copies in this mixture");
    }
    Ok(purity * carrier_fraction / total)
}

pub fn paired_tests(results: &[(String, String)]) -> (usize, usize) {
    let mut evaluated = 0;
    let mut additional = 0;
    for (first, second) in results {
        if first == "negative" && matches!(second.as_str(), "positive" | "negative") {
            evaluated += 1;
            additional += usize::from(second == "positive");
        }
    }
    (evaluated, additional)
}

pub fn expression(weight: f64, a: f64, b: f64) -> f64 {
    weight * a + (1.0 - weight) * b
}

pub fn donor_rates(counts: &[(u64, u64)]) -> Result<(f64, f64), &'static str> {
    if counts.is_empty() {
        return Err("Provide at least one donor");
    }
    let mut positives = 0.0;
    let mut cells = 0.0;
    let mut rates = 0.0;
    for &(p, n) in counts {
        rates += fraction(p, n).ok_or("A donor has no cells in the denominator")?;
        positives += p as f64;
        cells += n as f64;
    }
    Ok((positives / cells, rates / counts.len() as f64))
}

#[derive(Debug, PartialEq)]
pub struct Step {
    pub time: u32,
    pub at_risk: usize,
    pub events: usize,
    pub survival: f64,
}

/// All participants enter together. A censor at time t remains at risk at t.
pub fn km_steps(times: &[u32], events: &[bool]) -> Result<Vec<Step>, &'static str> {
    if times.len() != events.len() {
        return Err("Provide one event indicator for every time");
    }
    let event_times: BTreeSet<_> = times
        .iter()
        .zip(events)
        .filter_map(|(&time, &event)| event.then_some(time))
        .collect();
    let mut survival = 1.0;
    let mut steps = Vec::new();
    for time in event_times {
        let at_risk = times.iter().filter(|&&t| t >= time).count();
        let deaths = times
            .iter()
            .zip(events)
            .filter(|(t, e)| **t == time && **e)
            .count();
        survival *= 1.0 - deaths as f64 / at_risk as f64;
        steps.push(Step {
            time,
            at_risk,
            events: deaths,
            survival,
        });
    }
    Ok(steps)
}

pub fn miss_probability(frequency: f64, draws: u32) -> f64 {
    (1.0 - frequency).powf(f64::from(draws))
}

pub fn detected(call: &str, coverage: &str) -> bool {
    coverage == "covered" && call == "detected"
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn censored_at_event_time() {
        let events = [true, false, true, false, true, false];
        let steps = km_steps(&[2, 2, 4, 5, 7, 9], &events).unwrap();
        assert_eq!(
            steps.iter().map(|s| s.at_risk).collect::<Vec<_>>(),
            [6, 4, 2]
        );
        assert!((steps[2].survival - 5.0 / 16.0).abs() < 1e-14);
        let early = km_steps(&[2, 1, 4, 5, 7, 9], &events).unwrap();
        assert!((early[2].survival - 0.3).abs() < 1e-14);
        let tied = km_steps(&[3, 3, 3, 1], &[true, true, false, false]).unwrap();
        assert_eq!(tied[0].events, 2);
        assert_eq!(tied[0].at_risk, 3);
        assert!(km_steps(&[2], &[]).is_err());
        assert!(km_steps(&[2], &[false]).unwrap().is_empty());
    }

    #[test]
    fn coverage_and_absence() {
        assert_eq!(fraction(0, 10), Some(0.0));
        assert_eq!(fraction(0, 0), None);
        assert_eq!(
            paired_tests(&[("negative".into(), "failed".into())]),
            (0, 0)
        );
        assert!(!detected("detected", "uncovered"));
        assert_eq!(miss_probability(0.0, 500), 1.0);
        let (pooled, mean) = donor_rates(&[(8, 10), (20, 100), (1, 5)]).unwrap();
        assert!((pooled - 29.0 / 115.0).abs() < 1e-14);
        assert!((mean - 0.4).abs() < 1e-14);
    }
}
