"""Offline exercises. Run python3 -B examples/atlas.py [E01 ... E10]."""
import csv
from pathlib import Path
import sys

import numpy as np

DATA = Path(__file__).resolve().parents[1] / "data"
EPS = np.finfo(float).eps


def read(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8", newline="") as f:
        rows = csv.DictReader(f)
        if len(rows.fieldnames) != len(set(rows.fieldnames)):
            raise ValueError(f"{name} has a duplicate column")
        records = list(rows)
    if not records or any(None in row or not all(row.values()) for row in records):
        raise ValueError(f"Missing data in {name}")
    return records


def matrix(rows, fields):
    a = np.array([[row[f] for f in fields] for row in rows], dtype=float)
    if not np.isfinite(a).all():
        raise ValueError("Check for missing or non-finite measurements")
    return a


def align(ids, rows, key):
    lookup = {r[key]: r for r in rows}
    if len(set(ids)) != len(ids) or len(lookup) != len(rows) or set(ids) != set(lookup):
        raise ValueError("Supply one record for every unique ID on both sides")
    return [lookup[i] for i in ids]


def teaching():
    rows = read("teaching")
    meta = align([r["id"] for r in rows], read("labels"), "id")
    return matrix(rows, "ABC"), matrix(meta, ("condition", "batch"))


def vectors():
    return {r["key"]: matrix([r], "abc")[0] for r in read("vectors")}


def decompose(x, scale=False):
    mean = x.mean(axis=0)
    sd = x.std(axis=0, ddof=1) if scale else np.ones(x.shape[1])
    if np.any(sd == 0):
        raise ValueError("Cannot standardize a constant training feature")
    z = (x - mean) / sd
    _, singular, vt = np.linalg.svd(z, full_matrices=False)
    # Choose a readable sign. At ties only the entire block projector is stable.
    v = vt.T
    v *= np.sign(v[np.argmax(abs(v), axis=0), np.arange(len(singular))])
    return mean, sd, v, singular


def rank(x):
    s = np.linalg.svd(x, compute_uv=False)
    cutoff = max(x.shape) * EPS * s[0]
    return int(np.sum(s > cutoff)), cutoff


def opening():
    x, meta = teaching()
    mu, _, v, s = decompose(x)
    xc = x - mu
    # Use the stated analytic basis to make every displayed sign reproducible.
    v = np.array([[1 / np.sqrt(2), 0], [-1 / np.sqrt(2), 0], [0, 1]])
    scores = xc @ v
    d = np.column_stack((np.ones(len(x)), meta))
    return dict(mean=mu, centered=xc, rawRank=rank(x)[0], rank=rank(xc)[0],
                cutoff=rank(xc)[1], gram=xc.T @ xc, covariance=xc.T @ xc / (len(x) - 1),
                singular=s, shares=s ** 2 / (s @ s), basis=v, scores=scores,
                fitted=scores @ v.T + mu, error=np.sum((xc - scores[:, :1] @ v[:, :1].T) ** 2),
                projector=v @ v.T, designRank=rank(d)[0], predictions=d @ [12, -1, -3],
                expanded=rank(np.vstack((d, [1, 1, 0], [1, 0, 1])))[0])


def fit(delta, shift=0):
    x, z, y = matrix(read("fit"), ("x", "z", "y")).T
    y[-1] += shift
    a = np.column_stack((x, x + delta * z))
    if rank(a)[0] == 2:
        q, r = np.linalg.qr(a)
        beta = np.linalg.solve(r, q.T @ y)
    else:
        beta = np.linalg.lstsq(a, y, rcond=None)[0]
    return a, beta, y - a @ beta


def ridge(lam):
    x, z, y = matrix(read("fit"), ("x", "z", "y")).T
    a = np.column_stack((x, x + 0.2 * z))
    y += 3
    # Centering leaves the intercept outside the augmented penalty rows.
    b = np.linalg.lstsq(np.vstack((a - a.mean(0), np.sqrt(lam) * np.eye(2))),
                        np.r_[y - y.mean(), 0, 0], rcond=None)[0]
    intercept = y.mean() - a.mean(0) @ b
    pred = intercept + a @ b
    return dict(intercept=intercept, slopes=b, norm=np.linalg.norm(b),
                residual=np.linalg.norm(y - pred), validation=np.mean((pred - (3 + 2*x + 0.25*z)) ** 2))


def sketch(xc, seed=17):
    # One random test vector with a fully specified generator, without oversampling.
    omega = []
    for _ in range(xc.shape[1]):
        seed = (48271 * seed) % 2147483647
        omega.append(2 * seed / 2147483647 - 1)
    sample = xc @ omega
    if np.linalg.norm(sample) == 0:
        raise ValueError("The sketch missed the column space")
    q = sample / np.linalg.norm(sample)
    return np.outer(q, q @ xc)


def attention(query, keep):
    a = vectors()
    tokens = np.array([a[k] for k in ("token1", "token2", "token3")])
    if not any(keep):
        raise ValueError("At least one key must remain")
    logits = tokens[:, :2] @ query / np.sqrt(2)
    support = np.where(keep, logits, -np.inf)
    weights = np.exp(support - max(support))
    weights /= weights.sum()
    return weights, weights @ tokens[:, 2]


def gradient():
    x, v = np.array([1., -2.]), np.array([1., -0.5])
    w = np.array([[0.1, 0.2], [-0.2, 0.1]])
    h = np.tanh(x @ w)
    pred = h @ v
    analytic = np.outer(x, (pred - 0.3) * v * (1 - h**2))

    def loss(weights):
        return 0.5 * (np.tanh(x @ weights) @ v - 0.3)**2

    numeric = np.empty_like(w)
    for i, j in np.ndindex(w.shape):
        delta = np.zeros_like(w)
        delta[i, j] = 1e-5
        numeric[i, j] = (loss(w + delta) - loss(w - delta)) / 2e-5
    return pred, analytic, numeric


def storage(n, p, fraction):
    nnz = int(np.floor(n * p * fraction + 0.5))
    return n * p * 8, nnz * 12 + (n + 1) * 4


def sparse_product():
    v = vectors()
    x = np.array([v[f"sparse{i}"] for i in (1, 2, 3)])
    rows, indices = np.nonzero(x)
    values = x[rows, indices]
    indptr = np.r_[0, np.cumsum(np.bincount(rows, minlength=len(x)))]
    probe = v["probe"]
    result = np.array([values[l:r] @ probe[indices[l:r]] for l, r in zip(indptr[:-1], indptr[1:])])
    return result - x.mean(0) @ probe, (x - x.mean(0)) @ probe


def graph(k=2, bridge=True):
    cells = read("cells")
    pos = matrix(cells, ("position",))[:, 0]
    active = [i for i, r in enumerate(cells) if r["isolated"] == "0"]
    ids = [c["id"] for c in cells]
    a = np.zeros((len(pos), len(pos)))
    for i in active:
        others = sorted((j for j in active if j != i), key=lambda j: (abs(pos[j]-pos[i]), ids[j]))
        for j in others[:k]:
            a[i, j] = a[j, i] = 1
    if bridge:
        u, v = ids.index("C"), ids.index("D")
        a[u, v] = a[v, u] = 1
    degree = a.sum(1)
    walk = a + np.diag(degree == 0)
    return a, np.diag(degree) - a, walk / walk.sum(1)[:, None]


def signal():
    records = read("signal")
    train = matrix([r for r in records if r["split"] == "train"], "xzy")
    test = matrix([r for r in records if r["split"] == "test"], "xzy")
    mu, _, v, _ = decompose(train[:, :2])
    z = train[:, :2] - mu
    out = []
    for k in range(3):
        axes = v[:, :k]
        d = np.column_stack((np.ones(len(z)), z @ axes))
        b = np.linalg.lstsq(d, train[:, 2], rcond=None)[0]
        pred = b[0] + (test[:, :2] - mu) @ axes @ b[1:]
        out.append(dict(rank=k, sse=np.sum((z - z @ axes @ axes.T)**2),
                        predictions=pred, mse=np.mean((test[:, 2] - pred)**2)))
    return out


def wine_data():
    rows = read("wine")
    names = [k for k in rows[0] if k not in ("id", "class", "fold")]
    ids = np.array([r["id"] for r in rows])
    y = np.array([int(r["class"]) for r in rows])
    fold = np.array([r["fold"] for r in rows])
    if len(set(ids)) != len(rows) or set(fold) != {"test", "1", "2", "3", "4", "5"}:
        raise ValueError("Invalid Wine IDs or split")
    if any(set(y[fold == f]) != {1, 2, 3} for f in set(fold)):
        raise ValueError("Stratification requires every cultivar in each partition")
    return matrix(rows, names), y, fold, ids, names


def evaluate(y, predictions):
    c = np.array([[np.sum((y == i) & (predictions == j)) for j in (1, 2, 3)] for i in (1, 2, 3)])
    recalls = c.diagonal() / c.sum(axis=1)
    return dict(confusion=c, recall=recalls, balanced=recalls.mean(), correct=np.trace(c))


def wine_fit(x, y):
    mu, sd, v, s = decompose(x, scale=True)
    z = (x - mu) / sd
    centers = np.array([z[y == cls].mean(axis=0) for cls in (1, 2, 3)])
    return dict(mean=mu, sd=sd, axes=v, shares=s**2 / (s @ s),
                centers=centers, majority=int(np.bincount(y).argmax()))


def classify(model, x, k):
    if k == 0:
        return np.full(len(x), model["majority"])
    delta = ((x - model["mean"]) / model["sd"])[:, None, :] - model["centers"]
    # Full baseline acts directly on standardized coordinates.
    if k < x.shape[1]:
        delta = delta @ model["axes"][:, :k]
    return (delta**2).sum(axis=2).argmin(axis=1) + 1


def choose(x, y, folds):
    if "test" in folds:
        raise ValueError("Keep the final test rows out of rank selection")
    p = x.shape[1]
    predictions = np.zeros((p + 1, len(y)), dtype=int)
    validation = []
    for f in sorted(set(folds)):
        held = folds == f
        model = wine_fit(x[~held], y[~held])
        for k in range(p + 1):
            predictions[k, held] = classify(model, x[held], k)
        validation.append(dict(fold=f, fit=int(sum(~held)), held=int(sum(held)),
                               mean=model["mean"], sd=model["sd"]))
    scores = [evaluate(y, pred)["balanced"] for pred in predictions]
    chosen = int(np.argmax(scores[1:p])) + 1
    return chosen, scores, validation


def wine(data=None):
    x, y, folds, ids, names = wine_data() if data is None else data
    train = folds != "test"
    k, scores, validation = choose(x[train], y[train], folds[train])
    model = wine_fit(x[train], y[train])
    t = ids[~train]
    z = (x[~train] - model["mean"]) / model["sd"]
    results = {}
    for method, size in (("majority", 0), ("pca", k), ("full", x.shape[1])):
        pred = classify(model, x[~train], size)
        results[method] = dict(**evaluate(y[~train], pred), prediction=pred)
    return dict(names=names, chosen=k, scores=scores, validation=validation, model=model,
                train=ids[train], test=t, truth=y[~train], standardized=z, results=results)


def airway_data():
    rows = read("airway_counts")
    runs = list(rows[0])[1:]
    sample = align(runs, read("airway_samples"), "run")
    genes = [r["gene"] for r in rows]
    if len(set(genes)) != len(genes) or len({s["gsm"] for s in sample}) != len(sample):
        raise ValueError("Duplicate gene or GEO sample")
    counts = matrix(rows, runs).T
    total = matrix(sample, ("assigned",))
    if ((counts < 0).any() or (counts % 1).any() or (total <= 0).any()
            or (counts.sum(1, keepdims=True) > total).any()):
        raise ValueError("Invalid counts or assigned totals")
    for r in sample:
        if r["albut"] != "untrt" or r["split"] != ("test" if r["cell"] == "N061011" else "train"):
            raise ValueError("Check albuterol exclusion and line-level split")
    return np.log2(1 + 1e6 * counts / total), sample, genes


def paired(sample):
    lines = list(dict.fromkeys(r["cell"] for r in sample))
    keys = [(r["cell"], r["dex"]) for r in sample]
    expected = {(cell, dex) for cell in lines for dex in ("untrt", "trt")}
    if set(keys) != expected or len(keys) != len(expected):
        raise ValueError("Each line needs one untreated and one treated sample")
    design = np.array([[1, *(cell == line for line in lines[1:]), dex == "trt"] for cell, dex in keys])
    pairs = [[keys.index((line, "untrt")), keys.index((line, "trt"))] for line in lines]
    return lines, design, np.array(pairs)


def representation(x, train):
    mu, _, v, s = decompose(x[train])
    axes = v[:, :2]
    return dict(mean=mu, axes=axes, scores=(x - mu) @ axes, shares=s**2 / (s @ s),
                train=np.flatnonzero(train))


def airway(data=None):
    x, sample, genes = airway_data() if data is None else data
    lines, d, pairs = paired(sample)
    differences = x[pairs[:, 1]] - x[pairs[:, 0]]
    b = np.linalg.lstsq(d, x, rcond=None)[0]
    train = np.array([r["split"] == "train" for r in sample])
    return dict(genes=genes, samples=sample, values=x, lines=lines, design=d, rank=rank(d)[0],
                reference=lines[0], pairs=pairs, differences=differences, contrast=b[-1],
                residual=x - d @ b, exploratory=representation(x, np.ones(len(x), dtype=bool)),
                transfer=representation(x, train))


def exercises():
    x, meta = teaching()
    a = vectors()
    score = x @ a["weight"]
    yield "E01", dict(first=score[0], last=score[-1], condition_sum=score @ meta[:, 0])

    def distances(scale):
        return [np.linalg.norm((a[key] - a["Q"]) * [scale, 1, 1]) for key in ("U", "V")]

    u, v = distances(1)
    us, vs = distances(3)
    yield "E02", dict(U=u, V=v, scaled_U=us, scaled_V=vs)

    basis = np.array([[2., 0.], [1., 1.]])
    coords = np.linalg.solve(basis, [4, 3])
    yield "E03", dict(first=coords[0], second=coords[1], area=np.linalg.det(basis),
                      collapsed_rank=rank(np.array([[2., 4.], [1., 2.]]))[0])

    d1, b1, e1 = fit(1e-3)
    d2, b2, e2 = fit(1e-7)
    yield "E04", dict(slope1=b1[1], slope2=b2[1], residual=np.linalg.norm(e1),
                      orthogonal=np.linalg.norm(d1.T @ e1), drift=np.linalg.norm(d1 @ b1 - d2 @ b2),
                      residual2=np.linalg.norm(e2))

    xc = x - x.mean(axis=0)
    w, u = np.linalg.eigh(xc.T @ xc / (len(x) - 1))
    _, s, vt = np.linalg.svd(xc, full_matrices=False)
    gap = np.linalg.norm(np.outer(u[:, -1], u[:, -1]) - np.outer(vt[0], vt[0]))
    yield "E05", dict(eigen=w[-1], sigma=s[0], share=s[0]**2 / (s @ s), projector_gap=gap,
                      score_abs=abs(xc[0] @ vt[0]))

    exact = xc @ vt[:2].T @ vt[:2]
    approx = sketch(xc)
    yield "E06", dict(rank2_sse=np.sum((xc-exact)**2), rank1_sse=np.sum(s[1:]**2),
                      sketch_sse=np.sum((xc-approx)**2))

    pred, analytic, numeric = gradient()
    weights, val = attention([1, 0], [True, True, True])
    yield "E07", dict(output=pred, gradient11=analytic[0, 0], max_error=abs(analytic-numeric).max(),
                      probability=weights[0], attended=val)

    bio = airway()
    trans = bio["transfer"]
    yield "E08", dict(rank=bio["rank"], contrast=bio["contrast"][0],
                      paired_gap=abs(bio["differences"].mean(0) - bio["contrast"]).max(),
                      held_radius=np.linalg.norm(trans["scores"][-1]),
                      axis_share=trans["shares"][0])

    implicit, dense = sparse_product()
    adj, lap, walk = graph()
    start = np.array([0, 0, 0.75, 0, 0, 0, 0.25])
    moved = start @ walk
    yield "E09", dict(first=implicit[0], error=np.linalg.norm(implicit-dense),
                      lap_gap=abs(lap.sum(1)).max(), mass=moved.sum(), isolate=moved[-1],
                      bridge=moved[3], csr_bytes=storage(100000, 20000, .01)[1])

    ml = wine()
    yield "E10", dict(selected=ml["chosen"], validation=ml["scores"][ml["chosen"]],
                      majority=ml["results"]["majority"]["balanced"],
                      pca=ml["results"]["pca"]["balanced"], full=ml["results"]["full"]["balanced"],
                      dex=bio["contrast"][0], all_pc1=bio["exploratory"]["shares"][0],
                      train_pc1=trans["shares"][0])


if __name__ == "__main__":
    wanted = set(sys.argv[1:])
    for exercise, answers in exercises():
        if not wanted or exercise in wanted:
            for key, value in answers.items():
                print(f"{exercise}.{key}\t{value:.12g}")
    if wanted - {f"E{i:02}" for i in range(1, 11)}:
        raise SystemExit("Use exercise IDs E01 through E10")
