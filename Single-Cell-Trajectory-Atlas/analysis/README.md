# Reproduce the trajectory analyses

The [reader](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/) and [exercises](../examples/README.md) work from small, precomputed extracts. The steps here are for refitting the models. Run them from the chapter directory. Write results to an empty location outside the published site.

## Data and provenance

[inputs.csv](inputs.csv) gives the exact public files, provider URLs, local names and SHA-256 digests of the downloaded bytes. The source numbers refer to the [register](../REFERENCES.md). One additional input ships with the pinned R package. Use the original records to check current access and reuse terms. A code license alone does not establish a license for the study data.

| Source | Input and attribution | Access and scope |
| --- | --- | --- |
| 1–4 | Bastidas-Ponce and colleagues, mouse pancreas at E15.5. The scVelo example and CellRank raw and kernel releases have different cell and feature selections. | Public [scVelo notebooks](https://github.com/theislab/scvelo_notebooks/tree/f6cad69fd509be44c8453205309f4c3c3c37ba34/data/Pancreas) and [CellRank downloads](https://cellrank.readthedocs.io/en/stable/api/_autosummary/datasets/cellrank.datasets.pancreas.html). The downloads used here carry no uniform file-level license in the manifest. |
| 7, 22, 57 | Setty and colleagues, human marrow example. | Public [Palantir sample matrix](https://github.com/dpeerlab/Palantir/tree/db844316e0c6dcad05534404bdc3aea5d5209c17/data). The analysis uses the pinned teaching matrix for descriptive comparisons. |
| 23, 46, 55 | Paul and colleagues, mouse hematopoiesis. The example objects `countMatrix` and `crv` are part of tradeSeq 1.24.0. | [Bioconductor 3.22 package](https://bioconductor.org/packages/3.22/bioc/html/tradeSeq.html) under MIT with the included LICENSE file. The atlas distributes derived gene tests and selected fitted curves. |
| 5, 54 | Weinreb and colleagues, LARRY in vitro experiment 1. | Public [Klein lab description and links](https://github.com/AllonKleinLab/paper-data/blob/master/Lineage_tracing_on_transcriptional_landscapes_links_state_to_fate_during_differentiation/README.md). Use the normalized matrix, assignments, genes and metadata from the same release. |
| 9–11, 52–53 | Schiebinger and colleagues, reprogramming series. | Public [CellRank release](https://cellrank.readthedocs.io/en/stable/api/_autosummary/datasets/cellrank.datasets.reprogramming_schiebinger.html) from [GSE122662](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122662). Only aggregated states and couplings appear here. |
| 12–14 | Hsiao and colleagues, imaged human cells. | Public [GSE121265](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE121265) supplements. Review the [GEO data disclaimer](https://www.ncbi.nlm.nih.gov/geo/info/disclaimer.html). The output contains shuffled angles without well, donor or line identifiers. |
| 8, 47 | Barile and colleagues, erythroid maturation. | [Figure 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC8258993/#Fig3) provides the published evidence. The atlas uses an original schematic and interpretation. No digitization or local fit. |

### Alternate public release of the lineage data

The [GEO record for the in vitro experiment](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM4185642) also supplies the four files used by `lineage.py`. Its compressed files have different SHA-256 hashes from the lab downloads in `inputs.csv`. A separate run on the GEO files reproduced `data/clones.json` byte for byte. This verifies the derived result. The two compressed releases remain distinct.

| GEO file after the prefix `GSM4185642_stateFate_inVitro_` | Local name | SHA-256 of the GEO file |
| --- | --- | --- |
| `clone_matrix.mtx.gz` | `clones.mtx.gz` | `3ec9c54e9b1b53697f2a247609014c903e6670cc28a5cf0d8016810a101a7148` |
| `gene_names.txt.gz` | `genes.txt.gz` | `0e4513b828461b9ea1c48740a14686d417f06ff0137c4ae61a780a2c4ae0303d` |
| `metadata.txt.gz` | `metadata.tsv.gz` | `d98f67d01aa5d9aa3f8000466d6bf19bdb0596ecdc3eb7ef896b6f6ff49b55a2` |
| `normed_counts.mtx.gz` | `expression.mtx.gz` | `f0736087e71f039baaa3d735f6fde87f391eb8df89c6a8223593e37ab48e2564` |

The manifest check below applies to the original lab download. For the GEO comparison, use a separate input directory with the local names above. Check the GEO hashes against this table before using the lineage command.

## Refit from public inputs

1. Use isolated environments. The reference run used macOS arm64, Python 3.12.16 with [these package versions](requirements.txt), R 4.5.3 and Bioconductor 3.22. The Python analysis uses AnnData 0.11.4, Scanpy 1.11.5, CellRank 2.0.7, scVelo 0.3.4, Palantir 1.4.6, NumPy 2.2.6, SciPy 1.15.3 and scikit-learn 1.7.2. The R run used slingshot 2.18.0, tradeSeq 1.24.0, SingleCellExperiment 1.32.0, TrajectoryUtils 1.18.0, Biobase 2.70.0, edgeR 4.8.2, mgcv 1.9-5, princurve 2.1.6, igraph 2.3.4, jsonlite 2.0.0, DelayedMatrixStats 1.32.0 and sparseMatrixStats 1.22.0. Check `Rscript --vanilla` sees the intended package library.
2. Set `INPUT`, `WORK` and `RESULT` to distinct absolute directories. Download each URL in `analysis/inputs.csv` to `INPUT` under the corresponding `name`. Preserve the compressed bytes. The study files occupy about 3.6 GiB. Verify their digests before using row-indexed selections.

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 NUMBA_NUM_THREADS=1
export INPUT WORK RESULT
mkdir -p "$WORK" "$RESULT"
python3 - "$INPUT" <<'PY'
import csv, hashlib, pathlib, sys
with open("analysis/inputs.csv") as manifest:
    for row in csv.DictReader(manifest):
        path = pathlib.Path(sys.argv[1]) / row["name"]
        with path.open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != row["sha256"]:
                raise SystemExit(f"Unexpected bytes in {path.name}")
        print("Verified", path.name)
PY
```

3. Run the commands in order. The working directory holds intermediate arrays and crosswalks. Only the compact JSON outputs belong in `RESULT`. The optional lineage cache should be reused only for the identical inputs and code.

```sh
python3 -B analysis/ordering.py "$INPUT" "$WORK"
python3 -B analysis/states.py "$INPUT" "$WORK"
python3 -B analysis/fates.py "$INPUT" "$WORK" "$RESULT/pancreas.json"
python3 -B analysis/kinetics.py "$INPUT" "$WORK" "$RESULT/genes.json"
python3 -B analysis/marrow.py "$INPUT" "$WORK"
Rscript --vanilla analysis/curves.R "$WORK"
python3 -B analysis/combine.py "$WORK" "$RESULT/marrow.json"
Rscript --vanilla analysis/trends.R "$RESULT/trends.json"
python3 -B analysis/lineage.py "$INPUT" "$RESULT/clones.json"
python3 -B analysis/transport.py "$INPUT" "$RESULT/transport.json"
Rscript --vanilla analysis/cycle.R "$INPUT" "$RESULT/cycle.json"
```

4. Compare each output with its namesake in `data/`. Compare the scientific checks in the [validation report](../VALIDATION_REPORT.md) if library, hardware, precision or solver differences affect the bytes. The raw measurement layers and observation keys must match before comparing any model. Run the [chapter checks](../README.md) on the reader after rebuilding.

## What the scripts estimate

### Mouse pancreas

5. `ordering.py` requires unique cell keys. It verifies a single four-character suffix in the shared release, then checks each matching prefix against the full release. It compares the complete gene axis and both sparse count layers exactly. It maps the Pre-endocrine annotation to Fev+ only after checking all matched labels. The kernel and downstream scripts check the full shared keys in order. The public tables use display numbers beginning at one.
6. Pool spliced and unspliced counts, normalize each cell to 10,000 and apply `log1p`. Fix the 2,000 most variable features in the shared cohort. For each cohort fit 30 principal components, a 20-neighbor graph, 15 diffusion components and PAGA. Use ten diffusion components for DPT. Choose observed cells nearest the Ngn3-low, Ngn3-high and Beta group centers in PC space. Hold the graph fixed for those starts. Refit on the larger cohort with the same features, using the original low root and a ductal representative separately. Compare only matched observations. Keep the supplied Palantir order as a separate column. Use the deposited UMAP for display.
7. `kinetics.py` distinguishes raw counts, supplied neighborhood means, a finite author fit, the deposited velocity gene mask and a local refit. The refits use the stored graph and moments for Cpe, Nnat, Actn4, Ppp3ca and Ins2. Run deterministic velocity, recover dynamical parameters for up to ten iterations with connected states, then compute dynamical velocity. Check that scVelo retained dynamical mode. The five-gene comparison does not reconstruct the released multi-gene transition matrix.
8. `states.py` uses the deposited forward transition matrix. Compute a 20-component Brandts Schur decomposition and 11 GPCCA macrostates with 30 representatives. Record the automatic endpoints, then also choose Delta using the annotated biological hypothesis. The diagonal of the coarse matrix describes persistence. Some coarse coefficients can be negative. Every first-arrival calculation uses the nonnegative cell-level matrix.
9. `fates.py` uses the forward velocity matrix, a soft CellRank kernel derived from the Ngn3-low DPT run and their equal mixture. For each kernel, stop at the selected Alpha, Beta and Epsilon representatives, with or without the Delta representatives. Check that every transient state reaches a stopping set. With transient block Q and transition mass R into each set, solve `(I − Q) B = R` and `(I − Q) t = 1`. B gives first-arrival probabilities and t gives expected steps. The four-endpoint velocity solution is also computed with the CellRank direct solver. The mixed kernel combines transitions before solving.

**Portability of the diffusion graph.** The displayed order uses the reference environment above. In a separate Python 3.10 check with Scanpy 1.11.5, SciPy 1.15.2 and Numba 0.65.0, the compiled run preserved neighbor identities but changed graph weights. Cell 1154 then had pseudotime 0.491 from cell 1701. In that same environment, running `ordering.py` with `NUMBA_DISABLE_JIT=1` reproduced the displayed 0.515 and all six columns to within 0.000001. This sensitivity concerns the numerical environment, separate from the on-screen comparison that holds the graph fixed. Comparing weights as well as neighbor identities helps locate the discrepancy.

### Human marrow and mouse gene tests

10. `marrow.py` normalizes the marrow matrix to median depth, uses Palantir's log transform and selects 1,500 variable genes. Fit 50 PCs, five diffusion components and a multiscale space. Use the tutorial start and endpoint rows in the pinned matrix. Rerun with a central cell from the upper 5% of CD34 values. Palantir uses 500 waypoints and the requested start. Version 1.4.6 computes entropy before a display threshold sets probabilities below 0.01 to zero. Copy the probability matrix on entry to the original results constructor. Verify that thresholding reproduces the returned matrix and that full probabilities reproduce entropy. The displayed probabilities retain the small entries.
11. `curves.R` fits Slingshot on the same rows in the first ten PCs. It uses 12 K-means groups, a root cluster and three anchor clusters with shrinkage and 150 approximation points. Keep the fourth discovered path in the audit. Compare the three paths with matched anchors on assigned cells. Rescale each path to 0–1 and preserve missing times and weights separately.
12. `trends.R` uses the separate mouse example with supplied lineages and weights. Fit count models with six knots. For association, endpoint and pattern tests, record convergence and finite results. Apply Benjamini–Hochberg separately per contrast using the full tested family size. Keep unavailable values missing. Display predictions at 40 relative positions per lineage. All tests are conditional on the fitted trajectories.

### Independent comparisons

13. `lineage.py` streams the expression matrix in blocks. A family is eligible when both day 2 and day 6 have assigned cells. Aggregate normalized early profiles within family, renormalize to unit sum and take square roots. Assign entire families to five shuffled folds. Fit feature selection (1,500), PCA (30 components) and neighbor lookup (30 families) within training folds. Predict four later fractions. Compare the sum of squared errors averaged equally over families with two training-only means. The starting-population mean falls back to the pooled mean below ten training families. Resample the paired differences 2,000 times with predictions fixed. Recovery is a selection condition. This is within-experiment evaluation.
14. `transport.py` fits variance selection (1,500 genes), 20 PCs and 32 K-means centroids on serum days 17 and 18. Project day 17.5 only for evaluation. Compare a flanking mixture with balanced entropy-regularized transport at 0.1 and 0.3 times the median positive squared centroid distance. Split midpoint mass equally across any equidistant nearest states. A sensitivity weights the day-17 source by supplied growth scores whose upstream estimation may use broader data. Measure total variation over states. This is a small interpolation study inspired by Waddington-OT.
15. `cycle.R` uses the final paired expression and imaging object. Hold out one inferred cell line at a time using `chip_id`. Normalize twelve markers by depth and apply `log1p`. Estimate scaling from training cells. Fit sine and cosine by ridge regression with penalty 10 and an unpenalized intercept. Recover angles with `atan2` and use shortest-arc error in turns. Compare against the training circular mean. The published peco algorithm is a separate reference.

Seed 711 controls the local stochastic steps. The lineage display permutation uses 922. Computation uses unrounded values. Output precision varies by field and is explicit in the writing scripts. Rebuilding the PDF uses ReportLab 4.4.10 with Arial and Georgia on macOS, or Liberation Sans and Serif on Linux. Font metrics and compression libraries can change file bytes across platforms.
