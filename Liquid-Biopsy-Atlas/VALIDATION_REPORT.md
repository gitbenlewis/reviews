# Liquid Biopsy and MRD Atlas verification

**1 January 2027 · Local verification · Evidence through 29 December 2026**

The scientific review retains its original evidence cutoff. The revised reader, guide and downloads were verified locally. These internal checks do not constitute independent clinical peer review.

## Deliverables

| File | Contents |
| --- | --- |
| [index.html](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/) | Offline reader with the three files below |
| [Reference guide](output/pdf/Liquid-Biopsy-reference-guide.pdf) | 55 tagged A4 pages |
| [Evidence ZIP](output/data/Liquid-Biopsy-evidence.zip) | 12 evidence, dictionary and methods files |
| [Examples ZIP](output/data/Liquid-Biopsy-examples.zip) | 16 files including source, inputs, lockfile and expected outputs |

The editable chapter consists of `chapter.json`, `src/`, `data/`, `methods/`, `examples/`, `build.py`, `build_guide.cjs`, `tests/`, [README.md](README.md) and this report. The two ZIPs contain explicit member lists. The generated reader, guide and archives contain no private plans, absolute local paths, build directories or compiled examples. The reader has no runtime dependency on the shared site.

## Review results

| Area | Observed result |
| --- | --- |
| Review | Seven themes, 28 topics, nine interactive analyses, three worked cases, an integrated case study and 47 terms. The case conclusions and the Markdown export are available directly. |
| Sources | The register links 47 source records to the relevant claims. Figures and tables from a single study provide separate locations. The clinical tables retain five parent studies, six reports, 11 populations and 20 selected results. Study IDs, populations, specimen definitions, source locators and both noninferiority comparisons were checked. |
| Fictional data | Eight people have 21 scheduled draw records. A missed draw, a failed test, an undetected result and a detected signal below reliable quantification retain different meanings. The complete one-year tables and the unresolved-outcome table are independent of those people. |
| Independent calculations | The binomial example gives 36.77% for no targets and 26.42% for at least two. The complete positive predictive values are 64% and 13.91%. With 25 unresolved negative tests the negative predictive value bounds are 94.86% and 97.71%. |
| Serial trace | P01 is undetected on day 30, missing on day 90 and detected on day 150. A first positive scan on day 210 gives 60 days. A hypothetical day 90 detection gives 120 days. P04 has a failed day 30 test and a detected but unquantified day 90 result. Eligible, evaluable and positive counts are 8, 7 and 2 on day 30 and 5, 4 and 1 on day 150. |
| Clinical trace | IMvigor011’s observed negative group of 357 is distinct from the registry flow count of 377 negatives and the 250 randomized participants. The randomized comparison includes 167 and 83 participants, while the safety analysis includes 165 and 83. The observed group has 303 and 116 participants at risk for disease-free survival at one and two years. The observed outcomes have no assigned comparator in the reader, guide or evidence ZIP. The exercise package uses a separate invented design. |
| Reproduction | At the original release, the six exercises generated 62 matching output fields across Python, R, Rust and Python calling Rust. The two native paths share the same Rust library. A second run unpacked the ZIP into a clean directory, changed inputs for every exercise and compared with independent expectations, including unquantified detections. At that release, six Rust tests, formatting, Clippy and 13 Python tests passed. The January recheck passed all 15 Python tests and repeated the four-language comparison on default and altered inputs. |
| Browser | Headless Chrome opened the local file offline at 320 CSS pixels and the loopback site under `/reviews/` at 1,280. Tested keyboard focus, search and Escape, all analysis presets, follow-up reports, reset, return navigation, downloads, case interpretations and Markdown export with reduced motion. A downloaded HTML copy reopened offline, preserved the requested deep link and retained access to the case studies. External requests were blocked during the reader checks. |
| Additional layouts | The revised reader passed 104 checks across thirteen arrivals and eight widths from 320 to 1,920 pixels. At the original release, tested 41 views at each of 320, 375, 390, 431, 560, 621, 640, 768, 820, 821, 901, 1,024, 1,280 and 1,440 CSS pixels. Checked touch emulation and representative views at 200% CSS zoom. The final passes found no page or table overflow. |
| Guide | The browser measured each page before printing. Inspection included the cover, equations, timeline, densest participant page, outcome tables and last page. All 367 internal links resolve. The 259 external links point to 47 registered sources and the two collection pages. A fresh PDF build was byte-identical. |
| Integration | At the original release, a clean copy passed the catalog and site checks for 26 published chapters and 95 downloads, including the atlas cover, reader, PDF and two ZIPs. The chapter’s six example controls passed the browser suite. |

## Corrections and limitations

1. The revised reader distinguishes a day 90 missed draw in P01 from a failed day 30 test in P04 and an evaluable day 30 result in P02. The sampling example states its probability explicitly, and the fragment example distinguishes a doubling of total fragments from a doubling of background.
2. The native and reference examples initially omitted detected signals below quantification from the positive set. All implementations now apply the dictionary definition. A changed-input check places this state at a first detection and at a landmark. Default day 30 and day 150 counts were unaffected.
3. Corrected a short-interval label collision, search-field Escape behavior and a narrow result table. A simultaneous Chrome startup failed in the macOS launcher. Sequential invocations passed. One isolated repository run stopped in the existing FTI canvas reset comparison. Two subsequent isolated runs passed with the same FTI files.
4. The [methods notes](methods/trials.md) distinguish the 45-month DYNAMIC-III written abstract, the 47-month negative-group slide and the 47-month overall journal summary. They assign the two presentation dates only to their respective analyses. The 2025 reporting summary and 2024 analysis plan count deaths from any cause in recurrence-free survival. The earlier protocol would censor deaths from other causes. The same notes reconcile ALTAIR’s abstract with the baseline and safety tables. DYNAMIC-III Figure 1 separates 968 evaluable postoperative tests from the 961 participants analyzed after seven withdrawals. Figure 2 and Tables 1–3 verify both sets of analysis arms. The final calendar cutoff remains unavailable. The trial notes explain how the published standard-arm percentage for oxaliplatin differs from the rounded count ratio. The five-year DYNAMIC mortality hazard ratio has an unclear reference arm in the inspected source. Use labeled survival estimates for direction. The full IMvigor011 journal article was unavailable. Regulatory records, the registry and the congress figure and analysis plan document the reported populations. The publisher pages for LBA8 and LBA9 were inaccessible on recheck. The [LBA8 congress PDF](https://s3.eu-central-1.amazonaws.com/m-anage.com.storage.esmo/static/esmo2025_abstracts/LBA8.html.pdf) and [LBA9 congress PDF](https://s3.eu-central-1.amazonaws.com/m-anage.com.storage.esmo/static/esmo2025_abstracts/LBA9.html.pdf) supplied the original abstracts. The source records retain the publication DOIs. These limitations remain visible in the reader or linked source notes.
5. A recount of [Tables S3–S5](https://www.ebi.ac.uk/biostudies/files/S-EPMC5346159/NIHMS853089-supplement-supplemental.pdf#page=5) identified 27 paired classifications and 23 recorded ctDNA lead times. The supplement provides no equivalent CEA intervals. The table leaves that group size blank.
5. Checks used macOS 26.7.3 arm64, Chrome 159.0.8154.113, Playwright 1.62.1, Node.js 24.24.0, Python 3.12.16, R 4.5.3, Rust and Cargo 1.101.0 and maturin 1.10.2. The native checks used locally cached dependencies and temporary virtual environments. No physical device, assistive technology, physical printer, Safari, Firefox, Windows or Linux testing was performed. The source register verifies citations against the reviewed records. Future availability of publisher links is unknown.
5. The [ALTAIR calculation](methods/trials.md) checks whether the printed estimate and a log-symmetric interval could have been independently rounded to two decimal places. The primary values are compatible. The exploratory central comparison fails that conditional check. Neither the endpoint values nor the interval calculation used in the source study have been changed.

## Repeat the checks

1. From the chapter directory, build the guide first and then the reader. Use the installed Playwright and Chrome toolchain. To reproduce the native checks, make Cargo, maturin and Rscript available and use the locked crate cache.

```sh
node build_guide.cjs
python3 -B build.py
python3 -B build.py --check
node build_guide.cjs --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
python3 -B tests/check_examples.py
cargo fmt --all --manifest-path examples/rust/Cargo.toml -- --check
cargo test --locked --offline --manifest-path examples/rust/Cargo.toml
cargo clippy --locked --offline --manifest-path examples/rust/Cargo.toml --all-targets -- -D warnings
```

2. From the repository root, check the catalog and the chapter examples.

```sh
python3 -B scripts/build_catalog.py --check
python3 -B tests/catalog.py
python3 -B tests/example_coverage.py Liquid-Biopsy-Atlas
node tests/examples.cjs Liquid-Biopsy-Atlas
```

3. From a clean checkout, run `node tests/site.cjs`. Verify the atlas entry, cover and four resources in the generated catalog. The chapter browser suite provides additional offline, keyboard and layout checks.
