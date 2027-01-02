# Sources and reading guide

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Selected methods review · Evidence through 29 December 2026

This selective review covers methods and evidence through 29 December 2026. The theory and worked comparisons were revised on 2 January 2027. It combines papers, books, data dictionaries and software manuals with original examples. The calculations in this atlas are reproducible demonstrations. They are separate from results reported by the authors of the cited studies.

[Search all 134 sources](index.html#library/sources) · [References 1–100](output/pdf/Regression-reference-guide.pdf#page=100) · [Methods papers 101–134](output/pdf/Regression-reference-guide.pdf#page=181) · [Data definitions](data/dictionary.md) · [Analysis instructions](methods/reproduce.md)

## Trace a claim

1. Open a method or interactive analysis and expand its sources. Each item records the author, year or software version, destination and relevant passage or function. The guide uses the same numbering. The 155 citation records are in [data and model references](data/sources.json), [linear models and related methods](data/linear.json), [model evaluation and validation](data/validation.json) and [theory and methods papers](data/theory.json). The reader groups records by URL, retaining each location.
2. For a reported number, inspect the associated input, assignment, saved prediction or result identified in the [dictionary](data/dictionary.md). Use the [evidence download](output/data/Regression-evidence.zip) to rerun a fit. The [examples download](output/data/Regression-examples.zip) includes smaller, distinct input tables.
3. For the fictional trial, follow the [model walkthrough](methods/aml.md) from the original participant fields to the numeric design matrix. The two Rust routes share one implementation. The Python statistical models and R models provide separate checks.

## Observed and simulated data

| Study | Source | How the atlas uses it |
| --- | --- | --- |
| Bike rentals | [Fanaee-T, UCI Bike Sharing](https://doi.org/10.24432/C5W894) | Same-day leakage, time-ordered forecasts, paired errors and calendar subgroups. |
| Repeated voice measurements | [Tsanas and Little, UCI Parkinsons Telemonitoring](https://doi.org/10.24432/C5ZS3N) | Compare record-level splits with complete participant holdouts. The outcome is interpolated. |
| Growth | [R datasets, ChickWeight](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ChickWeight.html) | Compare fixed trends, random intercepts and varying slopes using repeated weights. |
| Historical survival | [R survival, NCCTG lung](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/lung.html) | Recode death, fit Cox models and assess prediction at supported horizons. |
| Fictional AML | [Clinical Trial Data Fundamentals](../clinical_trial_data/README.md) and [course endpoint rules](../clinical_trial_data/src/engine.js) | Preserve the course’s 30 June 2026 cutoff. Distinguish planned from first actual treatment. Cross-check ADaM joins, visits and time origins. |

The two UCI datasets are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas normalizes line endings in the daily rental table and derives features, partitions, summaries, fits and plots. The voice source and both R data tables can be reacquired with [prepare.py](analysis/prepare.py). Their raw records are excluded from the downloads. Controlled experiments and the cover use generated data. Seeds, transformations and validation targets appear in [the evaluation plan](methods/tasks.md) and the analysis programs.

## Theory and calculations

Each numbered link beside a derivation leads to the cited paper, preprint or technical reference. The matching source entry gives the relevant section or equation where available. The algebraic comparisons and constructed data are illustrations in this atlas. The cited authors did not report these numerical examples.

For example, [White](https://doi.org/10.2307/1912934) develops heteroskedasticity-consistent covariance estimation. [MacKinnon and White](https://doi.org/10.1016/0304-4076%2885%2990158-7) examine finite-sample variants. The displayed HC3 estimator uses the [statsmodels definition](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.HC3_se.html). The [two residual allocations](index.html#lesson/11?section=case) are constructed here.

## Suggested reading by decision

1. **Choose a model and scale.** [An Introduction to Statistical Learning](https://www.statlearning.com/) develops the connection between model flexibility, error and selection. Compare [influence statistics](https://www.statsmodels.org/stable/generated/statsmodels.stats.outliers_influence.OLSInfluence.html) with [generalized linear models](https://www.statsmodels.org/stable/glm.html) before choosing a response family and link.
2. **Regularize or compress.** Read the objectives in [Ridge](https://scikit-learn.org/1.7/modules/generated/sklearn.linear_model.Ridge.html) and [ElasticNet](https://scikit-learn.org/1.7/modules/generated/sklearn.linear_model.ElasticNet.html). The [PCR and PLS comparison](https://scikit-learn.org/1.7/auto_examples/cross_decomposition/plot_pcr_vs_pls.html) motivates the signal-direction exercise. [Ambroise and McLachlan](https://pmc.ncbi.nlm.nih.gov/articles/PMC124442/) motivate the deliberately leaky feature screen.
3. **Decide who is new.** Use the [mixed model specification](https://www.statsmodels.org/stable/mixed_linear.html) and [Bates and colleagues](https://www.jstatsoft.org/article/view/v067i01) to inspect variance components and restricted likelihood. Compare [grouped validation](https://scikit-learn.org/1.7/modules/cross_validation.html) and [time series cross-validation](https://otexts.com/fpp3/tscv.html).
4. **Analyze event times.** See [Cox’s original paper](https://academic.oup.com/jrsssb/article/34/2/187/7027194) for the multiplicative hazard and conditional likelihood. Compare the R [Cox model](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/coxph.html) and [proportional hazards diagnostics](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/cox.zph.html) with [PHReg](https://www.statsmodels.org/stable/generated/statsmodels.duration.hazard_regression.PHReg.html). For prediction read the definitions of [censoring-adjusted Brier score](https://scikit-survival.readthedocs.io/en/stable/api/generated/sksurv.metrics.brier_score.html) and [cumulative and dynamic ROC area](https://scikit-survival.readthedocs.io/en/stable/api/generated/sksurv.metrics.cumulative_dynamic_auc.html).
5. **Assess a claim.** [Cawley and Talbot](https://www.jmlr.org/papers/v11/cawley10a.html) discuss overfitting during selection. Read [probability calibration](https://scikit-learn.org/1.7/modules/calibration.html), [conformal prediction](https://arxiv.org/abs/2107.07511) and [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) alongside the final report exercise.

[Varma and Simon](https://pmc.ncbi.nlm.nih.gov/articles/PMC1397873/) studied nested validation in simulations. The numerical examples in this review are original analyses. [Fixed-length block resampling](https://stat.ethz.ch/R-manual/R-devel/library/boot/html/tsboot.html) describes the method used for the forecast uncertainty display. The calculation in `analysis/forecast.py` samples overlapping seven-day blocks without wrapping around year end.

External URLs need an internet connection. Online manuals can change. For numerical reproduction, use the versions listed in the [runtime notes](methods/reproduce.md).
