//! Two independent parses can finish out of order. Commit results in input order.
use manifest_tools::row_bytes;
use std::{sync::mpsc::sync_channel, thread};

fn pair(lines: [&str; 2]) -> Result<u64, String> {
    let (tx, rx) = sync_channel(1);
    let mut pending = [None; 2];
    thread::scope(|scope| {
        for (index, line) in lines.into_iter().enumerate() {
            let sender = tx.clone();
            scope.spawn(move || sender.send((index, row_bytes(line))).unwrap());
        }
        drop(tx);
        for (index, result) in rx {
            pending[index] = Some(result);
        }
    });
    let mut total = 0_u64;
    for (index, result) in pending.into_iter().enumerate() {
        let n = index + 1;
        let bytes = result.unwrap().map_err(|e| format!("line {n}: {e}"))?;
        total = total
            .checked_add(bytes)
            .ok_or_else(|| format!("line {n}: total overflow"))?;
    }
    Ok(total)
}

fn main() {
    assert_eq!(pair(["S01\t24 mb", "S02\t750 kb"]), Ok(24_750_000));
    let err = pair(["S01\t1 xb", "bad"]).unwrap_err();
    assert_eq!(err, "line 1: unknown unit");
    println!("{err}");
}
