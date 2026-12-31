# Rust fundamentals · verification record

31 December 2026 · Local build · [Review](index.html) · [Reproduction commands](README.md#rebuild-and-check)

## Observed result

The [intact file](examples/rust/fixtures/samples.tsv) produced `rows=2 bytes=24750000`. With a raw `0xFF` on the second line, the [report](examples/rust/src/main.rs) exited with status 1, identified line 2 on stderr and left stdout empty. The [comparison harness](examples/rust/examples/compare.rs) recorded the following outcomes.

| Policy | Intact input | Invalid second line |
| --- | --- | --- |
| Checked loop | 2 rows, 24,750,000 bytes | Read error on line 2 |
| `try_fold` | 2 rows, 24,750,000 bytes | Read error on line 2 |
| `map_while(Result::ok)` | 2 rows, 24,750,000 bytes | 1 row, 24,000,000 bytes |

The input is synthetic. The deliberately lossy adaptor drops the error before record validation. It still reports a well-formed text row with an unknown unit as an error. The [stored results](src/results.json) retain the line number and error class while omitting system-dependent I/O wording.

## Code and data

| Check | Observation |
| --- | --- |
| [Packaged source](tests/check.py) | The ZIP passed its integrity check. All 44 members matched the allowlist and the original bytes. Tests ran from a fresh extraction in a path containing spaces, using the supplied lockfile and offline Cargo. |
| Build combinations | Rust 2024 and 2021 passed debug and release. Each combination passed 13 unit, integration and example tests plus four documentation tests. Formatting and Clippy with warnings denied passed on the 2024 package. |
| [Compiler examples](src/verify.py) | Nine before-and-after pairs compiled separately under both editions, 36 invocations in all. The eight numbered failures matched their intended diagnostic and primary line. The explicit `ref` pattern passed in 2021 and failed on the expected line in 2024. Corrected programs ran with the expected output in both editions. |
| Stream checks | The checked loop and fallible fold agreed on nine inputs. Each prefix was replayed separately. Tests also injected an I/O failure after a valid-looking final field, exercised blank lines and CRLF, and verified first-error precedence. |
| Arithmetic | Independently calculated limits for all four units matched the CLI. Two 750 kB records gave 1,500,000 bytes despite both displaying zero whole MB. Changing the second size in the zero-byte fixture from 1 kb to 2 kb changed the total from 1,000 to 2,000 bytes. |
| Interface checks | The text reader handled paths with spaces and did not change its input. Valid text printed before a later read error remained on stdout. The summary command withheld its result on failure. Separate checks ran the formatter, borrowed-buffer example, typed error example and concurrent programs. |

## Reader and guide

[Browser checks](tests/smoke.cjs) passed with an isolated offline HTML file and a loopback HTTP origin under `/reviews/Rust-Fundamentals/`. The checks covered the nine input choices, compiler comparisons, search, keyboard navigation, focus, history after reload and downloads. All 42 code displays matched the cited source text after removal of common indentation. When clipboard access was unavailable, the fallback selected the source without line numbers.

The repeatable layout test covers widths from 320 to 1,440 CSS pixels. Narrow layouts were inspected for integer wrapping, menu focus and diagnostic labels. The phone history check restores the selected input and the section position. Actual downloaded PDF and ZIP bytes matched the files on disk.

[Guide checks](tests/delivery.py) verified 37 page destinations, 71 internal links, 85 ordered references and the URLs on each article page. The guide and reader share 93 distinct documentation and code targets, including compiler diagnostics. Rust documentation paths and fragments were checked against the installed documentation. The NSCLC Atlas source ranges were checked against their pinned revision. Output checks covered every manifest comparison and compiler repair, large integers and the two synthetic donor summaries. Visual inspection included the opening comparison, type tables, code, page breaks, appendices and print layout.

The source archive, PDF, source index and HTML reproduced byte for byte on the build host. The [source index](SOURCES.md) separates language documentation, software sources and worked examples.

## Test environment and limits

The checks used rustc and Cargo 1.101.0 on `aarch64-apple-darwin`, Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, Node.js 24.24.0, Playwright 1.62.1 and desktop Chrome. The edition comparison changed the edition in a disposable copy and held the compiler fixed. Different fonts and build tools can change pagination and artifact bytes.

Viewport emulation does not establish behavior on physical phones or in Safari. Offline tests validate the embedded materials. They cannot ensure continued availability of external URLs. These checks establish neither a minimum Rust version nor performance, memory bounds for arbitrary inputs, or coverage of all possible thread schedules. No external peer review was performed.
