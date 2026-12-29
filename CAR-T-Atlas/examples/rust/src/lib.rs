//! Keep report IDs, unique people and observations in their own units.
use std::collections::HashSet;

pub fn response_fractions(groups: &[(u64, u64)]) -> Vec<Option<f64>> {
    groups
        .iter()
        .map(|&(n, d)| {
            if d > 0 {
                Some(n as f64 / d as f64)
            } else {
                None
            }
        })
        .collect()
}

pub fn linked_reports(reports: &[(String, String, String)]) -> (usize, usize, usize) {
    let mut papers = HashSet::new();
    let mut trials = HashSet::new();
    let mut surveys = HashSet::new();
    for (report, study, population) in reports {
        papers.insert(report);
        trials.insert(study);
        if population == "survey" {
            surveys.insert(report);
        }
    }
    (papers.len(), trials.len(), surveys.len())
}

pub fn memberships(rows: &[(String, String)]) -> Vec<(String, usize)> {
    let pairs: HashSet<_> = rows.iter().collect();
    let variants: HashSet<_> = rows.iter().map(|(v, _)| v).collect();
    let mut out = vec![
        ("variants".into(), variants.len()),
        ("memberships".into(), pairs.len()),
    ];
    for label in ["two_targets", "one_receptor", "two_populations"] {
        out.push((
            label.to_string(),
            pairs.iter().filter(|(_, feature)| feature == label).count(),
        ));
    }
    out
}

// Only those who reached this milestone are eligible for its denominator.
pub fn access(times: &[(Option<f64>, Option<f64>)]) -> (Option<f64>, Option<f64>) {
    let eligible = times.iter().filter(|(start, _)| start.is_some()).count();
    let mut waits: Vec<_> = times
        .iter()
        .filter_map(|&(start, end)| Some(end? - start?))
        .collect();
    let n = waits.len();
    waits.sort_by(f64::total_cmp);
    let median = (n > 0).then(|| (waits[(n - 1) / 2] + waits[n / 2]) / 2.0);
    let fraction = if eligible > 0 {
        Some(n as f64 / eligible as f64)
    } else {
        None
    };
    (fraction, median)
}

/// An event at the horizon counts as a failure. A censor at that time supports the horizon.
pub fn follow_up(rows: &[(f64, bool)], horizon: f64) -> (Option<f64>, Option<f64>) {
    let known = rows
        .iter()
        .filter(|&&(t, event)| t >= horizon || event)
        .count();
    let free = rows
        .iter()
        .filter(|&&(t, event)| t > horizon || (t == horizon && !event))
        .count();
    let observed = if known > 0 {
        Some(free as f64 / known as f64)
    } else {
        None
    };
    let mut times: Vec<_> = rows
        .iter()
        .filter_map(|&(t, e)| (e && t <= horizon).then_some(t))
        .collect();
    times.sort_by(f64::total_cmp);
    times.dedup();
    let mut km = 1.0;
    for time in times {
        let risk = rows.iter().filter(|&&(t, _)| t >= time).count();
        let deaths = rows.iter().filter(|&&(t, e)| t == time && e).count();
        km *= 1.0 - deaths as f64 / risk as f64;
    }
    let supported = km == 0.0 || rows.iter().any(|&(t, _)| t >= horizon);
    (observed, supported.then_some(km))
}

pub fn survey_changes(rows: &[(Option<f64>, Option<f64>)]) -> (usize, Option<f64>, Option<f64>) {
    fn mean(values: &[f64]) -> Option<f64> {
        (!values.is_empty()).then(|| values.iter().sum::<f64>() / values.len() as f64)
    }
    let before: Vec<_> = rows.iter().filter_map(|&(b, _)| b).collect();
    let after: Vec<_> = rows.iter().filter_map(|&(_, a)| a).collect();
    let changes: Vec<_> = rows.iter().filter_map(|&(b, a)| Some(a? - b?)).collect();
    (
        changes.len(),
        mean(&after).zip(mean(&before)).map(|(a, b)| a - b),
        mean(&changes),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn event_and_censor() {
        let data = [(5., true), (5., false), (12., false), (14., true)];
        assert_eq!(follow_up(&data, 12.), (Some(2. / 3.), Some(0.75)));
        assert_eq!(follow_up(&data[..2], 12.), (Some(0.), None));
        assert_eq!(follow_up(&[(12., true)], 12.), (Some(0.), Some(0.)));
        assert_eq!(follow_up(&[(4., false)], 12.), (None, None));
    }
    #[test]
    fn observation_gaps_and_zero() {
        assert_eq!(
            survey_changes(&[(Some(0.), Some(5.)), (None, Some(25.))]),
            (1, Some(15.), Some(5.))
        );
        assert_eq!(access(&[(None, Some(2.))]), (None, None));
        assert_eq!(
            access(&[(Some(0.), Some(3.)), (Some(2.), None)]),
            (Some(0.5), Some(3.))
        );
        assert_eq!(response_fractions(&[(0, 0), (0, 10)]), vec![None, Some(0.)]);
    }
}
