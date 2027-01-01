# Regression examples in Python, R, Rust and Python + Rust

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Selected methods review · Evidence through 29 December 2026

The rental forecast illustrates scoring, the three-point line shows how a single observation can change a fit, and the risk set explains the denominator of a survival calculation. Each implementation reads the same local CSV files and runs offline after setup.

Each numeric ID in the headings selects a calculation at the command line. Each calculation corresponds to two interactive analyses in the atlas. The curve, feature screen and fold audit use smaller simulations here. Compare scores only within the same experiment.

## Extra case · LUMEN-301

Open `aml/methods/aml.md` in the extracted ZIP to fit two logistic models and two Cox models. In a repository checkout, open `methods/aml.md` from the atlas root. The case compares Python, R, standalone Rust and a Python call to the compiled Rust functions. It includes a small offline Rust crate with no third-party dependencies. This separate case uses the standard Python ctypes interface. The ten exercises below use PyO3 for their hybrid route.

## Run and check

1. Extract the complete folder. Open a terminal in the directory that contains this README. Keep `inputs/` and `expected.csv` beside the scripts.
2. Choose one command below. The Python route uses Python 3.10 or later with NumPy. The R route uses standard R packages plus `survival` for exercise 8. The checked environments were Python 3.10.20 with NumPy 2.2.6 and R 4.5.3 with survival 3.8-6.

   ```sh
   python3 -B exercises.py 2
   Rscript --vanilla exercises.R 2
   ```

3. Omit the exercise number to run all ten. For a successful run you should see CSV columns `exercise,metric,value` and a zero exit status. Each script checks its summary against [expected.csv](expected.csv) before printing. Python generated the reference values. R recomputes them independently. Comparisons allow absolute differences up to `1e-8 + 1e-9 × |reference|` to accommodate numerical solvers. A value such as `-2e-16` at the fitted intercept is effectively zero.
4. Add `--details` to include rows such as signed errors, individual predictions, selected feature numbers, risk sets or inner-fold scores. Compare outputs by exercise and metric name. The languages can print rows in different orders.

   ```sh
   python3 -B exercises.py 1 --details > bike-errors.csv
   Rscript --vanilla exercises.R 8 --details
   ```

5. To change an input, work in a **copy** and add `--explore`. This skips the comparison with `expected.csv`. The scripts assume the original input schemas and units. The reference values apply only to the unmodified inputs.

## 1 · Rental forecasts at the start of the day

**Re-score observed rentals and saved forecasts.** [bike.csv](inputs/bike.csv) contains the date, assessment split, observed daily rental count and four forecasts. A day’s casual and registered counts add to its total. Those counts and the day’s weather become known too late. The seasonal forecast uses the actual count seven days earlier. In this scenario yesterday’s total is final before today’s forecast.

Each fitted model uses a day trend, weekday indicators with Sunday as reference, holiday status, annual sine and cosine terms, and actual counts from one and seven days ago. Three successive 90-day windows ending 30 June 2012 selected ridge regression with scikit-learn `alpha=1` by smallest mean absolute error (MAE). The other fitted models are ordinary least squares (OLS) and gradient boosting with depth 1, 80 stages and learning rate 0.05. The final period uses models fitted through June, with updated lags for each one-day forecast.

**Check one date.** On 1 July 2012, the seasonal forecast was 6,891 and the observed count was 5,531. The signed error is forecast minus actual, or +1,360 rentals. Ridge predicted 6,424.093, an error of +893.093 rentals. Average the absolute errors on the same dates.

| Model | Development MAE | July–December MAE | July–December RMSE |
| --- | ---: | ---: | ---: |
| Same weekday last week | 1,038.98 | 1,129.79 | 1,648.40 |
| OLS | 778.10 | 880.10 | 1,202.57 |
| Ridge | 776.55 | 879.34 | 1,201.69 |
| Boosting | 971.50 | 1,080.47 | 1,391.52 |

All errors above use rentals per day. Root mean squared error (RMSE) gives more influence to large misses. The scripts also report mean signed error and R² relative to the mean of the evaluated observations. A constant target has no such R². Ridge reduced MAE by 250.45 rentals against the seasonal baseline in this period. Its difference from OLS was under one rental. One system and one held-out period give limited evidence about other settings.

**Provenance.** H. Fanaee-T, [Bike Sharing](https://doi.org/10.24432/C5W894), UCI Machine Learning Repository, 2013, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas used the [daily file](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) retrieved 29 December 2026 UTC. It retained scored dates from 5 October 2011 through 31 December 2012, renamed `dteday` and `cnt`, added split labels and derived predictions, and omitted unused fields. The included subset has SHA-256 `305dd3e891e4ac089e0aa15f98407f80bdfc8b34d8d9b92bf1523871c7120e5a`. The exercise does no forecasting or tuning itself.

## 2 · The influence of one observation on a fitted line

**Refit OLS.** [line.csv](inputs/line.csv) has three constructed pairs. Fit an intercept and a slope to (1, 2), (2, 2), (3, 5). At x = 2, compare uncertainty about the mean with uncertainty about a new response.

The slope is 1.5, the intercept is zero and the residuals, observed minus fitted, are 0.5, −1 and 0.5. Their squares sum to 1.5. Leverages of 5/6, 1/3 and 5/6 measure how strongly each observed response influences its own fitted value. They sum to the two fitted parameters.

With one residual degree of freedom, the two-sided 95% t multiplier is 12.706. For the mean at the middle point, the full width is 2 × 12.706 × √(1.5 × 1/3) = 17.97. Add 1 inside the leverage factor for an individual response and the width becomes 35.94. Move the last y from 5 to 7 and the slope becomes 2.5. Leverage stays unchanged because x stayed fixed. These [linear-model intervals](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html) assume a correct line with independent, constant-variance normal errors. Three points give little opportunity to check those assumptions.

## 3 · Equivalent predictions under different reference levels

**Refit two equivalent interaction models.** In [categories.csv](inputs/categories.csv), use only training rows to count levels. Keep levels with at least three observations. Combine C and D into an “other” category. Route unseen E to that category at assessment. This rule assumes E behaves like those rare levels.

Fit one line per category using an intercept, x, two indicators and their interactions with x. With A as the [reference level](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/relevel.html), the fitted A line is 2 + 3x and the fitted B line is 4 + 4x. B minus A equals 2 + x, giving 3 at x = 1 and 6 at x = 4. Refit with B as reference and recover the same contrasts. At x = 3 the A, B and E predictions are 11, 16 and 9. Agreement between codings verifies the algebra. Evidence for the fallback line comes from just two training observations.

## 4 · Doubling the odds and doubling the exposure

**Refit two generalized linear models.** The [grouped binary counts](inputs/odds.csv) give events and total trials at each combination of binary indicators `high` and `x`. Use a logit link with both main effects. For `high=0`, x changes the odds from 1/9 to 2/9. Dividing odds by one plus odds gives probabilities 0.10 and 2/11, about 0.182. For `high=1`, the same odds ratio of 2 takes probability 0.50 to 2/3.

The [count table](inputs/exposure.csv) gives calls over team-weeks, with team A at x = 0 and team B at x = 1. Fit a Poisson log-mean model with x and a [log-exposure offset](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/offset.html) whose coefficient is fixed at 1. At x = 0 the rate is 15/30 = 0.5 per team-week. At x = 1 it is 30/30 = 1. Doubling exposure from 10 to 20 team-weeks at x = 0 doubles expected count from 5 to 10. The rate stays 0.5.

Python solves the likelihood equations by iteratively weighted least squares. R uses [glm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html) with the corresponding [families and links](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/family.html). Check for complete separation of the binary outcomes, nonpositive exposure and extra variation in counts before relying on such fits.

## 5 · Bias, variance and noise in squared error

**Enumerate, then refit simulated samples.** In [bias.csv](inputs/bias.csv), each prediction column has four equally likely training draws. An independent new response is equally likely to be 8 or 12. Its mean is 10 and noise variance is 4. Pair each prediction with both outcomes. Use divisor four for the variance of these four possible predictions.

| Rule | Squared bias | Prediction variance | Noise | Mean of eight squared errors |
| --- | ---: | ---: | ---: | ---: |
| Fixed | 4 | 0 | 4 | 8 |
| Moderate | 1 | 1 | 4 | 6 |
| Unstable | 0 | 16 | 4 | 20 |

In [curve.csv](inputs/curve.csv), draw 120 independent training sets on the same 15-point grid from −1 to 1. The truth is 2 + x + 3x². Each `train_y` and `test_y` adds independent normal noise of variance 1. All methods share the draws. Compute squared bias and prediction variance across draws at each x, then average over x. Average squared errors against the separate test responses as a check.

| Fit | Squared bias | Variance | Sum with noise | Observed test MSE |
| --- | ---: | ---: | ---: | ---: |
| Line | 1.031 | 0.141 | 2.173 | 2.212 |
| Quadratic | 0.001 | 0.224 | 1.224 | 1.239 |
| Degree 8 | 0.002 | 0.612 | 1.614 | 1.593 |
| Degree 8, λ = 0.05 | 0.007 | 0.295 | 1.303 | 1.308 |
| Degree 8, λ = 1 | 0.166 | 0.173 | 1.339 | 1.365 |

`gap_se` measures Monte Carlo uncertainty in the difference between the last two columns. Within each draw subtract the grid MSE against truth and the known noise variance from the test MSE. Divide the sample standard deviation of those differences by √120. The [decomposition](https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html) concerns squared loss and independent new noise. Fold-to-fold variation alone cannot identify its terms.

Here and in exercise 9, standardize every predictor within training using divisor n. Leave the intercept unpenalized and minimize RSS/(2n) + λ × sum of squared slopes / 2. The corresponding [scikit-learn Ridge](https://scikit-learn.org/stable/modules/linear_model.html#ridge-regression-and-classification) parameter is `alpha = n × λ`. For the first draw at x = 0, degree 8 predicts 0.3161 and λ = 0.05 raises that to 1.1890. The scripts encode this penalty as `ridge_005`.

## 6 · Predictive signal in a low-variance direction

**Refit principal component regression and screen a separate noise panel.** In [components.csv](inputs/components.csv), x₁ = u + v, x₂ = u − v and y = 10v plus normal noise of standard deviation 0.1. The small contrast v is ±0.2. Center both predictors using training means. Keep their common scale. The first principal component explains 99.15% of predictor variance yet predicts poorly. Its test RMSE is 1.984, compared with 0.0246 for both components. Compare the off-diagonal entry of the first projection matrix, 0.5. It stays fixed if both loading signs flip. The [low-variance signal](https://scikit-learn.org/stable/auto_examples/cross_decomposition/plot_pcr_vs_pls.html) is deliberate and the test set is tiny.

In [genes.csv](inputs/genes.csv), the response is independent standard normal noise. The 100 synthetic features form 20 blocks of five. Each feature combines 0.8 times a shared standard normal draw and 0.6 times its own independent standard normal draw. These are fictional measurements. Each of 36 independent rows has a fixed fold.

Within each of four training partitions, choose the three largest absolute Pearson correlations with y. Break ties by column order. Fit OLS with an intercept, predict the omitted rows and pool squared errors. Honest screening gives RMSE 1.208 against 0.911 for the training-mean baseline. The mean Jaccard similarity of selected sets is only 0.033, calculated as intersection size divided by union size across pairs of folds. Global screening gives an enticing 0.863 because it saw assessment labels. Exclude this [leaked result](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage) from model selection.

## 7 · Partial pooling across repeated visits

**Calculate partial pooling with known variances.** In [visits.csv](inputs/visits.csv), suppose y equals a known mean of 10 plus a person-specific normal intercept of variance 1 and independent normal noise of variance 4. The intraclass correlation is 1/(1+4) = 0.2. For n past visits, the group mean has noise variance 4/n, giving weight 1/(1+4/n) = n/(n+4) on its deviation from 10. This [random-intercept model](https://www.statsmodels.org/stable/mixed_linear.html) has no time trend. The exercise fixes both variances.

A and B each have a past mean of 15. With one observation A gets weight 0.2 and a prediction of 11. With 16 observations B gets weight 0.8 and a prediction of 14. Issue all later forecasts together. A’s three absolute errors are 1, 3, 1. B’s single error is 1. Averaging by row gives 1.50. Giving each person equal weight gives (5/3 + 1)/2 = 1.33. For C and D the first-visit prediction is 10, with MAE 2. A separate per-person fit is unavailable before the person has history.

## 8 · Risk sets with tied events

**Rebuild risk sets and fit a Cox model.** [events.csv](inputs/events.csv) describes ten fictional participants followed from a common day zero. Use one row per person, include times with `entry < t ≤ time`, and code an event as 1 and right censoring as 0. The binary predictor x has reference 0. Assume proportional hazards and independent entry and censoring conditional on x for interpretation. See [Surv](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/Surv.html) and [coxph](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/coxph.html).

At day 3, A through H are at risk. A and B fail, C is censored that day and I and J have yet to enter. The first Kaplan–Meier step is 1 − 2/8 = 0.75. At coefficient zero the first Efron partial-likelihood factor is 1/(8 × 7) = 1/56. For a general coefficient, assign each person weight exp(βx). Divide the product of the two event weights by the total risk weight and then by the total less half the event weight sum.

Python maximizes the partial log-likelihood with Newton updates. R fits `coxph` with Efron ties. Neither includes an intercept. The six events give β = 0.06966, standard error 0.83442 and hazard ratio exp(β) = 1.072. Exponentiating β ± 1.96 standard errors gives a wide approximate 95% interval of 0.209 to 5.502. The small table cannot establish proportionality or support a treatment claim.

At day 8 the fitted cumulative baseline hazard is 0.85324. [Model survival](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survfit.coxph.html) is exp(−0.85324) = 0.4260 at x = 0 and 0.4006 at x = 1. In a **separate arithmetic example**, take a hazard ratio of 0.5. Raising baseline survival to this power gives √0.81 = 0.90 and √0.36 = 0.60. A hazard ratio alone leaves the absolute probability undetermined.

### Optional check with the fictional AML trial

Use the [clinical course](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#survival) to inspect day 118 in the Control arm. In the course’s `adam/ADTTE.csv`, select `ITTFL = Y`, `PARAMCD = OS` and `TRT01P = Control`. Time is `AVAL` in days. Here `CNSR = 0` denotes an event, so the exercise’s event indicator is `1 − CNSR`. Each person contributes one overall survival row.

Count 55 people with `AVAL ≥ 118`. Among the two rows ending on day 118, one death changes survival and one censoring does not. The Kaplan–Meier multiplier is 54/55, leaving 53 at risk for the next time. Multiplying the steps through day 118 gives 0.915517. This is a check of the fictional trial’s risk set. Exercise 8 keeps its own ten-person dataset, delayed entry and Efron model.

## 9 · Nested model selection by participant

**Audit three split designs and refit nested grouped cross-validation.** [folds.csv](inputs/folds.csv) has three synchronized waves for each of 12 simulated people. Each person has an independent standard normal trait and random intercept. At each visit, x₁ is the trait plus normal noise with standard deviation 0.25, x₂ is x₁ plus noise with standard deviation 0.3 and x₃ is independent standard normal noise. The response is 5 + 2x₁ + intercept + noise with standard deviation 0.5.

Ordinary row folds put every assessment person in training too. For a future wave, use waves 1 and 2 before 3. These two alternatives are split audits. The scored task is to predict **new people**. Hold out each of four person folds in turn. Use the remaining three fold labels for inner validation. This keeps each person together at both levels.

Compare λ values 10, 1, 0.1 and 0.001 by pooled inner MAE. Prefer the larger penalty in a tie. Learn scaling within each fit. Refit on all outer training rows, then predict the outer fold once. Fold 1 chooses λ = 0.001 and reports inner MAE 0.857 and outer MAE 1.526. The other folds choose 0.1. Across all outer predictions, MAE is 1.168 against 2.966 for the outer training mean. The paired change is −1.798. Equal visit counts make row and person weighting equivalent here. [Nested validation](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html) estimates the tuning procedure’s performance. Training sets overlap, so four fold scores are dependent.

## 10 · Probability calibration under a fixed ranking

**Re-score constructed probabilities and fit a calibration line.** [probability.csv](inputs/probability.csv) contains four groups of ten records with probabilities 0.1, 0.3, 0.7 and 0.9. The observed event counts are 1, 3, 7 and 9. Double every log-odds value and map back to probability. A forecast of 0.3 falls to 0.155, while the corresponding observed fraction remains 0.3.

Fit a logistic regression of y on the forecast log-odds. Both intercepts are zero. The original slope is 1 and the sharper forecasts have slope 0.5. Halving the stretched log-odds restores the original scale in this table. This fit describes calibration on the observed rows. Testing a correction requires fresh data.

**Model report.** Classify an observation as positive when the forecast probability of event 1 is at least 0.5. Both versions yield 16 true positives, 16 true negatives, 4 false positives and 4 false negatives. Both have ROC area 0.85, counting tied positive–negative pairs as half correct. The binary [Brier score](https://scikit-learn.org/stable/modules/model_evaluation.html#brier-score-loss), the mean squared difference between probability and observed outcome, worsens from 0.150 to 0.164. Natural-log loss worsens from 0.468 to 0.564. Direct [calibration checks](https://scikit-learn.org/stable/modules/calibration.html) compare the four forecasts with their observed proportions. Brier score alone combines multiple aspects of performance.

Even with exact overall calibration by construction, original Brier scores are 0.23 at East and 0.07 at West, each with 20 records. Keep the original probabilities for this illustration. Before making a real decision, specify error costs and obtain independent evidence across sites. Choosing a revised threshold on these outcomes would require another assessment sample.

## Rebuild the inputs

All tables except the rental subset are original teaching cases. [generate_inputs.py](generate_inputs.py) writes the fixed examples and uses Python’s `random.Random` with seeds 2905 for the curve, 2906 for components, 2907 for the noise panel and 2909 for visits in the fold audit. The scripts read the same saved draws so language-specific random number generators do not affect the comparison.

1. To regenerate all teaching inputs offline and copy the bundled forecast subset, choose a new output directory.

   ```sh
   python3 -B generate_inputs.py rebuilt
   ```

2. To derive the rental subset again from a full atlas checkout, supply the companion forecast table. Adjust the path if your checkout is elsewhere.

   ```sh
   python3 -B generate_inputs.py rebuilt-from-atlas --bike ../data/predictions/bike.csv
   ```

The full atlas uses `analysis/prepare.py` and `analysis/forecast.py` to obtain the observed source and fit the forecasts. This exercise folder contains the saved outputs needed for independent scoring. The worked checks and linked methods references were reviewed on 29 December 2026 UTC.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- 8
cargo test --locked --manifest-path rust/Cargo.toml
```

### Python + Rust

Use Python 3.10 or later with Rust installed. In a fresh macOS or Linux shell outside Conda, create a virtual environment and install the pinned build tool. Rebuild after each edit to Rust.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install maturin==1.10.2
cd rust/bindings
maturin develop --release --locked
cd ../..
python3 -B python_rust.py 8
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_regression bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Use `--details` for intermediate values. To repeat an exercise with edited inputs, use `--explore`. Exercise 1 scores the exported predictions. Exercise 8 fits the ten-person model with Efron ties. See [the numerical routines](rust/src/fit.rs).
