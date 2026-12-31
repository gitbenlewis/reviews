use manifest_tools::{Sizes, row_bytes, split_row};

#[test]
fn check_columns_before_trimming() {
    assert_eq!(split_row(" 薫 \t 24 mb "), Ok(("薫", "24 mb")));
    for (input, reason) in [
        ("S01 24 mb", "expected a tab"),
        ("S01\t24 mb\t", "extra column"),
        ("S01\t1\tkb", "extra column"),
        ("S01\t", "empty field"),
        ("\t1 b", "empty field"),
        (" \t ", "empty field"),
    ] {
        assert_eq!(row_bytes(input), Err(reason), "{input:?}");
    }
}

#[test]
fn display_truncation_never_enters_a_byte_count() {
    let a = Sizes::parse("999 b").unwrap();
    let b = Sizes::parse("1000 b").unwrap();
    assert_eq!(a.kilobytes, "0 kilobytes");
    assert_eq!(b.kilobytes, "1 kilobytes");
    assert_eq!(Sizes::parse("750 kb").unwrap().megabytes, "0 megabytes");
    assert_eq!(row_bytes("S02\t750 kb"), Ok(750_000));
}
