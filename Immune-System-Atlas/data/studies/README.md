# Human studies behind labs 10–12

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Reviewed **28 December 2026**. [studies.json](studies.json) contains selected aggregate observations and original explanations. The atlas keeps its fictional practice tables separately. The fictional people, measured zeros, missed visits and technical exclusions do not describe any participant in these studies.

## Read a record

| Field | Meaning |
| --- | --- |
| `reviewed` | Date of the source check. Each paper describes its own study period. |
| `sources` | Bibliography keyed by `id`. Each entry includes the publication or archive, link, evidence type and location within the source. |
| `studies[].id`, `lab`, `refs` | Stable study key, lab number and source keys. Two records support lab 12. Their populations overlap. |
| `summary`, `limit`, `uncertainty`, `permissions` | Population and measurement, interpretation boundaries, uncertainty and reuse context for the study. |
| `rows[].id`, `label` | Stable row key and the observation being summarized. |
| `value`, `unit` | Published value or public archive count. Read percentages marked “approx.” at the precision given by the authors. |
| `denominator` | Group, specimen set or measurement base. For a count, `value` is the number observed. An approximate percentage cannot recover an exact numerator. |
| `locator`, `ref` | Row-specific figure, table, section or query and its key in `sources`. |

Rows were transcribed from the cited text and labeled figure values, or returned by the archive summary queries below. The atlas does not infer counts from the heights of bars. An absent row means no result was selected for this table. No unreported measurements have been filled with zeros. Arithmetic checks below are separate from reported values.

## Lab 10 · Blood or tissue?

[Domínguez Conde and colleagues, Science, 2022](https://doi.org/10.1126/science.abl5197) profiled matched tissues from deceased adult organ donors at organ recovery. The 16 sites cover the study as a whole. Some donors contributed to several sites. The [archived manuscript](https://pmc.ncbi.nlm.nih.gov/articles/PMC7612735/) reports 357,211 cells after quality checks and 329,762 immune cells. In the [supplement, page 32](https://pmc-oa-opendata.s3.amazonaws.com/PMC7612735.1/EMS144957-supplement-Supplementary_Materials.pdf#page=32), Figure S1B shows unequal donor contributions. The lower labels of Figure S1D give the predicted cell-class counts. They include 14,598 naïve B cells, 31,119 memory B cells and 8,645 plasma cells across sites. These automated labels can differ from further expert classification.

The [Human Cell Atlas project](https://explore.data.humancellatlas.org/projects/04e4292c-f62f-4098-ae9b-fd69ae002a90) was updated on 14 February 2025. Its introductory text describes an earlier six-donor, 15-site collection. The final paper and the archive’s project summary agree on **12 donors**. The archive groups some anatomical sites under broader organ labels. Its specimen counts describe what was deposited. They cannot identify who contributed usable cells to a particular cell-class comparison.

| Archive query | Donors | Specimens |
| --- | ---: | ---: |
| All sites | 12 | 100 |
| Blood | 6 | 6 |
| Lung | 10 | 10 |
| Lymph node | 12 | 21 |

### Optional online check

1. From this directory, run `python3 -B verify_hca.py` with Python 3.10 or later and internet access. [The script](verify_hca.py) requests aggregate counts only and leaves the files unchanged.
2. Expect `match` for the four rows above. The script queries the [HCA summary API](https://service.azul.data.humancellatlas.org/index/summary) with catalog `dcp60` and project `04e4292c-f62f-4098-ae9b-fd69ae002a90`. It repeats the request for each selected organ and reads `donorCount` and `specimenCount`.
3. If a count changes or the catalog retires, inspect the release and filters before comparing a newer summary. The offline labs and scripts require no online check.

## Lab 11 · Immunity across life

[Nehar-Belaid and colleagues, Nature Communications, 2026](https://doi.org/10.1038/s41467-026-73729-2) compared healthy people aged two months to 105 years. Single-cell RNA sequencing profiled peripheral blood mononuclear cells (PBMCs). Single-nucleus ATAC sequencing measured DNA accessibility in a subset. [Figure 1a and Figure 8a](https://pmc.ncbi.nlm.nih.gov/articles/PMC13408835/) use different age groups.

| Check | Interpretation |
| --- | --- |
| RNA groups | 36 + 26 + 20 + 24 + 16 + 33 + 12 = 167 participants. |
| DNA accessibility | 9 + 3 + 6 + 5 = 23 participants. Infants and children share one category. Young and middle-aged adults share another. Figure 8a gives no separate oldest-group count. |
| Sample sources | The opening Results and Methods list 95 in-house and 67 public samples, totaling 162. The Methods subsection on public cohorts instead lists 21 + 45 + 3 + 3 = 72. The latter would yield 167 with the 95 in-house samples. The paper does not resolve the discrepancy. No group of five was inferred. |
| Cell totals | Counts across the seven age groups sum to 1,191,216, as in Results. The Figure 1b caption gives 1,191,563. Neither total serves as a denominator here. |

The approximate naïve CD4 T cell percentages come directly from the Results discussion of Figure 1. Their denominator is the PBMC population in each age group. They cannot give cells per microliter of blood. Enrollment, cohort differences and prior infections can influence the patterns. A cross-sectional study cannot show how a particular person changes with age.

## Lab 12 · What did the vaccine study measure?

[Hagan and colleagues, Nature Immunology, 2022](https://doi.org/10.1038/s41590-022-01328-6) analyzed the younger adult subset of the Immune Signatures resource. Their initial analysis describes ages 18–50. In the [original figures and Methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC9869360/), compare each person's day 1 blood gene expression with their baseline. Extended Data Figure 2E uses xCell, an algorithm that infers cell composition from gene expression. Its plotted value measures the fold change in estimated B cell frequency. The counts below refer to people contributing to that panel or to a separate antibody panel.

| Product | Initial group, Fig. 1C | Day 1 RNA estimate, Extended Data Fig. 2E | Antibody pairs, Extended Data Fig. 4A |
| --- | ---: | ---: | ---: |
| Inactivated influenza | 496 | 298 | 412 |
| Live attenuated yellow fever (YF-17D) | 107 | 11 | 35 |

The antibody panel labels the later visit “Day 30” and the Methods specify day 28 ± 7 days. The overlap between the two panels is unknown. The 35 people with paired yellow fever antibody measurements cannot be assigned to every RNA visit. Neither result measures infection risk.

The abstract and Results describing Figure 4C–D report an observed peak in the yellow fever interferon-related RNA signal on day 7. The introduction of the archived manuscript instead describes days 10–14. The table follows the specific Results passage. This group-level observation cannot assign a peak day to any one person.

[Diray-Arce and colleagues, Scientific Data, 2022](https://doi.org/10.1038/s41597-022-01714-7) describe the broader 2022 release. It includes 1,405 participants and 4,795 gene expression samples in 53 cohorts from 30 studies of 24 vaccines. It describes the younger group as 18–49 years and the older group as at least 50. Keep each paper’s age labels. **Do not add the 820 people from the other analysis to this total.**

### Follow one study through both records

In [Tables 1–3 of the resource paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9584267/), select SDY269 and keep its two 2008 influenza groups separate. Tables 1 and 2 identify 80 PBMC gene expression samples for 28 inactivated-vaccine recipients and 83 for 28 live-attenuated-vaccine recipients across days 0, 3 and 7. Table 3 identifies hemagglutination inhibition (HAI) as the antibody assay. It measures how well antibodies block the virus from causing red blood cells to clump.

In [Nakaya and colleagues, Nature Immunology, 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3140559/), Figure 1a and its accompanying text report 28 paired plasma measurements per group at days 0 and 28. For each participant, the researchers used the largest fold change among the three vaccine strains. A rise of at least fourfold occurred in 22 of 28 inactivated-vaccine recipients and 4 of 28 live-attenuated-vaccine recipients. This assay definition does not establish a clinical protection threshold. The paired plasma denominator cannot be assumed for each RNA visit.

## Attribution and reuse

| Source | What the atlas uses |
| --- | --- |
| Domínguez Conde et al. and the Human Cell Atlas | The archived manuscript and [HCA data agreement](https://data.humancellatlas.org/about/data-use-agreement) specify [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas selects counts, labels the groups in plain language and links the source project. See also the [HCA release policy](https://www.humancellatlas.org/data-release-policy/). |
| Nehar-Belaid et al. | The article specifies [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/). The atlas reports selected facts in original prose and links to the paper. No article figures, supplementary tables or participant data are distributed. |
| Diray-Arce et al. | The article specifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas reorganizes selected aggregate facts by question. The [deposited resource](https://doi.org/10.6084/m9.figshare.17096978) has its own access and reuse information. |
| Hagan et al. and Nakaya et al. | No open redistribution license for the manuscripts was identified. The atlas cites selected numerical findings and provides independent fictional data for practice. |

The review used published articles and the named archive version. The [Europe PMC](https://europepmc.org/) records for PMIDs 35549406, 42297833, 36316475, 36266291 and 21743478 showed no indexed correction or retraction affecting these findings on the review date. Follow the article links for later changes. No source dataset, source figure or individual record is bundled here.

The atlas Library also offers an examples ZIP. Use its `hca` command to compare the recorded public summary in Rust or Python + Rust offline. Its `hca-online` command refreshes the comparison over HTTPS. The six simulated exercises use separate data.
