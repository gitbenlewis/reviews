"""Audit two E15.5 releases and vary the root or the sampled cohort one at a time."""
from pathlib import Path
import json
import sys

import anndata as ad
import h5py
import numpy as np
import pandas as pd
import scanpy as sc
from scipy import sparse
from scipy.stats import spearmanr

GENES = ["Cpe", "Nnat", "Actn4", "Ppp3ca", "Ins2", "Gcg", "Ghrl", "Sst", "Fev", "Neurog3", "Ins1", "Mki67"]


def counts(h, layer):
    group = h["layers"][layer]
    shape = group.attrs.get("shape", group.attrs.get("h5sparse_shape"))
    x = sparse.csr_matrix(tuple(group[k][:] for k in ("data", "indices", "indptr")), shape=tuple(shape))
    x.sum_duplicates()
    x.sort_indices()
    if not np.isfinite(x.data).all() or x.data.min() < 0 or not np.all(x.data == x.data.astype(int)):
        raise ValueError("Expected observed counts")
    return x.astype(np.float64)


def releases(full, raw):
    key = np.asarray(full["obs"]["index"], dtype=str)
    ref = raw["obs/index"].asstr()[:]
    genes = list(raw["var/index"].asstr()[:])
    np.testing.assert_array_equal(np.asarray(full["var"]["index"], dtype=str), genes)
    suffix = {s[16:] for s in ref}
    short = [s[:16] for s in ref]
    if len(suffix) != 1 or len(next(iter(suffix))) != 4 or len(set(short)) != len(ref) or len(set(key)) != len(key):
        raise ValueError("The release-specific crosswalk is no longer valid")
    subset = pd.Index(key).get_indexer(short)
    if (subset < 0).any():
        raise ValueError("Unmatched observations")
    raw_genes = [genes.index(g) for g in GENES]
    pooled = None
    totals, values = {}, {}
    for layer in ("spliced","unspliced"):
        f = counts(full, layer)
        r = counts(raw, layer)
        if (f[subset] != r).nnz:
            raise ValueError("Different molecules in the shared cohort")
        totals[layer] = [int(f.sum()), int(r.sum())]
        values[layer] = r[:, raw_genes].toarray().astype(int)
        pooled = f if pooled is None else pooled + f
    group = raw["obs/__categories/clusters"].asstr()[:][raw["obs/clusters"][:]]
    earlier = full["uns/clusters_categories"].asstr()[:][full["obs"]["clusters"]]
    np.testing.assert_array_equal(group, np.where(earlier[subset] == "Pre-endocrine", "Fev+", earlier[subset]))
    return pooled, subset, group, earlier, ref, totals, values


def graph(x, groups):
    a = ad.AnnData(x.copy())
    a.obs["group"] = pd.Categorical(groups)
    sc.pp.pca(a, n_comps=30, random_state=711, svd_solver="arpack")
    sc.pp.neighbors(a, n_neighbors=20, use_rep="X_pca", method="umap", random_state=711)
    sc.tl.diffmap(a, n_comps=15, random_state=711)
    sc.tl.paga(a, groups="group")
    return a


def central(a, name):
    rows = np.flatnonzero(a.obs["group"].to_numpy() == name)
    z = a.obsm["X_pca"][rows]
    return int(rows[np.argmin(np.sum((z-z.mean(axis=0))**2, axis=1))])


def dpt(a, i):
    a.uns["iroot"] = int(i)
    sc.tl.dpt(a, n_dcs=10)
    return a.obs["dpt_pseudotime"].to_numpy().copy().astype(float)


def main(folder, work):
    with h5py.File(folder/"pancreas-full.h5ad") as full, h5py.File(folder/"pancreas-raw.h5ad") as raw:
        x, subset, groups, original, keys, totals, values = releases(full, raw)
        pal = raw["obs/palantir_pseudotime"][:]
    x = sparse.diags(1e4 / x.sum(axis=1).A1) @ x
    x.data = np.log1p(x.data)
    common = x[subset]
    variance = common.power(2).mean(0).A1 - common.mean(0).A1**2
    x = x[:, np.argsort(-variance, kind="stable")[:2000]]
    shared = graph(x[subset], groups)
    larger = graph(x, original)
    roots = [central(shared, label) for label in ("Ngn3 low EP","Ngn3 high EP","Beta")]
    order = [dpt(shared, r) for r in roots]
    order.extend([dpt(larger, subset[roots[0]])[subset], dpt(larger, central(larger, "Ductal"))[subset], pal])
    times = np.stack(order, axis=1)
    print("Origins", roots, "nonfinite", (~np.isfinite(times)).sum(0), flush=True)
    distances = shared.obsp["distances"]
    full_distances = larger.obsp["distances"][subset][:, subset]
    retained = distances.sign().multiply(full_distances.sign()).sum(1).A1
    keep = retained / distances.getnnz(axis=1)
    rho = [float(spearmanr(times[:,0], col, nan_policy="omit").statistic) for col in times.T]
    print("Order correlations", rho, "mean neighbor overlap", float(keep.mean()))
    audit = {"totals":totals, "roots":roots, "groups":list(shared.obs.group.cat.categories),
             "paga":shared.uns["paga"]["connectivities"].toarray().round(5).tolist(), "correlations":rho,
             "cohort":[[str(g),int((original==g).sum()),int((original[subset]==g).sum())] for g in np.unique(original)]}
    (work/"audit.json").write_text(json.dumps(audit))
    np.savez(work/"orders.npz",keys=np.asarray(keys,dtype=str), times=times, groups=np.asarray(groups,dtype=str),
             genes=GENES, keep=keep, **values)
    sparse.save_npz(work/"conn.npz", shared.obsp["connectivities"])


if __name__ == "__main__":
    main(*map(Path,sys.argv[1:]))
