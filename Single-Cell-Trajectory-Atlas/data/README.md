# Reading the trajectory evidence tables

The evidence archive contains selected observations, fitted outputs and original summaries from the [Single-cell trajectory atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/). Inside this repository the same material is stored as JSON. Use the evidence ZIP for named columns.

1. **Row keys** are one-based display numbers within each dataset. Join pancreatic tables on `cell`. The human marrow cell series starts again at 1. Keep the human, mouse, family and phase identifiers separate. The exported family and cycle orders are shuffled. There are no raw barcodes, donor keys or sample names for individuals.
2. **Provenance** is in `sources.csv` and `inputs.csv`. The latter gives the SHA-256 of each upstream file, including compression where applicable. Original file names and study ownership remain with the source providers. The [analysis notes](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Trajectory-Atlas/analysis) explain versions, parameters and processing. Terms for upstream datasets can differ from the terms for code.
3. **Missing values** are blank in CSV and null in JSON. A missing fit, an excluded fate, an unassigned path and a measured zero have different meanings. Values in the downloads are rounded after computation. Sparse entries omitted from the complete transition edge list have zero weight.

| File | Measurements and interpretation |
| --- | --- |
| `cohorts.csv` | Original scVelo labels and counts in the full and matched mouse pancreas cohorts. Pre-endocrine corresponds to the shared Fev+ group in these releases. |
| `molecules.csv` | Pooled spliced and unspliced counts before smoothing. The denominator for the unspliced share is their sum. |
| `pancreas.csv` | Group, deposited UMAP coordinates, three rooted DPT runs on one graph, two on the larger cohort and supplied Palantir pseudotime. `neighbor_retention` measures the fraction of original directed neighbors retained when more cells enter the analysis. `boundary` is a selected stopping cell in the four-endpoint run. |
| `velocity_genes.csv` | Feature status, supplied fit likelihood and ratio of stored gamma to beta when fitted. The ratio is the nominal zero-change slope on compatible unscaled moment axes. |
| `gene_measurements.csv` | Per cell and gene, observed spliced and unspliced counts, neighborhood means Ms and Mu and the released spliced velocity. Steady and refit give the local deterministic and dynamical estimates in their respective model units for five genes. |
| `transitions.csv` | Directed edge list for the complete released forward velocity kernel. Each source row sums to one within rounding. This kernel precedes application of stopping rules. |
| `absorption.csv` | One record per cell per run. Velocity uses the supplied matrix, order uses a soft pseudotime kernel, and mixed averages the two matrices before solving. Suffix 4 includes Delta. Suffix 3 omits Delta. Steps means expected chain steps until first arrival. |
| `memberships.csv` | GPCCA soft membership for 11 macrostates. These are distinct from eventual absorption. |
| `marrow.csv` | Human marrow UMAP and K-means clusters. Time, DC, Mono, Ery and entropy give Palantir order, three endpoint probabilities and entropy in nats. Alternate fields change the start. t and w give Slingshot lineage times and weights for the matched paths. Gene values use median depth and a log2 transformation with pseudocount 0.1. |
| `gene_tests.csv` | Separate Paul mouse data distributed by tradeSeq. Each P is a returned raw probability and each Q is adjusted by Benjamini–Hochberg within its test family. Numerical zero can reflect precision. Non-finite results are left missing. |
| `gene_curves.csv` | Predicted smooth means for eight mouse genes at 40 equally spaced positions within each fitted lineage. The grid is relative to each branch. |
| `transport.csv` | Serum arm of the reprogramming series. n17, n175 and n18 are observed counts in locally fitted states. Other columns are predictions of the day-17.5 distribution. Labels summarize flanking annotations. |
| `couplings.csv` | Joint mass for each source and destination pair. The last field lists the closest midpoint state or tied states. Divide tied mass evenly. A conditional row requires division by the positive source mass. |
| `recovery.csv` | Family assignment and time-point denominators for LARRY experiment 1. Mature requires any differentiated late annotation. Myeloid here is restricted to any late Monocyte or Neutrophil. |
| `clones.csv` | One row per eligible family. Fold identifies the held-out set. Origin describes day-2 cells. Mixed flags columns spanning both starting groups at any time. Later fields are counts. Pred, base and pool give out-of-fold proportions from neighbors, starting group and overall training mean. M, N, O and U mean Monocyte, Neutrophil, other differentiated and Undifferentiated. |
| `cycle.csv` | Matched imaging reference, expression prediction and training-mean prediction expressed in turns. Compare with the shorter circular distance. |
| `metadata.json` | DPT root indices (zero-based, add one for display), PAGA groups, coarse GPCCA coefficients, lineage support, Slingshot paths and the phase marker list. Coarse entries can be negative. All absorption calculations use the full nonnegative cell-level matrices. |

The quantitative records support teaching and method checks. The red-cell failure case uses the published comparison in source 8, Figure 3. Its original schematic contains no experimental values.
