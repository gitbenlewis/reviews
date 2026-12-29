"""A small correlation, connectivity and prediction example on a public expression release."""
import argparse
import csv
import gzip
import json
from pathlib import Path

import numpy as np
from scipy.cluster.hierarchy import linkage, cut_tree
from scipy.spatial.distance import squareform
from sklearn.ensemble import ExtraTreesRegressor

from activity import regulon

REGULATORS = "STAT1 STAT2 IRF9 IRF1 STAT3 RELA NFKB1 MYC PAX5 SPI1 BCL11A BATF IRF7 STAT5A".split()
RESPONSE = "ISG15 MX1 IFIT1 IFIT3 OAS1 OAS2 IFI44 IFI44L RSAD2 DDX58 GBP1 IFITM1 IFITM3 TYK2".split()
GENES = REGULATORS + RESPONSE


def read_matrix(folder):
    with (folder / "E-GEUV-1.sdrf.txt").open() as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
        design = {r["Characteristics[individual]"]: (r["Characteristics[laboratory]"],
                  r["Characteristics[ancestry category]"]) for r in rows}
        keys = set(design)
        if any(design[r["Characteristics[individual]"]] != (r["Characteristics[laboratory]"],
               r["Characteristics[ancestry category]"]) for r in rows):
            raise ValueError("An individual has conflicting grouping information")
    with gzip.open(folder / "GSE96583_batch2.genes.tsv.gz", "rt") as f:
        mapping = {key: name for key, name in csv.reader(f, delimiter="\t") if name in GENES}
    panel, ids = {}, {}
    with gzip.open(folder / "GD462.GeneQuantRPKM.50FN.samplename.resk10.txt.gz", "rt") as f:
        people = next(f).strip().split("\t")[4:]
        if set(people) != keys or len(people) != len(keys):
            raise ValueError("Expression columns must match distinct manifest individuals")
        for line in f:
            key = line.partition("\t")[0]
            name = mapping.get(key.split(".")[0])
            if not name:
                continue
            if name in panel:
                raise ValueError("Ambiguous identifier " + name)
            ids[name] = key
            panel[name] = np.array(line.rstrip().split("\t")[4:], dtype=float)
    matrix = np.column_stack([panel[k] for k in GENES])
    if matrix.shape[0] != len(people) or not np.isfinite(matrix).all() or (matrix.std(axis=0) == 0).any():
        raise ValueError("Expected finite, varying features measured for each profile")
    return matrix, ids, [design[x] for x in people], len(rows)


def network(r):
    adj = ((1 + r) / 2)**4
    np.fill_diagonal(adj, 0)
    degree = adj.sum(axis=1)
    overlap = (adj @ adj + adj) / (np.minimum.outer(degree, degree) + 1 - adj)
    np.fill_diagonal(overlap, 1)
    clusters = cut_tree(linkage(squareform(1 - overlap, checks=False), method="average"),
                        n_clusters=3).ravel()
    return adj, overlap, clusters


def extract(folder):
    x, ids, strata, records = read_matrix(folder)
    corr = np.corrcoef(x.T)
    adj, tom, labels = network(corr)
    genes = []
    for i, gene in enumerate(GENES):
        members = labels == labels[i]
        z = x[:, members]
        z = (z - z.mean(axis=0)) / z.std(axis=0)
        pc1 = np.linalg.svd(z, full_matrices=False)[0][:, 0]
        if z.mean(axis=1) @ pc1 < 0:
            pc1 *= -1
        genes.append(dict(symbol=gene, id=ids[gene], candidate=gene in REGULATORS,
                          module=int(labels[i]+1), kME=round(float(np.corrcoef(pc1, x[:, i])[0, 1]), 6),
                          within=round(float(adj[i, members].sum()), 6)))
    rng = np.random.default_rng(91)
    same = np.zeros_like(labels[:, None] == labels[None, :], dtype=int)
    for _ in range(100):
        idx = rng.integers(len(x), size=len(x))
        _, _, boot = network(np.corrcoef(x[idx].T))
        same += (boot[:, None] == boot[None, :])
    # A transparent tree baseline, independent of any specific GRN package.
    importance = {}
    for target in RESPONSE:
        fit = ExtraTreesRegressor(n_estimators=256, max_features="sqrt", random_state=91,
                                  n_jobs=1, min_samples_leaf=3)
        fit.fit(x[:, :len(REGULATORS)], x[:, GENES.index(target)])
        importance[target] = dict(zip(REGULATORS, fit.feature_importances_.round(8).tolist()))
    centered = x - x.mean(axis=0)
    cross = centered.T @ centered
    programs = []
    for tf in ("STAT1", "STAT2", "IRF9", "IRF7"):
        prior = regulon(folder, tf)
        measured = {g: prior[g] for g in RESPONSE if g in prior}
        if not measured:
            continue
        z = centered / centered.std(axis=0)
        score = z[:, [GENES.index(g) for g in measured]] @ np.array(list(measured.values())) / len(measured)
        programs.append(dict(factor=tf, total=len(prior), mapped=len(measured),
                             positive=sum(v>0 for v in measured.values()),
                             correlation=round(float(np.corrcoef(score, x[:, GENES.index(tf)])[0, 1]), 6),
                             quartiles=np.quantile(score, [0.25, 0.5, 0.75]).round(5).tolist()))
    # Keep these diagnostics descriptive. The release is already processed.
    groups = []
    for key, name in enumerate(("Laboratory", "Ancestry category")):
        labels = np.array([r[key] for r in strata])
        adjusted = np.empty_like(centered)
        for group in set(labels):
            take = labels == group
            adjusted[take] = x[take] - x[take].mean(axis=0)
        groups.append(dict(name=name, levels=len(set(labels)),
                           example=round(float(np.corrcoef(adjusted[:, GENES.index("ISG15")],
                                                           adjusted[:, GENES.index("IFIT1")])[0, 1]), 7)))
    components = np.linalg.svd(centered / centered.std(axis=0), compute_uv=False)**2
    diagnostics = dict(records=records, groups=groups, variance=(components[:3]/components.sum()).round(6).tolist())
    return dict(n=len(x), panel=genes, corr=corr.round(8).tolist(), overlap=tom.round(6).tolist(),
                cross=cross.round(10).tolist(), diagnostics=diagnostics, programs=programs,
                stability=same.tolist(), scores=importance, refs=[9, 10, 14, 35, 36, 37, 38, 44, 45, 75, 90])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.write_text(json.dumps(extract(args.files), separators=(",", ":"), allow_nan=False) + "\n")
