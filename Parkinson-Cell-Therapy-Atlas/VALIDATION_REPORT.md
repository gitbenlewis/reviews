# Parkinson’s Cell Therapy Atlas · Release validation

**28 December 2026 · Self-review by the implementing assistant**

Scope includes the [offline reader](index.html), [reference guide](output/pdf/PD-cell-reference-guide.pdf), [evidence](output/data/PD-cell-evidence.zip) and [exercises](output/data/PD-cell-examples.zip). No independent clinician has reviewed this edition.

| Area | Reviewed contents |
| --- | --- |
| Learning | 28 lessons, two reading paths, two interactive cases, 28 glossary entries and eight exercises |
| Evidence | Four program profiles, 11 study records, 50 observations including two preclinical counts, 18 timeline entries and two regulatory records |
| Sources | 54 linked entries, including multiple reports of the same studies. The number of citations does not measure the number of independent studies. |
| Files | A standalone HTML file containing a 71-page PDF and two ZIPs. The same downloads are provided separately. |

## Evidence review

The search and literature cutoff were 28 December 2026. The review began with the [APDA article](https://www.apdaparkinson.org/article/japan-approves-first-stem-cell-therapy-for-parkinsons-disease/), [Aspen](https://aspenneuroscience.com/), [BlueRock](https://www.bluerocktx.com/) and [STEM-PD](https://stem-pd.org/). Follow-up searches used product names, trial identifiers, investigators and outcomes in public registries, PubMed, Europe PMC, journal reports, company disclosures and regulator documents. The [register](REFERENCES.md) provides individual locators, dates and qualifications. This was a selected educational review. There was no systematic search protocol, meta-analysis or independent duplicate extraction.

| Question | Cross-check and limit |
| --- | --- |
| Who contributed to the Kyoto results? | [Sawamoto et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC12095070/), Figures 1–3 and extended data. The safety and movement analyses use different populations. The calculation from rounded PET group means remains separate from the paper’s mean relative change. |
| What did Japan authorize? | Compared the [review report](https://www.pmda.go.jp/files/000281617.pdf), [decision list](https://www.pmda.go.jp/files/000280052.pdf) and [postmarketing record](https://jrct.mhlw.go.jp/en-latest-detail/jRCT2053260117). The authorization term, study target and scheduled assessment have different meanings. The [US list](https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/approved-cellular-and-gene-therapy-products) has its own dated entry. |
| What did Aspen report? | Kept the [first eight at 12 months](https://ir.aspenneuroscience.com/news-releases/news-release-details/aspen-neuroscience-announces-positive-12-month-data-its-aspiro), the [later safety cutoff](https://www.sec.gov/Archives/edgar/data/2124080/000119312526441782/elevation_424b4.htm) and the [registry estimate](https://clinicaltrials.gov/study/NCT06344026) separate. Retained event and affected-person counts. The [pilot cell analysis](https://pubmed.ncbi.nlm.nih.gov/42753738/) supplies no individual clinical predictions. |
| What changed at home? | Checked [Tabar et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC12095069/), Figure 2 and clinical results, by group, visit, units and measure. The authors’ changes take precedence over subtraction of rounded means. The [extension](https://clinicaltrials.gov/study/NCT05897957) follows the initial recipients. Unresolved month 48 visit counts remain blank. |
| What does the STEM-PD report establish? | Checked [Paul et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC13577911/), Figures 1 and 3 and Table 2. Kept all recipients in the safety description and survivors in the month 12 assessment. Separated event occurrence from investigator attribution. Median changes carry their reported ranges. |
| Which outcomes are planned? | Compared [INSPIRE-PD](https://clinicaltrials.gov/study/NCT08001721) with [exPDite-2](https://clinicaltrials.gov/study/NCT06944522). Each design retains its own window, control and analysis question. No trial target is displayed as a measured outcome. |

The nine ClinicalTrials.gov records matched the public API for revision date, enrollment count, estimated or actual enrollment, and recruitment status at review. A registry without posted results can still have a publication. Both Japanese registry links were intermittently unavailable. The [original registration](https://jrct.mhlw.go.jp/en-latest-detail/jRCT2090220384) was checked against the Kyoto report. The indexed Japanese revisions were dated 23 July 2024 and 30 November 2026. The latter gives the postmarketing design, target and endpoint. Registration on 24 July 2026 remains a separate event. These are dated observations. Recheck the live records before relying on recruitment or access information.

## Reproducible checks

Run the [build and test commands](README.md) with the tools below. Counts describe this build and are not file integrity thresholds.

| Check | Result |
| --- | --- |
| `python3 -B build.py` followed by `python3 -B build.py --check` | All ten products matched. A clean temporary build with no previously generated tables reproduced the HTML, references, PDF and archives byte for byte in the same environment. Check mode detected missing and stale outputs without modifying them. |
| `python3 -B -m unittest discover -s tests -v` | All 16 tests passed. They cover source references, study relationships, populations, effect units, date windows, outcome ranges, adverse events, archive contents and delivery. Both example scripts ran from freshly extracted ZIPs and matched the expected output with no skipped tests. |
| `node tests/smoke.cjs` | Chrome passed 115 routes at each of 320, 390, 768 and 1360 CSS pixels offline, plus 1280 pixels over loopback. Checked both reading paths, keyboard controls, menus, search, filters, diagrams, cases, comparisons, print table headers, direct links and all three downloads. Compared saved bytes to the separate files. No browser errors or unexpected resource requests appeared. |
| Interaction coverage | At 390 and 1360 pixels, tried all 24 answer choices, reset answers and opened all 54 references. Verified each source title, outbound address and return scroll position without visiting external sites in the offline test. |
| Repository checks | From the repository root, `python3 -B scripts/build_catalog.py --check`, `python3 -B tests/catalog.py`, `python3 -B scripts/build_atlases.py --check` and `node tests/site.cjs` passed. Both catalog lists include the atlas. The browser test opened all 14 chapters, checked search and filters and exercised mobile navigation. |

## Additional inspections

1. Tested 84 core views and both case controls in a nonpersistent macOS WebKit view at 320, 390, 768 and 1360 pixels with external navigation blocked. Corrected overflow from long lesson titles in the native selector. No horizontal page overflow remained in these checks.
2. Inspected desktop and narrow layouts. An offline axe-core scan at 390 pixels found no violations under the selected WCAG 2.0 A/AA, 2.1 A/AA and 2.2 AA tags across 118 views. A separate scan resolved every internal link and route selection in those views. These checks do not establish full accessibility conformance.
3. Rendered representative guide pages and checked all pages for text outside the margins and overlapping characters on the same baseline. All 584 link rectangles were inside their pages. Internal targets resolved and the set of external link addresses matched the register. Browser printing was checked separately on ten views in Letter and A4. The exPDite printout now uses three pages with repeated column headings on both paper sizes.
4. Verified the self-contained downloads against explicit file lists. The evidence ZIP contains only nine tables, their dictionary and the reference list. The exercise ZIP contains five tables, instructions, Python and R references, standalone Rust, a Python extension with its driver and the expected answers. No full journal papers, individual patient records, proprietary questionnaires or third-party figures are distributed.

## Environment and remaining limits

The local build used macOS 26.7.3, Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113. Arial and Georgia supplied the embedded font subsets. The builder can also locate Liberation Sans and Serif on Linux. A different font, renderer or library version can change line breaks and binary output. The Linux fallback was not exercised.

Some publisher pages presented browser checks, a supplementary download timed out and direct registry access varied. Public full text, individual figures, indexed records and original documents were used where available. Outbound addresses were checked for identity and structure. Continuous availability of every external page was not established. These checks did not include testing with a physical phone, screen reader or printer. They do not constitute independent clinical assessment.

## Standalone Rust and Python + Rust

All eight exercises agreed with the Python and R references and the saved output. E01 counts four of six OFF assessments and five of six ON assessments in the same six people. Repeated examinations do not increase the number of recipients.

From the repository root, `python3 -B tests/example_coverage.py Parkinson-Cell-Therapy-Atlas` checks the extracted [examples](output/data/PD-cell-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs Parkinson-Cell-Therapy-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).
