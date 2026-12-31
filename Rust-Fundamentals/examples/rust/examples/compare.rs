//! Replay a small input under three different policies. Only the harness buffers the file.
use manifest_tools::{row_bytes, summarize};
use std::io::{self, BufRead, Read};

type Outcome = Result<(usize, u64), String>;

fn folded<R: BufRead>(reader: R) -> Outcome {
    reader
        .lines()
        .enumerate()
        .try_fold((0, 0_u64), |(rows, bytes), (index, item)| {
            let n = index + 1;
            let line = item.map_err(|e| format!("line {n}: read error: {e}"))?;
            if line.trim().is_empty() {
                return Ok((rows, bytes));
            }
            let amount = row_bytes(&line).map_err(|e| format!("line {n}: {e}"))?;
            let next = bytes
                .checked_add(amount)
                .ok_or_else(|| format!("line {n}: total overflow"))?;
            Ok((rows + 1, next))
        })
}

// Counterexample: the loop cannot distinguish a read error from end of input.
fn lossy<R: BufRead>(reader: R) -> Outcome {
    let (mut rows, mut bytes) = (0, 0_u64);
    for (index, line) in reader.lines().map_while(Result::ok).enumerate() {
        if line.trim().is_empty() {
            continue;
        }
        let n = index + 1;
        let amount = row_bytes(&line).map_err(|e| format!("line {n}: {e}"))?;
        bytes = bytes
            .checked_add(amount)
            .ok_or_else(|| format!("line {n}: total overflow"))?;
        rows += 1;
    }
    Ok((rows, bytes))
}

fn main() -> io::Result<()> {
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    let data = input.as_slice();
    let strict = summarize(data).map(|s| (s.rows(), s.bytes()));
    let fold = folded(data);
    assert_eq!(strict, fold);
    for (name, outcome) in [
        ("loop", strict),
        ("try_fold", fold),
        ("map_while", lossy(data)),
    ] {
        match outcome {
            Ok((rows, bytes)) => println!("{name}\tOk\t{rows}\t{bytes}"),
            Err(error) => println!("{name}\tErr\t{error}"),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn retaining_an_error_does_not_stop_a_plain_fold() {
        let data = [Ok(2), Err("bad"), Ok(7)];
        let mut items = data.into_iter();
        let result = items.try_fold(0, |sum, item| item.map(|n| sum + n));
        assert_eq!(result, Err("bad"));
        assert_eq!(items.next(), Some(Ok(7)));

        let mut items = data.into_iter();
        let result = items
            .by_ref()
            .fold(Ok(0), |acc, item| acc.and_then(|sum| item.map(|n| sum + n)));
        assert_eq!(result, Err("bad"));
        assert!(items.next().is_none());
    }

    #[test]
    fn only_the_read_error_is_suppressed() {
        let damaged = &b"S01\t24 mb\n\xff\nS03\t2 b\n"[..];
        assert!(
            folded(damaged)
                .unwrap_err()
                .starts_with("line 2: read error")
        );
        assert_eq!(lossy(damaged), Ok((1, 24_000_000)));
        let invalid = &b"S01\t24 mb\n\nS02\t7 xb"[..];
        assert_eq!(folded(invalid), lossy(invalid));
        assert_eq!(lossy(invalid).unwrap_err(), "line 3: unknown unit");
    }
}
