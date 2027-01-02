# Neural networks for single-cell analysis · Python

Benjamin Lewis · Methods review · Evidence through 31 December 2026

Extract the entire archive first. The three examples use only the Python 3.10+ standard library. They run offline and read adjacent CSVs. Compare the output with `expected.txt`. No training, network access, individual observations or saved weights are needed.

1. `python3 -B examples/likelihood.py` evaluates the negative binomial component, zero gate, a Gaussian KL term and a coverage example. The values are illustrative.
2. `python3 -B examples/compare.py` reconstructs class F1 as 2 × true positives divided by observed plus predicted. The predicted count includes false positives among fitting-supported truths. A class must occur in both the fit and the test truth set to enter the fold macro average. Donors receive equal weight. The second calculation partitions each donor’s difference from PCA into shared and other eligible labels, keeping that donor’s full class denominator for both contributions.
3. `python3 -B examples/marker.py` divides each antibody RMSE by its fitting-set standard deviation, then averages across donors and antibodies. A lower value means less prediction error. A post hoc check contrasts mean and pooled count RMSE and calculates the influence of CD71.

The aggregate comparisons are original calculations from [GSE194122](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122). The [study by Luecken and colleagues](https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/file/158f3069a435b314a80bdcb024f8e422-Paper-round2.pdf#page=5) describes the measurements and labels. Agreement with a supplied annotation is distinct from biological validation. Antibody counts include assay background.

The separate `analysis/` directory contains the full, version-specific reproduction workflow. It requires the public input files and a scientific Python environment. Its README describes how to obtain them explicitly. The worked examples do not call it.
