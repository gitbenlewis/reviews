"""Audit a sparse forward kernel and solve first-hit probabilities at fixed boundaries."""
import json
from pathlib import Path
import sys

import anndata as ad
import cellrank as cr
import h5py
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import splu


def first_hit(p, labels, endpoints):
    if (p.data < 0).any() or not np.isfinite(p.data).all():
        raise ValueError("Invalid transition weights")
    np.testing.assert_allclose(p.sum(axis=1).A1, 1, rtol=0, atol=1e-7)
    boundary = np.column_stack([labels == e for e in endpoints])
    active = ~boundary.any(axis=1)
    # Reachability via reverse edges. A closed class without a sink invalidates a complete solution.
    reachable = ~active
    while True:
        extended = reachable | (p @ reachable.astype(float) > 0)
        if np.array_equal(reachable, extended):
            break
        reachable = extended
    if not np.all(reachable):
        raise ValueError("Incomplete boundary coverage")
    lhs = sparse.eye(active.sum(), format="csc") - p[active][:, active].tocsc()
    rhs = np.column_stack((p[active] @ boundary, np.ones(active.sum())))
    sol = splu(lhs).solve(rhs)
    err = np.max(np.abs(lhs @ sol - rhs), axis=0)
    probs = boundary.astype(float)
    probs[active] = sol[:,:-1]
    steps = np.zeros(p.shape[0])
    steps[active] = sol[:,-1]
    np.testing.assert_allclose(probs.sum(axis=1), 1, rtol=0, atol=1e-7)
    if probs.min() < -1e-9 or probs.max()>1+1e-9 or not np.isfinite(steps).all() or steps.min()<0:
        raise ValueError("Invalid first-hit result")
    return probs, steps, err


def main(folder, work, dest):
    ordering = np.load(work/"orders.npz")
    gp = np.load(work/"gpcca.npz")
    with h5py.File(folder/"pancreas-kernel.h5ad","r") as f:
        keys = f["obs/index"].asstr()[:]
        np.testing.assert_array_equal(keys, ordering["keys"])
        np.testing.assert_array_equal(keys, gp["keys"])
        g = f["obsp/T_fwd"]
        v = sparse.csr_matrix(tuple(g[k][:] for k in ("data","indices","indptr")), shape=tuple(g.attrs["shape"]))
        xy, disp = [f["obsm"][k][:].astype(float) for k in ("X_umap","T_fwd_umap")]
        annotations = f["obs/clusters/categories"].asstr()[:][f["obs/clusters/codes"][:]]
        np.testing.assert_array_equal(annotations, ordering["groups"])
    a = ad.AnnData(sparse.csr_matrix((len(keys),1)))
    a.obs["dpt"] = ordering["times"][:,0]
    a.obsp["connectivities"] = sparse.load_npz(work/"conn.npz").astype(float)
    kernel = cr.kernels.PseudotimeKernel(a,time_key="dpt")
    kernel.compute_transition_matrix(threshold_scheme="soft",n_jobs=1,show_progress_bar=False)
    pt = kernel.transition_matrix.tocsr().astype(float)
    groups = ["Ngn3 low EP", "Ngn3 high EP", "Fev+", "Alpha", "Beta", "Epsilon", "Delta"]
    ends = gp["endpoints"].tolist()
    runs = {}
    for key, matrix in [("velocity", v), ("order", pt), ("mixed", (v + pt)*0.5)]:
        for n in [4,3]:
            probs, steps, err = first_hit(matrix, gp["labels"], ends[:n])
            if n == 4 and key == "velocity":
                print("CellRank maximum difference", np.abs(probs-gp["reference"]).max())
                np.testing.assert_allclose(probs, gp["reference"],rtol=0,atol=1e-8)
            runs[key+str(n)] = {"p":probs.round(8).tolist(),"steps":steps.round(4).tolist(),
                "error":float(err[:-1].max()),"stepError":float(err[-1])}
            print(key,n,"steps",np.round(np.quantile(steps,[0,.5,1]),2),"residual",err.max())
    # Round only for the released display, after solving on the complete floating-point matrix.
    result = {"audit":json.loads((work/"audit.json").read_text()),"groups":groups,
              "xy":xy.round(5).tolist(),"arrow":disp.round(7).tolist(),
              "group":[groups.index(k) for k in annotations],
              "times":ordering["times"].round(7).tolist(),"keep":ordering["keep"].round(6).tolist(),
              "names":gp["names"].tolist(),"macro":gp["memberships"].round(6).tolist(),
              "coarse":gp["coarse"].round(8).tolist(),"automatic":gp["auto"].tolist(),
              "ends":ends,"boundary":[ends.index(k) if k else -1 for k in gp["labels"]],
              "ptr":v.indptr.tolist(),"indices":v.indices.tolist(),"mass":v.data.round(10).tolist(),
              "runs":runs}
    dest.write_text(json.dumps(result, separators=(",",":"),allow_nan=False)+"\n")


if __name__ == "__main__":
    main(*map(Path,sys.argv[1:]))
