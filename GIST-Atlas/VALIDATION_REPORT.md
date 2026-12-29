# GIST Atlas methods and checks

**Evidence reviewed through 22 December 2026**

[Reader](https://gitbenlewis.github.io/reviews/GIST-Atlas/) · [Reading routes](README.md) · [Guide](output/pdf/GIST-reference-guide.pdf) · [Source index](REFERENCES.md) · [Machine-readable evidence](output/data/GIST-evidence.zip)

## Scope of the review

This is a selective educational review of gastrointestinal stromal tumor (GIST) biology, diagnosis, clinical evidence and methods of interpreting data. It includes adult, pediatric, familial and uncommon molecular contexts. Its examples cannot determine a diagnosis, treatment or prognosis for an individual.

The review draws on primary studies, regulatory documents, clinical trial registrations, public genomic data, structures, consensus criteria and selected meeting reports. Searches combined the disease name with gene, subtype, assay, complication, drug and trial names. The biology update included a 2026 publication search in Europe PMC and a check for recent PubMed entries. Clinical searches included trial registrations, US Food and Drug Administration (FDA) records and meeting materials. The review used targeted selection with no formal risk-of-bias scoring, exhaustive screening claim or pooled estimate.

| Coverage | What was checked |
| --- | --- |
| 24 chapters, 137 sections, 48 knowledge checks | Continuous numbering, answer keys, cited explanations and chapter navigation |
| 6 sites, 13 tests, 5 fictional pathology questions, 8 subtypes, 19 variant records and 8 pathways | Site selection, mutation labels, specimen context and evidence from distinct model systems |
| 6 fictional histories across 24 stages and 7 interactive labs | Staged information, changed interpretations, missing observations and links to the evidence |
| 41 clinical analysis records, 24 distinct trial registration numbers, 8 drug profiles and 9 US actions | Cohort, comparator, assessment, endpoint, uncertainty, cutoff, safety context and regulatory language |
| 215 distinct source URLs | Ordered citations, source IDs, locators, backlinks, guide destinations and table joins |

The source number follows first citation in chapter order, then first use in the remaining tables. Entries with the same URL share an ID after the build. The consolidated locator preserves the relevant figures, tables and sections from the contributing entries. A database year can refer to the snapshot. A journal issue year can follow online publication. A published result can use a much earlier cutoff.

## Which genomic cohorts are in the explorer?

Both studies are from Memorial Sloan Kettering Cancer Center (MSK). The lists below describe the **cBioPortal collections**. Readers should use the associated publications to identify the analysis population for each research question.

| Study and portal import | Specimens available | Original question and limits |
| --- | --- | --- |
| [gist_msk_2023](https://www.cbioportal.org/study/summary?id=gist_msk_2023) · 7 January 2026 | 469 tumors from 469 people. The [all-tumor view](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk23-all/KIT/detected) includes 351 primary tumors, 113 metastases and 5 local recurrences. | [Dermawan et al.](https://pubmed.ncbi.nlm.nih.gov/37477937/) derived site-specific recurrence models using 152 primary localized gastric tumors and 80 small bowel tumors. The explorer describes the larger tissue collection. It does not refit the models. |
| [gist_msk_2025](https://www.cbioportal.org/study/summary?id=gist_msk_2025) · 20 January 2026 | 183 records for 25 people. Only 42 tumor specimens from 23 people contribute to tissue frequencies. The 141 cell-free DNA specimens stay separate. | [Kelly et al.](https://pubmed.ncbi.nlm.nih.gov/40694085/) examined circulating tumor DNA in 31 participants in a phase 2 study of imatinib plus binimetinib. That published group has its own eligibility criteria. |

The source keys for the two tissue collections overlap for 15 specimens and 19 people. The study-specific subsets also overlap their parent collections. Pooling these denominators would count some material more than once. The samples come from selected studies with different clinical settings and unequal sampling per person. The results describe these collections. They do not estimate population prevalence or compare treatment effects.

### Tissue counting rules

1. Read the sample class before the site. The 2025 liquid specimens can carry a sample type of “Tumor” while their class is `cfDNA`. Use only records with class `Tumor` for the gene frequencies. Match the sequencing sample list and reported panel for each specimen.
2. Restrict each gene to profiled specimens with the gene on panel. Of the 22 selected genes, MAX is absent from IMPACT-HEME-400. One 2025 tumor used this panel. [MAX](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk25-all/MAX/detected) therefore has 41 eligible specimens from 22 people. Panel coverage alone cannot establish per-base sensitivity.
3. Count a qualifying gene once per tumor. Use the [nine named sequence classifications](examples/README.md) in [the collector](collect_cohorts.py). Exclude records marked germline. Unspecified origin remains uncertain. This filter includes protein-altering and splice calls without assigning oncogenicity. A second call in the same gene does not add a tumor.
4. For the person-level fraction, use the number of distinct people with an eligible specimen. A person with any positive eligible tumor counts once. In the [2025 KIT example](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk25-all/KIT/detected), the tumor fraction is 41/42 and the person fraction is 22/23. Several biopsies from one person provide more chances to observe a variant.
5. Use an available gene-specific copy result and an eligible sequencing result for joint measures. A missing copy value remains missing. The source has codes of −2, −1.5 and +2 relevant here. At the initial check, the portal grouped −1.5 with −2. For [RB1 in 2023](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk23-all/RB1/portalLoss), 9 exact −2 records and 6 fractional records give 15 in the portal group. These codes describe alteration categories. A negative value cannot represent the actual number of copies.
6. For a strict sequence-or-copy union, take `pairedDetected + deepLoss + amplification − overlap` using exact source codes −2 and +2. For the two-gene partition, use specimens with both genes on panel. In 2023 there were 351 KIT-only, 50 PDGFRA-only, 2 with both and 66 with neither qualifying sequence call. The number with either is 403/469. Molecular mechanisms beyond these two calls remain possible.

### Reproducing the data

The [aggregate JSON](data/cohorts.json) is the offline input. No individual patient or sample identifiers are included. The [2023 data](https://github.com/cBioPortal/datahub/tree/d5f07cdbc33a25089222f91c6ec07a972da783a4/public/gist_msk_2023), [2025 data](https://github.com/cBioPortal/datahub/tree/d5f07cdbc33a25089222f91c6ec07a972da783a4/public/gist_msk_2025) and [panel definitions](https://github.com/cBioPortal/datahub/tree/d5f07cdbc33a25089222f91c6ec07a972da783a4/reference_data/gene_panels) refer to the same Datahub revision. The adapted `cohorts`, `subsets`, `counts` and `sharedKeys` tables are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

1. Run `python3 -B GIST-Atlas/collect_cohorts.py --check-datahub` from the repository root. The command reads the fixed revision, verifies Git LFS objects against their pointers, and recounts specimen classes, panel membership, mutations, source copy codes, overlaps and people in memory. It matched the saved results. A separate reconstruction also matched all 88 gene-by-group rows and all four two-gene partitions. The 352 browser comparisons represent four views of each row.
2. Run `python3 -B GIST-Atlas/collect_cohorts.py --check` for the live API comparison. It uses the portal’s sample lists, molecular profiles, clinical attributes and panels plus the original copy matrices. The source matrices alone cannot establish the current portal mapping of −1.5 or the current portal import dates. Two initial checks matched the saved profiles. Later requests returned HTTP 522. The pinned check succeeded independently.
3. Download the [exercise ZIP](output/data/GIST-examples.zip) to repeat calculations offline. Each language reads five summary tables. The scripts compare people with tumors, reconstruct the portal grouping, count the union and change the plasma denominator. They do not need individual data or a running API. Percentages use four decimal places for comparison. A zero denominator yields `NA`.

## Reading a molecular structure

Reference numbering uses the full human proteins [KIT P10721](https://www.uniprot.org/uniprotkb/P10721/entry) and [PDGFRA P16234](https://www.uniprot.org/uniprotkb/P16234/entry). Both have sequence version 1. UniProt entry versions were 268 and 256. The checks covered each altered reference residue and the ends of each reported deletion or duplication in the 19 variant records. Exon boundaries were checked against the coding intervals of the MANE Select transcripts [ENST00000288135.6](https://www.ensembl.org/Homo_sapiens/Transcript/Summary?t=ENST00000288135) and [ENST00000257290.10](https://www.ensembl.org/Homo_sapiens/Transcript/Summary?t=ENST00000257290). These checks establish sequence and exon labels. They cannot classify a variant as causal.

The [structure table](output/data/structures.csv) records the deposited file digests, resolution, sequence differences and compound identity. The [measurement table](output/data/measurements.csv) gives reference and observed residues, missing atoms, atom names and shortest distances. Each source links to the [RCSB Protein Data Bank](https://www.rcsb.org/) and the relevant study. The [coordinate files](data/structures/) contain selected measurements for a lightweight viewer. They omit much of the full receptors and surrounding material.

1. Use the first X-ray coordinate model and author chain A. Remove unassigned tags and linkers, hydrogen, deuterium and zero-occupancy atoms. Map residues to the human sequence and retain deposited substitutions. Trace observed alpha carbons, breaking the line at nonconsecutive positions, missing peptide atom pairs or a preceding carbonyl carbon to next nitrogen distance over 1.65 Å.
2. Use the selected drug component and the residue atoms with blank or A alternate location for the default measurement. Find the minimum Euclidean distance over available non-hydrogen atom pairs in ångströms. Display three decimals to make the computation reproducible. Experimental resolution limits interpretation. Bond lines use deposited component connectivity.
3. For [Val654 in 1T46](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/1T46/654), the A side-chain position has occupancy 0.65 and a CG1–N13 separation of 3.899 Å. The [B position](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/1T46/654/B) has occupancy 0.35 and a CG2–O29 separation of 2.902 Å. Shared backbone atoms are the same. The occupancy describes this crystal model.
4. Mark unavailable measurements explicitly. Across 80 site views, 46 have a primary distance, 30 have no selected inhibitor and four have no observed residue. The 3G0E sunitinib model lacks seven tail atoms. [8PQH](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/8PQH/842) has an engineered T674I change and a partially modeled Asp842. It cannot demonstrate binding to a D842V side chain.
5. The viewer draws selected atoms over the protein trace for visibility. Regional colors are schematic. It performs no docking, dynamics, affinity scoring or outcome prediction.

The independent coordinate check matched eight deposited file digests, 2,513 displayed backbone positions, 31 mapped construct substitutions across entries, all 46 primary distances and the alternative reading. The offline build recomputes nearest atoms from the stored coordinates. It does not fetch new structures.

## Clinical interpretation

An analysis record may represent a subgroup, follow-up report, trial design or regulatory analysis of an existing study. Cohorts can overlap. The [study table](output/data/trials.csv) keeps the denominator, assessment method, uncertainty, follow-up and eligibility together. The 11 explicit response pairs use published counts. A missing count is left blank. In particular, [0/31 evaluable participants](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-cassier) is an observed result, while [INSIGHT](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-insight) is a prospective design. Hazard ratios and medians from different studies cannot establish a treatment ranking.

| Evidence | Distinction preserved |
| --- | --- |
| [Postoperative risk](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/risk) | Six fictional resections use a defined area of 5 mm². The [historical site table](https://www.bsg.org.uk/getmedia/0f59784b-77e8-4efb-aa80-2425fd05cda8/G103-Dataset-for-stromal-tumours-2025.pdf), [modified NIH criteria](https://pubmed.ncbi.nlm.nih.gov/37129716/) and genomic research tiers have different inputs and outcomes. [Rupture](https://pubmed.ncbi.nlm.nih.gov/30868512/) is distinct from a microscopic margin. Uncertain, pretreated and out-of-scope examples withhold percentages. |
| [IMADGIST](https://pubmed.ncbi.nlm.nih.gov/39241959/) | Randomization occurred after three years of imatinib. A single hazard ratio of 0.40 is accompanied by different intervals and P values in the report. The abstract gives 0.20–0.69 and 0.0008. The results at Figure 2A give 0.19–0.80 and 0.008. The discussion gives 0.20–0.81. The atlas flags this disagreement. |
| [NAVIGATOR](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-navigator) | The [initial report](https://pubmed.ncbi.nlm.nih.gov/32615108/) and [longer follow-up](https://pubmed.ncbi.nlm.nih.gov/33465704/) give 49/56 and 51/56 in the D842V population. The [regulatory analysis](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-navigator-fda) uses 36/43 for exon 18, including 34/38 with D842V. |
| [PEAK](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-peak) | Check [the 24 November US decision](https://www.fda.gov/drugs/cancer-approvals/fda-approves-bezuclastinib-combination-sunitinib-advanced-gastrointestinal-stromal-tumors) against [the label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/221283s000lbl.pdf). The randomized population was 204 plus 209. Safety used 204 plus 208 exposed people. A pooled combination analysis included 387 people. Overall survival was immature. The [subgroup and crossover report](https://www.cogentbio.com/wp-content/uploads/ctos-2026-peak-pivotal-subgroup.pdf) used the same 30 September 2025 cutoff. |
| [StrateGIST 1](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-strategist1) | The numeric examples refer to the 15 December 2025 analysis presented in 2026. Preserve [ASCO 11501](https://ascopubs.org/doi/10.1200/JCO.2026.44.16_suppl.11501) and the confirmed response endpoint in [TPS11588](https://ascopubs.org/doi/10.1200/JCO.2026.44.16_suppl.TPS11588) separately. The [November meeting](https://ctos2026.eventscribe.net/agenda.asp?BCFO=&all=1&fa=&fb=&fc=&fd=&pfp=BrowsebyDay) listed a later analysis. The review did not verify a primary outcome table for presentation 39 and does not substitute numbers from a secondary account. |
| [Rogaratinib](https://pubmed.ncbi.nlm.nih.gov/42191879/) | The reported phase 2 cohort comprised 24 treated adults with succinate dehydrogenase-deficient GIST. Ten partial responses provide single-arm evidence. Publication in 2026 and the 1 August 2024 data cutoff are distinct. |
| [Scan exercise](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/imaging) | The first follow-up compares a single target with baseline. The [European Society of Radiology table](https://pubmed.ncbi.nlm.nih.gov/39136705/) supplies the inclusive Choi thresholds. The examples avoid exact boundaries. They distinguish diameter from attenuation, new lesions and new internal nodules. A contrast-phase mismatch precludes the attenuation comparison here. |
| [INTRIGUE plasma analysis](https://pubmed.ncbi.nlm.nih.gov/38182785/) | Figure 1 proceeds from 453 randomized to 362 analyzed, 280 with detectable circulating tumor DNA and 213 with a KIT finding. The other 91 had no analysis in this comparison. The published subgroup comparison was exploratory. The [INSIGHT registry](https://clinicaltrials.gov/study/NCT05734105) gave no posted results in its 17 December 2026 update. |

The [drug profiles](output/data/drugs.csv) and [selected regulatory actions](output/data/actions.csv) use US indications, dates and safety information. They omit many details in the prescribing information. A meeting report, a registered protocol, a regulatory decision and clinical guidance answer different questions.

## File design

| Files | How to read them |
| --- | --- |
| [Source table](output/data/sources.csv) and [reference list](REFERENCES.md) | `number` is the one-based citation in this edition. Use `id` to join a citation to the records that use it. |
| [Sections](output/data/chapters.csv), [quizzes](output/data/quizzes.csv) and [cases](output/data/cases.csv) | Chapter, section, quiz and case stage numbers start at one. The `correct` field is a zero-based index into the ordered choices, including in [specimens](output/data/specimens.csv). |
| [Evidence archive](output/data/GIST-evidence.zip) | 24 UTF-8 CSV tables with a byte order mark and 748 data rows in this edition. Quoted cells can contain line breaks. Read with a CSV parser. List fields use one item per line. The order of `refs` matches `locators` and `urls` on each row. |
| [Reader inputs](data/) and [source files](src/) | The builder reads the five named data collections and the referenced coordinates. It embeds the complete downloads, script and styles in one HTML file. No third-party scripts, patient-level downloads, analytics or remote fonts are required. |
| [Guide generator](build_guide.py) | Uses the same citation order and evidence as the reader. It produces US Letter pages with embedded fonts, linked source entries, navigation and original vector illustrations. |

## Verification record

1. **Source checks.** All 151 PubMed article identifiers matched indexed titles and journal years in Europe PMC. All 24 trial identifiers matched ClinicalTrials.gov records. The bibliographic check establishes identity. Selected claims were separately checked against primary figures, tables, abstracts, regulatory materials and registrations. Some publications provided only abstract-level detail. Numerical agreement with a source cannot remove study bias.
2. **Availability.** The eight structure pages and deposit files were retrieved. Direct automated requests to three ASCO landing pages and the CTOS program returned HTTP 403. The ASCO checks used deposited DOI abstracts, including the supplied table for 11501. The CTOS schedule supports presentation identity only. The cBioPortal timeout is recorded above. Links to external services depend on their current access policies.
3. **Offline reader.** [Browser tests](tests/smoke.cjs) on isolated HTML with network access disabled exercised both answer outcomes, staged cases, record links, search, keyboard focus, touch, the seven labs, variants, source locators and download bytes. Chrome tested widths of 320, 390, 768 and 1,280 CSS pixels. An additional 782 layout checks spanned 34 widths. All 27 Chrome downloads matched the generated bytes.
4. **Second browser engine.** The isolated file also passed macOS WebKit checks at each of those four widths. Each run exercised the 24 chapters, 53 questions, 24 case stages, 112 subject records, 215 source records, 80 structure readings, 352 group/gene/measure combinations, 23 other lab choices and 27 embedded download addresses. No external resource was requested. The repeated-selection check kept the chart current across 130 rapid changes and restored the last address after WebKit throttled history updates.
5. **Quantitative checks.** The [cohort tests](tests/test_cohorts.py) and [build tests](tests/test_build.py) passed 19 tests. Python and R in both the repository and an extracted folder with spaces produced identical 360-row outputs. Both archives passed CRC and exact membership checks. A deliberately incorrect alternate distance and a simulated browser history limit were exercised as negative controls on temporary copies.
6. **Print review.** All 50 pages were rendered to images and reviewed. A separate PDF check matched 50 outline destinations, 772 internal links, 215 source URLs and a license link. It mapped 340 citation labels to their precise index entries and checked 168 first-use links. The index also includes reader sources cited outside the print narrative. Mouse and keyboard checks do not establish screen-reader behavior. No physical iPhone, paper print or formal accessibility certification was tested.
7. **Rebuild and isolation.** A clean source-only copy reproduced all 29 generated files byte for byte. Read-only checks detected missing outputs and a changed CSV. The catalog tests passed with all eight reviews, including opening the GIST Atlas under `/reviews/`. The checksums below identify the local release files.

### Reproduction environment

The recorded build used Python 3.12.16, ReportLab 4.4.10, Arial, Arial Bold and Georgia on macOS. The generator also recognizes Liberation Sans and Liberation Serif in the Linux `liberation2` directory. Different font versions or rendering environments can change wrapping, page breaks and byte comparisons. The Linux fallback was not verified. Other checks used pypdf 6.21.4, R 4.5.3, Node.js 24.24.0, Playwright, Chrome and macOS WebKit. See the [build commands](README.md) for local reproduction.

| File | SHA-256 in the recorded environment |
| --- | --- |
| [Standalone reader](index.html) | `01cca35bee248d73d7cf07a8a495f19be2c06a0fd5c72e5dddb4b40db116f63e` |
| [Guide](output/pdf/GIST-reference-guide.pdf) | `5fd977648b003da674eac623825149a857a021fd6916516ac5b34dcf31a8eb33` |
| [Evidence](output/data/GIST-evidence.zip) | `eff86866a54f0ced7ca5de09863516b24654ad8fa3c1733716585db40f112a20` |
| [Exercises](output/data/GIST-examples.zip) | `d0531abad315328869980d725bebbd97ce45a1d24eb67cf8ea83a3c4761e9a6e` |

## Standalone Rust and Python + Rust

The four exercises preserved the person, tumor and assay definitions in the reference programs. For example, the MSK 2025 exercise counts KIT alterations in 41 of 42 eligible tumors and 22 of 23 represented people. The separate MSK 2023 observations stay in their own series.

From the repository root, `python3 -B tests/example_coverage.py GIST-Atlas` checks the extracted [examples](output/data/GIST-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs GIST-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).
