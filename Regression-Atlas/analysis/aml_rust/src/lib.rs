//! Two small likelihood fits for the fictional LUMEN-301 teaching data.
//! All rows enter together, with no weights, strata, delayed entry or missing data.

#[repr(C)]
#[derive(Default, Debug)]
pub struct Estimate {
    pub status: i32,
    pub age_beta: f64,
    pub age_se: f64,
    pub arm_beta: f64,
    pub arm_se: f64,
}

type Matrix<const N: usize> = [[f64; N]; N];

fn dot<const N: usize>(a: &[f64; N], b: &[f64; N]) -> f64 {
    a.iter().zip(b).map(|(x, y)| x * y).sum()
}

// The inverse of the observed information supplies both the Newton step and
// the model-based covariance. Only 2x2 and 3x3 systems occur in this example.
fn inverse<const N: usize>(mut a: Matrix<N>) -> Option<Matrix<N>> {
    let mut b = [[0.; N]; N];
    for (i, row) in b.iter_mut().enumerate() {
        row[i] = 1.;
    }
    for j in 0..N {
        let k = (j..N).max_by(|&u, &v| a[u][j].abs().total_cmp(&a[v][j].abs()))?;
        a.swap(j, k);
        b.swap(j, k);
        let pivot = a[j][j];
        if !pivot.is_finite() || pivot.abs() < 1e-12 {
            return None;
        }
        for h in 0..N {
            a[j][h] /= pivot;
            b[j][h] /= pivot;
        }
        for i in 0..N {
            if i == j {
                continue;
            }
            let factor = a[i][j];
            for h in 0..N {
                a[i][h] -= factor * a[j][h];
                b[i][h] -= factor * b[j][h];
            }
        }
    }
    Some(b)
}

fn fit<const N: usize>(score: impl Fn(&[f64; N]) -> ([f64; N], Matrix<N>)) -> Option<Estimate> {
    let mut beta = [0.; N];
    for _ in 0..50 {
        let (u, info) = score(&beta);
        let cov = inverse(info)?;
        let step = cov.map(|row| dot(&row, &u));
        if step.iter().all(|d| d.abs() < 1e-10) {
            let age = N - 2;
            let arm = N - 1;
            let se = std::array::from_fn::<_, N, _>(|i| cov[i][i].sqrt());
            if !se.iter().all(|v| v.is_finite() && *v > 0.) {
                return None;
            }
            return Some(Estimate {
                status: 0,
                age_beta: beta[age],
                age_se: se[age],
                arm_beta: beta[arm],
                arm_se: se[arm],
            });
        }
        for i in 0..N {
            beta[i] += step[i];
        }
    }
    None
}

fn binary(v: f64) -> bool {
    v == 0. || v == 1.
}

/// Columns are age in years, planned experimental indicator and response.
pub fn logistic(rows: &[[f64; 3]]) -> Option<Estimate> {
    if !rows
        .iter()
        .all(|&[age, arm, y]| age.is_finite() && binary(arm) && binary(y))
    {
        return None;
    }
    fit(|beta| {
        let mut score = [0.; 3];
        let mut info = [[0.; 3]; 3];
        for &[age, arm, y] in rows {
            let x = [1., (age - 60.) / 10., arm];
            let p = 1. / (1. + (-dot(&x, beta)).exp());
            for j in 0..3 {
                score[j] += x[j] * (y - p);
                for k in 0..3 {
                    info[j][k] += p * (1. - p) * x[j] * x[k];
                }
            }
        }
        (score, info)
    })
}

// Sums of weight, weight*x and weight*x*x' over a risk set or its tied events.
#[derive(Default)]
struct Moments {
    mass: f64,
    first: [f64; 2],
    second: Matrix<2>,
}

impl Moments {
    fn add(&mut self, x: [f64; 2], weight: f64) {
        self.mass += weight;
        for j in 0..2 {
            self.first[j] += weight * x[j];
            for k in 0..2 {
                self.second[j][k] += weight * x[j] * x[k];
            }
        }
    }
}

/// Columns are age, planned experimental indicator, inclusive days and event (1 = event).
pub fn cox(rows: &[[f64; 4]]) -> Option<Estimate> {
    if !rows.iter().all(|&[age, arm, t, d]| {
        age.is_finite() && binary(arm) && t > 0. && t.fract() == 0. && binary(d)
    }) {
        return None;
    }
    let mut times: Vec<_> = rows.iter().filter(|r| r[3] == 1.).map(|r| r[2]).collect();
    times.sort_by(f64::total_cmp);
    times.dedup();
    fit(|beta| {
        let mut score = [0.; 2];
        let mut info = [[0.; 2]; 2];
        for &day in &times {
            let mut risk = Moments::default();
            let mut deaths = Moments::default();
            let mut count = 0;
            for &[age, arm, t, event] in rows {
                if t < day {
                    continue;
                } // A same-day censor is still at risk.
                let x = [(age - 60.) / 10., arm];
                let w = dot(&x, beta).exp();
                risk.add(x, w);
                if t == day && event == 1. {
                    count += 1;
                    deaths.add(x, w);
                    for j in 0..2 {
                        score[j] += x[j];
                    }
                }
            }
            // Efron ties: subtract 0/d, 1/d, ..., (d-1)/d of the event sums.
            for step in 0..count {
                let frac = step as f64 / count as f64;
                let mass = risk.mass - frac * deaths.mass;
                let avg: [f64; 2] =
                    std::array::from_fn(|j| (risk.first[j] - frac * deaths.first[j]) / mass);
                for j in 0..2 {
                    score[j] -= avg[j];
                    for k in 0..2 {
                        info[j][k] += (risk.second[j][k] - frac * deaths.second[j][k]) / mass
                            - avg[j] * avg[k];
                    }
                }
            }
        }
        (score, info)
    })
}

fn report(result: Option<Estimate>) -> Estimate {
    result.unwrap_or_else(|| Estimate {
        status: 1,
        ..Estimate::default()
    })
}

/// # Safety
/// Rows must occupy one allocation, stay unmodified and span at most isize::MAX bytes.
/// Pass n contiguous, initialized, aligned rows of 3 doubles for the duration of the call.
#[no_mangle]
pub unsafe extern "C" fn aml_logistic(rows: *const [f64; 3], n: usize) -> Estimate {
    if rows.is_null() {
        return report(None);
    }
    report(logistic(unsafe { std::slice::from_raw_parts(rows, n) }))
}

/// # Safety
/// Rows must occupy one allocation, stay unmodified and span at most isize::MAX bytes.
/// Pass n contiguous, initialized, aligned rows of 4 doubles for the duration of the call.
#[no_mangle]
pub unsafe extern "C" fn aml_cox(rows: *const [f64; 4], n: usize) -> Estimate {
    if rows.is_null() {
        return report(None);
    }
    report(cox(unsafe { std::slice::from_raw_parts(rows, n) }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn balanced_responses() {
        // One yes and one no for each of the four age-by-arm cells.
        let mut rows = Vec::new();
        for age in [50., 70.] {
            for arm in [0., 1.] {
                for y in [0., 1.] {
                    rows.push([age, arm, y]);
                }
            }
        }
        let f = logistic(&rows).unwrap();
        assert_eq!((f.age_beta, f.arm_beta), (0., 0.));
        assert!((f.age_se - 0.5_f64.sqrt()).abs() < 1e-12);
        assert!((f.arm_se - 2_f64.sqrt()).abs() < 1e-12);
    }

    #[test]
    fn four_tied_events_and_four_same_day_censors() {
        // At every Efron step the four cells have equal weights. Their
        // age and arm variances are 1 and 1/4, with zero covariance.
        let mut rows = Vec::new();
        for age in [50., 70.] {
            for arm in [0., 1.] {
                for d in [0., 1.] {
                    rows.push([age, arm, 1., d]);
                }
            }
        }
        let f = cox(&rows).unwrap();
        assert_eq!((f.age_beta, f.arm_beta), (0., 0.));
        assert_eq!((f.age_se, f.arm_se), (0.5, 1.));
    }

    #[test]
    fn asymmetric_ties_with_censors() {
        // R survival::coxph with Surv(days,event) ~ age10 + arm and ties="efron".
        // Breslow gives an arm coefficient of -0.49198 on these same rows.
        let rows = [
            [50., 0., 1., 1.],
            [60., 1., 1., 1.],
            [50., 1., 1., 0.],
            [70., 1., 2., 1.],
            [70., 0., 2., 0.],
            [60., 0., 3., 1.],
            [50., 1., 4., 0.],
            [60., 1., 4., 0.],
        ];
        let f = cox(&rows).unwrap();
        assert!((f.age_beta - 0.063044327819).abs() < 1e-9);
        assert!((f.age_se - 0.746212972447).abs() < 1e-9);
        assert!((f.arm_beta + 0.524063608529).abs() < 1e-9);
        assert!((f.arm_se - 1.043915412279).abs() < 1e-9);
    }

    #[test]
    fn unestimable_or_invalid_input() {
        assert!(logistic(&[[50., 1., 0.], [60., 1., 1.]]).is_none());
        assert!(cox(&[[50., 1., 1., 0.], [60., 1., 2., 0.]]).is_none());
        assert!(cox(&[[50., 0., 1., 2.]]).is_none());
        assert!(logistic(&[[50., 1., f64::NAN]]).is_none());
    }
}
