//! Small dense designs for the worked examples. The intercept is unpenalized.
use super::LabResult;

pub(crate) fn dot(a: &[f64], b: &[f64]) -> f64 {
    a.iter().zip(b).map(|(x, y)| x * y).sum()
}

pub(crate) fn mean(values: impl Iterator<Item = f64>) -> f64 {
    let (sum, n) = values.fold((0.0, 0usize), |(sum, n), x| (sum + x, n + 1));
    sum / n as f64
}

// Apply each Householder reflection to the remaining columns and the response.
// Back substitution then solves R beta = Q^T y without forming X^T X.
pub(crate) fn least_squares(design: &[Vec<f64>], y: &[f64]) -> LabResult<Vec<f64>> {
    let n = design.len();
    let p = design.first().ok_or("Empty training design")?.len();
    if n < p || p == 0 || y.len() != n || design.iter().any(|r| r.len() != p) {
        return Err("Check training rows and predictor dimensions");
    }
    let mut x = design.to_vec();
    let mut rhs = y.to_vec();
    let scale = x.iter().map(|row| dot(row, row)).sum::<f64>().sqrt();
    for k in 0..p {
        let mut v: Vec<_> = x[k..].iter().map(|row| row[k]).collect();
        let norm = dot(&v, &v).sqrt();
        if !norm.is_finite() || norm <= f64::EPSILON * n as f64 * scale {
            return Err("Rank-deficient design");
        }
        v[0] += norm.copysign(v[0]);
        let factor = 2.0 / dot(&v, &v);
        for j in k..p {
            let projection = factor
                * x[k..]
                    .iter()
                    .zip(&v)
                    .map(|(row, a)| row[j] * a)
                    .sum::<f64>();
            for (row, a) in x[k..].iter_mut().zip(&v) {
                row[j] -= projection * a;
            }
        }
        let projection = factor * dot(&rhs[k..], &v);
        for (value, a) in rhs[k..].iter_mut().zip(&v) {
            *value -= projection * a;
        }
    }
    let mut beta = vec![0.0; p];
    for i in (0..p).rev() {
        beta[i] = (rhs[i] - dot(&x[i][i + 1..], &beta[i + 1..])) / x[i][i];
    }
    Ok(beta)
}

// Minimize RSS/(2n) + penalty * sum(slopes²)/2 after training-only scaling.
pub(crate) fn ridge(
    train: &[Vec<f64>],
    y: &[f64],
    test: &[Vec<f64>],
    penalty: f64,
) -> LabResult<Vec<f64>> {
    let p = train.first().ok_or("Empty training set")?.len();
    let mut center = Vec::new();
    let mut scale = Vec::new();
    for j in 0..p {
        let m = mean(train.iter().map(|r| r[j]));
        let sd = mean(train.iter().map(|r| (r[j] - m).powi(2))).sqrt();
        if sd == 0.0 {
            return Err("A predictor has zero training variance");
        }
        center.push(m);
        scale.push(sd);
    }
    let standardize = |row: &Vec<f64>| {
        (0..p)
            .map(|j| (row[j] - center[j]) / scale[j])
            .collect::<Vec<_>>()
    };
    let mut design: Vec<_> = train.iter().map(standardize).collect();
    let intercept = mean(y.iter().copied());
    let mut response: Vec<_> = y.iter().map(|v| v - intercept).collect();
    for j in 0..p {
        let mut row = vec![0.0; p];
        row[j] = (y.len() as f64 * penalty).sqrt();
        design.push(row);
        response.push(0.0);
    }
    let slopes = least_squares(&design, &response)?;
    Ok(test
        .iter()
        .map(|row| intercept + dot(&standardize(row), &slopes))
        .collect())
}

pub(crate) enum Family<'a> {
    Binomial { trials: &'a [f64] },
    Poisson { log_exposure: &'a [f64] },
}

// Fisher scoring uses the same convergence test as exercises.py.
pub(crate) fn glm(design: &[Vec<f64>], y: &[f64], family: Family) -> LabResult<Vec<f64>> {
    let mut beta = vec![0.0; design.first().ok_or("Empty GLM design")?.len()];
    for _ in 0..50 {
        let mut weighted = Vec::new();
        let mut adjusted = Vec::new();
        for (i, row) in design.iter().enumerate() {
            let eta = dot(row, &beta);
            let (mu, w) = match family {
                Family::Binomial { trials } => {
                    let p = 1.0 / (1.0 + (-eta).exp());
                    (trials[i] * p, trials[i] * p * (1.0 - p))
                }
                Family::Poisson { log_exposure } => {
                    let rate = (eta + log_exposure[i]).exp();
                    (rate, rate)
                }
            };
            if w <= 0.0 || !w.is_finite() {
                return Err("Check separation and exposure");
            }
            let root = w.sqrt();
            weighted.push(row.iter().map(|x| x * root).collect());
            adjusted.push((y[i] - mu) / root);
        }
        let step = least_squares(&weighted, &adjusted)?;
        for (b, delta) in beta.iter_mut().zip(&step) {
            *b += delta;
        }
        if step.iter().all(|delta| delta.abs() < 1e-11) {
            return Ok(beta);
        }
    }
    Err("GLM fit did not converge. Check separation and exposure")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rank_and_penalty() {
        assert!(least_squares(&[vec![1., 1.], vec![1., 1.]], &[0., 1.]).is_err());
        let x = [vec![0.], vec![2.]];
        let y = [2., 6.];
        let fitted = ridge(&x, &y, &x, 1.).unwrap();
        assert!((fitted[0] - 3.).abs() < 1e-12 && (fitted[1] - 5.).abs() < 1e-12);
        assert!(ridge(&[vec![1.], vec![1.]], &y, &x, 1.).is_err());
    }
}
