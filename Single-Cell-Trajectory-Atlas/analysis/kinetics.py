"""Compare the supplied dynamical estimates to two scVelo refits of the same five genes."""
from pathlib import Path
import json
import sys

import anndata as ad
import h5py
import numpy as np
import pandas as pd
import scvelo as scv
from scipy.sparse import csr_matrix

folder, work, output = map(Path, sys.argv[1:])
source = np.load(work / "orders.npz")
panel = source["genes"].tolist()
fit_genes = panel[:5]


def graph(group):
    return csr_matrix(tuple(group[k][:] for k in ("data", "indices", "indptr")),shape=tuple(group.attrs["shape"]))


def array(x):
    return [round(float(a), 6) if np.isfinite(a) else None for a in x]


with h5py.File(folder/"pancreas-kernel.h5ad","r") as f:
    np.testing.assert_array_equal(source["keys"], f["obs/index"].asstr()[:])
    genes = f["var/index"].asstr()[:].tolist()
    loc = [genes.index(g) for g in fit_genes]
    take = lambda name: np.column_stack([f["layers"][name][:,j] for j in loc])
    small = ad.AnnData(take("Ms"), var=pd.DataFrame(index=fit_genes))
    for layer in ("spliced","unspliced","Ms","Mu"):
        if hasattr(f["layers"][layer], "shape"):
            small.layers[layer] = take(layer)
        else:
            small.layers[layer] = graph(f["layers"][layer])[:,loc]
    for kind in ["connectivities","distances"]:
        small.obsp[kind] = graph(f["obsp"][kind])
    small.uns["neighbors"] = {"connectivities_key":"connectivities","distances_key":"distances",
                              "params":{"n_neighbors":int(f["uns/neighbors/params/n_neighbors"][()])}}
    np.random.seed(711)
    scv.tl.velocity(small, mode="deterministic", vkey="steady", use_highly_variable=False)
    scv.tl.recover_dynamics(small, var_names=fit_genes, use_raw=False, max_iter=10,
                            fit_connected_states=True, n_jobs=1, show_progress_bar=False)
    scv.tl.velocity(small, mode="dynamical", use_highly_variable=False)
    if small.uns["velocity_params"]["mode"] != "dynamical":
        raise ValueError("scVelo switched estimation mode")
    records = []
    for index, name in enumerate(panel):
        item = {"name":name, "s":source["spliced"][:,index].tolist(), "u":source["unspliced"][:,index].tolist(),
                "status":"outside", "fit":None}
        if name in genes:
            j = genes.index(name)
            item["ms"], item["mu"] = [array(f["layers"][l][:,j]) for l in ("Ms","Mu")]
            score = f["var/fit_likelihood"][j]
            if np.isfinite(score):
                item["fit"] = round(float(score),6)
                item["status"] = "included" if f["var/velocity_genes"][j] else "excluded"
                item["v"] = array(f["layers/velocity"][:,j])
                item["slope"] = round(float(f["var/fit_gamma"][j]/f["var/fit_beta"][j]),6)
            else:
                item["status"] = "unfitted"
        if name in fit_genes:
            j = fit_genes.index(name)
            for key, layer in [("steady","steady"),("refit","velocity")]:
                v = small.layers[layer][:,j]
                if not np.all(np.isfinite(v)):
                    raise ValueError("Non-finite refit for "+name)
                item[key] = array(v)
            print(name, "source and refit sign agreement", np.mean(np.sign(item["v"]) == np.sign(item["refit"])))
        records.append(item)
output.write_text(json.dumps(records, separators=(",",":"), allow_nan=False)+"\n")
