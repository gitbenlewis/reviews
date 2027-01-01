# Bayesian statistics · evidence and numerical methods

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026

This is a collection of reproducible teaching calculations. All observations are fictional. The review date is 29 December 2026. See `methods/search.md` for access limits and the distinction between the US draft and the illustrative decision rules. No clinical recommendation follows from this material.

## Reproduce the evidence archive

From the extracted archive root or chapter directory, use Python 3.10+ with NumPy and SciPy, R with jsonlite, and Node.js. Reference versions were Python 3.10.20, NumPy 2.2.6, SciPy 1.15.2, R 4.5.3, jsonlite 2.0.0 and Node.js 24.24.0. None of these tools are required to read the HTML. The four-language programs and their separate inputs are in the examples archive.

1. Run `python3 -B analysis/reference.py --check` to compare 102 numerical records, including the six whole-site refits and the two arm contrasts. To write fresh records in a working copy, omit `--check`.
2. Run `python3 -B analysis/diagnostics.py --check` to reproduce the saved streams using the reference environment. Run `Rscript --vanilla analysis/verify_diagnostics.R` to check the saved draws independently. See `methods/diagnostics.md`. The R calculations use a separate implementation of the diagnostics.
3. Run `python3 -B tests/test_models.py` and `python3 -B tests/test_diagnostics.py`. The numerical tests call the same calculator module used inside the reader. They include an independent recursion for sequence changes and a conditional covariance solution for the slope.
4. The aggregate file alone suffices for all calculations. To audit the join separately, point `python3 -B analysis/derive.py --repository /path/to/reviews --check` at a copy of the reviews repository containing the original three inputs. The command reads the inputs without altering them. Participant rows are absent from this download.

## Map the files

| Location | Meaning |
| --- | --- |
| `data/labs.json` and `data/figures.json` | Default settings, assumptions, derivations, labels and printed interpretations for each numbered lab. |
| `data/lessons.json`, `data/units.json`, `data/terms.json` | Each theme groups six methods. Three methods share an interactive analysis. Numeric identifiers preserve source mappings and reader links. |
| `data/cases.json`, `data/audit.json` | Linked case analyses, worked interpretations and an annotated counterexample. |
| `data/exercises.json` | Matched exercise IDs and results. Program sources are supplied in the examples ZIP. |
| `data/sources.json`, `tables/claims.csv` | Numbered claim links, access type, locator, year, topic range, review date and scope limits. |
| `data/inputs/aml.json` and `tables/arms.csv` | Synthetic input revision, hashes, selected count per endpoint, arm denominators and nested numerators. |
| `data/diagnostics.json` | Exact target, retained and warmup states by seed and chain, draws, rank bins, autocorrelations and calibration ranks. |
| `data/results/checkpoints.json`, `tables/checkpoints.csv` | Unrounded reference values, units, inputs and independent method for each result. |
| `src/math.js`, `analysis/` and `tests/` | No-network reader calculations, independent computations and numerical tests. |

The ZIP includes UTF-8 CSV tables and source JSON. In a CSV, fields containing multiple values use JSON notation. Table values are probability fractions unless the unit states otherwise. A percentage point equals 0.01 in a rate difference. Screen labels round only at the end. Use the analysis panel for a JSON export of an individual setting.

## Conventions fixed for the exercises

| Lab | Inputs and computation | Verification and failure mode |
| --- | --- | --- |
| 1 | Each digit of 10110 is a conditionally independent Bernoulli result given a common p. Prior shapes are half the selected concentration. Compute the Beta CDF as a binomial survival function and the central 90% bounds by bisection. | Compare every prefix and order with the beta distribution. An empty prefix has no sample fraction. For an optional simulation take 4,096 independent ratios X/(X+Y) using independent integer-shape unit-rate Gamma draws, seed 48101. |
| 2 | The population and the affected, true-flag and false-flag rates determine expected joint counts. Duplicate reports count once. Independent confirmation squares both conditional flag probabilities. | Divide affected flags by all flags. No flags means an undefined conditional probability. A zero false flag rate and positive true flag rate imply an infinite positive likelihood ratio. |
| 3 | For ten trials integrate a binomial mass against each Beta prior. The original prior tail is fixed at eight and above. Fitted intervals vary with the observed count and selected mass. | Check every model and interval against SciPy. For uniform prior and ten trials at fixed truth 0.5, 90% central intervals contain that truth for counts three through seven. |
| 4 | For a new count K use beta-binomial mass and compare with a binomial at 5/9. Enumerate expected linear cost by integer capacity. | Use the smallest minimizing capacity, grouping floating ties within 10⁻¹² cost units. The marginal likelihood comparison uses equal model odds and the count of three in five under two proper hypotheses. |
| 5 | Gamma(shape, rate), where the rate parameter is a time. The predictive mass at zero is (b/(b+h))ᵃ. Successive masses multiply by (a+k−1)h / [k(b+h)]. | Convert every time to minutes together. The count graph groups the upper tail. The exported finite mass table omits less than 10⁻¹¹ on the allowed integer windows. Positive counts at zero exposure are invalid. |
| 6 | The x and y vectors are fixed, intercept zero, noise SD one. Posterior slope precision is 10 + 1/s². The mean response variance is x² times posterior slope variance. | Use a Gaussian block covariance solve. Add one to mean variance for a future observation. The log and logit illustration uses a specified coefficient ln(2), separate from that fit. |
| 7 | Sites A–F have 2/2, 8/10, 15/25, 31/50, 3/10, 6/8. Population mean q is 1/4, 1/2 or 3/4. Concentration κ is 4, 12 or 40. Normalize log beta-binomial masses on their nine equally likely combinations. | For an omitted site, refit all weights without that site. Integrate its count probability and report the natural log. Changing its scoreable count cannot affect training. For 4,096 new sites of the omitted size, select one pair by reduced weights, draw one rate then a full count, seed 48107. |
| 8 | For sequence replication draw one p from Beta(8, 8) and then 12 bits at this p. Keep all 16,384 sequences or restrict to those with six successes. Seed 48108. | Sum the probabilities of 4,096 possible strings and compare with a rational recursion on last bit, total and switches. Distinguish conditional and unconditional tails. |
| 9 | Compare independent Beta draws and two Metropolis proposal scales. Simulation-based calibration repeats the prior and sampling model, then deliberately drops failures in a second analysis. | See `methods/diagnostics.md` for actual diagnostic definitions and numerical limits. The compact examples project uses its own documented stream to illustrate the same problem. |
| 10 | Fixed discount δ contributes 14δ successes and 6δ failures. A separate mixture starts with equal weights on Beta(15, 7) and Beta(1, 1). | Reweight by the current count mass under each component, normalizing before averaging. In both scenarios the actual current sample size is ten. |
| 11 | Evaluate threshold crossings using unrounded probabilities. At the interim absorb qualifying paths. Each future block conditional on fixed p is binomial of size ten. | Compare independent increment enumeration, exact count boundaries and sequential convolution. Generate 20,000 hypothetical studies with both increments and apply only the selected stopping rule. Seed 48111. |
| 12 | Draw independent experimental and control rates for one selected endpoint and a common prior. Difference means experimental minus control. Compute Pr(Δ > d) by integration against the experimental density and invert by bisection. | Compare with control-density adaptive integration, 96-node reversal and 16,384 independent draw pairs, seed 48112. Each posterior draw is paired with a draw from the other arm. Endpoints are separate, overlapping analyses. |

## Numerical precision

1. In small discrete problems the reader works in double precision with log beta functions, a recurrence to argument 16 followed by the Stirling expansion through degree nine in reciprocal argument, and normalized masses. Integer-shape beta cumulative probabilities use finite binomial sums. Compare independent probabilities to absolute tolerance 10⁻¹⁰. No decision boundary uses a rounded display value.
2. With these AML denominators and priors the integrand on its overlap is polynomial with degree at most 125. The reader uses 80-node Gauss–Legendre quadrature on that overlap and an arm swap for negative margins. The reference uses adaptive integration in the other order and Brent inversion at tolerance 2 × 10⁻¹². Compare within 10⁻⁷, tightening to 10⁻⁹ in the test suite. The plotted curve samples density and does not determine the reported interval or tail.
3. The browser generator uses the Mulberry32 integer mixing recurrence in `src/math.js`. It converts word x to (x + 0.5)/2³². A fixed seed per experiment gives reproducible changes and shared random numbers across settings. Monte Carlo error for a simulated frequency uses the exact event probability and the retained replication count. For a sampled mean it uses the estimated standard deviation divided by the square root of the independent sample count. The diagnostic chains have their own mean-specific effective size. The seeded teaching checks use a five-standard-error investigation threshold, allowing a single count for rare simulated decisions. It is a reproducibility check with no clinical interpretation.

## Synthetic study provenance

The fictional LUMEN-301 course uses a 30 June 2026 study cutoff. The response window here ends on day 60. Every randomized `ITTFL=Y` participant contributes under planned `TRT01P`, including participants without exposure. Key the participant and response tables on `STUDYID` and `USUBJID`. Use only `PARAMCD=RESP` and `PARAMCD=CR` rows with `ANL01FL=Y` and original `AVALC=Y` or `N`. Preserve an explicit negative course flag when no qualifying assessment exists. Never replace an absent flag with a negative response.

A broad response includes CR, CRh or CRi by day 60. Strict CR is a subset. The 120 synthetic participants matched on arm and both indicators in the separate regression projection. There were 240 selected binary rows and no missing flags, duplicate selected keys or discordant projections. The input hashes, file paths and source revision are in `data/inputs/aml.json`. Counts are observations from this version. They are not checks for dataset integrity. The analysis compares marginal response probabilities. Age-adjusted regression odds ratios have a different interpretation.

## One posterior threshold and two schedules

1. Use independent binary outcomes with fixed success probability p. Under the Beta(1, 1) prior the posterior tail after y of n equals the probability that a binomial count with n + 1 trials and probability 0.5 is at most y. The smallest y with tail at least 0.95 is eight at ten and 14 at 20. This illustration stops for success only.
2. Let X and Y be counts in two independent blocks of ten. A final-only success requires X + Y ≥ 14. With two looks a declaration occurs for X ≥ 8 or for X < 8 and X + Y ≥ 14. Under p = 0.5 all 2²⁰ ordered histories are equally likely. The early event accounts for 56 × 1,024 histories. Another 35,862 histories first qualify at 20. The expected enrollment is 20 − 10 × Pr(X ≥ 8).
3. Under Beta(5, 5), a separate prior sensitivity analysis, the corresponding tail is the probability of at most y + 4 successes in n + 9 independent trials at 0.5. The thresholds rise to 9 and 15. The test in `tests/test_models.py` independently checks both priors using beta survival probabilities and exact sequence counts.
4. The reader’s seed 48111 simulates 20,000 independent studies. For exact declaration probability q the Monte Carlo standard error on the proportion scale is √[q(1 − q)/20,000]. At the null, two looks under the original prior yield a simulation estimate of 8.77% with standard error 0.20 percentage points. This numerical uncertainty describes the simulation. The exact probability remains 8.8888%.
5. Ryan et al., [case study 2 and Fig. 3](https://link.springer.com/article/10.1186/s12874-020-01042-7), examine interim decisions in a different trial design. [Ventz and Trippa](https://pubmed.ncbi.nlm.nih.gov/25196832/) discuss constraints on operating characteristics. The examples above are original calculations. The 5% error budget is illustrative.
