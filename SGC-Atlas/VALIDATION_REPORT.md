# Salivary gland cancer atlas · Local validation

**28 December 2026** · [Reader](index.html) · [Printable guide](output/pdf/SGC-reference-guide.pdf) · [Source list](REFERENCES.md)

This report describes the educational content and checks on a local build. It records software and evidence review. Independent clinical peer review and formal accessibility certification have not been performed.

## Source selection and interpretation

1. The review covers 24 general chapters and eight HRAS chapters. The reader includes 13 tumor profiles, four gland or site records, five assay methods, 47 glossary entries, seven cases with three observations each, ten reproducible labs, ten clinical reports, eight trial registry records and two dated US regulatory examples. These are descriptive counts for this edition.
2. Searches covered foundational studies through 28 December 2026. Sources included PubMed and Europe PMC, journal articles, ClinicalTrials.gov, NCI, professional society and pathology materials, FDA notices and product labels, a conference poster, and dated company and SEC disclosures. Of the 63 linked sources, 42 carry PubMed identifiers. Those identifiers, publication years and supplied DOIs matched the retrieved bibliographic metadata. Source notes identify the article section, result, table or reporting limitation. Access sometimes extended only to an abstract or indexed excerpts.
3. The search included salivary gland carcinoma and cancer, major and minor glands, primary site, pathology, perineural invasion, staging, functional outcomes and recurrence. Histology terms included adenoid cystic, acinic cell, secretory, mammary analogue secretory, mucoepidermoid, epithelial–myoepithelial, salivary duct and carcinoma ex pleomorphic adenoma. Marker and agent terms included HRAS, H-RAS, HRAS-m, Q61R, PIK3CA, AR, ERBB2, NTRK, tipifarnib, R115777, darlifarnib, KO-2806 and FIT-001.
4. Trial searches included NCT02383927, NCT06026410, NCT02859012, NCT02628067, NCT02122913, NCT02576431, NCT02564900 and NCT03383692. Registry status is tied to the dated parent record. The reader does not infer a specific cohort's enrollment status. The androgen blockade and trastuzumab reports share [UMIN000009437](https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000011090). The Methods in [Fushimi et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5913639/) agree with the registry. The abstract lists [a hepatocellular carcinoma study](https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000006737) in error. A report and the registry record it cites do not add two groups of patients.
5. The clinical focus is primary epithelial salivary cancer of the head and neck. Other sites, benign lesions and secondary tumors are retained where relevant to interpretation. Selected molecular studies include other sites. The review preserves the authors’ study groups. No individual participant data, external figures, raw article text or third-party recordings are distributed. Fictional cases and synthetic rows have explicit origin labels.
6. Review of use and limitations included the corrections to ESMO guidance, the ACC research classification and the squamous tipifarnib article. The WHO vocabulary, historical diagnoses and AJCC staging editions retain their own contexts. The source notes link correction records. Study evidence and US regulatory actions have distinct scopes. The selected labels and trial snapshots may change after the review date.

## Quantitative checks

| Topic | Result and limit |
| --- | --- |
| Histology within the case series | 3,751 benign + 1,988 malignant = 5,739 tumors. The same 508 mucoepidermoid cases yield 8.9% among all and 25.6% among malignant tumors. The source reports the latter at whole-percent precision. These are pathology-series proportions. [International series](https://pmc.ncbi.nlm.nih.gov/articles/PMC9729635/) |
| Denominators for EMC results | HRAS mutation in 66/83, p.Q61R in 55/66 mutants and 55/83 overall. The origin strata give 66/76 and 0/7. A separate immunostain result in 54/76 de novo cases measures a different observation. An empty filter gives no estimate. [EMC study](https://pmc.ncbi.nlm.nih.gov/articles/PMC8192334/) |
| Conditional frequencies by gene | 13/14 concerns a PIK3CA alteration given an HRAS-mutant sample. Reverse conditioning uses a separate complete simulated table. The precursor study has different selection criteria. [Molecular patterns](https://pubmed.ncbi.nlm.nih.gov/32457410/) · [Precursor origin](https://pubmed.ncbi.nlm.nih.gov/27379604/) |
| Endpoints in the ACC comparison | Randomized ACC study, 60 allocated and 54 assessed for response. Six-month PFS estimates of 73% and 23% are distinct from the 0% axitinib response rate. No individual event times were inferred. The publication specifies progression within nine months. The registry wording differs. [Publication](https://pubmed.ncbi.nlm.nih.gov/34315722/) · [Registry](https://clinicaltrials.gov/study/NCT02859012) |
| Participants in the salivary tipifarnib series | 7 protocol + 6 individual access = 13 treated. 12 were response evaluable and 1 was unevaluable. One partial response, 7 stable and 4 progressive sum to 12. The partial response gives 8.3%. Adding stable disease gives a descriptive 66.7%. Toxicity led to dose changes in 6/13. The authors analyzed VAF against size change in 11. [Full report](https://acsjournals.onlinelibrary.wiley.com/doi/full/10.1002/cncr.33036) |
| Conflicting duration estimates | For stable disease, both sections give a nine-month median. The abstract gives an upper range of 14 months and a threshold above six months. The body gives 13 months and a threshold of at least six months. Neither disputed value is used in a calculation. The 14-month ongoing partial response is separate. [Abstract](https://pubmed.ncbi.nlm.nih.gov/32557577/) · [Body](https://pmc.ncbi.nlm.nih.gov/articles/PMC8266417/) |
| Limits of using the squamous cohort | The squamous report and salivary series share a parent registry identifier. The high-VAF amendment, 20 evaluable participants and 55% response belong to the squamous analysis. No salivary threshold or combined effect was calculated. [Squamous report](https://pubmed.ncbi.nlm.nih.gov/33750196/) |
| Darlifarnib outcomes by tumor type | Monotherapy had 31 treated and 25 evaluable across sites, with 13 treated and 8 evaluable in the HRAS subset. Table 4 selected 7 with clinical benefit. Four salivary rows in that selection cannot establish a response rate. The proposed trial size is excluded from observed counts. [Poster](https://kuraoncology.com/wp-content/uploads/ESMO_2025_KO-2806_Monotherapy-Poster.pdf) · [November 2026 filing](https://www.sec.gov/Archives/edgar/data/1422143/000119312526455455/kura-20260930.htm) |

## Build and interaction checks

The local checks used Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, pdfplumber 0.11.9, R 4.5.3, Node.js 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113 on macOS. They used installed software.

| Check | Local result |
| --- | --- |
| `python3 -B build.py` and `python3 -B build.py --check` | All assembled artifacts reproducible in the tested environment. An independent temporary copy with unrelated files and a synthetic private marker gave identical bytes. |
| `python3 -B -m unittest discover -s tests -v` | 14 passed. Checks include ID and citation resolution, response and subset relationships, cases, simulations, rejection of invalid relationships, CSV round trips, archive membership, downloads, guide text and link targets. |
| Archive extraction | The evidence archive had 20 CSV files plus its dictionary and references. The examples archive had 42 entries. Both passed CRC checks. All ten Python and ten R scripts ran from the extracted files and matched the expected output without warnings. |
| `node tests/smoke.cjs` | Passed standalone offline and at a temporary loopback `/reviews/SGC-Atlas/` path. Checked 276 rendered views at 1,366 px and 166 at each of 320, 390 and 768 px. The reader shows the interpretation with each chapter example and each case finding. |
| Reader behavior | Keyboard and touch navigation, menu, search aliases, no-match handling, direct fragments, citation focus and scroll return, comparison changes, reload, reset, outcomes, alternative case evidence and download bytes passed. The browser reported no unintended external requests or runtime errors. Manual checks included back and forward, skip navigation and the printable interpretation panel. |
| Guide | Rendered the 74-page PDF, inspected page sheets and selected full-size pages, and verified extracted text, bookmarks, annotation targets, all 63 source URLs, the library link and print bounds. Linked targets were compared to the source table. Results do not guarantee future availability of external sites. |
| Repository | `python3 -B scripts/build_catalog.py --check` and `python3 -B tests/catalog.py` passed from the repository root. The published chapter is in the catalog. Drafts are excluded. Build inputs and archive members exclude planning and scratch files. |

## Standalone Rust and Python + Rust

The ten exercises agreed across the four programs. X01 uses the same 508 cases with two reference populations, yielding 8.9% of all tumors and 25.6% of malignant tumors.

From the repository root, `python3 -B tests/example_coverage.py SGC-Atlas` checks the extracted [examples](output/data/SGC-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs SGC-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## Limits

7. This is a targeted educational review. The literature search does not establish completeness, patient-level independence across papers or clinical validity of the teaching examples. Full texts and source datasets were not uniformly available. No raw study reanalysis or individual treatment comparison was attempted.
8. Chrome mobile emulation does not establish physical-device behavior, coverage of other browsers or full assistive-technology support. The PDF has selectable text and links. It has not been certified as a tagged accessibility document.
9. The site-wide published-chapter suite, hosting workflow and remote verification are outside this local draft check. The browser suite used local files and loopback only.
