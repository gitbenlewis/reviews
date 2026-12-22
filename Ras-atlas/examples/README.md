# RAS analysis exercises

All observation rows are **synthetic**. These invented counts and scores illustrate arithmetic and study design. The gene names and reference codons are real. No patient data, real screen results, credentials or network connection are needed. These examples cannot make clinical calls.

## Run the examples

1. Extract the entire ZIP. Keep `examples/` and `data/` beside each other.
2. Open a terminal in the directory that contains both folders.
3. Use either Python 3.10 or later or a current version of R. Both scripts use only the standard installation.

```sh
python3 -B examples/ras_lab.py
Rscript --vanilla examples/ras_lab.R
```

Each command prints the same four tab-separated columns. The first identifies the lab, the next two identify a row and a measurement, and the last contains its value. Fractions run from 0 to 1 unless the model flags an inconsistent estimate. The scripts write no files. To compare the two languages on macOS or Linux, save their output in new files with these commands.

```sh
python3 -B examples/ras_lab.py > python.tsv
Rscript --vanilla examples/ras_lab.R > r.tsv
diff -u python.tsv r.tsv
```

An empty difference is the expected result. Numeric values are rounded to six decimal places for display. Edit copies of the CSVs for the experiments below. Keep the column names and `synthetic` marker. These short programs assume positive denominators, the supplied groups and positive counts wherever they take logarithms.

## Work through the data

| File in data/examples | What to check | Change one assumption |
| --- | --- | --- |
| [variants.csv](../data/examples/variants.csv) | Coding position 1 is the first base of the start codon. The two Q61R calls map to different transcripts. Parentheses indicate a prediction. | For KRAS c.35G>A change the alternate base to T only after extending both codon dictionaries to include GTT (Val). The dictionaries deliberately cover just the supplied examples. |
| [mixtures.csv](../data/examples/mixtures.csv) | VAF = alternate reads / informative reads. For tumor purity p, tumor copy number C and mutant copies per carrier m, CCF = VAF × [pC + 2(1 − p)] / (pm). | The synthetic specimen has 24/100 alternate reads. Compare 0.60 with 0.48 purity. The field `ccf_check` retains a result above one so you can inspect sampling and copy-state assumptions. |
| [clones.csv](../data/examples/clones.csv) | Given carrier fractions a and b in one sample, overlap lies between max(0, a + b − 1) and min(a, b). | Decrease the first row’s fraction B until disjoint groups are possible. The observations leave many possible mutation histories. |
| [dependencies.csv](../data/examples/dependencies.csv) | The mean gene effect difference is hotspot minus reference. More negative values indicate greater depletion on this illustrative scale. | Compare the pooled −0.35 with +0.20 within each lineage. Count the models in each group. The release notes explain why real analyses also require a fixed data release. |
| [screen.csv](../data/examples/screen.csv) | In one model, subtract the median control log₂(end/start) from each guide’s log₂ ratio. | Check both KRAS guides separately. The simple ratios omit guide quality and copy effects. They are distinct from fitted Chronos gene effects. |
| [rna.csv](../data/examples/rna.csv) | Compute log₂(after/before) from gene counts divided by total library counts within each pair. | Compare the DUSP6 result with an analysis of unscaled reads. No differential expression test is performed. |
| [phospho.csv](../data/examples/phospho.csv) | Scale each phosphosignal to the matched protein signal. Divide by the ratio at hour 0. | Keep total ERK at 100 throughout. Compare the new relative signal at 24 hours with the original value of 1. This ratio cannot quantify absolute site occupancy. |
| [cells.csv](../data/examples/cells.csv) | Sum counts per donor in epithelial cells. Divide DUSP6 counts by all counts in that group and multiply by one million. | Compare the donor mean of 7,000 with the pooled 9,500 counts per million. Ask which analysis gives more weight to donor A. |
| [plasma.csv](../data/examples/plasma.csv) | For a fixed fraction f sampled independently n times, the probability of zero is (1 − f)ⁿ. | Keep the baseline 10/1,000 and vary the number of informative molecules in the later draw. The probability describes sampling under a hypothesis. It cannot give the probability that cancer is absent. |

## Where the methods come from

See the atlas chapters on cancer cohorts and computational interpretation for the full references. Important starting points include [MANE transcripts](https://pubmed.ncbi.nlm.nih.gov/35388217/), RefSeq [KRAS](https://www.ncbi.nlm.nih.gov/nuccore/NM_004985.5), [NRAS](https://www.ncbi.nlm.nih.gov/nuccore/NM_002524.5) and [HRAS](https://www.ncbi.nlm.nih.gov/nuccore/NM_005343.4), [tumor purity](https://pubmed.ncbi.nlm.nih.gov/22544022/), [clonal reconstruction](https://pubmed.ncbi.nlm.nih.gov/33398189/), [Chronos](https://pubmed.ncbi.nlm.nih.gov/34930405/), [DepMap 26Q3](https://forum.depmap.org/t/announcing-the-26q3-release/4692), [expression footprints](https://pubmed.ncbi.nlm.nih.gov/29295995/), [protein normalization](https://pubmed.ncbi.nlm.nih.gov/21551504/), [biological replication](https://pubmed.ncbi.nlm.nih.gov/34584091/) and [sources of plasma DNA](https://pubmed.ncbi.nlm.nih.gov/31768066/). The numerical exercises were created for this review.
