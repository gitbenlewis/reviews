# Neural networks for single-cell analysis

**Benjamin Lewis** · Methods review · Literature through 31 December 2026 · Analysis and software checks in January 2027

[Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Interactive atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/) · [Printable reference](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/output/pdf/Single-cell-networks-reference.pdf) · [Evidence tables](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/output/data/Single-cell-networks-evidence.zip) · [Python examples and analysis](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/output/data/Single-cell-networks-examples.zip)

Across nine held-out marrow donors, scANVI improved mean macro-F1 by **0.0595** over a logistic classifier on principal components. Replacing those components with a frozen scVI representation changed the score by **−0.0144** on the same test cells. With a second neural training seed, the latter difference was **+0.0082** against the original PCA result. The scANVI comparison changes both representation and classifier.

## Matched analyses

The [donor comparison](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#study) uses 13,824 sampled cells from the CITE-seq portion of [GSE194122](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122). These are new analyses of the public measurements. The [original study](https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/file/158f3069a435b314a80bdcb024f8e422-Paper-round2.pdf#page=5) describes sample collection and annotation. The test here measures agreement with those annotations. Additional assays informed their construction.

| Held-out donor average | PCA + logistic | scVI + logistic | scANVI |
| --- | ---: | ---: | ---: |
| Macro-F1 over supported test labels | 0.5182 | 0.5038 | 0.5777 |
| Macro-F1 over 19 shared labels | 0.6880 | 0.7109 | 0.7537 |
| Accuracy over all test cells | 0.7132 | 0.7136 | 0.7446 |

All nine rotations hold out a second donor for calibration. A class enters the first score only if it occurs in the fitting and test sets. The shared-label calculation changes the classes being averaged and retains false positives from other supported labels. Among the test cells, 55 carry labels absent from the corresponding fitting set. The [sampling and validation design](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#design) separates these cases from incorrect predictions among known labels.

For the [hidden antibody panel](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#proteins), totalVI had lower mean standardized error than ridge for 130 of 134 markers. An exploratory calculation that pools squared count residuals reverses the ordering. The [CD71 comparison](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#proteins?marker=CD71) shows why a high-count marker can dominate the pooled error. The target includes measured assay background.

## Methods and evidence

1. [Encoder and decoder](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#architecture) follows two artificial cells through a recorded scVI forward pass. [Observation laws](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#likelihood) separates the NB component mean, marginal mean and contribution to the negative evidence lower bound. [Python returns](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#outputs) covers tensor shapes, sampling and aggregation.
2. [Model index](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#models) maps the [scvi-tools 1.5.3 guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/index.md) to 34 classes in 32 entries. Compare measurement assumptions and outputs directly, including [RNA classification](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#model/scvi?vs=scanvi), [paired assays](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#model/multivi?vs=totalvi) and [spatial mixtures](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#model/destvi?vs=stereoscope).
3. [Architecture comparisons](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#comparisons) covers transfer, graph and convolutional models, transformer tokenization, response distributions and generative methods. The [lung reference audit](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#comparison/reference-mapping) examines feature identifiers and storage. The [scGPT comparison](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#comparison/input-coverage) separates encoder performance from input truncation.
4. [Package inventory](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/#packages) separates distribution and import names, version constraints, inspected software and executed analyses. [Sources and locations](REFERENCES.md) and the [evidence table notes](data/README.md) give source status, search scope and limitations. This is a critical methods review with a bounded software inventory.

## Reproduction

Open `index.html` in a browser with JavaScript enabled. The data, figures, guide and ZIP downloads are embedded. External sources require a connection. The PDF is available separately.

The [three Python examples](examples/README.md) run with the Python 3.10+ standard library. Run them from this folder or extract the complete Python ZIP. [Full fitting instructions](analysis/README.md) describe the separate analysis environment, explicit data inputs, seeds, masking and checks.

```sh
python3 -B examples/likelihood.py
python3 -B examples/compare.py
python3 -B examples/marker.py
```

The build uses the reviewed records in `data/` and does not train models. Generate the guide first so the standalone reader embeds its current bytes. The [validation report](VALIDATION_REPORT.md) gives tested versions, fonts, results and limits.

```sh
python3 -B build_guide.py
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
```
