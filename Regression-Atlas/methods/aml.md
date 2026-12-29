# Four ways to fit the same fictional AML case

LUMEN-301 comes from [Clinical Trial Data Fundamentals](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADSL). Every participant, laboratory result and event is synthetic. The exercise illustrates model construction and interpretation. It cannot establish a treatment effect or support a clinical decision.

## Run the comparison

Use the folder that contains `analysis/` and `data/`. In the examples download, first enter `aml/`. In the evidence download and the repository, start at the top of the atlas. Each model command below prints eight rows, one per predictor and endpoint.

1. **Standalone Rust.** Use a local Rust toolchain with Cargo. The case crate has no third-party dependencies. Cargo can run it offline.

```sh
cargo test --offline --locked --manifest-path analysis/aml_rust/Cargo.toml
cargo run --quiet --offline --locked --manifest-path analysis/aml_rust/Cargo.toml
```

2. **Python calling Rust.** Build the shared library. Python 3.10 or later needs only its standard library for this route. Use the same Cargo target directory for both commands.

```sh
cargo build --offline --locked --manifest-path analysis/aml_rust/Cargo.toml
python3 -B analysis/aml_python_rust.py
```

Python reads the CSV, orders the fields and stores each endpoint in a contiguous array of doubles. The `ctypes` bridge passes a pointer and the row count to `aml_logistic` or `aml_cox`. Rust borrows that memory for one call and returns two coefficients, their standard errors and a status code. Python calculates and prints ratios and intervals. Use `--library PATH` if you built the library in another directory. The native and hybrid routes share the fit. Their agreement checks the handoff between languages.

3. **Independent Python and R fits.** The Python script uses NumPy, SciPy, pandas, statsmodels and scikit-learn. R uses survival and jsonlite.

```sh
python3 -B analysis/aml.py --contrasts
Rscript --vanilla analysis/aml.R --contrasts
```

These scripts join the original analysis tables independently. The Python model uses GLM and PHReg. R uses glm and coxph. Run `python3 -B analysis/aml.py` without options to rebuild the compact table, validation folds, repeated-measurement model, predictions and reader data. This also calls R to check estimates, Kaplan–Meier steps and proportional hazards diagnostics. The Rust examples cover the two binary and two time-to-event fits only.

## Read a row

For RESP and CR the ratio is an odds ratio. For OS and EFS it is a hazard ratio. The coefficient is on the log scale. The standard error comes from the fitted model. Exponentiate the coefficient and the endpoints of its 95% Wald interval, β ± 1.96 SE. Age is centered at 60 and scaled in decades. The experimental indicator compares planned experimental assignment with control at the same age. The logistic fits include an intercept. Cox regression leaves the baseline hazard unspecified.

| Outcome | Population and rule | Experimental ratio | 95% interval |
|---|---|---:|---:|
| RESP | Any qualifying CR, CRh or CRi by day 60 | 1.427 | 0.640–3.183 |
| CR | Complete remission classified CR by day 60 | 1.230 | 0.582–2.599 |
| OS | Time from randomization to death | 0.716 | 0.416–1.235 |
| EFS | Course-defined failure, relapse or death | 0.720 | 0.448–1.160 |

The denominators include all randomized participants. Every displayed arm interval includes 1. A conditional odds ratio does not give a probability difference. A conditional hazard ratio compares instantaneous rates among people still at risk. It does not give a risk ratio at a specific day.

## Trace the calculation

1. In `data/inputs/aml/`, open ADSL and find LUMEN-301-016. The full extract records a death on 30 July 2026, after the 30 June cutoff. The OS record in ADTTE censors the participant on 4 June, the last known alive date. Dates in the CSV count days since 1 January 1960. Duration equals end date minus start date plus one.
2. Locate the participant in `models.csv`. The compact teaching projection has one unquoted row per ID. It keeps age, planned arm, both binary flags, follow-up days and events coded as 1 − CNSR. The 505-day OS row has event 0. Retaining the person in earlier risk sets matters.
3. In the control arm on day 118, 55 people are at risk, one dies and one is censored. The survival multiplier is 54/55. Both departures reduce the next risk set to 53. The Cox fit pools the risk sets across assigned arms and uses Efron tie handling. At a time with d events it progressively removes fractions 0/d through (d−1)/d of the tied event weights. A same-day censor stays in the denominator during that step.
4. The Rust source in `analysis/aml_rust/src/lib.rs` solves the score equations with Newton updates. Compare the logistic terms y − p and p(1 − p) with the observed covariates minus risk-set means and the weighted covariance for Cox regression. Event times are scanned explicitly to keep this small exercise legible. The solver reports failure for a singular information matrix or failure to converge. Use established statistical software for general data, inference and diagnostics.
5. To inspect a change, copy `models.csv` and vary one age. Append the copied path to the Python bridge command and pass it after `--` in the Cargo run command. Compare their outputs. Independent Python and R fits continue to read the four analysis tables. Keep modified teaching rows separate from the reference data.
