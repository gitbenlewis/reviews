enum Unit {
    Byte,
    Kilobyte,
    Megabyte,
    Gigabyte,
}

impl Unit {
    fn factor(self) -> u64 {
        match self {
            Self::Byte => 1,
            Self::Kilobyte => 1_000,
            Self::Megabyte => 1_000_000,
            Self::Gigabyte => 1_000_000_000,
        }
    }
}

pub(super) fn parse_size(text: &str) -> Result<u64, &'static str> {
    let mut words = text.split_whitespace();
    let number = words.next().ok_or("missing number")?;
    let amount = number.parse::<u64>().map_err(|_| "invalid number")?;
    let word = words.next().ok_or("missing unit")?;
    let unit = match word {
        s if s.eq_ignore_ascii_case("b") => Unit::Byte,
        s if s.eq_ignore_ascii_case("kb") => Unit::Kilobyte,
        s if s.eq_ignore_ascii_case("mb") => Unit::Megabyte,
        s if s.eq_ignore_ascii_case("gb") => Unit::Gigabyte,
        _ => return Err("unknown unit"),
    };
    if words.next().is_some() {
        return Err("extra field");
    }
    amount.checked_mul(unit.factor()).ok_or("overflow")
}

#[cfg(test)]
mod tests {
    use super::parse_size;

    #[test]
    fn tokenization_and_error_precedence() {
        assert_eq!(parse_size(" +24\u{2003}MB "), Ok(24_000_000));
        assert_eq!(parse_size("1 Gb"), Ok(1_000_000_000));
        for (input, reason) in [
            (" ", "missing number"),
            ("-1 b", "invalid number"),
            ("3.5 mb", "invalid number"),
            ("1_000 b", "invalid number"),
            ("bad", "invalid number"),
            ("100", "missing unit"),
            ("1 tb extra", "unknown unit"),
            ("1 kb more", "extra field"),
            ("18446744073709551615 kb more", "extra field"),
            ("18446744073709551616 b", "invalid number"),
            ("18446744073709551615 kb", "overflow"),
        ] {
            assert_eq!(parse_size(input), Err(reason), "{input}");
        }
    }

    #[test]
    fn last_representable_whole_unit() {
        assert_eq!(parse_size("18446744073709551615 b"), Ok(u64::MAX));
        for (name, scale) in [("kb", 1_000), ("mb", 1_000_000), ("gb", 1_000_000_000)] {
            let last = u64::MAX / scale;
            assert_eq!(parse_size(&format!("{last} {name}")), Ok(last * scale));
            assert_eq!(parse_size(&format!("{} {name}", last + 1)), Err("overflow"));
        }
    }
}
