//! Check the differences between parsing, integer casts and rounded display values.
use manifest_tools::{Sizes, row_bytes};

#[derive(Debug, PartialEq)]
struct Bytes(u64);

struct Kilobytes(u64);

impl TryFrom<Kilobytes> for Bytes {
    type Error = &'static str;

    fn try_from(kb: Kilobytes) -> Result<Self, Self::Error> {
        kb.0.checked_mul(1_000).map(Bytes).ok_or("overflow")
    }
}

fn main() {
    let positive = "+24".parse::<u64>();
    assert_eq!(positive, Ok(24));
    assert!("1_000".parse::<u64>().is_err());
    let n = 256_u64;
    assert_eq!(n as u8, 0);
    assert!(u8::try_from(n).is_err());
    let a = 1_u64 << 53;
    assert_eq!(a as f64, (a + 1) as f64);
    assert_eq!((a as f64).next_up() - a as f64, 2.0);
    assert_eq!(u64::MAX.wrapping_add(1), 0);
    assert_eq!(u64::MAX.saturating_add(1), u64::MAX);
    assert_eq!(u64::MAX.checked_add(1), None);
    let last = u64::MAX / 1_000;
    let limit = Bytes::try_from(Kilobytes(last)).unwrap();
    assert_eq!(u64::MAX - limit.0, 615);
    assert_eq!(Bytes::try_from(Kilobytes(last + 1)), Err("overflow"));
    let total = 2 * row_bytes("S01\t750 kb").unwrap();
    assert_eq!(Sizes::parse("750 kb").unwrap().megabytes, "0 megabytes");
    assert_eq!(total / 1_000_000, 1);
    println!("bytes={total} whole_mb={}", total / 1_000_000);
}
