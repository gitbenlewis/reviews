# E10 · Worked audits

## Wine

1. I excluded ID, cultivar and fold from the 13 measurements. The saved stratified split reserves 36 test rows. Each of five inner folds learns sample means, sample standard deviations, PCA directions and class centroids only from its training partition. I compare Euclidean distance to centroids with equal class weights. I pool validation predictions before averaging class recalls.
2. Rank 3 is the smallest rank with the best validation balanced accuracy, 97.54%, among ranks 1–12. Refit on 142 training rows. The held-out majority guess scores 33.33%. Both rank 3 and all standardized features give 95.24%. Both classify 34/36 correctly. The following table applies to both centroid models.

| True class | Predicted 1 | Predicted 2 | Predicted 3 |
| --- | ---: | ---: | ---: |
| 1 | 12 | 0 | 0 |
| 2 | 0 | 12 | 2 |
| 3 | 0 | 0 | 10 |

3. The lower-dimensional representation retained enough information for this particular comparison. This split cannot demonstrate superiority or guarantee equal accuracy on other wines. The separate simulated signal example shows why high variance alone makes a poor selection rule.
4. Reproduce the comparison with `python3 -B examples/atlas.py E10` and `Rscript --vanilla examples/atlas.R E10`. Inspect the original row IDs in [wine.csv](../data/wine.csv). Data and metric definitions are in sources 14–17.

## Paired airway expression

1. I aligned SRR IDs to metadata, checked treatment labels and retained the four untreated and dexamethasone pairs without albuterol. The fixed 32-gene panel uses the original airway assay with each run’s full assigned total. The comparison is log₂(1 + counts per million assigned fragments). The model is ordinary least squares with formula `~ cell + dex`, reference line N61311 and untreated reference.
2. For ENSG00000000003 the four within-line differences in assay order are approximately −0.4499, −0.3447, −0.4431 and −0.5579. Their mean −0.448919 agrees with the estimated shift. This additive design has rank five. A single null-space direction prevents an analogous separate treatment estimate in the synthetic duplicated-batch example.
3. Centered, unscaled PCA on all eight rows gives a first share of 72.57%. The separate projection fits six rows from three lines and then projects both N061011 runs. Its first share of 79.21% describes training variation. The held-out SRR1039521 radius in two dimensions is about 1.587932. Neither share is a prediction accuracy.
4. The small panel, transformation, library composition and paired design constrain interpretation. The contrast describes the displayed values. It supplies no statistical test or evidence of patient benefit. Run E08 and E10 for both languages and inspect [the sample sheet](../data/airway_samples.csv). See sources 18–22 in [the register](../data/sources.json).
