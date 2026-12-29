# Evidence and sources

Source numbers match the offline reader and the printable guide. The [input manifest](analysis/inputs.csv) records upstream files and SHA-256 values. [Analysis notes](analysis/README.md) describe local calculations.

1. [Bastidas-Ponce et al. · Pancreatic endocrine development](https://pubmed.ncbi.nlm.nih.gov/31160421/) · Study. Embryonic mouse atlas and the distinction between progenitor states.
2. [GEO · GSE132188](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE132188) · Data. Pancreas accession covering a wider developmental interval than the example.
3. [scVelo · Mouse pancreas](https://scvelo.readthedocs.io/en/stable/scvelo.datasets.pancreas.html) · Data. Full E15.5 cohort and its count layers.
4. [CellRank · Pancreas releases](https://cellrank.readthedocs.io/en/stable/api/_autosummary/datasets/cellrank.datasets.pancreas.html) · Data. Raw and velocity-kernel editions, filtering and annotations.
5. [Weinreb et al. · Linking state to fate](https://pmc.ncbi.nlm.nih.gov/articles/PMC7608074/) · Study. Clonal labeling, destructive sampling and the in vitro mouse blood experiment.
6. [scVelo · Pancreas vignette](https://scvelo.readthedocs.io/en/stable/vignettes/Pancreas.html) · Guide. Expression, gene dynamics and velocity interpretation in endocrine differentiation.
7. [Palantir · Human marrow walkthrough](https://palantir.readthedocs.io/en/latest/notebooks/Palantir_sample_notebook.html) · Guide. CD34-informed start and three published terminal representatives.
8. [Barile et al. · Erythroid maturation](https://pmc.ncbi.nlm.nih.gov/articles/PMC8258993/) · Study. Figure 3, panels B through E. Stage-dependent kinetics and the effect of gene exclusion.
9. [GEO · GSE122662](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122662) · Data. Mouse reprogramming time course and experimental design.
10. [Schiebinger et al. · Optimal transport](https://pmc.ncbi.nlm.nih.gov/articles/PMC6402800/) · Study. Couplings, population growth and interpolation between collections.
11. [Waddington-OT · Tutorial](https://broadinstitute.github.io/wot/tutorial/) · Guide. Maps, fates and out-of-time interpolation. See notebooks 2, 3 and 7.
12. [GEO · GSE121265](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE121265) · Data. Human cell-cycle study. The final ExpressionSet contains image-derived theta.
13. [Hsiao et al. · Continuous cell-cycle phase](https://pmc.ncbi.nlm.nih.gov/articles/PMC7197478/) · Study. FUCCI measurements and expression-based predictions across human cell lines.
14. [peco study · Public analysis](https://github.com/jhsiao999/peco-paper/tree/ce4c1172a5487e2ad15443c4851194ef4a6bf70a) · Code. Reference analysis accompanying the imaging study.
15. [Saelens et al. · Comparing trajectory methods](https://pubmed.ncbi.nlm.nih.gov/30936559/) · Study. Topologies, prior information and benchmark design.
16. [Haghverdi et al. · Diffusion pseudotime](https://pubmed.ncbi.nlm.nih.gov/27571553/) · Study. Rooted ordering using diffusion geometry.
17. [Scanpy · DPT](https://scanpy.scverse.org/en/stable/api/generated/scanpy.tl.dpt.html) · Guide. Reference cell, diffusion components and disconnected graphs.
18. [Wolf et al. · PAGA](https://pmc.ncbi.nlm.nih.gov/articles/PMC6425583/) · Study. Coarse connectivity between partitions and graph abstraction.
19. [Monocle 3 · Learning trajectories](https://cole-trapnell-lab.github.io/monocle3/docs/trajectories/) · Guide. Principal graph, root nodes and partitions with infinite times.
20. [Street et al. · Slingshot](https://pmc.ncbi.nlm.nih.gov/articles/PMC6007078/) · Study. Simultaneous principal curves and branching structure.
21. [Bioconductor · Slingshot vignette](https://bioconductor.org/packages/release/bioc/vignettes/slingshot/inst/doc/vignette.html) · Guide. Lineage construction and cell-to-curve assignment.
22. [Setty et al. · Palantir](https://pmc.ncbi.nlm.nih.gov/articles/PMC7549125/) · Study. Waypoints, branching probabilities and differentiation potential.
23. [Van den Berge et al. · tradeSeq](https://pmc.ncbi.nlm.nih.gov/articles/PMC7058077/) · Study. Count models and contrasts for expression dynamics.
24. [Bioconductor · tradeSeq manual](https://bioconductor.org/packages/release/bioc/manuals/tradeSeq/man/tradeSeq.pdf) · Guide. countMatrix, crv, fitGAM, associationTest, diffEndTest and patternTest.
25. [Song and Li · PseudotimeDE](https://pmc.ncbi.nlm.nih.gov/articles/PMC8082818/) · Study. Uncertainty in an inferred ordering and downstream gene tests.
26. [condiments · Trajectories across conditions](https://pmc.ncbi.nlm.nih.gov/articles/PMC10821945/) · Study. Comparing topology, progression and differentiation.
27. [La Manno et al. · RNA velocity](https://pmc.ncbi.nlm.nih.gov/articles/PMC6130801/) · Study. Splicing kinetics as a source of local direction.
28. [Bergen et al. · Dynamical scVelo](https://pubmed.ncbi.nlm.nih.gov/32747759/) · Study. Gene-specific induction and repression, rate inference and latent time.
29. [scVelo · Velocity basics](https://scvelo.readthedocs.io/en/stable/VelocityBasics.html) · Guide. Layers, moments, neighbor graphs and visualization.
30. [scVelo · Dynamical modeling](https://scvelo.readthedocs.io/en/stable/DynamicalModeling.html) · Guide. Recovery of kinetics and shared latent time.
31. [Bergen et al. · RNA velocity challenges](https://pmc.ncbi.nlm.nih.gov/articles/PMC8388041/) · Review. Phase coverage, kinetic assumptions and model failures.
32. [Gorin et al. · RNA velocity unraveled](https://pmc.ncbi.nlm.nih.gov/articles/PMC9499228/) · Review. Interpretation of kinetic parameters and identifiability.
33. [Pumping the brakes on RNA velocity](https://pmc.ncbi.nlm.nih.gov/articles/PMC10601342/) · Study. Understanding the steps that produce embedded vector fields.
34. [veloVI · Probabilistic velocity](https://pmc.ncbi.nlm.nih.gov/articles/PMC10776389/) · Study. Model uncertainty and directional variability.
35. [dynamo · Transcriptomic vector fields](https://pmc.ncbi.nlm.nih.gov/articles/PMC9332140/) · Study. Metabolic labeling, kinetic estimates and vector fields.
36. [Lange et al. · CellRank](https://pmc.ncbi.nlm.nih.gov/articles/PMC8828480/) · Study. Directed transitions and probabilistic fate mapping.
37. [Weiler et al. · CellRank 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC11239496/) · Study. Integrating complementary sources of directional evidence.
38. [CellRank · Fate mapping protocol](https://pubmed.ncbi.nlm.nih.gov/41611959/) · Guide. Decision points and reproducible analyses with different data views.
39. [CellRank · GPCCA estimator](https://cellrank.readthedocs.io/en/stable/api/_autosummary/estimators/cellrank.estimators.GPCCA.html) · Guide. Macrostates, stability, terminal assignments and absorption.
40. [CytoTRACE 2 · Developmental potential](https://pmc.ncbi.nlm.nih.gov/articles/PMC12615260/) · Study. Potency predictions and their interpretation.
41. [CellRank · CytoTRACE kernel](https://cellrank.readthedocs.io/en/stable/api/_autosummary/kernels/cellrank.kernels.CytoTRACEKernel.html) · Guide. A separate kernel for biasing a graph by potential.
42. [moscot · Transport models](https://moscot.readthedocs.io/en/stable/) · Guide. Temporal couplings, marginals, costs and regularization.
43. [CellRank · Real-time kernels](https://cellrank.readthedocs.io/en/stable/notebooks/tutorials/kernels/500_real_time.html) · Guide. From sampled times and transport maps to a transition process.
44. [CoSpar · State and lineage](https://cospar.readthedocs.io/en/stable/) · Guide. Integrating clone information into dynamics and guarding against reuse in evaluation.
45. [CellRank · Pseudotime kernel](https://cellrank.readthedocs.io/en/stable/api/_autosummary/kernels/cellrank.kernels.PseudotimeKernel.html) · Guide. Soft thresholding of edges against increasing pseudotime.
46. [Bioconductor · tradeSeq package](https://bioconductor.org/packages/release/bioc/html/tradeSeq.html) · Code. Versioned software, annotated examples and vignette.
47. [Barile et al. · Figure 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC8258993/#Fig3) · Study. Direct link to the erythroid comparison in source 8. Inspect panels B through E.
48. [velocyto · RNA quantification](https://velocyto.org/) · Code. Definitions of spliced, unspliced and ambiguous evidence.
49. [scVelo · Getting started](https://scvelo.readthedocs.io/en/stable/getting_started.html) · Guide. Preparing an AnnData object for velocity modeling.
50. [CellRank · Initial and terminal states](https://cellrank.readthedocs.io/en/stable/notebooks/tutorials/estimators/600_initial_terminal.html) · Guide. Worked selection of 11 pancreatic macrostates and discussion of Delta.
51. [CellRank · Fate probabilities](https://cellrank.readthedocs.io/en/stable/notebooks/tutorials/estimators/700_fate_probabilities.html) · Guide. Specified endocrine endpoints and exploratory lineage drivers.
52. [CellRank · Schiebinger reprogramming](https://cellrank.readthedocs.io/en/stable/api/_autosummary/datasets/cellrank.datasets.reprogramming_schiebinger.html) · Data. Full expression release, serum condition and collection-time fields.
53. [Waddington-OT · Notebook 7](https://github.com/broadinstitute/wot/blob/master/notebooks/Notebook-7-ot-validation.ipynb) · Code. The published day 17, 17.5 and 18 interpolation design.
54. [Klein lab · LARRY file guide](https://github.com/AllonKleinLab/paper-data/blob/master/Lineage_tracing_on_transcriptional_landscapes_links_state_to_fate_during_differentiation/README.md) · Data. Experiment 1 row order, L1-normalized measurements, well and clone definitions.
55. [Paul et al. · Myeloid progenitors](https://pubmed.ncbi.nlm.nih.gov/26627738/) · Study. Original mouse data underlying the separate tradeSeq count example.
56. [Palantir 1.4.6 · Software release](https://pypi.org/project/palantir/1.4.6/) · Code. Inspect core.run_palantir and presults.PResults for the threshold applied after entropy.
57. [Palantir · Pinned marrow matrix](https://github.com/dpeerlab/Palantir/blob/db844316e0c6dcad05534404bdc3aea5d5209c17/data/marrow_sample_scseq_counts.csv.gz) · Data. Public gene columns and row order matched to the tutorial H5AD.
58. [GRN Atlas · CellOracle](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/projection) · Guide. A perturbation projection asks a different question from endogenous RNA velocity.
59. [CellRank · Velocity kernel](https://cellrank.readthedocs.io/en/stable/api/_autosummary/kernels/cellrank.kernels.VelocityKernel.html) · Guide. Vector alignment and transformation into transition weights.
60. [Single-cell best practices · RNA velocity](https://www.sc-best-practices.org/trajectories/rna-velocity/) · Review. Failure modes, diagnostics and interpretation of a velocity analysis.
