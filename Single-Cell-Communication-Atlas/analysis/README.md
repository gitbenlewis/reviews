# Refit the public examples

The [interactive atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/) and the two small example programs work without these model refits. The analysis code is in the [chapter on GitHub](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Communication-Atlas/analysis). Source numbers match the reader and the PDF. Use the input manifest for the exact upstream URLs and SHA-256 values.

## Reproduction environment

Use an isolated environment and run commands from the chapter directory. The refit used Python 3.10.20, NumPy 2.2.6, pandas 2.3.3, R 4.5.3 and Bioconductor 3.22 packages. See `versions.csv` for selected R package versions. The three analysis packages were installed from these snapshots.

| R package | Version | Source revision |
|---|---|---|
| CellChat | 2.2.0.9001 | [jinworks/CellChat at 75253cd](https://github.com/jinworks/CellChat/tree/75253cd0c9e68410e6e721a6d3a0419a1d7e358f) |
| nichenetr | 2.2.1.1 | [saeyslab/nichenetr at 66f90d5](https://github.com/saeyslab/nichenetr/tree/66f90d5eeafef280b2b2f339b3fd70ffec1781dd) |
| multinichenetr | 2.1.0 | [saeyslab/multinichenetr at f1db92c](https://github.com/saeyslab/multinichenetr/tree/f1db92cf1ef72fee6edfa570d0bd6055d943a064) |

The dependency lists in each package’s DESCRIPTION specify the additional libraries. The versions table records the analysis environment, without claiming a portable dependency lock. Use a compatible R build for compiled packages. R must be able to query the available CPU count for MultiNicheNet even with one worker. The analyses run in sequence and use several GiB of temporary disk space. Keep source files and serialized objects outside a public web directory.

## Run order

Use a fresh checkout for a refit. The scripts replace the reviewed summaries in `data/`. `inputs.py` requires curl and a connection to the public repositories. Reusing a destination verifies the existing files. Inspect any changed upstream release before using it. The downloader never unpacks an archive.

```sh
set -eu
work=$(mktemp -d)
in="$work/inputs"
python3 -B analysis/inputs.py "$in"
python3 -B analysis/inputs.py "$in" --check

python3 -B analysis/expression.py "$in" "$work" primary
Rscript --vanilla analysis/match.R "$in" "$work"
Rscript --vanilla analysis/nichenet.R "$in" "$work"
Rscript --vanilla analysis/vignette.R "$in" "$work"

for study in LS NL tumor
do
    Rscript --vanilla analysis/fit_chat.R "$in" "$work" "$study"
done
Rscript --vanilla analysis/before.R "$in" "$work"
Rscript --vanilla analysis/extract_chat.R "$in" "$work"

python3 -B analysis/expression.py "$in" "$work" paired
Rscript --vanilla analysis/contrast.R "$in" "$work"
Rscript --vanilla analysis/subset.R "$in" "$work"
python3 -B analysis/subset.py "$in" "$work"
for stage in design activity prioritize
do
    Rscript --vanilla analysis/multiniche.R "$in" "$work" "$stage"
done
Rscript --vanilla analysis/export_multi.R "$in" "$work"

Rscript --vanilla analysis/cortex.R "$in" "$work"
python3 -B analysis/spatial.py "$work"
```

## Head and neck tumors · sources 1–17

1. `expression.py` reads the complete GSE103322 matrix in gene order and checks each column’s implied transcripts per million (TPM) total after reversing `log2(1 + TPM/10)`. A positive entry is a detection. The primary summary uses the literal Fibroblast label. The separate label with a leading hyphen stays out. Check the cancer flags independently and keep ambiguous classifications separate.
2. `match.R` compares the NicheNet release with the GEO cell keys, site and malignancy flags, gene order and every expression value in bounded blocks. Primary cancer-associated fibroblasts (CAFs) and malignant cells use the tutorial’s labels and exclusion list. The set of tumor labels is common to both groups. The direct match justifies using the same cells for the two package fits. The broad GEO labels still describe a different selection.
3. For ligand eligibility, average `10 × (2^x − 1)` over cells and require mean TPM ≥ 15 in the relevant group. Start with the human `lr_network_human_21122021.rds` network and v2 ligand–target prior. A program gene must occur in the prior. A sender-compatible ligand must pass in CAFs and have a linked receptor in the receiver screen. The prior has targets in rows and ligands in columns.
4. `vignette.R` preserves the author’s repeated aliases. NicheNet builds the response from negative background rows followed by positive program genes. ANXA8L1 enters the positives once. RPS17 enters the negatives twice. The literal evaluation has 6,287 rows. Reconstruct the precision–recall area using the ROCR curve with undefined initial precision set to one and trapezoidal integration. Subtract 96 / 6,287. The saved curve includes both endpoints of every interval with a recall change. All printed ligand ranks and metrics are compared at the published precision.
5. `nichenet.R` compares distinct symbols, sender-independent eligibility and an expanded background of all measured prior targets. Its matched run removes colliding expression names on both sides before selecting candidates. The external signature is held fixed. In that run ANXA8L1 is outside the 6,274-gene background but enters the 6,275-row evaluation. The background and response selection explain why the scores differ slightly.
6. `vignette.R` also runs `context.R`. For four ligands this draws 199 random programs within receiver-expression deciles, preserving stratum sizes and using seed 29. For colliding names the decile uses the maximum receiver mean. This descriptive check shares the same prior and gene universe. It cannot correct post-selection bias or provide an independent biological replicate.

## CellChat · sources 18–29

1. Use genes by cells, aligned sample metadata and the pinned human secreted-signaling database. Use the normalized skin input as provided. In the matched tumor matrix, drop every row involved in a many-to-one symbol mapping and convert from log2 to natural log by multiplying by ln(2). Record the overexpression screen once per study with `do.fast = FALSE`.
2. The three settings use the trimean, a 10% truncated mean, or trimean with population weighting. Hold the screen fixed. Use unsmoothed normalized signaling expression, seed 1, 100 label permutations, Kh = 0.5 and exponent 1. The pinned `filterCommunication` masks groups with ten or fewer cells. `before.R` separately replays the non-lesional CCL19–CCR7 example and a control, then checks both against the full filtered result.
3. `extract_chat.R` reconstructs each count and weight from the direction-specific score tensor using p < 0.05 and every pathway using p ≤ 0.05. It checks sample labels against the supplied skin objects. Deposited fits and local replays keep their separate candidate lists. Compare like-named IDs and inspect changed names and subunits. The author objects do not establish the exact historical software revision.
4. The permutation statistic measures exceedances under relabeled cells. The pooled skin networks can illustrate condition differences descriptively. They do not supply a replicated test. Distinguish a measured zero, a filtered direction and a definition that never entered a fit.

## Cutaneous carcinoma · sources 30–40

1. `expression.py` validates every GSE144236 raw count column against its cell’s RNA total and number of positive features. It sums counts by label, person and tissue. Only seven broad labels are shown. The support explorer tests the strict inequality `n > threshold` in both tissues and both groups.
2. `contrast.R` fixes the five complete pairs having more than ten fibroblasts and ten epithelial cells in each tissue. Within each label it uses edgeR `filterByExpr`, TMM normalization, robust dispersion and quasi-likelihood fitting with a participant block. The tumor coefficient is a log2 fold change. Adjust by Benjamini–Hochberg over the tested genes of that label. Refit after omitting each pair, including the filtering and normalization. A missing coefficient reflects an expression filter. The model tests RNA abundance.
3. `subset.R` and `subset.py` audit the four-label MultiNicheNet tutorial. The supplied assay’s cell sums and numbers of detected genes agree throughout with the SCT metadata. Only 15 sums agree with the original RNA metadata. Recover the identical 9,916 cells by key and verify every RNA sum and feature count against GEO. Retain the original RNA measurements over the full gene set. This makes the next analysis a **custom refit**. Its estimates are separate from the published tutorial and from the broad-label model.
4. `multiniche.R` uses the human `lr_network_human_allInfo_30112033.rds` network, v2 ligand–target matrix, harmonized symbols and tutorial cell groups. Use `min_cells = 5`, `min_sample_prop = 0.5` and `fraction_cutoff = 0.05`. The pinned expression and muscat filters include samples with exactly five cells. MultiNicheNet may report a zero library for an absent population. The expression code selects positive libraries before TMM. Reconstruct support for each label with a full-rank participant-blocked design. No common complete-pair restriction is imposed across the four labels.
5. Sum counts over each specimen and label. Use muscat `pbDS` with edgeR and a participant covariate for both contrast directions. Intersect the receiver response with the prior. The exploratory screen uses |log2 fold change| ≥ 0.75 and raw p ≤ 0.05. Activity uses 250 as the limit on target links. Undefined correlations can occur for constant target weights. The package drops incomplete activity rows. The regular, upregulation-only prioritization uses `ligand_activity_down = FALSE`. The code checks all six contribution terms for exported routes. Its score has no inferential p value.

## Spatial example · sources 41–48

Use one anterior mouse section. Match the original assay columns, spatial coordinates, metadata and identities. Verify the staggered lattice and require a nonzero count at each endpoint. Include distinct ordered spot pairs when `3 × Δrow² + Δcolumn² ≤ 4 × radius²`. The radius is in array pitches. Keep the collective spot labels and expression profile together for each of 199 permutations within occupied tiles indexed by `floor(row/12)` and `floor(column/20)`, seed 29. Report the mean and nearest observed 2.5th and 97.5th percentiles. The labels are coarse tissue annotations. Mixed spots, shared structure and arbitrary tile boundaries limit interpretation.

This spatial calculation is independent of the package-specific spatial models. The additional methods in the directory are literature comparisons. No clinical recommendations or causal claims follow from these scores.
