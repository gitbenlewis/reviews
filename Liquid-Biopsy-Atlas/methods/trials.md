# How to read the study tables

**Evidence through 29 December 2026 UTC** · Sources rechecked on 31 December 2026. This targeted clinical review separates the prognostic value of circulating tumor DNA (ctDNA), the clinical value of a testing strategy and the effect of treatment among eligible people selected by the result.

## Sources and search

1. We looked for a surgical population, an explicit postoperative test window and a defined comparison or follow-up group. We retained a prospective prognostic cohort, two strategy trials and two trials restricted to eligible participants with detected ctDNA. We retained favorable, inconclusive and unfavorable results, including harms. We excluded laboratory studies, simulation, commentary and cost models from the outcome tables. We kept related reports under the same study. No cross-study estimate was calculated.
2. We used [Europe PMC](https://europepmc.org/RestfulWebService) to search PubMed-indexed records. The first query returned 662 matches and the update query 71. They overlap. We traced the named study families and relevant updates. We did not screen every match or conduct a systematic review. Counts depend on index updates.
3. For each PubMed identifier (PMID) in the table below we checked the Europe PMC core record using `EXT_ID:<PMID> AND SRC:MED`. These records linked to commentary. They showed no indexed correction or retraction of these reports on the search date. That check cannot exclude a later amendment. We used the full article or manuscript where available. We checked primary trial data against ClinicalTrials.gov, regulatory tables or trial-group and congress summaries where indicated. An abstract alone cannot establish efficacy here.
4. We reviewed the posted [ALTAIR record](https://clinicaltrials.gov/study/NCT04457297?tab=results) dated 21 January 2026 and [IMvigor011 record](https://clinicaltrials.gov/study/NCT04660344?tab=results) dated 6 November 2026 using the ClinicalTrials.gov v2 study endpoint. Fields included participant flow, eligibility, outcome groups, assessment windows and adverse events. We used the Australian and New Zealand registration numbers printed in the papers to identify their trials. Registry endpoints here refer to published analyses, which can predate later updates.

### Index searches

```text
("circulating tumor DNA" OR ctDNA OR "measurable residual disease") AND (postoperative OR surveillance OR randomized OR validation) AND ("DYNAMIC-III" OR "DYNAMIC trial" OR "IMvigor011" OR "ALTAIR" OR "stage II colon") AND FIRST_PDATE:[2016-01-01 TO 2026-12-29] AND SRC:MED

("DYNAMIC-III" OR "DYNAMIC trial" OR "IMvigor011" OR "ALTAIR") AND (ctDNA OR "circulating tumor DNA") AND PUB_YEAR:2026 AND (FIRST_PDATE:[2026-01-01 TO 2026-12-29]) AND SRC:MED NOT PUB_TYPE:"Review"
```

### Targeted web checks

These searches located the supporting trial and congress records. Numbers in search terms were leads to check, including candidate values subsequently rejected.

```text
site:gicancer.org.au DYNAMIC III trial stage III results numbers 1040 1002 968 ctDNA patients follow up
site:esmo.org DYNAMIC-III ctDNA stage III 2025 LBA de-escalation margin 85.3 88.1 Tie - non-inferiority 353
"DYNAMIC-III" ctDNA "266" patients "51%" "61%" 95% CI 1.17 stage III 2026 escalation hazard ratio n= experimental arm 133
"DYNAMIC-III" ctDNA "51%" 2025 ESMO adjuvant 61% 266 trial stage III Tie escalation primary "51" "61" 2025 ctDNA-positive cohort 2-year 51% 130 arm
"1.05" "management" DYNAMIC 5-year ctDNA standard arm reference hazard ratio "HR" death 0.47
"IMvigor011" "median follow-up" randomization "15 June 2025" "357" Powles phase III 2025 filetype:pdf
site:roche.com IMvigor011 Powles 357 ctDNA negative outcomes DFS 12 24 months 761 patients June 2025
"IMvigor011" "761" data cutoff 2025 trial "surveillance" persistent 357 250 positive enroll median follow-up site:nejm.org
"42843562" GALAXY exclusion number tested eligibility trifluridine post operative ALTAIR 2026 ctDNA Japan participants 1,104
"s41591-025-04030-w" author manuscript version open access unpublished repository Melbourne minerva Peter Mac full text Tie Australia
"Circulating tumor DNA-guided adjuvant therapy in locally advanced colon cancer" "ctDNA-positive" "51%" filetype:pdf accepted manuscript
```

Supplementary checks on 29 December 2026 included `site:annalsofoncology.org "LBA9" "353" "RFS" "DYNAMIC-III" reduction oxaliplatin 2025`, `"IMvigor011" "95.4%" "88.4%" persistently negative ESMO 2025 Ann Oncol 357 1-year 2 years` and searches for the indexed full report by DOI. The two congress abstracts corroborate selected fields. They belong to existing study records.

### Report map

| Study and registration | Indexed report and direct source | What to inspect |
| --- | --- | --- |
| DYNAMIC · ACTRN12615000381583 | [PMID 35657320](https://pmc.ncbi.nlm.nih.gov/articles/PMC9701133/) | 2022 Methods, analysis population, Table 2, Fig. 2a–b |
| Same study and participants | [PMID 40055522](https://pmc.ncbi.nlm.nih.gov/articles/PMC12974608/) | 2025 Results, Figs. 1 and 2a,c, Extended Data Table 1 and cutoff in statistical analysis |
| DYNAMIC-III · ACTRN12617001566325 | [PMID 41115959](https://pubmed.ncbi.nlm.nih.gov/41115959/) | [Fig. 1](https://www.nature.com/articles/s41591-025-04030-w/figures/1) participant flow, [Fig. 2](https://www.nature.com/articles/s41591-025-04030-w/figures/2) survival, [Table 2](https://www.nature.com/articles/s41591-025-04030-w/tables/2) treatment and [Table 3](https://www.nature.com/articles/s41591-025-04030-w/tables/3) toxicity |
| ALTAIR · NCT04457297 | [PMID 42260101](https://pmc.ncbi.nlm.nih.gov/articles/PMC13375530/) | Patient cohort, Table 1, Fig. 2a, Extended Data Fig. 4b, Table 3, endpoint and safety definitions in Methods |
| IMvigor011 · NCT04660344 | [PMID 41124204](https://pubmed.ncbi.nlm.nih.gov/41124204/) | [FDA device review P260004](https://www.accessdata.fda.gov/cdrh_docs/pdf26/P260004B.pdf#page=50), pp. 50–51 and Table 32, registry flow and serious events |
| Tie et al. · ACTRN12612000326897 | [PMID 27384348](https://pmc.ncbi.nlm.nih.gov/articles/PMC5346159/) | Enrollment, Figs. 1, 2a and 4b, serial follow-up, methods and discussion of blinding |

## Reading the files

1. In `studies.csv`, `study_id` identifies the study. The `screened` field gives the earliest documented population, which may be enrolled participants or a parent cohort. Its note sets the scope. The `assay_evaluable` field can cover a single arm or a selected trial subset. Read its note before doing arithmetic. Assignment can precede testing. The four counts do not necessarily form a sequence of exclusions.
2. In `results.csv`, each `result_id` identifies a finding. `report_id` identifies the publication and `population_id` the analysis group. A population may recur for several endpoints. Each `source_ids` list uses a vertical bar between keys in `trials_sources.json`. The first result source is the report. Other sources document checks or access gaps.
3. A numerator counts people only where a corresponding count is known. A denominator gives the relevant group size when verified. An empty field means unavailable or inapplicable. Zero randomized means no randomization. A survival estimate incorporates participants whose observation ended before the horizon. Do not recover counts by multiplying that estimate by the group size.
4. An absolute survival difference of zero and a hazard ratio of one each indicate no difference on their respective scales. The hazard ratio compares event rates among those still at risk over follow-up. A confidence interval describes uncertainty in a population estimate. The middle 50% of observed lead times describes variation between observations. These intervals answer different questions.
5. In a noninferiority trial the lower confidence bound for guided minus standard survival must clear the prespecified negative margin. A result below the margin leaves a clinically important loss possible. A superiority trial asks whether an intervention improves an outcome. A nominally favorable result from a later analysis does not replace the original comparison.

## Interpretation checks

### DYNAMIC

Randomization followed confirmation of adequate tumor tissue and the week 4 specimen. Eligibility and availability of both postoperative specimens reduced the analysis from 455 randomized to 441. The guided arm had 291 successful assays. One participant who tested positive omitted chemotherapy and one who tested negative received it. The relative risk for receiving chemotherapy in Table 2 is standard divided by guided, (41/147) / (45/294) = 1.82. The primary report did not assess adverse events.

Recurrence-free survival counted recurrence or death from any cause from randomization. People without an event were censored when last known disease free. The prespecified two-year margin of −8.5 percentage points applies to that endpoint. A separate analysis of recurrence within two years had a different margin. The later report supplies more precise five-year percentages in Results than in its abstract. Its overall survival hazard ratio has no explicit reference arm in the accessible text. We show the difference between the rounded survival rates to indicate direction without assigning a reference arm to that ratio.

### DYNAMIC-III

[Figure 1](https://www.nature.com/articles/s41591-025-04030-w/figures/1) separates postoperative testing from the analysis of recurrence-free survival (RFS). Of 1,040 enrolled, 23 did not meet the criteria and 15 withdrew before randomization. The diagram gives the following counts.

| Participant group | Guided | Standard | Total |
| --- | ---: | ---: | ---: |
| Assigned | 502 | 500 | 1,002 |
| Test failed | 3 | 7 | 10 |
| Withdrew before blood collection | 2 | 5 | 7 |
| Ineligible due to metastatic disease | 11 | 6 | 17 |
| Evaluable postoperative test | 486 | 482 | 968 |
| Negative test | 355 | 351 | 706 |
| Positive test | 131 | 131 | 262 |
| Withdrew before treatment, negative group | 2 | 2 | 4 |
| Withdrew before treatment, positive group | 2 | 1 | 3 |
| Negative group in the RFS analysis | 353 | 349 | 702 |
| Positive group in the RFS analysis | 129 | 130 | 259 |
| Analyzed across both groups | 482 | 479 | 961 |

The [abstract](https://pubmed.ncbi.nlm.nih.gov/41115959/) pairs 702 negative participants with 968 evaluable patients. Those counts come from different rows of the flow diagram. Subtracting them would misclassify four negative participants who withdrew before treatment. The authors call the 961-person analysis intention-to-treat. It excludes 41 of the 1,002 people assigned. [Table 1](https://www.nature.com/articles/s41591-025-04030-w/tables/1) and the initial risk sets in Figure 2 agree with these four analysis groups.

[Figure 2a–b](https://www.nature.com/articles/s41591-025-04030-w/figures/2) reports the negative group’s three-year RFS difference of −2.8 percentage points, guided minus standard. The two-sided 95% confidence interval runs from −8.0 to +2.3 points. The [trial group](https://gicancer.org.au/news/dynamic-iii-trial-results/) also reports the one-sided 97.5% lower bound of −8.0. That bound fell below the prespecified −7.5-point margin.

[Table 2](https://www.nature.com/articles/s41591-025-04030-w/tables/2), under chemotherapy received, separates three- and six-month oxaliplatin doublets. The guided group had 117 + 6 recipients among 353 (34.8%). Standard care had 166 + 143 among 349 (88.54% before rounding to one decimal). The abstract’s 88.6% equals the sum of the two displayed category percentages, 47.6% and 41.0%. The export retains the published percentages and the table-derived counts. The calculation explains why dividing 309 by 349 gives 88.5% to one decimal. It does not establish how the authors calculated the percentage.

[Table 3](https://www.nature.com/articles/s41591-025-04030-w/tables/3) counts 22/353 versus 37/349 negative participants with a grade 3 or 4 treatment-related adverse event of special interest (6.2% versus 10.6%, P = 0.037). Footnote a mentions six grade 5 events separately. The [ESMO report](https://www.esmo.org/insights-by-esmo/all-news/ctdna-guided-adjuvant-chemotherapy-in-colon-cancer-not-ready-for-prime-time) uses broader grade wording. The export follows the journal row. Its counts cannot be extended to all severe toxicity.

The [protocol and analysis plan](https://static-content.springer.com/esm/art%3A10.1038%2Fs41591-025-04030-w/MediaObjects/41591_2025_4030_MOESM1_ESM.pdf#page=63) identify febrile neutropenia, diarrhea, oral mucositis, nausea and vomiting as selected events (PDF pp. 43 and 63, sections 14.5 and 3.8). Grading used CTCAE v5.0. Under section 5 (pp. 64–65), the safety comparison by allocation includes negative participants who received no chemotherapy. The exact event observation window remains unverified. The time allowed for reporting a hospitalization does not define that window.

The [LBA9 congress PDF](https://s3.eu-central-1.amazonaws.com/m-anage.com.storage.esmo/static/esmo2025_abstracts/LBA9.html.pdf) (page 1, [published abstract](https://doi.org/10.1016/j.annonc.2025.09.038)) gives a median follow-up of 45 months for the negative group. The [presentation slide reproduced on page 101](https://www.pharmastar.it/binary_files/pdfmultimediali/PDF_ESMO_04_57242.pdf#page=101) reports 47 months and a 29 July 2025 database lock. It shows 63 events among 353 and 45 among 349 over follow-up. The journal reports a median of 47 months overall. Matching rounded survival estimates cannot establish the journal cutoff. Median follow-up also cannot identify a safety observation window. The abstract confirms the negative analysis arm sizes, exposure percentages and one-sided lower bound. It places 702 beside 968 as the journal abstract does. Figure 1 resolves the two populations. For toxicity, the congress abstract uses grade 3 or higher. Table 3 specifies grades 3 or 4.

The [published reporting summary](https://static-content.springer.com/esm/art%3A10.1038%2Fs41591-025-04030-w/MediaObjects/41591_2025_4030_MOESM2_ESM.pdf#page=3) dated 24 September 2025 defines the analysis on PDF page 3 under Outcomes. Recurrence-free survival starts at randomization. Confirmed recurrence or death from any cause counts as an event. Follow-up without an event ends at the last assessment. Page 2 gives the 7.5-point margin.

An earlier [protocol and statistical analysis plan](https://static-content.springer.com/esm/art%3A10.1038%2Fs41591-025-04030-w/MediaObjects/41591_2025_4030_MOESM1_ESM.pdf#page=62) document shows why the endpoint version matters. Protocol v8 of 18 September 2023 on PDF page 47 would censor deaths from causes other than colon cancer. The later analysis plan v1 of 11 November 2024 on PDF pages 62–63 counts those deaths as events. Section 8.5 on PDF page 66 specifies the negative group’s three-year comparison and one-sided 97.5% lower bound. This review uses the reporting summary for the published analysis.

[Figure 2c–d](https://www.nature.com/articles/s41591-025-04030-w/figures/2) gives two-year RFS of 51.1% with escalation and 60.8% with standard care in the positive group. The abstract rounds these to 51% and 61%. The hazard ratio for escalation versus standard care was 1.16 (95% confidence interval 0.87 to 1.53). The 71 and 64 events in panel d cover follow-up. They cannot serve as two-year event counts. The [earlier positive-group presentation](https://doi.org/10.1200/JCO.2025.43.16_suppl.3503) included 129 and 130 participants but reported 52% versus 61% at a median 42.2 months. The [ASCO slide reproduced on page 40](https://omnioncology.net/wp-content/uploads/2025/11/Strickler-ctDNA-for-MRD-NOV2025.pdf#page=40) gives 14 November 2024 as the cutoff. It reports 66 and 62 events, a hazard ratio of 1.11 (90% confidence interval 0.83 to 1.48) and P = 0.57. The journal analysis includes seven more events and uses a 95% interval. The two analyses follow the same comparison. The [secondary review](https://pmc.ncbi.nlm.nih.gov/articles/PMC13631563/) at reference 34 corroborates the later rounded percentages.

On 31 December 2026, the journal landing page, PubMed, Europe PMC and Crossref showed no linked correction to this report. We checked the original figures, tables, protocol, statistical analysis plan and reporting summary. The full narrative and final calendar cutoff were unavailable. On 1 January 2027, we checked the conference figures, ALTAIR and IMvigor011 plans, and the serial marker supplement against the selected reports. The evidence cutoff remains 29 December 2026.

### ALTAIR

The [full report](https://www.nature.com/articles/s41591-026-04428-0) specifies stages I–IV in the trial design section of Methods. [Table 1](https://www.nature.com/articles/s41591-026-04428-0/tables/1) lists these stages. The abstract describes eligibility as stages 0–IV. The table here follows the Methods and baseline data. It makes no separate inference about stage 0.

The authors report that 1,104 of 5,514 people enrolled in GALAXY during accrual had a positive result at some point. The publication does not establish how many of all entrants had interpretable tests at comparable times. A [later eligibility record](https://pubmed.ncbi.nlm.nih.gov/42843562/) supplied metadata only. We did not use that record to impute the missing denominator. Among 243 randomized participants, the article distinguishes 58 entering during the early postoperative window, 33 during adjuvant chemotherapy and 152 during surveillance. Participants receiving chemotherapy had to stop it before starting trial treatment.

The paper measured disease-free survival from randomization to relapse, a second colorectal primary other than an intramucosal lesion, or death. The registry calls the start date enrollment. The [protocol, sections 5.1–5.3](https://cdn.clinicaltrials.gov/large-docs/97/NCT04457297/Prot_000.pdf#page=34) places randomization within enrollment. The same system returns a registration number and assigned drug number. The [analysis plan, section 4.2, item 3](https://cdn.clinicaltrials.gov/large-docs/97/NCT04457297/SAP_001.pdf#page=9) counts elapsed days from enrollment plus one. Both descriptions identify trial entry as the clinical time origin. The documents do not give the individual timestamps. Investigators assessed the primary endpoint. Before unblinding, the team narrowed the stratification factors to disease stage and one-month ctDNA status. The sensitivity analyses in Extended Data Table 3 also failed to establish superiority. After database lock, central reviewers examined imaging from 242 participants. Extended Data Fig. 4b labels the survival analysis as all 243. We retain both numbers. For harms, the Results and [Table 3](https://www.nature.com/articles/s41591-026-04428-0/tables/3) identify 89 and 4 people with any grade 3 or higher adverse event. The abstract uses a narrower hematologic label. We follow the full Results. The narrative gives an inconsistent stage IV percentage. Table 1 lists 66 of 243 participants, or 27% when rounded.

#### Reconstructing the ALTAIR counts and survival analyses

1. The [GALAXY workbook](https://pmc-oa-opendata.s3.amazonaws.com/PMC13375530.1/41591_2026_4428_MOESM5_ESM.xlsx) on sheet `20260211` identifies 5,514 distinct `cirID` values with `L1` true. Counting a `POSITIVE` entry in any of `MRD`, `ctDNA on ACT` or `ctDNA on Surveillance` gives 1,215 people. The three columns contain 692, 207 and 777 positives with overlap. The workbook lacks the individual test dates needed to align these records to the accrual window. We retain the reported 1,104 and cannot independently reconstruct that count.
2. Fig. 1a traces five selection routes into ALTAIR. The branches of 66, 18, 32, 74 and 53 sum to 243. Table 1 groups the same total by **time of entry**. In the [trial workbook](https://pmc-oa-opendata.s3.amazonaws.com/PMC13375530.1/41591_2026_4428_MOESM4_ESM.xlsx), sheet `Bando et al_Clinical Data ALTAI`, `p_AltBaselineWin` yields 58 before adjuvant therapy at 2–10 weeks after surgery, 33 during adjuvant therapy and 152 during surveillance. These categories serve different purposes from the five selection routes. Adjuvant chemotherapy had to end before study treatment began.
3. A local recalculation used `DFS.months`, `p_evtDFS1b` and `altair.Arm`. The Cox model stratified on the three values of `Disease.Stage` crossed with `ctDNA1mo`. With Breslow handling of tied events, the investigator analysis gives a hazard ratio of 0.7934 and a 95% Wald interval of 0.5974–1.0538. The stratified log-rank P value is 0.1071. These reproduce the primary result at its reported precision.
4. In the [central review file](https://pmc-oa-opendata.s3.amazonaws.com/PMC13375530.1/41591_2026_4428_MOESM7_ESM.csv), ten event indicators change. Both medians and the stratified log-rank P value of 0.0406 reproduce. The same model gives 0.7452 (0.5595–0.9925) with Breslow ties or 0.7372 (0.5536–0.9819) with Efron ties. Neither calculation reproduces the reported point and both interval limits together. We retain the published 0.75 (0.55–0.98) as a post hoc result. It does not replace the primary comparison.
5. The [published central analysis](https://www.nature.com/articles/s41591-026-04428-0) and Extended Data Figure 4b both report 0.75 (0.55–0.98). An arithmetic check rules out one possible explanation under a specific assumption. For a [Wald interval on the log scale](https://support.sas.com/documentation/cdl/en/statug/67523/HTML/default/statug_phreg_details36.htm), the fitted hazard ratio is the geometric mean of the two unrounded limits. With rounding to the nearest 0.01, even the upper bounds for these limits give only √(0.555 × 0.985) ≈ 0.7394. To round to 0.75 the hazard ratio must be at least 0.745. The [trial analysis plan](https://cdn.clinicaltrials.gov/large-docs/97/NCT04457297/SAP_001.pdf#page=16) describes the Cox analysis, but this calculation does not establish how the post hoc interval was obtained. Asymmetric limits can arise from other methods.
5. The [safety workbook](https://pmc-oa-opendata.s3.amazonaws.com/PMC13375530.1/41591_2026_4428_MOESM6_ESM.xlsx), sheet `Table11.1.1` row 8, confirms 89 and 4 people with any grade 3 or higher adverse event. Table 3 lists grade 3 or higher neutrophil count decreases separately in 69 of 122 versus 0 of 121. These counts cannot establish a combined hematologic event rate.

### IMvigor011

The registry lists 379 positive, 377 negative and 5 unknown out of 761 entrants. The known-status count of 756 is derived. Serial testing began at least six weeks after cystectomy and continued every six weeks for nine months, with one final visit at one year. Among 250 eligible positives, 225 used the main trial assay and 25 a local assay in China. Later device-validation subsets have different eligibility. In the randomized groups, disease-free survival counted urothelial recurrence, distant spread or death from randomization. We used the [sponsor summary](https://assets.roche.com/f/176343/83d60bcddf/01-media-investor-release-imvigor011-esmo.pdf#page=2) only to check median follow-up. We used regulatory Table 32 for estimates and intervals. The serious event rates are 44/165 and 17/83, rounded to one decimal place. They count affected treated participants regardless of attributed cause.

The [ESMO LBA8 monitoring figure](https://asset.researchtopractice.com/2025/Webinar/PostESMO_GUCancers_Nov20.pdf#page=113) measures survival from surgery. The slide heading incorrectly says positive. The original embedded figure identifies the 357 persistently negative participants who received no treatment. Its footnote requires at least one negative result, no positive result, a subsequent clinical assessment and completion of surveillance or discontinuation without a positive result. The [analysis plan, sections 3.3 and 4.4.2](https://cdn.clinicaltrials.gov/large-docs/44/NCT04660344/SAP_001.pdf#page=17) specifies disease-free status at entry, a subsequent CT, biopsy or investigator-assessed recurrence, and either 48 weeks of surveillance or earlier completion or discontinuation without a positive result. Among 357 eligible participants, 303 remained at risk for disease-free survival at 12 months and 116 at 24 months. The figure includes 39 events over the full follow-up. These quantities cannot recover the pointwise confidence intervals. The [LBA8 congress PDF](https://s3.eu-central-1.amazonaws.com/m-anage.com.storage.esmo/static/esmo2025_abstracts/LBA8.html.pdf) (page 1, Results, [published abstract](https://doi.org/10.1016/j.annonc.2025.09.109)) confirms the one- and two-year estimates of 95.4% and 88.4%. The journal report rounds them to 95% and 88%. Selecting this group uses future information. It cannot identify a baseline control group. The full journal article was unavailable for review.

### Tie et al.

Clinicians knew carcinoembryonic antigen results and were blinded to ctDNA. Routine imaging was scheduled every six months for two years. In the 178 untreated participants, 27 recurrences were documented. The time-to-event analysis counted radiological recurrence or colorectal cancer death starting from surgery and censored other deaths. The postoperative blood draw occurred later. Treat this as an observed association, with the interval between surgery and sampling part of the design.

Among 34 recurrent cases across treatment groups, 27 had classifications for both markers and seven lacked samples near recurrence. A cross-tabulation of [Tables S3 and S4](https://www.ebi.ac.uk/biostudies/files/S-EPMC5346159/NIHMS853089-supplement-supplemental.pdf#page=5) yields eight with both signals, 15 with ctDNA alone, three with carcinoembryonic antigen (CEA) alone and one with neither. Thus 23/27 and 11/27 describe the same people.

The supplement lists 23 numeric ctDNA intervals. They agree with Table S5, including two zeros and two entries marked as lacking serial samples in Table S3. Ordered intervals 6, 12 and 18 are 81, 167 and 279 days. The paper reports a CEA median of 61 days and an interquartile range of 0–207 days. The tables lack the CEA intervals needed to verify that denominator. Knowledge of CEA results could influence imaging dates. Earlier detection in this selected group cannot demonstrate that an intervention extended survival.

## Reuse

The CSV files contain study-level facts, independently written summaries and labeled arithmetic. The source list links to journal, registry, regulatory and conference records. Figures, article text, assay materials and patient records are excluded. Source rights remain with their respective holders. Review newer reports, corrections, registry versions and access gaps before reusing these findings for another purpose.
