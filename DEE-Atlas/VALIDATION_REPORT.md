# DEE Atlas verification

**Edition and evidence review through 28 December 2026** · [Reader](index.html) · [Sources](REFERENCES.md) · [Dictionary](data/dictionary.md)

## What was checked

| Area | Result |
| --- | --- |
| Review | 24 general topics and 12 KCNT1 topics. Eight cases trace 24 interpretations to named public sources. |
| Evidence | 84 references, 82 reported measurements, eight syndrome summaries, four EEG concepts, three ICISS intervals, 12 study records and 33 glossary terms. |
| Arithmetic | All 38 calculations agreed at the displayed precision across the reader and all 12 Python and R pairs. Each pair ran from the extracted ZIP in a separate temporary directory. |
| Build | Repeated builds produced the same files in the reference environment. A fresh copy with unrelated inputs produced identical output. The read-only check detected a deliberately stale copy and left it unchanged. |
| Browser | 333 views rendered at each of five CSS widths. The sweep checked the KCNT1 cohort comparison, case interpretations, worked calculations, link resolution, unique element IDs and layout width. |
| Downloads | The offline page supplied 12 CSVs, the reference PDF and two ZIPs. Saved files matched their embedded bytes. Archive membership, CSV round trips, bibliography, dictionary and packaged programs were checked. |
| Guide | 96 pages. All 904 internal links point to pages in the document. The 135 external link regions cover all 84 source URLs. Multiple lines of a title can link to the same source. |
| Layout | All pages rendered to PNG previews. Reviewed the opening, contents, study comparisons, diagrams, examples and references at larger scale. Character bounds and header and footer clearance passed. |

## Evidence review and limits

1. Checked publication identifiers against bibliographic records, including the two PubMed Central full-text links. Traced measurement inputs to their named reports. Public abstracts supplied some results. No individual-level data, private records, simulated observations or copyrighted clinical figures were imported. The original explanatory diagrams contain no measured EEG signals.
2. Checked the distinct randomized groups, diary outcomes and assessment denominators in [ICISS](https://pubmed.ncbi.nlm.nih.gov/27838190/) and its [follow-up](https://pubmed.ncbi.nlm.nih.gov/30236380/). The signed developmental contrast follows the published direction. The response analysis groups children by an outcome after randomization.
3. Checked the two directions of selection using [Burgess et al.](https://pubmed.ncbi.nlm.nih.gov/31618474/) and [Bonardi et al.](https://pubmed.ncbi.nlm.nih.gov/34114611/). The combined KCNT1 series reconciles by phenotype and separately by publication history. No pooled estimate assumes these series are disjoint.
4. In the [Australian diary review](https://pubmed.ncbi.nlm.nih.gov/40505531/), patient counts happen to sum to the reported number of recordings. X03 divides by the patient total. The separate [spasms study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10164279/) identifies 314 diary users, including 86 with recorded onset before their first birthday, and nine children monitored overnight. The Results section distinguishes 535 spasms from 93 episodes in that overnight group. The [abstract](https://pubmed.ncbi.nlm.nih.gov/34293636/) confirms the two cohort sizes. The [2023 correction notice](https://pubmed.ncbi.nlm.nih.gov/37117067/) was identifiable but its full text was unavailable for verification. The atlas makes no assumption about the scope of that correction.
5. Cross-checked the [Dravet trial](https://clinicaltrials.gov/study/NCT02091375?tab=results) and [GWPCARE4 registry results](https://clinicaltrials.gov/study/NCT02224690?tab=results). The [GWPCARE4 article](https://pubmed.ncbi.nlm.nih.gov/29395273/) and registry categorize withdrawals differently. The study card presents each account separately. Public summaries cannot establish which individual records correspond.
6. Reviewed the [K1Te](https://clinicaltrials.gov/study/NCT04924153), [KANDLE](https://clinicaltrials.gov/study/NCT07227857), [healthy participant](https://clinicaltrials.gov/study/NCT07156201) and [KYRON](https://clinicaltrials.gov/study/NCT07600736) registry snapshots. The [experimental ASO case report](https://pubmed.ncbi.nlm.nih.gov/41981306/) pairs reported seizure changes with ventricular safety observations. The [AES abstract](https://aesnet.org/abstractslisting/abs-1230-reduces-seizures-in-kcnt1-related-epilepsy-patients) and [sponsor update](https://investor.jazzpharma.com/news-releases/news-release-details/jazz-pharmaceuticals-announces-preliminary-data-and-profound) may overlap. The preliminary results cannot establish a randomized treatment effect.
7. The review is selective. No independent clinician review, systematic search, participant-level reanalysis, estimation of missing events or replication of published statistical models was performed. Registry records, labels, websites and variant classifications can change. Checking URL targets in the files does not establish lasting availability of every external page.

## Reproducibility and testing

8. The reference build used Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, base R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and Chrome 159 on macOS. The PDF used local Arial and Georgia fonts. Poppler and pdfplumber supported visual and position checks. See [rebuild instructions](README.md#rebuild-and-verify).
9. All ten Python tests passed. Negative tests covered unresolved references, cross-study fractions, missing and nonfinite values, invalid counts and units, zero denominators and an indeterminate overlap. The reader and both bundles were checked against their source tables.
10. Tested the single HTML file offline and the chapter under a local `/reviews/DEE-Atlas/` path. Interaction tests exercised direct links, keyboard navigation, touch, citation focus and corrections, search, browser back, refresh, print and downloads. The exhaustive view sweep rendered the linked fragments and comparison combinations directly. It did not click each possible navigation sequence.
11. Desktop checks used 1366 CSS pixels and the 683 × 422 viewport at device scale 2 for equivalent 200% reflow. Touch layouts used 320, 390 and 768 CSS pixels. These are Chrome emulations. Physical phones, other browser engines and specialist assistive technology were not tested.

## Standalone Rust and Python + Rust

All twelve exercises matched Python and R. The separate calculation selectors also recovered the output for each of the 38 measures, including its ID, display precision and unit. M01 divides 152 by 235, while M02 uses 152 as its denominator.

From the repository root, `python3 -B tests/example_coverage.py DEE-Atlas` checks the extracted [examples](output/data/DEE-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs DEE-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).
