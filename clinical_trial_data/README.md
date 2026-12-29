# Clinical Trial Data Fundamentals

Follow one fictional acute myeloid leukemia study from source records to analysis. The interactive CDISC masterclass covers SDTM, ADaM, safety and survival analysis, with Python, R, Rust and Python + Rust examples. The first walkthrough also includes SAS.

## Start here

1. **[Open the interactive course](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html)** in a browser with JavaScript enabled. For an offline copy, open the [HTML file on GitHub](CDISC_Interactive_Masterclass.html) and select **Download raw file**. The file includes the data, lessons, calculators, practice ZIP and complete 36-page PDF.
2. Open the [field guide](output/pdf/CDISC_Cheat_Sheet.pdf). Print pages 1–3 for the short summary. Select a table on page 1 or use the index on page 4 to jump to a complete row. Pages 5–17 cover SDTM, pages 18–25 cover ADaM and pages 26–36 show the original source transfers.
3. Start with [module 1](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#course/1) or follow the [30-day learning plan](LEARNING_PLAN_30_DAYS.md). To try a single end-to-end example, follow the walkthrough below.

## Where the trial data come from

Every participant and observation in **LUMEN-301** was invented for this course. The [generator](src/trial.js) creates a fictional Phase III acute myeloid leukemia trial. A fixed seed and blocks of four produce 60 planned assignments to each arm. Participant-specific number streams create the records. Several cases are deliberate, including a wrong kit, a revised lab report, a partial event date and a failed molecular assay. No clinical database, identifiable record, de-identified patient extract or external study supplied these values. No treatment effect was calibrated.

The published sources inform the standards, terminology concepts and interpretation of endpoints. They do not supply the observations. The main case uses selected [European LeukemiaNet 2022 criteria](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#course/7) and a teaching statistical analysis plan. The separate solid-tumor exercises use RECIST 1.1. ORBIT-21 and MARROW-07 are independent domain examples with their own subjects and schedules. Keep those records and the validation exercises separate from LUMEN-301.

## Read a record for one person

[Column names](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/EX) follows **LUMEN-301-001** through one row in each of the 32 tables. Search by code or plain meaning. Select a header to see its parts, choose **Show all columns** for the complete row or use **Row CSV** to save it. Each entry below the row explains the value in context. These examples stay at the original study settings when you edit the live workbench.

| Field | How to read it | Value for 001 |
|---|---|---|
| [USUBJID](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/DM/USUBJID) | U · SUBJ · ID means unique subject identifier. It stays the same across the trial datasets. | `LUMEN-301-001` |
| [ACTARM](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/DM/ACTARM) | ACT · ARM describes the arm actually followed. ARM gives the randomized assignment. | Experimental |
| [EXTRT](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/EX/EXTRT) | EX · TRT names the treatment administered in this particular exposure interval. | Experimental |
| [EXSTDTC](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/EX/EXSTDTC) | EX · ST · DTC gives the exposure start date or time as text. This row has date precision. | 2025-01-02 |

Follow [the dose log](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/RAWDOSE) through [collected exposure](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/EC) and [standardized exposure](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/EX) to [exposure analysis](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADEX). The participant took two tablets per dose from 2 through 10 January 2025. In ADEX, `AVAL` is nine days. In [laboratory analysis](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADLB) the same column holds a neutrophil count, so read the parameter and its unit first.

The lookup also expands 133 other column names in the [domain atlas](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#atlas). Those belong to independent studies or design examples. Their rows stay separate from participant 001.

## A 15-minute walkthrough

4. In [Dataset explorer](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#datasets/DM), choose **Table names**. Select a table to open it. Select a field to inspect its definition and sample values. A name such as `LB` describes a table. A name such as `LBSTRESN` describes a column within it.
5. In [Patient timeline](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#patient), choose **001**. Consent was on 22 December 2024, randomization on 1 January 2025 and first dose on 2 January. The trial and dosing clocks have different day 1 dates.
6. In [Source mapping](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#mapping/LB), select target record **001 / #5**. Revision 2 replaces the earlier neutrophil result for the same accession and test. Dividing 1,320 cells/µL by 1,000 gives 1.32 × 10⁹/L. The earlier report stays visible.
7. In [Derivation lab](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#derive/ADLB), use **Reset study** and participant **001**. Days 28 and 30 tie for the day-29 window. With the earlier-day rule, change is 0.80 − 1.32 = −0.52. Select **Later first** to get −0.38. Set the baseline source to zero, then clear it, to compare zero with missing. Restore the row and reset the study.
8. In [FLT3 lineage](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#lineage/marker), inspect the assay, genomics finding, subject record and overall survival row. **Show survival calculation** displays the successive event multipliers. **Inspect risk sets** opens the same assay subgroup, including both treatment arms. The biomarker defines membership. The follow-up records determine time and censoring.
9. In [Safety analysis](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#safety), open the count of 95 affected people. Inspect the 226 qualifying event rows and the 117-person safety denominator. A second episode can add an event without adding a person.
10. Finish with [validation exercise 4](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#validate/4). Explain why two baseline flags would alter a report before you correct the records.

## What the table codes mean

The **Study Data Tabulation Model (SDTM)** describes observations. The **Analysis Data Model (ADaM)** organizes data for specified analyses. `AD` denotes analysis data. ADSL is the subject-level analysis dataset. The other AD-prefixed names below are the conventions used here. The [domain atlas](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#atlas) covers additional domains, types, core designations and relationships.

| Table | Name | What one row holds in this course |
|---|---|---|
| [DM](data/sdtm/DM.csv) | Demographics | One participant’s identifiers, age, sex, planned and actual arms, consent and reference dates |
| [DS](data/sdtm/DS.csv) | Disposition | One milestone or outcome, such as randomization or treatment discontinuation, with its date and reason |
| [EC](data/sdtm/EC.csv) | Exposure as Collected | One administration interval as reported, including a missed dose |
| [EX](data/sdtm/EX.csv) | Exposure | One actual positive-dose interval with treatment, dose, unit, route and dates |
| [AE](data/sdtm/AE.csv) | Adverse Events | One episode or segment with the reported term, grade, seriousness, relatedness and dates |
| [CM](data/sdtm/CM.csv) | Concomitant and Prior Medications | One medication course with purpose and dates, including subsequent therapy |
| [LB](data/sdtm/LB.csv) | Laboratory Test Results | One specimen and test at a draw, with original and standardized results, units and status |
| [VS](data/sdtm/VS.csv) | Vital Signs | One measurement of weight or temperature at an assessment |
| [GF](data/sdtm/GF.csv) | Genomics Findings | One specimen and assay target, with gene, method, reported call or reason for no result |
| [SC](data/sdtm/SC.csv) | Subject Characteristics | One baseline characteristic, here the cytogenetic category |
| [RS](data/sdtm/RS.csv) | Disease Response and Clinical Classification | One dated, adjudicated disease response, with criteria and evaluator |
| [PR](data/sdtm/PR.csv) | Procedures | One completed procedure, here a stem cell transplant |
| [SS](data/sdtm/SS.csv) | Subject Status | One formal vital-status check on a date |
| [ADSL](data/adam/ADSL.csv) | Subject-level analysis | One participant’s treatments, analysis dates, population flags and baseline covariates |
| [ADAE](data/adam/ADAE.csv) | Adverse event analysis | One event segment, with source sequence, analysis onset and treatment-emergent flag |
| [ADLB](data/adam/ADLB.csv) | Laboratory analysis | One laboratory assessment, with baseline, change, window, selection flag and illustrative grade |
| [ADVS](data/adam/ADVS.csv) | Vital signs analysis | One vital-sign value, analysis day, baseline and change. Use absolute change for Celsius |
| [ADRS](data/adam/ADRS.csv) | Disease response analysis | One response observation or one participant-level response indicator for a parameter |
| [ADEX](data/adam/ADEX.csv) | Exposure analysis | One positive exposure interval and its inclusive duration |
| [ADCM](data/adam/ADCM.csv) | Concomitant medication analysis | One course with flags for a prior start and overlap with treatment |
| [ADTTE](data/adam/ADTTE.csv) | Time-to-event analysis | One eligible participant and endpoint, with origin, end date, duration, censoring, reason and source |

Join on `STUDYID` and `USUBJID`. Check the expected number of records before a join. For example, summarize EX and select the relevant DS milestone before joining these to DM to construct ADSL. Joining every exposure directly to every milestone would multiply records. Use the source domain and sequence for an individual observation. A source pointer alone cannot capture every row involved in an aggregate or an endpoint decision.

## Using the application

11. Press `/` to search by code, lesson, term, question or participant. Use Tab, Enter or Space to activate controls and chart points. Escape closes a dialog or the narrow-screen navigation. Wide tables scroll within their panels.
12. Use the bookmark and note controls in the toolbar. **Overview** shows recent work, progress, cards due and attempted topics below 80%. Quiz accuracy is over checked questions. Completion is shown separately.
13. To move progress between the offline file and the website, use **Overview → Export** in one and **Import** in the other. Export before renaming or moving the file. Browser storage for local files varies. With storage blocked, progress stays in memory until you close or reload the page. **Import** asks before replacing progress. Exported JSON includes personal notes. Keep it private and use fictional examples only.
14. **Reset study** restores scenario settings and edited trial values. **Reset progress** separately clears learning history after confirmation. The original CSVs stay unchanged. Use a filtered CSV download to keep a scenario. Use [Quick sheets](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#sheets) to print a topic or all ten.
15. Source links open publisher websites only when selected. The course sends no analytics. Its data and calculations run locally. The practice code is displayed in the browser and runs separately on your computer. Choose Python, R, Rust or Python + Rust to see a command, expected result and source code. The SAS tab remains available for the first walkthrough.

## Reproduce results outside the browser

16. Extract the [practice ZIP](data/CDISC_Practice_Files.zip) or work inside `clinical_trial_data/`. Keep `data/` and `examples/` together. The ZIP includes 11 [synthetic source transfers](data/raw/), 13 [SDTM excerpts](data/sdtm/), 8 [analysis datasets](data/adam/), 15 lessons, 10 programming solutions, both walkthroughs and the full Rust project. Run commands from the folder containing `data/`.
17. Start with Python 3.10+ and pandas. [worked.py](examples/worked.py) reconstructs selected records and compares them with the app exports. [analysis.py](examples/analysis.py) analyzes all eight datasets, including a biomarker subgroup, and finishes with a separate solid-tumor example.

```sh
python examples/worked.py
python examples/analysis.py
# These generated lesson and exercise scripts are in the extracted ZIP.
python examples/lessons/lesson_10.py
python examples/exercises/exercise_01.py
```

18. For the shorter R companions, use R with dplyr and survival. The [SAS example](examples/worked.sas) follows the same six sections as the first Python script. SAS was unavailable for execution.

```sh
Rscript --vanilla examples/worked.R
Rscript --vanilla examples/analysis.R
```

19. Read source dates at their original precision. SDTM dates are ISO strings. Numeric analysis dates are days since 1960-01-01. The interface displays calendar dates and CSV exports preserve the numbers. Empty fields are missing. Read identifiers as strings to preserve leading zeros. In time-to-event rows, `AVAL = ADT − STARTDT + 1`. `CNSR = 0` means event and `1` means censored for these binary examples.

### Run the same examples in Rust and Python + Rust

Read the [setup instructions](examples/README.md) before the first run. Standalone Rust needs current stable Rust and Cargo. The [Python adapter](examples/python_rust.py) uses the compiled [PyO3 extension](examples/rust/bindings/src/lib.rs) and the standard library. The original Python, R and SAS files remain independent. The first Rust build may need network access.

```sh
cargo run --locked --manifest-path examples/rust/Cargo.toml -- lesson_10
# After installing the extension in a virtual environment
python3 -B examples/python_rust.py lesson_10
```

Use `lesson_01` through `lesson_15`, `exercise_01` through `exercise_10`, `worked` or `analysis`. Omit the ID for all results. Two supporting commands reproduce the [day-29 example on guide page 2](CDISC_Interactive_Masterclass.html#code/day29) and [programming operations](CDISC_Interactive_Masterclass.html#code/operations). For a hand check, run `operations` and find control day 118. One death and one censor share the 55-person risk set. Multiply the previous survival estimate by 54/55, then remove both people. This leaves 53 people at risk.

## Rebuild and review

20. The shipped HTML requires only a browser. Run build and test commands from `clinical_trial_data/`. To rebuild it from [source](src/), run `python -B build.py` with Python 3.10+ and a recent Node.js on PATH. This rewrites the CSVs, ZIP, generated references, learning plan and HTML from the source materials. `python -B build.py --data-only` rewrites just the CSVs. The [build script](build.py) embeds the existing PDF. The PDF and interactive view use [the same labels](src/columns.txt) and [record selection](src/columns.py). If either changes, rebuild the CSVs first, run `python -B src/cheatsheet.py` with ReportLab and the named macOS fonts, then run `python -B build.py` to embed the refreshed PDF. [The PDF test](tests/guide_pdf.py) compares the printed fields with the HTML and requires pypdf.
21. See the [coverage checklist](CURRICULUM_CHECKLIST.md), [sources and versions](REFERENCES.md), [validation report](VALIDATION_REPORT.md) and [screenshots](output/playwright/) for scope and evidence.

### Preserve saved progress when editing lessons

22. Existing schema 1 exports and browser storage work directly. The original progress keys now identify the same items even when their order changes. Keep each module ID and item ID with its content. Never reuse a retired ID.
23. In [quizzes.json](src/quizzes.json), give each new question a unique `exam-<module>-<number>` ID. Keep answer options in the same order for existing questions because an answer records the selected option numbers. If the answer choices change meaning, give the replacement question a new ID.
24. In [interview.json](src/interview.json), keep the final object's positive numeric `id` with its question. It identifies both the interview URL and the corresponding flashcard. Give each new programming exercise a unique positive `exercise` number for both downloadable scripts. Keep the two code fields null for other questions. The [Rust task list](examples/rust/src/lib.rs), matching [Python calls](examples/python_rust.py) and [worked checks](src/companions.json) use the same permanent IDs.
25. In [term_ids.json](src/term_ids.json), assign each new glossary term, domain or variable a unique `term-<number>` key. When correcting the spelling of a term, update its label in the registry and keep its ID.
26. Rebuild, then run `python -B tests/delivery.py` and `node tests/browser.cjs progress`. The browser test uses Playwright, Chrome and Python. It reorders the lesson, question and glossary sources in a temporary build and checks a [synthetic progress export from the original course](tests/progress-v1.json).

These are educational excerpts. The synthetic labels, reduced metadata, response examples, grade bands and validation fixtures have no clinical or regulatory standing. The exercise does not create a submission package or demonstrate personal ownership of a regulated study.
