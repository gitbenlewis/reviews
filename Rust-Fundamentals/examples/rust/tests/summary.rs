use manifest_tools::summarize;
use std::io::{self, BufReader, Cursor, Read};

#[test]
fn exact_sums_count_records_not_identifiers() {
    for (text, expected) in [
        ("", (0, 0)),
        (" \t \n", (0, 0)),
        ("S01\t24 mb\nS02\t750 kb\n", (2, 24_750_000)),
        ("S01\t750 kb\nS02\t750 kb", (2, 1_500_000)),
        ("S01\t1 kb\r\n \r\nS01\t2 b", (2, 1_002)),
        ("S01\t0 b\nS02\t1 kb", (2, 1_000)),
        ("S01\t18446744073709551615 b\n", (1, u64::MAX)),
    ] {
        let summary = summarize(Cursor::new(text)).unwrap();
        assert_eq!((summary.rows(), summary.bytes()), expected, "{text:?}");
    }
}

#[test]
fn return_the_first_physical_line_with_an_error() {
    for (input, expected) in [
        ("S01\t24 mb\n\nS02\t7 xb\nS03", "line 3: unknown unit"),
        ("S01\t24 mb\t", "line 1: extra column"),
        ("S01\t18446744073709551616 b", "line 1: invalid number"),
        ("S01\t18446744073709552 kb", "line 1: overflow"),
        (
            "S01\t18446744073709551615 b\nS02\t1 b",
            "line 2: total overflow",
        ),
    ] {
        assert_eq!(summarize(input.as_bytes()).unwrap_err(), expected);
    }
}

#[test]
fn invalid_utf8_is_not_eof() {
    let input = Cursor::new(b"S01\t24 mb\n\xff\nS03\t1 b\n");
    assert!(
        summarize(input)
            .unwrap_err()
            .starts_with("line 2: read error:")
    );
}

#[test]
fn interrupted_record_is_not_a_valid_prefix() {
    struct Fault;

    impl Read for Fault {
        fn read(&mut self, _: &mut [u8]) -> io::Result<usize> {
            Err(io::Error::other("link lost"))
        }
    }

    let prefix = Cursor::new(b"S01\t24 mb\nS02\t750 kb");
    let err = summarize(BufReader::new(prefix.chain(Fault))).unwrap_err();
    assert_eq!(err, "line 2: read error: link lost");
}

#[test]
fn an_error_leaves_subsequent_lines_unconsumed() {
    let mut cursor = Cursor::new(b"bad\nS02\t1 b\n");
    assert_eq!(
        summarize(&mut cursor).unwrap_err(),
        "line 1: expected a tab"
    );
    assert_eq!(summarize(&mut cursor).unwrap().bytes(), 1);
}
