"""Generate Lab 9 draws, split-chain diagnostics and calibration ranks."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from scipy.special import betaincinv, ndtri
from scipy.stats import beta, rankdata

RECORD = Path(__file__).resolve().parents[1] / "data" / "diagnostics.json"
PRIOR = (2, 2)
SUCCESSES, TRIALS = 3, 5
POSTERIOR = (PRIOR[0] + SUCCESSES, PRIOR[1] + TRIALS - SUCCESSES)
STARTS = (0.15, 0.40, 0.70, 0.95)
WARMUP, RETAINED = 256, 1024
RANK_EDGES = np.arange(0, len(STARTS) * RETAINED + 1, 256)
LAGS = np.arange(41)
RHAT_LIMIT = 1.01


def midpoint_grid(cells: int) -> dict:
    p = (np.arange(cells) + 0.5) / cells
    density = beta.pdf(p, *POSTERIOR)
    mass = density / density.sum()
    return dict(p=p.tolist(), density=density.tolist(), mean=float(p @ mass),
                aboveHalf=float(mass[p > 0.5].sum()))


def target() -> dict:
    law = beta(*POSTERIOR)
    return dict(prior=list(PRIOR), successes=SUCCESSES, trials=TRIALS,
                posterior=list(POSTERIOR), mean=float(law.mean()), sd=float(law.std()),
                aboveHalf=float(law.sf(0.5)), interval90=law.ppf([0.05, 0.95]).tolist(),
                grid=midpoint_grid(200))


def metropolis(rng: np.random.Generator, start: float, step: float,
               count: int) -> tuple[np.ndarray, np.ndarray]:
    """Symmetric proposals on the real line. Reject outside (0, 1)."""
    if not 0 < start < 1 or not 0 < step < math.inf:
        raise ValueError("Start inside (0, 1) and supply a positive finite step.")
    a, b = POSTERIOR

    def log_kernel(p):
        return (a - 1) * math.log(p) + (b - 1) * math.log1p(-p)

    jumps = rng.normal(0, step, count)
    log_uniform = np.log1p(-rng.random(count))
    path = np.empty(count)
    accepted = np.zeros(count, dtype=bool)
    current, logp = start, log_kernel(start)
    for i, jump in enumerate(jumps):
        proposed = current + jump
        if 0 < proposed < 1:
            score = log_kernel(proposed)
            if log_uniform[i] <= score - logp:
                current, logp = proposed, score
                accepted[i] = True
        path[i] = current
    return path, accepted


def normal_scores(x: np.ndarray) -> np.ndarray:
    ranks = rankdata(x, method="average").reshape(x.shape)
    return ndtri((ranks - 0.375) / (x.size + 0.25))


def split_rhat(x: np.ndarray) -> float | None:
    """Rows are already split, rank-normalized chains."""
    within = x.var(axis=1, ddof=1).mean()
    if within == 0:
        return None
    between_means = x.mean(axis=1).var(ddof=1)
    return math.sqrt(1 - 1 / x.shape[1] + between_means / within)


def autocovariance(x: np.ndarray) -> np.ndarray:
    """All nonnegative lags. Zero padding prevents circular wraparound."""
    n = x.shape[1]
    spectrum = np.fft.rfft(x - x.mean(axis=1, keepdims=True), n=2 * n)
    return np.fft.irfft(abs(spectrum)**2, n=2 * n)[:, :n] / n


def ess(x: np.ndarray) -> float | None:
    """Multi-chain ESS for an already split scalar estimand."""
    chains, n = x.shape
    cov = autocovariance(x).mean(axis=0)
    within = cov[0] * n / (n - 1)
    pooled = cov[0] + x.mean(axis=1).var(ddof=1)
    if pooled == 0:
        return None
    rho = 1 - (within - cov) / pooled
    rho[0] = 1

    # Geyer's initial positive, monotone pairs. Keep the terminal even lag
    # with half weight following posterior 1.8.1, including the finite-lag cap.
    pairs = rho[:2 * (n // 2)].reshape(-1, 2).sum(axis=1)
    stop = (n - 4) // 2
    exhausted = np.flatnonzero(pairs <= 0)
    if exhausted.size:
        stop = min(stop, int(exhausted[0]))
    positive = np.minimum.accumulate(pairs[:stop])
    last = rho[2 * stop]
    if pairs[stop] < 0:
        last = max(0.0, last)
    tau = -1 + 2 * positive.sum() + last
    total = chains * n
    return float(total / max(tau, 1 / math.log10(total)))


def diagnostics(draws: np.ndarray) -> dict:
    """One row per chain, chronological draws in columns, no warmup."""
    draws = np.asarray(draws, dtype=float)
    fields = ("rhatRank", "rhatFolded", "rhat", "essBulk", "essTail", "essMean", "mcse")
    unavailable = dict.fromkeys(fields)
    unavailable["flagged"] = True
    if (draws.ndim != 2 or draws.shape[0] < 2 or draws.shape[1] < 12
            or not np.isfinite(draws).all()):
        return unavailable
    half = draws.shape[1] // 2
    split = np.vstack([draws[:, :half], draws[:, -half:]])
    if np.any(np.ptp(split, axis=1) == 0):
        return unavailable

    z = normal_scores(split)
    rank = split_rhat(z)
    folded = split_rhat(normal_scores(abs(split - np.median(split))))
    if rank is None or folded is None:
        return unavailable
    rhat = max(rank, folded)
    low, high = np.quantile(split, [0.05, 0.95])
    bulk, mean_ess = ess(z), ess(split)
    tails = (ess(split <= low), ess(split >= high))
    tail = min(tails) if None not in tails else None
    mcse = float(split.std(ddof=1) / math.sqrt(mean_ess)) if mean_ess else None
    flag = (rhat >= RHAT_LIMIT or None in (bulk, tail, mcse)
            or min(bulk, tail) < 100 * len(draws))
    return dict(rhatRank=rank, rhatFolded=folded, rhat=rhat, essBulk=bulk,
                essTail=tail, essMean=mean_ess, mcse=mcse, flagged=flag)


def sample_run(label: str, first_seed: int, step: float | None) -> dict:
    warmup = 0 if step is None else WARMUP
    chains = []
    draws = np.empty((len(STARTS), RETAINED))
    for row, start in enumerate(STARTS):
        seed = first_seed + row
        rng = np.random.Generator(np.random.PCG64(seed))
        if step is None:
            path = rng.beta(*POSTERIOR, size=RETAINED)
            acceptance = start = None
        else:
            path, accepted = metropolis(rng, start, step, warmup + RETAINED)
            acceptance = float(accepted[warmup:].mean())
        draws[row] = path[warmup:]
        chains.append(dict(id=row + 1, seed=seed, start=start,
                           warmup=path[:warmup].tolist(), draws=draws[row].tolist(),
                           acceptance=acceptance, mean=float(draws[row].mean())))

    ranks = rankdata(draws, method="average").reshape(draws.shape)
    cov = autocovariance(draws)
    for chain, r, c in zip(chains, ranks, cov):
        # Right-closed intervals preserve the one-based pooled ranks.
        bins = np.searchsorted(RANK_EDGES[1:], r, side="left")
        chain["rankBins"] = np.bincount(bins, minlength=len(RANK_EDGES)-1).tolist()
        chain["acf"] = (c[LAGS] / c[0]).tolist() if c[0] else [None] * len(LAGS)

    return dict(label=label, algorithm="Independent Beta" if step is None else "Random-walk Metropolis",
                proposalSD=step, warmup=warmup, retained=RETAINED,
                index=list(range(warmup + 1, warmup + RETAINED + 1)), chains=chains,
                mean=float(draws.mean()), sd=float(draws.std(ddof=1)),
                aboveHalf=float((draws > 0.5).mean()), **diagnostics(draws))


def calibration() -> dict:
    """Use matched studies and posterior uniforms for the two algorithms."""
    seed, replicates, draws = 9401, 2000, 99
    rng = np.random.Generator(np.random.PCG64(seed))
    truth = rng.beta(*PRIOR, size=replicates)
    y = rng.binomial(TRIALS, truth)
    uniforms = rng.random((replicates, draws))
    edges = np.arange(0, draws + 2, 10)

    def ranks(failures):
        a = (PRIOR[0] + y)[:, None]
        b = (PRIOR[1] + failures)[:, None]
        posterior = betaincinv(a, b, uniforms)
        rank = (posterior < truth[:, None]).sum(axis=1)
        return dict(ranks=rank.tolist(), counts=np.histogram(rank, bins=edges)[0].tolist(),
                    meanRank=float(rank.mean()))

    prob = 1 / (len(edges) - 1)
    return dict(prior=list(PRIOR), trials=TRIALS, replicates=replicates, draws=draws,
                seed=seed, edges=edges.tolist(), expected=replicates * prob,
                binSD=math.sqrt(replicates * prob * (1 - prob)), truth=truth.tolist(),
                successes=y.tolist(), correct=ranks(TRIALS - y), omitted=ranks(np.zeros_like(y)))


def generate() -> dict:
    runs = dict(independent=sample_run("Independent draws", 9101, None),
                tuned=sample_run("Larger steps", 9201, 0.30),
                stuck=sample_run("Tiny steps", 9301, 0.001))
    return dict(target=target(), generator="NumPy PCG64", rhatLimit=RHAT_LIMIT,
                rankEdges=RANK_EDGES.tolist(), lags=LAGS.tolist(), runs=runs, sbc=calibration())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare without writing.")
    args = parser.parse_args()
    data = generate()
    payload = json.dumps(data, allow_nan=False, separators=(",", ":")) + "\n"
    if args.check:
        if RECORD.read_text(encoding="utf-8") != payload:
            raise SystemExit("The saved diagnostics differ from a fresh run.")
    else:
        RECORD.parent.mkdir(parents=True, exist_ok=True)
        RECORD.write_text(payload, encoding="utf-8")
    for key, run in data["runs"].items():
        print(key, {k: run[k] for k in ("mean", "rhat", "essBulk", "essTail", "mcse", "flagged")})
    for key in ("correct", "omitted"):
        print(key, data["sbc"][key]["counts"])


if __name__ == "__main__":
    main()
