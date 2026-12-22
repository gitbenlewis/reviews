# Standards and evidence

1. Research snapshot on 22 December 2026. Publication and FDA applicability are separate decisions. For a covered submission verify the reviewing center, product, study start and the current supported windows.
2. The teaching model uses SDTM 2.0 with SDTMIG 3.4 and ADaM 2.1 with ADaMIG 1.3. The clinical labels use ELN 2022 as a prespecified edition. Later ELN recommendations and FDA guidance are discussed separately.
3. LUMEN-301 and every example record are fictional. The references inform teaching concepts and do not supply patient histories. No third-party dictionary or clinical dataset is redistributed.
4. Sections in the application link to specific sources. The selected Core facts use a public CDISC Library metadata index and accessible examples. Consult the licensed documents and errata for implementation.

## Compatibility

|Standard|Edition and pairing|Use|
|---|---|---|
|[CDASH Model 1.3](https://www.cdisc.org/standards/foundational/cdash/cdash-model-v1-3)|28 Sep 2023 · SDTM 2.0|Use the collection model to specify questions and source context before planning tabulation.|
|[CDASHIG 2.3](https://www.cdisc.org/standards/foundational/cdash/cdashig-v2-3)|28 Sep 2023 · SDTMIG 3.3 and 3.4|Read the collection guidance and its normative metadata together. Verify each mapping against the target guide.|
|[SDTM 2.0](https://www.cdisc.org/standards/foundational/sdtm/sdtm-v2-0)|29 Nov 2021 · model|Defines observation classes and variable concepts, including usage restrictions.|
|[SDTMIG 3.4](https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-4)|29 Nov 2021 · SDTM 2.0|Reference edition for the domain cards. Includes GF, CP and planned visits in SV.|
|[SDTMIG 3.3](https://www.cdisc.org/standards/foundational/sdtm/sdtm-v1-7)|20 Nov 2018 · SDTM 1.7|Earlier pairing useful for legacy studies. Reconcile changed variables, core designations and domains before upgrading.|
|[SDTM / SDTMIG conformance rules 2.0](https://www.cdisc.org/standards/foundational/sdtmig/sdtm-and-sdtmig-conformance-rules-v2-0)|29 Nov 2021 · through SDTM 2.0 and SDTMIG 3.4|Select the rules that apply to the study edition and check published errata before resolving findings.|
|[ADaM 2.1](https://www.cdisc.org/standards/foundational/adam/adam-v2-1)|7 Dec 2009 · model|Provides analysis principles and metadata concepts. The implementation guide has its own version number.|
|[ADaMIG 1.3](https://www.cdisc.org/standards/foundational/adam/adamig-v1-3)|29 Nov 2021 · ADaM 2.1|Reference for ADSL and BDS. Use the appropriate companion documents for occurrences and time-to-event work.|
|[OCCDS 1.1](https://www.cdisc.org/standards/foundational/adam/adam-structure-occurrence-data-implementation-guide-v1-1)|29 Nov 2021 · companion to ADaMIG 1.3|Applies to occurrence analyses such as adverse events or concomitant medications.|
|[BDS for time to event 1.0](https://www.cdisc.org/standards/foundational/adam/adam-basic-data-structure-bds-time-event-tte-analyses-v1-0)|12 Feb 2016 · applies with ADaMIG 1.3|Shows BDS implementations for several censoring and event patterns. Write study-specific endpoint definitions separately.|
|[ADaM conformance rules 5.0](https://www.cdisc.org/standards/foundational/adam/adam-conformance-rules-v5-0)|6 Oct 2023 · ADaMIG 1.0–1.3 and relevant supplements|Checks single-study data. Review the source evidence and planned analyses independently.|
|[ADaM Oncology Examples 1.0](https://www.cdisc.org/standards/foundational/adam/adam-oncology-examples-v1-0-0)|10 Jun 2025 · application examples|Use these to study analysis patterns. The protocol and analysis plan govern the clinical endpoint.|
|[Colorectal cancer guide 1.0](https://www.cdisc.org/standards/therapeutic-areas/colorectal-cancer/colorectal-cancer-therapeutic-area-user-guide-v10/html)|15 Nov 2018 · SDTMIG 3.2 and ADaMIG 1.1|Historical disease-specific examples. Revisit the genomic and response mappings for the selected versions.|
|[Define-XML 2.1](https://www.cdisc.org/standards/data-exchange/define-xml/define-xml-v2-1)|Specification 15 May 2019 · package 2.1.11 on 6 Apr 2026|The published schema update reflects terminology package 61. Record schema and terminology versions separately.|
|[CDISC Controlled Terminology](https://www.cdisc.org/standards/terminology/controlled-terminology)|Package 62 · 25 Sep 2026|Published terminology snapshot checked for this course. Pin the release used for each study and verify codelist relationships.|
|[CORE SQL 1.0](https://www.cdisc.org/core)|3 Nov 2026 · executable rule packages|CDISC lists SDTMIG 3.2, 3.3 and 3.4 and FDA business rules for SDTM. The teaching lab uses its own checks.|
|[ODM 2.0](https://www.cdisc.org/standards/data-exchange/odm-xml/odm-v2-0)|23 Aug 2023 · operational exchange|Check supported format and version at both ends. Moving from prior ODM releases can require mapping changes.|
|[SENDIG 3.1.1](https://www.cdisc.org/standards/foundational/send/sendig-v3-1-1)|30 Mar 2021 · nonclinical data|Select the guide for the nonclinical study type. Specialized guides may pair with a different model than the human trial guide.|
|[Biomedical Concepts and dataset specializations](https://www.cdisc.org/cdisc-library)|Versioned CDISC Library packages|Pin the package date and target standard. The biomedical observation and its implementation in a particular dataset are distinct.|
|[Development watch](https://www.cdisc.org/standards/foundational/sdtmig/primer)|2027 targets as of 22 Dec 2026|SDTM 3.0, SDTMIG 4.0, ADaM and IG 3.0, CDASH 2.0, CDASHIG 3.0 and SENDIG 4.0 remain development items in the cited listing.|

## Source index

5. [admiral · function reference](<https://cran.r-project.org/web/packages/admiral/refman/admiral.html>) — ADaM utilities for baseline, flags, exposure and time-to-event parameters.
6. [admiralonco · reference manual](<https://cran.r-project.org/web/packages/admiralonco/refman/admiralonco.html>) — Oncology data structures, source objects and superseded derivations.
7. [admiralonco · workshop entry point](<https://cran.r-project.org/web/packages/admiralonco/vignettes/admiralonco.html>) — Template inventory for ADRS, ADTR and ADTTE.
8. [Austin et al. · Survival analysis with competing risks](<https://pubmed.ncbi.nlm.nih.gov/26858290/>) — Risk, cause-specific hazards and cumulative incidence.
9. [B. Denney · cdiscdata export provenance](<https://humanpred.github.io/cdiscdata/reference/ig_sources.html>) — Secondary metadata index recording the source export file and guide version. Used to verify the edition for selected domain variables.
10. [B. Denney · cdiscdata, ig_sdtm](<https://humanpred.github.io/cdiscdata/reference/ig_sdtm.html>) — Secondary index of CDISC Library exports. Selected SDTMIG 3.4 type and Core facts checked against the public tabular index. Confirm against the adopted guide for live work.
11. [CDISC · ADaM compatibility table](<https://www.cdisc.org/standards/foundational/adam>) — Maps published implementation guides to the model, conformance rules and structure supplements.
12. [CDISC · ADaM Conformance Rules v5.0](<https://www.cdisc.org/standards/foundational/adam/adam-conformance-rules-v5-0>) — 6 October 2023. Single-study rule scope and limits of automated checks.
13. [CDISC · ADaM Examples of Traceability v1.0](<https://www.cdisc.org/standards/foundational/adam/adam-examples-traceability-v1-0>) — Illustrative examples published in 2022 using earlier guide editions.
14. [CDISC · ADaM Oncology Examples v1.0](<https://www.cdisc.org/standards/foundational/adam/adam-oncology-examples-v1-0-0>) — 10 June 2025. Examples of applying analysis structures to oncology problems.
15. [CDISC · ADaM v2.1](<https://www.cdisc.org/standards/foundational/adam/adam-v2-1>) — 7 December 2009. Principles, analysis metadata and structures.
16. [CDISC · ADaMIG v1.3](<https://www.cdisc.org/standards/foundational/adam/adamig-v1-3>) — 29 November 2021. ADSL, BDS, variable and naming conventions.
17. [CDISC · ADSL example](<https://www.cdisc.org/kb/examples/adam-subject-level-analysis-adsl-dataset-80283806>) — Subject-level metadata and example values. Choices reflect the example study.
18. [CDISC · All-cause Death](<https://www.cdisc.org/kb/examples/all-cause-death-71672723>) — Worked example for distinguishing death facts from supporting assessments.
19. [CDISC · BDS example using PARAMCD](<https://www.cdisc.org/kb/examples/adam-basic-data-structure-bds-using-paramcd-80288192>) — Worked parameter-specific definitions, flags and source links in a different disease.
20. [CDISC · BDS for Time-to-Event Analyses v1.0](<https://www.cdisc.org/standards/foundational/adam/adam-basic-data-structure-bds-time-event-tte-analyses-v1-0>) — 12 February 2016. Binary and multiple censoring values and composite endpoints.
21. [CDISC · Biomedical Concepts](<https://www.cdisc.org/cdisc-biomedical-concepts>) — Conceptual semantics and implementation-level SDTM dataset specializations.
22. [CDISC · Breast Cancer Therapeutic Area User Guide v1.0](<https://www.cdisc.org/standards/therapeutic-areas/breast-cancer/breast-cancer-therapeutic-area-user-guide-v1-0>) — 16 May 2016. Disease-specific guidance and earlier oncology conventions.
23. [CDISC · CDASH](<https://www.cdisc.org/standards/foundational/cdash>) — Collection design, implementation guides and examples.
24. [CDISC · CDASH Model v1.3](<https://www.cdisc.org/standards/foundational/cdash/cdash-model-v1-3>) — 28 September 2023. Collection model alignment with SDTM 2.0.
25. [CDISC · CDASHIG v2.3](<https://www.cdisc.org/standards/foundational/cdash/cdashig-v2-3>) — 28 September 2023. Collection guidance and metadata mapped to SDTMIG 3.3 and 3.4.
26. [CDISC · CDISC Library](<https://www.cdisc.org/cdisc-library>) — Versioned metadata, Biomedical Concepts and SDTM Dataset Specializations. See the specific release page for current terminology.
27. [CDISC · Changing Event Severity](<https://www.cdisc.org/kb/articles/changing-event-severity>) — Alternative approaches to modeling repeated intensity information.
28. [CDISC · Colorectal Cancer Therapeutic Area User Guide v1.0](<https://www.cdisc.org/standards/therapeutic-areas/colorectal-cancer/colorectal-cancer-therapeutic-area-user-guide-v10/html>) — 15 November 2018. Open guide with explicit dependencies on earlier standards and RECIST examples.
29. [CDISC · Controlled Terminology releases](<https://www.cdisc.org/standards/terminology/controlled-terminology>) — Package 62 published 25 September 2026. Distribution by NCI EVS, terminology rules and supporting mapping tables.
30. [CDISC · Controlled Terminology User Guide v2.0](<https://www.cdisc.org/sites/default/files/2026-11/CT%20User%20Guide%20v2.0_FINAL.pdf>) — Extensible and fixed lists, submission values and terminology governance.
31. [CDISC · CORE Open Rules](<https://www.cdisc.org/core>) — Production CORE SQL release and coverage of executable SDTMIG and FDA business rule packages.
32. [CDISC · Cytogenetic Abnormality](<https://www.cdisc.org/kb/examples/cytogenetic-abnormality-236365309>) — Specimen-linked GF examples keep genomic tests, gene symbols, detection and quantitative findings separate.
33. [CDISC · Define-XML](<https://www.cdisc.org/standards/data-exchange/define-xml>) — Exchange metadata for tabulations and analysis datasets. Check the exact version and schema.
34. [CDISC · Define-XML v2.1.11](<https://www.cdisc.org/standards/data-exchange/define-xml/define-xml-v2-1>) — Specification 2.1 first published 15 May 2019. The 6 April 2026 package updates the enumerations schema. Includes an exception for rule 266.
35. [CDISC · Genomics](<https://www.cdisc.org/standards/foundational/genomics>) — Explains how the GF domain and the biospecimen domains relate to the earlier provisional pharmacogenomics guide.
36. [CDISC · Making Sense of the Various ADaM Documents](<https://www.cdisc.org/kb/articles/making-sense-various-adam-documents>) — Which ADaM documents apply to each guide, including the time-to-event supplement.
37. [CDISC · OCCDS Implementation Guide v1.1](<https://www.cdisc.org/standards/foundational/adam/adam-structure-occurrence-data-implementation-guide-v1-1>) — 29 November 2021. Structure for event and intervention occurrences.
38. [CDISC · Oncology disease response supplements](<https://www.cdisc.org/kb/articles/cdisc-published/oncology-disease-response-rs-supplements>) — Relationship of procedures, lesion identification, measurements and response assessments in RECIST 1.1 examples.
39. [CDISC · Open Rules](<https://www.cdisc.org/core/cdisc-open-rules>) — Machine-executable forms of CDISC conformance and regulatory business rules.
40. [CDISC · Operational Data Model v2.0](<https://www.cdisc.org/standards/data-exchange/odm-xml/odm-v2-0>) — 23 August 2023. Operational interchange, version compatibility and serialization.
41. [CDISC · Pancreatic Cancer ADTTE Survival and Duration of Follow-up](<https://www.cdisc.org/kb/examples/pancreatic-cancer-adtte-survival-and-duration-follow-103759150>) — Worked BDS example showing how survival and reverse Kaplan–Meier follow-up differ.
42. [CDISC · Prostate Cancer Therapeutic Area User Guide v1.0](<https://www.cdisc.org/standards/therapeutic-areas/prostate-cancer/prostate-cancer-therapeutic-area-user-guide-v1-0>) — 10 July 2017. Oncology application of foundational standards.
43. [CDISC · published Therapeutic Area User Guides](<https://www.cdisc.org/standards/therapeutic-areas/published-user-guides>) — Disease-specific examples for selected indications, including several solid tumors.
44. [CDISC · QRS supplements](<https://www.cdisc.org/standards/foundational/qrs>) — Tabulation and analysis of named instruments and disease response criteria.
45. [CDISC · Recording whether an examination was performed](<https://www.cdisc.org/kb/articles/how-should-i-represent-whether-physical-exam-was-performed-sdtm>) — Explains when to use PE, PR, MH or AE rather than aliasing procedure status to a result.
46. [CDISC · Repeats and scheduled time points](<https://www.cdisc.org/kb/articles/are-these-findings-just-repeats-or-were-they-scheduled-time-points>) — How a repeat differs from a named protocol time point.
47. [CDISC · Representing timing in SDTM](<https://www.cdisc.org/kb/articles/when-did-happen-brief-guide-representing-timing-sdtm>) — Choosing timing variables by the meaning of the date.
48. [CDISC · SDTM and ADaM pilot project](<https://github.com/cdisc-org/sdtm-adam-pilot-project>) — Historical examples governed by separate terms. The synthetic case is independently authored.
49. [CDISC · SDTM and CDASH, why both are useful](<https://www.cdisc.org/kb/articles/sdtm-and-cdash-why-you-need-both>) — Differences between data collection and tabulation.
50. [CDISC · SDTM and SDTMIG Conformance Rules v2.0](<https://www.cdisc.org/standards/foundational/sdtmig/sdtm-and-sdtmig-conformance-rules-v2-0>) — 29 November 2021. Published rule specifications through model 2.0 and guide 3.4.
51. [CDISC · SDTM v1.7](<https://www.cdisc.org/standards/foundational/sdtm/sdtm-v1-7>) — 20 November 2018. Model underlying SDTMIG 3.3.
52. [CDISC · SDTM v2.0](<https://www.cdisc.org/standards/foundational/sdtm/sdtm-v2-0>) — 29 November 2021. Model variables, usage restrictions and errata, including SV classification.
53. [CDISC · SDTMIG primer and standards in development](<https://www.cdisc.org/standards/foundational/sdtmig/primer>) — Development status checked on 22 December 2026. Publication targets may change.
54. [CDISC · SDTMIG v3.3](<https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-3>) — 20 November 2018. Earlier guide and known issues for use when comparing editions.
55. [CDISC · SDTMIG v3.3, complete HTML](<https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-3/html>) — Sections 3–8 provide detailed examples and directly readable domain tables. Used for shared concepts and cross-checks. The cards use v3.4 for Core.
56. [CDISC · SDTMIG v3.4 and errata](<https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-4>) — Teaching edition for the domain cards. Includes updates for Subject Visits and Genomics Findings plus corrections to relationship keys and supplemental origins. Full guide files require sign-in.
57. [CDISC · SEND](<https://www.cdisc.org/standards/foundational/send>) — Nonclinical applications of the tabulation model.
58. [CDISC · SENDIG v3.1.1](<https://www.cdisc.org/standards/foundational/send/sendig-v3-1-1>) — 30 March 2021. Nonclinical guide including revisions to pharmacokinetic concentration and parameter timing.
59. [CDISC · SENDIG-Genetox v1.0](<https://www.cdisc.org/standards/foundational/send/sendig-genetox-v1-0>) — 28 June 2023. Example of a specific nonclinical guide paired with SDTM 1.5 and SENDIG 3.1.1.
60. [CDISC · short variation insertions and deletions](<https://www.cdisc.org/kb/examples/short-variation-insertions-and-deletions-136096263>) — A GF example illustrating gene, test detail, specimen, reference sequence and result fields.
61. [CDISC · Standards timeline](<https://www.cdisc.org/standards/timeline>) — Scope of upcoming work. Use the release documents for adopted implementation requirements.
62. [CDISC · Terminology and public review](<https://www.cdisc.org/standards/terminology>) — Separates published terminology products from the package under public review at the time of research.
63. [CDISC · Therapeutic Areas](<https://www.cdisc.org/standards/therapeutic-areas>) — Catalogue of disease-specific guides. Includes several named solid tumors.
64. [CDISC · Where does my lab data go in SDTMIG v3.4?](<https://www.cdisc.org/kb/articles/where-does-my-lab-data-go-sdtmig-v3-4>) — Examples for selecting the domain based on what the assay measures.
65. [cdiscdata · Public variable metadata, ig_sdtm](<https://cran.r-universe.dev/cdiscdata/data/ig_sdtm/csv>) — Machine-readable CSV used for the domain cards. Filter standard to SDTMIG and version to 3.4. SUPPQUAL denotes the SUPP-- template. This link may download a file.
66. [Cloos et al. • ELN-DAVID 2025 update on measurable residual disease](<https://doi.org/10.1182/blood.2025031480>) — Blood, 12 March 2026. Target, assay, specimen and time point affect interpretation.
67. [CRAN · admiral](<https://cran.r-project.org/web/packages/admiral/index.html>) — Package version 1.6.1 published 2026-12-07. Registry snapshot and documentation links.
68. [CRAN · admiralonco](<https://cran.r-project.org/web/packages/admiralonco/index.html>) — Package version 1.5.0 published 2026-08-21. Registry snapshot and documentation links.
69. [CRAN · dplyr](<https://cran.r-project.org/web/packages/dplyr/index.html>) — Package version 1.2.1 published 2026-04-03. Registry snapshot and documentation links.
70. [CRAN · haven](<https://cran.r-project.org/web/packages/haven/index.html>) — Package version 2.6.1 published 2026-12-19. Registry snapshot and documentation links.
71. [CRAN · metacore](<https://cran.r-project.org/web/packages/metacore/index.html>) — Package version 0.3.0 published 2026-04-22. Registry snapshot and documentation links.
72. [CRAN · metatools](<https://cran.r-project.org/web/packages/metatools/index.html>) — Package version 0.3.0 published 2026-04-28. Registry snapshot and documentation links.
73. [CRAN · pharmaverseadam](<https://cran.r-project.org/web/packages/pharmaverseadam/index.html>) — Package version 1.4.0 published 2026-10-14. Registry snapshot and documentation links.
74. [CRAN · pharmaversesdtm](<https://cran.r-project.org/web/packages/pharmaversesdtm/index.html>) — Package version 1.6.0 published 2026-12-01. Registry snapshot and documentation links.
75. [CRAN · survival](<https://cran.r-project.org/web/packages/survival/index.html>) — Package version 3.8-13 published 2026-11-23. Registry snapshot and documentation links.
76. [CRAN · tidyverse](<https://cran.r-project.org/web/packages/tidyverse/index.html>) — Package version 2.0.0 published 2023-02-22. Registry snapshot and documentation links.
77. [CRAN · xportr](<https://cran.r-project.org/web/packages/xportr/index.html>) — Package version 0.6.1 published 2026-10-30. Registry snapshot and documentation links.
78. [dplyr · mutating joins](<https://dplyr.tidyverse.org/reference/mutate-joins.html>) — Join relationships and missing values.
79. [Döhner et al. · 2027 ELN recommendations for adult acute myeloid leukemia](<https://pubmed.ncbi.nlm.nih.gov/43170817/>) — Published online 11 December 2026, after the synthetic study’s default cutoff. Included for version awareness.
80. [Döhner et al. · ELN 2022 recommendations for adult acute myeloid leukemia](<https://www.leukemia-net.org/sites/leukemia-net/content/e58/e480/e481/e11514/Doehner_H.etal_Blood2022.DiagnosisandmanagementofAMLinadults-2022recommendationsfromaninternationalexpertpanelonbehalfoftheELN.pdf>) — Blood 140, 1345–1377. Tables 8 and 9 give the clinical response and outcome framework used in the case.
81. [Döhner et al. • European LeukemiaNet adult acute myeloid leukemia recommendations](<https://doi.org/10.1182/blood.2022016867>) — Blood, 22 September 2022. Tables 8 and 9 define responses, relapse and time-to-event outcomes.
82. [Eisenhauer et al. · RECIST version 1.1](<https://dctd.cancer.gov/research/ctep-trials/for-sites/recist-guidelines-v11.pdf>) — Original solid-tumor response criteria, lesion selection and progression definitions.
83. [ELN-DAVID · 2025 update on measurable residual disease in acute myeloid leukemia](<https://pure.eur.nl/ws/files/226355053/2025_Update_on_MRD_in_Acute_Myeloid_Leukemia.pdf>) — Separate MRD consensus published in Blood in 2026. It does not change this course’s prespecified endpoint definitions.
84. [F. Yang · SDTMIG 3.3 and 3.4 changes, slide 21](<https://www.cdisc.org/sites/default/files/2024-09/2024_CDISC_An%20In-Depth%20Analysis%20of%20the%20Updates%20and%20Challenges%20in%20SDTM%20IG%203.3%20and%203.4%20_Fan%20Yang.pdf#page=21>) — A presentation hosted by CDISC on planned, missed and unplanned visit variables.
85. [FDA · Acute Myeloid Leukemia, Developing Drugs and Biological Products for Treatment](<https://www.fda.gov/media/162362/download>) — Revision 1, November 2026. Disease-specific recommendations, induction failure and handling of subsequent treatment.
86. [FDA · Biomarker context of use](<https://www.fda.gov/drugs/biomarker-qualification-program/context-use>) — Intended role and conditions for biomarker interpretation in drug development.
87. [FDA · Clinical Trial Endpoints for the Approval of Cancer Drugs and Biologics](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/clinical-trial-endpoints-approval-cancer-drugs-and-biologics>) — Endpoint selection, response assessment and time-to-event analyses.
88. [FDA · Companion Diagnostics](<https://www.fda.gov/medical-devices/in-vitro-diagnostics/companion-diagnostics>) — Intended use and the connection between a diagnostic and a therapeutic product.
89. [FDA · Data Standards Catalog](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/data-standards-catalog>) — December 2026 workbook. Select the clinical context, study start and applicable support and requirement dates.
90. [FDA · eCTD v4.0](<https://www.fda.gov/drugs/electronic-regulatory-submission-and-review/electronic-common-technical-document-ectd-v40>) — Implementation status for new applications and forward compatibility.
91. [FDA · Electronic systems and records in clinical investigations](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/electronic-systems-electronic-records-and-electronic-signatures-clinical-investigations-questions>) — Questions and answers on electronic records and signatures, including auditability.
92. [FDA · Providing Regulatory Submissions in Electronic Format, Standardized Study Data](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/providing-regulatory-submissions-electronic-format-standardized-study-data>) — Applicability, timing, standards and exceptions for covered submissions.
93. [FDA · Step 3, Clinical Research](<https://www.fda.gov/patients/drug-development-process/step-3-clinical-research>) — Clinical phases, study questions and protocol elements.
94. [FDA · Study Data Standards Resources](<https://www.fda.gov/industry/fda-data-standards-advisory-board/study-data-standards-resources>) — Agency business rules, validator rules, technical rejection criteria and guidance links.
95. [FDA · Study Data Technical Conformance Guide](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/study-data-technical-conformance-guide-technical-specifications-document>) — October 2026 edition. Technical recommendations and links to the complete guide.
96. [FDA · Technical Conformance Guide §3](<https://www.fda.gov/media/153632/download#page=20>) — Transport format, dataset organization and practical restrictions in the October 2026 edition.
97. [FDA · What is a serious adverse event?](<https://www.fda.gov/safety/reporting-serious-problems-fda/what-serious-adverse-event>) — Seriousness criteria and medically important events.
98. [FDA • Federal Register 2023-27310](<https://www.federalregister.gov/d/2023-27310>) — 13 December 2023. Support and requirement dates for SDTM 2.0 and SDTMIG 3.4.
99. [FDA–NIH BEST · Prognostic and predictive biomarkers](<https://www.ncbi.nlm.nih.gov/books/NBK402284/>) — Distinguishing baseline prognosis from treatment-effect modification.
100. [FDA–NIH BEST · validation](<https://www.ncbi.nlm.nih.gov/books/NBK464453/>) — Analytical and clinical validation for a specified use.
101. [haven · SAS transport files](<https://haven.tidyverse.org/reference/read_xpt.html>) — Version selection and file metadata.
102. [HGNC · gene symbol report help](<https://hgnc.genenames.org/help/symbol-report/index.html>) — Identifiers, symbol changes and aliases.
103. [HGVS Nomenclature · reference sequences](<https://hgvs-nomenclature.org/stable/background/refseq/>) — Why the reference and its version matter to a variant description.
104. [ICH E15 · Genomic biomarkers and pharmacogenomics](<https://www.fda.gov/media/71389/download>) — Terms for genomic biomarkers, pharmacogenetics, pharmacogenomics and coding.
105. [ICH E18 · Genomic sampling and management of genomic data](<https://www.fda.gov/files/drugs/published/E18-Genomic-Sampling-and-Management-of-Genomic-Data-Guidance-for-Industry.pdf>) — Identity, consent, sample handling and genomic data governance.
106. [ICH E2A · Clinical Safety Data Management](<https://www.fda.gov/media/71188/download>) — Distinguish adverse event, causality, severity and seriousness.
107. [ICH E3 · Structure and Content of Clinical Study Reports](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/e3-structure-and-content-clinical-study-reports>) — Clinical narratives, populations, disposition and statistical reporting.
108. [ICH E6(R3) · Good Clinical Practice](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/e6r3-good-clinical-practice-gcp>) — Trial conduct, responsibilities, data governance and finalization.
109. [ICH E8(R1) · General Considerations for Clinical Studies](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/e8r1-general-considerations-clinical-studies>) — Study design, development objectives and critical quality factors.
110. [ICH E9 · Statistical Principles for Clinical Trials](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/e9-statistical-principles-clinical-trials>) — Design, randomization, analysis sets and prespecified statistical methods.
111. [ICH E9(R1) · Estimands and Sensitivity Analysis](<https://www.fda.gov/regulatory-information/search-fda-guidance-documents/e9r1-statistical-principles-clinical-trials-addendum-estimands-and-sensitivity-analysis-clinical>) — Target treatment effects, intercurrent events, sensitivity and supplementary analyses.
112. [ICH · Common Technical Document](<https://ich.org/ctd/>) — The five modules of the CTD.
113. [lifelines · KaplanMeierFitter](<https://lifelines.readthedocs.io/en/stable/fitters/univariate/KaplanMeierFitter.html>) — Greenwood uncertainty with log-log confidence intervals.
114. [MedDRA MSSO · Statement on MedDRA Data Sharing](<https://files.meddra.org/www/Website%20Files/Welcome%20Pages/001418%20Statement%20on%20MedDRA%20Data%20Sharing.pdf>) — 20 May 2026. Consult applicable subscription terms before using or distributing dictionary content.
115. [MedDRA MSSO • Statement on MedDRA data sharing](<https://files.meddra.org/www/Website%20Files/Welcome%20Pages/001301%20Statement%20on%20MedDRA%20Data%20Sharing.pdf>) — 25 August 2025. Consult the terms governing use, access and redistribution. MedDRA® is a registered trademark of ICH.
116. [MedDRA · Data Retrieval and Presentation, Points to Consider](<https://files.meddra.org/www/Website%20Files/PtCs/001330_datretptc_r3_26_mar2026B.html>) — Release 3.26, March 2026. Section 2.5 addresses hierarchy, primary paths and multiaxiality.
117. [MedDRA · hierarchy](<https://www.meddra.org/how-to-use/basics/hierarchy>) — Structure from lowest level terms through system organ classes.
118. [metacore · reference index](<https://atorus-research.github.io/metacore/reference/index.html>) — Specification and Define-XML import, structural checks and dataset selection.
119. [metatools · reference index](<https://pharmaverse.github.io/metatools/reference/index.html>) — Key, variable and terminology checks driven by metadata.
120. [NCI EVS · SDTM terminology, tab-delimited](<https://evs.nci.nih.gov/ftp1/CDISC/SDTM/SDTM%20Terminology.txt>) — Live terminology file. Sample test names, codes and units reviewed against the 25 September 2026 release. An individual entry does not certify a combination.
121. [NCI · CTCAE and adverse event reporting](<https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events>) — Versioned oncology grading criteria and reporting resources.
122. [NCI · CTCAE version 6.0 update](<https://dctd.cancer.gov/about/news-events/news/2026-news/ctcae-updated-version-6>) — Updated grading considerations and cross-version mapping.
123. [NCI • Common Terminology Criteria for Adverse Events v6.0](<https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf>) — 22 July 2025. Grading is event-specific. LUMEN-301 uses illustrative grades and count bands.
124. [pandas · DataFrame.melt](<https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.melt.html>) — Convert repeated measurement columns into a long table.
125. [pandas · DataFrame.sort_values](<https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.sort_values.html>) — Stable tie ordering and missing values.
126. [pandas · grouped computations](<https://pandas.pydata.org/docs/user_guide/groupby.html>) — Group keys, row selection, reductions and missing groups.
127. [pandas · merge](<https://pandas.pydata.org/docs/reference/api/pandas.merge.html>) — Join validation and null-key semantics.
128. [pandas · read_csv](<https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html>) — Column types, missing-value handling and input parsing.
129. [pandas · read_sas](<https://pandas.pydata.org/docs/reference/api/pandas.read_sas.html>) — Reading SAS7BDAT and XPORT data, encoding and raw byte handling.
130. [pandas · release notes](<https://pandas.pydata.org/docs/whatsnew/index.html>) — Reference release 3.1.2, 30 November 2026.
131. [pandas · to_datetime](<https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html>) — Date formats, explicit origins and conversion errors.
132. [Pharmaverse · clinical reporting ecosystem](<https://pharmaverse.org/>) — Community tools and expectations around assessment of fitness for use.
133. [pharmaverseadam · release history](<https://cran.r-project.org/web/packages/pharmaverseadam/news/news.html>) — Versions of the source data and templates used to generate reference examples.
134. [pharmaversesdtm · dataset origins and file formats](<https://cran.r-project.org/web/packages/pharmaversesdtm/readme/README.html>) — Pilot-derived and independently constructed examples are documented separately.
135. [PHUSE · regulatory deliverables](<https://www.phuse.global/working-groups/regulatory-deliverables>) — Community cSDRG, ADRG and study data standardization plan packages.
136. [Pinnacle 21 · Community validation framework](<https://help.pinnacle21.certara.net/en/articles/9800522-p21-community-validation-framework>) — Software implementation and configuration context for automated checks.
137. [PostgreSQL · Window functions](<https://www.postgresql.org/docs/current/tutorial-window.html>) — Ranking within a partition with an explicit ordering.
138. [Python Software Foundation · release and maintenance table](<https://www.python.org/downloads/>) — Python release series, dates and support stages.
139. [R Consortium · FDA Submission Pilot 3](<https://github.com/RConsortium/submissions-pilot3-adam-to-fda>) — Public eCTD example linked to source programs and review documentation.
140. [R survival · cox.zph](<https://stat.ethz.ch/R-manual/R-devel/library/survival/html/cox.zph.html>) — Time trends in scaled Schoenfeld residuals and the proportional hazards assumption.
141. [R survival · coxph](<https://stat.ethz.ch/R-manual/R-devel/library/survival/html/coxph.html>) — Proportional hazards regression, tie handling and numerical limits.
142. [R survival · multistate models and competing risks](<https://cran.r-project.org/web/packages/survival/vignettes/compete.pdf>) — Aalen–Johansen estimates and event-specific cumulative incidence.
143. [R survival · quantile.survfit](<https://stat.ethz.ch/R-manual/R-devel/library/survival/html/quantile.survfit.html>) — Exact plateaus and quantile interpolation.
144. [R survival · survdiff](<https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survdiff.html>) — Log-rank and related tests, including the choice of rho.
145. [R survival · survfit.formula](<https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survfit.formula.html>) — Product-limit estimation, multistate estimates and interval options.
146. [RECIST Working Group · RECIST 1.1](<https://recist.eortc.org/recist-1-1/>) — Solid tumor guidance, target selection, reference sums and response categories.
147. [Risk-based and exposure-based adjusted safety incidence rates](<https://pharmasug.org/proceedings/2020/SA/PharmaSUG-2020-SA-103.pdf>) — Technical examples of first-event person-time and alternative denominators.
148. [Rothwell · Subgroup analysis in randomised controlled trials](<https://pubmed.ncbi.nlm.nih.gov/15639301/>) — Interpretation, interaction and credibility of subgroup claims.
149. [SAS support periods for 9.4 and earlier](<https://support.sas.com/en/technical-support/services-policies/sas-94-earlier.html>) — 9.4M9 availability and dated platform support. Check the actual deployment and product list.
150. [SAS · DATA step reference](<https://documentation.sas.com/api/collections/pgmsascdc/v_065/docsets/lestmtsref/content/lestmtsref.pdf?locale=en#page=259>) — MERGE and BY-group semantics.
151. [SAS/STAT · PROC PHREG MODEL statement](<https://support.sas.com/documentation/cdl/en/statug/63962/HTML/default/statug_phreg_sect020.htm>) — Documented tie handling in this edition. Set the method explicitly.
152. [SciPy · CensoredData](<https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.CensoredData.html>) — Representation of observations with known bounds.
153. [SciPy · empirical distribution and survival functions](<https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ecdf.html>) — Kaplan–Meier estimator for right-censored observations.
154. [SciPy · logrank](<https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.logrank.html>) — Python log-rank testing for two samples with censoring.
155. [SciPy · release announcements](<https://scipy.org/news/>) — Dated project announcements for the scientific Python distribution.
156. [Statistical considerations for adverse events with varying follow-up](<https://pubmed.ncbi.nlm.nih.gov/30458579/>) — Time at risk, estimands and competing events in safety analyses.
157. [statsmodels · PHReg](<https://www.statsmodels.org/stable/generated/statsmodels.duration.hazard_regression.PHReg.html>) — Optional Python Cox regression reference. Select the tie method and event coding explicitly.
158. [statsmodels · release history](<https://www.statsmodels.org/stable/release/index.html>) — Changes in the 0.15.0 release and publication date.
159. [The R Project for Statistical Computing](<https://www.r-project.org/>) — Release announcements and R documentation.
160. [xportr · XPT v5 writer](<https://atorus-research.github.io/xportr/reference/xportr_write.html>) — Checks and warning behavior during transport creation.
