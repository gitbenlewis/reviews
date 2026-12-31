//! What can outlive a reused input buffer?
use manifest_tools::{split_row, summarize};
use std::collections::HashMap;
use std::io::{self, BufRead, Cursor};

fn count_ids(mut reader: impl BufRead) -> io::Result<HashMap<String, usize>> {
    let mut counts = HashMap::new();
    let mut line = String::new();
    loop {
        line.clear();
        if reader.read_line(&mut line)? == 0 {
            break;
        }
        if line.trim().is_empty() {
            continue;
        }
        let (id, _) =
            split_row(&line).map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;
        *counts.entry(id.to_owned()).or_insert(0) += 1;
    }
    Ok(counts)
}

fn via_object(reader: &mut dyn BufRead) -> Result<u64, String> {
    summarize(reader).map(|total| total.bytes())
}

fn main() -> io::Result<()> {
    let data = include_bytes!("../fixtures/repeated.tsv");
    let counts = count_ids(Cursor::new(data))?;
    assert_eq!(counts["S01"], 2);
    let mut cursor = Cursor::new(data);
    assert_eq!(via_object(&mut cursor), Ok(1_002));
    assert_eq!(cursor.position(), data.len() as u64);
    let name = "é9";
    assert_eq!(name.len(), 3);
    assert_eq!(name.chars().count(), 2);
    assert_eq!(name.get(..1), None);
    assert_eq!(name.get(..2), Some("é"));
    println!("S01 records={} bytes=1002", counts["S01"]);
    Ok(())
}
