# Bayesian statistics sources

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026. The numerical examples are original. See the [search record](methods/search.md) for scope and access limits.

## S01 · Updating and estimation

The outcomes, cost units and capacity exercise are original. A quantile for a discrete forecast may be nonunique. [Related methods](index.html#source-1)

1. **S01.1** A conditional probability uses the size of the conditioning group in its denominator. [Johnson, Ott & Dogucu. Bayes Rules! An Introduction to Applied Bayesian Modeling](https://www.bayesrulesbook.com/chapter-2.html) (2021). Chapter 2, Bayes’ Rule. Open book.
2. **S01.2** Beta shapes update by adding successes and failures. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-3.html) (2021). Chapter 3, Beta prior and Beta–binomial posterior. Open book.
3. **S01.3** Under the same conditional observation model, sequential updating recovers the batch posterior. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-4.html) (2021). Chapter 4, balance and sequentiality. Open book.
4. **S01.4** The conjugate Gamma prior adds event counts to shape and exposure to rate. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-5.html) (2021). Chapter 5, section 5.2.4 and normal conjugacy. Open book.
5. **S01.5** Posterior summaries and predictions address different quantities. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-8.html) (2021). Chapter 8, section 8.1 and posterior prediction. Open book.
6. **S01.6** Linear penalties for over- and underestimation select a predictive quantile when the unknown is a future outcome. [Lancaster University. MATH331, Decisions](https://www.lancaster.ac.uk/~prendivs/accessible/math331/lectures.tex/Ch5.S3.html) (undated). section 5.3, asymmetric loss and fractile rule. Open course.

## S02 · Prior scale and replicated data

The atlas selects the discrepancy, tail and sample size. Surprise motivates investigation and has no universal cutoff. [Related methods](index.html#source-2)

1. **S02.1** The observation model and units matter to the interpretation of a prior. [Gelman, Simpson & Betancourt. The prior can generally only be understood in the context of the likelihood](https://arxiv.org/abs/1708.07487) (2017). arXiv 1708.07487v2, abstract. Author abstract.
2. **S02.2** Draw parameters first and replicate complete observations conditional on each draw. [Stan Development Team. Posterior and prior predictive checks](https://mc-stan.org/docs/stan-users-guide/posterior-predictive-checks.html) (2026 snapshot). Simulating from the posterior predictive distribution and prior predictive checks. User’s Guide.

## S03 · Model odds and prediction scores

Both hypotheses here have specified prior probabilities. A score for one held-out count cannot establish general superiority. [Related methods](index.html#source-3)

1. **S03.1** A Bayes factor multiplies prior model odds to produce posterior model odds. [Kass & Raftery. Bayes Factors. JASA 90, 773–795](https://sites.stat.washington.edu/courses/stat527/s14/readings/KassRaftery_jasa1995.pdf) (1995). section 2, definition and interpretation. DOI 10.1080/01621459.1995.10476572. University-hosted journal PDF.
2. **S03.2** A log score rewards probability placed on the realized outcome. [Gneiting & Raftery. Strictly Proper Scoring Rules, Prediction, and Estimation. JASA 102, 359–378](https://sites.stat.washington.edu/raftery/Research/PDF/Gneiting2007jasa.pdf) (2007). Table 1 and section 7.1, logarithmic score and Bayes factors. University-hosted journal PDF.

## S04 · Regression and links

The slope calculation fixes the intercept and noise. The binary example illustrates a different response family without fitting a new dataset. [Related methods](index.html#source-4)

1. **S04.1** For a normal observation, predicting an individual includes residual variation. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-9.html) (2021). Chapter 9, section 9.1 and prediction. Open book.
2. **S04.2** A log link sets the log of the positive conditional mean equal to the predictor. The inverse link exponentiates it. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-12.html) (2021). Chapter 12, Poisson and negative binomial regression. Open book.
3. **S04.3** A logit coefficient is on the log odds scale. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-13.html) (2021). Chapter 13, sections 13.1–13.2. Open book.
4. **S04.4** Separation can cause problems for logistic regression. A proper coefficient prior constrains large slopes. [Stan Development Team. Regression models](https://mc-stan.org/docs/stan-users-guide/regression.html) (2026 snapshot). Logistic and probit regression, separability and fixed priors. User’s Guide.

## S05 · Hierarchical pooling

The six sites and the nine-point hyperprior are original. The source uses its own examples. [Related methods](index.html#source-5)

1. **S05.1** Pooling assumptions affect predictions for groups of unequal size. [Carpenter. Hierarchical Partial Pooling for Repeated Binary Trials](https://mc-stan.org/learn-stan/case-studies/pool-binary-trials.html) (2016). Models 1–3, complete, no and partial pooling. Stan case study.

## S06 · Iterative checks

A discrepancy selected after looking at data needs a fresh check. No plot alone establishes that a model is true. [Related methods](index.html#source-6)

1. **S06.1** Visual checks inform model development at several stages. [Gabry et al. Visualization in Bayesian workflow. JRSS A 182, 389–402](https://arxiv.org/abs/1709.01449) (2019). Abstract, arXiv 1709.01449v5, DOI 10.1111/rssa.12378. Author abstract.
2. **S06.2** A report should distinguish computation, model criticism and revision. [Gelman et al. Bayesian Workflow](https://arxiv.org/abs/2011.01808) (2020). arXiv 2011.01808, abstract and workflow overview. Preprint record.

## S07 · Out-of-sample evaluation

The atlas refits each omitted site. The paper’s erratum corrects references and Pareto notation. No Pareto estimate enters these site scores. [Related methods](index.html#source-7)

1. **S07.1** Leave-one-out evaluates predictions for omitted observations. [Vehtari, Gelman & Gabry. Practical Bayesian model evaluation using leave-one-out cross-validation and WAIC. Statistics and Computing 27, 1413–1432](https://arxiv.org/abs/1507.04544) (2017). Abstract, arXiv 1507.04544v5, DOI 10.1007/s11222-016-9696-4. Author abstract.
2. **S07.2** Evaluate withheld data under a fit that excludes it. [Stan Development Team. Held-out evaluation and cross-validation](https://mc-stan.org/docs/stan-users-guide/cross-validation.html) (2026 snapshot). Evaluating posterior predictive densities and cross-validation. User’s Guide.
3. **S07.3** Unstable importance ratios can call for a direct refit. [Vehtari et al. Diagnostics for Pareto smoothed importance sampling](https://mc-stan.org/loo/reference/pareto-k-diagnostic.html) (2026 snapshot). Diagnostic thresholds and recommendations. loo documentation.
4. **S07.4** The correction distinguishes the estimated Pareto shape from its population value. [Vehtari, Gelman & Gabry. Erratum to Practical Bayesian model evaluation using leave-one-out cross-validation and WAIC. Statistics and Computing 27, 1433](https://link.springer.com/article/10.1007/s11222-016-9709-3) (2017). Figure 1 caption and panel c, and panels 5a–11a. DOI 10.1007/s11222-016-9709-3. Publisher correction.

## S08 · Monte Carlo diagnostics

These screens motivate follow-up. A small R-hat cannot rule out a shared missed mode. The saved chains come from this atlas. [Related methods](index.html#source-8)

1. **S08.1** A Markov sampler can explore its target slowly despite accepting many transitions. [Johnson, Ott & Dogucu. Bayes Rules!](https://www.bayesrulesbook.com/chapter-7.html) (2021). Chapter 7, MCMC under the hood. Open book.
2. **S08.2** Ranks and folding expose discrepancies in location and scale. [Vehtari et al. Rank-Normalization, Folding, and Localization. Bayesian Analysis 16, 667–718](https://arxiv.org/abs/1903.08008) (2021). arXiv 1903.08008v5 abstract, DOI 10.1214/20-BA1221. Author abstract.
3. **S08.3** Investigate R-hat at or above 1.01. Use precision and effective sample size in context. [Stan Development Team. How to diagnose and resolve convergence problems](https://mc-stan.org/learn-stan/diagnostics-warnings.html) (2026 snapshot). R-hat, bulk ESS and tail ESS sections. Guidance.
4. **S08.4** Report the larger split statistic on ranks and folded ranks. [Stan Development Team. posterior 1.8.1](https://mc-stan.org/posterior/reference/rhat.html) (2026 snapshot). rhat, definition and Details. Function reference.
5. **S08.5** Bulk ESS uses rank-normalized split chains. [Stan Development Team. posterior 1.8.1](https://mc-stan.org/posterior/reference/ess_bulk.html) (2026 snapshot). ess_bulk, definition. Function reference.
6. **S08.6** Tail ESS uses the smaller of the 5% and 95% quantile effective sizes. [Stan Development Team. posterior 1.8.1](https://mc-stan.org/posterior/reference/ess_tail.html) (2026 snapshot). ess_tail, definition. Function reference.
7. **S08.7** Monte Carlo error of a mean concerns the precision of computation. [Stan Development Team. posterior 1.8.1](https://mc-stan.org/posterior/reference/mcse_mean.html) (2026 snapshot). mcse_mean, description and references. Function reference.

## S09 · Sampler geometry

The eight-schools example is cited for context. The atlas runs a random walk and reports no Hamiltonian divergences. [Related methods](index.html#source-9)

1. **S09.1** Hamiltonian Monte Carlo uses trajectories through an extended state space. [Betancourt. A Conceptual Introduction to Hamiltonian Monte Carlo](https://arxiv.org/abs/1701.02434) (2017, revised 2018). arXiv 1701.02434v2, overview. Author abstract.
2. **S09.2** In a hierarchical model, a change of parameterization can improve exploration of a narrow region. [Betancourt. Diagnosing Biased Inference with Divergences](https://mc-stan.org/learn-stan/case-studies/divergences_and_bias.html) (2017). Eight Schools, centered and non-centered implementations. Stan case study.

## S10 · Simulation-based calibration

Calibration targets a joint simulation and analysis pipeline. It cannot validate the model for a particular population. [Related methods](index.html#source-10)

1. **S10.1** Repeated ranks of generating values among independent posterior draws should be discrete uniform under matched simulation and inference. [Talts et al. Validating Bayesian Inference Algorithms with Simulation-Based Calibration](https://arxiv.org/abs/1804.06788) (2018, revised 2020). arXiv 1804.06788v2, abstract. Preprint record.
2. **S10.2** Posterior dependence can distort the distribution of ranks. [Stan Development Team. Simulation-based calibration checking](https://mc-stan.org/docs/stan-users-guide/simulation-based-calibration.html) (2026 snapshot). Bayes is calibrated by construction and rank testing. User’s Guide.

## S11 · External information

The fixed discount and the equal-weight robust prior are original toy examples. No historical trial or full meta-analysis is reproduced. [Related methods](index.html#source-11)

1. **S11.1** Ibrahim and Chen describe power priors for regression. The fixed discount construction below is documented in the later methods paper. [Ibrahim & Chen. Power prior distributions for regression models. Statistical Science 15, 46–60](https://doi.org/10.1214/ss/1009212673) (2000). DOI 10.1214/ss/1009212673. Crossref title and year. Bibliographic record.
2. **S11.2** With a fixed discount, combine the powered likelihood and an initial prior before adding current data. [Ibrahim et al. The Power Prior: Theory and Applications. Statistics in Medicine 34, 3724–3749](https://pmc.ncbi.nlm.nih.gov/articles/PMC4626399/) (2015). Section 2, equations 2.1–2.2. DOI 10.1002/sim.6728. Full manuscript via PMC.
3. **S11.3** A weakly informative mixture component allows less reliance on history under conflict. [Schmidli et al. Robust meta-analytic-predictive priors in clinical trials with historical control information. Biometrics 70, 1023–1032](https://pubmed.ncbi.nlm.nih.gov/25355546/) (2014). Abstract, DOI 10.1111/biom.12242. Indexed abstract.

## S12 · Trial design and reporting

The US guidance is a nonbinding draft. The methods papers discuss design principles. The thresholds, counts and probabilities here are original fictional examples. [Related methods](index.html#source-12)

1. **S12.1** The FDA identifies this document as draft guidance for drug and biological products. [US Food and Drug Administration. Use of Bayesian Methodology in Clinical Trials of Drug and Biological Products](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/use-bayesian-methodology-clinical-trials-drug-and-biological-products) (January 2026). Status page, docket FDA-2025-D-3217. Official status.
2. **S12.2** Review the success criterion together with repeated-study properties, prior justification, estimands, missing data, computation and reporting. [US Food and Drug Administration. Draft guidance for industry](https://www.fda.gov/media/190505/download) (January 2026). Section IV.B, pp. 8–10, operating characteristics. Sections V–VIII, prior, estimand, computation and reporting. Draft for comment. Official PDF.
3. **S12.3** An interim opportunity for early success can change the probability of a false declaration at a fixed true rate. [Ryan, Brock, Gates & Slade. Do we need to adjust for interim analyses in a Bayesian adaptive trial design? BMC Medical Research Methodology 20, 150](https://link.springer.com/article/10.1186/s12874-020-01042-7) (2020). Methods and Results, case study 2, binary outcome and Fig. 3. DOI 10.1186/s12874-020-01042-7. Full text.
4. **S12.4** A design can be chosen under explicit constraints on its repeated-study behavior. [Ventz & Trippa. Bayesian designs and the control of frequentist characteristics. Biometrics](https://pubmed.ncbi.nlm.nih.gov/25196832/) (2015). Abstract, design constraints. PMID 25196832. DOI 10.1111/biom.12226. Indexed abstract.

## S13 · Fictional LUMEN-301 study

All records are synthetic. Responses overlap. The examples neither estimate real treatment effects nor compare actual medicines. File hashes are in data/inputs/aml.json. [Related methods](index.html#source-13)

1. **S13.1** Use the planned randomized arm and distinguish broad remission by day 60 from complete remission alone. [Lewis. Clinical trial data course, LUMEN-301](https://github.com/gitbenlewis/reviews/blob/d3ea05a9006b6af86080376d00d66b3ee06b35db/clinical_trial_data/src/derive.js) (2026). ADRS definition and response section of derive.js. Local course source.
2. **S13.2** The analysis flags identify day-60 endpoints. An individual assessment is a different record. [Lewis. Clinical trial data course, column guide](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADRS) (2026). ADRS, PARAMCD, ANL01FL, AVALC and ITTFL. Local data dictionary.
3. **S13.3** The parallel regression analysis reports age-adjusted odds ratios. [Lewis. Regression and statistical learning, AML case](https://github.com/gitbenlewis/reviews/blob/d3ea05a9006b6af86080376d00d66b3ee06b35db/Regression-Atlas/methods/aml.md) (2026). models.csv and response model table, RESP and CR. Local methods.
