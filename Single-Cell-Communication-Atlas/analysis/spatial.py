"""Relative hex-grid support on one Visium section. Run after cortex.R."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd

from expression import save


def graph(row, col, radius):
    d2 = 3 * (row[:, None] - row)**2 + (col[:, None] - col)**2
    if np.triu(d2 == 0, k=1).any() or ((row + col) % 2 != (row[0] + col[0]) % 2).any():
        raise ValueError("Not a single staggered array")
    return np.where((d2 > 0) & (d2 <= 4 * radius**2))


def permutations(df, seed=29, draws=199):
    # The supplied region is constant. Preserve local composition more finely.
    tiles = df.groupby(["region", df.row // 12, df.col // 20], sort=True).indices.values()
    base = np.arange(len(df))
    rng = np.random.default_rng(seed)
    assignments = [base]
    for _ in range(draws):
        perm = base.copy()
        for ix in tiles:
            perm[ix] = rng.permutation(ix)
        assignments.append(perm)
    return np.array(assignments), len(tiles)


def calculate(df):
    if df.isna().any().any() or df.region.nunique() != 1:
        raise ValueError("Review section and region annotations")
    df = df.sort_values(["row", "col"]).reset_index(drop=True)
    xy = df[["row", "col"]].to_numpy()
    markers = df.columns[5:].tolist()
    values = df[markers].to_numpy(dtype=int)
    ids, tiles = permutations(df)
    out = dict(genes=markers, spots=[], tiles=tiles, region=df.region.iloc[0], seed=29,
               permutations=len(ids) - 1, support={})
    codes = []
    for key in ("broad", "fine"):
        names = sorted(df[key].unique())
        out[key] = names
        codes.append(pd.Categorical(df[key], categories=names).codes.astype(int))
    flags = values @ (1 << np.arange(len(markers)))
    out["spots"] = np.column_stack([xy, *codes, flags]).tolist()
    for radius in (1, 2):
        src, dst = graph(*xy.T, radius)
        print(radius, len(src), np.bincount(src).max())
        for mode, code in zip(["broad", "fine"], codes):
            n = len(out[mode])
            observed = code[src]*n + code[dst]
            counts = np.bincount(observed, minlength=n*n)
            base = {"adjacent": counts.tolist()}
            for i in range(0, len(markers), 2):
                result = []
                for p in ids:
                    a, b = p[src], p[dst]
                    ok = (values[a, i] > 0) & (values[b, i + 1] > 0)
                    result.append(np.bincount(code[a[ok]]*n + code[b[ok]], minlength=n*n))
                result = np.array(result)
                summary = np.column_stack([result[0], result[1:].mean(axis=0),
                                           np.quantile(result[1:], [.025, .975], axis=0, method="nearest").T])
                base[markers[i]] = summary.round(3).tolist()
            out["support"][mode + str(radius)] = base
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scratch", type=Path)
    args = parser.parse_args()
    save("spatial", calculate(pd.read_csv(args.scratch / "spots.tsv", sep="\t")))
