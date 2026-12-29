# Regression and statistical learning

A bike rental forecast appears to be perfect. Its inputs include two counts that add up to the answer, and neither count is known when staffing decisions are made. Start by finding that leak. Then rebuild the comparison using only information available at opening time.

[Open the live reader](https://gitbenlewis.github.io/reviews/Regression-Atlas/) · [Printable field guide](output/pdf/Regression-reference-guide.pdf) · [Worked examples](output/data/Regression-examples.zip) · [Evidence and analysis](output/data/Regression-evidence.zip)

Open `index.html` locally in a browser. The HTML contains the lessons, interactive charts, exercises, search and both ZIPs. The guide is a separate PDF. A repository preview may show HTML source instead of running the reader.

## Choose a route

1. **Try it in 15 minutes.** [Find the leak](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/1), [fit the noise](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/9) and [review a model report](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lab/20). Save your decision as Markdown. Once you inspect final results, further tuning needs fresh assessment data.
2. **Work through the methods.** The [50 lessons](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons) include illustrated calculations, assumptions, failure cases and 100 questions with explanations. Use the [20 interactive labs](https://gitbenlewis.github.io/reviews/Regression-Atlas/#labs), [21 model profiles](https://gitbenlewis.github.io/reviews/Regression-Atlas/#compare) and [glossary](https://gitbenlewis.github.io/reviews/Regression-Atlas/#library/glossary) to revisit a decision. Press `/` to search. Copy a URL fragment to keep the current settings.
3. **Follow an AML participant.** [Trace LUMEN-301-016](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/records?person=016) from the clinical data course to a regression. Switch between [remission](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/remission), [repeated labs](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/visits), [survival](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/survival) and [validation](https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml/validation). The same case appears on pages 8–13 of the guide. Every trial record is fictional.
4. **Run the code.** The [ten exercises](examples/README.md) each have Python, R, Rust and Python + Rust implementations. The [additional AML example](methods/aml.md) uses a small dependency-free Rust library and a direct Python call to it. All commands below run outside the browser.

## Curriculum

| Lessons | Question | Apply it |
| --- | --- | --- |
| [01–05](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/1) | What is known at prediction time? | Define the unit, horizon, loss, baseline and final assessment. |
| [06–10](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/2) | What does a fitted line mean? | Fit ordinary least squares, check rank and units, distinguish a mean interval from a prediction interval. |
| [11–15](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/3) | Which features and observations drive the result? | Diagnose influence and curvature. Engineer indicators, missing-value rules and interactions. |
| [16–20](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/4) | What scale connects predictors to outcomes? | Compare generalized linear models, logit, probit, complementary log-log, log links, exposure offsets and overdispersion. |
| [21–25](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/5) | Can a biased estimate predict better? | Decompose error into bias, variance and noise. Compare ridge, lasso, elastic net, principal components and partial least squares. |
| [26–30](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/6) | Where does flexibility help? | Inspect overfitting, smoothers, tree ensembles, quantiles and interval coverage. |
| [31–35](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/7) | Is this a new person or a later visit? | Fit mixed effects, compare partial pooling with fixed and marginal approaches, and test group transfer. |
| [36–40](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/8) | Who remains at risk? | Rebuild risk sets, interpret Cox hazard ratios, inspect changing effects and consider competing events. |
| [41–45](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/9) | Which observations influenced model selection? | Compare ordinary, grouped, time-ordered and nested cross-validation. Find a leaky feature screen. |
| [46–50](https://gitbenlewis.github.io/reviews/Regression-Atlas/#lessons/10) | What evidence justifies the claim? | Compare loss, ranking and calibration. Inspect subgroup support, paired uncertainty and limits to transfer. |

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

This teaching review combines two UCI datasets, two R datasets, simulations and the fictional [clinical data course](../clinical_trial_data/README.md). Read the [data dictionary](data/dictionary.md), [evaluation plan](methods/tasks.md), [source notes](REFERENCES.md) and [validation report](VALIDATION_REPORT.md). The examples support method comparisons within their stated settings. Historical and synthetic examples cannot guide individual care.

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
