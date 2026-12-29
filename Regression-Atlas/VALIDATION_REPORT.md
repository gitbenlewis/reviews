# Regression Atlas validation report

**29 December 2026 UTC.** Local checks on macOS arm64. These checks cover the files in this checkout and the extracted downloads. They do not establish a deployment, clinical validity or portability to every platform.

## What was checked

| Area | Evidence and result |
| --- | --- |
| Curriculum | 50 lessons, 100 questions with explanations, 20 labs, 21 method profiles and 174 glossary entries. Independent review covered the numerical examples, plotted values and source locations in both halves of the course. All lesson, experiment and citation identifiers resolve. |
| Source data | Both UCI file digests matched. The daily rental CSV retained the original fields and values after line endings were normalized. The raw voice and R data tables are excluded from downloads. All fields in the four fictional AML projections matched the source records. See the [data dictionary](data/dictionary.md). |
| Full reproduction | Extracted the evidence ZIP in a new folder, fetched both UCI sources again, exported the R tables and ran all ten analysis commands. The 36 files under data/ matched their packaged bytes after reproduction in the checked environment. |
| Original exercises | The extracted Python, R, Rust and Python + Rust programs agreed on 221 summaries and 2,830 values including diagnostics. The maximum absolute discrepancy against Python was below 8 × 10⁻¹³. Comparisons use exercise and metric keys. The expected file checks results after computation. |
| Standalone and hybrid Rust | The main exercise tests built and installed the local PyO3 wheel in a temporary environment. All ten exercise selections agreed with the combined run. The additional AML crate built offline with no third-party crates. The Python ctypes route called that library directly. Independent reference fits used Python statistical libraries and R. |
| Automated tests | All 33 chapter tests passed with the statistical Python environment and R. All four AML Rust unit tests passed. Formatting and Clippy checks passed for the case crate. |
| Browser | Headless Chrome 159 opened a local HTTP copy under /reviews/Regression-Atlas/ and a single HTML file with networking disabled. Navigation, keyboard, touch, reduced motion, search, source switching, reset, URL restoration, quiz feedback, draggable line, survival steps, grouping, model finder and capstone export passed. Browser ZIPs matched the output files. |
| Layout and access | The repeatable browser check visited 83 routes at each of 320, 390, 768, 931 and 1,280 CSS pixels. Additional checks exercised 93 states at 320, 390, 640, 761, 768, 931, 1,024 and 1,440 pixels. The 640 × 450 viewport used device scale 2 to approximate a 1,280 × 900 display at 200% zoom. Tables and long source lines scroll within keyboard-accessible regions. |
| Print and downloads | The 139-page A4 PDF rebuilt identically. Checked page dimensions, footers, 1,359 internal jumps, 197 named destinations, web links covering all 97 source URLs and absence of local paths. Inspected rendered pages including the entire six-page AML section. Both ZIPs passed integrity checks. The 41 example and 56 evidence entries exclude private notes, build output and local paths. |
| Catalog | The catalog and its draft isolation test cover the reader, the four resources and the listing in the repository README. Searching for LUMEN-301 links both the clinical data course and the Regression Atlas. The standalone cover is a deterministic 560 × 560 WebP plotted from the saved simulation. |

## Quantitative checks

1. **Forecasting.** All 731 dates satisfied the component identity. The development design used three forward 90-day windows and 22 candidates. Ridge with both lags and alpha 1 was selected before the final comparison. For 184 later dates the mean absolute errors were 879.34 rentals for ridge, 880.10 for ordinary least squares and 1,129.79 for the seven-day baseline. The paired ridge-minus-baseline difference was −250.45 rentals, with a descriptive seven-day moving-block interval of −483.69 to −70.10. These numbers describe one bike system and period. They do not justify extrapolating to another city.
2. **Model behavior.** Independent calculations checked 32 repeated-sampling settings, 48 regularization settings, principal component and partial least squares fits, nested gene screens, repeated searches and interval examples. The permutation exercise exposes a screen that uses assessment labels. The assessment excludes that screen from model selection.
3. **Repeated records.** The recording-level split shared all 42 people across the two partitions in every fold. Grouping held out whole people with zero overlap. Participant-weighted mean absolute error increased from 6.57 to 7.03 interpolated motor-score points. This is a check on transfer across people. The target interpolation precludes an interpretation as a forecast of a future examination. For the growth example, 578 weights on 50 chicks support checks of pooled, random-intercept and random-slope models.
4. **Historical survival.** Checked the death code, ties, unit changes, fitted coefficients, standard errors, training hazards, follow-up support and fold-specific evaluation. R survival and Python PHReg used the same input coding and Efron convention. This dataset has 228 observations and 165 deaths. The [survival scoring notes](data/dictionary.md#survival-scoring-conventions) explain censoring weights and the pair definition.
5. **Independent implementation review.** Additional checks exercised 8,455 lab settings, 17,920 method-filter combinations and 72 malformed cases. Checks of 81 binary outcome patterns supported the grouped logistic exercise’s separation rule. The review also covered residual plots, units, missingness, training-only preprocessing, subgroup denominators, first actual exposure and the two time origins in the AML case.

## Fictional LUMEN-301 audit

1. Verified study and subject keys, 120 randomized participants, 117 treated participants and 116 contributing selected laboratory measurements. The default endpoint rules produced 404 time-to-event rows across four parameters. The two baseline models for remission use 85 qualifying responses and 75 strict complete remissions by day 60. Both retain the randomized denominator.
2. A complete extract contains 61 death dates, seven after cutoff. The 30 June 2026 analysis has 54 overall survival events. The control arm at day 118 has 55 at risk, one death and one censor. Survival multiplies by 54/55 and the next risk set has 53. Event-free survival uses a separate definition and includes 29 assigned first-day events. No endpoint after cutoff enters either model.
3. Recomputed every Kaplan–Meier step, within-fold pair count, Brier score and log loss. Cross-validation by participant used the planned arms for stratification. The held-out Brier scores were 0.21039 for RESP and 0.24221 for CR against 0.20972 and 0.23711 from training fractions. The predictive models did not beat these baselines on this loss.
4. The repeated-visit working model used 649 selected measurements, including 99 after the last treatment day. Grouping was by first actual treatment. The independent mixed-model predictions agreed within 5 × 10⁻⁹. New-person mean absolute error was 0.48171 × 10⁹/L versus 0.48108 for training visit means. Missing visits, time-varying spread and the common group contrast limit interpretation.
5. Standalone Rust, Python calling Rust and Python alone agreed at nine decimal places for all eight log contrasts, standard errors, ratios and interval bounds. The largest R difference was 0.00000101 in an upper limit. The absolute acceptance tolerance of 0.000002 accommodates the small difference in numerical convergence. The native and hybrid routes use one solver. Independent fits provide the statistical comparison. A separate asymmetric tied-event test distinguishes Efron from Breslow and keeps same-day censors in the risk set.
6. Both Rust routes recomputed matching new values after changing one age in a temporary CSV. Both rejected a duplicate header, repeated participant ID, inconsistent row width and an event outside the binary coding. All four source views in the reader matched their corresponding files.

## Recheck

Run the [chapter commands](README.md#rebuild-locally) in the full checkout. For the complete model refit, follow [the reproduction instructions](methods/reproduce.md) in a fresh extraction. The following repository checks run from the parent folder. For the four implementations, run the [worked examples](examples/README.md#rust-and-python--rust) and the [AML comparison](methods/aml.md#run-the-comparison) from the extracted examples archive. The browser checks use Playwright and Chrome.

```sh
python3 -B scripts/build_catalog.py --check
python3 -B tests/catalog.py
node tests/site.cjs
```

## Limits

The runtime checks used macOS on Apple silicon, Python 3.10.20 and 3.12.16, R 4.5.3, Rust and Cargo 1.101.0 and Chrome 159. The model libraries and versions are listed in the [analysis notes](methods/reproduce.md). Linux, Windows, other browser engines and assistive technology were not separately tested. Simulated touch and display scaling do not substitute for testing physical devices. External pages may change or restrict access. The reader and print references retain their source locations.

The AML data are entirely synthetic. Neither arm contrasts nor scores estimate a real drug’s effects. The teaching solver assumes complete rows, common time origin and no delayed entry. Full-data association estimates and held-out predictions answer different questions. The code, reports and practice scores offer no treatment recommendations.
