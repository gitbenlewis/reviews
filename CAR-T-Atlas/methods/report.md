# CAR-T therapy · Methods and limits

**Interim systematic review · 29 December 2026 UTC**

[Findings](results.md) · [Selection flow](flow.md) · [Protocol](protocol.md) · [Amendments](amendments.csv) · [Data dictionary](../data/dictionary.md) · [Source readings](../REFERENCES.md)

## What did the review ask?

The technology question (A) asks how chimeric antigen receptor T-cell therapies differ and what evidence exists for each variation. The clinical question (B) asks what happened to people considered for or treated with those therapies. A paper may address both. We looked across indications, ages, countries, languages and dates. Clinical studies include treatment outside oncology. Preclinical reports, protocols, related platforms and regulatory documents have distinct roles.

The [protocol](protocol.md) followed exploratory reading and preceded formal selection. It was not registered. The [amendment log](amendments.csv) describes changes to searches, prioritization, duplicate handling and interpretation. The plan calls for independent eligibility assessment, extraction and critical appraisal. Those activities remain incomplete. This edition reports work done so far and preserves undecided records. **The findings may change after further review.**

## Where did we look?

We searched from database inception to the recorded searches on 29 December 2026 UTC. [Exact queries, dates, endpoints and yields](../data/searches.csv) cover seven PubMed blocks, eleven Europe PMC blocks, eight ClinicalTrials.gov blocks, two queries of the historical EU Clinical Trials Register and one OpenAlex dissertation search. We also followed references and citations in Europe PMC for twelve starting reports. These two directions contribute 24 further blocks. The 53 blocks overlap.

The strategies combine terminology for historical and current therapy, named products, alternative designs, disease and safety questions, multilingual terms and trial identifiers. The [search scripts](searches/README.md) preserve terms, field choices, citation seeds, pagination and replay instructions. Independent AI checks flagged ambiguous abbreviations, service-specific field behavior and broad registry matching. Early pilots informed the strategy. They are outside the executed search counts.

The search date identifies the accessible snapshot. Publication, electronic release, database indexing, trial registration, regulatory action and clinical cutoff can fall on different dates. A future issue date alone does not establish availability by the search date. A same-day repeat of all blocks left the union unchanged. The first Europe PMC block initially repeated MED:38959896 and gained MED:41972821 on repeat. The latter ID was already in another block. The second initially repeated MED:29226764. The [refresh log](../data/refresh.csv) retains both observations. Original memberships underlie the flow.

[Targeted checks](../data/targeted_searches.csv) included regulatory labels, clinical reviews, meeting reports, primary publications and related follow-up. Additional documents enter by key. We did not add web hit totals to database counts. See [access attempts](../data/access.csv) for failed queries, missing exports and other limits. There is incomplete coverage of subscription indexes, regional sources, languages, conference proceedings, dissertations, patents and unpublished designs. Lack of an accessible abstract, paper or registry result cannot establish absence of evidence.

## Which records describe the same evidence?

First we retained the links between each service identifier and its search blocks. We paired a preprint-index entry with a unique corresponding MED entry by DOI on a provisional basis. Journal correspondence may share a DOI and title, so we retained separate MED IDs. [Shared DOIs](../data/shared_doi.csv) and [similar titles](../data/possible_overlap.csv) flag records for further inspection. A DOI match does not establish the same analysis or participants.

A [source ID](../data/sources.csv) identifies one reading and its locator. A [report key](../data/reports.csv) can link several readings. A study may have more than one report, follow-up, treatment version or analysis population. We used trial identifiers, dates, settings, products and author descriptions to check selected overlaps. We kept uncertainty explicit. For example, C255 describes children from C69 and C118, while C257 updates the ZUMA-3 group in C38. The pooled C254 glioma study lacks definitive participant linkage to C117. None of those citations supplies an additional independent sample merely by having its own ID.

## How did screening work?

The [selection flow](flow.md) distinguishes indexed keys from additional sources. The indexed set has three disjoint starting queues.

1. **Clinical priority.** Two separate AI passes assessed titles and available abstracts for 1,643 records. The initial sample used named trials and randomization signals. Additional batches used trial indexing, publication type and comparison terms. Of these records, 1,601 had an abstract and 42 had a title only. The passes agreed on 1,526 initial routes. An oversight pass assessed the 117 differences and retained the [original votes, reasons and adjudications](../data/priority.csv). An enriched sample cannot estimate eligibility in the rest of the literature.
2. **Broad title assessment.** Two separate AI passes assessed the same 37,908 further titles, including available intervention names on registrations. Work was divided into six queues using source and indexing clues. The [raw codes](../data/title_votes.csv) and [combined routes](../data/title_screen.csv) preserve disagreements. If either pass marked a possible primary study, it kept that priority. Other disagreements stayed unclear. A title judgment alone never excludes a record. Some studies embedded in reviews emerged in this pass.
3. **Missing information.** The [recovery log](../data/citation_recovery.csv) retains 27 keys with missing or unresolved title information. It gives the source, basis for any reconstructed link and remaining uncertainty. This was a separate assessment.

The [current status](../data/selection.csv) incorporates further checks. `unreviewed` means no eligibility decision, including for records that have undergone title assessment. Positive preliminary screens can remain in `retrieve`. Some abstracts support a provisional feature or observation. [Full-text exclusions](../data/full_text_exclusions.csv) describe the decisions reached so far. There is no final number of full texts assessed or independent studies included. We keep [editorial notices](../data/notices.csv), [notice decisions](../data/notice_review.csv) and [subsequent checks](../data/screen_followup.csv) visible. An unresolved retraction or concern prevents primary use. A correction requires attention to the affected result.

## What was extracted?

The [technology map](../data/coverage.csv) uses sixteen questions across cell origin and composition, recognition, signaling, control, functions, expression, production and clinical use. Each extracted [feature](../data/features.csv) names its source. Explicit absence, an unclear description, a gap in extraction and inapplicability have different meanings. A protocol establishes a proposed approach. An animal result establishes an observation in that model. Neither establishes a patient benefit. We did not infer a component from a trade name or from another version. [Version links](../data/version_links.csv) distinguish shared programs and courses from possible or distinct designs. Grouping related profiles changes the descriptive counts without combining participants.

Clinical extraction keeps the [study](../data/studies.csv), [population](../data/populations.csv), [observation](../data/outcomes.csv), time origin, window, cutoff and [source](../data/sources.csv) together. We separated access, clinical outcomes, follow-up, patient experience and harms. We retained source rounding and missing values. We did not derive event counts from rounded percentages. People, procedures, manufacturing attempts, treatment episodes, events and reports are different units. Treated samples may exclude early progression or death. Safety grading, assessment schedules, follow-up maturity and reporting practices vary.

[Registration checks](../data/registry_review.csv) distinguish a randomized CAR-T strategy from randomized supportive care, allocation in one phase and comparisons of other treatments. The presence of posted results refers to a registry record. A publication can exist without a posted result. [Regulatory decisions](../data/decisions.csv) describe dated actions within a jurisdiction and indication. A first approval date may precede later changes in scope. Consult current product information before drawing a clinical conclusion.

## How were findings compared?

The [comparative synthesis](results.md) retains each study, clinical question, estimate, confidence interval and analysis. Assignment to a treatment strategy includes the period before infusion. A response analysis among recipients addresses a later, selected population. Follow-up among responders introduces further selection. We kept primary, later, weighted and switching-adjusted estimates distinct. Treatment changes, missing responses, early deaths, selective reporting and different event definitions can affect the direction and size of a comparison. No pooled estimate, network comparison or product ranking was calculated.

A second AI extraction checked the [prioritized hazard ratios and confidence limits](../data/comparison_checks.csv). The [result assessments](../data/result_appraisal.csv), [other comparisons](../data/direct_appraisal.csv), [clinical source checks](../data/independent_checks.csv) and [technology checks](../data/technology_audit.json) show what was reviewed. Sponsor involvement, reporting discrepancies and follow-up overlap were examined for selected studies. Descriptive confidence notes remain preliminary. Formal RoB 2, ROBINS-I, JBI and SYRCLE assessments and GRADE certainty judgments under the protocol are incomplete. We did not quantify publication bias or assume that unavailable results resembled accessible ones.

## Who reviewed it and what remains?

Separate AI agents completed the paired assessments and selected independent checks. An AI oversight pass integrated the data, reviewed disagreements and compared reports. These passes can share model errors. They do not constitute independent human review or clinical validation. No external registration, human peer review or patient consultation is claimed. Funding and competing-interest declarations for this review were unavailable. Trial funding information in the evidence tables applies to the original studies.

Further work includes retrieving and assessing remaining records, linking overlapping studies, double-checking extractions and corrections, completing the protocol’s critical appraisal and updating searches before final synthesis. The [selection log](../data/selection.csv) records open work. The [reader](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/) and printable guide are educational. They cannot determine treatment eligibility or give individual medical advice.

## Reproduction and reuse

Run `python3 -B analysis/derive.py` in the extracted evidence archive using Python 3.10 or newer. This rebuilds the derived tables and summaries offline. Verify `SHA256SUMS.txt` before rebuilding. [Replay instructions](searches/README.md) cover separate retrieval. The archive contains factual metadata and original annotations. Linked articles, databases and product documents remain subject to their source terms. No restricted bulk exports, individual patient records or full-text collection accompany it.
