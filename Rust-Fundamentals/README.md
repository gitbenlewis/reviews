# Rust fundamentals

Benjamin Lewis · Technical review · 31 December 2026

A two-row manifest totals **24,750,000 bytes**. Replace the second line with the byte `0xFF` and a program using `lines().map_while(Result::ok)` can finish normally with **24,000,000 bytes**. A checked loop and `try_fold` surface the read error on line 2 and return no summary. The difference occurs before parsing the size.

[Open the review](index.html) · [Reference guide (PDF)](output/pdf/Rust-Fundamentals-reference-guide.pdf) · [Source and examples (ZIP)](output/data/Rust-Fundamentals-examples.zip) · [Primary references](SOURCES.md) · [Verification](VALIDATION_REPORT.md)

The standalone HTML includes the guide and examples. It works from disk in a browser with JavaScript enabled. Search with `/` or use a section link. Only external references and the library link require a network connection.

## Comparisons

| Direct link | Decision |
| --- | --- |
| [Complete input](index.html#stream/samples) · [Failed read](index.html#stream/damaged) | Preserve a read error when the first valid record could pass for the whole file. |
| [Checked conversions](index.html#conversion) · [Overflow](index.html#stream/total) | Separate the numeric grammar, loss of precision, unit scaling and running total. |
| [Buffer ownership](index.html#ownership) · [Last use](index.html#last-use/after) | Change the position of a read relative to `clear()` and compare the two programs. |
| [Lifetimes](index.html#lifetimes) · [Retained keys](index.html#collections) | Identify when a borrowed string can be retained and when to allocate a separate key. |
| [Closures](index.html#closures) · [Fallible iteration](index.html#short-circuit) | Distinguish a captured value from a consumed argument, and a remembered error from actual short-circuiting. |
| [Generic readers](index.html#interfaces) · [Associated types](index.html#associated) | Separate ownership of the reader from static and dynamic dispatch. |
| [Shared state](index.html#tradeoffs) · [Ordered results](index.html#concurrency) | Preserve the first input error when concurrent workers can finish out of order. |
| [Interface boundary](index.html#boundary) · [Tests](index.html#tests) | Trace a borrowed slice, two different denominators and propagation of a missing fraction into Python. |
| [E0502](index.html#diagnostics/E0502) · [Edition difference](index.html#diagnostics/edition) | Match each compiler failure to the affected line and a tested repair. |

## Reproduce the opening comparison

With an installed Rust toolchain, run the following from this chapter directory in a Unix shell. For the downloaded ZIP, extract it and use `cd rust` in place of the first command.

```sh
cd examples/rust
cargo run -q --locked --offline < fixtures/samples.tsv
printf 'S01\t24 mb\n\377\n' | cargo run -q --locked --offline --example compare
```

The first command that runs Cargo prints `rows=2 bytes=24750000`. The comparison harness replays its small input under all three policies and prints each outcome. Use the default binary when process failure must follow a failed read. The [example notes](examples/README.md) specify the file format, failure order, input fixtures, CLI behavior and test commands. The package uses only the Rust standard library.

## Evidence and limits

[The Rust Programming Language](https://doc.rust-lang.org/book/) explains the idioms. The [Reference](https://doc.rust-lang.org/reference/) and [standard library](https://doc.rust-lang.org/std/) describe language rules and method behavior. The source index links to specific entries. This review concerns software behavior at the stated review date. A literature cutoff does not apply.

The examples use synthetic input. Decimal units, blank-line treatment, repeated IDs and error precedence are choices made in `manifest-tools`. The [observed outputs](src/results.json) come from compiled Rust. The reader uses recorded results, including fresh runs over each prefix. The NSCLC Atlas comparison applies the cited code’s formulas to constructed counts. It contains no patient data or claim of clinical effect.

The package targets Rust 2024. A compatibility check used Rust 2021 on the same compiler. The results establish behavior on the [tested host](VALIDATION_REPORT.md). They give no minimum version or performance guarantee. AI tools assisted with drafting, code and verification. The review has not undergone external peer review.

## Rebuild and check

The reader and Rust package can be used without the publishing tools. For a rebuild, use Python 3.10 or newer, ReportLab and the fonts selected in [guide.py](src/guide.py). The PDF check uses pypdf. The browser test uses Node.js, Playwright and Chrome. Run these commands from the chapter directory.

```sh
python3 -B src/verify.py --check
python3 -B build.py --check
python3 -B tests/check.py
python3 -B tests/delivery.py
node tests/smoke.cjs
```

After a deliberate example change, run `python3 -B src/verify.py` to refresh the native outputs and inspect the differences. Run `python3 -B build.py` to rebuild the source archive, guide, numbered source list and reader. Run the checks again. The HTML embeds both downloads, so a change in PDF font metrics or compression can affect both the PDF and HTML. Use `python3 -B build.py --layout --check` to inspect pagination and check byte equality on a matching build host.
