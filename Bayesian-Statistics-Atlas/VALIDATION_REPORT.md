# Verification of the Bayesian Statistics Atlas

**31 December 2026 · Local verification · Evidence through 29 December 2026**

The revised reader, guide and archives were checked locally. The original release also covered the catalog and artwork.

## What was checked

| Area | Evidence |
| --- | --- |
| Methods | 36 topics, 12 interactive analyses, 136 linked glossary terms, four cases and a worked decision analysis. Legacy links still resolve. |
| Evidence | 42 linked claims in 13 source families. Each claim includes a locator and access type. See the [source register](REFERENCES.md) and [search limits](methods/search.md). |
| Scientific review | Separate numerical and editorial reviews checked the inputs, equations and source locators. The review corrected link-function direction, the centered intercept example, the comparison at site E and the time unit in the Gamma rate. This is an internal checks record. No external peer review is claimed. |
| Calculations | 102 independent numerical reference rows and 37 chapter tests passed. Separate evaluations covered 7,239 distinct numeric settings across 11 live calculators. A further test replays each diagnostic run and both calibration procedures. |
| Fictional data | The 120 randomized rows and 240 selected response flags reconciled to the course and regression records, with no unmatched, missing, duplicated or inconsistent endpoint keys. Negative tests reject silently dropped flags, invalid responses, non-nested outcomes and out-of-window successes. |
| Programs | At the original release, all 114 default outputs agreed to ten decimal places across Python, R, standalone Rust and Python calling Rust. The last two share the native implementation. Five Rust tests passed. Formatting and strict Clippy checks passed. |
| Offline reader | 74 routes exercised on disk and over loopback at 320, 390, 640, 768 and 1280 CSS pixels. Chrome exercised direct access to results, optional notes, navigation, controls, reset, invalid addresses, keyboard focus, touch emulation, search, the downloadable audit and all three embedded downloads. |
| Print | 84 A4 pages, 816 internal annotations and 42 unique source URLs plus the collection and methods links. Worked examples, caveats, equations, case interpretations, figure captions and definitions matched their source records. |
| Archives | Checked exact member lists, byte equality with the HTML downloads, CRCs and privacy. The evidence archive has 33 entries, including numerical scripts and claim tables. The examples archive has 16 entries. Both omit environments, compiled libraries, participant records and private planning files. |
| Rebuild | The reader, guide, references and both ZIPs passed local build checks. At the original release, a clean export also reproduced the files byte for byte and a separate cover render matched the WebP. |

## Numerical evidence

1. The five inspections give Beta(5, 4), mean 5/9, central 90% interval 0.289241–0.807097 and probability 0.636719 above half. The ten-outcome predictive majority probability is 0.520156. Seven places cover 0.798643, so the smallest capacity reaching 0.8 is eight.
2. With correlated flag evidence, an identical copy contributes no additional information. When no flags exist the conditional proportion is undefined. An impossible false flag with positive true flags gives an infinite likelihood ratio. The skewed Beta(1, 11) central 50% shaded endpoints were checked against analytic quantiles in Chrome.
3. The count example gives rate 2.75 per hour, predictive mean 5.5 and variance 8.25. Converting every exposure to minutes preserves the predicted count. A conditional Gaussian covariance solve reproduced the slope 0.5 and variance 1/14. At x = 2, prediction adds one to the mean variance.
4. With every whole site left out in turn, changing its scoreable count left the training weights unchanged. Rational recursion on last outcome, running total and switches reproduced all 4,096-sequence probabilities. The lower switch-count tail is 0.016699 across all totals and 2/924 conditional on six successes.
5. NumPy and a separate R implementation agreed on both split statistics, bulk and tail effective sizes and Monte Carlo error. The intentionally poor run gave R-hat 3.459861 and bulk effective size 4.43553 despite very high acceptance. This is the expected failure. Mean calibration ranks were 49.8835 for correct updating and 24.738 for omitted failures. See [diagnostic methods](methods/diagnostics.md).
6. The current 3/10 and historical 14/20 case gave historical mixture weight 0.224448. In the unrelated one-arm example, exact first crossings at 8/10 and 14/20 give false-alarm probabilities 0.057659 for one look and 0.088888 for two. Both exceed the illustrative 5% budget. At true rate 0.70 the corresponding powers are 0.608010 and 0.649125 under different error rates. At p = 0.5, 57,344 complete histories cross early and another 35,862 first succeed at 20. The expected sample size is 19.453125. A separate Beta(5, 5) sensitivity calculation raises the two boundaries to 9 and 15.
7. By day 60 the fictional experimental and control arms had 45/60 versus 40/60 broad responses, and 39/60 versus 36/60 strict complete remissions. Under independent uniform priors, the chances of exceeding a five-point difference were 0.647875 and 0.493600. Adaptive integration, polynomial checks and arm reversal agreed. Results have no clinical application.
8. The numerical tests use absolute tolerance 10⁻¹⁰ for direct probabilities, 10⁻⁹ for the arm integration comparisons and Monte Carlo errors for simulated frequencies. See [the numerical protocol](methods/README.md) for the seeds, units and bounds. In the extracted, perturbed example set every language recomputed each exercise without reference outputs and rejected a malformed case for each ID. This check exposed an equal-cost tie with an odd batch, now covered by the smallest-capacity tests.

## Source checks

1. The January 2026 US document retained draft status at verification. The two added design papers discuss the methodological distinction. Neither provides the fictional study’s results.
2. An erratum to the leave-one-out paper corrects references and estimated Pareto shape notation. The reader uses exact held-out fits. See the [access notes](methods/search.md) and [source S07.4](index.html#source-7).

## Checks and environments

The [rebuild procedure](README.md#rebuild-and-verify) lists build and shared example commands. The numerical environment used Python 3.10.20, NumPy 2.2.6, SciPy 1.15.2, R 4.5.3 and jsonlite 2.0.0. The build environment used Python 3.12.16, ReportLab 4.4.10, DejaVu fonts and pypdf 6.21.4. Runtime checks used Node.js 24.24.0, Playwright 1.62.1, Chrome 159, Rust and Cargo 1.101.0, and maturin 1.10.2 on macOS arm64.

1. From the chapter directory run `python3 -B -m unittest discover -s tests -p 'test_*.py'` in the numerical environment. Run `python3 -B tests/check_guide.py` in the build environment. Rerun `node tests/smoke.cjs` to exercise the built file and loopback versions.
2. For the examples run `cargo fmt --all --manifest-path examples/rust/Cargo.toml -- --check`, `cargo test --locked --manifest-path examples/rust/Cargo.toml` and `cargo clippy --workspace --all-targets --locked --manifest-path examples/rust/Cargo.toml -- -D warnings`. Use the shared archive checks to build a fresh Python wheel and verify that the caller uses its native functions.
3. From a fresh evidence extraction run the checks in its README. The archive was exercised with both numerical test files, all three Python analysis checks and the independent R calculation. Checking the original synthetic join requires the source repository.

## Limits and catalog integration

The browser checks exercised reduced motion, keyboard and touch input, 200% CSS zoom and a 640-pixel reflow viewport. No physical phone, screen reader, physical printer, Safari, Firefox, Linux or Windows test was performed. External references were reviewed as documented in the source register. Offline activities do not fetch these references. Byte-for-byte regeneration assumes matching fonts and tool versions.

At the original release, the catalog included 25 chapters and 91 downloads. The site test checks that searching for LUMEN-301 returns the clinical data course, the Regression Atlas and the Bayesian Statistics Atlas. A separate rehearsal restored the chapter to draft status and reproduced the original catalog and README byte for byte.
