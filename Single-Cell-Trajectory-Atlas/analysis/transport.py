"""Held-out, centroid-level interpolation on the serum arm of the WOT study."""
import sys
import json
from pathlib import Path
import h5py
import numpy as np
from scipy.sparse import csr_matrix, vstack
from scipy.spatial.distance import cdist
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA

def transport(a, b, cost, eps):
    kernel = np.exp(-cost/eps)
    u = np.ones_like(a)
    for it in range(20000):
        v = b / (kernel.T @ u)
        u = a / (kernel @ v)
        if it % 20 == 0:
            plan = u[:, None] * kernel * v[None,:]
            if np.max(np.abs(plan.sum(0)-b)) < 1e-10:
                np.testing.assert_allclose(plan.sum(1),a,atol=1e-10)
                return plan
    raise ValueError("Unconverged coupling")


def run(folder, output):
    with h5py.File(folder/"reprogramming.h5ad","r") as f:
        def obs(field):
            return f["obs/__categories/"+field].asstr()[:][f["obs/"+field][:]]
        day = obs("day").astype(float)
        serum = obs("serum") == "True"
        groups = [np.flatnonzero(serum & (day == d)) for d in (17, 17.5, 18)]
        if any(np.any(np.diff(ix) != 1) for ix in groups):
            raise ValueError("Release row order changed")
        g = f["X"]
        def load_rows(ix):
            ptr = g["indptr"][ix.min():ix.max()+2]
            selected = slice(ptr[0],ptr[-1])
            return csr_matrix((g["data"][selected],g["indices"][selected],ptr-ptr[0]),
                              shape=(len(ix),g.attrs["shape"][1]),dtype=float)
        train = vstack([load_rows(groups[i]) for i in (0,2)])
        variances = train.power(2).mean(0).A1-train.mean(0).A1**2
        hvg = np.argsort(-variances,kind="stable")[:1500]
        pc = PCA(n_components=20, random_state=711, svd_solver="arpack")
        reduced = pc.fit_transform(train[:,hvg])
        fit = KMeans(n_clusters=32, n_init=10, random_state=711).fit(reduced)
        middle = pc.transform(load_rows(groups[1])[:,hvg])
        codes = [fit.labels_[:len(groups[0])], fit.predict(middle), fit.labels_[len(groups[0]):]]
        growth = f["obs/cell_growth_rate"][groups[0][0]:groups[0][-1]+1]
        batches = obs("batch")[groups[1]]
        markers = obs("cell_sets")[np.r_[groups[0],groups[2]]]
    centers = fit.cluster_centers_
    labels = []
    for j in range(len(centers)):
        cats,n = np.unique(markers[fit.labels_==j],return_counts=True)
        labels.append(str(cats[np.argmax(n)]))
    def distribution(index, weights=None):
        x = np.bincount(index,weights=weights,minlength=len(centers))
        return x/x.sum()
    a, held, b = [distribution(c) for c in codes]
    by_batch = [distribution(codes[1][batches==k]) for k in np.unique(batches)]
    counts = [np.bincount(c,minlength=len(centers)).tolist() for c in codes]
    cost = cdist(centers,centers,"sqeuclidean")
    scale = np.median(cost[cost > 0])
    midpoints = ((centers[:,None,:]+centers[None,:,:])/2).reshape(-1,centers.shape[1])
    # A midpoint is exactly equidistant from its parents. Split tied assignments
    # symmetrically so BLAS rounding cannot send the entire pair to one parent.
    dist = cdist(midpoints,centers,"sqeuclidean")
    ties = np.isclose(dist, dist.min(axis=1, keepdims=True), atol=1e-10, rtol=1e-10)
    midpoint_bins = [np.flatnonzero(row).tolist() for row in ties]
    weights_mid = ties / ties.sum(axis=1, keepdims=True)
    def tv(p,q):
        return float(np.abs(p-q).sum()/2)
    def comparison(pred):
        return {"distribution":pred.round(10).tolist(),"tv":round(tv(pred,held), 12),
                "batch":[round(tv(pred,bm), 12) for bm in by_batch]}
    runs = {"mixture":comparison((a+b)/2)}
    for key,eps,weights in [("balanced",.1,None), ("diffuse",.3,None), ("growth",.1,growth)]:
        source = distribution(codes[0],weights)
        plan = transport(source,b,cost,eps*scale)
        pred = np.sum(plan.reshape(-1,1)*weights_mid, axis=0)
        np.testing.assert_allclose(pred.sum(), 1, atol=1e-9)
        runs[key] = dict(comparison(pred), eps=eps, mass=plan.round(11).tolist())
    print("Serum support",list(map(len,groups)), "TV",{k:d["tv"] for k,d in runs.items()})
    output.write_text(json.dumps({"counts":counts, "runs":runs, "labels":labels,
                                  "centers":centers[:,:2].round(5).tolist(),
                                  "bins":midpoint_bins},
                                 separators=(",",":"),allow_nan=False)+"\n")


if __name__=="__main__":
    run(*map(Path,sys.argv[1:]))
