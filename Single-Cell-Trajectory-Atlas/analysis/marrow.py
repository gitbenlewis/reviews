"""Anchor the public Palantir tutorial to the verified order of the marrow matrix."""
import sys
from unittest.mock import patch
from scipy.stats import entropy
from palantir.presults import PResults
from pathlib import Path

import anndata as ad
import numpy as np
import palantir
import pandas as pd
import scanpy as sc
from scipy.sparse import csr_matrix, vstack
from sklearn.cluster import KMeans

folder, work = map(Path, sys.argv[1:])
matrices, cells = [], []
for frame in pd.read_csv(folder/"marrow.csv.gz", index_col=0, chunksize=128, dtype={0:str}):
    cells.extend(frame.index)
    matrices.append(csr_matrix(frame.to_numpy(dtype=np.float64)))
if len(set(cells)) != len(cells) or not frame.columns.is_unique:
    raise ValueError("Ambiguous row or feature names")
a = ad.AnnData(vstack(matrices), var=pd.DataFrame(index=frame.columns))
del matrices
# Zero-based indices keyed to the pinned input, in tutorial DC/Mono/Ery order.
terminals = pd.Series(["DC", "Mono", "Ery"], index=a.obs_names[[2329, 2446, 1192]])
root = 2693
sc.pp.normalize_total(a, target_sum=None)
palantir.preprocess.log_transform(a)
sc.pp.highly_variable_genes(a, n_top_genes=1500, flavor="cell_ranger")
sc.pp.pca(a, n_comps=50, random_state=711)
pc = a.obsm["X_pca"]
if not np.isfinite(pc).all():
    raise ValueError("Non-finite embedding")
palantir.utils.run_diffusion_maps(a, n_components=5, seed=711)
palantir.utils.determine_multiscale_space(a)
sc.pp.neighbors(a, n_neighbors=20, use_rep="X_pca", random_state=711)
sc.tl.umap(a, random_state=711)
clusters = KMeans(n_clusters=12, n_init=10, random_state=711).fit_predict(pc[:, :10])
print("Root and endpoint clusters",clusters[[root,2329,2446,1192]],flush=True)
np.savetxt(work/"marrow-pc.csv", np.column_stack((clusters, pc[:,:10])), delimiter=",", fmt="%.9g")
marker_names = ["CD34","GATA1","MPO","IRF8","LYZ","HBB","CD14","CD79A"]
markers = a[:, marker_names].X.toarray()
high = np.flatnonzero(markers[:,0] >= np.quantile(markers[:,0],.95))
alt = high[np.argmin(np.sum((pc[high]-pc[high].mean(0))**2, axis=1))]
results = {}
# In 1.4.6 PResults sets values below .01 to zero in place, after entropy was computed.
# Preserve a read-only snapshot at the boundary, then call the unmodified constructor.
snapshot = {}
def capture(*args):
    snapshot["probs"] = args[2].copy()
    return PResults(*args)

for key, start in [("main",root),("alternate",alt)]:
    with patch("palantir.presults.PResults", side_effect=capture):
        palantir.core.run_palantir(a, a.obs_names[start], num_waypoints=500, n_jobs=1,
                                   terminal_states=terminals.copy(), use_early_cell_as_start=True,
                                   save_as_df=True, seed=711)
    reported = a.obsm["palantir_fate_probabilities"][["DC","Mono","Ery"]].to_numpy()
    probs = snapshot["probs"].loc[a.obs_names,terminals.index].to_numpy()
    np.testing.assert_allclose(np.where(probs < .01, 0, probs), reported)
    np.testing.assert_allclose(entropy(probs,axis=1), a.obs["palantir_entropy"],atol=1e-8)
    print("Largest mass hidden by the package cutoff", float((probs-reported).sum(1).max()))
    pt = a.obs["palantir_pseudotime"].to_numpy()
    if probs.min() < -1e-7 or not np.isfinite(pt).all():
        raise ValueError("Invalid Palantir estimate")
    np.testing.assert_allclose(probs.sum(axis=1),1,atol=1e-5)
    results[key] = np.column_stack((pt,probs,a.obs["palantir_entropy"].to_numpy()))
    print(key,start,pt[start],pt.min(),pt.max(),probs.mean(0),flush=True)
np.savez(work/"marrow.npz",xy=a.obsm["X_umap"], roots=[root,alt], anchor=[2329,2446,1192],
         markers=markers, genes=marker_names, clusters=clusters, **results)
