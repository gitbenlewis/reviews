"""Stream the public GEO matrices. Run from the chapter with INPUTS and SCRATCH."""
import argparse
import csv
import gzip
import json
from pathlib import Path

import numpy as np
import pandas as pd


def save(name, data):
    Path("data").mkdir(exist_ok=True)
    Path(f"data/{name}.json").write_text(json.dumps(data, ensure_ascii=False, allow_nan=False,
                                                  separators=(",", ":")) + "\n")


def harmonize(genes):
    mapped = ["ACKR3" if gene == "CXCR7" else gene for gene in genes]
    if len(set(mapped)) != len(mapped):
        raise ValueError("Reconcile duplicate gene symbols before aggregation")
    return mapped


def summary(x):
    x = np.sort(x)
    n = len(x)
    q = np.quantile(x, [.25, .5, .75], method="linear")
    k = n // 10
    return dict(positive=int((x > 0).sum()), mean=round(x.mean(), 6),
                trim=round(x[k:n-k].mean(), 6), quartiles=q.round(6).tolist(),
                tri=round((q[0] + 2*q[1] + q[2])/4, 6),
                bins=np.bincount(np.ceil(np.minimum(x, 8)).astype(int), minlength=9).tolist())


def partition(a, b):
    return np.bincount((a > 0).astype(int) + 2*(b > 0), minlength=4).tolist()


def primary(inputs, scratch):
    panel = "TGFB1 TGFB2 TGFB3 TGFBR1 TGFBR2 TGFBR3 TGFBI ACVR1 ACVR1B INHBA CXCL12 CXCR4 CXCR7 FGF7 FGFR2 SERPINE1".split()
    selected, genes = {}, []
    with gzip.open(inputs / "primary.txt.gz", "rt") as source, (scratch / "primary.f64").open("wb") as check:
        ids, _, node, cancer, noncancer, label = [np.array(next(source).rstrip("\r\n").split("\t")[1:]) for _ in range(6)]
        if len(set(ids)) != len(ids) or not all(len(x) == len(ids) for x in (node, cancer, noncancer, label)):
            raise ValueError("Ambiguous cell metadata")
        if not all(set(x) <= {"0", "1"} for x in (node, cancer, noncancer)) or ((cancer == "1") & (noncancer == "1")).any():
            raise ValueError("Check classification fields")
        totals = np.zeros(len(ids))
        for row in source:
            name, rna = row.rstrip("\r\n").split("\t", 1)
            name = name.strip("'")
            values = np.fromstring(rna, sep="\t")
            if values.size != len(ids) or not np.isfinite(values).all() or values.min() < 0:
                raise ValueError(name)
            totals += 10 * (np.exp2(values) - 1)
            genes.append(name)
            values.astype("<f8", copy=False).tofile(check)
            if name in panel:
                selected[name] = values
    if not np.allclose(totals, 1e6, rtol=.001):
        raise ValueError((totals.min(), totals.max()))
    harmonize(genes)
    (scratch / "genes.txt").write_text("\n".join(genes) + "\n")
    pd.DataFrame(dict(cell=ids, node=node, malignant=cancer, label=label)).to_csv(scratch / "key.tsv", sep="\t", index=False)
    out = dict(cells=len(ids), genes=len(genes), tpmRange=[round(totals.min(), 1), round(totals.max(), 1)], sites={})
    for site, code in (("Primary tumor", "0"), ("Lymph node", "1")):
        keep = node == code
        record = dict(n=int(keep.sum()), noncancer=int((keep & (noncancer == "1")).sum()),
                      ambiguous=int((keep & (noncancer == "0") & (cancer == "0")).sum()),
                      otherLabel=int((keep & (label == "-Fibroblast")).sum()), groups={})
        for name, mask in (("Fibroblast", label == "Fibroblast"), ("Malignant", cancer == "1"), ("T cell", label == "T cell")):
            include = keep & mask
            if include.any():
                vals = {g: x[include] for g, x in selected.items()}
                record["groups"][name] = dict(n=int(include.sum()), stats={g: summary(x) for g, x in vals.items()},
                                               joint=partition(vals["TGFBR1"], vals["TGFBR2"]))
        out["sites"][site] = record
        print(site, {g: (s["n"], s["joint"]) for g, s in record["groups"].items()})
    print(len(genes), out["tpmRange"], set(panel) - selected.keys())
    save("expression", out)


def paired(inputs, scratch):
    meta = pd.read_csv(inputs / "paired-meta.txt.gz", sep="\t", index_col=0)
    fields = ["patient", "tum.norm", "level1_celltype", "level2_celltype", "nCount_RNA", "nFeature_RNA"]
    if not meta.index.is_unique or meta[fields].isna().any().any():
        raise ValueError("Review cell annotations")
    tissue = meta["tum.norm"]
    labels = ["Fibroblast", "Epithelial", "Tcell", "Mac", "CD1C", "LC", "Endothelial Cell"]
    people = sorted(meta.patient.unique(), key=lambda p: int(p[1:]))
    if not (pd.crosstab(meta.patient, tissue)[["Normal", "Tumor"]] > 0).all().all():
        raise ValueError("Unpaired specimens")
    levels = pd.MultiIndex.from_product([people, ["Normal", "Tumor"], labels])
    codes = levels.get_indexer(pd.MultiIndex.from_frame(meta[fields[:3]]))
    def aggregate(values):
        return np.bincount(codes + 1, weights=values, minlength=len(levels) + 1)[1:].astype(np.int64)
    sizes = aggregate(np.ones(len(meta)))
    genes, counts, features = set(), np.zeros(len(meta), dtype=np.int64), np.zeros(len(meta), dtype=np.int64)
    panel = {}
    with gzip.open(inputs / "paired.txt.gz", "rt") as stream, (scratch / "pseudobulk.tsv").open("w") as sums:
        header = [next(csv.reader([next(stream)], delimiter="\t")) for _ in range(3)]
        if header[0] != list(meta.index) or ["P" + x for x in header[1][1:]] != list(meta.patient):
            raise ValueError("Cell or participant mismatch")
        if header[2][1:] != list(tissue.map({"Normal": "0", "Tumor": "1"})):
            raise ValueError("Tissue mismatch")
        writer = csv.writer(sums, delimiter="\t", lineterminator="\n")
        writer.writerow(["gene", *range(len(sizes))])
        for line in stream:
            symbol, rna = line.rstrip("\r\n").split("\t", 1)
            gene = symbol.strip('"')
            values = np.fromstring(rna, dtype=np.int32, sep="\t")
            if values.size != len(meta) or values.min() < 0 or gene in genes or not gene:
                raise ValueError(gene)
            counts += values
            features += values > 0
            genes.add(gene)
            total = aggregate(values)
            writer.writerow([gene, *total])
            if gene in ("TGFB2", "TGFBR1", "TGFBR2", "CXCL12", "CXCR4", "TGFB1", "INHBA", "TGFBI", "SERPINE1"):
                panel[gene] = dict(counts=total.tolist(), detected=aggregate(values > 0).tolist())
    for calculated, key in [(counts, "nCount_RNA"), (features, "nFeature_RNA")]:
        delta = calculated - meta[key].to_numpy()
        print(key, delta.min(), delta.max(), np.count_nonzero(delta))
        if delta.any():
            raise ValueError(key)
    epi = meta[meta.level1_celltype == "Epithelial"]
    subgroups = pd.crosstab(epi.level2_celltype, epi["tum.norm"])[["Normal", "Tumor"]]
    print(len(genes), len(meta), sorted(sizes.reshape(-1, 2, len(labels))[:, :, :2].min(axis=(1, 2))))
    save("paired", dict(genes=len(genes), cells=tissue.value_counts().to_dict(), labels=labels,
                        participants=len(people), sizes=sizes.tolist(), libraries=aggregate(counts).tolist(),
                        subgroups=subgroups.T.to_dict("list"), panel=panel))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path)
    parser.add_argument("scratch", type=Path)
    parser.add_argument("study", choices=["primary", "paired"])
    args = parser.parse_args()
    {"primary": primary, "paired": paired}[args.study](args.inputs, args.scratch)
