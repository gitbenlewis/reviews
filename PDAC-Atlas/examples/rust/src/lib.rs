//! A missing count pair differs from an observed count of zero or an empty group.
pub type Measure = (&'static str, Option<(i64, i64, Option<f64>)>);
pub type Measures = Vec<Measure>;
type Check<T> = Result<T, &'static str>;

fn fraction(label: &'static str, n: i64, total: i64) -> Check<Measure> {
    if n < 0 || n > total {
        return Err("Invalid component count");
    }
    let percent = if total > 0 {
        Some(100.0 * n as f64 / total as f64)
    } else {
        None
    };
    Ok((label, Some((n, total, percent))))
}

pub fn assignments(
    [calls, labeled, shared, tested, with_label, flagged, multiple]: [i64; 7],
) -> Check<Measures> {
    let call_only = calls - shared;
    let label_only = labeled - shared;
    Ok(vec![
        fraction("call", calls, tested)?,
        fraction("annotation", labeled, with_label)?,
        fraction("call_only_among_calls", call_only, calls)?,
        fraction("label_only_among_labeled", label_only, labeled)?,
        fraction("flagged_among_label_only", flagged, label_only)?,
        fraction("multiple_unlabeled_among_call_only", multiple, call_only)?,
    ])
}

pub fn conditional(
    [detected, tested, both, gene_only, partner_only, neither, joint]: [i64; 7],
) -> Check<Measures> {
    if both + gene_only + partner_only + neither != joint {
        return Err("The joint table does not partition tested tumors");
    }
    Ok(vec![
        fraction("sequence", detected, tested)?,
        fraction("joint", both, joint)?,
        fraction("partner_given_gene", both, gene_only + both)?,
    ])
}

pub fn dosage(
    [eligible, unavailable, baseline, higher, gained, tested]: [i64; 6],
) -> Check<Measures> {
    let known = eligible - unavailable;
    if baseline + higher != known {
        return Err("Review missing dosage categories");
    }
    Ok(vec![
        fraction("higher_dosage", higher, known)?,
        fraction("gain_after_selection", gained, tested)?,
    ])
}

pub fn published(counts: Option<[i64; 2]>) -> Check<Measures> {
    let result = match counts {
        None => ("reported_percent_only", None),
        Some([n, total]) => fraction("published_fraction", n, total)?,
    };
    Ok(vec![result])
}

pub fn mixture([tumor_pct, carrier_pct, mutant_copies, total_copies]: [i64; 4]) -> Check<Measures> {
    // Model 10,000 cells. Background cells each supply two copies.
    let tumor_cells = 100 * tumor_pct;
    let carriers = tumor_cells * carrier_pct / 100;
    let mutant = carriers * mutant_copies;
    let total = tumor_cells * total_copies + (10000 - tumor_cells) * 2;
    Ok(vec![fraction("expected_variant_fraction", mutant, total)?])
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn observed_empty_and_unreported() {
        let rows = conditional([0, 345, 0, 0, 100, 245, 345]).unwrap();
        assert_eq!(rows[0].1, Some((0, 345, Some(0.0))));
        assert_eq!(rows[2].1, Some((0, 0, None)));
        assert_eq!(published(None).unwrap()[0].1, None);
        assert!(conditional([0, 345, 0, 0, 100, 244, 345]).is_err());
    }
    #[test]
    fn separate_populations() {
        let results = assignments([889, 892, 883, 2336, 2194, 9, 6]).unwrap();
        assert_eq!(results[2].1.unwrap().0, 6);
        assert_eq!(results[3].1.unwrap().0, 9);
        assert!(dosage([223, 8, 120, 95, 90, 200]).is_ok());
        assert!(dosage([223, 0, 120, 95, 90, 200]).is_err());
        assert_eq!(mixture([12, 100, 1, 2]), mixture([60, 20, 1, 2]));
        assert_eq!(
            mixture([12, 100, 1, 2]).unwrap()[0].1,
            Some((1200, 20000, Some(6.0)))
        );
    }
}
