# Renal Cell Carcinoma Atlas · Evidence and validation

[Reader](https://gitbenlewis.github.io/reviews/RCC-Atlas/) · [How to reproduce the review](README.md) · [Reference index](REFERENCES.md) · [Data inventory](output/data/inputs.csv)

**Review date and evidence cutoff** 28 December 2026. This selective educational review addresses adult renal epithelial tumors and diagnostic comparisons. Regulatory records cover selected US actions. The review uses dated guidelines, primary research, registry records, meeting reports, original structure depositions and published aggregate data. It does not estimate effects across studies or predict outcomes for a person.

## What was checked

| Material | Local result and scope |
| --- | --- |
| [Reader](https://gitbenlewis.github.io/reviews/RCC-Atlas/) | 30 chapters in six groups, 177 sections, nine labs, 11 diagnostic examples and ten fictional cases with four stages each. |
| [Biology](https://gitbenlewis.github.io/reviews/RCC-Atlas/#subtypes) | 11 anatomical sites, 26 assays, 28 tumor entities and comparisons, 13 variant examples, 13 pathways and two experimental structures. |
| [Populations](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/cohorts) | Eight study or project views. The three TCGA project views overlap the pathology-reviewed study, and the TRACERx analyses share participants. |
| [Clinical evidence](https://gitbenlewis.github.io/reviews/RCC-Atlas/#trials) | 138 analysis records, 20 therapy profiles and 18 dated US decisions. Of the records, 133 cite 53 distinct ClinicalTrials.gov identifiers, one cites the Chinese Clinical Trial Registry and four list no registration number. |
| [Evidence archive](output/data/RCC-evidence.zip) | 34 CSVs with 8,856 rows including sources. All keys, 75,866 cells, missing values, field names and citation joins checked against the reader. |
| [Exercise archive](output/data/RCC-examples.zip) | Four language options, instructions and seven tables. After extraction to a folder with spaces, Python and base R produced identical tab-separated output for five exercises, 56 rows plus a header. |
| [Printable guide](output/pdf/RCC-reference-guide.pdf) | 68 US Letter pages, eight illustrated plates, all chapter sections, the ten cases and all source locators. |

These counts describe this edition. The tests verify the relationships between records, the calculations and known examples.

## Source identity and access

The build combined 347 citation records into [341 numbered sources](output/data/sources.csv) by exact URL, retained the distinct locations and assigned numbers in reading order. A separate check reconciled the CSVs, reference index, source dialogs, return links and printed destinations. Numbered chapter citations link to the source register.

1. Retrieved the 217 distinct PubMed records through [Europe PMC](https://europepmc.org/). Compared normalized titles, author attribution and dates, including publication online before issue assignment. Checked the 53 NCT identifiers against [ClinicalTrials.gov](https://clinicaltrials.gov/) and ChiCTR2000032947 against the [radiotherapy publication](https://pubmed.ncbi.nlm.nih.gov/43098276/). Two rows share a [Mayo Clinic series](https://pubmed.ncbi.nlm.nih.gov/31060824/). Two others cite [surveillance](https://pubmed.ncbi.nlm.nih.gov/27498080/) and [collecting duct](https://pubmed.ncbi.nlm.nih.gov/17437788/) reports whose abstracts supply no registry number. A bibliographic match establishes identity only. The targeted numerical checks below use the reports and regulatory documents.
2. In the initial link check, requested the 111 other source URLs then listed. Of 107 HTTP 200 responses, 28 showed a browser verification page and two led to publisher redirect pages. Four requests returned HTTP 403. These included the ASCO follow-ups for LITESPARK-004, TiNivo-2 and CA209-9KU and the ESMO REPRINT report. A successful HTTP response alone does not establish access to the paper.
3. Reconciled seven meeting records through [Crossref](https://www.crossref.org/), including the abstract number prefixed to the KEYNOTE-B61 title. Checked the registry, transcript and ClinVar identifiers independently through structured records. For restricted reports, the reader identifies which figures came from a primary abstract, investigator report or meeting coverage. No claim of unrestricted full-text access is made.
4. Reviewed the [EAU 2026 pathology chapter](https://uroweb.org/guidelines/renal-cell-carcinoma/chapter/epidemiology-aetiology-and-pathology), [diagnostic chapter](https://uroweb.org/guidelines/renal-cell-carcinoma/chapter/diagnostic-evaluation), [treatment chapter](https://uroweb.org/guidelines/renal-cell-carcinoma/chapter/disease-management), [NCI hereditary cancer review](https://www.cancer.gov/types/kidney/hp/renal-cell-carcinoma-genetics) and the papers linked to individual entities. Checked grading scope, sarcomatoid and rhabdoid features, molecular confirmation, differential diagnoses and the distinction between tumor and germline testing. Historical papillary categories stay attached to their source studies.

## Populations and assays

[The collection check](collect_cohorts.py) retrieved the eight saved input versions and reproduced the stored file digests or canonical case-count digest. Its online run matched 21 assay availability rows, 63 pairwise intersections, seven histology rows, 224 gene tallies, 7,026 gene measurements and 16 summaries including the overall set. A separate spreadsheet read using openpyxl agreed on every gene value, membership, tally and median. Article counts and interpretations received a separate manual review.

| Population | Recalculation and remaining limits |
| --- | --- |
| [Genomic Data Commons](https://docs.gdc.cancer.gov/API/Users_Guide/Search_and_Retrieval/) · [filters](output/data/availability.csv) | Release 46.0. TCGA-KIRC, TCGA-KIRP and TCGA-KICH returned 537, 291 and 113 cases. A second series of 84 single-project queries agreed with the multi-project counts. The intersection uses the two counts minus their union. In KICH, 86 had copy-number files, 66 had STAR RNA counts, 66 had both, 20 had copy-number files alone and 27 had neither. Files in one case can come from different specimens. |
| [TCGA integrated analysis, Table S1](https://pubmed.ncbi.nlm.nih.gov/29617669/) · [histology](output/data/histology.csv) | The 843 reviewed tumors comprise 488 clear cell, 274 papillary and 81 chromophobe tumors. Papillary subgroups are nested. Methods mention 804 exomes. The table marks 463 + 266 + 74 = 803 mutation annotation inclusions. The atlas uses those flags. In clear cell disease, VHL entries fall from 255/463 to 254/457 when copy number and messenger RNA are required. The listed fraction rises because five unlisted tumors also leave the denominator. An unlisted entry does not establish assay sensitivity or complete coverage. |
| [TRACERx primary](https://pubmed.ncbi.nlm.nih.gov/29656894/) and [matched spread](https://pubmed.ncbi.nlm.nih.gov/29656895/) · [observations](output/data/observations.csv) | The primary series includes 101 people, 106 tumors and 1,206 regions. The 77 tumors with VHL mutations contribute to the 95 with broader pathway disruption. The matched analysis includes 38 people, 56 comparisons, 463 primary regions and 169 matched regions, including thrombus. Figure 2C combines study-specific p values. Pooling people, tumors and regions would change the units. |
| [CPTAC, Table S4](https://pubmed.ncbi.nlm.nih.gov/31675502/) · [gene summaries](output/data/programs.csv) | The study began with 110 tumors and 84 adjacent tissues. Protein analyses retained 103 and 80. The RNA–protein comparison used 103 and 72. Methods and the named worksheet rows support 7,026 genes. Results mention 7,027. The medians of gene-wise Spearman correlations are 0.43 for tumor and 0.34 for adjacent kidney. The 79 oxidative phosphorylation genes give 0.15 and 0.48. The 22 glycolysis genes give 0.63 and 0.41. Programs can overlap. These summaries cannot reconstruct the individual tissue profiles. |
| [Sunitinib spatial RNA analysis](https://pubmed.ncbi.nlm.nih.gov/43009462/) · [tissue selection](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/cohorts/g-spatial) | Separate the 50-person safety group, 41 surgical participants, 46 assessed for efficacy and 23 selected for tissue analysis. Response was 17/46 in the efficacy group and 11/23 in the tissue subset. The resection samples were obtained during cycle two, after exposure. They cannot validate a pretreatment response predictor. |

## Variants, coordinates and models

1. Independently translated all [13 variant examples](output/data/variants.csv) using the coding sequence and exon features of eight versioned RefSeq transcripts. Checked the duplicated bases in FH and the FLCN frameshift. Matched all nine cited ClinVar variation IDs to their transcript-level names. Sequence agreement leaves pathogenicity, inherited status and drug sensitivity as separate questions.
2. Compared the original PDB files against independently parsed mmCIF records for [1LM8](https://www.rcsb.org/structure/1LM8) and [7W80](https://www.rcsb.org/structure/7W80). Checked species, assembly operators, chain ranges, author numbering, gaps, target components, atom lists and connectivity. Both use the identity operator for assembly 1. The human VHL complex has a HIF-1α peptide and a resolution of 1.85 Å. The mouse HIF-2 complex contains belzutifan. Its deposited PDB resolution of 2.75 Å rounds the mmCIF value of 2.754 Å.
3. Recomputed all [520 focal positions](output/data/measurements.csv) using Biopython and NumPy. There are 441 measurable positions, including seven with incomplete atom sets. The other 79 retain blank distances. VHL Tyr98 OH to hydroxyproline 564 O measures 2.700 Å. Mouse EPAS1 Met252 CG to ligand 72Q F2 measures 3.099 Å. Rotation does not change these distances. A missing side chain could conceal a closer atom. A distance cannot establish affinity or a clinical effect.
4. Rechecked all eight combinations of oxygen, functional VHL and HIF-2 pairing inhibition. The qualitative model assumes synthesis of both α subunits and available partners and cofactors. It separates stabilization from transcriptional competence. In the sampling simulation, a failed PBRM1 test in region C stays unknown until the fictional ground truth is requested. Mixture controls keep cell fractions nonnegative and separate assay scales. Missing follow-up visits remain gaps.

## Clinical comparisons

[The analysis table](output/data/trials.csv) preserves setting, biomarker, comparator, assessment, cutoff, uncertainty, safety and limitations. The [15 worked comparisons](output/data/trialReads.csv) include reports from the same trial. Reviewers compared the analyses against primary reports, FDA indications and trial tables, registry records and available meeting material. The following checks illustrate where changing the population or endpoint changes the conclusion.

1. **After surgery.** [KEYNOTE-564](https://pubmed.ncbi.nlm.nih.gov/38631003/) tested pembrolizumab against placebo. [LITESPARK-022](https://pubmed.ncbi.nlm.nih.gov/42384869/) evaluated adding belzutifan to pembrolizumab. Separate disease-free survival and immature overall survival results are shown for the latter. Checked the [12 June US decision](https://www.fda.gov/drugs/cancer-approvals/fda-approves-belzutifan-pembrolizumab-adjuvant-treatment-renal-cell-carcinoma). Seven-year KEYNOTE-564 estimates rely in part on [meeting coverage](https://oncodaily.com/genitourinary-oncology/keynote-564-esmo) alongside the [investigator report](https://physicianresources.dana-farber.org/videos/esmo26-toni-choueiri-md-on-keynote-564).
2. **After prior treatment.** In LITESPARK-005, 374 and 372 people were randomized. [FDA Table 18](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215383s013lbl.pdf) reports responses in 82 of 373 and 13 of 364 participants with measurable disease. The descriptive difference is 18.4 percentage points when calculated before rounding. The [21 December final report](https://pubmed.ncbi.nlm.nih.gov/43223352/) and the earlier presentation concern the same trial. Progression and overall survival have separate results.
3. **Treatment history.** For LITESPARK-011, the [interim publication](https://pubmed.ncbi.nlm.nih.gov/42586114/), [24 September US decision](https://www.fda.gov/drugs/cancer-approvals/fda-approves-belzutifan-combination-lenvatinib-advanced-renal-cell-carcinoma-clear-cell-component) and [final analysis](https://pubmed.ncbi.nlm.nih.gov/42927855/) retain their own estimates and intervals. The overall survival result missed its prespecified boundary. The [first-line LITESPARK-012 trial](https://pubmed.ncbi.nlm.nih.gov/42927856/) tested a different addition to a different control and did not show the specified progression benefit.
4. **Histology and safety.** [SUNNIFORECAST](https://pubmed.ncbi.nlm.nih.gov/42235464/) reports 127 centrally confirmed papillary cases. The listed reclassifications from 173 local diagnoses, with 56 removed and three added, do not reconcile to 127. Kept the reported analysis population and distinguished the treated groups. The [hereditary and sporadic papillary cohorts](https://pubmed.ncbi.nlm.nih.gov/40532152/) retain 31/43 and 14/40 separately. Their shared safety population cannot support a rate for either subgroup by itself.
5. **Repeated and early reports.** [CA209-9KU](https://doi.org/10.1200/JCO.2026.44.16_suppl.4521) expanded cohort 1 from 40 to 53. Its seven-person chromophobe cohort retains an explicit zero response count. [PAPMET2](https://doi.org/10.1016/j.annonc.2026.08.3844) and [REPRINT](https://doi.org/10.1016/j.annonc.2026.08.3865) have incomplete safety detail in the accessible primary excerpts. The [renal medullary carcinoma protocol](https://cdn.clinicaltrials.gov/large-docs/58/NCT03274258/Prot_SAP_000.pdf) counts subsequent therapy in its progression endpoint.
6. **Unreported outcomes.** The records for [PROBE](https://gitbenlewis.github.io/reviews/RCC-Atlas/#trials/c-probe), [SAMETA](https://gitbenlewis.github.io/reviews/RCC-Atlas/#trials/c-sameta) and [STELLAR-304](https://gitbenlewis.github.io/reviews/RCC-Atlas/#trials/c-stellar304-pfs) represent four planned analyses with no results posted in the checked registries. Across the trial table, 17 rows contain both response numerator and denominator. Blank fields remain blank when a report lacks a supported pair. The examples never infer counts from rounded percentages.
7. **Assignment and exposure.** In CLEAR, the [primary report](https://pubmed.ncbi.nlm.nih.gov/33616314/) and [participant flow](https://clinicaltrials.gov/study/NCT02811861?tab=results) distinguish 355 assigned to lenvatinib plus pembrolizumab from 352 treated. In the lenvatinib plus everolimus and sunitinib arms, 357 and 357 were assigned and 355 and 340 were treated.
8. **CA209-9KU safety.** In [cohort 1 at longer follow-up](https://gitbenlewis.github.io/reviews/RCC-Atlas/#trials/c-ncc-update), 20 of 40 participants had grade 3–4 treatment-related adverse events and 13 stopped both drugs because of toxicity. The [journal correction](https://doi.org/10.1016/j.eururo.2024.10.002) reconciles the published text with [Supplementary Tables 2 and 4 (DOCX)](https://ars.els-cdn.com/content/image/1-s2.0-S0302283824026435-mmc1.docx). The initial two-cohort safety analysis and the later expansion use different populations.
9. **PROSPER.** [Figure 1](https://ars.els-cdn.com/content/image/1-s2.0-S1470204524002110-gr1.jpg) distinguishes assignment (404 and 415), confirmed RCC (381 and 399) and the safety analysis (366 and 387). Surgery alone could qualify a participant for the nivolumab arm’s safety analysis. [Figure 2](https://ars.els-cdn.com/content/image/1-s2.0-S1470204524002110-gr2.jpg) gives HR 0.94 (95% CI 0.74–1.21). The [deposited report](https://pmc.ncbi.nlm.nih.gov/articles/PMC11323681/) and [registry](https://clinicaltrials.gov/study/NCT03055013?tab=results) give HR 0.95 (0.74–1.22). The [amended appendix](https://ars.els-cdn.com/content/image/1-s2.0-S1470204524002110-mmc1.pdf) confirms 24 November 2025 as the amendment date. The [notice](https://pubmed.ncbi.nlm.nih.gov/41308686/) describes changes to patient counts and the appendix without attributing the difference in hazard ratios.
10. **LITESPARK-004.** At median follow-up of 49.9 months, the [clinical report](https://pubmed.ncbi.nlm.nih.gov/40228516/) counts 13 grade 3 treatment-related events in 11 people. In [Supplementary Table 3](https://ars.els-cdn.com/content/image/1-s2.0-S1470204525000993-mmc1.pdf#page=7), the two renal response columns sum to 41 of 61. The appendix records a revision on 30 June 2025. The [notice](https://pubmed.ncbi.nlm.nih.gov/40609591/) index does not establish the affected field.

11. **KEYNOTE-564.** The published [3589RO excerpt](https://www.sciencedirect.com/science/article/abs/pii/S0923753426053408) supplies the disease-free result and survival event counts at 85.9 months. The [presented slides](https://kolpulse.com/kol-pulse-esmo26-slides-gu) supply the seven-year survival estimates and safety totals. The [journal](https://pubmed.ncbi.nlm.nih.gov/38631003/) and abstract number the positive survival analysis differently. [Protocol Table 5](https://cdn.clinicaltrials.gov/large-docs/34/NCT03142334/Prot_SAP_000.pdf#page=166) and the [CADTH review after Table 9](https://www.ncbi.nlm.nih.gov/books/NBK601747/) document an added efficacy update. The September 2023 cutoff and 141 deaths identify the estimate without assuming why the labels differ.

## Local verification

| Check | Observed result |
| --- | --- |
| Build and compare | Generated the reader, reference index, guide, archives and CSVs in a clean folder containing only inputs. All 39 files matched byte for byte with differing Python hash seeds. A missing guide and an altered trial table produced a nonzero check result identifying both paths. The check left the tree unchanged. A fresh build restored the original bytes. |
| Earlier browser review | The previous edition was tested with only `index.html` in an isolated folder. Chrome and macOS WebKit each passed at 320, 390, 768 and 1280 CSS pixels. At each width in each engine, checked 308 record and chapter visits, 72 navigation and case visits including every stage, all source pages, and each embedded download against the saved file. No horizontal page overflow, orphaned source or script errors were observed. |
| Earlier lab checks | Each engine and width passed 59 control interactions and a separate sweep of 725 states. Covered sampling, all specimens and oxygen states, structures, study denominators, expression, 80 combinations of extent and context, both follow-up series, the full set of trial reports and all worked comparisons in either order. A separate review covered 192 sampling states and 1,136 structural views. |
| Input and accessibility | Checked visible keyboard focus and return from dialogs, accessible control names, specimen interpretations, keyboard rotation and emulated touch. Reopened a rotated structure with its position, angle and zoom intact. Gaps in the time series do not draw a measurement. |
| Downloads | Compared all 37 embedded files with the files on disk. The browser test also saves three files per width and compares their bytes. |
| Print | Checked text bounds and link destinations on all 68 pages. The guide has 882 internal links, 341 source URLs, a license link and the library link. It includes all 177 sections, case observations and interpretations, and source locators. |
| Repository | Checked the catalog before and after adding the RCC entry. Local site tests covered all eleven reviews, existing offline cases, filtering and narrow-width interactions. |

The authoring and review roles checked each other’s work. Corrections included separating assigned and treated populations, preserving a failed assay in the simulation, keeping arm labels with their counts when reversing a comparison, bounding an incomplete mixture URL, and moving keyboard focus to the selected visit. The revised versions passed the corresponding checks.

## Reproduction and limits

The local build used macOS 26.7.3, Python 3.12.16, ReportLab 4.4.10, zlib 1.2.12 and the macOS Arial and Georgia fonts. The paired examples used base R 4.5.3. The automated browser test used Node.js 24.24.0, Playwright 1.62.1 and Chrome 159. Separate checks ran in macOS WKWebView.

From the repository root, the following checks passed. The online collection command requires network access and a working certificate store. All other chapter build and test commands use local material.

```sh
python3 -B RCC-Atlas/build.py
python3 -B RCC-Atlas/build.py --check
python3 -B -m unittest discover -s RCC-Atlas/tests
node --check RCC-Atlas/tests/smoke.cjs
node RCC-Atlas/tests/smoke.cjs
python3 -B RCC-Atlas/collect_cohorts.py --check
python3 -B scripts/build_catalog.py --check
python3 -B tests/catalog.py
node tests/site.cjs
```

The Python suite passed all 18 tests with R available. The [reader test](tests/smoke.cjs) ran against a copy containing only the HTML file at 320 and 1280 pixels. It exercises all nine labs and verifies the downloads, including three actual saves per width. The earlier edition also received four-width runs, a separate documentation link review, a full download series, independent source checks and a page-by-page print review.

The reader, tables, extracted archives and PDF text, links and metadata were checked for local paths, private planning material and participant or specimen identifiers. The distribution includes aggregate results, gene summaries, experimental coordinates and explicitly fictional teaching records. Opening source articles still requires a network connection and may require publisher access.

Reviewers did not test physical mobile devices, assistive screen readers, printed copies or the Linux font fallback. The alternate fonts may change wrapping and file hashes. These checks describe the files in this edition. External sites and registry entries may change after the review date.

## Standalone Rust and Python + Rust

The five exercises agreed across the four programs. Requiring both assays changes the VHL numerator from 255 to 254 and the eligible denominator from 463 to 457. This check catches accidental reuse of the single-assay denominator.

From the repository root, `python3 -B tests/example_coverage.py RCC-Atlas` checks the extracted [examples](output/data/RCC-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs RCC-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## SHA-256 digests

| File | Digest |
| --- | --- |
| [index.html](index.html) | `1fe81802ba8fb2cd21fb0250a26c7b9f905f1b40f3b3e67dea7a4b7b48eec694` |
| [REFERENCES.md](REFERENCES.md) | `6282ce9d0f062648d1bb0d77059cb0ab4cf40f0c1918a494f8b17fe27b520809` |
| [RCC-reference-guide.pdf](output/pdf/RCC-reference-guide.pdf) | `12e8b2b0f34cc3ace5f5378ee6d19c9f6e4436ede739bcde0a1cd8e906e86340` |
| [RCC-evidence.zip](output/data/RCC-evidence.zip) | `e28b0c9eba463fe7608963610b6b9450eb95f11f189626ef717f789550569bb5` |
| [RCC-examples.zip](output/data/RCC-examples.zip) | `101a8dd36df5a482f23d470874799a9d227f6d546e43d92762672d17b0538781` |
| Tab-separated output from either script | `699799b30de21e6a29edb62e0027e99e79a7270fc735fcd236d1cf38bf9dc863` |
