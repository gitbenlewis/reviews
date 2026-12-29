"""Join the public tutorial labels to untransformed GEO counts by exact keys."""
import csv
import gzip
from pathlib import Path
import sys

import numpy as np
import pandas as pd

from expression import save


def match(inputs, scratch):
    info = pd.read_csv(scratch / "audit-cells.tsv", sep="\t", index_col=0)
    original = pd.read_csv(inputs / "paired-meta.txt.gz", sep="\t", index_col=0)
    genes = pd.Index((scratch / "audit-genes.txt").read_text().splitlines())
    if not info.index.is_unique or not original.index.is_unique or not genes.is_unique:
        raise ValueError("Duplicate keys")
    for col in ["nCount_RNA", "nFeature_RNA", "patient", "tum.norm"]:
        if not (info[col] == original.loc[info.index, col]).all():
            raise ValueError(col)
    if not (info.cell == info.index).all():
        raise ValueError("Misaligned keys")
    p, v = [np.fromfile(scratch / (k + ".i32"), "<i4") for k in ("p", "x")]
    supplied = np.add.reduceat(v, p[:-1])
    print("SCT comparisons", sum(supplied == info.nCount_SCT), sum(np.diff(p) == info.nFeature_SCT), flush=True)
    cols = original.index.get_indexer(info.index)
    full = np.zeros(len(cols), dtype=np.int64)
    features = np.zeros_like(full)
    lengths = []
    order = []
    with gzip.open(inputs / "paired.txt.gz", "rt") as f, (scratch / "raw-j.i32").open("wb") as j, (scratch / "raw-v.i32").open("wb") as x:
        if next(csv.reader([next(f)], delimiter="\t")) != list(original.index):
            raise ValueError("Unexpected cell order")
        next(f)
        next(f)
        for line in f:
            name, values = line.rstrip("\r\n").split("\t", 1)
            gene = name.strip('"')
            v = np.fromstring(values, sep="\t", dtype=np.int32)[cols]
            full += v
            nz = np.flatnonzero(v)
            nz.astype("<i4").tofile(j)
            v[nz].astype("<i4").tofile(x)
            features[nz] += 1
            order.append(gene)
            lengths.append(len(nz))
    if not (full == info.nCount_RNA).all() or not (features == info.nFeature_RNA).all():
        raise ValueError("Raw totals differ")
    # Use all original features. The tutorial has already harmonized several gene names.
    np.r_[0, np.cumsum(lengths)].astype("<i4").tofile(scratch / "raw-p.i32")
    (scratch / "raw-genes.txt").write_text("\n".join(order) + "\n")
    np.savetxt(scratch / "raw-sums.txt", full, fmt="%d")
    result = dict(cells=len(info), original=len(genes), intersect=len(genes.intersection(order)),
                  sameRNA=int((supplied == info.nCount_RNA).sum()), sameSCT=int((supplied == info.nCount_SCT).sum()),
                  featuresSCT=int((np.diff(p) == info.nFeature_SCT).sum()),
                  rawGenes=len(order), fullCheck=int((full == info.nCount_RNA).sum()),
                  countsTotal=int(supplied.sum()), rawTotal=int(full.sum()))
    print(result)
    save("assay", result)


if __name__ == "__main__":
    match(*map(Path, sys.argv[1:]))
