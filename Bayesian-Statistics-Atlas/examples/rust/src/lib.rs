//! Small integer-count calculations shared by the CLI and the PyO3 extension.
use std::collections::HashMap;
use std::f64::consts::PI;

pub type Inputs = HashMap<String, Vec<f64>>;
pub type Metrics = Vec<(String, f64)>;
pub type Answer = Result<Metrics, String>;

fn values<'a>(data: &'a Inputs, key: &str) -> Result<&'a [f64], String> {
    let row = data.get(key).ok_or_else(|| format!("Missing {key}"))?;
    if !row.iter().all(|x| x.is_finite()) {
        return Err(format!("Expected finite values for {key}"));
    }
    Ok(row)
}

fn scalar(data: &Inputs, key: &str) -> Result<f64, String> {
    let &[x] = values(data, key)? else {
        return Err(format!("Expected one value for {key}"));
    };
    Ok(x)
}

fn positive(data: &Inputs, key: &str) -> Result<f64, String> {
    let x = scalar(data, key)?;
    if x <= 0.0 {
        return Err(format!("{key} must be positive"));
    }
    Ok(x)
}

fn probability(data: &Inputs, key: &str) -> Result<f64, String> {
    let x = scalar(data, key)?;
    if !(0.0..=1.0).contains(&x) {
        return Err(format!("{key} must be a probability"));
    }
    Ok(x)
}

fn count(x: f64, minimum: usize) -> Result<usize, String> {
    if x.fract() != 0.0 || x < minimum as f64 || x > i32::MAX as f64 {
        return Err(format!(
            "Expected an integer of at least {minimum}, got {x}"
        ));
    }
    Ok(x as usize)
}

fn binary(data: &Inputs, key: &str) -> Result<Vec<usize>, String> {
    values(data, key)?
        .iter()
        .map(|&x| match x {
            0.0 => Ok(0),
            1.0 => Ok(1),
            _ => Err(format!("{key} must contain only 0 and 1")),
        })
        .collect()
}

fn shapes(data: &Inputs, key: &str) -> Result<(usize, usize), String> {
    let &[a, b] = values(data, key)? else {
        return Err(format!("Expected two shapes for {key}"));
    };
    Ok((count(a, 1)?, count(b, 1)?))
}

fn sample(data: &Inputs, key: &str) -> Result<(usize, usize), String> {
    let &[y, n] = values(data, key)? else {
        return Err(format!("Expected successes and trials for {key}"));
    };
    if y > n {
        return Err(format!("More successes than trials for {key}"));
    }
    Ok((count(y, 0)?, count(n, 0)?))
}

fn choose(n: usize, k: usize) -> f64 {
    let k = k.min(n - k);
    (1..=k).fold(1.0, |value, j| value * (n - k + j) as f64 / j as f64)
}

fn binomial(k: usize, n: usize, p: f64) -> f64 {
    choose(n, k) * p.powi(k as i32) * (1.0 - p).powi((n - k) as i32)
}

fn beta_binomial(k: usize, n: usize, a: usize, b: usize) -> f64 {
    choose(a + k - 1, k) * choose(b + n - k - 1, n - k) / choose(a + b + n - 1, n)
}

fn beta_cdf(x: f64, a: usize, b: usize) -> f64 {
    // The a-th smallest of a+b-1 independent uniforms has a Beta(a,b) law.
    let n = a + b - 1;
    (a..=n).map(|k| binomial(k, n, x)).sum()
}

fn quantile(cdf: impl Fn(f64) -> f64, target: f64, mut left: f64, mut right: f64) -> f64 {
    for _ in 0..52 {
        let mid = (left + right) / 2.0;
        if cdf(mid) < target {
            left = mid;
        } else {
            right = mid;
        }
    }
    (left + right) / 2.0
}

/// 1. Update two priors using the same outcomes, including an empty prefix.
pub fn five_results(data: &Inputs) -> Answer {
    let outcomes = binary(data, "outcomes")?;
    let y: usize = outcomes.iter().sum();
    let n = outcomes.len();
    let (a, b) = shapes(data, "prior")?;
    let (c, d) = shapes(data, "comparison")?;
    let (a, b) = (a + y, b + n - y);
    let cdf = |x| beta_cdf(x, a, b);
    Ok(vec![
        ("successes".into(), y as f64),
        ("trials".into(), n as f64),
        ("posterior_a".into(), a as f64),
        ("posterior_b".into(), b as f64),
        ("next_success".into(), a as f64 / (a + b) as f64),
        ("rate_lower_90".into(), quantile(cdf, 0.05, 0.0, 1.0)),
        ("rate_upper_90".into(), quantile(cdf, 0.95, 0.0, 1.0)),
        ("rate_above_half".into(), beta_cdf(0.5, b, a)),
        (
            "comparison_next".into(),
            (c + y) as f64 / (c + d + n) as f64,
        ),
    ])
}

/// 2. Conditional quantities with zero denominators have no numeric output.
pub fn flagged_items(data: &Inputs) -> Answer {
    let n = count(scalar(data, "population")?, 1)? as f64;
    let p = probability(data, "prevalence")?;
    let sensitivity = probability(data, "sensitivity")?;
    let fp = probability(data, "false_positive")?;
    let yes = n * p * sensitivity;
    let no = n * (1.0 - p) * fp;
    let mut out = vec![("true_flags".into(), yes), ("false_flags".into(), no)];
    if yes + no > 0.0 {
        out.push(("affected_given_flag".into(), yes / (yes + no)));
    }
    if fp > 0.0 && p < 1.0 {
        let odds = p / (1.0 - p);
        let ratio = sensitivity / fp;
        out.extend([
            ("prior_odds".into(), odds),
            ("likelihood_ratio".into(), ratio),
            ("posterior_odds".into(), odds * ratio),
        ]);
    }
    Ok(out)
}

/// 3. Predict from each prior before updating.
pub fn prior_surprise(data: &Inputs) -> Answer {
    let (y, n) = sample(data, "sample")?;
    let mut out = Vec::new();
    for name in ["low", "uniform", "high"] {
        let (a, b) = shapes(data, name)?;
        let tail = (y..=n).map(|k| beta_binomial(k, n, a, b)).sum();
        let (a, b) = (a + y, b + n - y);
        let cdf = |x| beta_cdf(x, a, b);
        out.extend([
            (format!("{name}_prior_tail"), tail),
            (format!("{name}_mean"), a as f64 / (a + b) as f64),
            (format!("{name}_lower_90"), quantile(cdf, 0.05, 0.0, 1.0)),
            (format!("{name}_upper_90"), quantile(cdf, 0.95, 0.0, 1.0)),
        ]);
    }
    Ok(out)
}

/// 4. Enumerate the expected loss at every possible capacity.
pub fn batch_capacity(data: &Inputs) -> Answer {
    let (y, n) = sample(data, "sample")?;
    let (a0, b0) = shapes(data, "prior")?;
    let (a, b) = (a0 + y, b0 + n - y);
    let m = count(scalar(data, "batch")?, 1)?;
    let short = positive(data, "shortage_cost")?;
    let unused = positive(data, "unused_cost")?;
    // Compare losses at integer weights before division to preserve exact ties.
    let weights: Vec<_> = (0..=m)
        .map(|k| choose(a + k - 1, k) * choose(b + m - k - 1, m - k))
        .collect();
    let total: f64 = weights.iter().sum();
    let pmf: Vec<_> = weights.iter().map(|w| w / total).collect();
    let p = a as f64 / (a + b) as f64;
    let mean = m as f64 * p;
    let variance = pmf
        .iter()
        .enumerate()
        .map(|(k, w)| w * (k as f64 - mean).powi(2))
        .sum();
    let mut best = 0;
    let mut minimum = f64::INFINITY;
    for capacity in 0..=m {
        let loss = weights
            .iter()
            .enumerate()
            .map(|(k, w)| {
                w * (short * k.saturating_sub(capacity) as f64
                    + unused * capacity.saturating_sub(k) as f64)
            })
            .sum();
        if loss < minimum {
            best = capacity;
            minimum = loss;
        }
    }
    // Compare models on the original count with equal prior odds.
    let fixed = binomial(y, n, 0.5);
    let flexible = beta_binomial(y, n, a0, b0);
    Ok(vec![
        ("mean_count".into(), mean),
        ("predictive_variance".into(), variance),
        ("plugin_variance".into(), mean * (1.0 - p)),
        ("majority_probability".into(), pmf[m / 2 + 1..].iter().sum()),
        ("rate_above_half".into(), beta_cdf(0.5, b, a)),
        ("capacity".into(), best as f64),
        ("expected_loss".into(), minimum / total),
        ("cdf_at_capacity".into(), pmf[..=best].iter().sum()),
        ("fixed_mass".into(), fixed),
        ("flexible_mass".into(), flexible),
        ("fixed_over_flexible".into(), fixed / flexible),
        ("fixed_model_probability".into(), fixed / (fixed + flexible)),
    ])
}

/// 5. Use the shape and rate parameterization throughout.
pub fn signal_rate(data: &Inputs) -> Answer {
    let y = count(scalar(data, "count")?, 0)?;
    let hours = scalar(data, "hours")?;
    if hours < 0.0 || (hours == 0.0 && y > 0) {
        return Err("Check the count and observed exposure".into());
    }
    let shape = positive(data, "shape")? + y as f64;
    let rate = positive(data, "rate_hours")? + hours;
    let future = positive(data, "future_hours")?;
    let mean = future * shape / rate;
    Ok(vec![
        ("posterior_shape".into(), shape),
        ("posterior_rate_hours".into(), rate),
        ("signals_per_hour".into(), shape / rate),
        ("mean_count".into(), mean),
        (
            "count_variance".into(),
            mean + future.powi(2) * shape / rate.powi(2),
        ),
        (
            "mean_count_minutes".into(),
            (60.0 * future) * shape / (60.0 * rate),
        ),
    ])
}

/// 6. Fit a slope with zero intercept. The odds example is separate.
pub fn normal_slope(data: &Inputs) -> Answer {
    let x = values(data, "x")?;
    let y = values(data, "y")?;
    let noise = positive(data, "noise_sd")?.powi(2);
    let precision = 1.0 / positive(data, "prior_sd")?.powi(2);
    let at = scalar(data, "predict_x")?;
    let xx: f64 = x.iter().map(|v| v * v).sum();
    if x.len() != y.len() || xx == 0.0 {
        return Err("Check paired observations and nonzero design".into());
    }
    let xy: f64 = x.iter().zip(y).map(|(v, w)| v * w).sum();
    let variance = 1.0 / (precision + xx / noise);
    let odds = positive(data, "odds_ratio")?;
    Ok(vec![
        ("sum_xx".into(), xx),
        ("sum_xy".into(), xy),
        ("prior_precision".into(), precision),
        ("ols_slope".into(), xy / xx),
        ("posterior_slope".into(), variance * xy / noise),
        ("slope_variance".into(), variance),
        ("mean_response_variance".into(), at * at * variance),
        ("new_response_variance".into(), noise + at * at * variance),
        ("binary_at_zero".into(), 0.5),
        ("binary_at_one".into(), odds / (1.0 + odds)),
    ])
}

// Each (a,b) pair equals (q*k, (1-q)*k). All nine have the same prior mass.
fn site_weights(sites: &[(usize, usize)], grid: &[(usize, usize)]) -> Vec<f64> {
    let scores: Vec<f64> = grid
        .iter()
        .map(|&(a, b)| {
            sites
                .iter()
                .map(|&(y, n)| beta_binomial(y, n, a, b).ln())
                .sum()
        })
        .collect();
    let peak = scores.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let mass: Vec<_> = scores.iter().map(|value| (value - peak).exp()).collect();
    let total: f64 = mass.iter().sum();
    mass.iter().map(|w| w / total).collect()
}

/// 7. Compare a known site with an unseen site whose trial count is available.
pub fn site_prediction(data: &Inputs) -> Answer {
    let successes = values(data, "successes")?;
    let trials = values(data, "trials")?;
    let i = count(scalar(data, "site")?, 1)? - 1;
    if successes.len() != trials.len() || i >= trials.len() {
        return Err("Check site index and counts".into());
    }
    let mut sites = Vec::new();
    for (&s, &t) in successes.iter().zip(trials) {
        if s > t {
            return Err("More successes than trials at a site".into());
        }
        sites.push((count(s, 0)?, count(t, 1)?));
    }
    let grid: Vec<_> = [1, 2, 3]
        .into_iter()
        .flat_map(|quarter| [4, 12, 40].map(|k| (quarter * k / 4, (4 - quarter) * k / 4)))
        .collect();
    let (y, n) = sites[i];
    let (a, b) = shapes(data, "fixed_prior")?;
    let full = site_weights(&sites, &grid);
    let known = grid
        .iter()
        .zip(&full)
        .map(|(&(a, b), w)| w * (a + y) as f64 / (a + b + n) as f64)
        .sum();
    let population_mean = |weights: &[f64]| {
        grid.iter()
            .zip(weights)
            .map(|(&(a, b), w)| w * a as f64 / (a + b) as f64)
            .sum()
    };
    // Refit before evaluating the held-out count.
    sites.remove(i);
    let training = site_weights(&sites, &grid);
    let mass: f64 = grid
        .iter()
        .zip(&training)
        .map(|(&(a, b), w)| w * beta_binomial(y, n, a, b))
        .sum();
    let pooled = (successes.iter().sum::<f64>() + 1.0) / (trials.iter().sum::<f64>() + 2.0);
    Ok(vec![
        ("raw_fraction".into(), y as f64 / n as f64),
        ("separate_mean".into(), (y + 1) as f64 / (n + 2) as f64),
        ("pooled_mean".into(), pooled),
        ("fixed_mean".into(), (a + y) as f64 / (a + b + n) as f64),
        ("known_site_next".into(), known),
        ("new_site_next".into(), population_mean(&full)),
        ("unseen_site_next".into(), population_mean(&training)),
        ("held_out_mass".into(), mass),
        ("held_out_log_score".into(), mass.ln()),
    ])
}

/// 8. Each sequence gets its total's probability divided by the number of orderings.
pub fn switch_counts(data: &Inputs) -> Answer {
    let (a, b) = shapes(data, "prior")?;
    let mut out = Vec::new();
    for (label, lower) in [("clustered", true), ("alternating", false)] {
        let observed = binary(data, label)?;
        let n = observed.len();
        let y: usize = observed.iter().sum();
        if !(1..=16).contains(&n) {
            return Err("Enumerate sequences of length 1 to 16".into());
        }
        let switches = observed
            .windows(2)
            .filter(|pair| pair[0] != pair[1])
            .count();
        let mut hits = vec![0; n + 1];
        for pattern in 0..(1usize << n) {
            let bit = |j: usize| (pattern >> j) & 1;
            let changes = (1..n).filter(|&j| bit(j) != bit(j - 1)).count();
            if (lower && changes <= switches) || (!lower && changes >= switches) {
                hits[pattern.count_ones() as usize] += 1;
            }
        }
        let tail = hits
            .iter()
            .enumerate()
            .map(|(k, &h)| h as f64 * beta_binomial(k, n, a + y, b + n - y) / choose(n, k))
            .sum();
        out.extend([
            (format!("{label}_switches"), switches as f64),
            (format!("{label}_predictive_tail"), tail),
            (
                format!("{label}_conditional_tail"),
                hits[y] as f64 / choose(n, y),
            ),
        ]);
    }
    Ok(out)
}

/// 9. Compare independent draws and two Gaussian random walks using one stream.
pub fn chain_comparison(data: &Inputs) -> Answer {
    let (a, b) = shapes(data, "target")?;
    let starts = values(data, "starts")?;
    let warmup = count(scalar(data, "warmup")?, 0)?;
    let retained = count(scalar(data, "retained")?, 2)?;
    let mut seed = count(scalar(data, "seed")?, 1)? as u64;
    if seed >= 2147483647 || starts.len() < 2 || starts.iter().any(|&x| x <= 0.0 || x >= 1.0) {
        return Err("Use a valid seed and at least two interior starts".into());
    }
    let mut uniform = || {
        seed = (16807 * seed) % 2147483647;
        seed as f64 / 2147483647.0
    };
    let size = starts.len() * retained;
    // Generate independent Beta values as order statistics.
    let iid: Vec<_> = (0..size)
        .map(|_| {
            let mut draws: Vec<_> = (0..a + b - 1).map(|_| uniform()).collect();
            draws.sort_by(f64::total_cmp);
            draws[a - 1]
        })
        .collect();
    let mean = iid.iter().sum::<f64>() / size as f64;
    let variance = iid.iter().map(|x| (x - mean).powi(2)).sum::<f64>() / (size - 1) as f64;
    let mut out = vec![
        ("target_mean".into(), a as f64 / (a + b) as f64),
        ("independent_mean".into(), mean),
        ("independent_mcse".into(), (variance / size as f64).sqrt()),
    ];
    let log_density = |p: f64| (a - 1) as f64 * p.ln() + (b - 1) as f64 * (1.0 - p).ln();
    for name in ["regular", "narrow"] {
        let scale = positive(data, &format!("{name}_sd"))?;
        let mut means = Vec::new();
        let mut accepted = 0;
        for (chain, &start) in starts.iter().enumerate() {
            let mut p = start;
            let mut total = 0.0;
            for step in 0..warmup + retained {
                let z = (-2.0 * uniform().ln()).sqrt() * (2.0 * PI * uniform()).cos();
                let proposal = p + scale * z;
                let log_u = uniform().ln();
                if proposal > 0.0
                    && proposal < 1.0
                    && log_u < log_density(proposal) - log_density(p)
                {
                    p = proposal;
                    if step >= warmup {
                        accepted += 1;
                    }
                }
                if step >= warmup {
                    total += p;
                }
            }
            let chain_mean = total / retained as f64;
            means.push(chain_mean);
            out.push((format!("{name}_chain_{}", chain + 1), chain_mean));
        }
        let largest = means.iter().copied().fold(f64::NEG_INFINITY, f64::max);
        let smallest = means.iter().copied().fold(f64::INFINITY, f64::min);
        out.extend([
            (
                format!("{name}_mean"),
                means.iter().sum::<f64>() / starts.len() as f64,
            ),
            (format!("{name}_spread"), largest - smallest),
            (format!("{name}_acceptance"), accepted as f64 / size as f64),
        ]);
    }
    Ok(out)
}

/// 10. The mixture uses marginal count probabilities under two prior components.
pub fn historical_weight(data: &Inputs) -> Answer {
    let (h, m) = sample(data, "historical")?;
    let (y, n) = sample(data, "current")?;
    let mut out = Vec::new();
    for percent in [0, 25, 50, 75, 100] {
        let delta = percent as f64 / 100.0;
        let mean = ((1 + y) as f64 + delta * h as f64) / ((2 + n) as f64 + delta * m as f64);
        out.push((format!("power_{percent}_mean"), mean));
    }
    for name in ["current", "aligned"] {
        let (y, n) = sample(data, name)?;
        let history = beta_binomial(y, n, h + 1, m - h + 1);
        let baseline = beta_binomial(y, n, 1, 1);
        let weight = history / (history + baseline);
        let mixture = weight * (h + y + 1) as f64 / (m + n + 2) as f64
            + (1.0 - weight) * (y + 1) as f64 / (n + 2) as f64;
        out.extend([
            (format!("{name}_history_weight"), weight),
            (format!("{name}_mixture_mean"), mixture),
        ]);
    }
    Ok(out)
}

/// 11. Enumerate independent increments and stop at the first crossing.
pub fn stopping_rule(data: &Inputs) -> Answer {
    let null = probability(data, "null_rate")?;
    let threshold = probability(data, "threshold")?;
    let early = count(scalar(data, "early")?, 1)?;
    let final_n = count(scalar(data, "final")?, early + 1)?;
    let boundary = |n: usize| {
        (0..=n)
            .find(|&y| beta_cdf(1.0 - null, n - y + 1, y + 1) >= threshold)
            .unwrap_or(n + 1)
    };
    let first = boundary(early);
    let last = boundary(final_n);
    let mut out = vec![
        ("early_boundary".into(), first as f64),
        ("final_boundary".into(), last as f64),
    ];
    for (name, p) in [
        ("null", null),
        ("alternative", probability(data, "alternative")?),
    ] {
        let final_only = (last..=final_n).map(|y| binomial(y, final_n, p)).sum();
        let mut stop = 0.0;
        let mut later = 0.0;
        for i in 0..=early {
            let mass = binomial(i, early, p);
            if i >= first {
                stop += mass;
            } else {
                for j in last.saturating_sub(i)..=final_n - early {
                    later += mass * binomial(j, final_n - early, p);
                }
            }
        }
        out.extend([
            (format!("{name}_final_only"), final_only),
            (format!("{name}_two_looks"), stop + later),
            (
                format!("{name}_expected_n"),
                early as f64 * stop + final_n as f64 * (1.0 - stop),
            ),
        ]);
    }
    Ok(out)
}

// Gauss-Legendre nodes on [0,1]. Newton's method locates each polynomial root.
fn quadrature(order: usize) -> Vec<(f64, f64)> {
    let mut rule = Vec::new();
    for k in 1..=order {
        let mut x = (PI * (k as f64 - 0.25) / (order as f64 + 0.5)).cos();
        let mut slope = 0.0;
        for _ in 0..12 {
            let (mut previous, mut current) = (1.0, x);
            for j in 2..=order {
                let j = j as f64;
                (previous, current) = (
                    current,
                    ((2.0 * j - 1.0) * x * current - (j - 1.0) * previous) / j,
                );
            }
            slope = order as f64 * (previous - x * current) / (1.0 - x * x);
            if (current / slope).abs() < 1e-15 {
                break;
            }
            x -= current / slope;
        }
        rule.push(((1.0 + x) / 2.0, 1.0 / ((1.0 - x * x) * slope.powi(2))));
    }
    rule
}

fn difference_tail(
    experimental: (usize, usize),
    control: (usize, usize),
    margin: f64,
    rule: &[(f64, f64)],
) -> f64 {
    if margin < 0.0 {
        return 1.0 - difference_tail(control, experimental, -margin, rule);
    }
    let (a, b) = experimental;
    let (c, d) = control;
    let normalizer = (a + b - 1) as f64 * choose(a + b - 2, a - 1);
    let width = 1.0 - margin;
    width
        * rule
            .iter()
            .map(|&(u, w)| {
                let x = margin + width * u;
                let density = normalizer * x.powi((a - 1) as i32) * (1.0 - x).powi((b - 1) as i32);
                w * density * beta_cdf(width * u, c, d)
            })
            .sum::<f64>()
}

/// 12. Integrate the arm difference for each nested endpoint separately.
pub fn arm_difference(data: &Inputs) -> Answer {
    let (prior_a, prior_b) = shapes(data, "prior")?;
    let margin = scalar(data, "margin")?;
    if margin.abs() > 1.0 {
        return Err("The margin is a difference of two probabilities".into());
    }
    for arm in ["experimental", "control"] {
        let (broad, total) = sample(data, &format!("resp_{arm}"))?;
        let (strict, denominator) = sample(data, &format!("cr_{arm}"))?;
        if broad < strict || total != denominator {
            return Err("Strict responses must be nested within broad responses".into());
        }
    }
    let mut out = Vec::new();
    for label in ["resp", "cr"] {
        let (y, n) = sample(data, &format!("{label}_experimental"))?;
        let (z, m) = sample(data, &format!("{label}_control"))?;
        let (a, b) = (prior_a + y, prior_b + n - y);
        let (c, d) = (prior_a + z, prior_b + m - z);
        let rule = quadrature((a + b + c + d) / 2);
        let tail = |x| difference_tail((a, b), (c, d), x, &rule);
        let cdf = |x| 1.0 - tail(x);
        let mean = a as f64 / (a + b) as f64 - c as f64 / (c + d) as f64;
        out.extend([
            (format!("{label}_mean_difference"), mean),
            (format!("{label}_above_zero"), tail(0.0)),
            (format!("{label}_above_margin"), tail(margin)),
            (format!("{label}_lower_90"), quantile(cdf, 0.05, -1.0, 1.0)),
            (format!("{label}_upper_90"), quantile(cdf, 0.95, -1.0, 1.0)),
        ]);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn integer_beta_and_predictive_masses() {
        assert_eq!(beta_cdf(0.5, 4, 5), 163.0 / 256.0);
        for n in [0, 1, 10, 20, 50] {
            let total: f64 = (0..=n).map(|k| beta_binomial(k, n, 5, 4)).sum();
            assert!((total - 1.0).abs() < 1e-12);
            assert_eq!(beta_binomial(0, n, 1, 1), 1.0 / (n + 1) as f64);
        }
    }

    #[test]
    fn reject_impossible_exposure() {
        let d = Inputs::from([
            ("hours".into(), vec![0.0]),
            ("count".into(), vec![1.0]),
            ("shape".into(), vec![2.0]),
            ("rate_hours".into(), vec![1.0]),
            ("future_hours".into(), vec![2.0]),
        ]);
        assert!(signal_rate(&d).is_err());
    }

    #[test]
    fn choose_the_smaller_capacity_when_expected_losses_tie() {
        let mut d = Inputs::from([
            ("sample".into(), vec![0.0, 0.0]),
            ("prior".into(), vec![2.0, 2.0]),
            ("shortage_cost".into(), vec![1.0]),
            ("unused_cost".into(), vec![1.0]),
        ]);
        for n in (1..20).step_by(2) {
            d.insert("batch".into(), vec![n as f64]);
            let out: HashMap<_, _> = batch_capacity(&d).unwrap().into_iter().collect();
            assert_eq!(out["capacity"], (n / 2) as f64);
        }
    }

    #[test]
    fn held_out_fit_excludes_target_site() {
        let mut d = Inputs::from([
            ("successes".into(), vec![2.0, 8.0, 3.0]),
            ("trials".into(), vec![2.0, 10.0, 10.0]),
            ("site".into(), vec![1.0]),
            ("fixed_prior".into(), vec![4.0, 4.0]),
        ]);
        let before: HashMap<_, _> = site_prediction(&d).unwrap().into_iter().collect();
        d.get_mut("successes").unwrap()[0] = 0.0;
        let after: HashMap<_, _> = site_prediction(&d).unwrap().into_iter().collect();
        assert_eq!(before["unseen_site_next"], after["unseen_site_next"]);
        assert_ne!(before["new_site_next"], after["new_site_next"]);
        assert_ne!(before["held_out_mass"], after["held_out_mass"]);
    }

    #[test]
    fn symmetric_and_reversed_arm_contrasts() {
        let rule = quadrature(62);
        let p = |a, b, d| difference_tail(a, b, d, &rule);
        assert!((p((1, 1), (1, 1), 0.2) - 0.32).abs() < 1e-12);
        assert!((p((41, 21), (41, 21), 0.0) - 0.5).abs() < 1e-12);
        let forward = p((46, 16), (41, 21), 0.0);
        let reversed = p((41, 21), (46, 16), 0.0);
        assert!((forward + reversed - 1.0).abs() < 1e-12);
    }
}
