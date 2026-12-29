"""Repeat the documented CellRank GPCCA state selection on the released forward kernel."""
import sys
from pathlib import Path

import cellrank as cr
import numpy as np
import scanpy as sc

folder, cache = map(Path, sys.argv[1:])
a = sc.read_h5ad(folder / "pancreas-kernel.h5ad")
np.random.seed(711)
kernel = cr.kernels.PrecomputedKernel(a.obsp["T_fwd"].copy(), adata=a)
model = cr.estimators.GPCCA(kernel)
model.compute_schur(n_components=20, method="brandts")
model.compute_macrostates(n_states=11, n_cells=30, cluster_key="clusters")
names = list(model.macrostates_memberships.names)
coarse = model.coarse_T.loc[names, names].to_numpy()
print("Persistence", list(zip(names, np.diag(coarse))), flush=True)
model.predict_terminal_states()
auto = list(model.terminal_states.cat.categories)
print("Automatic", auto, flush=True)
endpoints = ["Alpha", "Beta", "Epsilon", "Delta"]
model.set_terminal_states(states=endpoints, n_cells=30)
labels = model.terminal_states.astype(object).fillna("").to_numpy(dtype=str)
print("Selected", np.unique(labels, return_counts=True), flush=True)
model.compute_fate_probabilities(solver="direct", use_petsc=False, n_jobs=1)
result = model.fate_probabilities
probs = np.asarray(result)[:, [list(result.names).index(e) for e in endpoints]]
np.savez(cache / "gpcca.npz", names=np.asarray(names), auto=np.asarray(auto),
         coarse=coarse, labels=labels, endpoints=endpoints, reference=probs,
         keys=np.asarray(a.obs_names, dtype=str), memberships=np.asarray(model.macrostates_memberships))
print("Probability row residual", np.max(np.abs(probs.sum(1)-1)))
