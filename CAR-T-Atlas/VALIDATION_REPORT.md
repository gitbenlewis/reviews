# CAR-T therapy · Release checks

**29 December 2026 UTC** · [Selection counts](methods/flow.md) · [Methods and limitations](methods/report.md) · [Findings](methods/results.md)

## Scientific scope

This edition is an **interim systematic review**. Screening was AI-assisted. No independent human assessment or peer review is claimed. All indexed identifiers were linked to preliminary assessment work. Most records still await an eligibility decision. The flow table reports the current status of each key. Preliminary title routes are not exclusion decisions.

| Check | What was verified | Limit |
| --- | --- | --- |
| Discovery | The repeated searches cover the same blocks and the combined identifier set was unchanged. Search links, editorial relationships, provisional DOI links, missing-title recovery and the selection log reconcile. | A same-day repeat cannot measure future indexing or completeness across sources. |
| Screening | Votes retain both assessments in the clinical sample and in a separate title queue. The clinical disagreements have an adjudication record. | A pair of title readings cannot replace independent full-text assessment. |
| Technology | Each of the 373 profiles has at least one separate feature check. The 474 checks link to the corresponding profile, dimension and source. The review preserves gaps, related versions and conflicting identifiers. | Only selected features were checked twice. Multiple profiles can share an intervention, a report or a study. |
| Clinical evidence | Checked study, report, group, time origin, endpoint, cutoff, interval, attribution and unit links for 1,014 observations. The 376 harm rows are a subset. | This tests the recorded structure. The separate source review covers selected observations. |
| Comparative evidence | A separate extraction agreed on the 14 prioritized hazard ratios and confidence intervals. The review preserves differing populations, weighted analyses and treatment switching. | Clinical certainty and risk-of-bias assessments remain preliminary. No pooled estimate was calculated. |

For examples of discrepancies, see T350 for repeated treatment, T362 for a toxicity count, T390 for a conflicting percentage and C262 for the difference between the abstract and a day 50 assessment. [Open the source register](REFERENCES.md). A cited URL can require institutional access. External availability can change.

## Reproduction

Use the [build instructions](README.md#rebuild-from-this-repository) in the checkout. The local checks used Python 3.12.16, pypdf 6.21.4, Node.js 24.24.0, Playwright 1.62.1, Chrome 159.0.8154.113 on macOS, R 4.5.3 and Cargo 1.101.0. Browser and font versions can affect exact PDF bytes.

1. `python3 -B build.py --check` compares the generated reader, ZIPs, data tables, flow, results and source list against the shipped files. The ZIPs embedded in the reader match the separate downloads. Each manifest names and hashes its own files.
2. `python3 -B -m unittest discover -s tests` runs 15 checks covering identifiers, routing, coverage, outcomes, overlapping follow-up, comparisons, teaching content, examples, links, archives and PDF structure. Population checks include BPX-601 safety versus imaging groups and the two ZUMA-3 reports with different follow-up dates.
3. `node build_guide.cjs --check` recreates the 141-page guide in an offline browser. The PDF check covers 1,057 internal links, their destinations, source URLs, page text, tag structure and link bounds. Representative pages including the contents, chapters, findings, early risk table, methods and source index were inspected visually.
4. `node tests/smoke.cjs` checks file access at 1,440, 390 and 320 CSS pixels and local HTTP at 768 pixels. The broad pass checks 658 routes, including all technology and study profiles. The three smaller passes each cover 113 routes. The checks cover navigation, diagrams, case interpretations, search, keyboard focus, touch, reduced motion, table labels, citation links, comparisons, title history, downloads and unexpected external requests. An additional 200% zoom check covered the review view.
5. From the repository root, `python3 -B tests/example_coverage.py CAR-T-Atlas` checks the extracted examples in Python, base R, Rust and Python calling Rust. The six analyses use separate reported and fictional data. The Python extension is built locally. No executable binary is distributed.
6. Repository checks use `python3 -B scripts/build_catalog.py --check`, `python3 -B tests/catalog.py`, `node tests/site.cjs` and `node tests/examples.cjs`. The public file set excludes private search caches, reviewer workspaces, plans and restricted bulk text. Only the documented reports, source metadata and review materials are included.

The browser checks used Chrome with desktop and emulated narrow or touch viewports. Actual devices, Safari, Firefox, a screen reader and a physical print run were not tested. The checks do not establish accessibility conformance, clinical validity or exhaustive technology coverage.
