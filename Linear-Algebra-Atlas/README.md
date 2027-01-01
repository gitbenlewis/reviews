# Linear Algebra for Machine Learning and Bioinformatics

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026

[Open the review](https://gitbenlewis.github.io/reviews/Linear-Algebra-Atlas/) · [Offline reader](index.html) · [Paired airway projection](index.html#airway)

Reversing an axis and its scores preserves the fitted values. Adding an unseen pair to the fit changes the directions. In the airway panel, the first component explains 79.21% of variation among six training runs. A descriptive refit on all eight explains 72.57% of a different total.

These are original calculations from public extracts, separate from the source studies’ analyses. The four opening profiles and the cell graph are invented examples. The review selects mathematical methods and software references. It makes no clinical or causal inference.

## Methods and applications

1. [Matrix geometry](index.html#lessons/core) connects the [paired projections](index.html#start) to [sample reconstruction](index.html#replay).
2. [Machine learning](index.html#lessons/ml) covers gradients, attention, shrinkage and prediction on held-out data.
3. [Bioinformatics](index.html#lessons/bio) covers sample alignment, estimable contrasts and neighborhood graphs.
4. For a specific symbol, operation or failure, use the [reference](index.html#reference). In a matrix X of shape n × p, rows index observations and columns index measurements. Xᵀ exchanges them. Xc subtracts each training column mean.

Open the HTML in a modern browser with JavaScript enabled. The calculations run locally.


## Worked equations

The [one-predictor calculation](index.html#lesson/31) minimizes unscaled RSS + λb². With xᵀx = 4 and xᵀy = 8, λ = 4 reduces the slope from 2 to 1. In the [two-predictor comparison](index.html#lab/13), change λ to see the normal equations, elimination, residual sum of squares and penalty. The training intercept remains 3.

Eight methods include expandable derivations. The [guide](output/pdf/Linear-Algebra-reference-guide.pdf#page=106) collects them on pages 106–109 and compares two fitted ridge systems on page 110.

## Downloads and code

1. [Printable reference guide](output/pdf/Linear-Algebra-reference-guide.pdf) includes the opening calculation, notation key, worked calculations, figures, case studies, reproducible examples and source locators.
2. [Evidence tables](output/data/Linear-Algebra-evidence.zip) include the [manifest](data/manifest.json), [source register](data/sources.json), data dictionaries, editable public extracts and calculation outputs. See [reuse and transformations](data/README.md).
3. [Python and R examples](output/data/Linear-Algebra-examples.zip) run from the extracted directory. The complete sets are Python and R. An optional standalone Rust CLI demonstrates one calculation. Python invokes it through standard input and output. See [reproduction instructions](examples/README.md) and [the worked audits](examples/AUDIT.md).
4. The HTML embeds the guide and both archives. The offline reader works if copied on its own. Filters use browser history. No data are uploaded.

## Topics and examples

| Topic | Analyses | Code |
| --- | --- | --- |
| [Matrices and data labels](index.html#lesson/01) | [Align sample IDs](index.html#lab/01) and [expand a product](index.html#lab/02) | [Gene score](index.html#exercise/01) |
| [Similarity and scale](index.html#lesson/06) | [Move vectors](index.html#lab/03) and [change units](index.html#lab/04) | [Neighbor reversal](index.html#exercise/02) |
| [Coordinates and transformations](index.html#lesson/11) | [Move a basis](index.html#lab/05) and [reverse two maps](index.html#lab/06) | [Basis solve](index.html#exercise/03) |
| [Linear systems and projection](index.html#lesson/16) | [Duplicate columns](index.html#lab/07) and [perturb QR](index.html#lab/08) | [Residuals](index.html#exercise/04) |
| [Covariance and principal axes](index.html#lesson/21) | [Covariance ellipse](index.html#lab/09) and [mirror the plot](index.html#lab/10) | [Two PCA calculations](index.html#exercise/05) |
| [Low-rank representations](index.html#lesson/26) | [Choose rank](index.html#lab/11) and [rescale factors](index.html#lab/12) | [Seeded sketch](index.html#exercise/06) |
| [Linear algebra in machine learning](index.html#lesson/31) | [Ridge](index.html#lab/13) and [attention](index.html#lab/14) | [Gradient and attention](index.html#exercise/07) |
| [Expression studies](index.html#lesson/36) | [Cross a design](index.html#lab/15) and [inspect leakage](index.html#lab/16) | [Paired projection](index.html#exercise/08) |
| [Cells and networks](index.html#lesson/41) | [Estimate CSR](index.html#lab/17) and [remove a bridge](index.html#lab/18) | [Sparse product and walk](index.html#exercise/09) |
| [Numerical and scientific limits](index.html#lesson/46) | [Keep a weak signal](index.html#lab/19) and [repair labels](index.html#lab/20) | [Audit both studies](index.html#exercise/10) |

## Evidence boundaries

1. The original four-row expression table, geometric examples, regression, sparse matrices and graph are invented. Use the [opening figure](index.html#start) to contrast paired sign changes, feature scaling and a genuinely different subspace.
2. [Wine](index.html#wine) uses the measurements of Aeberhard and Forina, [UCI Wine](https://doi.org/10.24432/C5PC7J), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas adds IDs, headers and a fixed stratified split. Validation fits preprocessing within each fold. The final comparison uses a single split. Exploring other ranks in validation leaves the fitted test predictions fixed.
3. [Airway](index.html#airway) uses a small panel from Michael Love’s [airway](https://doi.org/10.18129/B9.bioc.airway) 1.34.0, derived from [Himes et al.](https://doi.org/10.1371/journal.pone.0099625). The modified tables and extraction code are supplied under [LGPL 2.1](data/LGPL-2.1.txt). This descriptive paired exercise uses an arbitrary panel. No differential-expression testing, patient prediction or treatment recommendation is implied.

## Build and test locally

Use a Python 3.10+ environment with NumPy, plus base R for matching outputs. The PDF and browser checks use Node, Playwright and Chrome. The optional CLI uses rustc. The verified environment provided Python 3.12.16, NumPy 2.3.5, R 4.5.3, Node 24.24.0, Playwright 1.62.1, Chrome 159.0.8154.113 and rustc 1.101.0. Use the same Chrome, fonts and OS for a binary PDF comparison. No external fonts or application libraries load in the reader.

Run in this chapter directory. The first Python pass supplies the self-contained print source. After rendering the PDF, the second pass embeds its bytes for offline use. The checks read the saved output and fail on drift.

```sh
python3 -B build.py
node build_guide.cjs
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests
python3 -B examples/check.py --rust
node build_guide.cjs --check
node tests/smoke.cjs
```

1. [Numerical tests](tests/test_math.py) cover shape, centering, signs, ties, conditioning, gradients, sparse products and walks. [Case study tests](tests/test_capstones.py) perturb held-out rows, check fitting partitions, recover the Wine decisions independently and compare the fitted airway contrast with within-line differences.
2. [Delivery checks](tests/test_delivery.py) run the worked snippets and the extracted programs, modify a temporary teaching input and check tagged archive contents. Browser checks open the page on disk without networking and behind a local HTTP prefix. They exercise focus, keyboard navigation, touch, numerical readouts, filter history, downloads and narrow layouts.
3. From the repository root, run `python3 -B scripts/build_catalog.py --check`, `python3 -B tests/catalog.py` and `node tests/site.cjs` to verify the public listing, downloads and chapter interactions.
