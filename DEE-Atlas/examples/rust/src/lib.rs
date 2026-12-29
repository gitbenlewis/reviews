//! Apply the operation in calculations.csv to its ordered inputs from facts.csv.

pub fn calculate(op: &str, values: &[f64]) -> Result<f64, &'static str> {
    let percent = |n: f64, d: f64| {
        if d == 0.0 {
            Err("A percentage needs a nonzero denominator")
        } else {
            Ok(100.0 * n / d)
        }
    };
    match (op, values) {
        ("pct", &[n, total]) => percent(n, total),
        ("sum", [_, _, ..]) => Ok(values.iter().sum()),
        ("share", &[n, b, c]) => percent(n, n + b + c),
        ("diff", &[a, b]) => Ok(a - b),
        ("change", &[before, after]) => percent(before - after, before),
        ("gap", &[a, n, b, m]) if n != 0.0 && m != 0.0 => Ok(100.0 * (a / n - b / m)),
        ("remaining", &[total, a, b]) => Ok(total - a - b),
        ("coverage", &[a, b, c, d]) => Ok(a + b - c - d),
        ("both", &[total, a, b]) => {
            if total != a || total != b {
                return Err("Marginals alone do not identify the overlap");
            }
            Ok(total)
        }
        _ => Err("Check the calculation operation and its required inputs"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn directions_and_denominators() {
        let gap = calculate("gap", &[133.0, 186.0, 108.0, 191.0]).unwrap();
        assert!((gap - 100.0 * 5315.0 / 35526.0).abs() < 1e-12);
        assert!((calculate("diff", &[72.7, 73.9]).unwrap() + 1.2).abs() < 1e-12);
        assert_eq!(
            calculate("coverage", &[181.0, 181.0, 180.0, 178.0]),
            Ok(4.0)
        );
        assert_eq!(calculate("remaining", &[377.0, 181.0, 181.0]), Ok(15.0));
        assert_eq!(calculate("sum", &[4.0, 4.0, 3.0]), Ok(11.0));
        assert_eq!(calculate("share", &[2.0, 1.0, 1.0]), Ok(50.0));
        assert_eq!(calculate("change", &[12.0, 9.0]), Ok(25.0));
    }

    #[test]
    fn observed_zero_and_identifiable_overlap() {
        assert_eq!(calculate("pct", &[0.0, 4.0]), Ok(0.0));
        assert!(calculate("pct", &[0.0, 0.0]).is_err());
        assert!(calculate("pct", &[0.0]).is_err());
        assert_eq!(calculate("both", &[2.0, 2.0, 2.0]), Ok(2.0));
        assert!(calculate("both", &[2.0, 1.0, 2.0]).is_err());
    }
}
