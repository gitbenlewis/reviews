# RTK Atlas methods and validation

**Original review through 22 December 2026 · Focused update on 29 December 2026**

[Start with KIT](index.html#kit) · [Read the review](index.html) · [Check a reference](REFERENCES.md) · [Reproduce the build](README.md#rebuild-and-check)

## Scope of the review

This narrative review follows selected receptor tyrosine kinases (RTKs) from normal physiology through altered signaling, measurements, drug binding and clinical studies. The 20-family directory gives readers a broad protein reference. The experimental examples, tumor cohorts, indications and US actions focus on comparisons that teach a specific distinction. The review has no systematic search protocol, pooled efficacy estimate or claim of complete trial coverage. It cannot determine an individual diagnosis or treatment.

The original review used evidence available through 22 December 2026. The focused update added selected primary sources, checked corrections and compared reports with registry and regulatory records. Database release, study import, trial cutoff, first online publication, journal issue and regulatory action dates can differ. A source year can identify an online report or a database snapshot. Use the [clinical analysis cutoff](output/data/trials.csv) and the [dated US action](output/data/authorizations.csv) for their respective questions. Regulatory records describe selected historical decisions. Check the current indication and prescribing information before clinical use.

| Material | Included in this edition | What the reader can verify |
| --- | --- | --- |
| [Chapters](index.html#chapters) | 36 chapters, 228 sections | Each section links to sources. |
| [Four paths](index.html#paths) | 16 [investigations](output/data/investigations.csv), four per path | Each investigation links to one of chapters 21–36, an example, an interpretation and its limits. |
| [Proteins](index.html#receptors) | 58 proteins, 20 historical families, 965 features | Sequence, accession, version, position and available evidence codes. |
| [Mechanisms](index.html#pathways) | 36 signaling routes, 43 experiments, 30 alterations | The stimulus, model, comparison, result and limits of the inference. |
| [Measurements](index.html#assays) | 13 assay examples, eight tumor studies, 928 specimen partitions | Which specimens qualified and which events could be measured together. |
| [Tissue contexts](output/data/tissues.csv) | 24 records across 20 families | Which cell sends a signal, which receives it and what the study measured or left open. |
| [Pharmacology](output/data/measurements.csv) | Seven experimental measurements | System, units, conditions and interpretive limits for each value. |
| [Interventions](index.html#drugs) | 38 profiles, 27 drawings, 20 structures, 19 resistance examples | The molecular target, experimental construct, binding geometry and selection context. |
| [Clinical evidence](index.html#trials) | 49 analyses across 42 registry identifiers, 10 cases, 27 US action records | Population, endpoint, comparator, uncertainty and how multiple reports relate to one another. |

## How we selected the update

On 29 December we searched [Europe PMC](https://europepmc.org/) once per family for recent MED records. For `TERMS` we joined the quoted gene symbols from the [receptor directory](output/data/receptors.csv) with `OR`. We added HER2 and HER3 for ERBB, c-KIT and CD117 for PDGFR, VEGFR2 and VEGFR1 for VEGFR, TRKA for TRK, c-Met for MET and ephrin for Eph.

```text
SRC:MED AND FIRST_PDATE:[2026-12-23 TO 2026-12-29]
AND TITLE_ABS:(TERMS)
AND TITLE_ABS:(kinase OR receptor OR resistance OR signaling OR inhibitor OR mutation OR fusion)
```

The 20 queries returned 74 distinct PubMed identifiers. We screened titles and selected records that illustrated a mechanism, an assay limitation or a clinical comparison in the new chapters. We set aside ambiguous symbol matches, isolated cases and topics outside those questions. Five examples came from this search. They cover [VEGFR2 recycling](https://pubmed.ncbi.nlm.nih.gov/43237630/), [B cells in the tumor microenvironment](https://pubmed.ncbi.nlm.nih.gov/43231584/), [RNA testing in a selected sarcoma series](https://pubmed.ncbi.nlm.nih.gov/43243094/), [retrospective treatment sequences](https://pubmed.ncbi.nlm.nih.gov/43233924/) and a [review of KIT inhibition in mastocytosis](https://pubmed.ncbi.nlm.nih.gov/43007045/). Publication dates and indexing can change after a search.

We also looked up earlier studies by topic, identifier and structure accession without a lower date limit. The update adds linked experiments and pathways for DDR1, RET, PTK7, ROR2, ROS1 and KDR. Eighteen families now have a pathway and an experiment. The tissue directory states the limits of the selected evidence for LMR and STYK1. We checked [FDA oncology notifications](https://www.fda.gov/drugs/resources-information-approved-drugs/oncology-cancerhematologic-malignancies-approval-notifications) for the update interval and found no additional action within scope. This targeted process can miss recent, unindexed or differently named work.

## What the KIT example shows

The [four views](index.html#kit) use a schematic to locate regions on [human KIT, CD117](https://www.uniprot.org/uniprotkb/P10721/entry). Domain locations and reference residues use the 976-residue precursor. The picture places the ligand above the membrane for orientation. The viewer separates observations from three X-ray constructs.

| Topic | Evidence and cross-check | Limit |
| --- | --- | --- |
| KIT pairing by stem cell factor | [2E9W](index.html#structures/2E9W/381) contains two KIT ectodomains and a stem cell factor dimer. The deposited assembly uses the identity operation. Chains A and B follow P10721. Add 25 to author positions in C and D for [P21583](https://www.uniprot.org/uniprotkb/P21583/entry). All 1,197 resolved backbone positions were checked. | At 3.5 Å resolution these are fitted contacts. The membrane and intracellular kinase are absent. Compare the [cell experiment](index.html#experiments/b-exp-kit-scf) and [later structural analysis](https://pubmed.ncbi.nlm.nih.gov/36943885/). |
| Position of the regulatory segment | [3G0E](index.html#structures/3G0E/557) includes Trp557 in the region next to the membrane. In [1T46](index.html#structures/1T46/557) the first mapped receptor position is Gly565. Compare the studies of [imatinib](https://pubmed.ncbi.nlm.nih.gov/15123710/) and [sunitinib](https://pubmed.ncbi.nlm.nih.gov/19164557/). | A gap in the experimental construct cannot establish loss of the segment in a tumor. |
| Inhibitor contacts | [1T46](index.html#structures/1T46/670) places the Thr670 side-chain oxygen 2.950 Å from imatinib N13. [3G0E](index.html#structures/3G0E/670) shows the same position with sunitinib. | A static contact alone cannot explain the response of a resistant lesion. See the [surgical series](https://pubmed.ncbi.nlm.nih.gov/15930355/) and [model comparisons](https://pubmed.ncbi.nlm.nih.gov/30792533/). |
| Variant identity in the experiment | Both drug-bound structures contain aspartate at position 816. [D816V](index.html#alterations/b-alt-kit-d816v) replaces it with valine. The [ROSA mast cell study](https://pubmed.ncbi.nlm.nih.gov/24677542/) distinguished factor-independent growth from mediator release. | A reference residue locates a change. A cell model cannot measure clinical symptom relief. |

For the expanded [residue exercise](index.html#lab/B1/2E9W/446) we compared all 1,822 displayed Cα positions with independent copies of [2E9W](https://www.rcsb.org/structure/2E9W), [1T46](https://www.rcsb.org/structure/1T46) and [3G0E](https://www.rcsb.org/structure/3G0E). All three file hashes matched. On 2E9W chain A, residue 381 has coordinates, 446 lies within the construct but lacks coordinates and 530 lies beyond the construct. A gap in the model therefore has more than one possible explanation.

In advanced gastrointestinal stromal tumor, [S0033](https://pubmed.ncbi.nlm.nih.gov/18955451/) randomized imatinib dose. The genotype comparison was observational. The [PEAK analysis](index.html#trials/c-peak) estimated the effect of adding bezuclastinib to sunitinib. The [US action of 24 November 2026](https://www.fda.gov/drugs/cancer-approvals/fda-approves-bezuclastinib-combination-sunitinib-advanced-gastrointestinal-stromal-tumors) did not require a particular KIT mutation. In indolent systemic mastocytosis, [PIONEER](https://pubmed.ncbi.nlm.nih.gov/38320129/) used the change in symptom score at week 24. Serum tryptase and KIT D816V allele burden address different outcomes.

## Receptor identities and residue numbers

The [directory](output/data/receptors.csv) follows the 20-family map in [Lemmon and Schlessinger, Figure 1](https://pubmed.ncbi.nlm.nih.gov/20602996/) and [Zhang and Li, Table 1](https://pubmed.ncbi.nlm.nih.gov/38077251/). Family membership alone cannot establish that a protein has tyrosine kinase activity. For example, the historical LMR group includes serine/threonine kinases. [LMTK2](https://www.uniprot.org/uniprotkb/Q8IWU2/entry) has two annotated membrane spans. An [experiment on LMTK2 topology](https://pubmed.ncbi.nlm.nih.gov/23114966/) placed both ends on the cytoplasmic side.

The optional [collector](collect_receptors.py) queries reviewed human UniProtKB entries. It selects primary symbols. A synonym search for MET can also return SLTM. We matched gene IDs, accessions, canonical sequences, versions and feature coordinates to UniProtKB release 2026_04. The [feature table](output/data/features.csv) includes signal peptides, membrane spans, topological regions, domains, active sites, binding annotations and phosphotyrosines. It omits other types of modification. Every displayed interval is one-based and inclusive. All 265 retained phosphotyrosines map to tyrosine. Several annotated features can cover a single position.

The table preserves [Evidence & Conclusion Ontology](https://www.ebi.ac.uk/ols4/ontologies/eco) identifiers when the entry supplies them. In [UniProt’s evidence system](https://www.uniprot.org/help/evidences), ECO:0000269 denotes experimental evidence, ECO:0007744 combines computation and experiment, ECO:0000255 indicates a sequence model, ECO:0000250 indicates sequence similarity and ECO:0000305 indicates curator inference. Missing feature-level codes leave the supporting method unspecified. An annotated site does not establish occupancy in a particular specimen.

| Residue numbering | Source convention | Canonical record |
| --- | --- | --- |
| EGFR tail phosphorylation | Tyr1045, Tyr1068, Tyr1086 and Tyr1148 on the mature chain | [P00533](https://www.uniprot.org/uniprotkb/P00533/entry) includes a 24-residue signal peptide. The corresponding sites are Tyr1069, Tyr1092, Tyr1110 and Tyr1172. |
| Insulin receptor | Arg1174Gln after signal peptide removal | [P06213](https://www.uniprot.org/uniprotkb/P06213/entry) includes 27 additional residues at the start, placing the variant at Arg1201. |
| HER2 insertion in the opening diagram | The paper describes an insertion of YVMA between Ala775 and Gly776 | [P04626](https://www.uniprot.org/uniprotkb/P04626/entry) has Ala and Gly at those reference positions. [Li and colleagues](https://pubmed.ncbi.nlm.nih.gov/26723242/) observed that insertion in three of the four mutation-positive specimens. |

Numbering shifts depend on the exact protein and sequence version. The same receptor can have different author numbering in two structures. For example, 1M17 uses a 24-residue offset and 1XKK uses reference numbers. Consult the mapping of the particular chain.

## Specimen analysis

The [cohorts](output/data/cohorts.csv) use data generated by [The Cancer Genome Atlas (TCGA) Research Network](https://www.cancer.gov/about-nci/organization/dcb/research-programs/past-programs/tcga). We used eight selected [PanCancer Atlas](https://pubmed.ncbi.nlm.nih.gov/29625050/) studies available through [cBioPortal](https://pubmed.ncbi.nlm.nih.gov/22588877/). Each import date belongs to the portal snapshot. It does not date tissue acquisition. The portal supplies retrospective research measurements. Neither the discrete copy-number category nor a mutation record is a validated clinical HER2 test.

1. Identify a study and a gene. Intersect the study’s `_sequenced` and `_cna` specimen IDs. Evaluate the portal’s `_cnaseq` list separately. It was a subset of the intersection in every study at this snapshot. Require a numerical copy call for the gene in either analysis.
2. Count a specimen once when its mutation record has a qualifying consequence. The included terms are `Missense_Mutation`, `Nonsense_Mutation`, `Nonstop_Mutation`, `Splice_Site`, `Frame_Shift_Del`, `Frame_Shift_Ins`, `In_Frame_Del`, `In_Frame_Ins` and `Translation_Start_Site`. Exclude explicit germline calls. Unspecified origin remains uncertain. This screen includes potential passengers. A specimen’s presence in a profile does not ensure every position was callable.
3. Count a high-level amplification only for a discrete GISTIC value of +2. A +1 gain falls outside the definition. Other calls include neutral estimates and losses. Nuclear ploidy, purity and heterogeneity complicate copy-number interpretation.
4. Count four mutually exclusive cells per gene and sample definition. The cell labeled neither lacks both qualifying events. It can contain an unmeasured fusion, a copy loss, a missed variant or an alteration outside the screen. A zero cell among eligible specimens is an observed zero. A conditional fraction with no eligible specimens is undefined.
5. Keep overlapping definitions and genes separate. The tables do not infer patient-level prevalence, mutual exclusivity, drug sensitivity, survival, allelic phase or clonal co-occurrence. No individual specimen records travel with the download.

| Study | Sequenced | Copy profile | Shared IDs | Combined list |
| --- | ---: | ---: | ---: | ---: |
| [Invasive breast carcinoma](https://www.cbioportal.org/study/summary?id=brca_tcga_pan_can_atlas_2018) | 1,066 | 1,070 | 1,052 | 996 |
| [Lung adenocarcinoma](https://www.cbioportal.org/study/summary?id=luad_tcga_pan_can_atlas_2018) | 566 | 511 | 511 | 507 |
| [Stomach adenocarcinoma](https://www.cbioportal.org/study/summary?id=stad_tcga_pan_can_atlas_2018) | 436 | 438 | 434 | 434 |
| [Colorectal adenocarcinoma](https://www.cbioportal.org/study/summary?id=coadread_tcga_pan_can_atlas_2018) | 534 | 592 | 532 | 526 |
| [Bladder urothelial carcinoma](https://www.cbioportal.org/study/summary?id=blca_tcga_pan_can_atlas_2018) | 410 | 408 | 407 | 406 |
| [Glioblastoma](https://www.cbioportal.org/study/summary?id=gbm_tcga_pan_can_atlas_2018) | 397 | 575 | 380 | 378 |
| [Head and neck squamous cell carcinoma](https://www.cbioportal.org/study/summary?id=hnsc_tcga_pan_can_atlas_2018) | 515 | 517 | 509 | 496 |
| [Acute myeloid leukemia](https://www.cbioportal.org/study/summary?id=laml_tcga_pan_can_atlas_2018) | 200 | 191 | 191 | 190 |

The reason for the differences between these lists is undetermined. In invasive breast carcinoma, the intersection gave 23 ERBB2 variant only, 116 amplification only, 6 both and 907 neither. The combined list gave 23, 112, 6 and 855. The shared count of six answers two different questions. Among the 29 variant-positive specimens in the intersection, 6/29 also had amplification. Among the 122 with amplification, 6/122 also had a variant.

The update repeated both partitions for ERBB2, EPHA8 and MST1R in the breast study using public sample lists and discrete copy calls. For ERBB2, switching to the combined list gives 6/29 and 6/118. For EPHA8 in the intersection the fraction among sequence-positive specimens is undefined (0/0), while the fraction among amplified specimens is zero (0/1). [Change the condition](index.html#lab/C3) to see the difference.

A separate calculation retrieved specimen IDs from the individual sample-ID endpoints, queried explicit specimen sets with detailed mutation records and retrieved discrete amplification events. All four cells matched for each of the 928 gene, study and membership combinations. Repeat collection is optional. The ordinary build runs entirely offline.

## Structural and chemical evidence

The [complex table](output/data/complexes.csv) identifies the experimental construct, chain, reference mapping, ligand and unresolved positions. The selected Cα traces, interface atoms and short distances are an educational subset of each X-ray deposit. Coordinates represent one static conformation. A short distance cannot establish a hydrogen bond, affinity, inhibition or tissue exposure. The opening drawing is schematic and separate from the experimental structures.

An independent download matched all 20 mmCIF file hashes. The audit checked author residue numbers, insertion codes, chain and atom names, 8,986 Cα positions and 3,096 selected heavy atoms. Recalculation of 255 distances agreed to the displayed precision. Of the 6,763 mapped receptor positions, the following differed from the human reference. The viewer uses the primary chain for links to a receptor sequence. Partner chains retain the numbering used by the deposit.

| Deposit | Resolved differences from reference |
| --- | --- |
| 1YY9 | S498K, N540K, E634R |
| 2E9W | N130S and N145S in KIT A. The second KIT chain has the same two changes. |
| 5D41 | T790M, V948R |
| 6JXT | E866A, K867A. The engineered E865A lacks coordinates. |
| 6LUD | T790M, C797S, L858R, E865A, E866A, K867A |
| 7WCL | C584S |
| 9GBE | L1196M, G1202R |

We compared the chemical component identifiers in the 15 small-molecule complexes with the corresponding PubChem parent InChIKeys. The 27 compound drawings matched the retrieved PubChem PNG files byte for byte. Formulae and InChIKeys matched the compound records. The free parent drawing can differ from a salt, conjugate or covalently bound form. Antibodies and other proteins do not have a small-molecule drawing here. The VEGF–receptor fragment in 1FLT and the KIT complex in 2E9W illustrate ligand recognition. Neither has a drug link.

## Source and result checks

The [source index](REFERENCES.md) has 494 distinct entries. Reference numbers follow first use in chapter sections, then the remaining records in the tables. Use stable IDs for joins. Adding an earlier citation can change the numbers. The printed bibliography keeps the master numbers for the subset cited in the guide.

1. We checked 303 PubMed identifiers against literature metadata, including the records linked via 15 PubMed Central URLs. We reviewed first online and issue dates when they differed. The chapter sources include the published corrections to the [HER2–HER3 structural study](https://pubmed.ncbi.nlm.nih.gov/35132240/) and the [EGFR transformation study](https://pubmed.ncbi.nlm.nih.gov/39284164/). The literature set includes 25 records dated 2026.
2. We checked the 51 registry links from the 49 analyses against 42 distinct [ClinicalTrials.gov](https://clinicaltrials.gov/) records, including the study title, phase and last update. One report can combine several trials. A registry can also have separate analyses of different endpoints, populations or follow-up times. The primary report or regulatory analysis supplies the reported result. A registry listing alone cannot establish efficacy.
3. For the original edition we matched numbers in the estimate and uncertainty fields of all 49 rows to the combined text of their cited abstracts, available full reports or regulator records. This screen included leading-zero and decimal-symbol variants. It tests transcription only. The checks below reviewed the population, denominator, endpoint and interpretation as well. We did not reanalyze participant-level data or recalculate the trials’ confidence intervals.
4. The atlas describes 27 selected US actions, including 13 in 2026. Its sources include 24 FDA notices or letters and eight prescribing information documents. The additional avapritinib label supports a trial comparison. One decision can cover several indications. An indication can have more than one action over time. For example, the [infigratinib record](https://www.fda.gov/drugs/cancer-approvals/withdrawn-fda-grants-accelerated-approval-infigratinib-metastatic-cholangiocarcinoma) documents the accelerated approval and the later withdrawal.

PubMed metadata linked 13 original records to errata and flagged no retractions or expressions of concern. We reviewed selected corrections, including [ADMIRAL](https://www.nejm.org/doi/10.1056/NEJMx220003) on previous inhibitor exposure and withdrawal, [DESTINY-Breast05](https://www.nejm.org/doi/full/10.1056/NEJMx260006) on a subgroup and distant recurrence, a [KIT disclosure](https://pubmed.ncbi.nlm.nih.gov/31123346/) and [HER2 consensus affiliations](https://pubmed.ncbi.nlm.nih.gov/35461023/). The metadata check cannot rule out all problems. We lacked full text for some corrections, including those linked to the [EGFR report](https://pubmed.ncbi.nlm.nih.gov/24353160/) and the [FGFR correction record](https://pubmed.ncbi.nlm.nih.gov/43212148/).

| Check | What changed the interpretation |
| --- | --- |
| [ReFocus](https://pubmed.ncbi.nlm.nih.gov/41571046/) | Among 16 participants without prior FGFR inhibitor exposure, the [patient table (XLSX)](https://ars.els-cdn.com/content/image/1-s2.0-S092375342600013X-mmc1.xlsx) shows three with FGFR2 kinase mutations alone, four with bypass alterations alone, five with both and four with neither. Eight had any FGFR2 kinase mutation. Only five had multiple entries in that column. Patient-level co-detection cannot establish clonal phase. |
| [Lung adenocarcinoma and HER2](https://pubmed.ncbi.nlm.nih.gov/26723242/) | The three opening results use 148 specimens for sequence testing, 175 for gene amplification and 25 for protein staining. A measured zero among the stained specimens says nothing about staining in the untested specimens. |
| [DESTINY-Breast04](https://pmc.ncbi.nlm.nih.gov/articles/PMC10561652/) | The primary progression-free survival analysis covered 494 hormone receptor-positive participants among 557 randomized. The full group and primary group overlap. |
| [LUMINOSITY update, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC13293683/) | Among 172 treated participants, 168 had an efficacy evaluation. The response-duration row gives 29 responders in the high-expression group and 20 in the intermediate group, each out of 84. These sum to 49 among 168. |
| [HERIZON-GEA-01](https://pubmed.ncbi.nlm.nih.gov/42202319/) | Both comparisons use the same 308 controls. The study total is 302 + 304 + 308, or 914. The regimens differ in more than one treatment component. |
| [RATIFY](https://pmc.ncbi.nlm.nih.gov/articles/PMC5754190/) and [MORPHO](https://pmc.ncbi.nlm.nih.gov/articles/PMC11095884/) | RATIFY reported a one-sided survival test. In MORPHO, 356 of 488 registered participants reached randomization. The overall relapse-free survival result had a two-sided P value of 0.0518. The subgroup finding has a separate interpretation. The Results give 180/356, which rounds to 50.6%, while the abstract states 50.5%. |
| [NAVIGATOR](https://pmc.ncbi.nlm.nih.gov/articles/PMC9518931/) and [THOR](https://pubmed.ncbi.nlm.nih.gov/42815410/) | NAVIGATOR reported 51 responses among 56 people with PDGFRA D842V. THOR’s full-enrollment update includes 12 more people than its primary cohort 1 analysis. An update can change who contributes to the estimate. |
| [S0033, Figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC2651078/) and [registry](https://clinicaltrials.gov/study/NCT00009906) | The paper traces 746 enrolled participants to 447 with tumor samples, 428 genotyped and 397 in the main analysis. Death from any cause counted as an event for time to progression. The registry lists 748 enrolled. We could not resolve the difference. |
| [PEAK, FDA analysis](https://www.fda.gov/drugs/cancer-approvals/fda-approves-bezuclastinib-combination-sunitinib-advanced-gastrointestinal-stromal-tumors) and [registry](https://clinicaltrials.gov/study/NCT05208047) | The randomized comparison included 413 participants. The registry estimated 482 across study parts. |
| [PIONEER report](https://pubmed.ncbi.nlm.nih.gov/38320129/), [registry](https://clinicaltrials.gov/study/NCT03731260) and [October 2026 label, Table 12](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/212608s021lbl.pdf#page=31) | Part 2 randomized 212 people. The registry covers 251 across parts. Changes in mean symptom score at week 24 were −15.6 and −9.2 in the paper. The label reports −15.33 and −9.64 with missing scores imputed. Its difference of −5.69 points (95% CI −10.16 to −1.23) belongs to that analysis of the same trial. |
| [METLung report](https://pubmed.ncbi.nlm.nih.gov/27937096/) and [registry](https://clinicaltrials.gov/study/NCT01456325) | The analysis follows the 499 randomized participants in the paper. The registry lists 494. The reason for this difference remains unclear. |
| [MARIPOSA](https://pubmed.ncbi.nlm.nih.gov/38924756/) and [participant flow](https://clinicaltrials.gov/study/NCT04487080?tab=results) | In arm C, 216 were assigned to lazertinib alone and 213 started treatment. The primary comparison used the other two arms. |
| [DESTINY-Breast11](https://pubmed.ncbi.nlm.nih.gov/41130363/) and [safety groups](https://clinicaltrials.gov/study/NCT05113251?tab=results) | Arm A had 286 assigned to trastuzumab deruxtecan alone and 283 at risk in the serious adverse event table. |

## Checks on the investigations

| Evidence | Calculation or check |
| --- | --- |
| [C2 · GIST series](https://pubmed.ncbi.nlm.nih.gov/14606094/) | Among 94 specimens, 91 stained for KIT and 38 had an exon 11 mutation. The two totals alone allow an overlap from 91 + 38 − 94 = 35 up to 38. |
| [EGFR, Tables 1–2](https://pmc.ncbi.nlm.nih.gov/articles/PMC2538882/) | For L858R and L858R/T790M respectively, gefitinib dissociation constants were 2.4 and 10.9 nM. The ATP Michaelis constants were 148 and 8.4 µM. Each pair describes a different quantity. |
| [FLT3, Figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC6817455/) | For MOLM-13 cells, the three-day quizartinib growth IC50 was 1.6 nM without added FLT3 ligand and 5.6 nM with ligand. A change in cell growth cannot establish a change in binding affinity. |
| [Osimertinib tracer study](https://pubmed.ncbi.nlm.nih.gov/31006308/) | In eight healthy men the mean brain-to-blood ratio of integrated tracer signal was 3.8 (range 3.3–4.1). The study did not measure tumor target occupancy. |

In [B4](index.html#lab/B4) both synthetic curves reach 1. At 0, 5, 10 and 15 minutes the pulse has values 0, 1, 0, 0 and the sustained response has values 0, 1, 1, 1. Summing trapezoids gives 5 and 12.5 activity units × minutes. [C4](index.html#lab/C4) uses fictional lesions to illustrate how the time and site of sampling limit an inference about evolution.

In [D1](index.html#lab/D1/10/10/0.01) a free ligand concentration and an equilibrium dissociation constant of 10 nM give 50% occupancy. With complete washout and no rebinding, the remaining fraction is `0.5 × exp(−koff × minutes)`. At ten minutes, rates of 0.1 and 0.01 per minute give 18.39% and 45.24% occupancy. In [D3](index.html#lab/D3), 100 nM total plasma concentration with 10% or 2% unbound gives 10 or 2 nM free. Tissue concentrations are unknown. These simulated quantities cannot establish clinical doses.

## Offline build and review

The [rebuild commands](README.md#rebuild-and-check) document the software and dependencies. The standard build reads only the reviewed local inputs. A separate network check compared [the saved receptor and cohort snapshot](data/reference.json) to the public databases. New database releases and study imports may change the results of that optional check.

| Check | Outcome |
| --- | --- |
| Clean build | An isolated copy without generated outputs detected the missing files in check mode. After a rebuild, all 25 generated outputs matched the originals byte for byte. |
| Data integrity | All 16 Python tests passed. Coverage includes primary gene symbols, sequence coordinates, specimen membership, missing calls, duplicate events, invalid joins, archive selection, source accessions, model geometry, chapter and investigation links, measurement conditions and embedded download bytes. |
| Evidence exports | All 3,033 rows across the 20 tables matched the selected records and ordered references. Every archive member matched its individual CSV. A missing count remained blank. Measured zero remained numeric. |
| Reader in Chrome | The local file ran alone with the network disabled at 320, 390, 768 and 1,280 CSS pixels. Tests exercised the menu, search, keyboard, simulated touch, citations, KIT views, all chapter sections and all 16 worked examples. They checked 928 aggregate rows, all 965 features, all 20 structures and 255 displayed distances. Each of the 23 downloads matched its file on disk. |
| Earlier WebKit checks | An isolated macOS WKWebView loaded the earlier edition at 320, 375, 390, 620, 768, 1,041, 1,280 and 1,440 CSS pixels. Checks covered KIT and HER2, the path links to all 36 chapters, all 16 interactive examples, resets and 24 embedded file links. We checked actual downloads in Chrome. |
| Layout | We inspected desktop and narrow layouts. The browser checks included diagram bounds and page overflow. Separate tests of the individual components exercised 242 biology settings, 224 binding comparisons, 30 modality combinations and 48 trial comparisons. Long distance tables have their own scroll area. |
| [Print companion](output/pdf/RTK-reference-guide.pdf) | Checked text bounds and link destinations in the 66-page guide. All 1,003 internal links resolve to pages in the guide. The 179 external links point to 178 sources and the library. |
| Catalog | The local catalog checks covered 26 published entries and 95 downloads, including navigation, search, filters, keyboard and mobile layouts. |

### Standalone Rust and Python + Rust

Both Rust programs matched the Python ERBB2 comparison on the same pairs.csv rows. Among variant-positive specimens the result is 6/29 under either definition. Among amplified specimens the results are 6/122 and 6/118. The change in the denominator is part of the exercise.

From the repository root, `python3 -B tests/example_coverage.py RTK-Atlas` checks the extracted [examples](output/data/RTK-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs RTK-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).

### Reproduction fingerprints

| Release artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| [Standalone atlas](index.html) | 8,888,914 | `1d51e59689c2f85d9ab72780d53b53619b42a2be99b9ca08611f19fbc48540b9` |
| [Printable guide](output/pdf/RTK-reference-guide.pdf) | 582,614 | `22c62e40ed7ee7d171634da9aa24661c15c708ab6d16e4756c28ca3f97395c92` |
| [Evidence archive](output/data/RTK-evidence.zip) | 1,789,544 | `b20b7c8ba6fedd410102a57d01231b5cda7055a4d7f9fbcc21d89ea659b8c44e` |
| [ERBB2 examples](output/data/RTK-examples.zip) | 545,113 | `7ea68b2be95feb707e92b84c19853df947a2384f9d182ead4e483408a84b19c4` |

### Credits and limits

The UniProt Consortium provides the canonical sequences and annotations under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). We selected features, condensed descriptions and added teaching notes. The [Worldwide Protein Data Bank](https://www.wwpdb.org/) distributes archival data under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). We selected coordinates and drew the projections from deposits retrieved through [RCSB PDB](https://www.rcsb.org/pages/policies). See [Berman and colleagues](https://doi.org/10.1093/nar/28.1.235) and each structure record for the corresponding accession and primary work. NCBI [PubChem](https://pubchem.ncbi.nlm.nih.gov/) supplies the compound depictions. The [drug table](output/data/drugs.csv) lists compound IDs and sources.

The checks establish local behavior and reference consistency. Physical iPhone Safari, assistive technology and paper printing were outside this review. Some publication sites limited automated access. Stable identifiers, available full text, registry records and regulator documents supported the checks. The original sources require a connection, and availability can change.
