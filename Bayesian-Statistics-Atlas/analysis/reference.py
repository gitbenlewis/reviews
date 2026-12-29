"""Independent probability checks for the reader. Run with NumPy and SciPy, no browser needed."""
import argparse
from fractions import Fraction
import itertools
import json
from math import comb, fsum, log
from pathlib import Path

import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq
from scipy.stats import beta, betabinom, binom, nbinom

ROOT = Path(__file__).resolve().parents[1]
SITES = [(2, 2), (8, 10), (15, 25), (31, 50), (3, 10), (6, 8)]
SHAPES = [(q*k, (1-q)*k) for q, k in itertools.product((.25, .5, .75), (4, 12, 40))]


def site_weights(exclude=None):
    likelihood = np.ones(len(SHAPES))
    a, b = np.array(SHAPES).T
    for i, (y, n) in enumerate(SITES):
        if i != exclude:
            likelihood *= betabinom.pmf(y, n, a, b)
    return likelihood / likelihood.sum()


def switch_masses():
    """Predict one bit at a time. State = successes so far, previous bit, switches."""
    states = {(0, None, 0): Fraction(1)}
    for i in range(12):
        new = {}
        for (y, last, t), p in states.items():
            for bit, shape in enumerate((8+i-y, 8+y)):
                key = y+bit, bit, t+int(last is not None and last != bit)
                new[key] = new.get(key, 0) + p * Fraction(shape, 16+i)
        states = new
    full, conditional = [Fraction(0)]*12, [Fraction(0)]*12
    for (y, last, t), p in states.items():
        full[t] += p
        if y == 6:
            conditional[t] += p
    return [float(x) for x in full], [float(x/sum(conditional)) for x in conditional]


def first_hit(threshold, n):
    """At rate 1/2 the lower binomial tail has an exact integer numerator."""
    for k in range(n+1):
        if Fraction(sum(comb(n+1, j) for j in range(k+1)), 2**(n+1)) >= Fraction(str(threshold)):
            return k
    return n+1


def design(threshold, p):
    early, final = first_hit(threshold, 10), first_hit(threshold, 20)
    # Absorb successes at the interim. Propagate only the remaining prefixes.
    paths = np.array([1.0])
    for _ in range(10):
        paths = np.convolve(paths, [1-p, p])
    stop = fsum(paths[early:])
    paths[early:] = 0
    for _ in range(10):
        paths = np.convolve(paths, [1-p, p])
    return float(binom.sf(final-1, 20, p)), stop+fsum(paths[final:]), 20-10*stop


def arm_shapes(arms, endpoint, prior):
    return [(arm[endpoint]+prior, arm["n"]-arm[endpoint]+prior)
            for arm in (arms["Experimental"], arms["Control"])]


def difference(exp, ctrl, tol=2e-12):
    """Condition on control, reversing the reader's integration order."""
    from scipy.special import betaln, betaincc
    norm = betaln(*ctrl)

    def probability(d):
        def integrand(u):
            density = np.exp((ctrl[0]-1)*np.log(u)+(ctrl[1]-1)*np.log1p(-u)-norm)
            return density * betaincc(*exp, min(1, max(0, u+d)))
        return quad(integrand, 0, 1, epsabs=tol, epsrel=tol, points=[abs(d), 1-abs(d)])[0]

    band = [brentq(lambda d: probability(d)-p, -1, 1, xtol=tol) for p in (.95, .05)]
    return probability, band


def checkpoints():
    rows = []

    def record(lab, inputs, method, **measures):
        for metric, (value, unit) in measures.items():
            rows.append(dict(lab=lab, metric=metric, value=float(value), unit=unit,
                             inputs=inputs, reference=method))

    p = "probability"
    law = beta(5, 4)
    record(1, "3 of 5, Beta(2,2), strong Beta(20,20)", "SciPy beta moments, survival and quantiles",
           mean=(law.mean(), p), strong=(23/45, p), low90=(law.ppf(.05), p), high90=(law.ppf(.95), p),
           above_half=(law.sf(.5), p), majority=(betabinom.sf(5, 10, 5, 4), p))
    record(2, "100 affected of 10000, hit 90%, false flags 5%", "Direct count table",
           true_flags=(90, "items"), false_flags=(495, "items"), affected_given_flag=(90/585, p),
           likelihood_ratio=(.90/.05, "ratio"))
    for a, b in ((2, 8), (1, 1), (8, 2)):
        record(3, f"8 of 10, Beta({a},{b})", "SciPy beta-binomial tail and posterior moment",
               prior_tail=(betabinom.sf(7, 10, a, b), p), mean=((a+8)/(a+b+10), p))
    forecast = betabinom(10, 5, 4)
    record(4, "3 of 5, prior Beta(2,2), batch 10, costs 4 and 1", "Beta-binomial moments and quantile",
           majority=(forecast.sf(5), p), variance=(forecast.var(), "count squared"),
           plugin_variance=(binom.var(10, 5/9), "count squared"), capacity=(forecast.ppf(.8), "places"),
           factor=(binom.pmf(3, 5, .5)/betabinom.pmf(3, 5, 2, 2), "fixed to flexible evidence"))
    forecast = nbinom(11, 4/6)
    record(5, "9 in 3 h, shape 2 rate 1 h, next 2 h", "SciPy negative binomial with success probability 4/6",
           rate=(11/4, "per hour"), mean=(forecast.mean(), "signals"), variance=(forecast.var(), "count squared"))
    x, y = np.arange(-2, 3), np.array([-1, 0, 0, 1, 2])
    covariance = np.eye(5)+.25*np.outer(x, x)
    w = np.linalg.solve(covariance, .25*x)
    v = .25 - .25*x@w
    record(6, "x=-2...2, y=-1 0 0 1 2, prior SD 0.5, noise SD 1", "Conditional Gaussian covariance solve",
           mean=(w@y, "slope"), variance=(v, "slope squared"), at_two=(4*v, "response squared"),
           future_two=(1+4*v, "response squared"))
    a, b = np.asarray(SHAPES).T
    all_weights = site_weights()
    record(7, "A 2/2, B 8/10, C 15/25, D 31/50, E 3/10, F 6/8", "Direct products over nine prior pairs",
           known_a=(all_weights @ ((a+2)/(a+b+2)), p), new=(all_weights @ (a/(a+b)), p),
           unseen_a=(site_weights(0) @ (a/(a+b)), p))
    for i, (y, n) in enumerate(SITES):
        pred = site_weights(i) @ betabinom.pmf(y, n, a, b)
        record(7, f"Omit {'ABCDEF'[i]} {y}/{n}", "Five-site refit, whole-count score",
               omitted_mass=(pred, p), log_score=(log(pred), "nats"))
    full, cond = switch_masses()
    record(8, "12 binary outcomes, posterior Beta(8,8)", "Exact rational sequential recursion",
           low=(sum(full[:2]), p), high=(full[-1], p), low_given_six=(sum(cond[:2]), p), high_given_six=(cond[-1], p))
    runs = json.loads((ROOT / "data/diagnostics.json").read_text())["runs"]
    for k, r in runs.items():
        record(9, k+" 4 chains of 1024 draws", "Saved draws and independent R re-evaluation",
               mean=(r["mean"], p), rhat=(r["rhat"], "ratio"), bulk=(r["essBulk"], "effective draws"),
               tail=(r["essTail"], "effective draws"), mcse=(r["mcse"], "rate scale"))
    for y in (3, 7):
        v = betabinom.pmf(y, 10, 15, 7)
        w = v/(v+1/11)
        record(10, f"History 14/20, now {y}/10", "Predictive mass ratio with uniform count mass 1/11",
               no_borrow=((y+1)/12, p), half=((y+8)/22, p), full=((y+15)/32, p), weight=(w, p),
               mixture=(w*(y+15)/32+(1-w)*(y+1)/12, p))
    for true in (.5, .7):
        fixed, both, n = design(.95, true)
        record(11, f"Pr(p>0.5) >= 0.95, true p={true}", "Sequential absorption at 10 and 20",
               fixed=(fixed, p), both=(both, p), expected=(n, "observations"))
    arms = json.loads((ROOT / "data/inputs/aml.json").read_text())["arms"]
    for endpoint, h in itertools.product(("RESP", "CR"), (1, 2)):
        exp, ctrl = arm_shapes(arms, endpoint, h)
        tail, bounds = difference(exp, ctrl)
        record(12, f"Day 60 {endpoint}, Beta({h},{h}) per arm", "Control-density integration and Brent inversion",
               mean=(beta.mean(*exp)-beta.mean(*ctrl), "rate difference"),
               low90=(bounds[0], "rate difference"), high90=(bounds[1], "rate difference"),
               above_zero=(tail(0), p), above_five=(tail(.05), p), above_ten=(tail(.10), p))
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    dest = ROOT / "data/results/checkpoints.json"
    expected = checkpoints()
    if parser.parse_args().check:
        actual = json.loads(dest.read_text())
        for left, right in zip(actual, expected, strict=True):
            if abs(left.pop("value") - right.pop("value")) > 1e-10 or left != right:
                raise SystemExit(f"Mismatch at {left}")
    else:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(json.dumps(expected, indent=2, allow_nan=False) + "\n")
    print(f"{len(expected)} numerical references")
