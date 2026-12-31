# Rust fundamentals · runnable examples

Benjamin Lewis · 31 December 2026

These synthetic records illustrate a Rust parser and several ways its callers can handle failures. The program measures file sizes supplied as text. It never opens the files named by the IDs. The package uses only the Rust standard library. The archive includes source, fixtures, test code and an offline lockfile. Install a Rust toolchain with Cargo and support for the 2024 edition before going offline. The checks used rustc and Cargo 1.101.0 on Apple silicon macOS.

## The streaming report

After extraction, work in `rust/`. The main program reads **standard input**. With no redirected input it waits for a stream.

```sh
cd rust
cargo run --locked --offline -q < fixtures/samples.tsv
```

Expected output is `rows=2 bytes=24750000`. The UTF-8 file has no header. Each nonblank line contains an ID, a tab and a decimal size. Whitespace around the two fields is trimmed. The amount follows Rust’s `u64` parser, including its optional leading plus. The units `b`, `kb`, `mb` and `gb` are ASCII case-insensitive multiples of 1, 1,000, 1,000,000 and 1,000,000,000 bytes. A zero size counts as a record. Each repeated ID counts again. The one-based physical line number includes skipped blank lines and must fit in `usize`.

A failed read or invalid record stops the report with a nonzero exit status. The diagnostic goes to stderr. There is no partial summary on stdout. A caller that supplied a borrowed cursor should still expect its position to advance.

## Programs with different output contracts

Run these from `rust/` in a Unix shell.

```sh
cargo run --locked --offline -q --example file-reader -- fixtures/samples.tsv
cargo run --locked --offline -q --example size-formatter -- "750 kb"
cargo run --locked --offline -q --example compare < fixtures/samples.tsv
printf 'S01\t24 mb\n\377\n' | cargo run --locked --offline -q --example compare
```

The text reader opens exactly one existing path for reading. It echoes valid lines and normalizes line endings. It can print a valid prefix before a later read fails. The formatter takes one argument. `Sizes::parse` shares the unit parser with the library and produces whole-unit strings. The source file size remains 750,000 bytes even when the formatter displays zero whole megabytes.

The last command supplies a raw `0xFF` byte on line 2. The checked loop and `try_fold` report a read error. The intentionally lossy `map_while` loop returns one row and 24,000,000 bytes. This harness buffers small inputs to replay them, prints the three outcomes and can exit successfully even if an individual policy found invalid data. Use the main report to enforce a successful summary. Error wording supplied by the operating system or standard library can vary.

| Fixture | Independent expectation for the main report |
| --- | --- |
| `samples.tsv` | Two rows and 24,750,000 bytes |
| `blank.tsv` | Unknown unit on line 3. Stop before the next invalid row. |
| `range.tsv` | Amount outside `u64` on line 1 |
| `convert.tsv` | Unit multiplication overflow on line 1 |
| `total.tsv` | Addition overflow on line 2 |
| `repeated.tsv` | Two records under one ID and 1,002 bytes |
| `rounded.tsv` | Two records and 1,500,000 bytes |
| `zero.tsv` | Two records and 1,000 bytes |

## Additional programs

Run `cargo run --locked --offline -q --example NAME` with a name from the table. Each example checks its own fixed inputs.

| Name | Observable distinction |
| --- | --- |
| `ownership` | Move versus append, repeated closure calls, 35 kilobytes rescaled to 35,000 bytes |
| `buffers` | Reuse one string while keeping owned keys. The shape-only tally does not validate file sizes. |
| `limits` | Integer and float casts, checked conversion, modular arithmetic and truncated displays |
| `typed` | Retain an I/O error as a source and distinguish it from a record failure |
| `retention` | Borrow a shared cell at runtime and synchronize access to a separate small total |
| `ordered` | Two nonblank rows can finish in either order. The lower input position determines the first error. |

The two concurrency examples demonstrate semantics. They neither benchmark the parser nor provide a parallel replacement for the streaming summary.

## Verification

```sh
cargo test --locked --offline --all-targets
cargo test --locked --offline --doc
cargo test --locked --offline --release --all-targets
cargo test --locked --offline --release --doc
```

The programs under `diagnostics/` are deliberately outside Cargo’s regular targets. For the E0502 pair, compiling `before.rs` should fail with E0502. Run the commands separately. The corrected program prints `S01`.

```sh
mkdir -p target
rustc --edition=2024 diagnostics/E0502/before.rs -o target/borrow-before
rustc --edition=2024 diagnostics/E0502/after.rs -o target/borrow-after
target/borrow-after
```

Each other E-numbered pair fails with the code in its directory name before correction. In `diagnostics/edition/` the first example compiles under Rust 2021 and fails under 2024. The revised pattern in `after.rs` compiles under both. This comparison uses two editions on one compiler. It does not establish a minimum compiler version.

## Sources

The [Rust Book](https://doc.rust-lang.org/book/), [Rust Reference](https://doc.rust-lang.org/reference/), [standard library](https://doc.rust-lang.org/std/), [Edition Guide](https://doc.rust-lang.org/edition-guide/rust-2024/match-ergonomics.html) and [Cargo Book](https://doc.rust-lang.org/cargo/commands/cargo-test.html) document the language and tools. See [BufRead::lines](https://doc.rust-lang.org/std/io/trait.BufRead.html#method.lines) and [Iterator::map_while](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.map_while) for the behavior behind the opening comparison. The file grammar and unit policy belong to this example.
