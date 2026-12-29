//! Fictional examples for the Liquid Biopsy and MRD Atlas.
//! These teaching models illustrate reasoning about synthetic data.

pub type Exercise<T> = Result<T, &'static str>;

// One row holds actual day, reported state and evaluability.
pub type Draw = (Option<u32>, String, bool);
// One row per person: last day, recurrence, death and the scheduled visit.
pub type Person = (u32, Option<u32>, Option<u32>, Option<u32>, String, bool);

pub fn count_templates(n: u32, p: f64) -> Exercise<(f64, f64, f64)> {
    if !(0.0..=1.0).contains(&p) {
        return Err("Use a target probability from 0 to 1.");
    }
    if n == 0 {
        return Ok((1.0, 0.0, 0.0));
    }
    let zero = (1.0 - p).powf(f64::from(n));
    let one = f64::from(n) * p * (1.0 - p).powf(f64::from(n - 1));
    Ok((zero, one, (1.0 - zero - one).max(0.0)))
}

pub fn repeated_reads(n: u32, p: f64, copies: u32) -> Exercise<(u64, f64)> {
    if copies == 0 {
        return Err("Each template needs at least one read.");
    }
    let (zero, _, _) = count_templates(n, p)?;
    let reads = u64::from(n) * u64::from(copies);
    Ok((reads, zero))
}

fn positive(status: &str) -> bool {
    matches!(status, "detected" | "below_quantification" | "quantified")
}

pub fn first_signal(draws: &[Draw], scan: Option<u32>) -> (Option<u32>, Option<i64>) {
    let first = draws
        .iter()
        .filter(|(_, status, usable)| *usable && positive(status))
        .filter_map(|(day, _, _)| *day)
        .min();
    // Keep the order visible if imaging comes first.
    let gap = scan.zip(first).map(|(s, d)| i64::from(s) - i64::from(d));
    (first, gap)
}

#[derive(Debug, PartialEq)]
pub struct Table {
    pub tp: u32,
    pub fp: u32,
    pub fn_count: u32,
    pub known_tn: u32,
    pub unknown: u32,
    pub ppv: Option<f64>,
    pub npv: Option<f64>,
    pub low_npv: Option<f64>,
    pub high_npv: Option<f64>,
}

pub fn predictive_table(
    total: u32,
    events: u32,
    sensitivity_pct: u32,
    specificity_pct: u32,
    unknown: u32,
) -> Exercise<Table> {
    if events > total || sensitivity_pct > 100 || specificity_pct > 100 {
        return Err("Check the population, recurrence count and percentages.");
    }
    let count = |n: u32, pct: u32| {
        let product = u64::from(n) * u64::from(pct);
        if product % 100 != 0 {
            return Err("Use percentages yielding whole people.");
        }
        Ok((product / 100) as u32)
    };
    let tp = count(events, sensitivity_pct)?;
    let tn = count(total - events, specificity_pct)?;
    let fp = total - events - tn;
    let fn_count = events - tp;
    let known_tn = tn
        .checked_sub(unknown)
        .ok_or("Too many unresolved negative results.")?;
    let negatives = fn_count + known_tn + unknown;
    let ratio = |a, b| (b > 0).then(|| f64::from(a) / f64::from(b));
    let low_npv = ratio(known_tn, negatives);
    let high_npv = ratio(known_tn + unknown, negatives);
    Ok(Table {
        tp,
        fp,
        fn_count,
        known_tn,
        unknown,
        ppv: ratio(tp, tp + fp),
        npv: if unknown == 0 { low_npv } else { None },
        low_npv,
        high_npv,
    })
}

pub fn landmark_counts(day: u32, people: &[Person]) -> [usize; 6] {
    let mut relapse = 0;
    let mut deaths = 0;
    let mut lost = 0;
    let mut eligible = 0;
    let mut evaluable = 0;
    let mut positives = 0;
    for (last, event, death, actual, status, usable) in people {
        if event.is_some_and(|t| t <= day && death.is_none_or(|d| t <= d)) {
            relapse += 1;
        } else if death.is_some_and(|d| d <= day) {
            deaths += 1;
        } else if *last < day {
            lost += 1;
        } else {
            eligible += 1;
            if *usable && actual.is_some_and(|t| t <= day) {
                evaluable += 1;
                if positive(status) {
                    positives += 1;
                }
            }
        }
    }
    [relapse, deaths, lost, eligible, evaluable, positives]
}

pub fn participant_flow(
    entered: u32,
    evaluable: u32,
    detected: u32,
    arm_a: u32,
    arm_b: u32,
    selected: bool,
) -> Exercise<[u32; 6]> {
    if detected > evaluable || evaluable > entered {
        return Err("Check the nested participant counts.");
    }
    let pool = if selected { detected } else { entered };
    if arm_a > pool || arm_b > pool - arm_a {
        return Err("Randomized participants exceed the eligible pool.");
    }
    let randomized = arm_a + arm_b;
    Ok([
        entered - evaluable,
        evaluable - detected,
        pool,
        randomized,
        pool - randomized,
        entered - randomized,
    ])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_template_or_no_input() {
        assert_eq!(count_templates(1, 1.0).unwrap(), (0.0, 1.0, 0.0));
        assert_eq!(count_templates(0, 0.1).unwrap(), (1.0, 0.0, 0.0));
        assert!(count_templates(1, f64::NAN).is_err());
        assert_eq!(repeated_reads(2, 0.5, 20).unwrap(), (40, 0.25));
    }

    #[test]
    fn signed_interval_and_unknown_dates() {
        let draws = [
            (Some(150), "detected".into(), true),
            (Some(90), "failed".into(), false),
        ];
        assert_eq!(first_signal(&draws, Some(100)), (Some(150), Some(-50)));
        assert_eq!(first_signal(&draws, None), (Some(150), None));
        assert_eq!(first_signal(&[], Some(210)), (None, None));
    }

    #[test]
    fn bound_unresolved_outcomes_and_empty_columns() {
        let table = predictive_table(1000, 100, 80, 95, 25).unwrap();
        assert_eq!(table.npv, None);
        assert_eq!(table.low_npv, Some(830.0 / 875.0));
        assert_eq!(table.high_npv, Some(855.0 / 875.0));
        assert_eq!(predictive_table(20, 0, 80, 100, 0).unwrap().ppv, None);
        assert_eq!(predictive_table(20, 20, 100, 95, 0).unwrap().npv, None);
        assert!(predictive_table(1000, 100, 80, 95, 856).is_err());
    }

    #[test]
    fn event_at_landmark_precedes_assessment() {
        let rows = [
            (30, Some(30), None, Some(30), "detected".into(), true),
            (30, None, Some(30), None, "not_collected".into(), false),
            (30, None, None, Some(30), "undetected".into(), true),
            (60, None, None, Some(31), "detected".into(), true),
            (29, None, None, None, "not_collected".into(), false),
        ];
        assert_eq!(landmark_counts(30, &rows), [1, 1, 1, 2, 1, 0]);
    }

    #[test]
    fn below_quantification_is_still_detected() {
        let status = "below_quantification";
        let draws = [(Some(90), status.into(), true)];
        let people = [(365, None, None, Some(90), status.into(), true)];
        assert_eq!(first_signal(&draws, None), (Some(90), None));
        assert_eq!(landmark_counts(90, &people), [0, 0, 0, 1, 1, 1]);
    }

    #[test]
    fn assignment_pool_depends_on_design() {
        assert_eq!(
            participant_flow(100, 80, 24, 10, 10, true).unwrap(),
            [20, 56, 24, 20, 4, 80]
        );
        assert!(participant_flow(100, 80, 24, 10, 15, true).is_err());
        assert!(participant_flow(100, 80, 24, 10, 15, false).is_ok());
    }
}
