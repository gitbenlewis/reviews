# Reading the CAR-T evidence tables

This interim review has two questions. Track A maps technologies. Track B studies what happened to people. Records in both tracks carry `A+B`. An observation about a specific product and a finding about its underlying design answer different questions.

## Follow a claim

1. Open [outcomes.csv](outcomes.csv). Filter `study` to `eliana`, `type` to `benefit` and `ref` to `C1`. Two rows give 61 remissions with two different starting groups. Keep `group`, `origin`, `time`, `cutoff`, `interval` and `note` beside the number.
2. Match `ref` to `id` in [sources.csv](sources.csv). Read the source type, location, assessment and link. The source ID identifies a particular reading of a document. `report` links related readings. Use [report_links.csv](report_links.csv) to see which clinical or technical profiles refer to it.
3. Follow `study` into [studies.csv](studies.csv) and [study_products.csv](study_products.csv). Match `variant` to `id` in [variants.csv](variants.csv). Then filter [features.csv](features.csv) by that variant. Each property has its own citation. Earlier versions and comparator products can share a program name.
4. To audit selection, use `report` in [selection.csv](selection.csv), [reports.csv](reports.csv) and [records.csv](records.csv). Look up the initial route in [priority.csv](priority.csv) when available. A reading can supersede a preliminary route. A study can contribute several reports and a report can cover several studies.

## File conventions

Tables are UTF-8 CSV with a header, comma separators and double quotes for fields that need them. Import identifiers, dates, ratios and display strings as text. Empty cells represent missing, unreported, inapplicable or unextracted values. The note and underlying source determine which. Never replace a blank by zero. A literal zero denotes an observed count or an explicit estimate. Fields containing lists use a space, a vertical bar and a space (` | `). Additional vertical bars can occur within text. Join using identifier fields rather than prose. JSON retains nested annotations, multiple properties and null values. It also preserves the version-specific source objects underlying derived views.

## Discovery, provenance and eligibility

| File | Unit and meaning |
| --- | --- |
| [searches.csv](searches.csv) | A numbered, executed block. `source`, `date` in UTC, `endpoint` and `query` identify the search. `reported` is the service count, `exported` is the number of returned occurrences and `distinct_in_block` is the number of unique identifiers in that block. |
| [refresh.csv](refresh.csv) | A paired original and refreshed block. Identifiers that repeat, leave or newly enter a block can stay in the overall union. |
| [access.csv](access.csv) | Source coverage and retrieval limits. Unavailable sources have unknown yields. |
| [targeted_searches.csv](targeted_searches.csv), [targeted_screen.csv](targeted_screen.csv) | Supplementary searches and recoverable identifier decisions. A web result count is a list of returned links and can overlap other searches. Do not add it to the database flow. |
| [records.csv](records.csv) | One distinct identifier, including all its `searches`. `fields` indicates what was available for indexing. `recognition` and `signals` are text flags for retrieval. Neither decides inclusion. `publication_type` can contain several labels. |
| [shared_doi.csv](shared_doi.csv), [possible_overlap.csv](possible_overlap.csv) | Shared digital object identifiers (DOIs) and potential normalized-title matches. These are queues for checking, including letters that share a DOI. |
| [reports.csv](reports.csv) | One provisional document key. `origin` distinguishes the discovery union from additional sources. `record_keys`, `refs`, `studies` and `variants` preserve links. Additional documents can lack an indexed identifier. `basis` records access levels. |
| [notices.csv](notices.csv) | An indexed relationship from a PubMed record to a correction, update, retraction or other notice. `linked_pmid` can be empty for a publication type. A correction must be checked in context. |
| [citation_recovery.csv](citation_recovery.csv) | Indexed keys with missing or unresolved titles. The description, locator and URL preserve the recovery decision. A linked citation retains the original report key. |
| [title_votes.csv](title_votes.csv), [title_screen.csv](title_screen.csv) | Two separate AI assessments and their combined priority for records outside the clinical priority and recovery sets. `P` means possible primary report, `R` apparent secondary source, `U` unclear and `X` no clear connection in the title. Either `P` prevails. Any other split becomes `U`. None is a final exclusion. |
| [notice_review.csv](notice_review.csv), [screen_followup.csv](screen_followup.csv) | Additional checks that take precedence over preliminary routes. These preserve the reason and a pointer to the editorial notice, article or DOI. |
| [priority.csv](priority.csv) | Paired AI title or title-and-abstract decisions. `batch` identifies selection into the queue. The two provisional routes, proposed study names and reasons precede the reconciled route and basis. `awaiting` retains uncertainty. `context` is for background. `exclude` is a preliminary decision. |
| [expanded.json](expanded.json) | Additional individual checks of an initial retrieval sample with basis, findings, limitations and location. A partial or abstract reading is labeled. |
| [independent_checks.csv](independent_checks.csv) | A separate reading of a selected source, with the study, evidence track, findings and locator. This sample is not the denominator of all reviewed studies. |
| [full_text_exclusions.csv](full_text_exclusions.csv) | A report checked in full text for the specified scope and excluded for the stated reason. Does not include initial title screens. |
| [selection.csv](selection.csv) | One current status per report key. `used_for` identifies the evidence track. The initial routes, notices and source IDs remain visible. See the status definitions below. |
| [sources.csv](sources.csv) | One citation ID, report key, bibliographic identity, URL, location, type of evidence reviewed, eligibility and reason. Year is the publication or record version year. Retrieval dates pertain to the evidence snapshot. |
| [report_links.csv](report_links.csv), [evidence_links.csv](evidence_links.csv) | Citations linked to studies, pending registrations or profiles, and citations linked to chapters, cases or technology dimensions. A shared source alone does not prove product identity or participant overlap. |

`MED` identifies a PubMed record, `NCT` a ClinicalTrials.gov registration, `EUCTR` the older EU register and `OA` an OpenAlex work. Europe PMC sources include `PMC`, `PPR`, `AGR`, `CBA`, `ETH` and `PAT`. `DOC` is a local key for the document address, with selected identifying query parameters preserved. `UNRESOLVED` retains a citation without a reliable index key. Some preprint and journal identifiers match by DOI. The correspondence is provisional. Different versions, jurisdictions and reports of the same cohort require further review.

### Selection status in this edition

| Value | Interpretation |
| --- | --- |
| `used` | At least one technology or clinical citation informs this edition. Includes provisional readings of abstracts and registry results. |
| `context` | Background, comparison, method or notice. No extracted primary evidence attributed to this key. |
| `mapped` | A follow-up assessment exists without a fully linked citation in the clinical or technical profiles. |
| `registry audit` | Selected official registration checked. A design or posting check alone does not supply a treatment effect. |
| `retrieve` | Positive preliminary signal requiring further assessment. |
| `pending` | Insufficient information, uncertain scope or unresolved access. |
| `initial exclusion` | Outside scope on preliminary assessment. |
| `full-text exclusion` | A full-text decision with a recorded reason. |
| `notice hold` | A retraction or concern requires resolution before use. |
| `unreviewed` | No eligibility decision. Neither an inclusion nor an exclusion. |

The [flow](../methods/flow.json) counts reports once per status. Overlapping source checks, technology terms, study updates and clinical observations count different units. Inspect [the review report](../methods/report.md) before calculating any percentage of the literature.

## Technology and treatment

| File | Unit and meaning |
| --- | --- |
| [technologies.csv](technologies.csv) | A dimension such as cell origin, antigen recognition or delivery. The question, example and limit define what the field captures. |
| [variants.csv](variants.csv) | One identified version, related technology, setting, product or course. `stage` distinguishes evidence in people, models, production, protocols, disclosures and boundary examples. `purpose` and `observed` separate rationale from observations. `limit` explains the inference boundary. |
| [features.csv](features.csv) | One documented `term` on an `axis` for a `variant` with note, source and report. Multiple terms on one axis can coexist. Missing entries show extraction gaps. No unreported feature is carried forward from another version. |
| [aliases.csv](aliases.csv) | A search term or display name for a profile. A study name or synonym can point to several versions. |
| [technology_audit.json](technology_audit.json) | Independent checks on selected profile properties. `axis`, `variant` and `ref` locate the property. `issue` can flag a remaining limitation or a correction incorporated here. |
| [coverage.csv](coverage.csv) | One row per profile and dimension. Explicit absence requires source evidence. `Not extracted` indicates a gap. Unclear fields, abstract omissions and questions inapplicable to clinical care are separate. The terms and references can each be multiple. Join them through `features.csv`. |
| [profile_context.csv](profile_context.csv), [profile_trials.csv](profile_trials.csv) | Assigned reading context and linked registrations. `basis` names the supporting identifier or study. A registration link alone does not show that a feature was used or an outcome observed. |
| [version_links.csv](version_links.csv) | A pair of profiles, its cited relationship and limits. `distinct` preserves separately described versions, `course` links a clinical course or setting, and `possible` flags uncertain identity. The reader can group links to explore how profile counts change. Patient counts never change. |
| [study_products.csv](study_products.csv) | Curated study-to-variant relationships. A related earlier version or component of a mixed cohort can be included. Read `relationship` before treating a link as an exposure. |
| [arms.csv](arms.csv) | Intervention and comparison descriptions per profile, with relevant product links. Some are descriptive roles in a single series. A comparator description such as “no concurrent comparator” does not create a study arm. |

## Clinical and regulatory evidence

| File | Unit and meaning |
| --- | --- |
| [findings.json](findings.json), [evidence_links.csv](evidence_links.csv) | Narrative readings with evidence pointers, interpretations and links into the reader. The link table also covers chapters, cases and technology dimensions. Case scenarios are fictional. |
| [studies.csv](studies.csv) | Profile covering one study, study part, cohort, series or linked program. Registry identifiers are extracted text and sometimes require adjudication. Updates can refer to overlapping participants. |
| [populations.csv](populations.csv) | A local analysis label for `study`, `ref`, `group`, `origin` and `cutoff`. IDs are specific to this build. The same person can occur under several labels. |
| [outcomes.csv](outcomes.csv), [harms.csv](harms.csv) | One reported observation. `harms` is the exact `type=harm` subset. Other types include `access`, `benefit`, `experience` and `follow-up`. Benefit is the endpoint category even when the result is unfavorable. |
| [contrasts.csv](contrasts.csv) | Prioritized study and outcome with hazard ratio `hr`, lower and upper 95% confidence limits, analysis type and preliminary judgment. EFS means event-free survival, PFS progression-free survival and OS overall survival. |
| [comparison_checks.csv](comparison_checks.csv) | A second source extraction for each prioritized hazard ratio, with analysis, limits, preliminary confidence note and reconciliation. Aliases for the source can include a different host from the main citation. |
| [bias.csv](bias.csv), [certainty.csv](certainty.csv) | Initial narrative judgments per clinical profile. These are provisional and carry no completed instrument or formal grade. |
| [result_appraisal.csv](result_appraisal.csv), [direct_appraisal.csv](direct_appraisal.csv) | Outcome-specific judgments about assignment or confounding, missing data, measurement, reporting and other limits. Separate direct comparisons include nonrandomized and adjunct studies. |
| [registry.csv](registry.csv) | ClinicalTrials.gov discovery records. `posted` is the first **registration** posting date. `updated` is the latest record update at retrieval. `match`, `markers` and `signals` summarize keyword matches. `allocation` and `model` are registry fields. |
| [registry_checks.csv](registry_checks.csv), [registry_review.csv](registry_review.csv) | Targeted record checks and a broader design audit. `results` refers to registry posting. The comparison may concern an adjunct, one stage of a trial or a different therapy. Neither table is an exhaustive survey of completed trials. |
| [registrations_pending.csv](registrations_pending.csv) | Selected planned comparisons without posted results at assessment. Excluded from study outcome counts. |
| [decisions.csv](decisions.csv) | Jurisdiction, product, official action, scope and source. `first` is the date of the event described, sometimes known only by month. Product overviews can mention later indications. Verify the current local label. |
| [updates.json](updates.json) | Funding, overlap, correction and timing notes with links and their limitations. |

`n` and `N` are optional reported counts in the unit described by the row. Examples include people, procedures, reports or events. `N` can denote a combined comparison population. `result` preserves the reported value and rounding. A time-to-event probability, adjusted rate or score is not a simple fraction. `interval` can be a confidence interval, range, interquartile range or explicit statement of missing information. `origin` starts the clock. `time` describes the observation window. `cutoff` describes analysis maturity. `note` can qualify the observation or identify the relevant table. Do not add percentages across overlapping rows.

The JSON inputs include curated technology and clinical profiles, regulatory summaries, reading sources, amendments to study records, [chapters](chapters.json), [fictional cases](cases.json) and a [glossary](glossary.json). The authoritative list of merged inputs is in [derive.py](../analysis/derive.py). The separate examples archive identifies fictional data explicitly. No patient-level data or restricted full-text exports are included.
