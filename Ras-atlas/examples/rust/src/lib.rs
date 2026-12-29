//! Nine synthetic calculations. None of the inputs are clinical observations.
use std::collections::{BTreeMap, BTreeSet};
type Check<T> = Result<T, &'static str>;

fn amino_acid(codon: &str) -> Check<&'static str> {
    match codon {
        "GGT" => Ok("Gly"),
        "TGT" => Ok("Cys"),
        "GAT" => Ok("Asp"),
        "CAA" | "CAG" => Ok("Gln"),
        "CGA" | "CGG" => Ok("Arg"),
        _ => Err("Codon outside the teaching dictionary"),
    }
}

pub fn annotate(position: usize, codon: &str, reference: char, alternate: char) -> Check<String> {
    let index = position
        .checked_sub(1)
        .ok_or("Coding positions start at 1")?;
    let offset = index % 3;
    let from = amino_acid(codon)?;
    if codon.chars().nth(offset) != Some(reference) {
        return Err("Coding base disagrees with the supplied reference codon");
    }
    let mut changed = codon.to_owned();
    changed.replace_range(offset..offset + 1, &alternate.to_string());
    Ok(format!(
        "p.({from}{}{})",
        index / 3 + 1,
        amino_acid(&changed)?
    ))
}

pub fn mixture(
    alternate: u64,
    total: u64,
    purity: f64,
    tumor_copies: u64,
    mutant_copies: u64,
) -> Check<(f64, f64, bool)> {
    if total == 0 || purity <= 0.0 || mutant_copies == 0 {
        return Err("Use positive depth, purity and mutant copies");
    }
    let vaf = alternate as f64 / total as f64;
    let copies = purity * tumor_copies as f64 + 2.0 * (1.0 - purity);
    let estimate = vaf * copies / (purity * mutant_copies as f64);
    Ok((vaf, estimate, estimate > 1.0))
}

pub fn overlap(a: f64, b: f64) -> (f64, f64) {
    ((a + b - 1.0).max(0.0), a.min(b))
}

pub fn dependencies(models: &[(String, String, f64)]) -> Check<Vec<(String, usize, usize, f64)>> {
    let lineages: BTreeSet<_> = models
        .iter()
        .map(|(lineage, _, _)| lineage.as_str())
        .collect();
    let mut results = Vec::new();
    for group in std::iter::once("pooled").chain(lineages) {
        let mean = |label: &str| {
            let values: Vec<_> = models
                .iter()
                .filter(|(lineage, kind, _)| {
                    (group == "pooled" || group == lineage) && label == kind
                })
                .map(|(_, _, effect)| *effect)
                .collect();
            if values.is_empty() {
                return Err("Both hotspot and reference groups are needed");
            }
            Ok((
                values.len(),
                values.iter().sum::<f64>() / values.len() as f64,
            ))
        };
        let (n_hot, hot) = mean("hotspot")?;
        let (n_ref, reference) = mean("reference")?;
        results.push((group.to_owned(), n_hot, n_ref, hot - reference));
    }
    Ok(results)
}

pub fn screen(guides: &[(String, u64, u64)]) -> Check<Vec<f64>> {
    let mut ratios = Vec::new();
    let mut controls = Vec::new();
    for (target, start, end) in guides {
        if *start == 0 || *end == 0 {
            return Err("Guide read counts must be positive");
        }
        let change = (*end as f64 / *start as f64).log2();
        ratios.push(change);
        if target == "control" {
            controls.push(change);
        }
    }
    if controls.is_empty() {
        return Err("Include a control guide");
    }
    controls.sort_by(f64::total_cmp);
    let n = controls.len();
    let median = (controls[(n - 1) / 2] + controls[n / 2]) / 2.0;
    Ok(ratios.into_iter().map(|x| x - median).collect())
}

pub fn rna(before: u64, before_library: u64, after: u64, after_library: u64) -> Check<f64> {
    if [before, before_library, after, after_library].contains(&0) {
        return Err("Use positive RNA counts and library sizes");
    }
    let start = before as f64 / before_library as f64;
    let end = after as f64 / after_library as f64;
    Ok((end / start).log2())
}

pub fn phospho(signals: &[(String, f64, f64)]) -> Check<Vec<f64>> {
    let mut ratios = Vec::new();
    let mut baseline = None;
    for (hour, phospho, protein) in signals {
        if *protein == 0.0 {
            return Err("Missing protein denominator");
        }
        let ratio = phospho / protein;
        ratios.push(ratio);
        if hour == "0" {
            baseline = Some(ratio);
        }
    }
    let start = baseline
        .filter(|&x| x != 0.0)
        .ok_or("Include a nonzero ratio at hour 0")?;
    Ok(ratios.into_iter().map(|x| x / start).collect())
}

pub fn donor_rates(cells: &[(String, u64, u64)]) -> Check<Vec<(String, f64)>> {
    let mut donors = BTreeMap::new();
    let (mut pooled, mut total) = (0, 0);
    for (donor, gene, library) in cells {
        let counts = donors.entry(donor).or_insert((0u64, 0u64));
        counts.0 += gene;
        counts.1 += library;
        pooled += gene;
        total += library;
    }
    if donors.is_empty() {
        return Err("Include epithelial cells");
    }
    let mut rates = Vec::new();
    for (donor, (gene, library)) in donors {
        if library == 0 {
            return Err("A donor has no informative counts");
        }
        rates.push((donor.clone(), 1e6 * gene as f64 / library as f64));
    }
    let mean = rates.iter().map(|(_, x)| x).sum::<f64>() / rates.len() as f64;
    rates.push(("pooled".into(), 1e6 * pooled as f64 / total as f64));
    rates.push(("equal_donor_weight".into(), mean));
    Ok(rates)
}

pub fn plasma(draws: &[(String, u64, u64)]) -> Check<Vec<(f64, f64)>> {
    if draws.iter().any(|x| x.2 == 0) {
        return Err("Each draw needs informative molecules");
    }
    let (_, k, n) = draws
        .iter()
        .find(|x| x.0 == "baseline")
        .ok_or("Include the baseline draw")?;
    let baseline = *k as f64 / *n as f64;
    Ok(draws
        .iter()
        .map(|(_, count, size)| {
            (
                *count as f64 / *size as f64,
                (1.0 - baseline).powf(*size as f64),
            )
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn codon_and_copy_state() {
        assert_eq!(annotate(34, "GGT", 'G', 'T').unwrap(), "p.(Gly12Cys)");
        assert_eq!(annotate(182, "CAG", 'A', 'G').unwrap(), "p.(Gln61Arg)");
        assert!(annotate(34, "GGT", 'C', 'T').is_err());
        let (_, ccf, flag) = mixture(24, 100, 0.6, 3, 1).unwrap();
        assert!(flag && (ccf - 1.04).abs() < 1e-14);
        assert!(!mixture(24, 100, 0.48, 2, 1).unwrap().2);
        assert_eq!(overlap(0.3, 0.4), (0.0, 0.3));
    }
    #[test]
    fn normalized_signals() {
        let guides = [
            ("control".into(), 10, 10),
            ("control".into(), 10, 40),
            ("other".into(), 10, 5),
        ];
        assert_eq!(screen(&guides).unwrap(), [-1.0, 1.0, -2.0]);
        assert_eq!(rna(160, 1000000, 160, 2000000).unwrap(), -1.0);
        assert_eq!(
            phospho(&[("24".into(), 20.0, 50.0), ("0".into(), 40.0, 100.0)]).unwrap(),
            [1.0, 1.0]
        );
    }
    #[test]
    fn pooling_and_sampling() {
        let cells = [
            ("A".into(), 12, 1000),
            ("A".into(), 24, 2000),
            ("B".into(), 2, 1000),
        ];
        let rates = donor_rates(&cells).unwrap();
        assert_eq!(rates[2].1, 9500.0);
        assert_eq!(rates[3].1, 7000.0);
        let later = plasma(&[("baseline".into(), 10, 1000), ("later".into(), 0, 100)]).unwrap()[1];
        assert_eq!(later.0, 0.0);
        assert!((later.1 - 0.3660323412732292).abs() < 1e-14);
        let models = [
            ("A".into(), "hotspot".into(), -0.1),
            ("A".into(), "reference".into(), -0.3),
        ];
        assert!((dependencies(&models).unwrap()[1].3 - 0.2).abs() < 1e-14);
    }
}
