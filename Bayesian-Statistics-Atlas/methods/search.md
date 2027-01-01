# Evidence register and search boundaries

This selected methods review covers sources through 29 December 2026. It does not estimate the prevalence of a method, rank treatments or claim exhaustive screening. LUMEN-301 is a fictional dataset with a separate cutoff.

## Selection and audit trail

1. Start with a question a reader can check. Prefer methods papers for definitions, open worked examples for exposition, implementation documentation for numerical conventions, and the regulator's own site for document status.
2. Resolve author manuscripts against journal records where possible. Keep the journal DOI and the accessible version together. Count a journal article and its author copy as one work. Distinguish documentation snapshots, abstracts, indexed excerpts, teaching data and full worked examples.
3. Follow the S01–S13 claim links in the reader or `data/sources.json`. Each record supplies the relevant topic range, review date and scope limit. Its numbered subrecords supply the claim, source, year, locator, access category and URL. See `tables/claims.csv` in the evidence archive for one row per claim. Some topics cite more than one source family. The calculations, diagrams and invented data belong to the atlas.
4. Keep prior sensitivity separate from choosing a prior after seeing an outcome. Distinguish time origins, fixed values, simulated draws and fictional study counts. Recheck links and the official draft status before a future release.

## Search log

The following searches and direct chapter checks occurred on 29 December 2026. Searches used the public web index, with domain restrictions where indicated. No subscription or personal health data were used.

| Query or direct check | Record and decision |
| --- | --- |
| Bayes Rules online chapters 2–5, 7–9, 12 and 13. `Bayes estimator asymmetric absolute loss quantile tau lecture notes statistics posterior quantile loss posterior mean function PDF` | S01, S04, S08. Use the online edition and Lancaster's section 5.3. Derive and enumerate the discrete capacity rule separately. |
| `site:stat.washington.edu Bayes factors Kass Raftery 1995 PDF B12` and search within the Gneiting–Raftery article for the logarithmic score | S03. The Taylor & Francis page was unavailable. Use the university journal copy and section 7.1 of the scoring paper. |
| `site:mc-stan.org posterior predictive checks hierarchical binary partial pooling prediction new site`. Direct checks of the prior context paper, Stan regression and held-out evaluation, and loo diagnostics | S02, S04–S07. Separate replication under the fitted law from a complete-site holdout. The nine-point hyperprior was constructed here. |
| `site:arxiv.org rank normalization folded split Rhat simulation based calibration Bayesian posterior`. Direct visits to the Stan warnings, posterior 1.8.1 reference pages, Eight Schools, Talts et al. and Stan calibration pages | S08–S10. Match the revised 2021 rank paper to DOI 10.1214/20-BA1221. Use rank and folded split diagnostics. The local simulation never runs a Hamiltonian sampler. |
| `"Visualization in Bayesian workflow" journal article 2019 doi correction`, `Practical Bayesian model evaluation using leave-one-out cross-validation waic journal doi published 2017 corrections`, `"Rank-Normalization, Folding" correction 2021 Bayesian Analysis errata Vehtari doi` | S06–S08. Match the arXiv records to the journal DOIs. A later Crossref check found the S07.4 correction. The figure labels and references do not affect the six exact refits. |
| `site:crossref.org Ibrahim Chen power prior regression models 2000 historical data`, `Ibrahim Chen Power prior regression models 2000 1214 1009212673 Section 2.1 construction likelihood density fixed` and `site:pubmed.ncbi.nlm.nih.gov Schmidli robust meta analytic predictive prior historical controls 2014 mixture` | S11. Crossref results alone did not resolve the publication. Distinguish the Statistical Science article from a different article on generalized linear models. A publisher route and direct NCBI access encountered access limits. A later check matched the 2000 bibliographic record, retrieved the 2015 manuscript via NCBI EFetch and verified the indexed abstract of Schmidli et al. Do not attribute the atlas mixture numbers to that trial literature. |
| `site:fda.gov FDA-2025-D-3217 use Bayesian methodology drug biological products 2026 draft guidance final` plus direct [US status](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/use-bayesian-methodology-clinical-trials-drug-and-biological-products) and [guidance document](https://www.fda.gov/media/190505/download) checks at content freeze | S12. The page and document displayed January 2026 draft guidance. Sections IV–VIII cover success criteria, operating characteristics, priors, estimands, missing data, computation and reporting. No claim of endorsement or final policy. |
| Read the original course derivation, analysis tables and Regression projection. Match keys, flags and planned assignment. | S13. The input hashes and revision in `data/inputs/aml.json` refer to the original synthetic records. The two binary outcomes overlap. |

## Additional source checks on 31 December 2026

1. [Vehtari, Gelman and Gabry’s erratum](https://link.springer.com/article/10.1007/s11222-016-9709-3) corrects the corresponding author, references and figure labels for the estimated Pareto shape. See the Fig. 1 caption and panel c and panels 5a–11a. The six-site example uses direct refits, so it uses no importance weights or Pareto estimate.
2. [Ryan et al.](https://link.springer.com/article/10.1186/s12874-020-01042-7), Methods and Results for case study 2 and Fig. 3, compare repeated decisions for a binary endpoint. Their design differs from the single-arm example in this review. [Ventz and Trippa](https://pubmed.ncbi.nlm.nih.gov/25196832/) discuss designing under explicit constraints. Only their abstract was consulted. The January 2026 US document was still identified as a draft. Its §IV.B starts on numbered page 8. No numerical threshold here represents a regulatory recommendation.
3. The S11 comparison uses Ibrahim et al., [equations 2.1–2.2](https://pmc.ncbi.nlm.nih.gov/articles/PMC4626399/), and the [Schmidli et al. abstract](https://pubmed.ncbi.nlm.nih.gov/25355546/). Publisher and landing-page access varied. Full text was available for Ibrahim et al. through NCBI. The abstract supports the principle of robust mixtures. The atlas weights and counts are illustrative.

## Reuse

The guide links the claims to their sources and the exact numerical rows to the same exercises as the reader. The evidence archive contains bibliographic records, original teaching text, numerical results and program files. It excludes publisher PDFs, textbook reproductions and participant-level tables. A reader can check the synthetic aggregates without downloading real-world records.
