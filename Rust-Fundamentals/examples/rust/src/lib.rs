//! Decimal file sizes in a headerless, two-field UTF-8 manifest.

mod size;

/// Borrow both fields from the caller's line.
///
/// # Errors
/// A record needs exactly one tab and two nonempty trimmed fields.
///
/// ```
/// let line = String::from(" β17 \t 750 kb ");
/// assert_eq!(manifest_tools::split_row(&line), Ok(("β17", "750 kb")));
/// ```
pub fn split_row(line: &str) -> Result<(&str, &str), &'static str> {
    let (id, size) = line.split_once('\t').ok_or("expected a tab")?;
    if size.contains('\t') {
        return Err("extra column");
    }
    let (id, size) = (id.trim(), size.trim());
    if id.is_empty() || size.is_empty() {
        return Err("empty field");
    }
    Ok((id, size))
}

/// Return the exact byte count of a single record.
///
/// # Errors
/// Rejects malformed rows, invalid unsigned amounts, unsupported units or overflow.
///
/// ```
/// assert_eq!(manifest_tools::row_bytes("S02\t750 kb"), Ok(750_000));
/// assert_eq!(manifest_tools::row_bytes("S02\t1 KiB"), Err("unknown unit"));
/// ```
pub fn row_bytes(line: &str) -> Result<u64, &'static str> {
    let (_, size) = split_row(line)?;
    size::parse_size(size)
}

/// Four whole-unit display strings derived from one byte count.
#[derive(Debug)]
pub struct Sizes {
    pub bytes: String,
    pub kilobytes: String,
    pub megabytes: String,
    pub gigabytes: String,
}

impl Sizes {
    /// Format one decimal size. Keep original bytes for any later arithmetic.
    ///
    /// # Errors
    /// Rejects an invalid number, unit, extra token or conversion overflow.
    ///
    /// ```
    /// let view = manifest_tools::Sizes::parse("750 kb").unwrap();
    /// assert_eq!(view.bytes, "750000 bytes");
    /// assert_eq!(view.megabytes, "0 megabytes");
    /// ```
    pub fn parse(input: &str) -> Result<Self, &'static str> {
        let bytes = size::parse_size(input)?;
        Ok(Self {
            bytes: format!("{bytes} bytes"),
            kilobytes: format!("{} kilobytes", bytes / 1_000),
            megabytes: format!("{} megabytes", bytes / 1_000_000),
            gigabytes: format!("{} gigabytes", bytes / 1_000_000_000),
        })
    }
}

/// Counts are available only after successful exhaustion of the input.
#[derive(Debug)]
pub struct Summary {
    rows: usize,
    bytes: u64,
}

impl Summary {
    /// Includes repeated identifiers and zero sizes.
    pub fn rows(&self) -> usize {
        self.rows
    }

    pub fn bytes(&self) -> u64 {
        self.bytes
    }
}

/// Count nonblank records and sum exact bytes in a UTF-8 stream.
/// The number of physical lines must fit in `usize`.
///
/// # Errors
/// Stop at the first failed read, malformed record or unrepresentable byte count.
/// The error includes its one-based physical line, counting blanks.
///
/// ```
/// let data = b"S01\t24 mb\nS02\t750 kb\n";
/// let total = manifest_tools::summarize(&data[..]).unwrap();
/// assert_eq!((total.rows(), total.bytes()), (2, 24_750_000));
/// ```
pub fn summarize<R: std::io::BufRead>(reader: R) -> Result<Summary, String> {
    let mut total = Summary { rows: 0, bytes: 0 };
    for (index, item) in reader.lines().enumerate() {
        let n = index + 1;
        let line = item.map_err(|e| format!("line {n}: read error: {e}"))?;
        if line.trim().is_empty() {
            continue;
        }
        let bytes = row_bytes(&line).map_err(|e| format!("line {n}: {e}"))?;
        total.bytes = total
            .bytes
            .checked_add(bytes)
            .ok_or_else(|| format!("line {n}: total overflow"))?;
        total.rows += 1;
    }
    Ok(total)
}
