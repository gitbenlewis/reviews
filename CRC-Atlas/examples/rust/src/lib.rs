//! Keep assay populations and postoperative observation windows distinct.
type Check<T> = Result<T, &'static str>;

fn percent(n: i64, total: i64) -> Check<f64> {
    if total <= 0 || n < 0 || n > total {
        return Err("Invalid numerator or denominator");
    }
    Ok(100.0 * n as f64 / total as f64)
}

pub fn screening(
    population: i64,
    cases: i64,
    sensitivity: i64,
    specificity: i64,
) -> Check<([i64; 4], i64, f64)> {
    let positives = cases * sensitivity;
    let negatives = (population - cases) * specificity;
    if positives % 100 != 0 || negatives % 100 != 0 {
        return Err("Fractional screening counts");
    }
    let tp = positives / 100;
    let tn = negatives / 100;
    let fp = population - cases - tn;
    Ok(([tp, fp, cases - tp, tn], tp + fp, percent(tp, tp + fp)?))
}

pub fn overlap(
    total: i64,
    rna: i64,
    maf: i64,
    either: i64,
    recorded: [i64; 4],
) -> Check<([i64; 4], f64)> {
    let both = rna + maf - either;
    let cells = [both, rna - both, maf - both, total - either];
    if cells != recorded || cells.iter().any(|&x| x < 0) {
        return Err("Assay counts do not reconcile");
    }
    Ok((cells, percent(both, total)?))
}

pub fn selection(
    samples: i64,
    missing: i64,
    omitted: i64,
    recorded: i64,
    positive: i64,
    positive_people: i64,
    people: i64,
) -> Check<(i64, f64, f64)> {
    let eligible = samples - missing - omitted;
    if eligible != recorded {
        return Err("Specimen counts do not reconcile");
    }
    Ok((
        eligible,
        percent(positive, eligible)?,
        percent(positive_people, people)?,
    ))
}

pub fn mixture(profiles: &[[f64; 3]], shares: [f64; 3]) -> Vec<([f64; 3], f64)> {
    profiles
        .iter()
        .map(|profile| {
            let parts: [f64; 3] = std::array::from_fn(|i| profile[i] * shares[i] / 100.0);
            (parts, parts.iter().sum())
        })
        .collect()
}

// Three exclusions, included, then three outcomes for each of two test results.
pub fn landmark(
    week: i64,
    visits: &[(String, Option<i64>, i64, String)],
) -> Check<[Vec<String>; 10]> {
    let mut groups: [Vec<String>; 10] = Default::default();
    for (code, event, end, draw) in visits {
        let group = if event.is_some_and(|t| t <= week) {
            0
        } else if *end < week {
            1
        } else if draw.is_empty() {
            2
        } else {
            groups[3].push(code.clone());
            let start = match draw.as_str() {
                "Detected" => 4,
                "Undetected" => 7,
                _ => return Err("Expected Detected, Undetected or a missing draw"),
            };
            if event.is_some_and(|t| t <= 52) {
                start
            } else if *end >= 52 {
                start + 1
            } else {
                start + 2
            }
        };
        groups[group].push(code.clone());
    }
    for codes in &mut groups {
        codes.sort();
    }
    Ok(groups)
}

// Invert P(X >= k) = 0.025. Build the binomial mass one Bernoulli trial at a time.
fn lower_limit(k: usize, n: usize) -> f64 {
    if k == 0 {
        return 0.0;
    }
    let (mut lo, mut hi) = (0.0, 1.0);
    let mut mass = vec![0.0; n + 1];
    for _ in 0..60 {
        let p = (lo + hi) / 2.0;
        mass.fill(0.0);
        mass[0] = 1.0;
        for trial in 1..=n {
            for i in (1..=trial).rev() {
                mass[i] = mass[i] * (1.0 - p) + mass[i - 1] * p;
            }
            mass[0] *= 1.0 - p;
        }
        if mass[k..].iter().sum::<f64>() < 0.025 {
            lo = p;
        } else {
            hi = p;
        }
    }
    (lo + hi) / 2.0
}

pub fn response(k: i64, n: i64, treated: i64) -> Check<(i64, f64, f64, f64)> {
    if n > treated {
        return Err("More evaluable people than treated");
    }
    let pct = percent(k, n)?;
    let lower = lower_limit(k as usize, n as usize);
    let upper = 1.0 - lower_limit((n - k) as usize, n as usize);
    Ok((treated - n, pct, 100.0 * lower, 100.0 * upper))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn separate_population_counts() {
        let (cells, positive, _) = screening(20000, 100, 80, 95).unwrap();
        assert_eq!(cells, [80, 995, 20, 18905]);
        assert_eq!(positive, 1075);
        assert!(screening(20000, 101, 80, 95).is_err());
        assert!(overlap(461, 458, 428, 459, [427, 31, 1, 2]).is_ok());
        assert!(overlap(461, 458, 428, 459, [428, 31, 1, 2]).is_err());
        assert_eq!(selection(1134, 0, 214, 920, 124, 122, 900).unwrap().0, 920);
        assert!(selection(1134, 0, 214, 1134, 124, 122, 900).is_err());
        let values = mixture(&[[2.0, 90.0, 1.0], [30.0; 3]], [30.0, 55.0, 15.0]);
        assert!((values[0].1 - 50.25).abs() < 1e-12);
        assert_eq!(values[1].1, 30.0);
    }
    #[test]
    fn recurrence_before_eligibility_and_at_horizon() {
        let visits = [
            ("A".into(), Some(4), 4, "".into()),
            ("B".into(), Some(52), 52, "Detected".into()),
            ("C".into(), None, 52, "Detected".into()),
            ("D".into(), None, 4, "Undetected".into()),
            ("E".into(), None, 3, "".into()),
        ];
        let groups = landmark(4, &visits).unwrap();
        assert_eq!(groups[0], ["A"]);
        assert_eq!(groups[1], ["E"]);
        assert_eq!(groups[3], ["B", "C", "D"]);
        assert_eq!(groups[4], ["B"]);
        assert_eq!(groups[5], ["C"]);
        assert_eq!(groups[9], ["D"]);
    }
    #[test]
    fn exact_intervals() {
        for (k, n, lower, upper) in [
            (54, 116, 37.23805254841091, 56.04570592341342),
            (98, 144, 59.77801892500334, 75.57237698963589),
        ] {
            let (_, _, lo, hi) = response(k, n, 154).unwrap();
            assert!((lo - lower).abs() < 1e-12 && (hi - upper).abs() < 1e-12);
        }
        assert_eq!(response(0, 10, 10).unwrap().2, 0.0);
        assert_eq!(response(10, 10, 10).unwrap().3, 100.0);
        assert!(response(0, 0, 10).is_err());
    }
}
