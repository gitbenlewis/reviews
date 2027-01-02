# Sources and provenance

Benjamin Lewis · Neural networks for single-cell analysis · Literature through 31 December 2026

See [access, evidence types and search scope](data/README.md) and the [analysis protocol](analysis/README.md). The [Python package inventory](data/packages.json) links each version to its distribution metadata.

## Review and analysis

**design** · [Luecken et al. · A sandbox for prediction and integration of DNA, RNA, and protein data in single cells (2021)](https://datasets-benchmarks-proceedings.neurips.cc/paper_files/paper/2021/file/158f3069a435b314a80bdcb024f8e422-Paper-round2.pdf#page=5) · Proceedings · full paper

Pages 5–7, Figures 1–2 and processing, annotation and splits. Ten donors in the study, nested site design, separate marker-informed annotation. The donor rotations here differ from the challenge.

**geo** · [NCBI GEO · GSE194122](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122) · Primary data · processed matrix inspected

Series summary, overall design and CITE-seq supplementary H5AD. The series description reports 12 healthy donors. The processed CITE-seq file is the source of the measurements, labels and donor grouping.

**samples** · [GSE194122 · sample-level records](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122&targ=gsm&form=text&view=brief) · Primary data · metadata recomputed

Sample_title and Sample_characteristics_ch1, donor id. Recount by donor ID, assay and site. Multiple samples from one person contribute dependent observations.

**terms** · [NCBI · data usage policies](https://www.ncbi.nlm.nih.gov/home/about/policies/) · Provider policy

Copyright and molecular data usage. Public access does not grant blanket redistribution rights for contributed material. The downloads contain derived summaries and code.

**tag** · [scvi-tools · 1.5.3](https://pypi.org/project/scvi-tools/1.5.3/) · Software · release record

Distribution metadata, release history, Python requirement. Release of 8 December 2026. Requires Python 3.12 or later.

**index** · [scvi-tools · model guide index](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/index.md) · Software · tagged guide

Models, tagged table of contents. The 32 entries define the scope of the model catalog. Several models use more than one fit.

**core** · [scvi.model exports](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/__init__.py) · Software · 1.5.3 source

Public imports and lazy attribute lookup. Core model classes and the optional mlxSCVI implementation. The MLX path was not exercised.

**external** · [scvi.external exports](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/__init__.py) · Software · 1.5.3 source

Public imports and __all__. External classes in this distribution. JointEmbeddingVAE is a lower-level module.

**ecosystem** · [scvi-tools · ecosystem directory](https://scvi-tools.org/ecosystem/) · Maintainer directory · accessed 1 January 2027

Individual project entries. Companion packages, pretrained models, applications and documentation tools have different roles.

**release** · [scvi-tools · release notes](https://docs.scvi-tools.org/en/1.5.3/changelog.html) · Software · release notes

1.5.0, Removed, #3786 and 1.5.2, Changed, #4077. The JAX backend was removed. The spatial models are transitioning to a companion library.

**spatial** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Software · companion API inspected

User API, models, external methods and HarremanAnalysis. Spelling and namespace of the companion implementations. This page can change independently of scvi-tools.

**hub** · [Ergen et al. · Scvi-hub (2025)](https://doi.org/10.1038/s41592-025-02799-9) · Peer-reviewed article · abstract

Abstract and repository description. Pretrained single-cell model sharing. Availability of a model does not establish query transfer performance.

**map** · [scvi-tools · ArchesMixin](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_archesmixin.py#L48-L137) · Software · 1.5.3 source

load_query_data, freeze flags. See also prepare_query_anndata at line 286. Feature alignment and parameter freezing determine the information used in query adaptation.

**model** · [scvi-tools · SCVI registration and defaults](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_scvi.py#L114-L127) · Software · 1.5.3 source

SCVI constructor and setup_anndata at line 220. Default latent dimension, hidden layer width, ZINB likelihood and observed library size.

**encoder** · [scvi-tools · VAE inference](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L359-L415) · Software · 1.5.3 source

_regular_inference. The inference network sees transformed counts. The observed depth is the log of the registered count sum.

**decoder** · [scvi-tools · VAE generative path](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L447-L551) · Software · 1.5.3 source

generative, likelihood dispatch. Decoder scale, rate and dispersion, conditional batch and NB or ZINB likelihood.

**loss** · [scvi-tools · VAE loss](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L553-L582) · Software · 1.5.3 source

loss and KL weighting. Reconstruction sums over genes. The state KL is annealed and the optional library KL is separate.

**normalize** · [scvi-tools · normalized RNA](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_rnamixin.py#L163-L251) · Software · 1.5.3 source

get_normalized_expression, library_size, n_samples and transform_batch. Choosing a reference batch changes the model condition. Unit-library expression and a noisy prediction are different targets.

**posterior** · [scvi-tools · posterior predictive samples](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_rnamixin.py#L503-L582) · Software · 1.5.3 source

posterior_predictive_sample. Replicated measurements condition on the observed expression profile used in inference.

**de** · [scvi-tools · differential expression](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_rnamixin.py#L370-L452) · Software · source inspected

differential_expression, change mode, delta and batch_correction. Model-based group effects depend on the contrast and decision region.

**scanvi** · [scvi-tools · SCANVI transfer](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_scanvi.py#L209-L300) · Software · 1.5.3 source

from_scvi_model. Reuse a fitted unsupervised model, register a label field and reserve an unlabeled category.

**predict** · [scvi-tools · scANVI classification](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_training_mixin.py#L247-L399) · Software · 1.5.3 source

predict with soft=True and use_posterior_mean=True. Soft predictions, the posterior mean option and output column names.

**protein** · [scvi-tools · totalVI output scale](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_totalvi.py#L535-L566) · Software · 1.5.3 source

get_normalized_expression. Parameter semantics at lines 403–478. Both efficiency and background are required here to put the predicted mixture mean on the measured-count scale.

**mask** · [scvi-tools · totalVI loss and masking](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_totalvae.py#L623-L705) · Software · 1.5.3 source

Batch and panel masks, protein loss and warm-up. See also lines 296–316 and 403–450. The reconstruction loss masks missing antibody panels. The decoder uses batch-specific efficiency for both rates.

**scib** · [Luecken et al. · Benchmarking atlas-level data integration (2022)](https://doi.org/10.1038/s41592-021-01336-8) · Peer-reviewed article · full text

Figure 1 and Methods, integration metrics. Sixteen methods, 13 tasks and 14 integration metrics. Batch removal and conservation measure different properties.

**silhouette** · [Rautenstrauch et al. · Shortcomings of silhouette (2026)](https://doi.org/10.1038/s41587-025-02743-4) · Peer-reviewed article · full text

Figures 1 and 2a–b, NeurIPS four-batch illustration. Cluster geometry and the nearest competing cluster can mask technical variation at a higher level of the design.

**replication** · [Squair et al. · Confronting false discoveries in single-cell differential expression (2021)](https://doi.org/10.1038/s41467-021-25960-2) · Peer-reviewed article · full text

Figures 1, 3 and 4. Evaluation using external comparisons and simulations shows why biological replication matters for expression contrasts.

**vae** · [Lopez et al. · Deep generative modeling for single-cell transcriptomics (2018)](https://doi.org/10.1038/s41592-018-0229-2) · Peer-reviewed article · full text

Figure 1 and Online Methods, the scVI probabilistic model. Original latent depth and cell state model. The implementation in this review conditions on observed depth.

**zero** · [Svensson · Droplet scRNA-seq is not zero-inflated (2020)](https://doi.org/10.1038/s41587-019-0379-5) · Peer-reviewed report · primary text and figures

Table 1 and Figure 1a–e, cell-free RNA controls. Sampling zeros in controls and the distinction between technical zeros and heterogeneous cell states.

**count** · [Choi et al. · Bayesian model selection for zero inflation (2020)](https://doi.org/10.1186/s13059-020-02103-2) · Peer-reviewed article · full text

Mouse heart analysis, model comparison with cell-type covariates. Heterogeneous populations can produce excess zeros. The statistical interpretation changes after conditioning.

**corr** · [Choi et al. · Publisher correction (2020)](https://doi.org/10.1186/s13059-020-02182-1) · Publisher correction

Correction notice. Restoration of the Background section in the online version.

**matrix** · [Gayoso et al. · A Python library for probabilistic analysis of single-cell omics data (2022)](https://doi.org/10.1038/s41587-021-01206-w) · Peer-reviewed article · abstract

Abstract, library structure and model interfaces. The software framework exposes multiple probabilistic models through related interfaces. The tagged source defines current behavior.

**dense** · [scvi-tools · Hidden-layer path](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/nn/_base_components.py#L76-L141) · Software · 1.5.3 source

FCLayers constructor and layer assembly. The linear layer precedes optional normalization, the activation and dropout.

**configuration** · [scvi-tools · Encoder and decoder settings](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L146-L286) · Software · 1.5.3 source

VAE constructor, encoder covariates and decoder activation. The module selects separate normalization paths and changes the decoder activation when using an external size factor.

**registration** · [scvi-tools · Registered measurements](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_scvi.py#L220-L258) · Software · 1.5.3 source

SCVI.setup_anndata and AnnDataManager.register_fields. Registry fields connect count, batch, label, size factor and covariate arrays to the data manager.

**latent** · [scvi-tools · Latent representations](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_vaemixin.py#L290-L367) · Software · 1.5.3 source

VAEMixin.get_latent_representation. The trained feature order is required. The mean and a latent sample are different outputs.

**opt** · [scvi-tools · Optimization](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/train/_trainingplans.py#L168-L221) · Software · 1.5.3 source

TrainingPlan defaults. See also training_step, lines 458–486, and the adversarial plan, lines 675–693. The default optimizer is Adam. The training plan handles the KL schedule and can add a discriminator.

**pyro** · [scvi-tools · Probabilistic programs](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/train/_trainingplans.py#L1450-L1536) · Software · 1.5.3 source

PyroTrainingPlan, optimizer, model and guide. Pyro stochastic variational inference uses separate model and guide callables.

**diff** · [scvi-tools · Directional change probabilities](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_differential.py#L282-L368) · Software · 1.5.3 source

DifferentialComputation.get_bayes_factors, including the test_mode default at line 83. The change calculation distinguishes the larger directional tail from the sum of both tails.

**mlx** · [scvi-tools · Optional MLX implementation](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_mlxscvi.py#L30-L144) · Software · 1.5.3 source

mlxSCVI initializer, registration and latent API. The loss is in module/_mlxvae.py, lines 359–381. The MLX implementation exposes NB and Poisson likelihoods. It has a distinct training mixin.

**hlca** · [Sikkema et al. · Integrated human lung cell atlas (2023)](https://doi.org/10.1038/s41591-023-02327-2) · Peer-reviewed article · full text

Results, text introducing Fig. 3a, HLCA core. The paper gives 584,444 cells from 107 individuals across 14 datasets. The number differs from the later scANVI companion file.

**lungcard** · [scvi-tools · Human Lung Cell Atlas scANVI card](https://huggingface.co/scvi-tools/human-lung-cell-atlas-scanvi/blob/6978d287b08ac777ca7c015e5220f2feec29ad0a/README.md) · Model card · revision dated 1 March 2026

Revision 6978d287, metadata, Metrics and Model Properties. The card records scvi-tools 1.4.2, NB RNA, 30 latent dimensions, 2,000 variables and 584,944 cells. The minification flag disagrees with the attached H5AD. The card lists CC BY 4.0.

**lungfile** · [scvi-tools · HLCA scANVI companion AnnData](https://huggingface.co/scvi-tools/human-lung-cell-atlas-scanvi/blob/6978d287b08ac777ca7c015e5220f2feec29ad0a/adata.h5ad) · Model data · selective HDF5 read on 2 January 2027

X/data, X shape, var/_index, obs categories, obsm and uns. The file contains 584,944 rows, 2,000 unique Ensembl IDs, posterior location and variance matrices, no stored X entries and no layers. Only the feature dictionary and file structure were used.

**pad** · [scvi-tools · feature matching for a query](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_archesmixin.py#L488-L539) · Software · scvi-tools 1.5.3

_archesmixin.py, MIN_VAR_NAME_RATIO at line 40 and query alignment at lines 488–539. No overlap stops the operation. Positive overlap below 80% produces a warning. Missing columns are zero-padded and sorted. The threshold is a software rule and cannot establish biological suitability.

**minify** · [scvi-tools · posterior storage](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_base_model.py#L1777-L1816) · Software · scvi-tools 1.5.3

minify_adata, minified_data_type, lines 1777–1816. Posterior parameters can be retained with or without observed counts. Reading the storage type matters before attempting new encoder inference.

## scVI

**scvi-1** · [Lopez et al. (2018) · Deep generative modeling for single-cell transcriptomics](https://doi.org/10.1038/s41592-018-0229-2) · Peer-reviewed article · full text

Online Methods, The scVI probabilistic model and Fast inference via stochastic optimization. The paper models depth as latent and separates transcript proportions from the zero mechanism.

**scvi-2** · [scvi-tools 1.5.3 · SCVI constructor](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_scvi.py#L114-L136) · Software · tagged source

SCVI.__init__. The class defaults to observed depth and accepts the likelihood name 'nb'.

**scvi-3** · [scvi-tools 1.5.3 · VAE inference and likelihood](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L362-L600) · Software · tagged source

_regular_inference, generative and loss. Count totals, log1p encoding, batch substitution and the count and divergence terms.

**scvi-4** · [scvi-tools 1.5.3 · RNA normalization](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_rnamixin.py#L163-L330) · Software · tagged source

RNASeqMixin.get_normalized_expression, arguments and choice of scale versus mu. The numeric library size scales the decoded fractions and n_samples controls Monte Carlo replication.

**scvi-5** · [scvi-tools 1.5.3 · scVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scvi.md?plain=1#L130-L183) · Software · tagged guide

Dimensionality reduction, Normalization and Data simulation. Latent means, normalized expression and posterior predictive sampling target different quantities.

## LDVAE

**linearscvi-1** · [Svensson et al. (2020) · Interpretable factor models of single-cell RNA-seq via variational autoencoders](https://doi.org/10.1093/bioinformatics/btaa169) · Peer-reviewed article · full text

Sections 2–3 and Fig. 1a–c, Pijuan-Sala mouse gastrulation data. The authors compare four linear variants with a nonlinear VAE after 100 epochs and interpret paired loadings. The comparison concerns reconstruction.

**linearscvi-2** · [scvi-tools 1.5.3 · LinearSCVI constructor and loadings](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_linear_scvi.py#L91-L159) · Software · tagged source

__init__ and get_loadings. The constructor initializes depth priors and the public table indexes rows by gene.

**linearscvi-3** · [scvi-tools 1.5.3 · Linear decoder](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/nn/_base_components.py#L476-L528) · Software · tagged source

LinearDecoderSCVI.forward. The softmax follows the linear predictor. A log ratio cancels its common normalizer.

**linearscvi-4** · [scvi-tools 1.5.3 · Effective factor weights](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L846-L895) · Software · tagged source

LDVAE.__init__ and get_loadings. The extracted slopes include the learned normalization scale and omit batch indicators.

## AUTOZI

**autozi-1** · [Clivio et al. (2019) · Detecting Zero-Inflated Genes in Single-Cell Transcriptomics Data](https://doi.org/10.1101/794875) · Preprint · full text

Sections 1–3, bioRxiv version 3, 29 November 2019. The authors define δ as the weight on the ungated component and specify a posterior decision rule under asymmetric costs.

**autozi-2** · [Choi et al. (2020) · Biological origins of zero inflation](https://doi.org/10.1186/s13059-020-02103-2) · Peer-reviewed article · corrected full text

Table 2a–c and Fig. 3, mouse ventricular non-myocytes. Of 76 initial calls in 10,519 cells, 72 lost support, three persisted and one fit failed. Three additional genes gained support. These results concern scRATE.

**autozi-3** · [Choi et al. (2020) · Publisher correction](https://doi.org/10.1186/s13059-020-02182-1) · Publisher correction · full text

Correction notice, 3 November 2020. The publisher restored the missing Background section in HTML. The notice reports no change to Table 2.

**autozi-4** · [scvi-tools 1.5.3 · AUTOZI likelihood](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_autozivae.py#L265-L412) · Software · tagged source

rescale_dropout, get_reconstruction_loss and loss. The NB term receives weight δ and the ZINB term receives 1 − δ. The global penalty concerns the beta posterior.

**autozi-5** · [scvi-tools 1.5.3 · AUTOZI public interface](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_autozi.py#L105-L163) · Software · tagged source

AUTOZI.__init__ and get_alphas_betas. This release uses the plural method name and sets the two prior shapes and gate floor.

**autozi-6** · [scvi-tools 1.5.3 · AUTOZI posterior fields](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_autozivae.py#L146-L161) · Software · tagged source

AutoZIVAE.get_alphas_betas. The dictionary contains posterior and prior shape parameters.

**autozi-7** · [Clivio et al. · Detecting zero-inflated genes (2019)](https://mlcb.github.io/mlcb2019_proceedings/papers/paper_65.pdf#page=2) · Conference proceedings · full text

Page 2, section 3, decision costs. Equal costs specify the decision threshold. This proceedings account and the preprint describe the same study.

## Amortized LDA

**amortizedlda-1** · [Blei, Ng and Jordan (2003) · Latent Dirichlet allocation](https://www.jmlr.org/papers/volume3/blei03a/blei03a.pdf#page=4) · Peer-reviewed article · full text

Section 3, generative process and Fig. 1. The original topic mixture models discrete observations. It supplies no evaluation of this single-cell implementation.

**amortizedlda-2** · [Srivastava and Sutton (2017) · Autoencoding variational inference for topic models](https://arxiv.org/pdf/1703.01488#page=4) · Conference paper · full text via arXiv

Sections 3.1–3.2, marginalizing assignments and approximating Dirichlet beliefs. The inference network and logistic-normal approximation have a separate methodological origin.

**amortizedlda-3** · [scvi-tools 1.5.3 · Topic probabilities and training distribution](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_amortizedlda.py#L19-L211) · Software · tagged source

CategoricalBoW.log_prob and the two forward methods, especially lines 205–210. Count weighting and a product of probability matrices define the observation term. The guide squares the encoder scale.

**amortizedlda-4** · [scvi-tools 1.5.3 · Cell-topic sampling](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_amortizedlda.py#L315-L341) · Software · tagged source

AmortizedLDAPyroModule.get_topic_distribution, lines 329–340. The summary computes softplus of twice the log scale before sampling.

**amortizedlda-5** · [scvi-tools 1.5.3 · Topic tables](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_amortizedlda.py#L135-L201) · Software · tagged source

get_feature_by_topic and get_latent_representation. The feature table transposes the internal topic matrix. Both methods default to 5,000 draws.

## DRVI

**drvi-1** · [Moinfar and Theis (2024, revised 2026) · Disentangling cellular heterogeneity into interpretable biological factors through structured latent representations](https://doi.org/10.1101/2024.11.06.622266) · Preprint · full text

Methods on additive decoders and on consistency and transferability, Supplementary Figs. 6–7, version 4, 8 June 2026. The revised preprint describes log-sum-exp pooling. Its comparison of four blood datasets uses annotations to choose factors before comparing gene ranks.

**drvi-2** · [scvi-tools 1.5.3 · DRVI constructor](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/drvi/_model.py#L74-L99) · Software · tagged source

DRVI.__init__. The public wrapper sets the dimensionality, split mapping, pooling rule and likelihood.

**drvi-3** · [scvi-tools 1.5.3 · DRVI split count](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/drvi/_module.py#L193-L226) · Software · tagged source

DRVIModule.__init__. An unspecified split count resolves to the latent dimension.

**drvi-4** · [scvi-tools 1.5.3 · Split decoder](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/drvi/_base_components.py#L263-L323) · Software · tagged source

DecoderDRVI._apply_split, _aggregate and forward. Each branch sees one chunk. The pooled score subtracts log of the split count.

**drvi-5** · [scvi-tools 1.5.3 · DRVI count likelihoods](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/drvi/_distributions.py#L136-L174) · Software · tagged source

build_gene_likelihood. The log-softmax and log library size determine the log mean for pnb.

**drvi-6** · [scvi-tools 1.5.3 · DRVI effect scores](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/drvi/_interpretability_mixin.py#L315-L361) · Software · tagged source

get_effect_of_splits_within_distribution. The directional scores separate positive and negative activations for each one-dimensional split.

## Joint-Embedding SCVI

**jointembeddingscvi-1** · [Svensson (2026) · Improving SCVI for low-count cells through self-supervised augmentation](https://doi.org/10.64898/2026.02.11.705441) · Preprint · full text

Fig. 2 and Methods, Training SCVI with binomial thinning and Joint embedding-based self-supervised learning, version 1, 13 February 2026. The preprint evaluates simulated depth loss by thinning high-count cells. It also describes a variance penalty whose default software weight is zero.

**jointembeddingscvi-2** · [scvi-tools 1.5.3 · JointEmbeddingSCVI configuration](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/joint_embedding_scvi/_model.py#L103-L144) · Software · tagged source

_module_cls and __init__. The public wrapper uses JointEmbeddingVAE with a default minimum target of 10 molecules.

**jointembeddingscvi-3** · [scvi-tools 1.5.3 · Depth sampling and correlation](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/joint_embedding_scvi/_utils.py#L64-L151) · Software · tagged source

sample_thinning_probs and cross_correlation_loss. The sampled depth controls retention. Squared diagonal deviations and squared off-diagonal entries receive separate weights.

**jointembeddingscvi-4** · [scvi-tools 1.5.3 · Joint embedding training loss](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/joint_embedding_scvi/_module.py#L137-L206) · Software · tagged source

JointEmbeddingVAE.loss. The base loss persists during evaluation and for singleton minibatches. The two training views contribute sampled z values.

## SysVI

**sysvi-1** · [Hrovatin et al. (2025) · Integrating single-cell RNA-seq datasets with substantial batch effects](https://doi.org/10.1186/s12864-025-12126-3) · Peer-reviewed article · full text

Methods, Integration, Cycle-consistency loss and The VampPrior. The published cycle switches the decoder system before re-encoding. Learned pseudo-inputs supply prior components.

**sysvi-2** · [scvi-tools 1.5.3 · System registration](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_model.py#L199-L243) · Software · tagged source

SysVI.setup_anndata. The main batch category and remaining covariates have distinct roles. The registered layer contains transformed expression.

**sysvi-3** · [scvi-tools 1.5.3 · Prior components](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_priors.py#L144-L205) · Software · tagged source

VampPrior.get_params, log_prob and kl, lines 144–205. The code uses a coordinate-wise log-sum-exp over components and takes another square root of the encoder scale.

**sysvi-4** · [scvi-tools 1.5.3 · Cycle input](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_module.py#L179-L243) · Software · tagged source

_get_inference_cycle_input, lines 204–210 and _get_generative_input, lines 236–243. The input expression comes from px.loc, paired with cycle_batch and the original additional covariates.

**sysvi-5** · [scvi-tools 1.5.3 · Two decoder calls](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_module.py#L304-L379) · Software · tagged source

generative and forward, lines 317–325 and 364–379. px uses batch_index and px_cycle uses cycle_batch. The forward pass calls the cycle input helper.

**sysvi-6** · [scvi-tools 1.5.3 · Cycle penalty](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_module.py#L393-L514) · Software · tagged source

loss and latent_cycle_consistency, particularly lines 504–514. The implementation jointly standardizes posterior locations and sums squared coordinate differences for each cell.

**sysvi-7** · [scvi-tools · SysVI parameterization](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/sysvi/_base_components.py#L118-L132) · Software · tagged source

EncoderDecoder.forward, lines 118–132. The square root of variance is supplied as the normal scale. The prior subsequently takes another square root.

**sysvi-8** · [scvi-tools 1.5.3 · Normal scale](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/distributions/_normal.py#L33-L41) · Software · tagged source

Normal.__init__, lines 33–41. The wrapper passes scale unchanged to the underlying normal distribution.

## Decipher

**decipher-1** · [Nazaret et al. (2025) · Joint representation and visualization of derailed cell states with Decipher](https://doi.org/10.1186/s13059-025-03682-8) · Peer-reviewed article · full text

Fig. 1b, Fig. 2a–c and Methods, The generative model and Decipher’s inference. The hierarchy and simulated ordering benchmark concern state geometry. The October 2025 change history records a license correction.

**decipher-2** · [scvi-tools 1.5.3 · Decipher probability model](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/decipher/_module.py#L42-L149) · Software · tagged source

Constructor, model and guide. The code sets both dimensions, the v penalty and the opposite order of generation and inference.

**decipher-3** · [scvi-tools 1.5.3 · Display coordinates and imputation](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/decipher/_model.py#L150-L238) · Software · tagged source

get_latent_representation and compute_imputed_gene_expression. The public display uses the location of z. The imputation multiplies decoded fractions by each observed library size.

## scANVI

**scanvi-1** · [Xu et al. (2021) · Probabilistic harmonization and annotation of single-cell transcriptomics data with deep generative models](https://doi.org/10.15252/msb.20209620) · Peer-reviewed article · full text

Methods, equations 1–9 and Fig. 5a–b. The paper defines the hierarchy and evaluates annotation after joint harmonization. The PBMC target cells participate in that representation.

**scanvi-2** · [scvi-tools 1.5.3 · scANVI variational loss](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_scanvae.py#L133-L274) · Software · tagged source

SCANVAE.__init__ and loss, lines 194–224 and 262–265. The classifier weights the expanded label terms. A labeled minibatch contributes a separate classification loss.

**scanvi-3** · [scvi-tools 1.5.3 · Labeled-cell objective](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/base/_base_module.py#L545-L571) · Software · tagged source

SupervisedModuleClass.classification_loss. Cross-entropy compares classifier logits with observed integer labels.

**scanvi-4** · [scvi-tools 1.5.3 · Supervision weight](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/train/_trainingplans.py#L863-L899) · Software · tagged source

SemiSupervisedTrainingPlan.__init__. The training plan forwards classification_ratio with default 50.

**scanvi-5** · [scvi-tools 1.5.3 · Annotation categories and initialization](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_scanvi.py#L132-L298) · Software · tagged source

SCANVI.__init__ and from_scvi_model. The unlabeled value is reserved and the pretrained weights load into compatible parts of the hierarchy.

**scanvi-6** · [scvi-tools 1.5.3 · Predicted class scores](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_training_mixin.py#L247-L399) · Software · tagged source

SemisupervisedTrainingMixin.predict. The soft option retains class probabilities. The default uses the posterior mean.

**scanvi-7** · [scvi-tools 1.5.3 · Label subsampling](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/dataloaders/_semi_dataloader.py#L57-L83) · Software · tagged source

SemiSupervisedDataLoader, initialization. Training builds separate full-data and labeled subsets.

**scanvi-8** · [scvi-tools 1.5.3 · Joint iteration](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/dataloaders/_concat_dataloader.py#L75-L90) · Software · tagged source

ConcatDataLoader.__iter__. In single-process training the smaller loader cycles to match the larger one.

## CellAssign

**cellassign-1** · [Zhang et al. (2019) · Probabilistic cell-type assignment of single-cell RNA-seq for tumor microenvironment profiling](https://doi.org/10.1038/s41592-019-0529-1) · Peer-reviewed article · full text

Online Methods, The CellAssign model, Model description and Inference. The marker matrix controls positive effects. The original method alternates assignment and parameter updates.

**cellassign-2** · [scvi-tools 1.5.3 · CellAssign mixture likelihood](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/cellassign/_module.py#L140-L245) · Software · tagged source

CellAssignModule.generative and loss. The code forms gene-by-type means, computes normalized assignment weights and applies priors to the fitted parameters.

**cellassign-3** · [scvi-tools 1.5.3 · Marker alignment and prediction](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/cellassign/_model.py#L55-L139) · Software · tagged source

CellAssign example, __init__ and predict. The example computes size factors before subsetting. Marker rows are reordered to var_names. The returned table specifies columns only.

**cellassign-4** · [scvi-tools 1.5.3 · CellAssign registration](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/cellassign/_model.py#L249-L275) · Software · tagged source

setup_anndata. The size-factor field is part of AnnData registration.

**cellassign-5** · [scvi-tools 1.5.3 · CellAssign inference guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/cellassign.md?plain=1#L87-L125) · Software · tagged guide

E step and M step. The implementation estimates the objective on minibatches.

## Solo

**solo-1** · [Bernstein et al. (2020) · Solo doublet identification by semi-supervised deep learning](https://doi.org/10.1016/j.cels.2020.05.010) · Peer-reviewed article · full text

Fig. 1a and STAR Methods, Doublet Rate Calibration and Known False Negative Rates for Experimental Doublet Detection Methods. The original classifier used a frozen encoder, a library-size feature and a separate adjustment for training versus expected prevalence.

**solo-2** · [Xi and Li (2021) · Benchmarking computational doublet detection](https://doi.org/10.1016/j.cels.2020.11.008) · Peer-reviewed article · full text

Fig. 2a and 2e–f, Discussion and Methods, Solo. Simulations vary prevalence and distinguish homotypic pairs. The authors document incomplete experimental labels in 16 datasets and use the original Solo package.

**solo-3** · [scvi-tools 1.5.3 · SOLO training examples](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/solo/_model.py#L107-L280) · Software · tagged source

from_scvi_model and create_doublets. The default ratio, lane restriction, parent sampling and extra log-library feature determine the classification inputs.

**solo-4** · [scvi-tools 1.5.3 · Classifier objective](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/train/_trainingplans.py#L1562-L1609) · Software · tagged source

ClassifierTrainingPlan.__init__. The default loss is cross-entropy.

**solo-5** · [scvi-tools 1.5.3 · SOLO outputs](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/solo/_model.py#L392-L449) · Software · tagged source

predict. The default excludes simulated doublets and applies softmax directly. The method documents changed behavior since version 1.1.3.

## scAR

**scar-1** · [Sheng et al. (2022) · Probabilistic machine learning ensures accurate ambient denoising in droplet-based single-cell omics](https://doi.org/10.1101/2022.01.14.476312) · Preprint · full text

Methods, Modelling count data using Binomial regression and Variational inference for scAR, version 4, 24 March 2022. The native composition and contamination fraction are latent. Cell-free droplets supply the ambient distribution.

**scar-2** · [Nie et al. (2026) · Benchmarking ambient RNA decontamination](https://doi.org/10.1038/s41467-026-77458-4) · Peer-reviewed article · full text

Fig. 2d–g and Methods, scAR version 0.7.0. Ten PBMC libraries show that absolute contamination error and cluster purity can move in different directions. The comparison used standalone scAR.

**scar-3** · [scvi-tools 1.5.3 · Native and contaminated likelihoods](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scar/_module.py#L283-L384) · Software · tagged source

generative and loss. The decoder scales native and ambient fractions separately and combines them for likelihood evaluation.

**scar-4** · [scvi-tools 1.5.3 · Ambient profile fallback](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scar/_model.py#L88-L149) · Software · tagged source

SCAR.__init__. Without a profile the constructor pools all entries in X. The default likelihood code 'b' selects binomial counts.

**scar-5** · [scvi-tools 1.5.3 · Background estimation and count export](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scar/_model.py#L206-L376) · Software · tagged source

get_ambient_profile and get_denoised_counts, lines 271–273, 309–318 and 358–370. The raw droplet route stores a profile in varm. Export rounds native expectations stochastically before taking medians.

## contrastiveVI

**contrastivevi-1** · [Weinberger, Lin and Lee (2023) · Isolating salient variations of interest in single-cell data with contrastiveVI](https://doi.org/10.1038/s41592-023-01955-3) · Peer-reviewed article · abstract

Abstract, three treatment–control RNA datasets. The article distinguishes shared from treatment-specific variation and describes visualization, clustering and expression analyses.

**contrastivevi-2** · [Weinberger, Lin and Lee (2022 revision) · contrastiveVI methods manuscript](https://www.biorxiv.org/content/10.1101/2021.12.21.473757v3.full) · Preprint · full text

Methods, The contrastiveVI generative process and Inference with contrastiveVI, 25 June 2022. The earlier manuscript specifies a zero salient vector for the background and shared decoder parameters. It is a version of the same study.

**contrastivevi-3** · [scvi-tools 1.5.3 · Contrastive decoding](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/contrastivevi/_module.py#L247-L409) · Software · tagged source

_generic_inference, inference, _generic_generative and reconstruction_loss. Group-specific inference replaces the background salient draw with zero. The joint decoder supplies ZINB parameters.

**contrastivevi-4** · [scvi-tools 1.5.3 · Contrastive loss](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/contrastivevi/_module.py#L573-L592) · Software · tagged source

loss. The target supplies the salient divergence term. A separate weighted penalty concerns the background salient distribution.

**contrastivevi-5** · [scvi-tools 1.5.3 · Contrastive model settings](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/contrastivevi/_model.py#L86-L138) · Software · tagged source

__init__ and train. The optional Wasserstein weight defaults to zero. Training accepts separate sets of indices.

**contrastivevi-6** · [scvi-tools 1.5.3 · Contrastive representation retrieval](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/contrastivevi/_model.py#L260-L321) · Software · tagged source

get_latent_representation. The getter uses _generic_inference and returns qs_m by default, without applying the training mask.

**contrastivevi-7** · [scvi-tools 1.5.3 · Two expression reconstructions](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/contrastivevi/_model.py#L427-L479) · Software · tagged source

get_normalized_expression. The two evaluations hold z and depth fixed and switch s between zero and its inferred value.

## MrVI

**mrvi-1** · [Boyeau, Hong et al. (2025) · Deep generative modeling of sample-level heterogeneity in single-cell genomics](https://doi.org/10.1038/s41592-025-02808-x) · Peer-reviewed article · full text

Fig. 1b–d and Methods, Predicting counterfactual cell states through Accounting for out-of-distribution samples. A cell indexes a comparison among samples. The authors describe sample substitution, local regression and restrictions where a state lacks support.

**mrvi-2** · [Squair et al. (2021) · Confronting false discoveries in single-cell differential expression](https://doi.org/10.1038/s41467-021-25960-2) · Peer-reviewed article · full text

Fig. 3a–d, disabling aggregation and replacing true replicates with random cell groups. The benchmark isolates the role of biological replication in expression testing. It predates the MrVI article.

**mrvi-3** · [scvi-tools 1.5.3 · Sample and batch attention](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/mrvi/_module.py#L140-L361) · Software · tagged source

DecoderZXAttention.forward, EncoderUZ.forward and EncoderXU.forward. The tagged encoder conditions on the sample even for u. The sample residual and batch effect use separate attention blocks.

**mrvi-4** · [scvi-tools 1.5.3 · Sample substitution and fitting](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/mrvi/_module.py#L414-L682) · Software · tagged source

MRVAE.__init__, inference, generative and loss. The counterfactual sample enters after u. Reconstruction and penalties on u and the residual contribute to the loss.

**mrvi-5** · [scvi-tools 1.5.3 · MrVI coordinates](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/mrvi/_model.py#L357-L423) · Software · tagged source

get_latent_representation. give_z selects the sample-specific representation.

**mrvi-6** · [scvi-tools 1.5.3 · Local sample distances](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/mrvi/_model.py#L799-L872) · Software · tagged source

get_local_sample_distances. Defaults use mean representations and the L2 norm. Normalized distances require posterior samples.

**mrvi-7** · [scvi-tools 1.5.3 · Expression and abundance guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/mrvi.md?plain=1#L124-L150) · Software · tagged guide

Comparative analysis. Regression on substituted states and ratios of aggregate posterior densities target different kinds of change.

## VIVS

**vivs-1** · [Boyeau et al. (2024) · VI-VS · Calibrated identification of feature dependencies in single-cell multiomics](https://doi.org/10.1186/s13059-024-03419-z) · Peer-reviewed article · full text

Methods, equations 1–6 and 8 and Proposition 1, plus Fig. 3a. The conditional null and validity result assume an appropriate generative model. A semi-synthetic check used 6,855 blood cells from one donor and five simulated responses.

**vivs-2** · [scvi-tools 1.5.3 · Response registry and fitting](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/vivs/_model.py#L135-L205) · Software · tagged source

setup_anndata and train. The generative fit precedes response prediction. A supplied pretrained sampler skips the first phase.

**vivs-3** · [scvi-tools 1.5.3 · Conditional randomization](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/vivs/_model.py#L229-L367) · Software · tagged source

_encode_for_knockoffs, _crt_pvalue and get_importance. The implementation fixes the latent draw, uses a plus-one rank, adjusts per response and defaults to 500 draws on the validation subset.

**vivs-4** · [scvi-tools 1.5.3 · Single-gene substitution](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/vivs/_model.py#L450-L462) · Software · tagged source

_compute_gene_statistic. A replacement occurs in the count matrix before the predictor input is recomputed.

**vivs-5** · [scvi-tools 1.5.3 · Prediction statistic](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/vivs/_module.py#L73-L186) · Software · tagged source

ImportanceScoreNet.forward, normalize_log_cpm and xy_input. The response loss uses log probabilities. Transformed counts and optional batch indicators feed the predictor.

## VeloVI

**velovi-1** · [Gayoso, Weiler et al. (online 2023, issue 2024) · Deep generative modeling of transcriptional dynamics for RNA velocity analysis in single cells](https://doi.org/10.1038/s41592-023-01994-w) · Peer-reviewed article · full text

Figures 1a and 2b–e, Methods, Data preprocessing and Benchmarking against EM and steady-state models, equation 38. The FUCCI comparison reports the fraction of genes with higher sign accuracy against a cell-cycle proxy. The preprocessing includes neighborhood smoothing and gene-wise scaling.

**velovi-2** · [scvi-tools 1.5.3 · Kinetic likelihood](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/velovi/_module.py#L418-L593) · Software · tagged source

generative, loss and get_px. Dirichlet state weights enter normal mixtures for both abundances. The endpoint penalty is multiplied by one minus the KL weight.

**velovi-3** · [scvi-tools 1.5.3 · Spliced velocity](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/velovi/_model.py#L448-L623) · Software · tagged source

get_velocity, especially lines 561–585 and 617–623. The code evaluates the derivative on fitted abundances, assigns zero velocity to steady states and clips the reported value by default.

**velovi-4** · [scvi-tools 1.5.3 · Layer registration and direction](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/velovi/_model.py#L927-L995) · Software · tagged source

setup_anndata and get_directional_uncertainty. The registered layers are continuous. Repeated velocity draws support per-cell directional summaries.

**velovi-5** · [scvi-tools 1.5.3 · Kinetic equations and time](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/velovi.md?plain=1#L48-L112) · Software · tagged guide

Model Overview and Latent Time and Velocity. The guide distinguishes kinetic rates, four transcriptional states and gene-specific time estimates.

## totalVI

**totalvi-1** · [Gayoso, Steier et al. · totalVI (2021)](https://doi.org/10.1038/s41592-020-01050-x) · Peer-reviewed article · full text

Methods, Protein likelihood, Inference in the case of missing proteins and Denoised protein expression. Mixture components, incomplete panels and the foreground-weighted estimate.

**totalvi-2** · [scvi-tools 1.5.3 · totalVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/totalvi.md) · Tagged software · model guide

Generative process, Inference and Normalization and denoising. Foreground multiplier, background probability and protein estimands.

**totalvi-3** · [scvi-tools 1.5.3 · model/_totalvi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_totalvi.py#L135-L167) · Tagged software · source inspected

TOTALVI.__init__ and setup_mudata at lines 1449 onward. RNA default, all-zero detection, override and panel registration.

**totalvi-4** · [scvi-tools 1.5.3 · model/_totalvi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_totalvi.py#L543-L565) · Tagged software · source inspected

get_normalized_expression, defaults at lines 403–421. The background and efficiency options change the protein estimand.

**totalvi-5** · [scvi-tools 1.5.3 · module/_totalvae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_totalvae.py#L633-L683) · Tagged software · source inspected

TOTALVAE.loss, encoder inputs at lines 539–557, reconstruction at 277–316 and efficiency at 403–444. Panel-specific masks for protein reconstruction and background divergence.

## TotalANVI

**totalanvi-1** · [Gayoso, Steier et al. · totalVI (2021)](https://doi.org/10.1038/s41592-020-01050-x) · Peer-reviewed parent · full text

Methods, The totalVI model and Protein likelihood. The parent assay model provides no evaluation of TotalANVI supervision.

**totalanvi-2** · [Xu et al. · scANVI (2021)](https://doi.org/10.15252/msb.20209620) · Peer-reviewed precursor · full text

Materials and Methods, Approximate posterior inference for scANVI. RNA precedent for the class-conditioned hierarchy.

**totalanvi-3** · [scvi-tools 1.5.3 · TotalANVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/totalanvi.md) · Tagged software · model guide

Inference, Training details and Cell type label prediction. CITE-seq extension, role of the class posterior and soft prediction.

**totalanvi-4** · [scvi-tools 1.5.3 · external/totalanvi/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/totalanvi/_module.py#L392-L430) · Tagged software · source inspected

TOTALANVAE.loss, label enumeration at lines 316–327. Class-weighted variational terms and separate supervised cross-entropy.

**totalanvi-5** · [scvi-tools 1.5.3 · external/totalanvi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/totalanvi/_model.py#L271-L297) · Tagged software · source inspected

TOTALANVI.from_totalvi_model. Label registration, partial weight loading and frozen parameters.

**totalanvi-6** · [scvi-tools 1.5.3 · bibliography](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/references.bib#L433-L440) · Tagged software · source inspected

Mark26 entry. The bibliography supplies no DOI. A separate TotalANVI study could not be verified by the evidence cutoff.

## CytoVI

**cytovi-1** · [Ingelfinger et al. · CytoVI (2026)](https://doi.org/10.1038/s41592-026-03224-5) · Peer-reviewed article · full text

Figures 1 and 3a–d, Methods, The generative model. The Nuñez and Kreutmair panels share 15 protein markers. Scatter measurements are separate.

**cytovi-2** · [scvi-tools 1.5.3 · CytoVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/cytovi.md) · Tagged software · model guide

Preliminaries, Generative process and Handling of overlapping antibody panels. Continuous measurement scale and intersection-to-union reconstruction.

**cytovi-3** · [scvi-tools 1.5.3 · external/cytovi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/cytovi/_model.py#L142-L237) · Tagged software · source inspected

CYTOVI.__init__, setup_anndata at lines 288–337. Likelihood and prior defaults, shared-marker selection and missingness registration.

**cytovi-4** · [scvi-tools 1.5.3 · external/cytovi/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/cytovi/_module.py#L325-L369) · Tagged software · source inspected

CytoVAE.loss. Only measured intensities contribute, with safe replacement of masked beta inputs.

## MultiVI

**multivi-1** · [Ashuach, Gabitto et al. · MultiVI (2023)](https://doi.org/10.1038/s41592-023-01909-9) · Peer-reviewed article · full text

Figures 1, 2, 4a–c and 6, Results, Probabilistic data imputation with estimated uncertainty. Artificial unpairing, raw binary target and separate smoothed comparisons.

**multivi-2** · [scvi-tools 1.5.3 · MultiVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/multivi.md) · Tagged software · model guide

Preliminaries and Denoising/imputation of accessibility. Prediction with one modality versus denoising with both.

**multivi-3** · [scvi-tools 1.5.3 · model/_multivi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_multivi.py#L493-L585) · Tagged software · source inspected

get_normalized_accessibility, constructor at lines 142–155 and registration at 1119–1213. Index sampling, default latent mean, optional factors and MuData requirement.

**multivi-4** · [scvi-tools 1.5.3 · module/_multivae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_multivae.py#L593-L659) · Tagged software · source inspected

MULTIVAE.inference and mix_modalities at lines 1007–1034. Row-sum masks and weighting of modality-specific locations.

**multivi-5** · [scvi-tools 1.5.3 · module/_multivae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_multivae.py#L919-L956) · Tagged software · source inspected

get_reconstruction_loss_accessibility and _compute_mod_penalty, modality masks at lines 819–847. Binary target, multiplicative detection factors and paired divergence penalty.

**multivi-6** · [scvi-tools · MultiVI protein reconstruction](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_multivae.py#L819-L847) · Tagged software · source inspected

MULTIVAE.loss, protein row mask and protein loss. A positive row sum retains the modality. The minibatch protein loss receives no marker-specific mask.

**multivi-7** · [scvi-tools 1.5.3 · MultiVI pairing and fusion](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_multivae.py#L1006-L1043) · Software · tagged source

mix_modalities and sym_kld. Compare lines 651–659, 858–865 and 939–954. Means use masked weights. For the Jeffreys penalty, the caller takes a square root of each variance and sym_kld takes another.

## DiagVI

**diagvi-1** · [Cao and Gao · GLUE (2022)](https://doi.org/10.1038/s41587-022-01284-4) · Peer-reviewed precursor · full text

Figure 1 and Methods, Weighted adversarial alignment. GLUE motivates feature linkage. Its adversarial alignment results provide no validation of DiagVI transport.

**diagvi-2** · [scvi-tools 1.5.3 · DiagVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/diagvi.md) · Tagged software · model guide

Model components, Training objective and Guidance graph creation. Signed feature links, assay-specific decoders and distribution alignment.

**diagvi-3** · [scvi-tools 1.5.3 · external/diagvi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/diagvi/_model.py#L90-L157) · Tagged software · source inspected

DIAGVI.__init__ and setup_anndata at lines 328–363. Per-assay likelihoods and construction of the graph from a correspondence table.

**diagvi-4** · [scvi-tools 1.5.3 · external/diagvi/_task.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/diagvi/_task.py#L387-L447) · Tagged software · source inspected

DiagTrainingPlan._compute_sinkhorn_loss and _compute_total_loss. The transport penalty compares latent samples alongside graph, data and classification losses.

**diagvi-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.external.DIAGVI. The companion package lists the migrated class in its external namespace.

## PeakVI

**peakvi-1** · [Ashuach et al. · PeakVI (2022)](https://doi.org/10.1016/j.crmeth.2022.100182) · Peer-reviewed article · full text

Figure 1 and STAR Methods, The PeakVI model. The observed Bernoulli event includes technical factors.

**peakvi-2** · [scvi-tools 1.5.3 · PeakVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/peakvi.md) · Tagged software · model guide

Generative process and Estimation of accessibility. The decoder component and the latent-mean approximation have distinct interpretations.

**peakvi-3** · [scvi-tools 1.5.3 · module/_peakvae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_peakvae.py#L258-L295) · Tagged software · source inspected

PEAKVAE.get_reconstruction_loss and inference. A binary target contrasts with the supplied matrix entering the encoders.

**peakvi-4** · [scvi-tools 1.5.3 · module/_peakvae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_peakvae.py#L331-L348) · Tagged software · source inspected

PEAKVAE.loss, especially line 346. The minibatch multiplier follows algebraically from the two sums and the per-cell KL shape.

**peakvi-5** · [scvi-tools 1.5.3 · model/_peakvi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_peakvi.py#L305-L408) · Tagged software · source inspected

PEAKVI.get_normalized_accessibility. The two normalization flags restore cell and region factors independently.

## PoissonVI

**poissonvi-1** · [Martens et al. · Modeling fragment counts (2023)](https://doi.org/10.1038/s41592-023-02112-6) · Peer-reviewed article · full text

Figure 1 and Methods, Fragment computation and Poisson VAE model. Counts of ends versus fragments, the rounding approximation and Poisson reconstruction.

**poissonvi-2** · [scvi-tools 1.5.3 · PoissonVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/poissonvi.md) · Tagged software · model guide

Preliminaries, Model Overview and Inference. Expected input units, shared VAE implementation and interpretation of region bias.

**poissonvi-3** · [scvi-tools 1.5.3 · external/poissonvi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/poissonvi/_model.py#L97-L150) · Tagged software · source inspected

POISSONVI.__init__, get_normalized_accessibility at lines 208–233 and setup_anndata at 405–435. Fixed Poisson likelihood, size factor registration and default removal of decoder bias.

**poissonvi-4** · [scvi-tools 1.5.3 · module/_vae.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_vae.py#L367-L378) · Tagged software · source inspected

VAE._regular_inference, scale activation at line 284 and likelihood at 530–531. Log observed total, softmax versus softplus scaling and Poisson rate.

## scBasset

**scbasset-1** · [Yuan and Kelley · scBasset (2022)](https://www.nature.com/articles/s41592-022-01562-8/figures/1) · Peer-reviewed article · abstract and figure caption

Figure 1a–c, Buenrostro2018 data. Input length, held-out peak evaluation by cell and peak, and output weights as cell representations.

**scbasset-2** · [Yuan and Kelley · author correction](https://doi.org/10.1038/s41592-022-01754-2) · Published correction · full text

23 December 2022, correction paragraph. The authors added a benchmarking subsection and references 38–42.

**scbasset-3** · [scvi-tools 1.5.3 · scBasset guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scbasset.md) · Tagged software · model guide

Preliminaries, Overview and Inference. Region orientation, integer sequences and binary responses.

**scbasset-4** · [scvi-tools 1.5.3 · external/scbasset/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scbasset/_module.py#L366-L389) · Tagged software · source inspected

ScBassetModule.generative and loss, convolutional path at lines 297–325. Region and cell product, batch offset, bias, loss normalization and regularization.

**scbasset-5** · [scvi-tools 1.5.3 · external/scbasset/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scbasset/_model.py#L411-L443) · Tagged software · source inspected

SCBASSET.setup_anndata and get_latent_representation at lines 207–214. Registration axes and orientation of the returned cell embeddings.

## MethylVI

**methylvi-1** · [Weinberger et al. · MethylVI (2026)](https://www.nature.com/articles/s42256-026-01225-9/figures/1) · Peer-reviewed article · abstract and figure caption

Figure 1a–f. Regional cytosine counts, the low-dimensional representation and beta-binomial decoder.

**methylvi-2** · [scvi-tools 1.5.3 · MethylVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/methylvi.md) · Tagged software · model guide

Preliminaries, Inference and Estimation of methylation levels. Measurement denominators, concatenated contexts and interpretation of μ.

**methylvi-3** · [scvi-tools 1.5.3 · external/methylvi/_methylvi_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/methylvi/_methylvi_model.py#L125-L153) · Tagged software · source inspected

METHYLVI.setup_mudata. Registration of the two count layers per context.

**methylvi-4** · [scvi-tools 1.5.3 · external/methylvi/_methylvi_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/methylvi/_methylvi_module.py#L151-L217) · Tagged software · source inspected

METHYLVAE.inference, generative and loss, defaults at lines 67–68. Log transforms, shared encoder, separate decoders and dispersion defaults.

**methylvi-5** · [scvi-tools 1.5.3 · external/methylvi/_base_components.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/methylvi/_base_components.py#L429-L448) · Tagged software · source inspected

BSSeqModuleMixin._compute_minibatch_reconstruction_loss and normalized outputs at lines 157–174. The measured count sets total_count under both likelihoods.

**methylvi-6** · [scvi-tools 1.5.3 · distributions/_beta_binomial.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/distributions/_beta_binomial.py#L105-L118) · Tagged software · source inspected

BetaBinomial parameter conversion. The variance formula follows from the beta shape parameters before numerical clipping.

## MethylANVI

**methylanvi-1** · [Weinberger et al. · MethylANVI atlas mapping (2026)](https://www.nature.com/articles/s42256-026-01225-9/figures/4) · Peer-reviewed article · abstract and figure caption

Figure 4a–f, human frontal cortex. The caption explicitly identifies MethylANVI, the reference and query sizes, fine-tuning and the scIB evaluation.

**methylanvi-2** · [scvi-tools 1.5.3 · MethylANVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/methylanvi.md) · Tagged software · model guide

Generative process, Inference and Cell type label prediction. Class-conditioned hierarchy and distinction between observed and inferred labels.

**methylanvi-3** · [scvi-tools 1.5.3 · external/methylvi/_methylanvi_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/methylvi/_methylanvi_model.py#L81-L130) · Tagged software · source inspected

METHYLANVI.__init__ and setup_mudata at lines 168–197. The number of classifier outputs excludes the unlabeled category.

**methylanvi-4** · [scvi-tools 1.5.3 · external/methylvi/_methylanvi_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/methylvi/_methylanvi_module.py#L199-L261) · Tagged software · source inspected

METHYLANVAE.loss and y_prior at lines 152–155. Candidate labels, probability weighting and added classification loss.

**methylanvi-5** · [scvi-tools 1.5.3 · model/base/_training_mixin.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/base/_training_mixin.py#L247-L273) · Tagged software · source inspected

SemisupervisedTrainingMixin.predict. The soft flag requests probabilities instead of class calls.

## DestVI and CondSCVI

**destvi-1** · [Lopez, Li, Keren-Shaul et al. · DestVI (2022)](https://doi.org/10.1038/s41587-022-01272-8) · Peer-reviewed article · full text

Figure 1 and Online Methods, Model of spatial transcriptomics data and MAP inference. Reference-conditioned expression, spatial mixture and regularized point estimation.

**destvi-2** · [scvi-tools 1.5.3 · DestVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/destvi.md) · Tagged software · model guide

Preliminaries, equations 4–6, Cell type deconvolution and Intra cell type variation. The reference, spots, learned variation and abundance are distinct units.

**destvi-3** · [scvi-tools 1.5.3 · model/_condscvi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_condscvi.py#L433-L467) · Tagged software · source inspected

CondSCVI.setup_anndata. Reference count layer, type labels and optional finer labels.

**destvi-4** · [scvi-tools 1.5.3 · model/_destvi.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/model/_destvi.py#L129-L209) · Tagged software · source inspected

DestVI.from_rna_model, get_proportions at 214–267, get_gamma at 383–403 and train at 627–643. Transferred parameters, normalization after component removal, mixture summary and validation restriction.

**destvi-5** · [scvi-tools 1.5.3 · module/_mrdeconv.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/module/_mrdeconv.py#L425-L468) · Tagged software · source inspected

MRDeconv.generative, defaults at lines 106–115 and loss at 562–569. Amortized weights, state mixtures, additional component and count likelihood.

**destvi-6** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.model.DestVI. The companion user API lists the spatial stage.

## gimVI

**gimvi-1** · [Lopez et al. · gimVI (2019)](https://arxiv.org/pdf/1905.02269#page=4) · arXiv preprint · full text

Pages 3–4, section 3.2 and Table 1, mSMS column. The 33-gene osmFISH dataset included 4,462 cells. Table 1 reports median per-gene rank correlations across cells.

**gimvi-2** · [scvi-tools 1.5.3 · gimVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/gimvi.md) · Tagged software · model guide

Joint encoder, Training objective and Imputation of missing spatial genes. Assay-specific inputs, shared decoder and adversarial optimization.

**gimvi-3** · [scvi-tools 1.5.3 · external/gimvi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/gimvi/_model.py#L107-L125) · Tagged software · source inspected

GIMVI.__init__, train at lines 176–199 and get_imputed_values at 333–355. Gene containment, likelihood and depth defaults, adversarial weight and returned scales.

**gimvi-4** · [scvi-tools 1.5.3 · external/gimvi/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/gimvi/_module.py#L420-L436) · Tagged software · source inspected

JVAE.generative, _run_forward at lines 287–301 and loss at 494–499. The selected decoding mode determines the normalization denominator.

**gimvi-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.model.GIMVI. The companion API exposes GIMVI under model.

## ResolVI

**resolvi-1** · [Ergen and Yosef · ResolVI (2026)](https://doi.org/10.1038/s41592-026-03212-9) · Peer-reviewed article · full text

Figures 1 and 3, Evaluating resolVI under different segmentation scenarios. Three signal sources and the two-patient MERSCOPE comparison across segmentation methods.

**resolvi-2** · [scvi-tools 1.5.3 · ResolVI guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/resolvi.md) · Tagged software · model guide

Preliminaries, Inference and Estimation of true expression levels. Post-segmentation inputs, amortized cell state and local parameters.

**resolvi-3** · [scvi-tools 1.5.3 · external/resolvi/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/resolvi/_model.py#L232-L250) · Tagged software · source inspected

RESOLVI.train, likelihood at line 107 and data preparation at lines 298–431. Validation restriction, default neighbor count, coordinate key and grouping by slice or batch.

**resolvi-4** · [scvi-tools 1.5.3 · external/resolvi/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/resolvi/_module.py#L533-L570) · Tagged software · source inspected

RESOLVAEModel.model_unconditioned, Dirichlet terms at 362–397 and model_corrected at 622–643. The background enters after gamma mixing. The corrected path conditions the three weights.

**resolvi-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.model.ResolVI. The companion import changes both namespace and capitalization.

## scVIVA

**scviva-1** · [Levy et al. · scVIVA (2025)](https://doi.org/10.1101/2025.06.01.657182) · bioRxiv preprint · full text, version 1

Section 2.1, Figure 1A–C and Methods A, Training procedure. The focal expression encoder predicts spatial summaries using three reconstruction terms.

**scviva-2** · [scvi-tools 1.5.3 · scVIVA guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scviva.md) · Tagged software · model guide

Preliminaries and Descriptive model. The guide illustrates neighborhood summaries and an NB count distribution.

**scviva-3** · [scvi-tools 1.5.3 · external/scviva/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scviva/_model.py#L229-L306) · Tagged software · source inspected

SCVIVA.preprocessing_anndata, constructor at 144–153 and predict_neighborhood at 365–421. Neighbor count, expression embedding, sample grouping, count default and composition prediction.

**scviva-4** · [scvi-tools 1.5.3 · external/scviva/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scviva/_module.py#L524-L600) · Tagged software · source inspected

nicheVAE.loss, distribution defaults at lines 195–205 and decoders at 487–499. Default classification, absent type masking and weighting of cell and neighborhood losses.

**scviva-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.model.SCVIVA. The companion model namespace retains the uppercase class name.

## Stereoscope

**stereoscope-1** · [Andersson et al. · Stereoscope (2020)](https://doi.org/10.1038/s42003-020-01247-y) · Peer-reviewed article · full text

Figure 1, Model description and Methods, Model. Shared-probability negative binomial additivity and staged estimation of spatial composition.

**stereoscope-2** · [scvi-tools 1.5.3 · Stereoscope guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/stereoscope.md) · Tagged software · model guide

Spatial transcriptomics LVM, equation 2 and Inference. The second stage fixes the reference and regularizes the additional profile.

**stereoscope-3** · [scvi-tools 1.5.3 · external/stereoscope/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/stereoscope/_model.py#L238-L289) · Tagged software · source inspected

SpatialStereoscope.from_rna_model and get_proportions. Transfer of reference parameters and labels, prior weighting default and exclusion of noise.

**stereoscope-4** · [scvi-tools 1.5.3 · external/stereoscope/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/stereoscope/_module.py#L143-L172) · Tagged software · source inspected

RNADeconv at lines 77–106, SpatialDeconv.get_proportions and loss at lines 191–233. Fixed reference buffers, positivity, order of normalization and prior scaling.

**stereoscope-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.external.RNAStereoscope and scviva.external.SpatialStereoscope. The companion API preserves two distinct model classes.

## Tangram

**tangram-1** · [Biancalani et al. · Tangram (2021)](https://doi.org/10.1038/s41592-021-01264-7) · Peer-reviewed article · full text

Methods, Tangram mapping algorithm, Mapping with a filter and Annotations transfer. Soft assignment, spatial expression projection and the density constraint.

**tangram-2** · [scvi-tools 1.5.3 · Tangram guide](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/tangram.md) · Tagged software · model guide

Preliminaries, Mapping Objective and Mapping Matrix. Gene alignment requirement, assignment axis and role of the optional prior.

**tangram-3** · [scvi-tools 1.5.3 · external/tangram/_model.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/tangram/_model.py#L254-L266) · Tagged software · source inspected

Tangram.setup_mudata, get_mapper_matrix at 116–123 and project_cell_annotations at 322–330. The trailing comma makes the equality condition a truthy tuple. The annotation projection returns unnormalized mass.

**tangram-4** · [scvi-tools 1.5.3 · external/tangram/_module.py](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/tangram/_module.py#L94-L124) · Tagged software · source inspected

TangramMapper.loss and _density_criterion at lines 29–32. Softmax axis, density direction, matrix product and gene-wise cosine term.

**tangram-5** · [scVIVA-Tools · user API](https://docs.scviva-tools.org/en/stable/api/user.html) · Companion software · API checked 1 January 2027

scviva.external.Tangram. The companion API retains the mixed-case class name.

## A rare population can be easier to detect when it spans more regions

**spot-abundance-1** · [Kleshchevnikov et al. · Cell2location (2022)](https://doi.org/10.1038/s41587-021-01139-4) · Peer-reviewed article · abstract

Abstract, mouse brain, human lymph node and gut. Bayesian mapping and the distinction between reference and spatial measurements.

**spot-abundance-2** · [Lopez et al. · DestVI (2022)](https://doi.org/10.1038/s41587-022-01272-8) · Peer-reviewed article · abstract

Abstract, spatial deconvolution and continuous variation. A separate latent state allows expression to vary within each cell type.

**spot-abundance-3** · [Cable et al. · RCTD (2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8606190/) · Peer-reviewed article · full author manuscript

Fig. 2a, RCTD inputs and model. An annotated single-cell reference supports decomposition of spatial mixtures across platforms.

**spot-abundance-4** · [Sang-aram et al. · Spotless (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11126312/) · Peer-reviewed article · full text

Figs. 3–4 and Appendix 3, cell2location and DestVI. Rare-cell detection with cell2location and RCTD, averaging across replicates and the NNLS baseline.

**spot-abundance-5** · [Cell2location · Human lymph node example](https://cell2location.readthedocs.io/en/latest/notebooks/cell2location_tutorial.html) · Software · documentation checked 1 January 2027

RegressionModel, N_cells_per_location, detection_alpha and export_posterior. Reference fit, spatial hyperparameters and the abundance quantile in AnnData.

## A clearer contact map can still miss domain boundaries

**contact-bands-1** · [Zheng et al. · BandNorm and scVI-3D (2022)](https://doi.org/10.1186/s13059-022-02774-z) · Peer-reviewed article · full text

Table 1, Figs. 5–7a and Methods on fitting band matrices. Kim2020 aggregation, the direction and tolerance of the boundary comparison, and missing bands.

**contact-bands-2** · [scVI-3D · Reference implementation](https://github.com/yezhengSTAT/scVI-3D/blob/6750bb3daa6c711c936de8887605a4d3ff01406a/README.md) · Software · versioned documentation

README §§2–5, poolStrategy, latentEmbeddings and scVI-3D_norm. Pooled bands, five input columns and separate output files.

**contact-bands-3** · [scvi-tools · Ecosystem projects](https://scvi-tools.org/ecosystem/) · Software · documentation checked 1 January 2027

3DVI entry and linked repository. The 3DVI link resolves to the scVI-3D repository.

## A query can fit the reference and still lack a valid label

**reference-mapping-1** · [Lotfollahi et al. · trVAE (2020)](https://pubmed.ncbi.nlm.nih.gov/33381839/) · Peer-reviewed article · abstract

Abstract, Results. Maximum mean discrepancy acts after the bottleneck in the decoder.

**reference-mapping-2** · [Lotfollahi et al. · scArches (2021)](https://doi.org/10.1038/s41587-021-01001-7) · Peer-reviewed article · full text

Fig. 2a–e and Methods, architecture surgery. Comparison of study-specific weights, input layers and full fine-tuning.

**reference-mapping-3** · [De Donno et al. · scPoli (2023)](https://doi.org/10.1038/s41592-023-02035-2) · Peer-reviewed article · full text

Fig. 3f–g, accompanying healthy-query results, Supplementary Fig. 5 and Methods on reference mapping. Prototype distances, six-sample query, missing identities, quantile choice and overall accuracy.

**reference-mapping-4** · [scArches · scPoli implementation](https://github.com/theislab/scarches/blob/d35cde61fff4dec6b86660817f4750fa35ff836d/scarches/models/scpoli/scpoli_model.py#L706-L835) · Software · source at a fixed revision

classify, line 410 and load_query_data, lines 706–835. The freeze branch enables gradients for names containing embedding or theta.

**reference-mapping-5** · [scPoli · Count decoder](https://github.com/theislab/scarches/blob/d35cde61fff4dec6b86660817f4750fa35ff836d/scarches/models/scpoli/scpoli.py#L152-L185) · Software · source at a fixed revision

Negative binomial likelihoods, lines 152–185. The decoder transforms theta into a condition-specific dispersion parameter.

**reference-mapping-6** · [scArches · trVAE query mapping](https://docs.scarches.org/en/latest/trvae_surgery_pipeline.html) · Software · documentation checked 1 January 2027

Unsupervised surgery pipeline with TRVAE, reference and query models. The package exposes a distinct trVAE mapping workflow.

## Stronger protein agreement leaves the missing RNA counts uncertain

**count-denoising-1** · [Eraslan et al. · Deep count autoencoder (2019)](https://doi.org/10.1038/s41467-018-07931-2) · Peer-reviewed article · full text

Figs. 1 and 6b–d, Methods on the CITE-seq cord-blood experiment. Count likelihood, negative binomial fit, CD3 example and the population used for correlations.

**count-denoising-2** · [Lopez et al. · scVI (2018)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6289068/) · Peer-reviewed article · full author manuscript

Online Methods, variational distribution for cell state and library size. The encoder parameterizes a diagonal Gaussian distribution for latent state.

**count-denoising-3** · [DCA · AnnData interface](https://github.com/theislab/dca/blob/6abd12469734d743e8c24e0d37cbb006ae1a0f54/dca/api.py#L19-L137) · Software · source at a fixed revision

dca parameters and returns, lines 19–137. The denoise and latent modes write different results.

**count-denoising-4** · [scvi-tools 1.5.3 · scVI](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scvi.md) · Tagged software · model guide

Dimensionality reduction and posterior_predictive_sample. Latent means summarize the inferred cell state. Simulated counts add variation from the observation model.

## Cleaner markers can coincide with less faithful cell neighborhoods

**background-correction-1** · [Fleming et al. · CellBender (2023)](https://doi.org/10.1038/s41592-023-01943-7) · Peer-reviewed article · abstract

Abstract, cell-containing and cell-free droplets. Joint identification of cells and the background profile.

**background-correction-2** · [Sheng et al. · scAR (2022)](https://www.biorxiv.org/content/10.1101/2022.01.14.476312v4) · bioRxiv preprint · abstract, version 4

Abstract, ambient RNA and protein signals. Original method and technologies studied.

**background-correction-3** · [Janssen et al. · Mouse kidney mixtures (2023)](https://doi.org/10.1186/s13059-023-02978-x) · Peer-reviewed article · full text

Fig. 6b,e, downstream analysis and Methods on CellBender. Non-tubule detection rate, genotype proxy, nuclei comparison and v0.2.0.

**background-correction-4** · [Nie et al. · Ambient RNA benchmark (2026)](https://doi.org/10.1038/s41467-026-77458-4) · Peer-reviewed article · full text

Fig. 2a–g and Methods on decontamination tools. Donor-mixed blood data, classification and neighborhood metrics, and standalone software versions.

**background-correction-5** · [CellBender 0.3.0 · Usage](https://cellbender.readthedocs.io/en/v0.3.0/usage/index.html) · Software · versioned documentation

remove-background inputs and outputs. Raw feature–barcode matrix and corrected HDF5 output.

**background-correction-6** · [scvi-tools 1.5.3 · SCAR source](https://github.com/scverse/scvi-tools/blob/1.5.3/src/scvi/external/scar/_model.py#L134-L143) · Tagged software · source inspected

Lines 134–143, 206–320 and 321–375. Default composition, optional raw-droplet estimate and randomized rounding.

## A classifier’s training budget changes the apparent gain from depth

**label-capacity-1** · [Fischer et al. · scTab (2024)](https://doi.org/10.1038/s41467-024-51059-5) · Peer-reviewed article · full text

Fig. 1a–c, cross-tissue classification results and Methods for MLP, optimized linear model and CellTypist. Donor split, label scoring, performance, feature scaling, augmentation and weight decay.

**label-capacity-2** · [Domínguez Conde et al. · CellTypist (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7612735/) · Peer-reviewed article · full author manuscript

Fig. 1 and Methods on CellTypist training. Original logistic annotation model. Fischer and colleagues retrained their comparator.

**label-capacity-3** · [Theis lab · scTab](https://github.com/theislab/scTab/blob/5ede7f2ba1f9618b86924f2ff587931de18f4ada/notebooks-tutorials/model_inference.md) · Software · versioned documentation

Inference steps, phases 1–3. Raw input, column order, checkpoint loading and conversion of prediction indices to labels.

## Feature links and spatial neighbors answer different questions

**graph-edges-1** · [Cao and Gao · GLUE (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9546775/) · Peer-reviewed article · full text

Figs. 1 and 2c–d, single-cell alignment and prior corruption. Feature graph, adversarial alignment and true-partner error across three paired assays.

**graph-edges-2** · [Dong and Zhang · STAGATE (2022)](https://doi.org/10.1038/s41467-022-29439-6) · Peer-reviewed article · full text

Figs. 1 and 2a–c, Methods on human cortex. Spatial neighbor graph, annotation provenance and the section-specific result.

**graph-edges-3** · [Yuan and Kelley · scBasset (2022)](https://doi.org/10.1038/s41592-022-01562-8) · Peer-reviewed article · abstract

Abstract, sequence-based modeling of accessibility. Convolutional model for single-cell chromatin accessibility.

**graph-edges-4** · [GLUE · Training interface](https://github.com/gao-lab/GLUE/blob/0e5905c1686473bc3057bafd80a25dd3fddb509c/scglue/models/__init__.py#L48-L156) · Software · source at a fixed revision

fit_SCGLUE parameters and return value. Assay-specific AnnData objects, guidance graph and fitted model.

**graph-edges-5** · [STAGATE · Training interface](https://github.com/zhanglabtools/STAGATE/blob/d6dd9f4747ff4f0356347ee9f662d9404bd68143/STAGATE/Train_STAGATE.py#L8-L100) · Software · source at a fixed revision

train_STAGATE, lines 8–100. Location graph, optional pruning and embedding output.

**graph-edges-6** · [scvi-tools 1.5.3 · DiagVI](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/diagvi.md) · Tagged software · model guide

Guidance graph and unbalanced optimal transport. The alignment loss differs from GLUE’s adversarial objective.

**graph-edges-7** · [scvi-tools 1.5.3 · scBasset](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scbasset.md) · Tagged software · model guide

Input layout and convolutional architecture. The training unit is a region, with a sequence and a vector of accessibility targets.

## The most abundant transcript need not be the first token

**rna-tokens-1** · [Theodoris et al. · Geneformer (2023)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10949956/) · Peer-reviewed article · full author manuscript

Fig. 1c and Methods, rank value encoding. Original context length, corpus coverage and expression ranking.

**rna-tokens-2** · [Cui et al. · scGPT (2024)](https://doi.org/10.1038/s41592-024-02201-0) · Peer-reviewed article · abstract

Abstract, pretraining and downstream adaptation. Original generative transformer and the distinction between pretraining and adaptation.

**rna-tokens-3** · [Hao et al. · scFoundation (2024)](https://doi.org/10.1038/s41592-024-02305-7) · Peer-reviewed article · abstract

Abstract, asymmetric architecture. The architecture differs from a uniform transformer encoder.

**rna-tokens-4** · [Geneformer · V1 tokenizer](https://huggingface.co/ctheodoris/Geneformer/blob/1f7fbae4e469a5f4f1af8c111a529cfe1b3829f5/geneformer/tokenizer.py) · Software · source at a fixed revision

rank_genes, V1 branch, tokenize_anndata and input_ids truncation. Corpus scaling, Ensembl mapping, descending sort and V1 length limit.

**rna-tokens-5** · [scGPT · Token and value arrays](https://github.com/bowang-lab/scGPT/blob/cebd6fae655b9c585a4807daa3ac31bb764f06b4/scgpt/tokenizer/gene_tokenizer.py#L292-L401) · Software · source at a fixed revision

tokenize_batch and pad_batch, lines 292–401. Supplied values, nonzero filtering, class token and random selection of overlength inputs.

**rna-tokens-6** · [scFoundation · Embedding input](https://github.com/biomap-research/scFoundation/blob/397631c495eddf9ad6644fc00c6ea8139e651245/model/get_embedding.py#L135-L220) · Software · source at a fixed revision

main_gene_selection, padding and raw single-cell path, lines 45–60, 96–99 and 158–219. Fixed gene order, normalization, two depth tokens and gene-level output.

**rna-tokens-7** · [scFoundation · Encoder and decoder inputs](https://github.com/biomap-research/scFoundation/blob/397631c495eddf9ad6644fc00c6ea8139e651245/model/load.py#L181-L198) · Software · source at a fixed revision

getEncoerDecoderData, lines 181–198. Positive-value selection for the encoder and full position indices for the decoder.

**rna-tokens-8** · [scvi-tools 1.5.3 · scVI](https://github.com/scverse/scvi-tools/blob/1.5.3/docs/user_guide/models/scvi.md) · Tagged software · model guide

Count input and observation model. The likelihood applies to the supplied count features, including measured zeros.

## A fitted adapter changes the test of a pretrained representation

**pretraining-evidence-1** · [Kedzierska et al. · Zero-shot evaluation (2025)](https://doi.org/10.1186/s13059-025-03574-x) · Peer-reviewed article · full text

Fig. 1b, Methods on datasets and code availability. Five RNA datasets, the PBMC exception, code versions and pretraining overlap.

**pretraining-evidence-2** · [Wang et al. · SCMBench (2026)](https://doi.org/10.1038/s41467-026-72570-x) · Peer-reviewed article · full text

Fig. 6a–d and Methods, scGPT implementation. Paired integration, fitted adapter and the reported distinction between initialization schemes.

**pretraining-evidence-3** · [DenAdel et al. · Pretraining diversity (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13412022/) · Peer-reviewed article · full author manuscript

Figs. 1 and 3a–c, cell type classification and saturation definition. Downsampling of scTab and within-model threshold for the four classification datasets.

**pretraining-evidence-4** · [Microsoft · Zero-shot evaluation](https://github.com/microsoft/zero-shot-scfoundation/blob/ca9a1b494971ef497f9c24881b7e66f395d79bac/README.md) · Software · versioned documentation

Dependencies and evaluation notebooks. scGPT 0.1.6 and Geneformer 5d0082c are the evaluated code revisions.

**pretraining-evidence-5** · [SCMBench · Initialization code](https://github.com/ml4bio/SCMBench/blob/34fb4e4cfa5372fc9146ac4437f0e7d3b5410d6a/methods/scGPT-ft/run_scGPT_ft.py#L419-L438) · Software · source at a fixed revision

Lines 419–438, keep_keys and pretrained_state_dict. Direct embedding copy and exact key test. This source inspection does not reconstruct the reported fits.

**pretraining-evidence-6** · [scGPT · Multi-omics model](https://github.com/bowang-lab/scGPT/blob/cebd6fae655b9c585a4807daa3ac31bb764f06b4/scgpt/model/multiomic_model.py#L80-L135) · Software · source at a fixed revision

Value and transformer encoders, lines 80–135. Encoder modules contain nested parameters with longer names.

## The genes reaching an encoder can change the comparison

**input-coverage-1** · [Chi et al. · Study provenance and evaluation sensitivity (2026)](https://doi.org/10.1002/advs.79375) · Peer-reviewed article · online 20 December 2026 · full text

Table 1, Fig. 6A–B and accompanying Results, Methods 5.4–5.6. Paired donor splits, scGPT input and post hoc cell-specific masks, the 32 baseline configurations, recall differences and 5,000 donor bootstrap resamples. Study-level matching cannot prove cell-level exposure.

**input-coverage-2** · [Cui et al. · scGPT (2024)](https://doi.org/10.1038/s41592-024-02201-0) · Peer-reviewed article · abstract

Abstract, pretraining and downstream adaptation. Original generative transformer and the distinction between pretraining and adaptation.

**input-coverage-3** · [scGPT · Token and value arrays](https://github.com/bowang-lab/scGPT/blob/cebd6fae655b9c585a4807daa3ac31bb764f06b4/scgpt/tokenizer/gene_tokenizer.py#L292-L401) · Software · source at a fixed revision

tokenize_batch and pad_batch, lines 292–401. Supplied values, nonzero filtering, class token and random selection of overlength inputs.

## Holding out one cell type’s response differs from holding out a donor

**response-distributions-1** · [Kang et al. · Multiplexed blood cells (2018)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5784859/) · Peer-reviewed article · full author manuscript

Fig. 3 and associated analysis of inter-individual variability. The interferon-response comparison used blood cells from eight people.

**response-distributions-2** · [Kang et al. · Author correction (2020)](https://www.nature.com/articles/s41587-020-0715-9) · Published correction · full text

Correction to three Methods equations. The notice concerns three equations in the original Methods. The comparison uses the reported eight-donor design.

**response-distributions-3** · [Lotfollahi et al. · scGen (2019)](https://doi.org/10.1038/s41592-019-0494-8) · Peer-reviewed article · abstract and figure caption

Abstract and Supplementary Fig. 7 caption. Latent vector arithmetic and held-out cell types in the Kang dataset.

**response-distributions-4** · [Lotfollahi et al. · CPA (2023)](https://doi.org/10.15252/msb.202211517) · Peer-reviewed article · full text

Fig. 1, cell-type response results accompanying Appendix Fig. S3 and Methods, Kang dataset. Condition composition and withholding stimulated cells of a specified type.

**response-distributions-5** · [Bunne et al. · CellOT (2023)](https://doi.org/10.1038/s41592-023-01969-x) · Peer-reviewed article · full text

Fig. 4a–c, Extended Data Fig. 6, distributional metrics and Data availability. Held-out donors, matched test sets, maximum mean discrepancy and the separate glioblastoma result.

**response-distributions-6** · [Bunne et al. · Author correction (2023)](https://doi.org/10.1038/s41592-023-02073-w) · Published correction · full text

Notice on the online Methods. The correction restored the Methods section to both published formats.

**response-distributions-7** · [pertpy 1.0.6 · Scgen](https://pertpy.readthedocs.io/en/1.0.6/_modules/pertpy/tools/_scgen/_scgen.html) · Software · source at a fixed revision

Scgen.predict, latent_stim minus latent_ctrl. The implementation returns the predicted matrix in AnnData and the estimated shift.

**response-distributions-8** · [CPA · Prediction interface](https://github.com/theislab/cpa/blob/fbd7c0250edc23eff003a10c99655579c53afd63/cpa/_model.py#L654-L704) · Software · source at a fixed revision

CPA.predict, lines 654–704. The output matrix is stored in the supplied object.

**response-distributions-9** · [CellOT · Transport interface](https://github.com/bunnech/cellot/blob/522d2b953da8ad244fcf36f64521487fdf763788/cellot/transport.py) · Software · source at a fixed revision

transport and transport_cellot. Input observations retain their metadata when stored with predicted features.

## Beating the mean is easier than predicting nonadditivity

**linear-controls-1** · [Ahlmann-Eltze et al. · Linear baselines (2025)](https://doi.org/10.1038/s41592-025-02772-6) · Peer-reviewed article · full text

Figs. 1a and 2a,c, Extended Data Fig. 2 and Methods on splits and software. Double and single prediction designs, additive control, 1,000-gene error and software revisions.

**linear-controls-2** · [Viñas Torné et al. · Systema (2025)](https://doi.org/10.1038/s41587-025-02777-8) · Peer-reviewed article · full text

Figures 1a, 3a–c and 4a. Methods, Reference-based metrics resilient to systematic variation, O_pert. The training-cell mean and the condition-centroid reference differ in their weighting. Shared effects can obscure response specificity.

**linear-controls-3** · [Miller et al. · Calibrated metrics (2026)](https://doi.org/10.1038/s41587-026-03307-w) · Peer-reviewed article · full text

Figs. 1 and 2b–d, Extended Data Figs. 6 and 8, Norman19 results and Methods, equation 2. Split-cell controls, training-set mean, Replogle denominator, metric dependence and the revised Norman split.

**linear-controls-4** · [Roohani et al. · GEARS (2023)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11180609/) · Peer-reviewed article · full text

Fig. 1, model architecture. Original graph-based prediction model. The reported comparisons come from the independent evaluations.

**linear-controls-5** · [Linear benchmark · Additive prediction](https://github.com/const-ae/linear_perturbation_prediction-Paper/blob/bfa6eeea2bd145a1af2ec0127a2e808cc38456a9/benchmark/src/run_additive_model.py#L45-L92) · Software · source at a fixed revision

sum_single_predictions and single_lookup, lines 45–92. Condition means and control subtraction on the supplied scale.

**linear-controls-6** · [CellSimBench · Condition-level scores](https://github.com/shiftbioscience/Perturbation-Models-Outperform-Baselines/blob/15361aec8392fb45a75c8c9da88ca5e6510fca97/cellsimbench/core/metrics_engine.py#L134-L190) · Software · source at a fixed revision

Per-condition metrics, lines 134–190. Gene weights and the two reference vectors appear in separate calculations.

## A plausible intermediate population can follow many different paths

**generated-paths-1** · [Marouf et al. · scGAN (2020)](https://doi.org/10.1038/s41467-019-14018-z) · Peer-reviewed article · full text

Fig. 1e and Methods, PBMC dataset and preprocessing. Classifier discrimination, real-subset control and original blood sample size.

**generated-paths-2** · [Luo et al. · scDiffusion (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11368386/) · Peer-reviewed article · full text

Fig. 1, §§2.1–2.3 and opening of Results before §3.1. Latent diffusion, classifier guidance and removal of a rare PBMC class.

**generated-paths-3** · [Tong et al. · TrajectoryNet (2020)](https://proceedings.mlr.press/v119/tong20a/tong20a.pdf) · Proceedings · full paper

§§5.1–5.2, Fig. 6 and Table 2, mean column. Ambiguity of motion, intermediate-time validation, five-dimensional projection and replicate summaries.

**generated-paths-4** · [scGAN · Reference implementation](https://github.com/imsb-uke/scGAN/blob/0fc1bdfc173a062a08cd2e5504401fb561f87b17/README.md) · Software · versioned documentation

README, main.py and generated-cell output. The generated expression table can be written to H5AD.

**generated-paths-5** · [scDiffusion · Reference implementation](https://github.com/EperLuo/scDiffusion/blob/e20ee19090739a874fd8ae001d8337e4d480e52b/README.md) · Software · versioned documentation

Generate new sample, cell_sample.py. The initial output is a latent representation that requires decoding.

**generated-paths-6** · [TrajectoryNet · Reference implementation](https://github.com/KrishnaswamyLab/TrajectoryNet/blob/810c89b081f95405bc0ad42bfb3cb41038e13700/README.rst) · Software · versioned documentation

Custom data format and evaluation. Embedding and sample labels provide state coordinates and time groups.
