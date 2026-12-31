use std::io::Write;
use std::process::{Command, Output, Stdio};

fn report(input: &[u8]) -> Output {
    let mut child = Command::new(env!("CARGO_BIN_EXE_manifest-tools"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child.stdin.take().unwrap().write_all(input).unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn emit_one_result_on_success() {
    let output = report(include_bytes!("../fixtures/samples.tsv"));
    assert!(output.status.success());
    assert!(output.stderr.is_empty());
    assert_eq!(output.stdout, b"rows=2 bytes=24750000\n");
}

#[test]
fn never_emit_a_partial_summary() {
    for (input, prefix) in [
        (b"S01\t24 mb\n\xff\n".as_slice(), "line 2: read error:"),
        (
            include_bytes!("../fixtures/blank.tsv"),
            "line 3: unknown unit",
        ),
        (
            include_bytes!("../fixtures/total.tsv"),
            "line 2: total overflow",
        ),
    ] {
        let output = report(input);
        assert!(!output.status.success());
        assert!(output.stdout.is_empty());
        assert!(
            String::from_utf8(output.stderr)
                .unwrap()
                .starts_with(prefix)
        );
    }
}
