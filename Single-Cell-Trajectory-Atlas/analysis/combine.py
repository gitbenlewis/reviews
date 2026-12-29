"""Export only anonymous, consistently keyed human marrow calculations."""
import sys
import json
from pathlib import Path

import numpy as np
from scipy.stats import spearmanr, entropy

work, output = map(Path, sys.argv[1:])
p = np.load(work/"marrow.npz")
curves = json.loads((work/"curves.json").read_text())
sling = np.loadtxt(work/"curves.csv", delimiter=",")
n = len(p["xy"])
if sling.shape != (n,6):
    raise ValueError("The exported branch columns do not match the cohort")
rho = []
for i in range(3):
    valid = np.isfinite(sling[:,i])
    rho.append(float(spearmanr(p["main"][valid,0], sling[valid,i]).statistic))
print("Within-curve ranks",rho)
np.testing.assert_allclose(entropy(p["main"][:,1:4], axis=1),p["main"][:,4],atol=1e-7)
for key in p.keys():
    if p[key].dtype.kind == "f" and not np.all(np.isfinite(p[key])):
        raise ValueError("Non-finite values in "+key)
out = {k:p[k].astype(float).round(7).tolist() if p[k].dtype.kind == "f" else p[k].tolist() for k in p.keys()}
out.update(curves=curves, correlations=rho,
           sling=[[round(x,6) if np.isfinite(x) else None for x in row] for row in sling])
output.write_text(json.dumps(out, separators=(",",":"), allow_nan=False)+"\n")
