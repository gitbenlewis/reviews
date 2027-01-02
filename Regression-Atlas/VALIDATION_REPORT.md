# Regression Atlas validation report

**2 January 2027 UTC** · Local reproducibility checks on macOS arm64. The evidence horizon remains 29 December 2026. Local tests establish neither deployment nor clinical validity.

## Methods and worked comparisons · 2 January edition

1. The build joins each analytical review to its example by method ID and resolves its source keys. Browser checks cover 94 routes, including ten group indexes, 50 method views and their links to worked applications. Search includes the derivations.
2. Six deletion refits for each residual allocation reproduced the HC3 slope standard errors of 2.50 and 1.36. Both arrangements give slope 10, RSS 42 and conventional standard error 1.62. The variance ratio equals the share of endpoint RSS divided by (7/12)² for this design.
3. The forecast checks recompute the paired window differences and monthly errors from saved predictions. The July–December daily average of ridge minus weekly absolute error is −250.45 rentals. Giving each month equal weight gives −252.70. Neither comparison refits the models.
4. Additional checks compare the reference-coded ridge solutions with their normal equations and test the Efron and Breslow tie contributions under two event compositions. The competing-event calculation separates the conditional failure fraction from cumulative incidence.
5. The 185-page guide places analytical methods on pages 14–63, worked applications on pages 130–179 and additional references on pages 181–185. Case and method links run in both directions. The original comparison and worked-equation page numbers are unchanged.

## Ridge, lasso and elastic net · 1 January edition

1. The comparison uses the original four observations. Direct residual calculations checked slopes, predictions, RSS, both penalty terms and their sum at eight λ values. At all 183 plotted slopes, the objective agreed with independent scalar minimization to within 10⁻¹¹. At λ = 2, all three slopes equal 1 while the respective objectives are 3.5, 4.5 and 4.
2. For each simulated design, an independent calculation solved the ridge normal equations and enumerated the possible coefficient signs and zeros for the L1 fits. Across 48 full fits and 240 training-fold fits, the largest absolute differences were below 7 × 10⁻⁸ for full-sample slopes and 8 × 10⁻⁹ for fold mean squared errors. All fold inclusion frequencies, minimum-error choices and one-standard-error choices agreed. The data and both ZIP archives are unchanged.
3. Browser checks covered all 84 routes at eight widths from 320 to 1,920 CSS pixels. The comparison runs over HTTP and offline. That edition’s 129-page guide added the comparison on pages 128–129. All 1,437 internal link annotations resolve, including links from the three methods. That guide retained the original 100 bibliography destinations.

## Worked equations

1. At λ = 1, the four-row ridge calculation gives an intercept of 10, slope of 1.5 and objective of 13/8 + 1.5²/2 = 2.75. The browser values agreed with direct residual calculations at all six penalty values and every 0.05 slope increment from 0 to 3.5.
2. The six-predictor checks used unrounded full-sample coefficients. Across 48 fits the maximum absolute discrepancy in the optimality conditions was below 1.6 × 10⁻⁹, including the subgradient interval at zero. The original coefficients, predictions, fold assignments and validation scores were unchanged. The component example reproduced the narrow-signal ridge test RMSE of 0.268 on 80 separate rows.
3. The preceding 127-page guide had 1,409 internal link annotations. All resolved, including the links between each of the 20 methods and its working. Extracted calculations matched the reader. Browser checks opened every worked panel at widths from 320 to 1,440 CSS pixels and tested the three interactive analyses with networking disabled. All 36 chapter tests passed.

## Forecast and survival comparisons · 31 December edition

1. An independent reconstruction of the 184 paired errors used the lagged daily totals and a fit frozen on 30 June. The previous-day and previous-week inputs assume complete reporting each morning. The zero-error reconstruction uses two same-day counts and is ineligible. Fitting a revised model after viewing the reserved dates makes its assessment on those dates exploratory.
2. An explicit Efron risk-set calculation on the 228 NCCTG records reproduced the adjusted female-to-male hazard ratio of 0.599 and Wald interval of 0.431 to 0.831. The 165 events use status 2. The clinical time origin is unspecified in the R dictionary. The 54 deaths at cutoff in the fictional AML example belong to a different analysis.
3. That edition’s guide contained 115 pages. Its 1,229 internal links resolved and its external annotations include all 100 bibliography destinations. Extracted text matched each method’s title, lead, explanations, equation notes, worked example and limits. Both ZIPs passed integrity and offline download checks. Browser tests covered 83 routes at each of 320, 390, 768, 931, 1,280, 1,440, 1,536 and 1,920 CSS pixels. A 640 by 450 viewport at device scale 2 approximated 200% zoom. These are emulations in Chrome 159.
4. Some providers restricted automated access. The Cox paper supports the model through its publisher abstract. The R survival manual documents ties and diagnostics. For TRIPOD+AI, the official expanded checklist supplies the reporting items. No independent human or external peer review is claimed.

## Checks from the 29 December edition

| Area | Evidence and result |
| --- | --- |
| Review | 50 worked topics, 20 interactive analyses, 21 method profiles and 174 glossary entries. Method, analysis and citation identifiers resolve. The forecast report is available as Markdown alongside the validation results. |
| Source data | Both UCI file digests matched. The daily rental CSV retained the original fields and values after line endings were normalized. The raw voice and R data tables are excluded from downloads. All fields in the four fictional AML projections matched the source records. See the [data dictionary](data/dictionary.md). |
| Full reproduction | At the original release, extracted the evidence ZIP in a new folder, fetched both UCI sources again, exported the R tables and ran all ten analysis commands. The 36 files under data/ matched their packaged bytes after reproduction in the checked environment. |
| Original exercises | The extracted Python, R, Rust and Python + Rust programs agreed on 221 summaries and 2,830 values including diagnostics. The maximum absolute discrepancy against Python was below 8 × 10⁻¹³. Comparisons use exercise and metric keys. The expected file checks results after computation. |
| Standalone and hybrid Rust | The main exercise tests built and installed the local PyO3 wheel in a temporary environment. All ten exercise selections agreed with the combined run. The additional AML crate built offline with no third-party crates. The Python ctypes route called that library directly. Independent reference fits used Python statistical libraries and R. |
| Automated tests | All 33 chapter tests passed with the statistical Python environment and R. All four AML Rust unit tests passed. Formatting and Clippy checks passed for the case crate. |
| Browser | Headless Chrome 159 opened a local HTTP copy under /reviews/Regression-Atlas/ and a single HTML file with networking disabled. Navigation, keyboard, touch, reduced motion, search, source switching, reset, URL restoration, worked examples, draggable line, survival steps, grouping, model finder and direct Markdown export passed. Browser ZIPs matched the output files. |
| Layout and access | The repeatable browser check visited 83 routes at each of 320, 390, 768, 931 and 1,280 CSS pixels. The original release checks additionally exercised 93 states at 320, 390, 640, 761, 768, 931, 1,024 and 1,440 pixels. The 640 × 450 viewport used device scale 2 to approximate a 1,280 × 900 display at 200% zoom. Tables and long source lines scroll within keyboard-accessible regions. |
| Print and downloads | The 114-page A4 PDF rebuilt identically. Checked 1,208 internal links and 98 external destinations, then inspected sample pages for each type of content. Both ZIPs passed integrity checks. The 41 example and 56 evidence entries exclude private notes, build output and local paths. |
| Catalog | At the original release, the catalog and its draft isolation test covered the reader, the four resources and the listing in the repository README. Searching for LUMEN-301 links both the clinical data course and the Regression Atlas. The standalone cover is a deterministic 560 × 560 WebP plotted from the saved simulation. |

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

The AML data are entirely synthetic. Neither arm contrasts nor scores estimate a real drug’s effects. The teaching solver assumes complete rows, common time origin and no delayed entry. Full-data association estimates and held-out predictions answer different questions. The code and reports offer no treatment recommendations.
