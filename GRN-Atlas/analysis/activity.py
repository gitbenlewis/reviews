"""Calculate transparent target-set scores without distributing the source network."""
from collections import Counter
from pathlib import Path

import numpy as np
import pandas as pd


def regulon(folder: Path, factor: str) -> dict[str, int]:
    rows = pd.read_csv(folder / "collectri_public.tsv", sep="\t")
    rows = rows.loc[rows.source_genesymbol.eq(factor) & rows.target_genesymbol.ne(factor)
                    & rows.is_directed & rows.sources.str.contains(r"(?:^|;)CollecTRI(?:;|$)")].copy()
    # Exclude the whole target symbol when support is unsigned, bidirectional in sign,
    # or disagrees across records assigned to that symbol.
    signs = rows.is_stimulation.astype(int) - rows.is_inhibition.astype(int)
    groups = signs.groupby(rows.target_genesymbol).agg(['min', 'max'])
    return {name: int(row['min']) for name, row in groups.iterrows() if row['min'] and row['min'] == row['max']}


def program_panels(folder, names):
    hits = Counter(names)
    columns = {gene: i for i, gene in enumerate(names) if hits[gene] == 1}
    panels, selected = {}, {"STAT1"}
    for factor in ("STAT1", "STAT2", "IRF9", "IRF7"):
        prior = regulon(folder, factor)
        mapped = {g: v for g, v in prior.items() if g in columns}
        panels[factor] = len(prior), mapped
        selected.update(mapped)
    genes = sorted(selected)
    missing = set(genes) - columns.keys()
    if missing:
        raise ValueError("Missing regulator in expression matrix")
    return panels, genes


def paired_programs(cells, panels, genes):
    """Apply the same signed prior to individual cells and to paired pseudobulks."""
    results, folds = [], []
    for name in ["Mixture"] + sorted(cells.cell.unique()):
        group = cells if name == "Mixture" else cells.loc[cells.cell == name]
        donor_sets = [set(group.ind[group.stim == c]) for c in ("ctrl", "stim")]
        people = sorted(set.intersection(*donor_sets))
        if len(people) < 2:
            continue
        counts, profiles, depth = [], [], []
        for condition in ("ctrl", "stim"):
            subset = group.loc[(group.stim == condition) & group.ind.isin(people)]
            summed = subset.groupby("ind")[genes+["library"]].sum().loc[people]
            counts.append(summed[genes].to_numpy())
            profiles.append(np.log2(1 + summed[genes].to_numpy()*1e6 / summed.library.to_numpy()[:, None]))
            depth.append(np.log2(1 + subset[genes].to_numpy()*1e6 / subset.library.to_numpy()[:, None]))
        # Select on control donors only, then evaluate both held-out conditions with the same set.
        # This illustrates selection instability. It does not validate a TF or a direct link.
        eligible = [genes.index(g) for g, sign in panels["STAT1"][1].items() if sign > 0]
        selected, outcomes = [], []
        for hold in range(len(people)):
            train = np.delete(profiles[0], hold, axis=0)
            x = train[:, eligible] - train[:, eligible].mean(axis=0)
            y = train[:, genes.index("STAT1")]
            y = y - y.mean()
            scale = np.linalg.norm(x, axis=0) * np.linalg.norm(y)
            valid = np.flatnonzero(scale > 0)
            similarity = (y @ x[:, valid]) / scale[valid]
            chosen = [eligible[valid[i]] for i in np.argsort(-similarity, kind="stable")[:10]]
            if len(chosen) < 10:
                raise ValueError("Insufficient eligible genes for this holdout example")
            selected.extend(chosen)
            outcomes.append(float(np.mean(profiles[1][hold, chosen] - profiles[0][hold, chosen])))
        folds.append(dict(group=name, used=len(set(selected)), common=sum(v == len(people) for v in Counter(selected).values()),
                          changes=sorted(round(x, 5) for x in outcomes)))
        for tf, (total, targets) in panels.items():
            col = [genes.index(g) for g in targets]
            weights = np.array(list(targets.values()), dtype=float) / len(col)
            scores = [v[:, col] @ weights for v in profiles]
            delta = scores[1] - scores[0]
            cell_q = [np.quantile(v[:, col] @ weights, [0.25, 0.5, 0.75]).round(5).tolist() for v in depth]
            results.append(dict(group=name, factor=tf, total=total, mapped=len(col), positive=sum(v>0 for v in targets.values()),
                                detected=int(np.count_nonzero((counts[0]+counts[1])[:, col].sum(axis=0))),
                                pairs=len(people), means=[round(float(v.mean()), 5) for v in scores],
                                changes=sorted(delta.round(5).tolist()), quartiles=cell_q, refs=[13, 14, 44, 45, 90]))
    return results, folds
