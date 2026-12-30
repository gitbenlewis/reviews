# Markov chain agreement and simulation-based calibration

Both comparisons use simulated draws. The first experiment holds the observations fixed. The second repeatedly generates a new parameter and new observations. They answer different questions.

## Reproduce the record

From the atlas directory, run these commands in order. The first regenerates only `data/diagnostics.json`. The second checks the saved numbers without invoking the generator. The last two check reproducibility and edge cases.

```sh
python3 -B analysis/diagnostics.py
Rscript --vanilla analysis/verify_diagnostics.R
python3 -B analysis/diagnostics.py --check
python3 -B -m unittest discover -s tests -p 'test_diagnostics.py'
```

The reference environment uses Python 3.10, NumPy 2.2.6, SciPy 1.15.2, R 4.5.3 and jsonlite 2.0.0. The independent calculation uses R's statistical functions and jsonlite for input. Neither implementation requires a sampling package. Exact reproduction of the random stream and floating-point serialization assumes the reference environment.

## Freeze the experiment

1. Start from Beta(2, 2). Three successes and two failures give Beta(5, 4). The mean is 5/9, the variance is 2/81 and the probability above one half is 163/256. Compare this target with a grid of 200 equal-width cells using the normalized density at each midpoint. The continuous interval contains the central 90% of the target distribution.
2. Use NumPy PCG64 with one seed per chain. In order, the four independent samples use seeds 9101–9104, the larger-step chains use 9201–9204, and the smaller-step chains use 9301–9304. Each chain contributes 1,024 retained values. Independent sampling needs no starting point, proposal, acceptance fraction or warmup. Its inapplicable scalar fields are null.
3. Start each set of four Metropolis chains at 0.15, 0.40, 0.70 and 0.95. Use fixed Gaussian proposal standard deviations 0.30 and 0.001. Discard 256 transitions in each chain and retain every subsequent state, including repeated states. Neither run adapts the proposal. Starts are at iteration 0. Warmup states cover iterations 1–256. The shared `index` vector records the original iteration of each retained draw within a run.
4. For calibration use PCG64 seed 9401, 2,000 independent studies and 99 independent posterior draws per study. Fix the seed and settings before comparing results. Keep every study in the histogram.

## Checks fixed before comparison

1. For the same saved draws, require exact count and rank-bin agreement. Use absolute tolerances of 10⁻¹⁰ for probabilities, means, standard deviations, autocorrelations, R-hat and Monte Carlo standard errors. Allow 10⁻⁷ for effective sample sizes (ESS) in draw units. R checks the exact posterior by integration and independently checks the same finite grid. The deliberately coarse grid has approximation error. Repeat with 2,000 and 4,000 cells and require both refined estimates to agree with the target within 10⁻⁷.
2. For independent sampling compare the simulated mean with the target using the target standard deviation divided by the square root of the draw count. For the larger-step sampler use its estimated Monte Carlo standard error (MCSE). Investigate differences greater than five corresponding standard errors. Require the smaller-step run to trigger an actual diagnostic warning even if the pooled mean is close.
3. Check calibration against an independent integration of the rank distribution for each algorithm. Require each observed bin count and each mean rank to be within five marginal standard deviations of its own reference. These are broad reproduction checks for this seeded demonstration. They do not constitute a test at a specified familywise significance level.

## Read two chains before averaging four

For the tiny steps, chain 1 averaged 0.127 and chain 4 averaged 0.922. Both accepted over 98% of their proposals. Pooling all four gives 0.541, close enough to 5/9 to conceal a serious problem. A proposal can be easy to accept because it leaves the current state almost unchanged. Withhold this run. Increase the proposal scale, inspect the new traces and compare to the exact answer again.

The likelihood and prior give a density proportional to p⁴(1 − p)³. At each step add a normal increment to p. An out-of-range proposal leaves p unchanged. For an interior proposal q, the symmetric proposal density cancels. Accept with probability min(1, q⁴(1 − q)³ / [p⁴(1 − p)³]). The implementation compares logarithms and counts only acceptances after warmup. Each stream generates all increments first and then one uniform variate per transition. A rejected proposal consumes its uniform variate. See [Bayes Rules!, chapter 7, especially section 7.5](https://www.bayesrulesbook.com/chapter-7.html).

| Retained draws | Mean | P(p > 0.5) | Rank R-hat | Folded R-hat | Bulk ESS | Tail ESS | Mean ESS | MCSE of mean |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Independent | 0.55447 | 0.64136 | 1.00018 | 1.00091 | 4090.36 | 3988.29 | 4096.03 | 0.00242 |
| Larger steps | 0.55889 | 0.63574 | 1.00027 | 0.99968 | 928.00 | 1023.58 | 933.63 | 0.00517 |
| Tiny steps, withhold | 0.54128 | 0.50000 | 3.45986 | 2.57948 | 4.44 | 11.60 | 4.03 | 0.14937 |

All estimates use the unrounded values in the record. The final row's MCSE is a warning about the calculation. Persistent separation undermines the assumptions needed to use that number as an uncertainty statement. These are independent Beta samples and random-walk simulations. They produce no Hamiltonian divergence counts.

### How to reproduce each column

1. **Trace and rank plots.** Keep the original iteration order. Pool all 4,096 retained states and rank them from 1, assigning the average rank to ties. Count each chain's ranks in 16 intervals (0, 256], (256, 512], …, (3840, 4096]. A well-mixed chain should visit low and high ranks. The autocorrelation plot uses each unsplit chain's own mean and a common divisor of 1,024 at every lag. Divide each lag covariance by the variance at lag zero. Lags 0 through 40 are displayed. The ESS calculation uses longer lags when indicated.
2. **Split and fold.** Split each retained chain into equal halves. When supplied an odd length the helper drops the middle draw. For the pooled S draws, replace each midrank r by the standard normal quantile at (r − 3/8)/(S + 1/4). Let W be the average of the split chains' sample variances and B be their length n times the sample variance of their means. Compute V = (1 − 1/n)W + B/n and R-hat = √(V/W). Repeat from the absolute distances to the pooled median, ranking those distances afresh. Folding makes scale differences visible even when locations agree. Take the larger R-hat. See [Vehtari and colleagues, 2021](https://arxiv.org/abs/1903.08008) and the [posterior R-hat definition](https://mc-stan.org/posterior/reference/rhat.html).
3. **Effective draws.** For each transformation, recompute W and V. At lag k > 0 use ρₖ = 1 − (W − Cₖ)/V, where Cₖ averages within-chain lag covariances, each divided by n. Set ρ₀ = 1. Form pairs ρ₀ + ρ₁, ρ₂ + ρ₃, and so on. Stop before the first nonpositive pair or at the finite-lag limit. Replace retained pairs by their running minima. Twice their sum minus one, with the terminal even-lag correction, estimates the integrated autocorrelation time. Divide S by this estimate. The finite-sample estimate can slightly exceed S. The correction and lower bound 1/log₁₀(S) on the time follow [posterior 1.8.1, convergence.R, lines 704–765](https://github.com/stan-dev/posterior/blob/v1.8.1/R/convergence.R#L704-L765). See also the [Stan reference manual on effective sample size](https://mc-stan.org/docs/reference-manual/analysis.html).
4. **Choose the quantity.** [Bulk ESS](https://mc-stan.org/posterior/reference/ess_bulk.html) uses the normal scores. For [tail ESS](https://mc-stan.org/posterior/reference/ess_tail.html) compute ESS on the indicators at or below the 5th percentile and at or above the 95th percentile and take the smaller value. Percentiles use linear interpolation, R type 7. A split chain can contribute a constant tail indicator when it never visits that tail. The raw mean uses ESS computed directly on the probability draws. [MCSE of the mean](https://mc-stan.org/posterior/reference/mcse_mean.html) divides their pooled sample standard deviation by the square root of this last ESS. It measures simulation precision. The posterior standard deviation describes uncertainty about p.
5. **Act on warnings.** Following [Stan's convergence guidance](https://mc-stan.org/learn-stan/diagnostics-warnings.html), investigate R-hat ≥ 1.01 and low bulk ESS. The lab uses 100 effective draws per original chain as a caution threshold for both bulk and tail ESS. This threshold is a teaching rule. Required precision depends on the reported quantity. The helper also flags missing diagnostics and withholds numerical diagnostics for nonfinite values, fewer than two chains, fewer than twelve draws per chain or a constant raw half-chain. These are computational limits of this example. A clear warning panel does not prove convergence.

The Python estimate uses a zero-padded Fourier transform. The separate R implementation uses base R autocovariances, direct estimates of W and B, sequential truncation, and R's rank and quantile functions. It reads the states saved by Python. This checks the computations on the same sample. The Python tests separately replay the simulation from its seeds with an acceptance comparison on the probability scale.

## Calibration of the posterior update

Draw a fresh truth p from Beta(2, 2), then a count y from Binomial(5, p). In the correct calculation sample from Beta(2 + y, 7 − y). In the deliberate error sample from Beta(2 + y, 2), omitting the failures. The two algorithms share the same truth, observations and uniform quantiles in each study. Draws within an algorithm are independent conditional on y. Each rank counts how many of the 99 sampled values lie strictly below p. Corresponding positions in `truth`, `successes` and both `ranks` arrays refer to the same study.

Under the correct model, conditional on y the generating p and the 99 independent posterior draws are exchangeable. Each rank 0 through 99 is equally likely. The ten bins cover 0–9, 10–19, …, 90–99. Under this reference a single bin has expected count 200 and standard deviation √180 ≈ 13.42. Counts across bins sum to 2,000 and therefore depend on each other. This is a different rank plot from the per-chain display above. See [Talts and colleagues, 2018](https://arxiv.org/abs/1804.06788) and the [Stan guide to simulation-based calibration](https://mc-stan.org/docs/stan-users-guide/simulation-based-calibration.html).

The correct update placed 211 studies in the first bin. Omitting failures increased this to 704. Assigning too much probability to high success rates leaves few posterior draws below the truth. When all five trials succeed, both algorithms must give exactly the same rank under the paired quantiles.

The R reference computes an expected rank law independently. At a given p and y, the rank has a binomial distribution with 99 trials and success probability F(p), the fitted posterior cumulative probability at p. Integrate the binomial bin probabilities over p given y under the correct model, then average over the six possible counts using their beta-binomial probabilities. The integrated mean ranks are 49.50000 and 24.42445. The simulated values are 49.8835 and 24.7380. The largest marginal deviations from each algorithm's own integrated bin counts were 2.385 and 1.327 standard deviations. The erroneous calculation behaves as predicted for that error.

This exercise checks a scalar Beta update across prior-generated studies. It does not validate the observation model for a real process. Correlated posterior draws can also distort the reference rank law. The calibration experiment uses fresh inverse-CDF samples, separate from all three recorded runs.
