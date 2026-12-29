//! The course stores ADaM dates as integer days since 1960-01-01.
use crate::table::Result;

fn month_length(y: i32, m: i32) -> i32 {
    match m {
        2 if y % 4 == 0 && (y % 100 != 0 || y % 400 == 0) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        1..=12 => 31,
        _ => 0,
    }
}
fn jan1(year: i32) -> i32 {
    let prior = year - 1;
    prior * 365 + prior / 4 - prior / 100 + prior / 400
}
pub fn day(s: &str) -> Result<i32> {
    let err = || format!("Expected a complete ISO date, got {s:?}");
    if s.len() != 10 || !s.is_ascii() || &s[4..5] != "-" || &s[7..8] != "-" {
        return Err(err());
    }
    let y: i32 = s[0..4].parse().map_err(|_| err())?;
    let m: i32 = s[5..7].parse().map_err(|_| err())?;
    let d: i32 = s[8..].parse().map_err(|_| err())?;
    if y < 1 || d < 1 || d > month_length(y, m) || format!("{y:04}-{m:02}-{d:02}") != s {
        return Err(err());
    }
    Ok(jan1(y) - jan1(1960) + (1..m).map(|n| month_length(y, n)).sum::<i32>() + d - 1)
}
pub fn iso(n: i32) -> Result<String> {
    let ordinal = jan1(1960).checked_add(n).ok_or("Date is out of range")?;
    if !(0..jan1(10000)).contains(&ordinal) {
        return Err("Date is out of range".into());
    }
    let mut y = ordinal / 365 + 1;
    while jan1(y) > ordinal {
        y -= 1;
    }
    let mut d = ordinal - jan1(y) + 1;
    let mut m = 1;
    while d > month_length(y, m) {
        d -= month_length(y, m);
        m += 1;
    }
    Ok(format!("{y:04}-{m:02}-{d:02}"))
}
pub fn optional_day(s: &str) -> Result<Option<i32>> {
    if s.is_empty() {
        Ok(None)
    } else {
        day(s).map(Some)
    }
}
pub fn complete(s: &str) -> Result<Option<i32>> {
    if s.len() == 10 {
        day(s).map(Some)
    } else {
        Ok(None)
    }
}
pub fn study_day(when: Option<i32>, reference: Option<i32>) -> Option<i32> {
    let delta = when? - reference?;
    Some(delta + i32::from(delta >= 0))
}
pub fn onset_bounds(s: &str) -> Result<(i32, i32)> {
    if s.len() == 7 {
        let first = day(&format!("{s}-01"))?;
        let y = s[..4].parse().unwrap();
        let m = s[5..].parse().unwrap();
        Ok((first, first + month_length(y, m) - 1))
    } else {
        let first = day(s)?;
        Ok((first, first))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn day_zero_and_partial_dates() {
        assert_eq!(day("1960-01-01"), Ok(0));
        assert_eq!(iso(-1).unwrap(), "1959-12-31");
        assert_eq!(day("2025-01-02"), Ok(23743));
        assert_eq!(study_day(Some(7), Some(8)), Some(-1));
        assert_eq!(study_day(Some(8), Some(8)), Some(1));
        assert_eq!(study_day(complete("2025-01").unwrap(), Some(8)), None);
        assert_eq!(study_day(Some(8), None), None);
        assert_eq!(
            iso(onset_bounds("2024-02").unwrap().1).unwrap(),
            "2024-02-29"
        );
        assert!(day("2025-02-29").is_err());
    }
}
