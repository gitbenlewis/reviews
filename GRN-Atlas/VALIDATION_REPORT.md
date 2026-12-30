# GRN Atlas validation

**Release checks · 28 December 2026 · macOS arm64**

The [reader](https://gitbenlewis.github.io/reviews/GRN-Atlas/) and its three embedded downloads passed the local checks below. The project uses public source material. The [run register](data/runs.json) distinguishes the calculations made here from third-party models and results reported in papers.

## CellOracle

1. **Reference material.** Verified the input digests against [the manifest](analysis/inputs.csv). The [Morris lab tutorial snapshot](https://github.com/morris-lab/CellOracle/tree/7948870a3b70f7d228e54734e1fa9ed3291fc23b/celloracle/data) contains 2,671 mouse cells, 1,999 features and 24 groups. The reader preserves this denominator separately from the figure in the paper. Checked the five selected factors against the released network, the mm9 candidate regions and the supplementary dictionary. Across groups, 46 retained links representing 15 distinct pairs needed the supplementary list to explain their eligibility.
2. **Independent run.** Ran [the walkthrough](examples/celloracle_walkthrough.py) with CellOracle 0.20.0 in an isolated Python 3.10.20 environment. `python -m pip check` passed. Used the raw count layer, 45 principal components and 66 smoothing neighbors. Estimated bagged ridge models for all groups with 20 estimators and α = 10. Selected links with the package filter at p ≤ 0.001 and refitted the simulation models separately. No downloaded Python model object was executed.
3. **Compare like with like.** At a cap of 2,000 links per group, the released Ery_4 network retained 55 Gata1 targets and the independent fit retained 58. They shared 52 of 61 distinct targets. These models use the same underlying cells. This quantifies agreement between fitted lists and leaves experimental validation open.
4. **Projection and sensitivity.** Used a cubic fit to `dpt_pseudotime` from the expression file. The [lab’s simulation notebook](https://morris-lab.github.io/CellOracle.documentation/notebooks/05_simulation/Gata1_KO_simulation_with_Paul_etal_2015_data.html) uses an object with a separate `Pseudotime` field. The table reports negative dot products with the local reference gradient. The randomized comparison alters the change vectors. Its interpretation differs from the paper's randomized-network experiment.

| Maximum links per group | Propagation steps | Positions passing both masks | Model opposing gradient | Randomized opposing gradient |
| ---: | ---: | ---: | ---: | ---: |
| 10,000 | 3 | 350 | 237 | 226 |
| 10,000 | 1 | 350 | 245 | 227 |
| 2,000 | 3 | 350 | 241 | 208 |

5. **Numerical checks.** Recalculated model and control dot products at every retained position in all three runs. The largest absolute difference using the stored rounded components was below 1.2 × 10⁻⁹. Replaying from the fitted CSVs with the original coefficient precision reproduced [simulation.json](data/simulation.json) byte for byte. Its SHA-256 was `1e3047358c6d0e3816e7d12de9b950045888b38017f1d39f38647752f79c26ae`. This replay reuses the first discovery fit. The initial regression training was run once.
6. **Interpretation.** Multiple grid positions share cells. Treat the counts as spatial descriptions. They do not estimate independent replicates, a significance level or observed cell movement. The minimum in E12 was selected for illustration. The [Python versions](examples/celloracle-versions.txt) record this run. The older GimmeMotifs extension needed a compatible Clang and OpenMP build on this machine. Optional motif discovery programs were absent. The example uses a precomputed prior, so no new motif scan was attempted.

## Other evidence checks

7. Verified all 20 public input hashes. Rebuilt nine summaries from the upstream files using [the analysis procedure](analysis/README.md). All nine matched the included JSON files byte for byte. The following checks use the original measurement units and study labels.

| Area | Checks and findings |
| --- | --- |
| Fetal globin and erythroid maturation | Kept allelic binding, local cut fractions, RNA and HbF-positive cells separate. For P5, four expression profiles came from two donors. Averaged repeat libraries within each donor before computing the stage mean. |
| p53 | Recalculated replicate means at 14 time points for five genes. Used an independent spreadsheet reader to confirm all 30 binding observations for five peaks, the four sets of published parameters and all 52 sustained-condition RNA values. Missing control measurements remain missing. Under the specified zero-input recurrence, 21.64% of CDKN1A and 82.51% of DDB2 remain after three hours. These are projections using published parameters. |
| Bulk | Reconciled GD462 expression columns to 462 people. Checked centered products, Pearson correlations, signed connectivity, bootstrap co-assignment and candidate restrictions. An Extra Trees baseline was fitted for each response. The fixed three-group cut leaves two singletons. |
| Single cell | Reconciled 29,065 cells to 24,679 singlets and 24,673 labeled cells. Recomputed the paired changes from summed counts and library totals. The eight paired CD14+ monocyte ISG15 changes were positive, with a mean of +7.25719 on the log₂(1 + CPM) scale. The leave-one-donor-out range describes sensitivity. |
| K562 | Checked distinct directed pairs, reference intersections, ties and precision on the common pool. Of 2,207 shared candidates, 409 matched binding evidence and 25 matched the perturbation reference. None matched both. Joint average precision is undefined in that pool. The source filename caveat is recorded in the analysis notes. |

## Build and reader checks

8. Ran these commands from the chapter folder. The reference build used Python 3.12.16, ReportLab 4.4.10, pypdf 6.21.4, R 4.5.3, Node.js 24.24.0 and Playwright 1.62.1 with Chrome. Matching PDF bytes depend on the same fonts and rendering toolchain.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
python3 -B examples/answers.py
Rscript --vanilla examples/answers.R
node tests/smoke.cjs
```

| Check | Verified result |
| --- | --- |
| Build | All 17 products matched. In a separate scratch tree, missing files and a deliberately changed example caused check mode to fail without writing. A clean rebuild reproduced the reader, guide, archives and references. |
| Automated tests | All 13 tests passed. Both Python and R matched all 12 worked results from the chapter and again after extracting the examples archive. Confirmed archive member names, CSV schemas and packaged file contents. |
| Reader | Exercised 199 routes at each of 320, 390 and 1,360 CSS pixels offline and at 768 and 1,280 pixels over loopback. Checked the enhancer diagram, worked examples, source links, history, keyboard focus, touch navigation, filters, empty results, table names, page width and download bytes. No unexpected network requests or page errors occurred. |
| CellOracle interaction | Tested all 120 combinations of group and factor at 320 and 1,360 pixels. Compared every displayed list to the matching table, including 29 empty selections. Checked the prior-only example, matched-position sensitivity controls and score masking. |
| PDF | Rendered all 78 pages and visually inspected representative pages. Checked text extraction, internal page destinations and link bounds, plus URLs for all 93 source entries and 23 tool records. |
| Catalog | From the repository root, `python3 -B scripts/build_catalog.py --check` and `python3 -B tests/catalog.py` passed. The published reader appears in both the homepage and the repository README. |

9. **Scope of verification.** This work does not establish causal effects or comparative superiority. WGCNA, PyWGCNA, GENIE3, SCENIC, SCENIC+, VIPER and decoupler were among the methods discussed without new package fits. The K562 comparison reuses deposited rankings. The atlas does not perform a new differential expression test, kinetic fit or formal rewiring analysis. External links and evolving datasets may change. Only Chrome was exercised, including emulated touch. This report describes the release files before deployment.

## Standalone Rust and Python + Rust

The twelve examples matched Python, R and the saved results. The additional O1–O9 commands check exported CellOracle data, including the direction and masking of vectors. Fitting the original model still requires the separate Python workflow.

From the repository root, `python3 -B tests/example_coverage.py GRN-Atlas` checks the extracted [examples](output/data/GRN-examples.zip), builds the standalone program and tests the installed extension in a fresh environment. `node tests/examples.cjs GRN-Atlas` checks the reader, source text and downloads. See [setup and commands](examples/README.md).
