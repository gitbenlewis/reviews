# Twelve Bayesian calculations in four languages

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026

The same five observations support two different forecasts under two priors. The batch example turns a forecast into a capacity decision. A separate simulation shows why agreement across chains matters even when the pooled mean looks plausible.

## Run a calculation

1. Extract the whole ZIP. Open a terminal in `examples/` beside this README and [inputs.csv](inputs.csv). The [calculation index](../data/exercises.json) gives the context (`question`), method, interpretation and a sensitivity comparison (`try`). These field names are retained for compatibility.
2. Choose one route from the table. Python and R need no additional packages. The first Rust build needs a stable Rust toolchain with Cargo and access to the pinned crates or a local cache. Python + Rust needs the setup below.
3. Replace `1` with any ID through `12`, or omit it to run all calculations. The programs read local data. Each implementation computes the results from the inputs independently of `expected.tsv`.

| Route | Command from `examples/` |
| --- | --- |
| Python 3.10 or later | `python3 -B exercises.py 1` |
| R with its standard packages | `Rscript --vanilla exercises.R 1` |
| Standalone Rust | `cargo run --locked --manifest-path rust/Cargo.toml -- 1` |
| Python + Rust | `python3 -B python_rust.py 1` |

Each output line contains the exercise ID, metric and value, separated by tabs with no header. For exercise 1, look for `next_success` equal to `0.5555555556` and `comparison_next` equal to `0.5111111111`. Each probability is a proportion on the 0–1 scale. An interval labeled `lower_90` and `upper_90` runs from the 5th to the 95th posterior percentile.

To check the entire default run on macOS or Linux, run the commands below. A successful comparison prints nothing.

```sh
python3 -B exercises.py > results.tsv
diff -u expected.tsv results.tsv
```

[expected.tsv](expected.tsv) contains all 114 default metrics, generated with [Python](exercises.py) and independently checked in [R](exercises.R). We checked the standalone [Rust solver](rust/src/lib.rs) and its [Python binding](rust/bindings/src/lib.rs) against the same values. The two Rust routes share the numerical code. The two Python entry points share [file reading and output formatting](inputs.py).

## Set up Python + Rust

1. Use Python 3.10 or later and stable Rust with Cargo. Create a virtual environment in the extracted `examples/` directory. The commands below use macOS or Linux. The first setup may need internet access for the build tool and cached crates.

   ```sh
   python3 -m venv .venv
   source .venv/bin/activate
   python3 -m pip install maturin==1.10.2
   cd rust/bindings
   maturin develop --release --locked
   cd ../..
   python3 -B python_rust.py 1
   ```

2. On Windows, use PowerShell with `py -3 -m venv .venv` and `.venv\Scripts\Activate.ps1` for the first two commands. Use `python` in place of `python3` in the remaining commands. If the compiler asks for a linker, use the C++ build tools for your Rust target.
3. Rebuild after editing Rust. If `reviews_bayes` cannot be imported, check that the terminal is still using the environment where you built the extension. The binding uses PyO3 0.27.2. The [caller](python_rust.py) calls one compiled function per exercise.
4. With the environment active, you can also call the compiled function directly from Python. Replacing the five observations here leaves the CSV unchanged.

   ```python
   import reviews_bayes
   case = {"outcomes": [1, 0, 1, 1, 0], "prior": [2, 2], "comparison": [20, 20]}
   answer = dict(reviews_bayes.five_results(case))
   print(answer["next_success"])
   ```

## Change the data

Each row of [inputs.csv](inputs.csv) gives an exercise ID, parameter name and space-separated numeric values. A sample such as `3 5` means three successes among five trials. Beta shape pairs are positive integers. Scale parameters are standard deviations in exercises 6 and 9. Exercise 5 uses a Gamma **rate**, measured in hours. Within each exercise, retain the parameter names and change only the values. Inputs repeated in different exercises are independent copies so that a change affects just one lab.

The programs target these small examples. Keep counts and whole-unit costs near the supplied examples. Exercise 8 enumerates every binary sequence and accepts lengths 1 through 16. Exercise 9 needs at least two starts strictly between zero and one and a seed between 1 and 2,147,483,646 inclusive. The expected results apply only to the original inputs.

## Worked analyses

### 1 · Five results, two priors

Add three successes to the first shape and two failures to the second. Beta(2, 2) becomes Beta(5, 4), with mean 5/9, 90% equal-tail interval 0.289241–0.807097 and probability 163/256 above one half. Starting from Beta(20, 20) instead gives 23/45. Both priors center on one half. The prior with more concentration moves less. Reverse `outcomes` to check the same endpoint. Leave the field empty to recover the prior.

### 2 · A flag in a large population

One percent of 10,000 items gives 100 affected items. The expected true flag count is 100 × 0.90 = 90. The other 9,900 items contribute 9,900 × 0.05 = 495 false flags. The fraction affected among flagged items is 90/585, or 15.38%. Multiplying prior odds of 1/99 by the likelihood ratio 18 gives posterior odds of 18/99. Count an identical report once. With no flags, the program omits the undefined conditional probability. It also omits odds calculations that would divide by zero.

### 3 · A surprising result under the prior

Compute the beta-binomial probability of eight, nine or ten successes before updating. Under Beta(2, 8) the total is 0.0044924. The posterior is Beta(10, 10) with mean 0.5. The uniform prior gives Beta(9, 3) with mean 0.75. Both analyses used the same ten observations. A surprising result is a reason to check assumptions and measurements. Label any choice made after seeing the data as a sensitivity analysis.

### 4 · Predict a batch and choose capacity

The next ten outcomes share one uncertain rate. Integrating it out gives a mean count of 5.5556 and variance 4.69136. Substituting the posterior mean into a binomial model leaves the mean unchanged and reduces the variance to 2.46914. A majority requires at least six successes and has probability 0.520156. The rate exceeds one half with probability 0.636719.

For each capacity, multiply shortages by 4 and unused places by 1. Average over the predictive count distribution. The smallest capacity that minimizes expected loss is 8, costing 3 units on average. It is also the first capacity where the cumulative probability reaches at least 4/5. The programs compare losses before dividing by a common denominator so that small integer ties select the lower capacity.

For a separate model comparison, start with equal prior model odds. Three successes in five trials have probability 5/16 under a fixed rate of one half and 3/14 under Beta(2, 2). Their ratio in that order is 35/24. The fixed model then has posterior probability 35/59.

### 5 · A count and its exposure

Nine signals during three hours change the shape from 2 to 11 and the rate from 1 to 4 hours. The corresponding scale is 1/4 per hour. The posterior mean intensity is 11/4 signals per hour. For two future hours the count variance is 5.5 from Poisson variation plus 2.75 from intensity uncertainty. Multiplying all exposures and the prior rate by 60 preserves the mean count. With zero observed hours only a zero count is possible.

### 6 · A slope with a prior

For a fixed zero intercept, sum x² = 10 and sum xy = 7. Least squares gives 7/10. With noise standard deviation 1 and prior standard deviation 0.5, the prior contributes precision 4. The posterior slope has mean 7/14 and variance 1/14. At x = 2, multiply that variance by four for the mean response. Add noise variance 1 for a new observation.

The separate binary calculation uses a zero intercept on the log-odds scale. Moving from x = 0 to 1 doubles odds from 1 to 2. The corresponding probabilities are 1/2 and 2/3.

### 7 · Six sites and the next site

The six columns of `successes` and `trials` correspond to fictional sites A through F. The `site` field selects a site by position starting at 1. Site A has two successes in two attempts. Its observed fraction is 1, the separate uniform-prior estimate is 3/4, and one pooled uniform-prior model gives 66/107. A fixed Beta(4, 4) population model gives 6/10 at A.

For the hierarchical estimate, give equal prior weight to each pair of population mean q in {0.25, 0.50, 0.75} and concentration κ in {4, 12, 40}. A site's rate has shapes κq and κ(1 − q). Normalize the product of count probabilities on the log scale. Average each conditional estimate across these nine possibilities. With A observed, its next success probability is 0.672170.

After all six sites, the forecast for one outcome at a new seventh site is 0.608339. Now withhold A entirely and recompute the weights. Before observing A, one success there has probability 0.565484. Two successes in two trials have probability 0.352753 and natural log score −1.041986. Changing A's count in the CSV changes the full fit and the score. The forecast trained on B through F stays fixed. Sharing information assumes comparable sites, including the same definition of success.

### 8 · The total and the sequence

Both sequences give Beta(8, 8). For each of the 4,096 possible strings of length 12, divide the beta-binomial probability of its total k by the number of strings with that total. This integrates over one common rate per replicated string. The clustered example has one adjacent switch and the alternating example has eleven. The probabilities of at most one and at least eleven switches are 0.016699 and 0.000367, respectively. Holding the total at six successes gives 2/924 in either extreme tail. These checks describe replicated outcomes under the model.

### 9 · Agreement across Markov chains

The analytic mean is 5/9. For each independent Beta(5, 4) draw take the fifth smallest of eight uniforms. The 4,096 draws have mean 0.553116 and estimated Monte Carlo standard error 0.002518, calculated as the sample standard deviation divided by the square root of the number of draws.

The random walks start at 0.15, 0.40, 0.70 and 0.95 for each Gaussian proposal standard deviation. Reject proposals outside (0, 1). Inside that interval, compare a log uniform to the difference in log posterior densities. Keep the current value on rejection. Discard transitions 1–256 and retain 257–1,280 for each chain. The reported acceptance fractions use retained transitions.

| Proposal SD | Pooled mean | Lowest chain mean | Highest chain mean | Accepted |
| ---: | ---: | ---: | ---: | ---: |
| 0.30 | 0.537075 | 0.530759 | 0.554192 | 52.59% |
| 0.001 | 0.560046 | 0.188905 | 0.924575 | 99.46% |

The second pooled mean is closer to 5/9 even though the chains explore different parts of the distribution. Withhold that estimate. The spread is a simple warning. The reader uses separate recorded simulations for rank-based convergence checks, effective sample sizes and calibration. The independent-draw standard error above applies only to the independent draws.

For exact replay across languages, start with state 20261229. Each uniform updates the state to `16807 × state mod 2147483647`, then divides by 2147483647. Consume the stream continuously for independent draws, regular chains, then narrow chains in starting-point order. Each transition consumes two uniforms for a Box–Muller normal using cosine, then one for the acceptance test even if the proposal is outside the support.

### 10 · When the historical sample disagrees

Historical data give 14/20, and the current data give 3/10. With historical power δ the two posterior shapes are 4 + 14δ and 8 + 6δ. The means at δ = 0, 0.5 and 1 are 1/3, 0.5 and 0.5625. The current sample size stays at ten.

The mixture starts with equal probability on Beta(15, 7) and Beta(1, 1). Reweight them by the two prior predictive probabilities of the current count. Historical weight falls to 0.224448 and the mixture mean is 0.384769. Changing the current count to seven raises the historical weight to 0.707815. Consider whether the populations, eligibility rules and outcome definitions justify borrowing at all.

### 11 · A posterior threshold and repeated studies

With a uniform prior, require posterior probability at least 0.95 that the underlying rate exceeds 0.5. Comparing unrounded probabilities gives boundaries of 8/10 and 14/20. If no count qualifies at a look, the program returns one more than the number observed as the unreachable boundary. Count a path once at its first success. There is no early futility rule.

| True rate | Final look only | Either look | Expected number observed with two looks |
| ---: | ---: | ---: | ---: |
| 0.50 | 0.057659 | 0.088888 | 19.453125 |
| 0.70 | 0.608010 | 0.649125 | 16.172172 |

At the null boundary the first row measures false positives. The second measures power at the specified alternative. The design with two looks has a higher false-positive probability. These are exact repeated-study calculations for a fictional one-arm design.

### 12 · A Bayesian reading of LUMEN-301

This trial is entirely synthetic. The teaching inputs contain only aggregate counts for randomized participants by planned assignment. Broad response by day 60 (`RESP`) includes complete remission (CR), CR with partial hematologic recovery (CRh) and CR with incomplete hematologic recovery (CRi). Strict remission (`CR`) uses only CR. The same participants contribute to both analyses. Analyze the endpoints separately.

Give each arm an independent Beta(1, 1) prior within each endpoint. Define Δ as the experimental probability minus the control probability. For a nonnegative margin d, integrate the experimental density at t times the control cumulative probability at t − d from d to 1. Invert the resulting distribution of Δ itself for the interval. A margin of 0.05 means five percentage points.

| Endpoint | Experimental | Control | Mean Δ | 90% interval for Δ | Pr(Δ > 0) | Pr(Δ > 0.05) |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| RESP | 45/60 | 40/60 | 0.08065 | −0.05338 to 0.21383 | 0.83951 | 0.64788 |
| CR | 39/60 | 36/60 | 0.04839 | −0.09406 to 0.19008 | 0.71228 | 0.49360 |

These marginal differences differ in scale and adjustment from the Regression Atlas age-adjusted odds ratio. No result supports an inference about real treatment efficacy.

**Provenance.** The atlas used the synthetic course [participant table](https://github.com/gitbenlewis/reviews/blob/d3ea05a9006b6af86080376d00d66b3ee06b35db/clinical_trial_data/data/adam/ADSL.csv) and [response table](https://github.com/gitbenlewis/reviews/blob/d3ea05a9006b6af86080376d00d66b3ee06b35db/clinical_trial_data/data/adam/ADRS.csv) at revision `d3ea05a9006b6af86080376d00d66b3ee06b35db`. The fictional study cutoff was 30 June 2026. The extraction reviewed on 29 December 2026 used `ITTFL=Y`, planned arm `TRT01P` and exactly one `ANL01FL=Y` outcome per participant and endpoint, joined by `STUDYID` and `USUBJID`. It preserved the original response definitions and checked both outcomes against the [Regression Atlas projection](https://github.com/gitbenlewis/reviews/blob/d3ea05a9006b6af86080376d00d66b3ee06b35db/Regression-Atlas/data/inputs/aml/models.csv). The atlas evidence archive includes the derivation and input hashes. The scripts here start from the reconciled counts.

## Numerical checks

The table rounds each result to ten decimal places after calculation. The comparison tolerance is 10⁻¹⁰ in absolute value for ordinary probabilities and 10⁻⁷ for integrated probabilities and their quantiles. The decision rules use unrounded values.

For positive integer Beta shapes, Python and Rust use the [binomial expansion of the Beta cumulative distribution](https://dlmf.nist.gov/8.17.E5) and numerical inversion. Both use [Gauss–Legendre quadrature](https://dlmf.nist.gov/3.5#v) for the arm contrast. At the default shapes the integrand is a polynomial of degree 121. A 62-node rule covers that degree. R independently uses `pbeta`, `qbeta`, `integrate` and `uniroot`. The Rust tests include a known contrast of two uniform variables, an arm reversal and an exact capacity tie. Run them with `cargo test --locked --manifest-path rust/Cargo.toml`.

The checked local tools were Python 3.10.20 and 3.12.16, R 4.5.3, Rust and Cargo 1.101.0, and maturin 1.10.2. Locked Rust dependencies are recorded in [Cargo.lock](rust/Cargo.lock). After setup, pass `--offline` to Cargo when working without a network connection.
