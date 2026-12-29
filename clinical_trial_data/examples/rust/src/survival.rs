use crate::{dates::*, table::*};
use std::collections::BTreeMap;

pub struct Observation {
    pub time: i32,
    pub event: bool,
    pub experimental: bool,
}

pub fn observed(r: &Row) -> Result<Observation> {
    let time = integer(r, "AVAL")?;
    if time <= 0 {
        return Err("Expected a positive time in days".into());
    }
    let event = match r["CNSR"].as_str() {
        "0" => true,
        "1" => false,
        _ => return Err("CNSR must be 0 for an event or 1 for a censor".into()),
    };
    let experimental = match r["TRT01P"].as_str() {
        "Control" => false,
        "Experimental" => true,
        _ => return Err("Missing or unexpected planned arm".into()),
    };
    Ok(Observation {
        time,
        event,
        experimental,
    })
}
pub fn os_by_arm(tte: &[Row]) -> Result<BTreeMap<&str, Vec<Observation>>> {
    let os = tte
        .iter()
        .filter(|r| r["PARAMCD"] == "OS" && r["ITTFL"] == "Y");
    let mut groups = BTreeMap::new();
    for r in index(os, &["USUBJID"])?.into_values() {
        groups
            .entry(r["TRT01P"].as_str())
            .or_insert_with(Vec::new)
            .push(observed(r)?);
    }
    Ok(groups)
}
pub struct Step {
    pub time: i32,
    pub risk: usize,
    pub events: usize,
    pub censored: usize,
    pub survival: f64,
    pub bounds: (f64, f64),
}
pub fn km(rows: &[Observation]) -> Vec<Step> {
    let mut times = BTreeMap::new();
    for row in rows {
        let (events, censored) = times.entry(row.time).or_insert((0, 0));
        if row.event {
            *events += 1;
        } else {
            *censored += 1;
        }
    }
    let mut risk = rows.len();
    let (mut survival, mut greenwood) = (1.0, 0.0);
    let mut curve = Vec::new();
    for (time, (events, censored)) in times {
        // Someone censored today is still at risk for today's events.
        survival *= 1.0 - events as f64 / risk as f64;
        if events > 0 && risk > events {
            greenwood += events as f64 / (risk * (risk - events)) as f64;
        }
        let bounds = if survival > 0.0 && survival < 1.0 {
            let eta = (-survival.ln()).ln();
            let margin = 1.959963984540054 * greenwood.sqrt() / survival.ln().abs();
            ((-(eta + margin).exp()).exp(), (-(eta - margin).exp()).exp())
        } else {
            (survival, survival)
        };
        curve.push(Step {
            time,
            risk,
            events,
            censored,
            survival,
            bounds,
        });
        risk -= events + censored;
    }
    curve
}
pub fn median(steps: &[Step]) -> Option<i32> {
    steps
        .iter()
        .find(|s| s.survival <= 0.5 + 1e-14)
        .map(|s| s.time)
}
pub fn at_horizon(steps: &[Step], day: i32) -> Option<f64> {
    if steps.last()?.time < day {
        return None;
    }
    Some(
        steps
            .iter()
            .rev()
            .find(|s| s.time <= day)
            .map_or(1.0, |s| s.survival),
    )
}

pub struct Evidence<'a> {
    pub when: i32,
    pub domain: &'static str,
    pub field: &'static str,
    pub seq: &'a str,
}
type Alive<'a> = (BTreeMap<&'a str, Evidence<'a>>, BTreeMap<&'a str, i32>);

/// Stable source order resolves equal dates. A non-numeric assay or NE response supplies no evidence.
pub fn last_alive<'a>(
    t: &'a Tables,
    lb: &'a [Row],
    starts: &BTreeMap<&str, i32>,
    cut: i32,
    positive_ex: bool,
) -> Result<Alive<'a>> {
    let mut last = BTreeMap::new();
    let mut contact = BTreeMap::new();
    for (domain, field, seq) in [
        ("DS", "DSSTDTC", "DSSEQ"),
        ("SS", "SSDTC", "SSSEQ"),
        ("LB", "LBDTC", "LBSEQ"),
        ("VS", "VSDTC", "VSSEQ"),
        ("EX", "EXSTDTC", "EXSEQ"),
        ("EX", "EXENDTC", "EXSEQ"),
        ("PR", "PRSTDTC", "PRSEQ"),
        ("CM", "CMSTDTC", "CMSEQ"),
        ("RS", "RSDTC", "RSSEQ"),
    ] {
        let rows = if domain == "LB" { lb } else { &t[domain] };
        for r in rows {
            let id = r["USUBJID"].as_str();
            let Some(&start) = starts.get(id) else {
                continue;
            };
            let eligible = match domain {
                "DS" => r["DSDECOD"] == "RANDOMIZED",
                "SS" => r["SSSTRESC"] == "ALIVE",
                "LB" => number(r, "LBSTRESN")?.is_some(),
                "VS" => number(r, "VSSTRESN")?.is_some(),
                "EX" if positive_ex => value(r, "EXDOSE")? > 0.0,
                "RS" => !matches!(r["RSSTRESC"].as_str(), "" | "NE"),
                _ => true,
            };
            if !eligible {
                continue;
            }
            let Some(when) = optional_day(&r[field])? else {
                continue;
            };
            if !(start..=cut).contains(&when) {
                continue;
            }
            if domain == "DS" || domain == "SS" {
                let c = contact.entry(id).or_insert(start);
                *c = (*c).max(when);
            }
            if last.get(id).is_none_or(|e: &Evidence| e.when < when) {
                last.insert(
                    id,
                    Evidence {
                        when,
                        domain,
                        field,
                        seq: &r[seq],
                    },
                );
            }
        }
    }
    Ok((last, contact))
}

// Upper-tail probability for one degree of freedom, as in the course's stats.js.
fn chi_tail(chi: f64) -> f64 {
    let t = chi / 2.0;
    if t <= 0.0 {
        return 1.0;
    }
    let f = (-t + 0.5 * t.ln() - 0.5 * std::f64::consts::PI.ln()).exp();
    if t < 1.5 {
        let (mut term, mut sum) = (2.0, 2.0);
        for i in 1..200 {
            term *= t / (0.5 + i as f64);
            sum += term;
            if term < 1e-16 * sum {
                break;
            }
        }
        return (1.0 - f * sum).max(0.0);
    }
    let mut b = t + 0.5;
    let (mut c, mut d, mut h) = (1e100, 1.0 / b, 1.0 / b);
    for i in 1..=200 {
        let a = -(i as f64) * (i as f64 - 0.5);
        b += 2.0;
        d = 1.0 / (a * d + b);
        c = b + a / c;
        let step = d * c;
        h *= step;
        if (step - 1.0).abs() < 2e-15 {
            break;
        }
    }
    f * h
}

pub fn compare_arms(rows: &[Observation], out: &mut Report) {
    let mut risk = [0usize; 2];
    let mut times = BTreeMap::new();
    for r in rows {
        let arm = usize::from(r.experimental);
        risk[arm] += 1;
        let (leaving, events) = times.entry(r.time).or_insert(([0usize; 2], [0usize; 2]));
        leaving[arm] += 1;
        events[arm] += usize::from(r.event);
    }
    let mut event_sets = Vec::new();
    let (mut score, mut variance) = (0.0, 0.0);
    for (leaving, events) in times.into_values() {
        let (n0, n1) = (risk[0] as f64, risk[1] as f64);
        let n = n0 + n1;
        let d = (events[0] + events[1]) as f64;
        if d > 0.0 {
            event_sets.push((n0, n1, d, events[1] as f64));
            score += events[1] as f64 - d * n1 / n;
            if n > 1.0 {
                variance += d * n1 * n0 * (n - d) / (n * n * (n - 1.0));
            }
        }
        risk[0] -= leaving[0];
        risk[1] -= leaving[1];
    }
    let chi = if variance > 0.0 {
        Some(score * score / variance)
    } else {
        None
    };
    out.numeric("Log-rank", "chi-square", chi, "1 df", 8);
    out.numeric("Log-rank", "p", chi.map(chi_tail), "probability", 8);

    // Unadjusted Cox model. The same risk set contributes once per tied event (Breslow).
    let mut beta: f64 = 0.0;
    let mut fit = None;
    if event_sets.iter().any(|&(a, _, _, d1)| a > 0.0 && d1 > 0.0)
        && event_sets.iter().any(|&(_, b, d, d1)| b > 0.0 && d > d1)
    {
        for _ in 0..80 {
            let (mut u, mut info) = (0.0, 0.0);
            for &(n0, n1, d, d1) in &event_sets {
                let weight = n1 * beta.exp();
                let q = weight / (n0 + weight);
                u += d1 - d * q;
                info += d * q * (1.0 - q);
            }
            if info <= 1e-12 {
                break;
            }
            let delta = u / info;
            if delta.abs() < 1e-11 {
                fit = Some((beta, 1.0 / info.sqrt()));
                break;
            }
            beta += delta.clamp(-3.0, 3.0);
        }
    }
    let group = "Experimental vs Control";
    out.numeric(group, "beta", fit.map(|v| v.0), "log HR", 8);
    out.numeric(group, "standard error", fit.map(|v| v.1), "log HR", 8);
    for (field, z) in [
        ("HR", 0.0),
        ("lower 95%", -1.959963984540054),
        ("upper 95%", 1.959963984540054),
    ] {
        out.numeric(
            group,
            field,
            fit.map(|(b, se)| (b + z * se).exp()),
            "ratio",
            8,
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn tied_censor_and_unsupported_horizon() {
        let rows = [
            (2, true),
            (2, false),
            (4, true),
            (6, false),
            (7, true),
            (8, false),
        ]
        .map(|(time, event)| Observation {
            time,
            event,
            experimental: false,
        });
        let steps = km(&rows);
        assert_eq!(steps[0].risk, 6);
        assert_eq!(steps[0].censored, 1);
        assert_eq!(at_horizon(&steps, 7), Some(0.3125));
        assert_eq!(at_horizon(&steps, 9), None);
        assert_eq!(median(&steps), Some(7));
        let mut report = Report::new("Model");
        compare_arms(&rows, &mut report);
        assert!(report.rows.iter().all(|r| r.3.is_none()));
        assert!((chi_tail(3.841458820694124) - 0.05).abs() < 1e-12);
    }
}
