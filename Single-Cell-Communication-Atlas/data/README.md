# Communication evidence · field dictionary

These are derived summaries from the public studies and tutorial releases identified in the reader and `sources.csv`. The archive contains the numeric tables used by the reader and the small example programs. CSV files use a header, a comma delimiter and UTF-8. JSON offsets are zero-based. A missing value is unavailable. Do not substitute zero. The web reader rounds values for display.

## Study and analysis keys

| Study | Unit | Material |
|---|---|---|
| Puram et al. · GSE103322 | Cell, expression group and tumor label | Human primary head and neck tumors and involved lymph nodes. The more specific CAF subset comes from the NicheNet example. |
| Jin Lab · skin | Group pair, interaction, pathway and pooled skin condition | Human atopic dermatitis tutorial. LS denotes lesional skin and NL non-lesional skin. |
| Ji et al. · GSE144236 | Person, sample and cell label | Human cutaneous squamous cell carcinoma and normal skin. Broad labels and the four-label tutorial are separate analyses. |
| Mouse anterior cortex | Visium capture spot and ordered pair of spots | One region on one array. No patient or physical-distance inference applies. |

Study-local display codes identify rows within a panel only. They cannot link people across studies. For reproducibility, `inputs.csv` lists each public source file, the source-register key, the SHA-256 of the downloaded bytes and the URL. The package revisions, commands and inclusion rules are in `analysis.md`. `versions.csv` covers selected R dependencies. In the repository these files are under the analysis folder. See the [analysis code](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Communication-Atlas/analysis).

## Flat tables

| File | Rows and fields |
|---|---|
| `primary.csv` | One selected primary group per row. Gene columns count cells with positive RNA. `both` counts cells with both TGFBR1 and TGFBR2 detected. |
| `interactions.csv` | Positive stored scores. The key is run × sender × receiver × native interaction. Pathways use the corresponding database. `p` is the empirical shuffle fraction. An absent row may be untested, filtered or zero. Consult the JSON run record. |
| `activities.csv` | One ligand per screen. Rank 1 is best. `aupr` is trapezoidal precision–recall area. `corrected` subtracts program prevalence. `auroc` is ROC area and `pearson` is correlation with the binary response. The score is shared across the receptor hypotheses for one ligand in one run. |
| `tgfb2.csv` | Ordered recall and precision pairs sufficient to integrate the literal TGFB2 curve. Equal recall can occur at different precision values. The final precision equals the program fraction. |
| `pairs.csv` | Counts of fibroblasts and epithelial cells in each tissue. Row order follows the J codes in the support explorer. A complete pair passes the strict cutoff in all four columns. |
| `contrasts.csv` | Label, gene, test status, tumor-minus-normal log2 fold change, raw p value and Benjamini–Hochberg adjusted p value within that label. Blank estimates failed filtering. |
| `priorities.csv` | Selected MultiNicheNet group routes by contrast. `rank` is the competition rank among finite scores. `within` orders routes for one sender and receiver, breaking ties by name. `pairs` counts people eligible at both ends in both tissues. `activity` is the receiver’s upward corrected AUPR. FC, P and Adj suffixes denote log2 fold change, raw and adjusted gene-level p values. The six final columns have equal weight in `score`. |
| `sources.csv` | Number, source type, attribution, title, locator or reuse note and public URL. Numbers are shared with the guide. |

## JSON tables

The archive stores these files under `tables/`. The chapter stores them under `data/`.

### Observed expression

`expression.json` gives matrix dimensions, recovered TPM totals and site-specific flag counts. The `groups` map contains the cell denominator `n` and per-gene summaries on the published log2(1 + TPM/10) scale. `positive` counts values above zero. `bins` separates zero, seven consecutive one-unit intervals with their right endpoint included and a final bin above seven. `trim` removes the lowest and highest 10% by integer count. `tri` is (Q1 + 2 × median + Q3) / 4. The `joint` order is neither, TGFBR1 alone, TGFBR2 alone and both.

### CellChat

`chat.json` keeps the two deposited objects under LS and NL. Suffixes `tri`, `trim` and `weighted` identify local trimean, 10% trimmed mean and abundance-weighted trimean fits. The same suffixes on `tumor` identify the matched HNSCC runs. Each `samples` row gives the selected group’s cell counts across study-local samples. The row and column order in `count` and `weight` follows `groups`. Rows send and columns receive, including within-group entries.

`tested` gives screened native IDs. Each `positives` entry supplies sender index `i`, receiver index `j`, ID, score and shuffle fraction. A screened direction with ten or fewer cells at an endpoint is masked. For an eligible tested direction, absence from positives means a zero estimate. Sum positive records with p < 0.05 for count and weight. Use p ≤ 0.05 for pathway contributions. `boundary` counts positive entries at exactly 0.05. `sentinel` is the independent prefilter score and shuffle fraction for non-lesional inflammatory fibroblasts to inflammatory dendritic cells through CCL19–CCR7. `filteredP` records the stored permutation field after masking.

The top-level `links` map uses pinned database annotations. A deposited run has its own map. Membership is exported for the positive interactions and selected teaching records. `send` and `receive` list members. `modifiers` contains cofactor names and member genes. `comparison` compares exact native IDs and scores. The `counts` vector gives database interactions, complexes and cofactors. The tumor `expression` values use maximum-rescaled signaling expression.

### NicheNet

`vignette.json` is the literal tutorial replay. `reported` contains the printed precision for AUROC, AUPR, corrected AUPR and Pearson correlation. `background` is the input vector length and `universe` is the number of evaluation rows after response construction. `curves` stores selected precision–recall coordinates and target positions. The same program gene can have a different position if the background changes.

`nichenet.json` gives the matching and symbol audit in `info`. `focused` uses unique symbols and a CAF screen. `agnostic` removes the CAF restriction. `broad` expands the unique background to all measured prior targets. `matched` removes ambiguous expression symbols from the shared screen. `evidence` summarizes mean CAF TPM and eligible or below-threshold receptor names. `traces` and `wider` contain four detailed curves and program target weights, positions and receiver TPM. An unexported trace is a limitation of the summary.

`context.json` includes tumor-wise group sizes, detection counts, mean TPM and receptor intersections in the matched cohort. `matched` lists qualifying receptor links and `outside` lists program genes outside the background. `controls` gives observed corrected AUPR, median and central 95% of expression-matched random programs. `path` is one illustrative route through the weighted prior. Its edge weights are distinct from the final regulatory potential.

### Biological replication

`paired.json` records totals for all cells. The support grid covers selected labels only. Flat arrays follow person, then Normal and Tumor, then `labels` in the stored order. `sizes` counts cells, `libraries` is total raw RNA, `panel` contains counts and detected-cell totals and `subgroups` gives the two tissue totals for epithelial subtypes.

`contrast.json` records fixed eligible pairs, design rank, tested gene counts and the results for the selected genes. `values` alternates normal and tumor normalized log2 CPM by pair, using a prior count of two. `loo` gives the log2 fold change with the corresponding pair left out. This is a sensitivity analysis.

`assay.json` compares the four-label tutorial to the original RNA matrix. `original` and `intersect` refer to the supplied feature count and the shared verbatim names. `sameRNA`, `sameSCT`, `featuresSCT` and `fullCheck` count concordant totals or detected features. `multi.json` gives independent cell-type support at n ≥ 5, the gene screening total, and contrast-specific gene sets and priorities. `programs` counts genes passing the response screen before matching targets to the prior. `rows` includes the top 20, the first two per group pair and the opposite contrasts for those routes where available. `total` and `finite` describe all returned routes before that display selection. Gene-level adjusted p values and composite priorities have different interpretations.

### Geometry and teaching content

`spatial.json` encodes each spot as [row, column, broad label index, fine label index, detection mask]. Bit k of the mask marks a nonzero measurement for `genes[k]`. Labels follow `broad` and `fine`. Each `support` key concatenates resolution and radius in pitches. Index a directed pair as sender × number of labels + receiver. `adjacent` counts all eligible pairs. Ligand records hold observed pairs with both detections, shuffle mean and the two central 95% endpoints.

`library.json` supplies the investigation directory, glossary and method chooser. `lessons.json` and `exercises.json` link to cases by letter and sources by key. Each worked example includes context, a result and its interpretation. `sources.json` is the complete source register including the machine-readable keys.

## Attribution

The analyses use public releases only. The Zenodo input records [3260758](https://zenodo.org/records/3260758), [7074291](https://zenodo.org/records/7074291), [10229222](https://zenodo.org/records/10229222) and [8010790](https://zenodo.org/records/8010790) carry [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credits and transformations appear in the register and analysis notes. Other upstream terms vary. Consult the original records before reusing their files. The download omits source matrices, serialized models, complete databases and individual cell identifiers.
