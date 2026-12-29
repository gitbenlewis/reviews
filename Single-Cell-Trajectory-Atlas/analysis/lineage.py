"""Out-of-fold prediction of recovered LARRY day-6 relatives using only day-2 profiles."""
import argparse
import gzip
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.io import mmread
from sklearn.decomposition import PCA
from sklearn.model_selection import KFold
from sklearn.neighbors import NearestNeighbors


def read_early(folder, meta, assignment, early, eligible):
    # A file-order lookup avoids materializing the 177 million entry expression matrix.
    target = np.full(len(meta), -1, dtype=int)
    usable = early & np.isin(assignment, eligible)
    target[usable] = np.searchsorted(eligible, assignment[usable])
    with gzip.open(folder / "genes.txt.gz", "rt") as genes:
        n_genes = sum(1 for line in genes if line.strip())
    result = np.zeros((len(eligible), n_genes), dtype=np.float64)
    with gzip.open(folder / "expression.mtx.gz", "rt") as stream:
        nrows, ncols, entries = map(int, next(x for x in stream if not x.startswith("%")).split())
        if (nrows, ncols) != (len(meta), n_genes):
            raise ValueError("Check the source row and gene axes")
        read = 0
        for block in pd.read_csv(stream, sep=r"\s+", header=None, chunksize=700000):
            rows, cols, val = (a.to_numpy() for _, a in block.items())
            if rows.min() < 1 or rows.max() > nrows or cols.min() < 1 or cols.max() > ncols:
                raise ValueError("Unmatched Matrix Market coordinates")
            ix = target[rows - 1]
            keep = ix >= 0
            np.add.at(result, (ix[keep], cols[keep] - 1), val[keep])
            read += len(rows)
        if read != entries:
            raise ValueError("Incomplete coordinate stream")
    if not np.isfinite(result).all() or result.min() < 0 or result.sum(axis=1).min() <= 0:
        raise ValueError("Invalid day-2 profile")
    result /= np.bincount(target[usable])[:, None]
    result /= result.sum(axis=1, keepdims=True)
    return np.sqrt(result, out=result)


def predict(x, y, strata):
    prediction, baseline, pooled = [np.zeros_like(y) for _ in range(3)]
    folds = np.zeros(len(y), dtype=int)
    for fold, (train, test) in enumerate(KFold(5, shuffle=True, random_state=711).split(x), 1):
        if np.intersect1d(test, train).size:
            raise ValueError("Repeated clone")
        folds[test] = fold
        selected = np.argsort(-x[train].var(axis=0), kind="stable")[:1500]
        pca = PCA(n_components=30, random_state=711, svd_solver="randomized")
        z = pca.fit_transform(x[np.ix_(train, selected)])
        held = pca.transform(x[np.ix_(test, selected)])
        model = NearestNeighbors(n_neighbors=30, algorithm="brute").fit(z)
        nearest = model.kneighbors(held, return_distance=False)
        prediction[test] = y[train[nearest]].mean(axis=1)
        pooled[test] = y[train].mean(axis=0)
        for category in np.unique(strata[test]):
            tr = train[strata[train] == category]
            idx = test[strata[test] == category]
            baseline[idx] = y[tr].mean(axis=0) if len(tr) >= 10 else pooled[idx]
    if not np.all(folds):
        raise ValueError("Unassigned fold")
    return prediction, baseline, pooled, folds


def run(folder, cache, output):
    meta = pd.read_csv(folder / "metadata.tsv.gz", sep="\t")
    with gzip.open(folder / "clones.mtx.gz", "rb") as stream:
        mat = mmread(stream).tocsr()
    if mat.shape[0] != len(meta) or np.max(np.diff(mat.indptr)) > 1 or (mat.data != 1).any():
        raise ValueError("Expected one binary assignment at most per row")
    ids = np.full(len(meta), -1, dtype=int)
    ids[mat.nonzero()[0]] = mat.indices
    day = meta["Time point"].to_numpy()
    labeled = ids >= 0
    early, late = day == 2, day == 6
    populations = meta["Starting population"].to_numpy()
    labels = meta["Cell type annotation"].to_numpy()
    if meta[["Cell type annotation", "Starting population", "Time point"]].isna().any().any():
        raise ValueError("Missing study annotation")
    nc = mat.shape[1]
    def counts(mask):
        return np.bincount(ids[labeled & mask], minlength=nc)
    def mixed(mask):
        return np.sum([counts(mask & (populations == p)) > 0 for p in np.unique(populations)], axis=0) > 1
    early_n = counts(early)
    observed = counts(late)
    eligible = np.flatnonzero((early_n > 0) & (observed > 0))
    bins = ["Monocyte", "Neutrophil", "Other", "Undifferentiated"]
    endpoint = np.where(np.isin(labels, [bins[0], bins[1], bins[3]]), labels, "Other")
    later = np.stack([counts(late & (endpoint == typ))[eligible] for typ in bins], axis=1)
    y = later / observed[eligible, None]
    strata = np.where(mixed(early), "Mixed", np.where(counts(early & (populations == "Lin-Kit+Sca1+")) > 0, "LSK", "LK"))[eligible]
    exclusions = mixed(np.ones(len(ids), dtype=bool))
    recovery = []
    for level in ("Starting population", "Library"):
        for key in sorted(set(meta[level][early])):
            sel = early & (meta[level].to_numpy() == key)
            seen = counts(sel) > 0
            recovery.append([level, str(key), int(sel.sum()), int((labeled & sel).sum()), int(seen.sum()), int((seen & (observed > 0)).sum())])
    meta_audit = dict(cells=len(meta), clones=nc, assigned=int(labeled.sum()),
                      mixed=int(exclusions.sum()), earlyClones=int((early_n > 0).sum()),
                      both=len(eligible), mature=int((later[:, :3].sum(1) > 0).sum()),
                      myeloid=int((later[:, :2].sum(1) > 0).sum()), recovery=recovery,
                      days=[[d, int((day == d).sum()), int(((day == d) & labeled).sum()),
                             int((counts(day == d) > 0).sum())] for d in (2, 4, 6)])
    print("Recovery", {k:v for k,v in meta_audit.items() if k != "recovery"}, flush=True)
    if cache is not None and cache.exists():
        tmp = np.load(cache)
        np.testing.assert_array_equal(eligible, tmp["eligible"])
        x = tmp["x"]
    else:
        x = read_early(folder, meta, ids, early, eligible)
        if cache is not None:
            np.savez(cache, x=x, eligible=eligible)
    pred, baseline, pooled, fold = predict(x, y, strata)
    losses = np.stack([((arr - y)**2).sum(1) for arr in [pred, baseline, pooled]], axis=1)
    rng = np.random.default_rng(711)
    delta = losses[:, 0] - losses[:, 1]
    boot = rng.choice(delta, size=(2000, len(delta)), replace=True).mean(1)
    print("Equal-clone losses", losses.mean(0), "difference", delta.mean(), "bootstrap", np.percentile(boot, [2.5,97.5]))
    # Randomize public display order independently of the source clone index.
    order = np.random.default_rng(922).permutation(len(y))
    rows = [[int(fold[i]), strata[i], int(early_n[eligible[i]]), int(exclusions[eligible[i]]),
             *later[i].tolist(), *pred[i].round(8).tolist(), *baseline[i].round(8).tolist(),
             *pooled[i].round(8).tolist()] for i in order]
    result = {"audit": meta_audit, "bins": bins, "scores": losses.mean(0).round(8).tolist(),
              "interval": np.percentile(boot, [2.5, 97.5]).round(8).tolist(), "rows":rows}
    output.write_text(json.dumps(result, separators=(",", ":"), allow_nan=False)+"\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, help="Optional private cache for the same verified study files")
    args = parser.parse_args()
    run(args.inputs, args.cache, args.output)
