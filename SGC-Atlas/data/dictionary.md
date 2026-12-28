# SGC Atlas data dictionary

Selected literature and dated official records reviewed 28 December 2026. These tables support research education. The sources are selective and do not establish care recommendations, a systematic evidence review or a live trial directory. Every person-level teaching record is fictional. Published results are aggregates only.

## Reading the files

1. CSVs use UTF-8, comma separators, a header and standard double-quote escaping. Each table has a unique case-sensitive `id`. Join within the specified table. Identical keys across tables do not always represent the same entity. IDs such as `G01`, `H06` and NCT numbers are text. Asterisks indicate italic emphasis in the reader.
2. The `sources` field is a space-separated list of keys in `sources.csv`. Its row order determines display numbers, starting at one. `update` links a source to a correction. Read both. A blank identifier, update or parent field means none recorded here. It never implies a negative assay or absence of an event.
3. Percentages computed from integer counts are rounded only for display, to one decimal place. Reported results retain the authors’ precision and confidence intervals where supplied. No event counts are imputed from percentages, time-to-event estimates, rounded rates or survival curves. Zero observed with a positive denominator is distinct from no eligible observations.
4. The examples ZIP contains the input tables named by `exercises.inputs`, plus `exercises`, `sources` and this dictionary. The evidence ZIP also includes the remaining tables and a numbered bibliography. No remote resources are needed to read either archive.

## Evidence tables

| Table | Observation and fields |
| --- | --- |
| sources | One publication, notice, registry snapshot, official label or announcement. `kind`, `author`, `year`, `title`, `venue` identify the item. `locator` specifies the relevant table, section or limitation. `pmid` and `doi` are optional identifiers. `url` is the external target. A link can lead to a subsequently revised page. |
| cohorts | One extracted or reconciled aggregate integer `value` for the specified `group`, `unit` and `label`. `parent` indicates a containing group in this file. Shared parents do not imply disjoint groups. Some rows are nested along more than one dimension. Use only the explicit partitions below. |
| studies | One clinical report per row. `name` identifies the intervention. `registry` names parent studies or states when an identifier was absent from the abstract. `design`, `population`, `selection` and `assessment` define the analysis. `result`, `safety`, `time` and `limit` retain the endpoint, denominator where available, timing, attributable safety scope and limits. One report can pool several studies. |
| registries | One ClinicalTrials.gov parent record. `id` is the NCT number, `title` is the study title, `sponsor` is the reported lead sponsor, `posted` is the snapshot's update-posted date and `status` applies to the parent study. No individual cohort recruitment status is inferred. UMIN records are cited through the respective publications. |
| evidence | One dated HRAS evidence item with `date`, `kind`, `name`, `detail` and `limit`. Distinguish an analysis cutoff, a publication date and the date of a sponsor forecast. The forecast has no observed enrollment, event or response fields. |
| actions | Historical regulatory example with `date`, `jurisdiction`, `drug`, action `type`, biomarker `target`, covered `population` and interpretive `limit`. Check the current prescribing information independently. These actions address defined solid tumor indications. They do not establish HRAS-directed approval. |
| accOutcomes | One published group-level percentage by `arm` and `endpoint` in the randomized axitinib study. `percent` is on a 0–100 scale. Six-month progression-free survival (PFS) is a time-to-event estimate. Objective response rate (ORR) uses a response assessment. Only the cited endpoints are extracted. `origin` identifies published data. |

### Population rules

1. In the international pathology series, benign plus malignant equals all tumors. The mucoepidermoid count sits within malignant tumors. The fraction among those tumors and the fraction among all tumors answer different questions.
2. In epithelial–myoepithelial carcinoma, de novo and carcinoma arising in pleomorphic adenoma (ex PA) partition the series. The corresponding HRAS-mutant counts partition mutant cases. Q61R is a subset of mutants. Immunostaining and sequencing are separate observations. The salivary duct carcinoma co-alteration denominator counts HRAS-mutant samples in a different study.
3. In the salivary tipifarnib report, protocol and individual access partition treated participants. Evaluable and unevaluable also partition treated participants. Partial response (PR), stable disease (SD) and progressive disease (PD) partition the centrally evaluable set here. The same registry also supports a separate squamous cohort. Keep the two diseases separate.
4. In FIT-001, treated and evaluable counts overlap. Among evaluable HRAS-mutant tumors, the selected benefit rows contain a smaller series of salivary cases. PR and SD partition only these selected salivary rows. No all-salivary response denominator is provided by this table. Do not count a planned cohort as an observed one.

## Reading and teaching tables

| Table | Observation and fields |
| --- | --- |
| sites | One gland or grouping of sites. `name`, `location`, `anatomy`, `assess` and `example` explain site and diagnostic context. `related` is a chapter ID. |
| histology | One profile with `name`, `short` abbreviation, illustrative `sites`, tissue `pattern`, diagnostic `context`, `tests`, `caveat`, `course` and linked `chapter`. Historical labels are contextual. No profile assigns a diagnosis. |
| assays | One method per `name`. `observation` is the measurement and `limit` is a specific unsupported inference. |
| terms | One `term` and plain-language `meaning` in this review. |
| chapters | One lesson with `title`, `lead`, `body`, `detail`, worked `example`, `caution`, next reader fragment `next` and caption `link`. G denotes general disease and H denotes the HRAS focus. |
| questions | A prompt `ask` linked to `chapter`. Options `a` and `b` have a single keyed `answer`. `explain` gives reasoning. |
| cases | One teaching route with `name`, `lead`, `origin`, starting `chapter`, `takeaway` and `limit`. Fictional scenarios use evidence for interpretation. No fictional person corresponds to a study participant. |
| steps | A `caseId` joins to cases. `step` orders the `title` and `story`. `origin` distinguishes fictional material from published aggregates. The question fields match questions. `route` opens the related reader destination. |
| exercises | One lab with `title`, `origin`, `prompt`, space-separated table names in `inputs`, expected one-line script result `expected`, `interpretation` and `chapter`. Run the Python or R file named for its ID. |

## Simulated tables

The `origin` field reads `Simulated` on every row below. Keys are local to each exercise. No cross-table linkage between fictional cases is intended.

| Table | Fields and assumptions |
| --- | --- |
| specimens | One specimen per ID. `person` links sampling episodes. `primary` is the site of origin or Unknown, `sampled` is the tissue sampled, and `phase` distinguishes initial procedures from repeat biopsy at recurrence. Count distinct known site names separately from people with unknown primaries. |
| testing | One specimen per row. `dna` is a panel result, `ihc` a protein screen, `fish` a break-apart result, `rna` the original RNA finding and `repeat` the revised view after a second test in T1. Only a named ETV6::NTRK3 call and Negative count as conclusive for this exercise. Failed, Not tested and Unresolved are different exclusions. |
| visits | One scheduled follow-up per `month` after surgery. `local`, `distant` and `function` record separate observations. Missing is a gap. At 18 or 24 months, use first recorded distant recurrence or censor at the last documented distant assessment. |
| profiles | One simulated sample with complete `hras` and `pik3ca` calls. 1 means present, 0 absent. A joint positive counts in both conditional numerators. Keep this arithmetic separate from published samples. |
| reads | One simulated tissue context per ID. `purity` is the percentage of cells that are tumor, `copies` is the local copy number per tumor cell, `variant` counts alternate reads and `depth` counts informative reads. Observed VAF is variant divided by depth, undefined at zero depth. The illustration assumes one variant copy per tumor cell and two reference copies per non-tumor cell. |
