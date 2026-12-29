// Read the simple, unquoted teaching fixture on stdin. No crates or network.
use std::io::{self, BufRead};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut lines = io::stdin().lock().lines();
    if lines.next().transpose()?.as_deref() != Some("id,A,B,C") {
        return Err("expected columns id,A,B,C in order".into());
    }
    let mut rows = Vec::new();
    let mut sums = [0.0_f64; 3];
    for line in lines {
        let line = line?;
        let (id, values) = line.split_once(',').ok_or("missing sample")?;
        let x: [f64; 3] = values.split(',').map(str::parse)
            .collect::<Result<Vec<_>, _>>()?.try_into().map_err(|_| "expected A,B,C")?;
        if !x.iter().all(|v| v.is_finite()) {
            return Err("non-finite measurement".into());
        }
        for j in 0..3 {
            sums[j] += x[j];
        }
        rows.push((id.to_owned(), x));
    }
    if rows.is_empty() {
        return Err("no samples".into());
    }
    let means = sums.map(|s| s / rows.len() as f64);
    println!("id,score,pc1,pc2");
    for (id, [a,b,c]) in rows {
        let score = a - b + 2.0 * c;
        let pc1 = ((a - means[0]) - (b - means[1])) / 2.0_f64.sqrt();
        let pc2 = c - means[2];
        println!("{id},{score:.12},{pc1:.12},{pc2:.12}");
    }
    Ok(())
}
