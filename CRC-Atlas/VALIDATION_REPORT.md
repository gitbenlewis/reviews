# Colorectal Cancer Atlas validation

**Review and data checks completed 28 December 2026**

[Reader](https://gitbenlewis.github.io/reviews/CRC-Atlas/) · [Guide](output/pdf/CRC-reference-guide.pdf) · [Reference index](REFERENCES.md) · [Build instructions](README.md)

The review follows adult colorectal adenocarcinoma from tissue sampling through follow-up. Two fictional cases illustrate why deficient mismatch repair can lead to different questions after colon surgery and during assessment of a rectal primary. A third follows an acquired resistance finding. Cases and laboratory simulations use invented observations. Real clinical outcomes refer to named study populations.

## What was checked

| Material | Result |
| --- | --- |
| [Chapters](output/data/chapters.csv) and [checks](output/data/quizzes.csv) | 36 chapters in six parts, 213 cited sections and 72 questions with explanations |
| [Anatomy](output/data/sites.csv), [lesions](output/data/subtypes.csv) and [assays](output/data/assays.csv) | 16 landmarks, 26 lesion or histology entries, 26 tests and 12 [fictional specimens](output/data/specimens.csv) |
| [Mechanisms](output/data/pathways.csv) and [variants](output/data/variants.csv) | 15 pathways, 14 [qualitative conditions](output/data/signaling.csv) and 21 substitutions on 14 versioned transcripts |
| [Clinical analyses](output/data/trials.csv) | 132 analysis or protocol records, 34 explicit response fractions, two protocols without posted results, 29 [therapy profiles](output/data/drugs.csv) and 21 [dated US decisions](output/data/actions.csv) |
| [Cases](output/data/cases.csv) and [labs](output/data/labs.csv) | 12 cases with 39 stages, ten labs, 19 [worked study comparisons](output/data/trialReads.csv) and six [paired exercises](examples/README.md) |
| [Evidence archive](output/data/CRC-evidence.zip) | 34 tables with 4,193 data rows and a guide to units and joins. Each of the 360 [source records](output/data/sources.csv) has a URL, locator and at least one citation. |
| [Printable reference](output/pdf/CRC-reference-guide.pdf) | 82 pages with every chapter section, 13 illustrations, all cases and all source records. The guide includes selected knowledge checks. The reader contains the full set. |

## Which samples enter each analysis?

A cohort is a group selected for a particular study or analysis. The files below describe six collections. A case, a person, a biospecimen and a reported molecular change can give different counts even in the same collection.

| Source and release or import | Eligible units and checks |
| --- | --- |
| [GDC TCGA-COAD](https://portal.gdc.cancer.gov/projects/TCGA-COAD), release 46.0 | 461 colon cases. The open-file queries returned 458 with STAR RNA counts and 428 with masked somatic mutations. The union was 459, giving 427 with both. |
| [GDC TCGA-READ](https://portal.gdc.cancer.gov/projects/TCGA-READ), release 46.0 | 172 rectal cases. RNA counts were available for 167 and masked mutations for 155. The union was 170, giving 152 with both. Two files for one case can come from different specimens. |
| [TCGA 2012 publication collection](https://www.cbioportal.org/study/summary?id=coadread_tcga_pub), 19 February 2026 | 276 specimens from 276 people. The exome list included 224. Of these, 94 had a qualifying KRAS change. This publication collection has its own eligibility rules and overlaps the larger TCGA projects. |
| [MSK clinical sequencing](https://www.cbioportal.org/study/summary?id=crc_msk_2017), 16 January 2026 | 1,134 specimens from 1,099 people. The KRAS query returned 504 changes. Counting each eligible specimen once gave 495 positive specimens. Counting people gave 486. One panel omitted TCF7L2 for 214 specimens, leaving 124 positive among 920 eligible specimens and 122 among 900 eligible people. |
| [MSK age at diagnosis](https://www.cbioportal.org/study/summary?id=crc_eo_2020), 7 January 2026 | 1,516 specimens from 1,516 people. Three failed sequencing despite list membership. A missing age group stays unassigned. For TCF7L2, another 134 specimens lacked panel coverage, leaving 196 positive among 1,379 eligible specimens. |
| [HTAN tissue series](https://www.cbioportal.org/study/summary?id=crc_hta8_htan_2024), 17 February 2026 | 83 specimens from 29 people in this portal collection. The normalized RNA list included 81 specimens. For KRT20, 25 people had both primary and metastatic tissue measurements. Eligibility can vary by marker and tissue pair. |

1. [Assay availability](output/data/availability.csv) and [pairwise overlap](output/data/overlaps.csv) reproduce the documented file or sample-list filters. Across the two MSK collections, 926 specimen keys and 946 person keys [match](output/data/shared.csv). A shared person can have different specimens in each study. Adding the groups can count material twice.
2. The [genomic table](output/data/mutations.csv) gives 864 aggregate rows across 25 genes and selected protein changes. Use [selection rules](output/data/strata.csv) and gene-specific panel membership. The collector excludes germline and silent calls, retains unspecified origin separately and counts a person once for any eligible positive specimen. The portal supplies no per-base callability guarantee. Selection and tissue sampling limit comparisons.
3. The [RNA table](output/data/expression.csv) covers 12 markers in three tissue contrasts. The source aggregates counts from single cells within each specimen and reports log1p counts per million. The calculation takes the median of repeated specimens per person and tissue, then the median of paired differences. For metastatic minus primary KRT20 this gave −0.420. Subtracting the two paired group medians gave −0.032. An observed zero for TP63 stays numeric. Absent MUC2 measurements stay blank.
4. [The collector](collect_cohorts.py) queried open GDC aggregate counts and public cBioPortal records. It processed specimen and participant keys in memory. The saved [inventory](output/data/inputs.csv) records the dates, queries and scope of each digest. The online recheck matched the snapshot. Alternate sample-list queries independently reproduced the selected KRAS, TCF7L2 and KRT20 results. No participant-level research records are included in the deliverables.

## Clinical and molecular checks

1. Matched all 246 PubMed identifiers to NCBI metadata. Checked titles and publication years. Where NCBI sorts the QUASAR trial under an individual author, the [published author list](https://pubmed.ncbi.nlm.nih.gov/18083404/) also credits the collaborative group. Matched 55 distinct NCT identifiers to registry records, including identifiers embedded in pooled reports. The count of analysis rows includes follow-up reports and separate assessments of the same people.
2. [ATOMIC](https://pubmed.ncbi.nlm.nih.gov/41880612/) randomized 355 and 357 participants after resection. The trial recorded 46 and 81 disease-free survival events. The three-year estimates account for follow-up time. For safety, four people assigned to the combination received chemotherapy alone. The correct grade 3 or 4 event fractions by treatment received are 291/346 and 240/334. The [FDA label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761034s065lbl.pdf) and the paper distinguish these groups from the 350 and 330 treatment starts by assignment.
3. [AZUR-1](https://pubmed.ncbi.nlm.nih.gov/42927858/) enrolled 154 people. Central review found a clinical complete response sustained for 12 months in 54/116 evaluable participants. Of the 55 evaluable people who achieved a complete clinical response, 54 maintained it. The analogous investigator fractions are 98/144 and 98/100. The response lab and [export](output/data/response.csv) preserve the [FDA notice](https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-dostarlimab-locally-advanced-rectal-cancer) lower bound of 27% and the different [label Table 13](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761174s015lbl.pdf#page=31) value of 37%. The two-sided exact confidence intervals round to 37–56% and 60–76%. The two assessments overlap.
4. Checked the October 2026 [US pembrolizumab label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514s191lbl.pdf) against the [earlier KEYNOTE-158 study](https://pubmed.ncbi.nlm.nih.gov/32919526/). The original tumor mutational burden analysis had ten cohorts without colorectal cancer. The label includes cohort M and gives a separate colorectal estimate in Table 113. The tumor mutational burden and mismatch repair indications have different criteria.
5. The [signed approval](https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2024/216340Orig1s005ltr.pdf) for adagrasib plus cetuximab in previously treated KRAS G12C colorectal cancer gives 21 June 2024. The [withdrawal table](https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals) lists 1 June 2024. The timeline uses the signed date. The table and [withdrawal letter](https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2026/216340Orig1s011ltr.pdf) agree on withdrawal on 1 September 2026. [AZUR-2](https://clinicaltrials.gov/study/NCT05855200) and [CIRCULATE-US](https://clinicaltrials.gov/study/NCT05174169) had no posted results at review. KRYSTAL-10 remains labeled as conference evidence. The STELLAR-303 subgroup report and the forecast review date remain sponsor updates.
6. Checked all 21 single-base substitutions using the coding sequence, exon features and altered codon from 14 RefSeq transcripts. A separate parser independently recovered 2,010 heavy-atom minima and 62 unmodeled positions across five [complexes](output/data/structures.csv). Verify [chain mapping](output/data/chains.csv) before comparing positions. For example, [5SX5](https://www.rcsb.org/structure/5SX5) chain M Arg468 maps to precursor Arg492. The observed separation from Arg468 NH2 to chain J Arg101 O is 2.807 Å. The decimals preserve the calculation and exceed experimental precision.
7. Direct checks of the 114 source URLs outside PubMed returned 109 successful responses. The two ASCO DOI destinations and two Exelixis releases blocked the direct checker, and the Australian regulator’s report timed out. Crossref metadata and indexed primary reports confirmed [CIRCULATE](https://doi.org/10.1200/JCO.2026.44.17_suppl.LBA3500) and [DESTINY-CRC02](https://doi.org/10.1200/JCO.2023.41.16_suppl.3501). The [subgroup announcement](https://ir.exelixis.com/news-releases/news-release-details/exelixis-provides-update-phase-3-stellar-303-trial-evaluating), [review update](https://ir.exelixis.com/node/27761) and [Australian evaluation](https://www.tga.gov.au/sites/default/files/auspar-trifluridine-tipiracil-180612-cer.pdf) were checked through indexed copies. Source availability can change. The guide and reader store the citations and locators, without full copies of the articles.

## Reproducing the results

Run the [build and test commands](README.md#reproduce-the-local-build) from this directory. The [cohort collector](collect_cohorts.py) uses the network only for a separate data refresh or online comparison. The reader, examples and guide build work from local files.

| Check | Result on the reviewed files |
| --- | --- |
| [Cohort tests](tests/test_cohorts.py) and [build tests](tests/test_build.py) | All 19 tests passed with Python 3.12.16, ReportLab 4.4.10 and base R 4.5.3. The build check found no stale outputs. |
| Clean build | Copied the data, reader sources, examples and build scripts to a new directory. The reader, reference index and 37 downloads matched the original 39 files byte for byte. All 34 CSV tables matched their input fields after parsing. |
| [Python](examples/crc_lab.py) and [R](examples/crc_lab.R) | Extracted the exercise archive into a new directory. The six exercises returned identical tab-separated results in both languages, with 71 data rows. |
| [Offline browser test](tests/smoke.cjs) | Node 24.24.0, Playwright 1.62.1 and Chrome 159.0.8154.113 opened a copy of the HTML by itself at widths of 320 and 1,280 pixels. Both runs exercised navigation, keyboard controls and all ten labs. All 37 embedded files matched the originals. Saving the PDF, both archives and `trials.csv` through Chrome reproduced their bytes. |

Additional checks during review covered the following areas. These checks describe the reviewed version and extend beyond the automated test suite.

1. In Chrome at 320 pixels, checked 335 screening, imaging, assay, pathway, response, blood and clinical report choices, 1,834 cohort and tissue selections and 2,072 residue positions. These 4,241 checks count interface states. The underlying study populations are described above.
2. Followed 1,264 distinct internal destinations and all 32 reader links from the README. Across 1,469 page visits, checked for duplicate element IDs, broken label references and unnamed controls. Opened each of the 360 source dialogs and checked the displayed number and source URL. The source index linked back to 1,774 uses of the records.
3. In macOS WebKit at 320, 390, 768 and 1,280 pixels, checked 768 page visits at each width, all 39 case stages, 72 chapter questions, 12 specimen questions, 360 sources and all 37 download checksums. No unexpected network requests, runtime errors or clipping were detected in those checks.
4. Inspected all 82 rendered PDF pages. Checked page outlines, 1,148 internal links, 719 numbered citations and 360 external source destinations. The text and link checks found no misplaced citation, colliding text or printed text outside the page. Page 29 distinguishes experimental resolution from distances calculated between atomic positions.

## Standalone Rust and Python + Rust

The six exercises agreed across the four programs. The screening example uses 80 true positives and 995 false positives. Dividing 80 by 1,075 gives a positive predictive value of 7.4419% in this teaching example.

From the repository root, `python3 -B tests/example_coverage.py CRC-Atlas` checks the extracted [examples](output/data/CRC-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs CRC-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

## Limits

1. This educational review covers selected evidence through 28 December 2026. It uses US screening and regulatory context alongside international studies. It has no independent clinical sign-off. Check the current label, local guidance and full study methods before clinical use.
2. The data describe selected collections. Assay availability, referral patterns, missing measurements and repeated sampling can alter the denominator. The reader offers no individual prognosis or treatment recommendation.
3. The exact build comparison used Arial and Georgia on macOS. Other font and software versions can change PDF pagination and embedded bytes. The Linux font fallback was not tested. The PDF lacks accessibility tags. Use the HTML reader for structured navigation and interactive controls. Keyboard and label checks do not establish full screen reader compatibility.
4. The tests above describe the review files. The [site catalog](https://gitbenlewis.github.io/reviews/) and [automated checks](https://github.com/gitbenlewis/reviews/actions) track the current release.
