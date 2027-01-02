"""Grouped split, log-count PCA and annotation metrics for the marrow comparison."""
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy import sparse
from scipy.special import softmax
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.preprocessing import StandardScaler

SEED = 194122
DIM = 16
FEATURES = 768
C_GRID = (.01, .1, 1.)
TEMPS = (.5, .75, 1., 1.5, 2., 3.)


@dataclass
class Split:
    name: str
    kind: str
    fit: np.ndarray
    calibration: np.ndarray
    test: np.ndarray

    def check(self, group, site):
        a, b, c = self.fit, self.calibration, self.test
        rows = np.concatenate((a,b,c))
        if not min(len(a),len(b),len(c)) or np.unique(rows).size != len(rows):
            raise ValueError("Empty or overlapping rows")
        for x,y in ((a,b),(a,c),(b,c)):
            if self.kind != "cell" and set(group[x]) & set(group[y]):
                raise ValueError("Donor crosses partitions")
        if self.kind == "site" and set(site[c]) & set(site[np.r_[a,b]]):
            raise ValueError("Site crosses partitions")


def partitions(group, site, kind):
    donors = np.unique(group)
    if kind == "cell":
        blocks = np.array_split(np.random.default_rng(SEED).permutation(len(group)), len(donors))
    elif kind == "site":
        for j, location in enumerate(np.unique(site)):
            test = site == location
            keep = ~np.isin(group, group[test])
            val = np.unique(group[keep])[j % len(np.unique(group[keep]))]
            split = Split(str(location),kind,np.flatnonzero(keep & (group!=val)),
                          np.flatnonzero(group==val),np.flatnonzero(test))
            split.check(group,site)
            yield split
        return
    elif kind == "donor":
        blocks = [np.flatnonzero(group==d) for d in donors]
    else:
        raise ValueError(kind)
    for j, block in enumerate(blocks):
        k = (j+1) % len(blocks)
        fit = np.sort(np.concatenate([b for i,b in enumerate(blocks) if i not in (j,k)]))
        split = Split(str(donors[j]) if kind == "donor" else str(j+1),
                      kind, fit, np.sort(blocks[k]), np.sort(block))
        split.check(group,site)
        yield split


def load(folder: Path):
    with np.load(folder/"observations.npz",allow_pickle=False) as f:
        obs = dict(f)
    return sparse.load_npz(folder/"rna.npz").tocsr(),obs


def logcp(x):
    depth = np.asarray(x.sum(1)).ravel()
    if (depth <= 0).any():
        raise ValueError("Empty RNA library")
    y = sparse.diags(10000/depth) @ x
    return y.tocsr().log1p()


def select_genes(reference):
    z = logcp(reference).astype(np.float64)
    variance = np.asarray(z.power(2).mean(0)).ravel() - np.square(np.asarray(z.mean(0)).ravel())
    return np.sort(np.argsort(-variance,kind="stable")[:FEATURES])


def representations(x, split, seed):
    genes = select_genes(x[split.fit])
    cols = x[:,genes]
    ref, cal, test = (cols[k].toarray().astype(np.float32) for k in (split.fit, split.calibration, split.test))
    pca = PCA(n_components=DIM, svd_solver="randomized", random_state=seed)
    z = [logcp(sparse.csr_matrix(a)).toarray() for a in (ref, cal, test)]
    pca.fit(z[0])
    return genes, (ref,cal,test), [pca.transform(a) for a in z]


def label_subset(y, seed):
    # An idealized, class-stratified labeling budget that preserves the known ontology.
    rng = np.random.default_rng(seed)
    keep = np.zeros(len(y),bool)
    for label in np.unique(y):
        indices = np.flatnonzero(y == label)
        keep[rng.choice(indices, max(1, round(len(indices)/4)), replace=False)] = True
    return keep


def probabilities(p, temp):
    return softmax(np.log(np.maximum(p.astype(float),1e-15))/temp,axis=1)


def matrix_indices(labels, classes):
    index = {v:i for i,v in enumerate(classes)}
    return np.array([index.get(x,-1) for x in labels])


def calibrate(cal_p, y_cal, classes, test_p):
    indices = matrix_indices(y_cal, classes)
    keep = indices >= 0
    if not keep.any():
        raise ValueError("No supported calibration label")
    def nll(temp):
        p = probabilities(cal_p[keep],temp)
        return -np.log(p[np.arange(len(p)),indices[keep]]).mean()
    t = min(TEMPS,key=nll)
    threshold = np.quantile(probabilities(cal_p[keep],t).max(axis=1), .1, method="lower")
    return probabilities(test_p,t), dict(temperature=t, threshold=float(threshold),
                                         n_cal_supported=int(keep.sum()))


def supported_f1(y, pred, classes):
    include = np.isin(y, classes)
    return float(f1_score(y[include], pred[include], labels=np.unique(y[include]),
                          average="macro", zero_division=0))


def probe(latent, y, y_cal, keep):
    a,b,c = latent
    scaler = StandardScaler().fit(a)
    a,b,c = (scaler.transform(v) for v in (a,b,c))
    best = None
    for strength in C_GRID:
        lr = LogisticRegression(alpha=1/strength, solver="lbfgs", max_iter=500, tol=1e-5)
        lr.fit(a[keep],y[keep])
        score = supported_f1(y_cal, lr.predict(b), lr.classes_)
        if best is None or score > best[0]:
            best = score,lr
    lr = best[1]
    p, stats = calibrate(lr.predict_proba(b), y_cal, lr.classes_, lr.predict_proba(c))
    stats["C"] = 1/lr.alpha
    return lr.classes_, p, stats
