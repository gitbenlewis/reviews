# Immune System Atlas validation

**Local release checks · 28–29 December 2026**

[Reader](index.html) · [Guide](output/pdf/Immune-System-reference-guide.pdf) · [Source locations](REFERENCES.md) · [Study notes](data/studies/README.md) · [Build instructions](README.md)

## What passed

| Area | Evidence |
| --- | --- |
| Coverage | Eight parts cover 48 chapters, each with a three-panel illustration, three narrative sections, optional molecular detail and two explained questions. All 96 questions have distinct prompts. The 12 cases, 12 cell profiles, 12 labs, 158 terms, four study records and six exercises resolve to their intended destinations. |
| Standalone reader | Chromium-based Chrome 159 opened an isolated copy of the HTML with network access disabled. At widths of 320, 768 and 1,280 pixels, each run checked 96 routes, 124 case and lab states and all 288 answer choices. No page errors, attempted Internet requests or page-level horizontal overflow were detected. Wide tables have their own scrolling region. |
| Interaction | The [browser test](tests/smoke.cjs) exercises keyboard answers, citation dialogs, search, glossary filters, step-by-step airway scenarios, molecular rotation and chain selection, repeat-donor arithmetic, missing visits, reset, saved addresses and ZIP downloads. At 390 pixels a temporary loopback server also verified touch input, a restored case step and PDF download. |
| Reference guide | 117 A4 pages. The print builder checked available space on every page. All pages were rendered for a visual overview, with selected pages inspected at larger size. The PDF has 287 named destinations and 1,214 internal link annotations. All internal destinations resolve. Each chapter title, takeaway and correct answer was found on the linked page. All 160 distinct source URLs were present. The tagged table-header references still resolve after stable renumbering. |
| Source and data checks | 165 citation records link to 160 distinct URLs. Some works have separate passages cited in different parts. The 52 selected observations include their own units, population or denominator and source location. Each row round-tripped through the CSV export. The [evidence archive](output/data/Immune-System-evidence.zip) contains 16 CSV tables, documentation, study records and a verification script. |
| Portable exercises | All six exercises ran in Python and base R. Both programs matched the same 65 expected rows in a newly extracted folder with spaces in its name. Modified-input checks covered an unavailable assay and a zero comparison risk. Archive manifests verified, and both downloaded archives matched their companions byte for byte. |
| Repeat builds | The HTML, bibliography and both archives matched a fresh in-memory build. Independent offline guide renders matched byte for byte using the same browser, fonts and platform. |
| Integration | The draft stayed out of both published lists. The release catalog includes the Immune System Atlas as the sixteenth review. Catalog generation, draft isolation and browser checks passed. |

## Evidence review

1. The two curriculum authors cross-checked one another’s chapters, diagrams and question keys. The quantitative review separately checked the lab calculations against the exercise data. Follow-up edits clarified the role of the RAG complex, a mouse study of interferon during lung repair, the measured cytokine in a human BCG study and the specific receptor defect in the chapter 27 question. An independent data check also corrected the age-group labels, serum versus plasma terminology and the description of the RNA-derived B cell estimate.
2. Article identifiers and titles were checked against Europe PMC. Four PubMed Central records required conversion to PubMed identifiers using NCBI’s ID service. Differing online and volume dates were reviewed against the corresponding metadata. Other sources included official reference pages and the Protein Data Bank. Two publisher URLs returned transient server errors. The atlas links to the corresponding indexed records, with publication details retained.
3. The [structure comparison](index.html#labs/structure) uses two observed alpha-carbon traces. The deposited 1FDL chains L, H and Y yielded 214, 218 and 129 positions. For 1AO7, A through E yielded 274, 100, 9, 115 and 209. Chain D has substantial unresolved material. The separate coordinate check reproduced both snapshots. These counts describe structures and have no patient denominator.
4. The [Human Cell Atlas summary check](data/studies/verify_hca.py) matched 12 donors and 100 banked specimens across the project, including six donors and six specimens from blood, ten and ten from lung, and twelve and twenty-one from lymph nodes. People contribute to multiple sites. These are archive counts before cell filtering.
5. In the simulated blood example, 91/110 cells is 82.73%, whereas the two equally weighted donor fractions average 50%. The paired antibody change uses four people and is +13.75 arbitrary units. Adding the early RNA requirement leaves three people and gives +13.33. A different fictional trial gives a three-percentage-point reduction in risk and a 75% relative reduction. The simulations have no participant overlap with published data.

## Standalone Rust and Python + Rust

All six simulated exercises matched Python, R and the saved results. The separate Human Cell Atlas check compared donor and specimen counts across all sites, blood, lung and lymph nodes. Changed counts and incorrect project or catalog identifiers failed the offline check. An explicit online refresh also matched the recorded summaries for dcp60.

From the repository root, `python3 -B tests/example_coverage.py Immune-System-Atlas` checks the extracted [examples](output/data/Immune-System-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs Immune-System-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## Environment and limits

The local run used Python 3.12.16, pypdf 6.21.4, base R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113. All 13 tests in [atlas checks](tests/test_atlas.py) and [exercise checks](tests/test_examples.py) passed. The two optional network comparisons were run separately from the offline build.

This is a selective educational review. The [study notes](data/studies/README.md) preserve conflicting sample totals in the lifespan paper and different statements about peak timing in the vaccine paper. The examples use explicitly stated subsets. The source checks do not establish a systematic search, a new analysis of participant records or an external clinical peer review.

Browser tests used Chrome and emulated screen sizes. A physical phone, Safari, Firefox and assistive technology were outside this validation. The companion PDF requires the documented relative path when the HTML is opened from disk.
