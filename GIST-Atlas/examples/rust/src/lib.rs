//! Count what was eligible in each group. A zero denominator has no percentage.
pub type Fraction = (u64, u64, Option<f64>);
type Check<T> = Result<T, &'static str>;

fn fraction(n: u64, total: u64) -> Check<Fraction> {
    if n > total {
        return Err("Numerator exceeds the eligible group");
    }
    let percent = if total == 0 {
        None
    } else {
        Some(100.0 * n as f64 / total as f64)
    };
    Ok((n, total, percent))
}

pub fn specimens(rows: &[(u64, u64, u64, u64)]) -> Check<Vec<(Fraction, Fraction)>> {
    rows.iter()
        .map(|&(tumors, tested, people, eligible)| {
            Ok((fraction(tumors, tested)?, fraction(people, eligible)?))
        })
        .collect()
}

pub fn copy_loss(rows: &[(u64, u64, u64, u64)]) -> Check<Vec<(Fraction, Fraction)>> {
    rows.iter()
        .map(|&(deep, fractional, portal, paired)| {
            let grouped = deep + fractional;
            if grouped != portal {
                return Err("Recheck the source and portal loss codes");
            }
            Ok((fraction(deep, paired)?, fraction(grouped, paired)?))
        })
        .collect()
}

pub fn either_gene(rows: &[(u64, u64, u64, u64, u64)]) -> Check<Vec<Fraction>> {
    rows.iter()
        .map(|&(kit_only, pdgfra_only, both, neither, tested)| {
            let either = kit_only + pdgfra_only + both;
            if either + neither != tested {
                return Err("Check set membership");
            }
            fraction(either, tested)
        })
        .collect()
}

pub fn plasma(kit: u64, analyzed: u64, detectable: u64, randomized: u64) -> Check<Vec<Fraction>> {
    let unavailable = randomized
        .checked_sub(analyzed)
        .ok_or("Analyzed exceeds randomized")?;
    Ok(vec![
        fraction(kit, analyzed)?,
        fraction(kit, detectable)?,
        fraction(kit, randomized)?,
        fraction(unavailable, randomized)?,
    ])
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn distinct_denominators() {
        let rows = specimens(&[(41, 42, 22, 23), (0, 0, 0, 1)]).unwrap();
        assert_eq!(rows[0].0 .1, 42);
        assert_eq!(rows[0].1 .1, 23);
        assert_eq!(rows[1].0 .2, None);
        assert_eq!(rows[1].1 .2, Some(0.0));
        let flow = plasma(213, 362, 280, 453).unwrap();
        assert_eq!(flow[3].0, 91);
        assert!((flow[2].2.unwrap() - 47.019867549668874).abs() < 1e-12);
    }
    #[test]
    fn codes_and_partitions() {
        let (source, portal) = copy_loss(&[(9, 6, 15, 469)]).unwrap()[0];
        assert_eq!((source.0, portal.0), (9, 15));
        assert!(copy_loss(&[(9, 6, 14, 469)]).is_err());
        assert_eq!(either_gene(&[(351, 50, 2, 66, 469)]).unwrap()[0].0, 403);
        assert!(either_gene(&[(351, 50, 2, 64, 469)]).is_err());
    }
}
