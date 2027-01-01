# How the evidence was selected

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Targeted clinical review · Evidence through 29 December 2026

This targeted review separates analytical detection, prognosis and the clinical value of acting on a result. It has no exhaustive screening count or pooled estimate.

## Search record

1. PubMed via NCBI ESearch, 29 December 2026. Queried `("circulating tumor DNA" OR ctDNA OR "measurable residual disease") AND (postoperative OR surveillance OR randomized OR validation) AND ("1900/01/01"[Date - Publication] : "2026/12/29"[Date - Publication])`. The service returned 5,228 matches. This was a discovery query. The result count is not a screening denominator.
2. Europe PMC REST search on the same date. Wrapped each expression below in parentheses and added `AND FIRST_PDATE:[1900-01-01 TO 2026-12-29]`. Used the first five records for orientation and counts, then looked up the named reports, title variants, PubMed IDs and DOIs. The default service broadly searches indexed material, including text beyond titles and abstracts. Its totals cannot be added to PubMed or to each other.
3. Searched ClinicalTrials.gov, author and cooperative group records, FDA decisions, labels and device reviews by study name and identifier. See [clinical study audit](trials.md) for trial-specific retrieval, dates, source conflicts and limitations. Institutional full texts supported AML definitions where publisher access was limited.

| Europe PMC discovery expression | Results at search |
| --- | --- |
| `("circulating tumor DNA" OR ctDNA OR "measurable residual disease") AND (postoperative OR surveillance OR randomized OR validation)` | 27807 |
| `(("circulating tumor DNA" OR ctDNA OR "measurable residual disease") AND (postoperative OR surveillance OR randomized OR validation)) AND (colorectal OR colon) AND (DYNAMIC OR ALTAIR OR Tie)` | 5293 |
| `(("circulating tumor DNA" OR ctDNA OR "measurable residual disease") AND (postoperative OR surveillance OR randomized OR validation)) AND (urothelial OR bladder) AND (IMvigor011 OR atezolizumab)` | 1221 |
| `("minimal residual disease" OR "measurable residual disease" OR MRD) AND (AML OR "acute myeloid leukemia") AND (NPM1 OR "flow cytometry" OR ELN-DAVID)` | 8414 |
| `("liquid biopsy" OR cfDNA OR ctDNA) AND ("clonal hematopoiesis" OR epigenomic OR "limit of detection")` | 8845 |
| `("landmark analysis" AND "guarantee-time bias") OR ("time-dependent" AND "competing risks" AND "predictive accuracy")` | 703 |

Targeted web and primary-document lookups included `ELN-DAVID 2025 AML MRD NPM1 CD45`, `AML17 course 2 Freeman marrow`, `Othman NPM1 postinduction AML17 AML19`, `Razavi high-intensity cfDNA white blood cells`, `COSMOS CRC tissue-free epigenomic`, `Signatera CDx P260004B`, `IMvigor011 761034s065`, `FDA ctDNA early-stage solid tumor guidance`, `guarantee time bias landmark` and `time dependent predictive accuracy competing risks`. The exact document identifiers, source type, version and locators are in the source records. When a web page and a PDF use different pagination, the locator names the version inspected.

## Selection and interpretation

Include reproducible primary reports or official evidence for measurements, named prospective cohorts with clear outcome ascertainment and randomized comparisons of specific strategies or interventions. Use peer-reviewed methods discussions and consensus documents for definitions. Identify differences in sampling window, tissue requirement, marker selection, missingness, assay version and participant flow. For survival comparisons retain the estimand, outcome horizon, control direction, interval and margin when relevant. Never manufacture event counts by multiplying survival estimates by denominators.

Exclude promotional performance claims, individual risk predictions, speculative management advice, pooled estimates that combine incompatible settings and numerical claims for which the underlying source could not be verified. An abstract or bibliographic index alone cannot establish treatment benefit. Registry safety populations and regulatory scope have their own definitions. Separate the US decision of May 2026 from the 2024 drug-development guidance. The 2025 ELN–DAVID update appeared in a March 2026 issue. The institutional manuscript and final journal article number some tables differently.

A targeted check used the published ALTAIR data files to compare selected counts and survival estimates with the article. Those files are separate from the fictional examples and are not redistributed. The fictional CSVs and probability calculations are isolated from the clinical results. The discussion of background, selection, missing reference outcomes, competing risks and treatment changes is an appraisal organized by question. There was no duplicate systematic screen, formal certainty grading or meta-analysis. Evidence reviewed before this cutoff can be superseded. Recheck primary sources, corrections and the governing jurisdiction before any release.

## Update check on 31 December 2026

The supplemental Europe PMC query `("DYNAMIC-III" OR "DYNAMIC trial" OR "IMvigor011" OR "ALTAIR") AND (ctDNA OR "circulating tumor DNA") AND FIRST_PDATE:[2026-12-30 TO 2026-12-31] AND SRC:MED` returned one review about prognosis in urothelial cancer. It supplied no additional primary trial comparison. The evidence horizon stays 29 December. The DYNAMIC-III protocol, analysis plan and reporting summary now clarify the definition used for recurrence-free survival. The [trial notes](trials.md) identify the conflicting versions and reconcile the abstract with Figures 1–2 and Tables 1–3. The counts in Figure 1 distinguish 968 tested participants from 961 analyzed.
