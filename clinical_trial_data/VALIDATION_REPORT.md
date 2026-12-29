# Verification of the CDISC masterclass

**29 December 2026 · Local teaching build**

The numerical tests, artifact comparison and offline Chrome suite passed on the delivered build. Results below describe a deterministic simulation. They establish agreement with the stated teaching rules. Clinical efficacy, regulatory conformance and production qualification are outside the scope of these tests.

## What was verified

| Check | Evidence and result |
|---|---|
| Source and tabulation consistency | [trial.cjs](tests/trial.cjs) regenerated the cohort, reversed input order, resolved revisions, checked keys, chronology, units, trace pointers, treatment, response evidence, missingness and designed exceptions. The expected reconciliation items are participant 001’s revised count and participant 003’s other kit. |
| Arithmetic and edge cases | [math.cjs](tests/math.cjs) passed day −1 to day 1 without zero, leap dates, incomplete dates, missing and zero baselines, window boundaries, exposure overlap, adverse event boundaries and worsening, tied events and censors, risk sets, chi-square and RECIST checks. |
| Measurements and safety | [clinical.py](tests/clinical.py) independently reconstructed results from SDTM in Python. Across 36 measurement settings and 24 distinct safety settings, 161,568 measurement comparisons, 9,648 episode comparisons, 216 grade-shift tables, 3,024 incidence summaries and 235,872 participant-time comparisons agreed. Counts include repeated checks of the same synthetic people across settings. |
| Response and time to event | [endpoints.py](tests/endpoints.py) independently reconstructed four clocks from calendar dates in the SDTM CSVs. Across 96 rule combinations, all 46,080 eligibility and duration decisions agreed, including 7,584 expected exclusions. The comparison includes event/censor status, reasons, origin, end date and selected source. |
| Survival statistics | [scenarios.cjs](tests/scenarios.cjs) supplied the actual duration records and browser-engine estimates to [validate.R](tests/validate.R). R survival independently fitted 72 Kaplan–Meier curves with 1,212 time rows, 36 log-rank tests, 34 finite Cox models and 17 Aalen–Johansen competing-risk curves. The largest absolute difference among the numerical comparisons was 9.77 × 10⁻¹⁵ with tolerance 10⁻⁸. |
| Course content | [delivery.py](tests/delivery.py) checked 132 cited sections, 29 domain examples with 382 selected variable/core entries, field types, populated required fields in the cards, referenced keys, 30 study days and ten sheets. It checked 120 interview prompts, 541 unique glossary terms, 100 quiz items and the shorter R companion for each lesson and exercise. Answer key consistency and grading behavior were checked. These tests do not certify every prose statement. |
| Download integrity | All 107 ZIP members passed the integrity check. The 11 source transfers (7,103 rows), 13 SDTM excerpts (8,351 rows) and eight analysis datasets (6,709 rows) matched the live engine field by field. The browser’s PDF and ZIP were byte-identical to the external files. Standalone scripts matched the corresponding sources. |
| Reproducibility | The original course build reproduced all 38 generated files byte for byte. The native update retained the original CSVs and checked each archived source file against the working copy. |
| Python and R programs | Ran all 27 Python programs and all 27 R companions from newly extracted archives. Both languages reproduced the selected day-29 changes and the two overall survival death counts. The main Python reconstruction checked the corresponding LB, ADSL, ADLB and overall survival fields against the exports. |
| Browser and storage | [browser.cjs](tests/browser.cjs) opened the local file with Chrome offline. All 22 navigation items and 756 routes rendered, including 428 individual field views. The 487 distinct internal destinations found in the default page views resolved. All 120 timeline selections worked. The audit followed 571 available person-specific paths across five examples and checked source roots for all trial rows. No browser console errors, unhandled page errors or external HTTP requests were observed. |
| Column definitions and examples | The [column lookup](CDISC_Interactive_Masterclass.html#columns/EX) covers 251 unique trial field names and 133 additional names in the independent atlas. All 32 row downloads matched their source CSVs, including empty fields, participant identifiers and numeric dates. The same LUMEN-301-001 example stayed unchanged after a practice edit. Phone-width checks paired each header with its value in all 32 tables. |
| Print and visual review | The [field guide](output/pdf/CDISC_Cheat_Sheet.pdf) has a three-page summary, a linked index and 32 complete records, one per US Letter page. [guide_pdf.py](tests/guide_pdf.py) checked all 36 bookmarks, 181 internal links, 18 external link annotations and all 428 field labels, values and explanations in reading order. The original course review covered every page. The native update included a visual check of the revised programming page and the final reference sheet. The ten reference sheets printed to ten Letter pages in Chrome. |

### Native examples

The [companion checks](tests/rust_examples.py) used an extracted practice ZIP, a separate Cargo build directory and a locally installed wheel on Apple silicon macOS. Rust and Cargo 1.101.0 built the standalone program with csv 1.4.0. Maturin 1.10.2 built PyO3 0.27.2 for Python 3.10 or later. The local wheel check used Python 3.12.16. The tests required no network after tool and crate preparation.

The two entry points returned identical CSVs with 720 readings from 15 lessons, 10 interview exercises, two walkthroughs and the supporting `day29` and `operations` commands. Numeric checks use unrounded values with absolute and relative tolerances of 10⁻¹⁰ for floating-point arithmetic. Counts, keys, text and missing states compare exactly. Separate checks cover printed rounded values. The `worked` calculation reconstructs all exported LB, ADSL, ADLB and OS fields by business key. Independent reference values come from the original programs, direct sums and risk sets, and the R survival fit.

On copies, changing the selected neutrophil value to 1.00 changed participant 001’s day-29 result to −0.32 × 10⁹/L. Full reconciliation detected the altered source. Moving a control censor from day 118 to 117 reduced the day-118 risk set from 55 to 54 and changed the multiplier from 54/55 to 53/54. Invalid censor codes, duplicate participants, conflicting final lab reports and malformed extension input were rejected. The operations command also checks the two vital measurements per source form. The examples use CSV inputs and do not perform an XPORT conversion.

## Reference values under the original settings

| Calculation | Result |
|---|---|
| Analysis population | 120 randomized, 60 per planned arm. 117 received treatment, 57 actual control and 60 actual experimental. The original assignment is preserved for all three nonstarters and the participant who received the other kit. |
| Corrected neutrophil count, participant 001 | Source LAB-001-06, revision 2 → LBSEQ 5 → baseline 1.32 × 10⁹/L. Actual day 28 wins the day-29 tie. AVAL 0.80, CHG −0.52, PCHG −39.39%. |
| Day-29 mean change in neutrophils | Actual control −0.0041 × 10⁹/L from 54 nonmissing changes. Actual experimental +0.0478 × 10⁹/L from 55. A zero baseline permits an absolute change. Missing and zero baselines both preclude percentage change. Temperature in °C uses absolute change only. |
| Emergent adverse events | Through last dose + 30 days, 226 qualifying episodes in 95 of 117 treated participants. Control 46/57 and experimental 49/60. Recurrent episodes remain separate. |
| Remission by trial day 60 | 85 of 120 meet the broad CR/CRh/CRi definition and 75 meet strict CR. The other 35 in the broad analysis comprise 25 evaluable participants without remission, three with only unevaluable assessments and seven without an induction assessment. The duration analysis permits later strict CR and includes 79 people. |
| Participant 001, inclusive duration | Overall survival 401 days. Event-free survival 253 days. Relapse-free survival 225 days. Duration from first strict complete remission 197 days. |
| Overall survival to 30 June 2026 | Control 29 deaths, 61.4% survival at day 365 and median 427 days. Experimental 25 deaths, 68.0% survival at day 365 and median unreached. Experimental versus control hazard ratio 0.752, 95% interval 0.44–1.28. |
| FLT3 internal tandem duplication | 39 positive, 77 negative, four unknown. The positive group has 23 planned experimental and 16 planned control. The positive experimental group contributes a day-365 estimate of 72.1%. |
| Separate solid-tumor panel | Baseline 50 mm, nadir 35 mm and current sum 42 mm give a 7 mm and 20% increase. At the default cutoff, two of six satisfy the repeat-response exercise. Four of six qualify if one qualifying visit suffices. The six records are independent of the leukemia study. |

## Test conventions and coverage

1. The survival checks use a single time origin per record, unweighted right censoring, event-before-censor ties, risk membership through the observed day, Greenwood variance and pointwise log-log intervals. At 0 and 1 the log-log transform is undefined. The display pins the band to the boundary and omits the numerical interval.
2. The median is the first step at or below 0.5. The R comparison uses that crossing from `survfit`, avoiding a midpoint convention for plateaus. The unadjusted Cox model uses Breslow ties. The log-rank comparison uses `survdiff` with `rho = 0`. Two non-estimable Cox contrasts have no finite estimate to compare. One relapse-free arm had no events, so both cause-specific cumulative incidences were checked against zero directly.
3. The browser suite exercised all seven lifecycle stages, the table-name lookup, card-specific and trial-specific variable examples, sorting, search, column visibility, participant filters, CSV export, mapping in both directions and reverse inspection from summary cells. It also tested corrected reports, editable zero and blank values, restoration, tied visits, treatment discrepancies and the absence of records.
4. Browser scenarios changed the cutoff, population, endpoint, marker, failure timing, subsequent therapy, transplant, missing visits, censoring evidence, confidence bands and censor marks. The suite checked a sparse subgroup, risk-set and model drilldowns, assay-to-OS filter transfer, adverse event filters, denominator and shift tables, separate solid-tumor PFS/DFS and response rate controls.
5. All 100 answers were submitted through the rendered controls. A blank response, a wrong answer and a partial multiple-select response were tested separately. All nine flawed exercises failed before correction and passed after correction. The suite tested card topic, shuffle, known, review and due modes, with a simulated clock advance for the ten-minute review interval.
6. Additional checks covered global search, linked glossary definitions, interviews, code tabs, ZIP, PDF, scripts, bookmarks, notes, completion, resume, JSON export/import, cancellation, invalid input, reset, disabled storage, both themes and keyboard access to diagrams. Reloading preserved progress where permitted and discarded scenario edits.
7. The desktop run used 1460 × 1000. The responsive checks used 820 × 1110 and 390 × 844. Dense tables and diagrams have internal scrolling. The compact overview plot fits the narrow viewport. Sampled text and background color pairs, including all semantic tags, exceeded a 4.5 to 1 contrast ratio in both themes. This was a targeted check, with no formal accessibility certification.

## Reproduce the tests

Run from the project directory with the corresponding executables on PATH. No build tools are needed to read the standalone HTML.

```sh
python -B build.py
node tests/trial.cjs
node tests/math.cjs
python -B tests/clinical.py
python -B tests/endpoints.py
node tests/scenarios.cjs | Rscript --vanilla tests/validate.R
python -B tests/delivery.py
python -B tests/delivery.py --examples
python -B tests/guide_pdf.py
node tests/browser.cjs all
# With Rust installed and the local extension built as described in examples/README.md
cargo test --locked --manifest-path examples/rust/Cargo.toml
python3 -B tests/rust_examples.py
```

8. The build and core Python comparisons use the Python standard library and Node.js. The example option runs the delivered scripts against the extracted data. The native update used Python 3.12.16 with pandas 2.2.3. The original course scripts also passed with Python 3.13.12 and pandas 3.0.3 during the initial review. `--rscript` accepts an explicit executable path. R 4.5.3 used dplyr 1.2.1, survival 3.8-6 and jsonlite 2.0.0.
9. Browser checks used Node.js 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113 on macOS. Chrome launched with isolated profiles and offline contexts. The print check writes `tmp/browser/sheets.pdf`. The PDF check uses pypdf. After refreshing the CSVs, `python -B src/cheatsheet.py` regenerates the PDF and `python -B build.py` embeds it. The PDF build used preinstalled ReportLab 4.4.10 and macOS fonts. Poppler and pypdf 6.21.4 were used to inspect PDFs.
10. Review the [overview](output/playwright/01-overview.png), [survival simulator](output/playwright/02-survival.png), [patient history](output/playwright/03-patient.png), [lab derivation](output/playwright/05-derivation.png), [dark-mode biomarker trace](output/playwright/09-dark-lineage.png), [tablet layout](output/playwright/10-tablet.png), [phone layout](output/playwright/11-mobile.png), [table dictionary](output/playwright/12-table-names.png), [corrected vendor result](output/playwright/13-vendor-revision.png), [safety table](output/playwright/14-safety.png), [validation exercise](output/playwright/16-validation.png), [column guide](output/playwright/17-column-guide.png) and [phone example row](output/playwright/18-column-phone.png).

## Scope and remaining limits

11. **SAS was not executed.** The six-part [Base SAS script](examples/worked.sas) received static review. No SAS runtime, Pinnacle 21, CDISC CORE, XPT round-trip, Define-XML schema validation, actual submission or regulator review was performed. The sample submission tree contains educational previews.
12. **Standards are version-specific.** See [references and compatibility](REFERENCES.md). The selected SDTMIG 3.4 type and core entries were checked against a public [CDISC Library metadata index](https://humanpred.github.io/cdiscdata/reference/ig_sdtm.html) and publicly accessible examples. The complete sign-in-restricted guide was unavailable for line-by-line verification. Review the official edition and errata before production use. Simplified grades and local symptom labels do not reproduce CTCAE or a licensed MedDRA dictionary.
13. **Reference access varies.** A separate authoring-time check of 156 distinct URLs returned 150 HTTP 200 responses, four HTTP 203 responses from PubMed and two HTTP 403 responses on journal DOI redirects. The journal articles were identified independently. The [ELN 2022 paper](https://www.leukemia-net.org/sites/leukemia-net/content/e58/e480/e481/e11514/Doehner_H.etal_Blood2022.DiagnosisandmanagementofAMLinadults-2022recommendationsfromaninternationalexpertpanelonbehalfoftheELN.pdf) and [measurable residual disease consensus](https://pure.eur.nl/ws/files/226355053/2025_Update_on_MRD_in_Acute_Myeloid_Leukemia.pdf) have alternative full-text links. A response code alone does not certify access to a full standard or continued maintenance.
14. **Coverage is finite.** Chrome was the tested browser. Tablet and phone dimensions were simulated. Other browser engines, physical mobile devices and screen readers were not tested. File-based browser storage may differ by browser or file location. The scenario tests sample combinations of rules and do not prove every possible input. Use [Overview](CDISC_Interactive_Masterclass.html#home) to export personal progress.
