# How to read the study tables

**Evidence cutoff and access date · 29 December 2026 UTC.** This targeted teaching review compares selected postoperative circulating tumor DNA (ctDNA) studies. It covers three questions. Does the marker forecast recurrence? Does a strategy that uses the result improve a decision? Does a treatment help people selected by the result? A study can answer one question without answering the other two.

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
| DYNAMIC-III · ACTRN12617001566325 | [PMID 41115959](https://pubmed.ncbi.nlm.nih.gov/41115959/) | [Trial group](https://gicancer.org.au/news/dynamic-iii-trial-results/) recruitment and Results, [ESMO LBA9](https://www.esmo.org/insights-by-esmo/all-news/ctdna-guided-adjuvant-chemotherapy-in-colon-cancer-not-ready-for-prime-time) margin and key results |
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

Of 1,002 randomized, 968 were evaluable. Subtracting 702 negative participants leaves 266 positive. Exposure percentages refer to the negative stratum. The [trial group](https://gicancer.org.au/news/dynamic-iii-trial-results/) reported the one-sided 97.5% lower bound of −8.0 points. The [congress report](https://www.esmo.org/insights-by-esmo/all-news/ctdna-guided-adjuvant-chemotherapy-in-colon-cancer-not-ready-for-prime-time) gave the corresponding two-sided 95% interval. That lower bound failed the −7.5-point criterion despite less oxaliplatin use. Severe events of special interest are a narrower measure than all adverse events.

The [LBA9 primary presentation abstract](https://doi.org/10.1016/j.annonc.2025.09.038) gives a median follow-up of 45 months for the negative-stratum presentation. The journal report describes 47 months overall. The available reports do not establish why the values differ. We preserve both labels on negative-stratum rows and avoid using follow-up as a substitute for the safety observation window. The abstract supports the arm counts, event category, exposure percentages and one-sided lower bound.

Full trial tables, the calendar cutoff and the exact handling of competing deaths were unavailable. The [earlier positive-stratum abstract](https://doi.org/10.1200/JCO.2025.43.16_suppl.3503) used 259 participants and a different rounded result. We did not transfer its arm sizes or uncertainty to the final report. The final two-year rates also appear in a [secondary review](https://pmc.ncbi.nlm.nih.gov/articles/PMC13631563/) at reference 34. The table gives those percentages descriptively and withholds a formal effect estimate.

### ALTAIR

Among 5,514 enrolled in GALAXY during accrual, 1,104 were ever positive. The publication does not establish how many of all entrants had interpretable tests at comparable times. A [later eligibility record](https://pubmed.ncbi.nlm.nih.gov/42843562/) supplied metadata only. We did not use that record to impute the missing denominator. Among 243 randomized participants, the article distinguishes 58 entering during the early postoperative window, 33 during adjuvant chemotherapy and 152 during surveillance. Participants receiving chemotherapy had to stop it before starting trial treatment.

The paper measured disease-free survival from randomization to relapse, a second colorectal primary other than an intramucosal lesion, or death. The registry calls the start date enrollment. We use the paper’s definition and do not assume these dates were interchangeable. Investigators assessed the primary endpoint. Before unblinding, the team narrowed the stratification factors to disease stage and one-month ctDNA status. The sensitivity analyses in Extended Data Table 3 also failed to establish superiority. After database lock, central reviewers examined imaging from 242 participants. Extended Data Fig. 4b labels the survival analysis as all 243. We retain both numbers. For harms, the Results and Table 3 identify 89 and 4 people with any grade 3 or higher adverse event. The abstract uses a narrower hematologic label. We follow the full Results. The narrative gives an inconsistent stage IV percentage. Table 1 lists 66 of 243 participants, or 27% when rounded.

### IMvigor011

The registry lists 379 positive, 377 negative and 5 unknown out of 761 entrants. The known-status count of 756 is derived. Serial testing began at least six weeks after cystectomy and continued every six weeks for nine months, with one final visit at one year. Among 250 eligible positives, 225 used the main trial assay and 25 a local assay in China. Later device-validation subsets have different eligibility. In the randomized groups, disease-free survival counted urothelial recurrence, distant spread or death from randomization. We used the [sponsor summary](https://assets.roche.com/f/176343/83d60bcddf/01-media-investor-release-imvigor011-esmo.pdf#page=2) only to check median follow-up. We used regulatory Table 32 for estimates and intervals. The serious event rates are 44/165 and 17/83, rounded to one decimal place. They count affected treated participants regardless of attributed cause.

The [ESMO LBA8 monitoring figure](https://asset.researchtopractice.com/2025/Webinar/PostESMO_GUCancers_Nov20.pdf#page=113) measures survival from surgery. The slide heading says positive, but the embedded original figure identifies the persistently negative group, with no treatment and 357 participants. Its footnote requires at least one negative result, no positive result, a subsequent clinical assessment and completion of surveillance or discontinuation without a positive result. This leaves 357 observed participants. The [original LBA8 abstract](https://doi.org/10.1016/j.annonc.2025.09.109) confirms the one- and two-year estimates of 95.4% and 88.4%. The journal report rounds them to 95% and 88%. Selecting this group uses future information. It cannot identify a baseline control group. The full journal article was unavailable for review.

### Tie et al.

Clinicians knew carcinoembryonic antigen results and were blinded to ctDNA. Routine imaging was scheduled every six months for two years. In the 178 untreated participants, 27 recurrences were documented. The time-to-event analysis counted radiological recurrence or colorectal cancer death starting from surgery and censored other deaths. The postoperative blood draw occurred later. Treat this as an observed association, with the interval between surgery and sampling part of the design.

A different group of 27 had serial samples available among 34 recurrent cases across treatment groups. Seven lacked the required samples. Different visibility of the two marker results could influence the timing of imaging. Earlier detection in this selected group cannot demonstrate that an intervention extended survival.

## Reuse

The CSV files contain study-level facts, independently written summaries and labeled arithmetic. The source list links to journal, registry, regulatory and conference records. Figures, article text, assay materials and patient records are excluded. Source rights remain with their respective holders. Review newer reports, corrections, registry versions and access gaps before reusing these findings for another purpose.
