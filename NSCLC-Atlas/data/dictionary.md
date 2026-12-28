# Non-small cell lung cancer · table dictionary

Use UTF-8 and read identifiers as text, including leading zeros. Each table has a unique id within that table. A blank field means unavailable or inapplicable. It never encodes an observed zero. A sources field contains space-separated keys into sources.csv. The first evidence number in the reader corresponds to the first data row of sources.csv. See REFERENCES.md for the numbered crosswalk and locators.

## Observations and derivations

| Table | One row represents | Fields and interpretation |
| --- | --- | --- |
| flow | A stage in the Benayed series | count is the number of tumors retained at the labeled step. meaning describes eligibility and losses. Steps nest and cannot be summed. The two interactive yields divide positive by attempted or successful. |
| landscape | A published feature definition in one TCGA series | cohort_size identifies the series. positive gives an exact numerator where supplied for the calculation. Otherwise reported_percent preserves the publication’s rounded percentage without inventing counts. feature can name a gene or a group. definition specifies the call set. Do not add overlapping rows. |
| landmark | A conditional fraction in TRACERx | numerator and denominator count people. window gives sampling eligibility. The positive predictive value and relapse sensitivity use the same overlap with different denominators. Relapse includes incompletely resected disease detected during follow-up under this paper’s definition. |
| models | An experimental EGFR kinase structure | id is the PDB entry. variant is the engineered change or reference. resolution is in angstroms. reference gives the UniProt accession and construct range. missing lists entirely unmodeled residues. partial lists residues with incomplete atom sets and without_ca identifies partially modeled residues missing an alpha carbon. ligand names the PDB code and residue number. sha256 identifies the source PDB text file from files.rcsb.org/download/{id}.pdb. |
| contacts | Nearest modeled protein and gefitinib atoms for one selected residue | pdb joins models. residue and code give chain A residue number and name. atom and ligand_atom are PDB atom names. angstrom is the minimum Euclidean heavy-atom distance rounded to 0.001 Å. The viewer rounds again for display. The viewer includes residues closer than 4.5 Å before rounding and modeled orientation sites 719, 745, 790, 793, 797, 858 and 866. Position 866 is present only in 2ITO. Use chain A ATOM records with a blank or A alternate location, and chain A IRE ligand atoms. The selection rule serves navigation. It cannot establish bonding. |

## Clinical evidence

| Table | One row represents | Fields and interpretation |
| --- | --- | --- |
| measures | A term used to interpret trial results | term gives the name and abbreviation where relevant. definition explains what to check against the cited method or study. |
| trials | A particular population, outcome and cutoff | study can recur. registry lists one or more NCT keys. setting, marker and eligibility describe selection. intervention and control are in display order. n1 and n2 give the displayed analysis denominators. Empty n2 indicates no parallel comparison. endpoint and assessment specify event, assessor and timing where applicable. result carries units. uncertainty includes the interval level when supplied. cutoff is the analysis date, followup gives its observation context. interpretation lists limits. Do not pool follow-up reports. |
| registries | One ClinicalTrials.gov record | id is the NCT number. study is the display label. sponsor is the registered lead sponsor at retrieval. phase applies to the registered study. updated is the last posted registry update at retrieval, independent of the paper’s cutoff. url links to the live record. |
| burden | An additional surgery, safety or participant-reported outcome | trial references the related analysis ID. The named measure, population and value control the denominator and units. A companion report can have its own visit schedule. Use its sources. |
| actions | A dated US FDA event | drug names the intervention. category and scope summarize that notice only. trial references an illustrated analysis when available, without implying that every between-report population matches. Later decisions are outside this selected timeline. |
| targets | A molecular or antigen entry | name includes aliases. family, role and test distinguish mechanism and measurement. context and evidence specify the illustrated setting and strength. limit qualifies the interpretation. chapter and trial link to relevant records. |
| drugs | An agent or regimen | mechanism and target describe the intervention. reports contains zero or more illustrative trials.id keys. note specifies differences between entry criteria and mechanism. This index is selective. |

## Teaching material

| Table | One row represents | Fields and interpretation |
| --- | --- | --- |
| sources | A citation | author, title, venue and year identify the source. kind labels evidence type. locator identifies what to inspect at url. Living references may change. |
| chapters | A reading | lead is the opening question. body and detail supply context. prompt, interpretation and limit form the worked example. route and action link to the reader by URL fragment. |
| questions | A knowledge check | chapter references chapters.id. right and wrong are alternative answers. why explains the reasoning. |
| cases | A guided route | history is an introductory vignette or research exercise. type distinguishes fictional cases from the published-count exercise. |
| steps | A route observation | route references cases.id. title, finding, question and answer describe a step. destination is a fragment within the reader. action is the link label. |
| exercises | A reproducible calculation | input identifies the file and provenance. task defines columns. answer and caveat give a worked interpretation. The separate example archive contains the data and code. |

All vignettes and sample profiles are fictional. Published aggregates stand alone. No patient-level data have been reconstructed. Editorial explanations and diagrams are original. Coordinate data are from the worldwide Protein Data Bank, CC0 1.0. See the citations for the source authors. A link to a publication does not transfer reuse rights to its figures or full text.
