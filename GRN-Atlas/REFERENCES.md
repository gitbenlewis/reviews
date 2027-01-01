# Gene regulatory networks | Source register

Reviewed 28 December 2026. Numbers match the reader, datasets and printable guide. Several sources may describe the same experiment. An analysis of the supplied data is distinct from a published estimate.

1. [An erythroid enhancer of BCL11A subject to genetic variation determines fetal hemoglobin level](https://pmc.ncbi.nlm.nih.gov/articles/PMC4018826/) · Bauer DE et al. · Science, 2013. Figs. 1, 2B–C and Table S4. Binding at rs1427407 and allelic RNA at rs7569946 use different informative samples.

2. [Direct Promoter Repression by BCL11A Controls the Fetal to Adult Hemoglobin Switch](https://pmc.ncbi.nlm.nih.gov/articles/PMC5889339/) · Liu N et al. · Cell, 2018. Figs. 5, 6B–E, S6D–E and Table S2. Promoter footprints, cut counts and expression in erythroid cells. D3 is an experimental clone.

3. [Transcriptional States and Chromatin Accessibility Underlying Human Erythropoiesis](https://pmc.ncbi.nlm.nih.gov/articles/PMC6579117/) · Ludwig LS et al. · Cell Rep, 2019. Fig. 1 and sorting design. Pairing describes populations across adult erythroid maturation. Check repeat libraries before counting donors.

4. [GSE115678 · Adult erythropoiesis, RNA](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE115678) · Ludwig et al. · NCBI Gene Expression Omnibus, 2019. RNAseq_rawGeneCounts.txt.gz and sample titles. Derived means first average repeat libraries for each donor in a stage.

5. [GSE115672 · Adult erythropoiesis, accessibility](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE115672) · Ludwig et al. · NCBI Gene Expression Omnibus, 2019. ATAC series and sample descriptions. Matched sorted populations. No cell-by-cell pairing to the RNA series.

6. [p53 pulses lead to distinct patterns of gene expression albeit similar DNA-binding dynamics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5629117/) · Hafner A et al. · Nat Struct Mol Biol, 2017. Figs. 1–5, ChIP-seq analysis and model methods. A delayed input and target-specific production and loss explain different RNA profiles. Reported fits use the authors’ data.

7. [GSE100099 · p53 time series](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE100099) · Hafner et al. · NCBI Gene Expression Omnibus, 2017. RNASeqGEO.tsv.gz, MCF7, rep1 and rep2. Only the two matching irradiation series with corresponding baseline samples enter the plotted means. Units are FPKM.

8. [Dynamics of the p53-Mdm2 feedback loop in individual cells](https://pubmed.ncbi.nlm.nih.gov/14730303/) · Lahav G et al. · Nat Genet, 2004. Single-cell time courses. Live imaging of the p53 and MDM2 feedback system. A population mean conceals individual trajectories.

9. [Transcriptome and genome sequencing uncovers functional variation in humans](https://pubmed.ncbi.nlm.nih.gov/24037378/) · Lappalainen T et al. · Nature, 2013. Study design and RNA quantification. The study reports 462 individuals. This atlas uses expression data from lymphoblastoid cell lines.

10. [E-GEUV-1 · GEUVADIS expression release](https://www.ebi.ac.uk/biostudies/arrayexpress/studies/E-GEUV-1) · GEUVADIS Consortium · EMBL-EBI ArrayExpress, 2013. SDRF and analysis_results/GD462.GeneQuantRPKM.50FN.samplename.resk10.txt.gz. A processed continuous expression matrix. Check the manifest before analysis. Negative entries rule out treating this as raw counts.

11. [GEUVADIS sample quality report](https://www.ebi.ac.uk/eqtl/static/QC_reports/GEUVADIS_QC_report.html) · eQTL Catalogue · EMBL-EBI, accessed 2026. Sample counts before and after processing. The quality report concerns a separate processing of the cohort.

12. [Densely interconnected transcriptional circuits control cell states in human hematopoiesis](https://pubmed.ncbi.nlm.nih.gov/21241896/) · Novershtern N et al. · Cell, 2011. Blood cell populations and study design. A sorted cell population series used for context. Array profiles and independent donors are different units.

13. [Multiplexed droplet single-cell RNA-sequencing using natural genetic variation](https://pubmed.ncbi.nlm.nih.gov/29227470/) · Kang HM et al. · Nat Biotechnol, 2018. Figure 3 and the six-hour interferon comparison. Eight donors with lupus. The 2020 correction (10.1038/s41587-020-0715-9) concerns demultiplexing equations. The local analysis uses the deposited assignments.

14. [GSE96583 · Blood cells before and after interferon-β](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE96583) · Kang et al. · NCBI Gene Expression Omnibus, 2018. Batch 2 metadata, feature file and GSM2560248 / GSM2560249 in RAW.tar. Cell identities and singlet flags are from the deposit. Also supplies the public symbol dictionary for the bulk example.

15. [Kang18_8vs8](https://bioconductor.org/packages/release/data/experiment/vignettes/muscData/inst/doc/muscData.html) · Crowell HL and colleagues, Bioconductor · Documentation, accessed 2026. muscData, experimental design and sample metadata. The retained counts here follow the atlas filter. They may differ from other teaching subsets.

16. [Type I interferon signaling, regulation and gene stimulation in chronic virus infection](https://pmc.ncbi.nlm.nih.gov/articles/PMC8029807/) · Lukhele S et al. · Semin Immunol, 2019. Type I interferon response. Pathway and STAT1–STAT2–IRF9 complex. Shared targets can obscure individual factor contributions.

17. [Quantifying the Central Dogma in the p53 Pathway in Live Single Cells](https://pubmed.ncbi.nlm.nih.gov/32533938/) · Hafner A et al. · Cell Syst, 2020. Figs. 2 and 4, individual-cell transcription and protein measurements. The p53–p21 readouts illustrate why transcription, RNA and protein have different time courses.

18. [Dissecting cell identity via network inference and in silico gene perturbation](https://www.nature.com/articles/s41586-022-05688-9) · Kamimoto K et al. · Nature, 2023. Figs. 1–2, Extended Data Figs. 1–2 and Methods. CellOracle paper from the Morris lab. See the Paul, Dahlin and Setty comparisons for context dependence.

19. [Transcriptional Heterogeneity and Lineage Commitment in Myeloid Progenitors](https://pubmed.ncbi.nlm.nih.gov/26627738/) · Paul F et al. · Cell, 2015. Mouse bone marrow progenitor study. Original expression experiment used for the tutorial. Distinguish the paper population from a processed input file.

20. [A Single-Cell Atlas of In Vivo Mammalian Chromatin Accessibility](https://pubmed.ncbi.nlm.nih.gov/30078704/) · Cusanovich DA et al. · Cell, 2018. Mouse single-cell chromatin accessibility atlas. Accessibility resource used for the mouse base network. It is separate from the expression study.

21. [CellOracle · Network construction with the Paul data](https://morris-lab.github.io/CellOracle.documentation/notebooks/04_Network_analysis/Network_analysis_with_Paul_etal_2015_data.html) · Morris lab · Documentation, accessed 2026. Network analysis notebook, sections 1–7. The notebook describes the count layer, base GRN, neighborhood smoothing, Links object and filtering.

22. [CellOracle · Simulating a Gata1 change](https://morris-lab.github.io/CellOracle.documentation/notebooks/05_simulation/Gata1_KO_simulation_with_Paul_etal_2015_data.html) · Morris lab · Documentation, accessed 2026. Simulation notebook, sections 2–6. Separate model fitting, projection, randomized control, grid masking and gradient comparison.

23. [CellOracle · Paul expression, mm9 prior and fitted links](https://github.com/morris-lab/CellOracle/tree/7948870a3b70f7d228e54734e1fa9ed3291fc23b/celloracle/data) · Kamimoto K and Morris lab · CellOracle tutorial archive, 2026 snapshot. Revision 7948870, celloracle/data, anndata, TFinfo_data and tutorial_data. Independent summaries of the processed 202204 example, prior and v20260430 filtered links. The model archive is distinct from the original article figures.

24. [BEAR-GRN: Systematic assessment of single-cell multi-omics-based gene regulatory network inference methods](https://www.nature.com/articles/s41467-026-77838-w) · Karamveer K et al. · Nat Commun, 2026. Fig. 3 and reference construction. BEAR-GRN used a sampled reference design. The atlas separately analyzes two supplied rankings.

25. [BEAR-GRN · Benchmarking, Evaluation and Assessment Resource for GRNs](https://doi.org/10.5281/zenodo.20704929) · Karamveer K and colleagues · Zenodo, 2026. Record 20704929, K562 CellOracle and SCENIC+ plus the three RN117 reference files. CC BY 4.0. The atlas excludes self-links, merges duplicates, recomputes overlaps and provides a restricted paired comparison.

26. [BEAR-GRN analysis scripts](https://github.com/UzunLab/BEAR-GRN) · Uzun Lab · Documentation, accessed 2026. R/reproduce_ROC_PR_full.R and the CellOracle integration script. Score column mappings and K562 file choice. Retain the original filename including the unusual E7.5 tag.

27. [CellOracle · Software terms](https://github.com/morris-lab/CellOracle/blob/7948870a3b70f7d228e54734e1fa9ed3291fc23b/LICENSE) · Kamimoto K, Hoffmann C and Morris S · Documentation, accessed 2026. Opening notice and conditions. Read the modified terms before using or redistributing the software. The atlas does not ship the package.

28. [CellOracle · Python distribution](https://pypi.org/project/celloracle/0.20.0/) · Kamimoto K and colleagues · Documentation, accessed 2026. Version 0.20.0, release files and requirements. The PyPI release and development repository have different version histories.

29. [Inferring and perturbing cell fate regulomes in human brain organoids](https://pubmed.ncbi.nlm.nih.gov/36198796/) · Fleck JS et al. · Nature, 2023. Pando model and organoid application. Joint RNA and accessibility measurements support candidate TF–element–gene interactions.

30. [SCENIC: single-cell regulatory network inference and clustering](https://pubmed.ncbi.nlm.nih.gov/28991892/) · Aibar S et al. · Nat Methods, 2017. SCENIC workflow. Co-expression, motif enrichment and AUCell perform separate tasks.

31. [SCENIC+: single-cell multiomic inference of enhancers and gene regulatory networks](https://pubmed.ncbi.nlm.nih.gov/37443338/) · Bravo González-Blas C et al. · Nat Methods, 2023. SCENIC+ workflow and enhancer regulons. Linking factors to regions and candidate genes requires evidence at each step.

32. [GRaNIE and GRaNPA: inference and evaluation of enhancer-mediated gene regulatory networks](https://pubmed.ncbi.nlm.nih.gov/37073532/) · Kamal A et al. · Mol Syst Biol, 2023. GRaNIE integration and GRaNPA evaluation. Use matched population profiles and separate evidence for evaluation.

33. [chromVAR: inferring transcription-factor-associated accessibility from single-cell epigenomic data](https://pubmed.ncbi.nlm.nih.gov/28825706/) · Schep AN et al. · Nat Methods, 2017. Bias correction and motif deviations. Accessibility associated with a motif can reflect multiple family members.

34. [hdWGCNA identifies co-expression networks in high-dimensional transcriptomics data](https://pubmed.ncbi.nlm.nih.gov/37426759/) · Morabito S et al. · Cell Rep Methods, 2023. Metacells and network inference. Grouping similar cells helps with sparsity but does not increase the number of donors.

35. [WGCNA: an R package for weighted correlation network analysis](https://pubmed.ncbi.nlm.nih.gov/19114008/) · Langfelder P et al. · BMC Bioinformatics, 2008. Adjacency, overlap and modules. Weighted correlation framework. The atlas uses a compact teaching calculation.

36. [WGCNA · Frequently asked questions](https://edo98811.github.io/WGCNA_official_documentation/faq.html) · Langfelder P and Horvath S · Documentation, accessed 2026. Filtering, sample size, network type and power choice. Interpret guidance in the context of the study design.

37. [Is my network module preserved and reproducible?](https://pubmed.ncbi.nlm.nih.gov/21283776/) · Langfelder P et al. · PLoS Comput Biol, 2011. Module preservation across networks. Module membership, density and connectivity may reproduce to different degrees.

38. [Inferring regulatory networks from expression data using tree-based methods](https://pubmed.ncbi.nlm.nih.gov/20927193/) · Huynh-Thu VA et al. · PLoS One, 2010. Tree ensembles for candidate regulator ranking. Predictor importance answers a regression question. The atlas uses its own Extra Trees example.

39. [PyWGCNA: a Python package for weighted gene co-expression network analysis](https://pubmed.ncbi.nlm.nih.gov/37399090/) · Rezaie N et al. · Bioinformatics, 2023. Co-expression workflow in Python. Check expression orientation and network definitions across languages.

40. [GRNBoost2 and Arboreto: efficient and scalable inference of gene regulatory networks](https://pubmed.ncbi.nlm.nih.gov/30445495/) · Moerman T et al. · Bioinformatics, 2019. GRNBoost2 and Arboreto. A scalable ranking approach using boosted trees.

41. [ARACNe-AP: gene network reverse engineering through adaptive partitioning inference of mutual information](https://pubmed.ncbi.nlm.nih.gov/27153652/) · Lachmann A et al. · Bioinformatics, 2016. Mutual information and indirect-edge pruning. The elimination of some indirect associations depends on assumptions.

42. [High-performance single-cell gene regulatory network inference at scale: the Inferelator 3.0](https://pubmed.ncbi.nlm.nih.gov/35188184/) · Skok Gibbs C et al. · Bioinformatics, 2022. Prior-informed regression. Prior structure, design and expression enter different stages.

43. [Passing messages between biological networks to refine predicted interactions](https://pubmed.ncbi.nlm.nih.gov/23741402/) · Glass K et al. · PLoS One, 2013. PANDA network integration. Integration scores measure consistency between input networks.

44. [decoupleR: ensemble of computational methods to infer biological activities from omics data](https://pubmed.ncbi.nlm.nih.gov/36699385/) · Badia-I-Mompel P et al. · Bioinform Adv, 2022. Activity inference framework. Several statistical summaries can be applied to a fixed network.

45. [Expanding the coverage of regulons from high-confidence prior knowledge for accurate estimation of transcription factor activities](https://pubmed.ncbi.nlm.nih.gov/37843125/) · Müller-Dott S et al. · Nucleic Acids Res, 2023. CollecTRI and target-set evaluation. A signed external network for estimating regulator activity.

46. [Functional characterization of somatic mutations in cancer using network-based inference of protein activity](https://pubmed.ncbi.nlm.nih.gov/27322546/) · Alvarez MJ et al. · Nat Genet, 2016. VIPER activity inference. Enrichment of a regulon can reflect protein activity even when TF RNA is stable.

47. [dynGENIE3: dynamical GENIE3 for the inference of gene networks from time series expression data](https://pubmed.ncbi.nlm.nih.gov/29467401/) · Huynh-Thu VA et al. · Sci Rep, 2018. Dynamic inference from time series. The model requires observations with time information.

48. [Network motifs: theory and experimental approaches](https://pubmed.ncbi.nlm.nih.gov/17510665/) · Alon U · Nat Rev Genet, 2007. Feedback and feed-forward circuits. The same topology can support different dynamics under different input rules.

49. [Boolean modeling: a logic-based dynamic approach for understanding signaling and regulatory networks and for making useful predictions](https://pubmed.ncbi.nlm.nih.gov/25269159/) · Albert R et al. · Wiley Interdiscip Rev Syst Biol Med, 2014. Logic models and update rules. Specify the update rule and timing before interpreting dynamic states.

50. [Switching between oscillations and homeostasis in competing negative and positive feedback motifs](https://pubmed.ncbi.nlm.nih.gov/22762992/) · Li W et al. · J Theor Biol, 2012. Competing feedback loops. Switches, homeostasis and oscillations depend on parameters.

51. [Stem cell states, fates, and the rules of attraction](https://pubmed.ncbi.nlm.nih.gov/19427289/) · Enver T et al. · Cell Stem Cell, 2009. Landscape and attractor models. An attractor is a dynamical hypothesis about cell state.

52. [The hardwiring of development: organization and function of genomic regulatory systems](https://pubmed.ncbi.nlm.nih.gov/9169833/) · Arnone MI et al. · Development, 1997. Cis-regulatory architecture. Multiple inputs combine to control gene expression during development.

53. [Genomic encoding of transcriptional burst kinetics](https://pubmed.ncbi.nlm.nih.gov/30602787/) · Larsson AJM et al. · Nature, 2019. Transcriptional bursting. Snapshot counts depend on the frequency and size of bursts.

54. [Activity-by-contact model of enhancer-promoter regulation from thousands of CRISPR perturbations](https://pubmed.ncbi.nlm.nih.gov/31784727/) · Fulco CP et al. · Nat Genet, 2019. Activity-by-contact model and functional tests. Enhancer assignment depends on the context, candidate space and evidence.

55. [An integrated encyclopedia of DNA elements in the human genome](https://pubmed.ncbi.nlm.nih.gov/22955616/) · ENCODE Project Consortium · Nature, 2012. Functional annotations of the human genome. Different genomic assays answer different questions.

56. [A Genome-wide Framework for Mapping Gene Regulation via Cellular Genetic Screens](https://pubmed.ncbi.nlm.nih.gov/30612741/) · Gasperini M et al. · Cell, 2019. Enhancer perturbation screen. A measured effect in the tested context can help prioritize a regulatory element.

57. [Mapping information-rich genotype-phenotype landscapes with genome-scale Perturb-seq](https://pubmed.ncbi.nlm.nih.gov/35688146/) · Replogle JM et al. · Cell, 2022. Genetic perturbations with single-cell readouts. A response can reflect a cascade of indirect effects.

58. [Inferring Causal Gene Regulatory Networks from Coupled Single-Cell Expression Dynamics Using Scribe](https://pubmed.ncbi.nlm.nih.gov/32135093/) · Qiu X et al. · Cell Syst, 2020. Temporal data and pseudotime comparison. Ordered snapshots do not necessarily preserve the causal information in time series.

59. [Confronting false discoveries in single-cell differential expression](https://pubmed.ncbi.nlm.nih.gov/34584091/) · Squair JW et al. · Nat Commun, 2021. Biological replication in differential expression. Evidence from expression testing motivates attention to the sampling unit.

60. [muscat detects subpopulation-specific state transitions from multi-sample multi-condition single-cell transcriptomics data](https://pubmed.ncbi.nlm.nih.gov/33257685/) · Crowell HL et al. · Nat Commun, 2020. Replicated multi-condition single-cell observations. Pseudobulk aggregation and differential state analysis require appropriate replicate metadata.

61. [Untangling the effects of cellular composition on coexpression analysis](https://pubmed.ncbi.nlm.nih.gov/32580998/) · Farahbod M et al. · Genome Res, 2020. Effects of cell mixtures on co-expression. Bulk correlations can reflect variation in composition.

62. [Wisdom of crowds for robust gene network inference](https://pubmed.ncbi.nlm.nih.gov/22796662/) · Marbach D et al. · Nat Methods, 2012. DREAM5 benchmark. Network tasks and reference quality vary by organism and dataset.

63. [Benchmarking algorithms for gene regulatory network inference from single-cell transcriptomic data](https://pubmed.ncbi.nlm.nih.gov/31907445/) · Pratapa A et al. · Nat Methods, 2020. BEELINE benchmark design. Reference choice and data properties affect evaluation.

64. [A large-scale benchmark for network inference from single-cell perturbation data](https://pubmed.ncbi.nlm.nih.gov/40069299/) · Chevalley M et al. · Commun Biol, 2025. CausalBench and perturbation-based evaluation. Intervention data address a different prediction task from binding maps.

65. [Benchmarking methods for inferring single-cell transcription factor activity using large-scale perturbation sequencing data](https://pubmed.ncbi.nlm.nih.gov/42752548/) · Zhu Y et al. · Brief Bioinform, 2026. Activity estimation in perturbation datasets. A benchmark of regulator activity cannot establish edge recovery.

66. [Scanpy · Aggregate observations](https://scanpy.readthedocs.io/en/1.10.x/generated/scanpy.get.aggregate.html) · scverse · Documentation, accessed 2026. scanpy.get.aggregate. Record the count layer, group keys and sum operation.

67. [Seurat · AggregateExpression](https://satijalab.org/seurat/reference/aggregateexpression) · Satija Lab · Documentation, accessed 2026. Pseudobulk sum and grouping arguments. Returned counts and normalized object layers have different meanings.

68. [pySCENIC](https://pyscenic.readthedocs.io/en/stable/) · Aerts Lab · Documentation, accessed 2026. Implementation, databases and CLI. Check database and software version compatibility before running.

69. [GSE194122 · Bone marrow multimodal challenge](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122) · Open Problems in Single-Cell Analysis · NCBI Gene Expression Omnibus, 2022. Multiome BMMC processed arm. RNA–ATAC and RNA–protein arms require distinct identifiers. Public context only.

70. [GSE178707 · NEAT-seq](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE178707) · Chen et al. · NCBI Gene Expression Omnibus, 2021. K562 subset in BEAR-GRN. Mixed samples and different cell types occur in the accession. Only the supplied K562 benchmark records are analyzed.

71. [JASPAR profiles](https://jaspar.elixir.no/about/) · JASPAR Consortium · JASPAR, accessed 2026. About and collection descriptions. Sequence preference alone cannot prove occupancy.

72. [GSE24759 · Hematopoietic cell states](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE24759) · Novershtern et al. · NCBI Gene Expression Omnibus, 2011. Series design and platform. 211 expression profiles across 38 sorted states. Microarray measurements.

73. [DESeq2 vignette](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) · Love MI, Huber W and Anders S · Documentation, accessed 2026. Transformations, design and count input. Count models and correlation workflows have different input requirements.

74. [Pando · Multiome GRN inference](https://quadbio.github.io/Pando/) · Fleck JS, Treutlein group · Documentation, accessed 2026. Input assays and getting started. R package that combines Seurat and Signac data.

75. [ExtraTreesRegressor](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.ExtraTreesRegressor.html) · scikit-learn developers · Documentation, accessed 2026. Feature importances and model parameters. Impurity importance is an unsigned relative contribution.

76. [E-GEUV-1 · Sample and assay counts](https://www.ebi.ac.uk/biostudies/api/v1/studies/E-GEUV-1) · ArrayExpress · EMBL-EBI, accessed 2026. Title, Samples and Assays and Data in the BioStudies record. The title says 465 lines. The study record lists 462 samples and 462 assays, consistent with the GD462 expression columns and distinct manifest keys.

77. [Average precision](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.average_precision_score.html) · scikit-learn developers · Documentation, accessed 2026. Non-interpolated average precision definition. Weight precision by changes in recall at distinct cutoffs.

78. [GENIE3 in R](https://bioconductor.org/packages/release/bioc/vignettes/GENIE3/inst/doc/GENIE3.html) · Bioconductor · Documentation, accessed 2026. Input matrix and regulator subset. The R interface expects rows of genes and columns of samples.

79. [SCENIC+ · PBMC multiome](https://scenicplus.readthedocs.io/en/stable/pbmc_multiome_tutorial.html) · Aerts Lab · Documentation, accessed 2026. Multiome tutorial. Example of data integration. Distinguish tutorial material from the BMMC deposit.

80. [OmniPath resource licenses](https://decoupler.readthedocs.io/en/latest/notebooks/omnipath/licenses.html) · decoupler maintainers · Documentation, accessed 2026. Network licenses. Check upstream terms before exporting regulon memberships.

81. [CellOracle · Pseudotime](https://morris-lab.github.io/CellOracle.documentation/tutorials/pseudotime.html) · Morris lab · Documentation, accessed 2026. Lineage, root choice and gradient estimation. The pseudotime in the packaged expression object and the one used to score simulations require separate provenance.

82. [CellOracle · Tutorials](https://morris-lab.github.io/CellOracle.documentation/tutorials/index.html) · Morris lab · Documentation, accessed 2026. Getting started and demo data. Start with the source notebooks and verify which data version is used.

83. [CellOracle tutorial · Additional Paul TF targets](https://github.com/morris-lab/CellOracle/blob/7948870a3b70f7d228e54734e1fa9ed3291fc23b/docs/demo_data/TF_data_in_Paul15.csv) · Morris lab · CellOracle example data, 2026 snapshot. docs/demo_data/TF_data_in_Paul15.csv and network notebook §2.3. Compare the extra dictionary with the mouse accessibility prior. Membership of either list is a modeling input.

84. [Endogenous Selection Bias: The Problem of Conditioning on a Collider Variable](https://pubmed.ncbi.nlm.nih.gov/30111904/) · Elwert F et al. · Annu Rev Sociol, 2014. Graph examples and collider selection. Adjustments can change the association of two causes of a common outcome.

85. [Quantitative and logic modelling of molecular and gene networks](https://pubmed.ncbi.nlm.nih.gov/25645874/) · Le Novère N · Nat Rev Genet, 2015. Hill functions and logic representations. The threshold parameter and update rule give a circuit its mathematical behavior.

86. [Pioneer Transcription Factors Initiating Gene Network Changes](https://pubmed.ncbi.nlm.nih.gov/32886547/) · Zaret KS · Annu Rev Genet, 2020. Pioneer factor mechanisms. Binding to nucleosomal sites can precede increased accessibility.

87. [RNA velocity of single cells](https://pubmed.ncbi.nlm.nih.gov/30089906/) · La Manno G et al. · Nature, 2018. Spliced and unspliced RNA. Velocity estimates use kinetic assumptions.

88. [Control of Gene Expression](https://www.ncbi.nlm.nih.gov/books/NBK21057/) · Alberts B et al. · Molecular Biology of the Cell, 4th edition, 2002. Chapter 7, gene switches and posttranscriptional controls. Conceptual background on transcription, cis-regulation, RNA and translation.

89. [CellOracle object reference](https://morris-lab.github.io/CellOracle.documentation/modules/celloracle.html) · Morris lab · Documentation, accessed 2026. Oracle, Links and Net classes. Model inputs, stored properties and outputs.

90. [Human CollecTRI interactions in OmniPath](https://omnipathdb.org/interactions?datasets=collectri&organisms=9606&genesymbols=1&fields=sources&format=tsv&license=commercial) · OmniPath and CollecTRI contributors · OmniPath web service, accessed 2026. Human directed interactions, CollecTRI dataset, source and target symbols with sign and resource fields. The query requests the commercial license filter. The response can change. The atlas reports derived scores after excluding ambiguous directions and signs. Resource and redistribution terms differ.

91. [Fitted p53 response parameters](https://pmc.ncbi.nlm.nih.gov/articles/instance/5629117/bin/NIHMS904239-supplement-4.xlsx) · Hafner A et al. · NIH author manuscript, 2017. Supplementary Data Set 3, NIHMS904239-supplement-4.xlsx, Sheet1, rows 19, 22, 23 and 42. See also Methods, Model.. Reported fits for MDM2, CDKN1A, BTG2 and DDB2. Derived decay curves use the hourly update with the input set to zero.

92. [Normalized p53 ChIP and input counts](https://pmc.ncbi.nlm.nih.gov/articles/instance/5629117/bin/NIHMS904239-supplement-3.xlsx) · Hafner A et al. · NIH author manuscript, 2017. Supplementary Data Set 2, NIHMS904239-supplement-3.xlsx, p53 sheet, rows 336, 647, 867, 3205 and 3206. See Fig. 2. Normalized reads at hg19 peaks assigned by proximity. Both CDKN1A rows are shown. Input control coverage differs by time.

93. [RNA measurements under sustained p53 input](https://pmc.ncbi.nlm.nih.gov/articles/instance/5629117/bin/NIHMS904239-supplement-5.xlsx) · Hafner A et al. · NIH author manuscript, 2017. Supplementary Data Set 4, NIHMS904239-supplement-5.xlsx, Sheet1, rows 19, 22, 23 and 42. See Fig. 5. The RNA values are reported FPKM. R² describes a prediction under a different input with parameters learned under pulsed conditions.
