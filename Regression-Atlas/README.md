# Regression and statistical learning

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Selected methods review · Evidence through 29 December 2026

A fitted mean, an individual prediction and an estimate of future loss have different sources of uncertainty. The [50 methods](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons) develop the target, assumptions and derivation for each comparison. A separate application follows each method.

In [residual diagnostics](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lesson/11), moving the same six residuals to different positions in the design leaves the fitted line and total loss unchanged. The [HC3 calculation](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lesson/11?working=1) shows why the slope standard error can move above or below the conventional estimate.

[Open the live reader](https://gitbenlewis.github.io/reviews/Regression-Atlas/) · [Printable field guide](output/pdf/Regression-reference-guide.pdf) · [Worked examples](output/data/Regression-examples.zip) · [Evidence and analysis](output/data/Regression-evidence.zip)

Open `index.html` locally in a browser. The HTML contains the methods, interactive charts, exercises, search and both ZIPs. The guide is a separate PDF. A repository preview may show HTML source instead of running the reader.

The printable guide links the [method reviews on pages 14–63](output/pdf/Regression-reference-guide.pdf#page=14) to their [applications on pages 130–179](output/pdf/Regression-reference-guide.pdf#page=130). Each application links back to its derivation.

## Analyses and resources

1. **Forecast analysis.** [Input availability](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/1), [fitting noise](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/9) and [model reporting](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/20). The analysis is available as a Markdown report. Once you inspect final results, further tuning needs fresh assessment data.
2. **Methods.** Use the [20 interactive analyses](https://gitbenlewis.github.io/reviews/Regression-Atlas/#labs), [21 model profiles](https://gitbenlewis.github.io/reviews/Regression-Atlas/#compare) and [glossary](https://gitbenlewis.github.io/reviews/Regression-Atlas/#library/glossary) to revisit a decision. Press `/` to search. Copy a URL fragment to keep the current settings.
3. **Follow an AML participant.** [Trace LUMEN-301-016](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/records?person=016) from the clinical data course to a regression. Switch between [remission](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/remission), [repeated labs](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/visits), [survival](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/survival) and [validation](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/validation). The same case appears on pages 8–13 of the guide. Every trial record is fictional.
4. **Run the code.** The [ten exercises](examples/README.md) each have Python, R, Rust and Python + Rust implementations. The [additional AML example](methods/aml.md) uses a small dependency-free Rust library and a direct Python call to it. All commands below run outside the browser.

## Worked equations

In the [four-row ridge calculation](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lesson/22?working=1), λ = 1 changes the fitted slope from 3 to 1.5. The squared-error term rises from 0.5 to 1.625 while the penalty falls from 4.5 to 1.125. Change λ or the slope to compare the objective with its minimum. The [lasso](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lesson/23?working=1) and [elastic net](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lesson/24?working=1) use the same four observations.

Twenty methods include expandable calculations. The [line fit](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/3?working=1), [penalty path](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/10?working=1) and [component comparison](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/11?working=1) update the equations with the inputs. The [guide](output/pdf/Regression-reference-guide.pdf#page=116) collects the derivations on pages 116–127, including ridge on page 121.

## Ridge, lasso and elastic net

The [three-way comparison](https://gitbenlewis.github.io/reviews/Regression-Atlas/#compare/regularization) traces the fitted slopes through their crossover at λ = 2. A separate six-predictor simulation compares coefficient allocation, fold inclusion and validation error at a common λ, at each method’s minimum and under the one-standard-error rule. The [print comparison](output/pdf/Regression-reference-guide.pdf#page=128) occupies pages 128–129.

## Topics

| Method | Scope |
| --- | --- |
| [Prediction targets and timing](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/1) | Loss determines which feature of the conditional distribution to predict. The information available at the decision and the unit sampled for assessment determine which risk can be estimated. |
| [Ordinary least squares](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/2) | Projection determines fitted values. Rank determines which coefficients are identified. Error covariance and the prediction target determine which uncertainty belongs in an interval. |
| [Diagnostics and feature engineering](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/3) | Under a correct linear mean, residuals project the errors off the fitted design. Leverage affects their variance. Deleting an observation reveals its influence. Recoding a design can preserve the fit while imputation, interactions and penalties change it. |
| [Generalized linear models](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/4) | A link sets the scale of a contrast. A variance function sets the weight each observation receives in estimation. Misspecifying either has different consequences for coefficients and uncertainty. |
| [Regularization and high dimensions](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/5) | A penalty trades bias against sampling variance. Its geometry governs which directions shrink, which coefficients can vanish and how a fit allocates weight among correlated predictors. |
| [Flexible regression](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/6) | Local weighting, tree ensembles and quantile loss change different parts of the prediction problem. Flexibility, the target functional and the scope of a coverage guarantee are separate choices. |
| [Mixed effects and repeated observations](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/7) | Within-cluster covariance governs precision and partial pooling. Prediction for a known cluster can use its history. A new cluster requires averaging over the distribution of unobserved effects. |
| [Survival and hazard ratios](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/8) | Risk sets connect event rates to survival. Entry, censoring and competing events determine who contributes to a comparison and which absolute probabilities can be recovered. |
| [Cross-validation and selection](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/9) | The split defines the population and training size represented by a validation score. Every operation learned from the data, including the choice of model, belongs inside that design. |
| [Model evaluation and transfer](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/10) | Ranking, probability calibration and decision loss reward different properties. Paired comparisons and changes in population mix determine whether a measured advantage transfers. |

## Rust and Python + Rust

Start with [the source viewer](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/code) or [the hybrid call](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/code?language=hybrid). To reproduce the AML example, use the atlas directory or enter `aml/` in the extracted examples ZIP.

```sh
cargo run --quiet --offline --locked --manifest-path analysis/aml_rust/Cargo.toml
cargo build --offline --locked --manifest-path analysis/aml_rust/Cargo.toml
python3 -B analysis/aml_python_rust.py
```

The first command runs [standalone Rust](analysis/aml_rust/src/main.rs). The second builds a shared library. The third runs [Python](analysis/aml_python_rust.py) with the standard-library ctypes interface to [the same solver](analysis/aml_rust/src/lib.rs). Compare the results with [Python GLM and PHReg](analysis/aml.py) and [R glm and coxph](analysis/aml.R). The [walkthrough](methods/aml.md) explains the odds ratios, hazard ratios and model-based intervals.

The original ten exercises use a separate [Rust crate](examples/rust/src/lib.rs) and [PyO3 extension](examples/rust/bindings/src/lib.rs). Their [Python example](examples/python_rust.py) passes typed data directly to compiled functions. Follow the [setup instructions](examples/README.md#rust-and-python--rust) for the locked dependencies and offline use.

## Scope and provenance

Adding two same-day counts recovers every Capital Bikeshare rental total after closing. For 184 forecasts issued before opening, ridge regression missed by 879.34 rentals per day on average. The previous week’s count missed by 1,129.79 and least squares by 880.10. This original analysis assumes earlier counts were available each morning. The [UCI file](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) gives daily totals without reporting timestamps.

This review combines two UCI datasets, two R datasets, simulations and the fictional [clinical data course](../clinical_trial_data/README.md). Read the [data dictionary](data/dictionary.md), [evaluation plan](methods/tasks.md), [source notes](REFERENCES.md) and [validation report](VALIDATION_REPORT.md). The examples support method comparisons within their stated settings. Historical and synthetic examples cannot guide individual care.

## Rebuild locally

1. To reproduce the statistical results, use the [analysis instructions](methods/reproduce.md). The results already in the reader and the packaged exercises work offline. Reacquiring the public source files requires internet access.
2. Run the following from `Regression-Atlas/` in a full repository checkout. The HTML builder uses Python 3.10 or later and the repository's shared example viewer. The guide and cover use Node, Playwright and Chrome. The [cover script](build_cover.cjs) plots a saved simulation and exports a 560 × 560 WebP.

```sh
python3 -B build.py
node build_guide.cjs
node build_cover.cjs
```

3. Run the checks in the statistical Python environment with R and Cargo on the path.

```sh
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
node build_guide.cjs --check
node build_cover.cjs --check
```
