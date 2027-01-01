# Autoimmune Disease Atlas verification

Reviewed on 29 December 2026 UTC. This report covers the public-data snapshot and the local release candidate. The [references](REFERENCES.md) identify the evidence for each section. This is a selective educational review. It has no individual diagnostic or treatment function.

## Scope

| Area | Result |
| --- | --- |
| Review | 40 topics, 32 linked profiles, 12 investigations, 12 boundary discussions and 46 glossary entries |
| Directory | 131 displayed terms across 15 NIH groups. 110 have a short note. The other 21 link directly to a detailed profile. Some notes also link to profiles. |
| Sources | 179 distinct source URLs and five linked correction notices. The retraction notice is historical only. |
| Deliverables | A self-contained reader, 205-page illustrated PDF, 21 CSV files in the evidence archive, eight pairs of Python and R examples with expected output and nine input tables |
| Environment | Python 3.12.16, pypdf 6.21.4, R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and headless Chrome 159.0.8154.113 on macOS |

## Scientific checks

1. Checked profile, topic, glossary, analysis and evidence links, index coverage, arm denominators, uncertainty intervals, overlapping groups, retraction status and missing values. Each full profile has a contrasting profile and a link to a related topic.
2. The [ANA study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3330150/) reported a 13.8% weighted prevalence. Dividing 670 positive samples by 4,754 tested gives 14.1%. The exercise reproduces the crude percentage and retains the published survey estimate.
3. [TULIP-1](https://clinicaltrials.gov/study/NCT02446912?tab=results) and [TULIP-2](https://clinicaltrials.gov/study/NCT02446899?tab=results) had different primary outcomes. In the latter, 57/182 gives 31.3% for placebo. The [label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d6203302-2128-41a7-b0b4-0e6c0704d4dc) reports 31.5% after adjustment. The crude difference is 16.5 percentage points and the reported difference is 16.3. The calculation cannot reconstruct the adjustment from group totals.
4. The [TN-10 registry](https://clinicaltrials.gov/study/NCT01030861?tab=results) labels 43 and 72 as events per 100 participant-years. Those values also equal the rounded percentages for 19/44 and 23/32. The [primary report](https://pubmed.ncbi.nlm.nih.gov/31180194/) gives annualized rates of 14.9% and 35.9%. The unit conflict is unresolved. No calculation treats the registry values as validated person-time rates. [PROTECT](https://clinicaltrials.gov/study/NCT03875729?tab=results) uses a separate population and transformed C-peptide outcome.
5. The [ADAPT result](https://pubmed.ncbi.nlm.nih.gov/34146511/) uses the antibody-positive subgroup for response and all treated participants for safety. The [FDA review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2022/761195Orig1s000IntegratedR.pdf#page=41) confirms response in 44/65 versus 19/64 (Table 10) and serious adverse events in 4/84 versus 7/83 (Table 25). The [appendix](https://ars.els-cdn.com/content/image/1-s2.0-S1474442221001599-mmc1.pdf) dates its correction to 21 July 2021. The precise change remains unclear. The [CASTLE protocol](https://clinicaltrials.gov/study/NCT06347718) identifies early safety as primary. Its week 24 disease-specific responses are secondary. The earlier case series and CASTLE were kept separate.
6. Reconciled 924 lupus samples, 48 healthy comparison samples and 24 technical repeats with the 996 array records in [GSE65391](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE65391). Only the lupus group is assigned an independent participant count here. The 924 samples came from 158 people.
7. Recomputed the 64 occupied grid bins and source totals from the public [GSE202375 workbook](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE202375) in memory. Its SHA-256 was `12b0a6e1d6effee4f4f13c3a9e99c8fc8724543a00bafefc0d2faaa124ca378e`. The 3,115 cells from new collections and 769 from earlier AMP material total 3,884. No subtype is assigned from the coordinates. See the [data dictionary](data/dictionary.md) for the binning rule.
8. [Maverakis et al.](https://pubmed.ncbi.nlm.nih.gov/29450466/) distinguish the major biopsy criterion for ulcerative pyoderma gangrenosum from a history of associated inflammatory disease. The [erratum](https://pubmed.ncbi.nlm.nih.gov/38796280/) for a later review has no indexed description of the change.

## Release checks

| Check | What passed |
| --- | --- |
| `python3 -B build.py --check` | Rebuilt reader, CSV inputs, references and both ZIPs matched the stored bytes. The two archives passed integrity and member checks. |
| `node build_guide.cjs --check` | Recreated the PDF from the same data and diagrams and matched its bytes in the stated environment. Every sheet passed the layout check. |
| `python3 -B -m unittest discover -s tests -v` | Nine tests passed. Extracted the example archive in a temporary directory. All 16 scripts matched the eight expected files, totaling 39 lines per language. |
| `python3 -B tests/check_sources.py` | Compared selected protocol, primary outcome and safety fields with six public ClinicalTrials.gov v2 records. Reproduced the GEO aggregate from the checked workbook. |
| `node tests/smoke.cjs` | Followed 591 generated routes at 320, 390, 768 and 1,280 CSS pixels. Checked keyboard navigation, interpretations, citations, focus return, search, Back, navigation, mobile menu taps and a wide table. Both embedded ZIP downloads matched the files on disk. A local PDF link opened the neighboring file. The HTTP download matched its bytes. |
| PDF inspection | Checked text and consecutive folios on every page, 1,374 internal link annotations, the source and correction URLs, and representative targets. Visually inspected the cover, contents, review topic, profile, antibody, trial, directory and reference layouts. |
| Root checks | Verified draft exclusion, then the generated catalog, standalone files, links and interactions on the release copy with `python3 -B scripts/build_catalog.py --check`, `python3 -B tests/catalog.py`, `python3 -B scripts/build_atlases.py --check` and `node tests/site.cjs`. |

## Standalone Rust and Python + Rust

The eight exercises matched the Python and R reference programs. The first retains the different UK and US case definitions and observation windows. Count checks distinguish an observed zero from a missing result.

From the repository root, `python3 -B tests/example_coverage.py Autoimmune-Atlas` checks the extracted [examples](output/data/Autoimmune-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs Autoimmune-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## Limits

1. The NIH narrative count and the number of displayed labels in its table differ. The index retains the table terms, including old names, associated conditions and overlapping categories. Counts of entries, organs and diagnoses cannot be combined into counts of people.
2. Some sources were accessible through public abstracts or agency metadata. No systematic search, independent peer review, patient-level reanalysis or inference from unpublished data is claimed. Publication titles and identifiers are provided for attribution. Registry entries, corrections and indications may change.
3. Mobile checks used browser emulation. Physical phones, Safari, Firefox and assistive technology were outside this test run. PDF byte comparisons depend on matching browser, font and rendering versions. ZIP compression can differ across platforms.
