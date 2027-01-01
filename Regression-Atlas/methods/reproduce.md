# Reproduce the worked analyses

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Selected methods review · Evidence through 29 December 2026

Use a clean copy of the evidence download, from the directory that contains analysis/ and data/. The reader, printable guide and exercises are separate. The supplied results run offline. A complete model refit needs the statistical runtimes below and internet access to acquire the public voice file. The bike table is included. Read [the evaluation choices](tasks.md) and [the dictionary](../data/dictionary.md) before refitting.

## Checked runtimes

Python 3.10.20 with NumPy 2.2.6, pandas 2.3.3, SciPy 1.15.2, scikit-learn 1.7.2, statsmodels 0.14.6 and certifi. R 4.5.3 with survival 3.8-6, jsonlite 2.0.0 and the datasets package. The linked web manuals may track a newer version. Reproduction uses the versions listed here. No package installation or patient-data upload is part of these scripts.

## Rerun in order

1. Keep a copy of the delivered predictions for comparison. Use the Python environment above and make Rscript available on PATH. Use single-threaded numerical libraries to reduce platform-dependent variation.
2. Run the commands below from the unzipped evidence directory. Use the default local .cache for temporary source tables or set REGRESSION_CACHE to a separate private directory for this run. Only prepare.py fetches source files. Supply --refresh to obtain a fresh copy of both UCI files. Verify snapshot identifiers after refreshing.
3. Compare the refitted coefficients, folds and losses to the packaged files before rounding. For comparisons on another platform allow small floating-point differences. Avoid comparing arbitrary PCA signs. Inspect any optimizer warning or change of selected model before using the results.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python3 -B analysis/prepare.py
python3 -B analysis/linear.py
python3 -B analysis/glm.py
python3 -B analysis/simulate.py
python3 -B analysis/features.py
python3 -B analysis/mixed.py
Rscript --vanilla analysis/survival.R
python3 -B analysis/evaluate.py
python3 -B analysis/forecast.py
python3 -B analysis/aml.py
```

## What each run checks

1. Forecasting uses the saved development specification in selection.json. The default rerun verifies the choice on the development portion before assessing it. The original selection-only command was `python3 -B analysis/forecast.py --select`. It writes the lock and exits before final assessment. It is unnecessary for a normal reproduction. Inspecting public final scores and selecting again would make that selection exploratory.
2. The standardized ridge penalty in the demand and voice analyses uses the library objective RSS + alpha × squared slope norm. The teaching path instead specifies RSS/(2n) + λ[(1−a)‖β‖²/2 + a‖β‖₁]. Set Ridge alpha to nλ for a = 0 and ElasticNet alpha to λ with l1_ratio = a otherwise. Never penalize the intercept. Coefficients and the local smoother trace use a full demonstration fit. Validation loss and active frequencies use five separate training fits. The trace includes an intercept and the squared singular values of the active standardized design, each divided by itself plus nλ(1−a). Active means absolute coefficient greater than 10⁻⁷. The largest λ within one estimated SE of minimum MSE is a heuristic, with sample SD of the five losses divided by √5.
3. The simulation uses fixed equally spaced training locations, a Legendre polynomial basis, common noise within each sample size, and independent test responses at 41 x values. Average squared bias and the empirical prediction variance with divisor 320 over this same grid. Compare the sum including known noise with direct squared errors. Simulation SE groups fresh outcomes by training draw. Check the gap to the decomposition using its own paired SE. The cover highlights the first fresh response for x = 0.6 at n = 20 and noise SD 0.8. For PCR and PLS, preserve centering without standardizing. The two signal-axis scenarios have separate noise draws. Compare methods within each scenario.
4. Mixed models use Gaussian ML to compare fixed time specifications and REML for the curved variance example. The random intercept and slope may covary. The pooled ML AIC includes the residual variance parameter. Growth predictions for new chicks omit group deviations. The voice task uses one fixed ridge fit per training partition. The separate visits exercise conditions on known Gaussian parameters.
5. The survival script fits R models and writes intermediate estimates into the cache. Python independently fits PHReg with Efron ties, checks standard errors, fold coefficients and training hazards, then computes within-fold discrimination, horizon scores and calibration. Read the dictionary for weight and tie conventions. The original nonproportional simulation uses an exponential control hazard of 0.10 per month, a changing hazard ratio at four months and uniform censoring from months 8 to 24.
6. The synthetic prediction search tests more and more independent noise columns against the same 20 validation outcomes. Each winner is scored against another 80 outcomes. The interval experiment consists of a repeated Gaussian regression and a separate split conformal example with two noise levels and a changing mixture. None of these are new observations from the public studies.

7. The fictional LUMEN-301 case runs offline. The [four-language walkthrough](aml.md) covers Rust 1.101.0, a Python standard-library bridge, and independent Python and R fits. Rust needs no third-party crates for this case. The default Python analysis also estimates the participant-level mixed model and saves scores and checked survival curves. To refresh the four projected tables in a full repository checkout, run `python3 -B analysis/aml.py --source ../clinical_trial_data/data/adam` from the atlas root. The source is read only. The frozen projections in the download are sufficient for reproduction.

Analysis scripts overwrite only their generated data files and caches in the reproduction directory. The evidence archive contains the source records used by the reader, including references for each topic. The smaller exercise archive is independent of these refits.
