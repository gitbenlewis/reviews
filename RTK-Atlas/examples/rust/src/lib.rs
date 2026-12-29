//! Both directions use the same overlap but different eligible specimens.

pub fn conditional_counts(rows: &[(u64, u64, u64)]) -> Vec<(u64, u64, u64)> {
    rows.iter()
        .map(|&(both, variant_only, amplified_only)| {
            (both, both + variant_only, both + amplified_only)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn group_specific_denominators() {
        let counts = conditional_counts(&[(6, 23, 116), (6, 23, 112), (0, 5, 0)]);
        assert_eq!(counts, [(6, 29, 122), (6, 29, 118), (0, 5, 0)]);
    }
}
