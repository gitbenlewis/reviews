# NSCLC Atlas · release validation

**28 December 2026 · Self-review by the implementing assistant**

This report covers the [standalone reader](index.html), [field guide](output/pdf/NSCLC-reference-guide.pdf), [evidence archive](output/data/NSCLC-evidence.zip) and [exercises](output/data/NSCLC-examples.zip). It documents checks on the release files before deployment. The atlas has not undergone independent clinical peer review.

## What was reviewed

| Area | Scope in this edition |
| --- | --- |
| Course | 32 chapters, 64 questions with explanations, five guided cases with 16 steps, 13 interactive labs |
| Molecular evidence | 28 target entries, 16 drug or regimen entries, three experimental EGFR structures |
| Clinical evidence | 22 report populations or endpoints across 17 study or pooled-series names, 19 registry records, five additional burden outcomes and five dated US decisions |
| References | 80 numbered records, plus the registry crosswalk in [REFERENCES.md](REFERENCES.md) |
| Files | 18 evidence CSVs and two archives, an illustrated 83-page guide and a single-file reader containing all 21 downloads |

## Evidence search and selection

1. On 28 December 2026, searched by study name, NCT number, marker, histology, assay and endpoint. Used PubMed, Europe PMC, PubMed Central, journal reports, ClinicalTrials.gov, FDA notices and reviews, regulatory documents, labels and the Protein Data Bank. The same date is the inclusion cutoff. The bibliography links each source to a section, figure, table or other locator.
2. Selected reports that illustrate a specific measurement, clinical question or interpretation problem. Looked for follow-up reports and corrections for the highlighted series. Kept original analysis dates, including the pathological response and survival analyses in CheckMate 816. Retained multiple analyses for FLAURA2, ALEX and KEYNOTE-407. Never added participant totals across updates. A pooled tumor-agnostic series remains labeled as such.
3. Used publication-defined aggregates from the two lung Cancer Genome Atlas studies, the RNA sequencing cohort and the postoperative TRACERx analysis. No portal release, reconstructed patient matrix or restricted dataset entered the summaries. All individual profiles in the examples are synthetic. A denominator is specific to a reported question.
4. Used selected historical US regulatory decisions from 2024–2025. Differentiate the population in an action from a publication population, particularly for zenocutuzumab. The [FDA accelerated approval program](https://www.fda.gov/patients/fast-track-breakthrough-therapy-accelerated-approval-priority-review/accelerated-approval) explains why follow-up actions matter. The timeline cannot establish present-day availability or label status.
5. Reviewed source identifiers and selected results separately from the generated files. The checks below test arithmetic, transcription and provenance. They cannot establish that the search was exhaustive or that every source was free of error. No independent clinician or external reviewer signed off.

## Scientific checks

| Check | Observed result |
| --- | --- |
| [Benayed et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679790/), figures 2 and 3A | Of 589 DNA driver-negative tumors, 275 had tissue, 254 proceeded to RNA sequencing and 232 passed. The losses are 314, 21 and 22. The 36 findings yield 14.2% per attempt and 15.5% per successful test. The study classified 33 as actionable. |
| [Lung adenocarcinoma](https://pubmed.ncbi.nlm.nih.gov/25079552/) and [squamous carcinoma](https://pubmed.ncbi.nlm.nih.gov/22960745/) | The published series of 230 and 178 tumors remain separate. Cancer-associated KRAS mutations give 74/230 in the first series. Broader gene calls and pathway summaries retain their original definitions and rounded percentages. No exact numerator was inferred from a rounded value. |
| [TRACERx](https://pmc.ncbi.nlm.nih.gov/articles/PMC7614605/), postoperative landmark | The evaluable group has 108 people. Of 27 positive tests, 25 coincide with a study-defined relapse. Of 51 relapses, 25 have a positive landmark test. The four cells are 25, 2, 26 and 55. Exchanging the conditioning group changes 92.6% to 49.0%. |
| Trial populations | Rechecked eligibility, arm order, denominator, cutoff and uncertainty against the selected reports. The ALEX brain-response subset of 29 and the overall trial of 303 have different analysis sets. DESTINY-Lung02 uses 102 and 50 for efficacy, 101 and 50 for treated safety. KEYNOTE-407 questionnaire participation at any visit is distinct from week 18 participation. See the [report table](output/data/trials.csv) and [burden table](output/data/burden.csv). |
| EGFR coordinates | Verified the source SHA-256 values for chain A of 2ITY, 2ITZ and 2ITO, the P00533 residue ranges, substitutions and missing atoms. A second calculation over the original PDB records reproduced the trace, ligand, selected residue atoms and all 63 nearest heavy-atom pairs to 0.001 Å. [Selection rules and units](data/dictionary.md) cover the orientation sites and alternate positions. No affinity or clinical effect was derived. |
| Synthetic calculations | Confirmed the joint profile table of 2, 1, 6 and 3 among 12 evaluable profiles. Checked identical example allele fractions under different mixtures, donor and cell weighting, tied deaths and censoring, and unknown versus negative observations. The scripts fit no statistical models. |

## Source checks and limitations

1. Matched all 38 PubMed-linked titles to Europe PMC records after normalizing markup and punctuation. Checked the 19 registry identifiers, phases, lead sponsors and posted dates against ClinicalTrials.gov protocol records. Registry update dates may be later than the analyses.
2. Of 42 other source links, 41 returned HTTP 200. The [CheckMate 816 conference DOI](https://doi.org/10.1200/JCO.2025.43.17_suppl.LBA8000) redirected to a publisher page that returned HTTP 403 to the automated request. Verified the January 2025 database lock in the results of the [Crossref abstract record](https://api.crossref.org/works/10.1200/JCO.2025.43.17_suppl.LBA8000). The [final journal report](https://pubmed.ncbi.nlm.nih.gov/40454642/) supplies the survival estimates and median follow-up. Publisher access may still vary.
3. Verified the FLAURA2 final analysis date and censored follow-up in the [full journal article](https://www.icm.unicancer.fr/sites/default/files/resources/Docs%20%C3%A0%20t%C3%A9l%C3%A9charger/Publication%202026%20FLAURA2.pdf), PDF pages 3 and 5. Replaced a sponsor link that rejected automatic retrieval with the journal citation.
4. Reviewed the [PACIFIC correction](https://doi.org/10.1200/JCO.22.01023), DESTINY-Lung02 corrections on [ventricular dysfunction](https://doi.org/10.1200/JCO.23.02574) and [a demographic table](https://doi.org/10.1200/JCO-24-01883), and the [STK11 and KEAP1 study correction](https://pmc.ncbi.nlm.nih.gov/articles/PMC7269544/). The affected sentence, rows and figure panels are outside the extracts. The source links and linked labels are live and can change.

## Reproduction and interface checks

The local build used macOS 26.7.3, Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113. The guide used the macOS Arial, Arial Bold and Georgia fonts. Regeneration on a different system can change font metrics or binary compression. The stored reader and guide do not need the build environment.

| Check | Local result |
| --- | --- |
| `python3 -B build.py --check` | Passed. Compared 27 generated outputs in memory. A separate clean build with no previously generated tables reproduced the same bytes. Deliberately stale or missing outputs were detected without a rewrite. |
| `python3 -B -m unittest discover -s tests -v` | 19 tests passed. Checked references, row keys, published precision, missing calls, cohort overlap, structural geometry, PDF destinations, archives and embedded bytes. |
| Extracted exercise archive | Python and R reproduced all 32 expected rows to six decimal places. An altered example returned zero for a measured zero and `NA` for an empty eligible population. |
| `node tests/smoke.cjs` | Chrome passed offline at 320, 390, 768 and 1360 CSS pixels and via loopback at 1280. Traversed 337 distinct routes per tested layout. Verified both choices for all 64 questions, 80 source views and all 63 selected residues. No page or console errors in the passing run. |
| Interaction checks | Tested keyboard entry, touch emulation, source return links, browser Back, reload, focus, empty filters, reset and a twofold CSS zoom on representative routes. Compared all 21 downloaded files with their disk bytes. Checked all 15 local routes in the README and the five related review destinations in the checkout. |
| Native WebKit | Ran the shared [view checks](tests/views.js) in a nonpersistent macOS WKWebView with external requests blocked at 320, 390, 768 and 1360 CSS pixels. The 337 routes passed with no reported errors or network resource loads. Physical iPhone Safari, native mobile download behavior and a full screen-reader audit remain untested. |
| Print preview | Rendered all 83 pages with Poppler 26.11.0. Reviewed the page overviews and inspected representative figures, chapters, study reports and sources at reading size. Checked PDF text, embedded TrueType font subsets, the 83 bookmark destinations, 504 internal links and 104 external links. The latter comprise 80 sources and 24 registry links across reports. |
| Packaging | Rebuilt the evidence and examples ZIPs from explicit file lists. Verified their membership, CRCs, content, and the embedded payloads. Checked for local path strings and private working files. The example and evidence archives have different input lists. |
| Repository | The catalog check, catalog test and site browser suite passed with the NSCLC Atlas included. The standalone reader also passed its own file and loopback checks. |

## Findings resolved in this edition

1. Restricted long selection fields to their panels after observing horizontal overflow in WebKit. Kept wide evidence tables independently scrollable.
2. Made simultaneous sponsor and phase filters refer to the same registry record. Tested an agent with two distinct sponsors and phases. Preserved the selected assay and lab inputs on citation return.
3. Distinguished partial coordinates at glutamine 1020 in 2ITZ from a completely absent residue. Documented the orientation site at 866 in 2ITO and reset the selection to 858 when the next structure lacks the chosen site.
4. One Chrome pass produced a different encoded canvas image after Reset. Four additional cycles across all 63 positions did not reproduce that discrepancy. The regression test now checks a nonempty canvas, actual rotation, exact atom centers and marker radii after reset, and the focus control state. The cause of the single image difference was not established.
5. Separated the duration of a response from the amount of follow-up in GEOMETRY mono-1 and distinguished eNRGy’s eligibility window from a follow-up statistic.

## Standalone Rust and Python + Rust

All ten exercises matched Python, R and the saved results. In exercise 8 the initial risk sets contain 6, 4 and 2 people. Moving the T2 censoring time from 2 to 1 in a temporary copy changed the final estimate from 0.312500 to 0.300000 in all four implementations.

From the repository root, `python3 -B tests/example_coverage.py NSCLC-Atlas` checks the extracted [examples](output/data/NSCLC-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs NSCLC-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## Release artifact fingerprints

These SHA-256 values identify this build for comparison. Regenerating the edition after a source change will change the affected fingerprints.

| File | SHA-256 |
| --- | --- |
| `index.html` | `82f5ca7c573f422132d340d614d6c42bb5a1153d5e5855f1d30a10b02e912bbe` |
| `output/pdf/NSCLC-reference-guide.pdf` | `1e1bc989458e4799ae948df0655c8d38766f88ea215b07fd34aed00fd9f89097` |
| `output/data/NSCLC-evidence.zip` | `d15c709ce0049942dc2427ee2ef472bd6a4631e3481fc1a185907427cf1a773c` |
| `output/data/NSCLC-examples.zip` | `342b90bfe63113e363c8607bf67fac0a1e63fdc8b261ce9e92bc069e02a8c871` |
