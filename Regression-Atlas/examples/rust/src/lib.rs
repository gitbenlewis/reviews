//! Recompute the ten exercises from the supplied splits and teaching inputs.
mod fit;
use fit::{dot, glm, least_squares, mean, ridge, Family};
use std::collections::{BTreeMap, BTreeSet, HashSet};

pub type LabResult<T> = Result<T, &'static str>;
pub type Metrics = BTreeMap<String, f64>;

// Gregorian day index, used only for ordering, the split and the seven-day lag.
fn day_index(date: &str) -> LabResult<i32> {
    let fields: Vec<_> = date
        .split('-')
        .map(str::parse::<i32>)
        .collect::<Result<_, _>>()
        .map_err(|_| "Invalid forecast date")?;
    let &[year, month, day] = fields.as_slice() else {
        return Err("Invalid forecast date");
    };
    if !(1..=9999).contains(&year) || !(1..=12).contains(&month) {
        return Err("Invalid forecast date");
    }
    let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
    let lengths = [
        31,
        if leap { 29 } else { 28 },
        31,
        30,
        31,
        30,
        31,
        31,
        30,
        31,
        30,
        31,
    ];
    let m = month as usize - 1;
    if !(1..=lengths[m]).contains(&day) {
        return Err("Invalid forecast date");
    }
    let y = year - 1;
    Ok(y * 365 + y / 4 - y / 100 + y / 400 + lengths[..m].iter().sum::<i32>() + day)
}

// Date, assessment split, rentals and four forecasts. These models were fitted upstream.
pub type Forecast = (String, String, f64, [f64; 4]);

pub fn score_forecasts(rows: &[Forecast]) -> LabResult<Metrics> {
    let cutoff = day_index("2012-07-01")?;
    let mut last = None;
    for (i, (date, split, _, predictions)) in rows.iter().enumerate() {
        let day = day_index(date)?;
        if last.is_some_and(|previous| day != previous + 1) {
            return Err("Expected consecutive, unique forecast dates");
        }
        if split != if day < cutoff { "development" } else { "final" } {
            return Err("Wrong forecast split");
        }
        if i >= 7 && predictions[0] != rows[i - 7].2 {
            return Err("Invalid seven-day seasonal lag");
        }
        last = Some(day);
    }
    let mut out = Metrics::new();
    for split in ["development", "final"] {
        let group: Vec<_> = rows.iter().filter(|r| r.1 == split).collect();
        let center = mean(group.iter().map(|r| r.2));
        let tss = group.iter().map(|r| (r.2 - center).powi(2)).sum::<f64>();
        if group.is_empty() || tss == 0.0 {
            return Err("R-squared needs nonconstant totals");
        }
        for (j, model) in ["seasonal", "ols", "ridge", "boost"].iter().enumerate() {
            let key = format!("{split}.{model}");
            let mut errors = Vec::new();
            for row in &group {
                let error = row.3[j] - row.2;
                errors.push(error);
                out.insert(format!("detail.{}.{model}.error", row.0), error);
            }
            let rss = errors.iter().map(|e| e * e).sum::<f64>();
            out.insert(format!("{key}.mae"), mean(errors.iter().map(|e| e.abs())));
            out.insert(format!("{key}.rmse"), (rss / group.len() as f64).sqrt());
            out.insert(format!("{key}.bias"), mean(errors.iter().copied()));
            out.insert(format!("{key}.r2"), 1.0 - rss / tss);
        }
        let change = mean(
            group
                .iter()
                .map(|r| (r.3[2] - r.2).abs() - (r.3[0] - r.2).abs()),
        );
        out.insert(format!("{split}.ridge_minus_seasonal_mae"), change);
    }
    Ok(out)
}

pub fn line_intervals(points: &[(f64, f64)]) -> LabResult<Metrics> {
    // The worked Student t quantile is Cauchy only with one residual degree of freedom.
    if points.len() != 3 {
        return Err("The interval requires one residual degree of freedom");
    }
    let critical = (std::f64::consts::PI * (0.975 - 0.5)).tan();
    let design: Vec<_> = points.iter().map(|&(x, _)| vec![1., x]).collect();
    let center = mean(points.iter().map(|r| r.0));
    let ss = points.iter().map(|r| (r.0 - center).powi(2)).sum::<f64>();
    let leverage = |x: f64| 1.0 / points.len() as f64 + (x - center).powi(2) / ss;
    let mut out = Metrics::new();
    for (prefix, shift) in [("base", 0.), ("moved", 2.)] {
        let mut y: Vec<_> = points.iter().map(|r| r.1).collect();
        y[2] += shift;
        let beta = least_squares(&design, &y)?;
        let mut rss = 0.0;
        out.insert(format!("{prefix}.intercept"), beta[0]);
        out.insert(format!("{prefix}.slope"), beta[1]);
        for (i, row) in design.iter().enumerate() {
            let error = y[i] - dot(row, &beta);
            rss += error * error;
            out.insert(format!("{prefix}.residual.{}", i + 1), error);
            out.insert(format!("{prefix}.leverage.{}", i + 1), leverage(row[1]));
        }
        out.insert(format!("{prefix}.rss"), rss);
        for (kind, extra) in [("mean", 0.), ("individual", 1.)] {
            let width = 2.0 * critical * (rss * (leverage(points[1].0) + extra)).sqrt();
            out.insert(format!("{prefix}.{kind}_width"), width);
        }
    }
    Ok(out)
}

pub type Category = (String, String, f64, f64);

pub fn category_contrasts(rows: &[Category]) -> LabResult<Metrics> {
    let mut counts = BTreeMap::new();
    for r in rows.iter().filter(|r| r.0 == "train") {
        *counts.entry(r.1.as_str()).or_insert(0) += 1;
    }
    let kept: Vec<_> = counts
        .into_iter()
        .filter(|(_, n)| *n >= 3)
        .map(|(k, _)| k)
        .collect();
    if kept != ["A", "B"] {
        return Err("The worked contrast needs common levels A and B");
    }
    let mut out = Metrics::new();
    let mut previous = Vec::new();
    for (reference, contrast, sign) in [("A", "B", 1.), ("B", "A", -1.)] {
        let mut x_train = Vec::new();
        let mut y = Vec::new();
        let mut design = Vec::new();
        for (split, level, x, value) in rows {
            let indicator = u8::from(level == contrast) as f64;
            let other = u8::from(!kept.contains(&level.as_str())) as f64;
            let features = vec![1.0, *x, indicator, other, x * indicator, x * other];
            if split == "train" {
                x_train.push(features.clone());
                y.push(*value);
            }
            design.push(features);
        }
        let beta = least_squares(&x_train, &y)?;
        let fitted: Vec<_> = design.iter().map(|features| dot(features, &beta)).collect();
        for x in [1, 4] {
            out.insert(
                format!("reference_{reference}.B_minus_A.at_{x}"),
                sign * (beta[2] + x as f64 * beta[4]),
            );
        }
        if reference == "A" {
            for (row, &estimate) in rows.iter().zip(&fitted).filter(|(r, _)| r.0 != "train") {
                out.insert(format!("test.{}", row.1), estimate);
            }
            previous = fitted;
        } else {
            let largest = previous
                .iter()
                .zip(&fitted)
                .map(|(a, b)| (a - b).abs())
                .fold(0., f64::max);
            out.insert("largest_change".into(), largest);
        }
    }
    Ok(out)
}

pub type Odds = (u8, u8, f64, f64);
pub type Exposure = (u8, f64, f64);

pub fn odds_and_rates(odds: &[Odds], rates: &[Exposure]) -> LabResult<Metrics> {
    let mut cells = Vec::new();
    let (mut lower, mut upper) = (f64::NEG_INFINITY, f64::INFINITY);
    let (mut design, mut y, mut trials) = (Vec::new(), Vec::new(), Vec::new());
    for &(high, x, events, n) in odds {
        if n <= 0.0 || events < 0.0 || events > n || events.fract() != 0.0 || n.fract() != 0.0 {
            return Err("Invalid events or trials");
        }
        cells.push((high, x));
        // Moving mass onto the diagonal preserves both fitted margins.
        let (lo, hi) = if high == x {
            (-events, n - events)
        } else {
            (events - n, events)
        };
        lower = lower.max(lo);
        upper = upper.min(hi);
        design.push(vec![1., high as f64, x as f64]);
        y.push(events);
        trials.push(n);
    }
    cells.sort_unstable();
    if cells != [(0, 0), (0, 1), (1, 0), (1, 1)] {
        return Err("Expected one odds row per binary high and x combination");
    }
    if lower >= upper {
        return Err("Complete or quasi-complete separation prevents a finite logit fit");
    }
    let beta = glm(&design, &y, Family::Binomial { trials: &trials })?;
    let mut out = Metrics::new();
    out.insert("odds_ratio".into(), beta[2].exp());
    for (row, features) in odds.iter().zip(&design) {
        let key = format!("high_{}.x_{}", row.0, row.1);
        let eta = dot(features, &beta);
        out.insert(format!("{key}.odds"), eta.exp());
        out.insert(format!("{key}.p"), 1.0 / (1.0 + (-eta).exp()));
    }

    let (mut design, mut counts, mut offsets) = (Vec::new(), Vec::new(), Vec::new());
    if rates.iter().map(|r| r.0).collect::<BTreeSet<_>>() != BTreeSet::from([0, 1]) {
        return Err("Expected both binary exposure groups");
    }
    for &(x, weeks, count) in rates {
        if weeks <= 0.0 || count < 0.0 || count.fract() != 0.0 {
            return Err("Exposure must be positive and counts must be nonnegative integers");
        }
        design.push(vec![1.0, x as f64]);
        counts.push(count);
        offsets.push(weeks.ln());
    }
    for x in [0, 1] {
        if rates.iter().filter(|r| r.0 == x).all(|r| r.2 == 0.0) {
            return Err("An exposure group with zero total events has no finite log rate");
        }
    }
    let beta = glm(
        &design,
        &counts,
        Family::Poisson {
            log_exposure: &offsets,
        },
    )?;
    out.insert("rate_ratio".into(), beta[1].exp());
    for x in [0, 1] {
        let rate = (beta[0] + beta[1] * x as f64).exp();
        out.insert(format!("x_{x}.rate"), rate);
        for weeks in [10, 20] {
            out.insert(format!("x_{x}.count_{weeks}"), rate * weeks as f64);
        }
    }
    Ok(out)
}

// Draw, x, truth, training response and independent test response.
pub type Curve = (u32, f64, f64, f64, f64);

pub fn bias_variance(fixed: &[[f64; 3]], curve: &[Curve]) -> LabResult<Metrics> {
    let mut out = Metrics::new();
    for (j, name) in ["fixed", "moderate", "unstable"].iter().enumerate() {
        let center = mean(fixed.iter().map(|r| r[j]));
        let variance = mean(fixed.iter().map(|r| (r[j] - center).powi(2)));
        let mse = mean(
            fixed
                .iter()
                .flat_map(|r| [8., 12.].map(|response| (r[j] - response).powi(2))),
        );
        out.insert(format!("{name}.bias2"), (center - 10.).powi(2));
        out.insert(format!("{name}.variance"), variance);
        out.insert(format!("{name}.noise"), 4.);
        out.insert(format!("{name}.mse"), mse);
    }
    let mut draws = BTreeMap::new();
    for row in curve {
        draws.entry(row.0).or_insert_with(Vec::new).push(row);
    }
    if draws.len() < 2 {
        return Err("The gap standard error needs at least two draws");
    }
    let grid: Vec<_> = draws
        .values()
        .next()
        .unwrap()
        .iter()
        .map(|r| (r.1, r.2))
        .collect();
    if draws
        .values()
        .any(|draw| !draw.iter().map(|r| (r.1, r.2)).eq(grid.iter().copied()))
    {
        return Err("Draws must share a fixed grid and truth");
    }
    let center = (0..grid.len())
        .min_by(|&a, &b| grid[a].0.abs().total_cmp(&grid[b].0.abs()))
        .unwrap();
    for (name, degree, penalty) in [
        ("linear", 1, 0.),
        ("quadratic", 2, 0.),
        ("degree8", 8, 0.),
        ("ridge_005", 8, 0.05),
        ("ridge_1", 8, 1.),
    ] {
        let x: Vec<Vec<f64>> = grid
            .iter()
            .map(|(value, _)| (1..=degree).map(|p| value.powi(p)).collect())
            .collect();
        let mut predictions = Vec::new();
        let mut observed = Vec::new();
        let mut gaps = Vec::new();
        for (i, draw) in draws.values().enumerate() {
            let y: Vec<_> = draw.iter().map(|r| r.3).collect();
            let estimates = ridge(&x, &y, &x, penalty)?;
            let test = mean(estimates.iter().zip(draw).map(|(p, r)| (p - r.4).powi(2)));
            let truth = mean(estimates.iter().zip(draw).map(|(p, r)| (p - r.2).powi(2)));
            observed.push(test);
            gaps.push(test - truth - 1.);
            out.insert(
                format!("detail.{name}.draw_{}.center", i + 1),
                estimates[center],
            );
            predictions.push(estimates);
        }
        let mut bias2 = 0.;
        let mut variance = 0.;
        for (j, &(_, truth)) in grid.iter().enumerate() {
            let m = mean(predictions.iter().map(|row| row[j]));
            bias2 += (m - truth).powi(2);
            variance += mean(predictions.iter().map(|row| (row[j] - m).powi(2)));
        }
        bias2 /= grid.len() as f64;
        variance /= grid.len() as f64;
        let gap = mean(gaps.iter().copied());
        let n = gaps.len() as f64;
        let gap_se = (gaps.iter().map(|v| (v - gap).powi(2)).sum::<f64>() / ((n - 1.) * n)).sqrt();
        out.insert(format!("{name}.bias2"), bias2);
        out.insert(format!("{name}.variance"), variance);
        out.insert(format!("{name}.expected"), bias2 + variance + 1.);
        out.insert(format!("{name}.test_mse"), mean(observed.into_iter()));
        out.insert(format!("{name}.gap_se"), gap_se);
        out.insert(format!("{name}.first_center"), predictions[0][center]);
    }
    Ok(out)
}

// Display ID, split, two predictors and response.
pub type Component = (u32, String, f64, f64, f64);

fn principal_components(rows: &[Component]) -> LabResult<Metrics> {
    let train: Vec<_> = rows.iter().filter(|r| r.1 == "train").collect();
    let x = mean(train.iter().map(|r| r.2));
    let y = mean(train.iter().map(|r| r.3));
    // Diagonalize the centered 2 by 2 cross-product matrix analytically.
    let xx = train.iter().map(|r| (r.2 - x).powi(2)).sum::<f64>();
    let yy = train.iter().map(|r| (r.3 - y).powi(2)).sum::<f64>();
    let xy = train.iter().map(|r| (r.2 - x) * (r.3 - y)).sum::<f64>();
    let angle = 0.5 * (2.0 * xy).atan2(xx - yy);
    let (s, c) = angle.sin_cos();
    let fraction = 0.5 * (1. + (xx - yy).hypot(2. * xy) / (xx + yy));
    let mut out = Metrics::new();
    out.insert("pc1.fraction".into(), fraction);
    out.insert("pc1.projector_12".into(), c * s);
    for k in [1, 2] {
        let design = |r: &Component| {
            let (a, b) = (r.2 - x, r.3 - y);
            let mut features = vec![1., a * c + b * s];
            if k == 2 {
                features.push(-a * s + b * c);
            }
            features
        };
        let features: Vec<_> = train.iter().map(|r| design(r)).collect();
        let response: Vec<_> = train.iter().map(|r| r.4).collect();
        let beta = least_squares(&features, &response)?;
        let mut errors = Vec::new();
        for row in rows.iter().filter(|r| r.1 != "train") {
            let estimate = dot(&design(row), &beta);
            out.insert(format!("detail.pcr{k}.row_{}", row.0), estimate);
            errors.push((estimate - row.4).powi(2));
        }
        out.insert(format!("pcr{k}.rmse"), mean(errors.into_iter()).sqrt());
    }
    Ok(out)
}

// Fold, response and columns in their original CSV order.
pub type Sample = (u32, f64, Vec<f64>);

fn screen(rows: &[&Sample]) -> LabResult<Vec<usize>> {
    let p = rows.first().ok_or("Missing screening samples")?.2.len();
    if p < 3 || rows.iter().any(|r| r.2.len() != p) {
        return Err("Expected aligned predictors for each sample");
    }
    let y = mean(rows.iter().map(|r| r.1));
    let yy = rows.iter().map(|r| (r.1 - y).powi(2)).sum::<f64>();
    let mut ranked = Vec::new();
    for j in 0..p {
        let x = mean(rows.iter().map(|r| r.2[j]));
        let xx = rows.iter().map(|r| (r.2[j] - x).powi(2)).sum::<f64>();
        let xy = rows.iter().map(|r| (r.2[j] - x) * (r.1 - y)).sum::<f64>();
        let corr = xy / (xx.sqrt() * yy.sqrt());
        if !corr.is_finite() {
            return Err("Undefined screening correlation");
        }
        ranked.push((j, corr.abs()));
    }
    ranked.sort_by(|a, b| b.1.total_cmp(&a.1));
    Ok(ranked.iter().take(3).map(|r| r.0).collect())
}

pub fn feature_selection(components: &[Component], genes: &[Sample]) -> LabResult<Metrics> {
    let mut out = principal_components(components)?;
    let mut selections = Vec::new();
    let mut errors = [0.0; 3];
    let leaked = screen(&genes.iter().collect::<Vec<_>>())?;
    let folds: BTreeSet<_> = genes.iter().map(|r| r.0).collect();
    for fold in folds {
        let (test, train): (Vec<_>, Vec<_>) = genes.iter().partition(|r| r.0 == fold);
        let chosen = screen(&train)?;
        let response: Vec<_> = train.iter().map(|r| r.1).collect();
        let baseline = mean(response.iter().copied());
        errors[0] += test.iter().map(|r| (r.1 - baseline).powi(2)).sum::<f64>();
        for (j, key, columns) in [(1, "honest", &chosen), (2, "leaked", &leaked)] {
            let design = |r: &Sample| vec![1., r.2[columns[0]], r.2[columns[1]], r.2[columns[2]]];
            let features: Vec<_> = train.iter().map(|r| design(r)).collect();
            let beta = least_squares(&features, &response)?;
            errors[j] += test
                .iter()
                .map(|r| (dot(&design(r), &beta) - r.1).powi(2))
                .sum::<f64>();
            for (rank, col) in columns.iter().enumerate() {
                out.insert(
                    format!("detail.{key}.fold_{fold}.rank_{}", rank + 1),
                    (col + 1) as f64,
                );
            }
        }
        selections.push(chosen.into_iter().collect::<BTreeSet<_>>());
    }
    for (key, sum) in ["baseline", "honest", "leaked"].iter().zip(errors) {
        out.insert(format!("{key}.rmse"), (sum / genes.len() as f64).sqrt());
    }
    let mut overlaps = Vec::new();
    for (i, a) in selections.iter().enumerate() {
        for b in &selections[i + 1..] {
            overlaps.push(a.intersection(b).count() as f64 / a.union(b).count() as f64);
        }
    }
    out.insert("honest.mean_jaccard".into(), mean(overlaps.into_iter()));
    Ok(out)
}

pub type Visit = (String, i32, String, f64);

pub fn partial_pooling(visits: &[Visit]) -> LabResult<Metrics> {
    // Known population mean 10, between-person variance 1 and within-person variance 4.
    let mut out = Metrics::new();
    out.insert("icc".into(), 1. / (1. + 4.));
    for split in ["later", "new"] {
        let people: BTreeSet<_> = visits
            .iter()
            .filter(|r| r.2 == split)
            .map(|r| &r.0)
            .collect();
        if people.is_empty() {
            return Err("Need both later and new validation visits");
        }
        let mut errors: BTreeMap<&str, Vec<Vec<f64>>> = BTreeMap::new();
        for person in people {
            let past: Vec<_> = visits
                .iter()
                .filter(|r| &r.0 == person && r.2 == "past")
                .collect();
            let future: Vec<_> = visits
                .iter()
                .filter(|r| &r.0 == person && r.2 == split)
                .collect();
            let n = past.len();
            if (n > 0) != (split == "later")
                || (n > 0 && past.iter().map(|r| r.1).max() >= future.iter().map(|r| r.1).min())
            {
                return Err("History must precede later visits and exclude new people");
            }
            let weight = n as f64 / (n as f64 + 4.);
            let separate = if n > 0 {
                mean(past.iter().map(|r| r.3))
            } else {
                10.
            };
            let partial = 10. + weight * (separate - 10.);
            out.insert(format!("{person}.weight"), weight);
            out.insert(format!("{person}.prediction"), partial);
            for (key, prediction) in [
                ("pooled", 10.),
                ("partial", partial),
                ("separate", separate),
            ] {
                if n == 0 && key == "separate" {
                    continue;
                }
                let losses: Vec<_> = future.iter().map(|r| (r.3 - prediction).abs()).collect();
                if key == "partial" {
                    for (r, &loss) in future.iter().zip(&losses) {
                        out.insert(
                            format!("detail.{person}.visit_{}.absolute_error", r.1),
                            loss,
                        );
                    }
                }
                errors.entry(key).or_default().push(losses);
            }
        }
        for (key, by_person) in errors {
            out.insert(
                format!("{split}.{key}.row_mae"),
                mean(by_person.iter().flatten().copied()),
            );
            out.insert(
                format!("{split}.{key}.person_mae"),
                mean(by_person.iter().map(|v| mean(v.iter().copied()))),
            );
        }
    }
    Ok(out)
}

// ID, entry, exit, event indicator, binary covariate.
pub type Event = (String, f64, f64, u8, u8);

struct Risk {
    day: f64,
    at_risk: [usize; 2],
    deaths: [usize; 2],
}

struct Efron {
    score: f64,
    information: f64,
    loglik: f64,
    first: f64,
    hazard8: f64,
}

fn efron_terms(groups: &[Risk], beta: f64) -> LabResult<Efron> {
    let mut fit = Efron {
        score: 0.,
        information: 0.,
        loglik: 0.,
        first: 0.,
        hazard8: 0.,
    };
    for (i, g) in groups.iter().enumerate() {
        let deaths = g.deaths[0] + g.deaths[1];
        fit.score += g.deaths[1] as f64;
        let mut term = beta * g.deaths[1] as f64;
        for j in 0..deaths {
            // Remove a fraction of the tied risk weights before the next death.
            let fraction = j as f64 / deaths as f64;
            let w0 = g.at_risk[0] as f64 - fraction * g.deaths[0] as f64;
            let w1 = beta.exp() * (g.at_risk[1] as f64 - fraction * g.deaths[1] as f64);
            let denominator = w0 + w1;
            let p = w1 / denominator;
            fit.score -= p;
            fit.information += p * (1. - p);
            term -= denominator.ln();
            if g.day <= 8.0 {
                fit.hazard8 += 1. / denominator;
            }
        }
        if i == 0 {
            fit.first = term.exp();
        }
        fit.loglik += term;
    }
    if fit.information <= 0.0 || !fit.information.is_finite() {
        return Err("No information for the Cox coefficient");
    }
    Ok(fit)
}

pub fn cox_efron(rows: &[Event]) -> LabResult<Metrics> {
    let mut distinct = HashSet::new();
    let mut days = Vec::new();
    for (id, entry, time, event, x) in rows {
        if !distinct.insert(id)
            || !entry.is_finite()
            || !time.is_finite()
            || entry >= time
            || *event > 1
            || *x > 1
        {
            return Err("Invalid event table");
        }
        if *event == 1 {
            days.push(*time);
        }
    }
    days.sort_by(f64::total_cmp);
    days.dedup();
    if days.is_empty() || days[0] > 8. || rows.iter().all(|r| r.2 < 8.) {
        return Err("Day 8 needs event data and follow-up support");
    }
    let mut out = Metrics::new();
    let mut groups = Vec::new();
    let mut km = 1.0;
    for day in days {
        let mut group = Risk {
            day,
            at_risk: [0; 2],
            deaths: [0; 2],
        };
        for &(_, entry, time, event, x) in rows {
            if entry < day && day <= time {
                group.at_risk[x as usize] += 1;
            }
            if time == day && event == 1 {
                group.deaths[x as usize] += 1;
            }
        }
        let risk = group.at_risk.iter().sum::<usize>();
        let deaths = group.deaths.iter().sum::<usize>();
        km *= 1. - deaths as f64 / risk as f64;
        out.insert(format!("detail.day_{day}.at_risk"), risk as f64);
        out.insert(format!("detail.day_{day}.events"), deaths as f64);
        out.insert(format!("detail.day_{day}.km"), km);
        groups.push(group);
    }
    let null = efron_terms(&groups, 0.)?;
    let mut beta = 0.;
    for _ in 0..50 {
        let fit = efron_terms(&groups, beta)?;
        let step = fit.score / fit.information;
        if step.abs() < 1e-11 {
            let se = 1. / fit.information.sqrt();
            let limit = 1.959963984540054 * se;
            for (name, value) in [
                ("null_first", null.first),
                ("null_loglik", null.loglik),
                ("first", fit.first),
                ("loglik", fit.loglik),
                ("beta", beta),
                ("se", se),
                ("hr", beta.exp()),
                ("hr_low", (beta - limit).exp()),
                ("hr_high", (beta + limit).exp()),
                ("hazard8", fit.hazard8),
                ("s0_day8", (-fit.hazard8).exp()),
                ("s1_day8", (-fit.hazard8 * beta.exp()).exp()),
                ("example_081", 0.81_f64.sqrt()),
                ("example_036", 0.36_f64.sqrt()),
            ] {
                out.insert(name.into(), value);
            }
            return Ok(out);
        }
        beta += step;
    }
    Err("Cox fit did not converge")
}

// Person, synchronized visit wave, grouped fold, row fold, predictors and outcome.
pub type FoldRow = (String, i32, u32, u32, [f64; 3], f64);

fn fold_predictions(train: &[&FoldRow], test: &[&FoldRow], penalty: f64) -> LabResult<Vec<f64>> {
    let x: Vec<_> = train.iter().map(|r| r.4.to_vec()).collect();
    let y: Vec<_> = train.iter().map(|r| r.5).collect();
    let held: Vec<_> = test.iter().map(|r| r.4.to_vec()).collect();
    ridge(&x, &y, &held, penalty)
}

pub fn nested_validation(rows: &[FoldRow]) -> LabResult<Metrics> {
    let unique: HashSet<_> = rows.iter().map(|r| (&r.0, r.1)).collect();
    if unique.len() != rows.len() {
        return Err("Duplicate person and visit");
    }
    let overlap = |fold: fn(&FoldRow) -> u32| {
        rows.iter()
            .filter(|r| {
                rows.iter()
                    .any(|other| r.0 == other.0 && fold(r) != fold(other))
            })
            .count()
    };
    let grouped = overlap(|r| r.2);
    if grouped > 0 {
        return Err("Person crosses grouped folds");
    }
    let last = rows.iter().map(|r| r.1).max().ok_or("Missing visits")?;
    let before = rows
        .iter()
        .map(|r| r.1)
        .filter(|&v| v < last)
        .max()
        .ok_or("Missing earlier wave")?;
    let mut out = Metrics::new();
    out.insert("row_split.overlap_rows".into(), overlap(|r| r.3) as f64);
    out.insert("group_split.overlap_rows".into(), grouped as f64);
    out.insert("temporal.last_training_wave".into(), before as f64);
    out.insert("temporal.test_wave".into(), last as f64);

    let folds: BTreeSet<_> = rows.iter().map(|r| r.2).collect();
    if folds.len() < 3 {
        return Err("Nested validation needs at least three folds");
    }
    let mut paired = Vec::new();
    for &outer in &folds {
        let (test, train): (Vec<_>, Vec<_>) = rows.iter().partition(|r| r.2 == outer);
        let mut best = f64::INFINITY;
        let mut chosen = 0.;
        for penalty in [10., 1., 0.1, 0.001] {
            let mut errors = Vec::new();
            for &inner in folds.iter().filter(|&&f| f != outer) {
                let (valid, fit): (Vec<_>, Vec<_>) =
                    train.iter().copied().partition(|r| r.2 == inner);
                let predictions = fold_predictions(&fit, &valid, penalty)?;
                errors.extend(valid.iter().zip(predictions).map(|(r, p)| (p - r.5).abs()));
            }
            let mae = mean(errors.into_iter());
            out.insert(
                format!("detail.fold_{outer}.lambda_{penalty}.inner_mae"),
                mae,
            );
            if mae < best {
                best = mae;
                chosen = penalty;
            }
        }
        out.insert(format!("fold_{outer}.lambda"), chosen);
        out.insert(format!("fold_{outer}.inner_mae"), best);
        let predictions = fold_predictions(&train, &test, chosen)?;
        let baseline = mean(train.iter().map(|r| r.5));
        let mut errors = Vec::new();
        for (row, estimate) in test.iter().zip(predictions) {
            let key = format!("detail.{}.visit_{}", row.0, row.1);
            let err = estimate - row.5;
            let reference = baseline - row.5;
            out.insert(format!("{key}.ridge"), estimate);
            out.insert(format!("{key}.ridge_error"), err);
            out.insert(format!("{key}.baseline_error"), reference);
            errors.push(err.abs());
            paired.push((err.abs(), reference.abs()));
        }
        out.insert(format!("fold_{outer}.outer_mae"), mean(errors.into_iter()));
    }
    out.insert("ridge.mae".into(), mean(paired.iter().map(|r| r.0)));
    out.insert("baseline.mae".into(), mean(paired.iter().map(|r| r.1)));
    out.insert(
        "paired_change".into(),
        mean(paired.iter().map(|r| r.0 - r.1)),
    );
    Ok(out)
}

// Site, assigned probability and binary outcome.
pub type Probability = (String, f64, u8);

pub fn calibration(rows: &[Probability]) -> LabResult<Metrics> {
    if rows.iter().any(|r| !(0.0 < r.1 && r.1 < 1.0))
        || rows.iter().map(|r| r.2).collect::<BTreeSet<_>>() != BTreeSet::from([0, 1])
    {
        return Err("Log-odds and AUC require interior probabilities and both binary classes");
    }
    let mut out = Metrics::new();
    let y: Vec<_> = rows.iter().map(|r| r.2 as f64).collect();
    out.insert("prevalence".into(), mean(y.iter().copied()));
    for name in ["original", "sharpened"] {
        let score: Vec<_> = rows
            .iter()
            .map(|r| {
                let p = r.1;
                if name == "original" {
                    p
                } else {
                    p.powi(2) / (p.powi(2) + (1. - p).powi(2))
                }
            })
            .collect();
        let positive: Vec<_> = score
            .iter()
            .zip(&y)
            .filter(|(_, a)| **a == 1.)
            .map(|(&p, _)| p)
            .collect();
        let negative: Vec<_> = score
            .iter()
            .zip(&y)
            .filter(|(_, a)| **a == 0.)
            .map(|(&p, _)| p)
            .collect();
        let mut wins = 0.;
        for p in &positive {
            for q in &negative {
                if p > q {
                    wins += 1.;
                } else if p == q {
                    wins += 0.5;
                }
            }
        }
        out.insert(
            format!("{name}.auc"),
            wins / (positive.len() * negative.len()) as f64,
        );
        out.insert(
            format!("{name}.brier"),
            mean(score.iter().zip(&y).map(|(p, a)| (p - a).powi(2))),
        );
        let loss = mean(
            score
                .iter()
                .zip(&y)
                .map(|(p, a)| -(a * p.ln() + (1. - a) * (-p).ln_1p())),
        );
        out.insert(format!("{name}.log_loss"), loss);
        let design: Vec<_> = score
            .iter()
            .map(|p| vec![1., (p / (1. - p)).ln()])
            .collect();
        let beta = glm(
            &design,
            &y,
            Family::Binomial {
                trials: &vec![1.; rows.len()],
            },
        )?;
        out.insert(format!("{name}.calibration_intercept"), beta[0]);
        out.insert(format!("{name}.calibration_slope"), beta[1]);
        for (label, actual, decision) in [
            ("tp", 1., true),
            ("fp", 0., true),
            ("tn", 0., false),
            ("fn", 1., false),
        ] {
            let count = score
                .iter()
                .zip(&y)
                .filter(|(p, a)| **a == actual && (**p >= 0.5) == decision)
                .count();
            out.insert(format!("{name}.{label}"), count as f64);
        }
        let mut bins = score.clone();
        bins.sort_by(f64::total_cmp);
        bins.dedup();
        for (i, forecast) in bins.into_iter().enumerate() {
            let key = format!("{name}.bin_{}", i + 1);
            let observed: Vec<_> = score
                .iter()
                .zip(&y)
                .filter(|(p, _)| **p == forecast)
                .map(|(_, a)| *a)
                .collect();
            out.insert(format!("{key}.forecast"), forecast);
            out.insert(format!("{key}.observed"), mean(observed.iter().copied()));
            out.insert(format!("detail.{key}.n"), observed.len() as f64);
        }
        let sites: BTreeSet<_> = rows.iter().map(|r| &r.0).collect();
        for site in sites {
            let indices: Vec<_> = (0..rows.len()).filter(|&i| &rows[i].0 == site).collect();
            out.insert(
                format!("{name}.{site}.brier"),
                mean(indices.iter().map(|&i| (score[i] - y[i]).powi(2))),
            );
            out.insert(format!("detail.{name}.{site}.n"), indices.len() as f64);
            out.insert(
                format!("detail.{name}.{site}.events"),
                indices.iter().map(|&i| y[i]).sum(),
            );
        }
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calendar_and_line() {
        assert_eq!(
            day_index("2012-03-01").unwrap() - day_index("2012-02-28").unwrap(),
            2
        );
        assert!(day_index("2011-02-29").is_err());
        let fit = line_intervals(&[(1., 2.), (2., 2.), (3., 5.)]).unwrap();
        assert!((fit["base.slope"] - 1.5).abs() < 1e-12);
        assert!((fit["base.individual_width"] - 2. * fit["base.mean_width"]).abs() < 1e-12);
    }

    #[test]
    fn distinguish_zero_cells_from_separation() {
        let odds = [
            (0, 0, 0., 10.),
            (0, 1, 10., 10.),
            (1, 0, 10., 10.),
            (1, 1, 0., 10.),
        ];
        let rates = [(0, 10., 0.), (0, 20., 11.), (1, 10., 10.)];
        let fit = odds_and_rates(&odds, &rates).unwrap();
        assert!((fit["odds_ratio"] - 1.).abs() < 1e-12);
        assert!((fit["rate_ratio"] - 30. / 11.).abs() < 1e-12);
        let mut separated = odds;
        separated[2].2 = 0.;
        separated[3].2 = 10.;
        assert!(odds_and_rates(&separated, &rates).is_err());
        assert!(odds_and_rates(&odds, &[(0, 10., 0.), (1, 10., 1.)]).is_err());
    }

    #[test]
    fn tied_deaths_and_delayed_entry() {
        let mut events = vec![
            ("A".into(), 0., 3., 1, 0),
            ("B".into(), 0., 3., 1, 1),
            ("C".into(), 0., 3., 0, 1),
            ("D".into(), 0., 8., 1, 0),
            ("E".into(), 3., 9., 0, 1),
        ];
        let fit = cox_efron(&events).unwrap();
        assert_eq!(fit["detail.day_3.at_risk"], 4.);
        assert_eq!(fit["detail.day_3.km"], 0.5);
        assert!((fit["null_first"] - 1. / 12.).abs() < 1e-12);
        events[4].1 = 2.;
        assert_eq!(cox_efron(&events).unwrap()["detail.day_3.at_risk"], 5.);
        events[0].3 = 2;
        assert!(cox_efron(&events).is_err());
    }

    #[test]
    fn grouping_and_calibration_guards() {
        let rows = [
            ("A".into(), 1, 1, 2, [1., 2., 3.], 4.),
            ("A".into(), 2, 2, 1, [1., 3., 4.], 5.),
        ];
        assert_eq!(
            nested_validation(&rows),
            Err("Person crosses grouped folds")
        );
        assert!(calibration(&[("East".into(), 1., 1), ("West".into(), 0.5, 0)]).is_err());
        assert!(feature_selection(&[], &[]).is_err());
    }
}
