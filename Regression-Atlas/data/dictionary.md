# Data and measurement guide

The original analysis inputs date to 29 December 2026 UTC. The linked methods and constructed comparisons were revised on 2 January 2027. Observed outcomes, simulated examples and illustrative calculations have separate provenance.

## Methods and worked comparisons

`theory.json` contains the analytical review, source records, citation keys and a method ID for each application. The ID matches one entry in `linear.json` or `validation.json`. Their figure arrays contain the displayed values. In the reader, a table below each plot gives the corresponding data. The underlying arrays and source records are included in the evidence ZIP.

1. Methods 1–3 use the daily records and the later holdout. Method 5 subtracts the selected ordinary least squares validation errors from ridge errors in the three development windows. Method 43 compares how many observed lags are available under two issue schedules. Method 50 groups paired errors by calendar month in the holdout. Its overall MAE difference weights dates equally. An equal-month summary gives shorter months more weight per day.
2. Methods 6, 7 and 12 use constructed job times. In method 11 the two arrangements use symmetric deviations of ±(1, 2, 4) or ±(1, 4, 2) minutes around means of 10, 20 and 30. The sensitivity calculation allows other allocations while holding the three pair means and total squared residuals fixed. These six jobs are distinct from the data for the interactive diagnostic plots.
3. Method 13 applies the same ridge penalty under two reference codings. Methods 19, 27 and 34 compare exposure weights, deletion of a local observation and random-effect covariance. Methods 36, 37 and 40 vary entry conventions, composition of a tied event set and the competing event fraction. Methods 41 and 46 compare averaging of predictions and losses, and count versus rate errors. These are constructed contrasts. No alternative changes the saved model fits or the primary analysis of an observed dataset.

## Daily rentals

[Hadi Fanaee-T (2013), Bike Sharing, UCI Machine Learning Repository](https://doi.org/10.24432/C5W894) · [dictionary](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The included day.csv has LF line endings in place of CRLF. Field names, values and ordering are unchanged. The splits, engineered features, predictions, scores and illustrations are atlas adaptations. The source does not endorse this analysis.

| Variable | Meaning and use |
| --- | --- |
| instant, dteday | Source row number and calendar date. The latter is the join key. The 731 consecutive dates span 1 January 2011 through 31 December 2012. |
| yr, mnth, season, weekday, holiday, workingday | Calendar codes. Use weekday indicators relative to Sunday and the holiday flag. Compute elapsed days and sine and cosine of elapsed days × 2π/365.25. |
| weathersit, temp, atemp, hum, windspeed | Observed weather category and normalized daily measurements. Excluded as unavailable at the start of the day. |
| casual, registered, cnt | Same-day components and their sum in rentals. Use cnt as outcome, never use its contemporaneous parts as predictors. Use actual earlier counts with lags 1 and 7. |
| role | Seven history days, initial fit, expanding validation windows 1–3, then final. The one-day horizon permits updating past counts between forecasts. |
| actual, seasonal, ols, ridge, boost | Count and predictions on the same date. seasonal is the count 7 days earlier. Scores use unrounded predictions. Signed error is prediction minus observation. Residuals use the opposite sign. |
| split, fold, through, lag1 | Development or final assessment, corresponding window, last training date, and preceding day's total. The calendar and predictors used have no missing values after warm-up. |

## Repeated recordings

[Athanasios Tsanas and Max Little (2009), Parkinsons Telemonitoring, UCI Machine Learning Repository](https://doi.org/10.24432/C5ZS3N) · [dictionary](https://archive.ics.uci.edu/dataset/189/parkinsons+telemonitoring) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See also [Tsanas, Little, McSharry and Ramig (2010)](https://doi.org/10.1109/TBME.2009.2036000). Derived partition numbers and aggregate scores only. No recordings, individual outcomes or identifiers are bundled. Reacquire the input with prepare.py.

The snapshot contains 5,875 complete rows across 42 people. The source subject number defines a group. Age, sex, time since enrollment, subject number and both scores stay out of the predictor matrix. We use the source's 16 acoustic measures from jitter through pitch period entropy, including shimmer, noise ratios and measures of signal dynamics. Standardize within each training partition. The target is the interpolated motor score on the Unified Parkinson's Disease Rating Scale (UPDRS) in points. Interpolation can use future examinations. These comparisons describe score estimation in these recordings.

## Repeated weights and survival

1. [ChickWeight, R datasets 4.5.3](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ChickWeight.html). See Crowder and Hand (1990), example 5.3. The 578 observed weights in grams come from 50 chicks. Divide days by seven for modeling. Chick is the group. Diet, coded 1–4, stratifies the follow-up display. It is absent from the fitted time-only trends. Retain observed visits without filling missing follow-up. Diet differences, attrition and serial correlation could affect interpretation.
2. [NCCTG lung, R survival 3.8-6](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/lung.html). See Loprinzi and colleagues (1994). Complete-case rule for time, outcome, age and recorded sex. All 228 rows qualify, with 165 deaths and 63 right-censored observations. Time is follow-up in days. Status 2 denotes death and 1 denotes censoring. Use (age in years − 60)/10 and the indicator for code 2 (female), relative to code 1 (male). No other variables enter. The illustrative association uses the dataset coding.

Use the source R installations to obtain these datasets. Their source tables are omitted from the downloads. The atlas reports fitted summaries, follow-up counts and fold labels. It makes no grant of redistribution rights for the R source tables.

## Partitions, simulations and numerical output

Row numbers start at 1 in source order. A fold identifies the rows assessed in that round. All other eligible rows train unless the design is temporal or nested. For voice, person_fold holds out entire participants and row_fold deliberately allows overlap. Growth uses whole chicks. Lung balances the event indicator. In genes.csv each outer fold contains one outer assessment set plus inner validation assignments for the outer training rows. The inner training set excludes both held-out partitions. genes.csv in predictions identifies task, outer fold, pipeline, source row, response and prediction. The leaked control uses all labels for screening and is never eligible to win. paths.csv records held-out fold IDs for regularization. search.csv gives the number of independent noise candidates, winning index and losses at each search size within a draw.

The analysis programs specify the generators and seeds. The exercise package has its own inputs and instructions. Similar exercises may use smaller teaching samples. Avoid combining rows from separate experiments.

| Record | Meaning |
| --- | --- |
| selection.json, practice.json, forecast.json | Ordered development candidates and corresponding prediction arrays in validation-date order. A specification is family, lag setting (0 calendar, 1 weekly lag added, 2 both lags added), then penalty or depth. The seasonal comparator uses the weekly lag alone. Final scores and paired intervals are separate. |
| diagnostics.json, links.json | Simulated OLS estimates and diagnostics. Bands give mean, mean SE, mean lower and upper limits, then individual lower and upper limits. Binomial calibration groups each have 10 trials and 1, 3, 7 or 9 events. Poisson exposures use positive observation times. |
| simulation.json, features.json | Repeated sampling with a known curve, standardized penalty paths, centered unscaled component fits and simulated gene screens. Curves are rounded for display. Metrics use the original values. Seed 9741 for sampling, 6509 for paths, 67 for components, 684 for screening. |
| features.json · moments | Match by rho. On all n rows, X has centered columns of mean square one and u = y − mean(y). The unpenalized intercept is mean(y). Fields gram, xy and yy give XᵀX/n, Xᵀu/n and uᵀu/n. Combine with the corresponding full-sample coef to reconstruct RSS/(2n). The train and mse fields average five separate fold fits, each with its own training-set scaling. |
| features.json · componentMoments | Match by signal axis. The intercept is the training mean of y. For the 80 training observations define X and u as the centered predictors and response in original units. Here gram, xy and yy are the raw products XᵀX, Xᵀu and uᵀu. The unscaled ridge objective adds the squared slopes to RSS. The other 80 rows give the separate test errors. |
| mixed.json, survival.json | Repeated-measure diagnostics and fold summaries. Cox coefficients in log hazard units, SE on the same scale, and two-sided Wald intervals on the ratio scale. H0 is cumulative hazard at age 60 in the reference group. Simulated time-varying contrasts use months, seed 221. |
| evaluation.json | Search over independent Gaussian predictions, seed 9104. Interval coverage and distribution shift, seed 5129. Thirty synthetic rows in chronological order across 10 groups to illustrate validation designs. |

## Snapshot identifiers

SHA-256 over the named files. R hashes refer to the CSV exports created by prepare.py. Compare any changes to the actual source dictionary and values before interpreting a rerun.

| File | SHA-256 |
| --- | --- |
| Original UCI day.csv | a6bcf826782d3c0fbfdcbeead17cd0884185a0dafe8ff10cd48a874ee7ba18be |
| Included day.csv | 537e98e2c8b8f53e3094d953f847788b1dc224764a4a1e538b3e1ec4e30dac8a |
| Original parkinsons_updrs.data | f2c7d5025dec4e92e7feae367a5f7ccf58789a10ac6b54bdf15976c599f9dd39 |
| ChickWeight export | 29fd4889f548153965380dc248123b805682860aa3c0dfdb28f96b0dc69f032c |
| Lung export | bfdc088d610b0225cb3a297da9de5701a36a912f608ea69afb52e4267be12a3d |

## Survival scoring conventions

Compare only pairs within one assessment fold. The earlier observed time must be a death and strictly earlier than the other time. Omit equal times, including death and censoring ties. Give half credit for tied risk scores. Pool concordant and comparable counts across folds. This unadjusted concordance can depend on censoring.

For horizon h, assess within each split using that training fit and its Efron cumulative baseline. Estimate the probability G of remaining uncensored by reverse Kaplan–Meier on the training rows, with deaths leaving before same-time censorings. Cases are deaths by h, weighted by 1/G(T−) just before the death. Controls have observed time later than h, weighted by 1/G(h). Earlier censoring, including a censoring at h, gives zero contribution. Divide summed weighted squared errors by the full assessment count. Compare mean predicted risk with the similarly weighted event proportion for calibration in the large. This summary can hide miscalibration within subgroups.

Cumulative/dynamic area pools weighted case–control comparisons within folds, weighting each case by 1/G(T−) and giving a tied prediction half credit. All observed controls within a fold have the same weight and contribute one each to this ranking estimand. The analysis requires follow-up and censoring support, cases and controls in every fold at both horizons. The marginal weighting assumes censoring independent of event times and risk predictors, stronger than conditional independence used for a correctly specified Cox fit. References D13–D18 give model and metric details. No late-horizon extrapolations are scored.

## Fictional AML trial

The LUMEN-301 [clinical data course](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADSL) generates fictional records. Use the default endpoint settings with a 30 June 2026 cutoff. The four snapshots in `inputs/aml/` keep selected columns from the course’s ADaM files. Dates count days since 1 January 1960. Study (STUDYID) and participant (USUBJID) identify one person. These synthetic data have no bearing on real treatments.

| File or field | Definition and use |
| --- | --- |
| ADSL | Subject-level data. AGE in years, SEX as recorded, RANDDT randomization, DTHDT death date if available. ITTFL marks randomized participants. SAFFL marks the treated safety population. TRT01P is the planned group and TRT01A is the first actual group. Blank actual group indicates no dose. Death dates can be later than cutoff. |
| ADRS | Retains RESP and CR analysis flags through trial day 60. For each PARAMCD, select ANL01FL = Y and read AVALC (Y or N). RESP includes CR, CRh and CRi. CR requires complete remission classified CR. Missing qualifying responses count as no under the course rules. A missing analysis row is an error. |
| ADTTE | One row per eligible person and parameter. OS and EFS use STARTDT = RANDDT. AVAL = ADT − STARTDT + 1 days. An event has CNSR = 0. EVNTDESC explains the event or censoring. The induction definition assigns some EFS outcomes to day 1. RFS and DOR start in selected responder populations and stay out of the two fitted survival models. |
| ADLB | All NEUT measurements. Retain ANL01FL = Y and SAFFL = Y. AVAL is the observed neutrophil count in 10⁹/L. ADT is the collection date. ADY counts relative to first dose. AVISIT and AVISITN give the nominal category and order. ABLFL marks baseline. Predose samples can occur on day 1. Follow-up includes results collected after treatment ended. |
| models.csv | Derived numeric table for both Rust programs. One row per randomized ID. Age stays in years until fitting. Experimental assignment, RESP and CR use 0/1. OS_days and EFS_days are inclusive durations. Each event indicator equals 1 − CNSR. |
| splits/aml.csv | Participant-level folds stratified by planned group with seed 301. Reuse the same assignment for all measurements. |
| predictions/aml.csv | Held-out RESP and CR probabilities and corresponding training fractions. For AUC, compare responders with nonresponders only within a fold and weight folds by eligible pair counts. |
| predictions/aml_neut.csv | Held-out fixed-effect prediction (population) and corresponding training visit mean (reference). Compute absolute error per selected measurement and per person. The latter averages within each person before averaging across people. |
| aml.json | Participant traces with dates rendered as YYYY-MM-DD, full-sample estimates, model-based Wald intervals, survival steps, event reasons, diagnostics and validation summaries. The clinical labels and IDs are simulated. |

See [the LUMEN-301 calculation](../methods/aml.md) for the two time origins, model commands, interpretation and an example of censoring at the analysis cutoff.
