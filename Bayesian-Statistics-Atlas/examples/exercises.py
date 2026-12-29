"""Twelve Bayesian calculations for small integer counts. Python standard library."""
from itertools import product
from math import comb, cos, exp, fsum, log, pi, sqrt
from statistics import mean, stdev

from inputs import run


def scalar(data, key):
    value, = data[key]
    return value


def positive(data, key):
    x = scalar(data, key)
    if x <= 0:
        raise ValueError(f"{key} must be positive")
    return x


def count(value, minimum=0):
    if value != int(value) or value < minimum:
        raise ValueError(f"Expected an integer of at least {minimum}, got {value}")
    return int(value)


def probability(data, key):
    x = scalar(data, key)
    if not 0 <= x <= 1:
        raise ValueError(f"{key} must be a probability")
    return x


def binary(data, key):
    if not set(data[key]) <= {0, 1}:
        raise ValueError(f"{key} must contain only 0 and 1")
    return list(map(int, data[key]))


def shapes(data, key="prior"):
    a, b = data[key]
    return count(a, 1), count(b, 1)


def sample(data, key="sample"):
    y, n = map(count, data[key])
    if y > n:
        raise ValueError(f"More successes than trials for {key}")
    return y, n


def binomial(k, n, p):
    return comb(n, k) * p**k * (1 - p)**(n - k)


def beta_binomial(k, n, a, b):
    """Integer-shape form of choose(n,k) B(a+k,b+n-k) / B(a,b)."""
    return comb(a + k - 1, k) * comb(b + n - k - 1, n - k) / comb(a + b + n - 1, n)


def beta_cdf(x, a, b):
    # The a-th smallest of a+b-1 independent uniforms has a Beta(a,b) law.
    n = a + b - 1
    return fsum(binomial(k, n, x) for k in range(a, n + 1))


def quantile(cdf, target, left=0.0, right=1.0):
    for _ in range(52):
        mid = (left + right) / 2
        if cdf(mid) < target:
            left = mid
        else:
            right = mid
    return (left + right) / 2


# 1. Update the two priors with exactly the same outcomes.
def five_results(data):
    outcomes = binary(data, "outcomes")
    y, n = sum(outcomes), len(outcomes)
    a, b = shapes(data)
    c, d = shapes(data, "comparison")
    a, b = a + y, b + n - y
    yield "successes", y
    yield "trials", n
    yield "posterior_a", a
    yield "posterior_b", b
    yield "next_success", a / (a + b)
    yield "rate_lower_90", quantile(lambda x: beta_cdf(x, a, b), 0.05)
    yield "rate_upper_90", quantile(lambda x: beta_cdf(x, a, b), 0.95)
    yield "rate_above_half", beta_cdf(0.5, b, a)
    yield "comparison_next", (c + y) / (c + d + n)


# 2. Expected counts may be fractional. Omit undefined conditional results.
def flagged_items(data):
    n = count(scalar(data, "population"), 1)
    p = probability(data, "prevalence")
    sensitivity = probability(data, "sensitivity")
    fp = probability(data, "false_positive")
    true_flags = n * p * sensitivity
    false_flags = n * (1 - p) * fp
    yield "true_flags", true_flags
    yield "false_flags", false_flags
    if true_flags + false_flags > 0:
        yield "affected_given_flag", true_flags / (true_flags + false_flags)
    if fp > 0 and p < 1:
        odds = p / (1 - p)
        ratio = sensitivity / fp
        yield "prior_odds", odds
        yield "likelihood_ratio", ratio
        yield "posterior_odds", odds * ratio


# 3. Use the prior for the tail area and the posterior for the interval.
def prior_surprise(data):
    y, n = sample(data)
    for key in ("low", "uniform", "high"):
        a, b = shapes(data, key)
        yield key + "_prior_tail", fsum(beta_binomial(k, n, a, b) for k in range(y, n + 1))
        a, b = a + y, b + n - y
        yield key + "_mean", a / (a + b)
        yield key + "_lower_90", quantile(lambda x: beta_cdf(x, a, b), 0.05)
        yield key + "_upper_90", quantile(lambda x: beta_cdf(x, a, b), 0.95)


# 4. Score every feasible capacity before selecting the smallest minimizer.
def batch_capacity(data):
    y, n = sample(data)
    a0, b0 = shapes(data)
    a, b = a0 + y, b0 + n - y
    m = count(scalar(data, "batch"), 1)
    short = positive(data, "shortage_cost")
    unused = positive(data, "unused_cost")
    # Defer division by the common denominator until after comparing losses.
    # Integer masses preserve exact ties for these small batches and unit costs.
    weights = [comb(a + k - 1, k) * comb(b + m - k - 1, m - k) for k in range(m + 1)]
    total = sum(weights)
    pmf = [w / total for w in weights]
    p = a / (a + b)
    yield "mean_count", fsum(k * w for k, w in enumerate(pmf))
    yield "predictive_variance", fsum((k - m * p)**2 * w for k, w in enumerate(pmf))
    yield "plugin_variance", m * p * (1 - p)
    yield "majority_probability", fsum(pmf[m // 2 + 1:])
    yield "rate_above_half", beta_cdf(0.5, b, a)

    def weighted_loss(capacity):
        return fsum(w * (short * max(k - capacity, 0) + unused * max(capacity - k, 0))
                    for k, w in enumerate(weights))

    losses = [weighted_loss(c) for c in range(m + 1)]
    best = losses.index(min(losses))
    yield "capacity", best
    yield "expected_loss", losses[best] / total
    yield "cdf_at_capacity", fsum(pmf[:best + 1])
    # A separate comparison uses the original count and equal model odds.
    fixed = binomial(y, n, 0.5)
    flexible = beta_binomial(y, n, a0, b0)
    yield "fixed_mass", fixed
    yield "flexible_mass", flexible
    yield "fixed_over_flexible", fixed / flexible
    yield "fixed_model_probability", fixed / (fixed + flexible)


# 5. The Gamma prior uses shape and rate. Convert every time together.
def signal_rate(data):
    y = count(scalar(data, "count"))
    hours = scalar(data, "hours")
    if hours < 0 or (hours == 0 and y):
        raise ValueError("Check the signal count and observed exposure")
    shape = positive(data, "shape") + y
    rate = positive(data, "rate_hours") + hours
    future = positive(data, "future_hours")
    expected = future * shape / rate
    yield "posterior_shape", shape
    yield "posterior_rate_hours", rate
    yield "signals_per_hour", shape / rate
    yield "mean_count", expected
    yield "count_variance", expected + future**2 * shape / rate**2
    yield "mean_count_minutes", (60 * future) * shape / (60 * rate)


# 6. The Gaussian fit has no intercept. The logistic example is separate.
def normal_slope(data):
    x, y = data["x"], data["y"]
    noise = positive(data, "noise_sd")**2
    prior_precision = 1 / positive(data, "prior_sd")**2
    at = scalar(data, "predict_x")
    xx = fsum(v * v for v in x)
    xy = fsum(v * w for v, w in zip(x, y, strict=True))
    if xx == 0:
        raise ValueError("The least-squares slope requires variation away from zero")
    variance = 1 / (prior_precision + xx / noise)
    yield "sum_xx", xx
    yield "sum_xy", xy
    yield "prior_precision", prior_precision
    yield "ols_slope", xy / xx
    yield "posterior_slope", variance * xy / noise
    yield "slope_variance", variance
    yield "mean_response_variance", at**2 * variance
    yield "new_response_variance", noise + at**2 * variance
    odds = positive(data, "odds_ratio")
    yield "binary_at_zero", 0.5
    yield "binary_at_one", odds / (1 + odds)


# 7. Equal mass on nine (population mean, concentration) combinations.
GRID = [(int(q * k), int((1 - q) * k)) for q in (0.25, 0.5, 0.75) for k in (4, 12, 40)]


def site_weights(sites):
    log_mass = [fsum(log(beta_binomial(y, n, a, b)) for y, n in sites) for a, b in GRID]
    peak = max(log_mass)
    weights = [exp(value - peak) for value in log_mass]
    total = fsum(weights)
    return [w / total for w in weights]


def site_prediction(data):
    sites = [(count(y), count(n, 1))
             for y, n in zip(data["successes"], data["trials"], strict=True)]
    i = count(scalar(data, "site"), 1) - 1
    if i >= len(sites) or any(y > n for y, n in sites):
        raise ValueError("Check site index and counts")
    y, n = sites[i]
    a, b = shapes(data, "fixed_prior")
    yield "raw_fraction", y / n
    yield "separate_mean", (y + 1) / (n + 2)
    yield "pooled_mean", (sum(s for s, _ in sites) + 1) / (sum(t for _, t in sites) + 2)
    yield "fixed_mean", (a + y) / (a + b + n)
    full = site_weights(sites)
    yield "known_site_next", fsum(w * (a + y) / (a + b + n) for (a, b), w in zip(GRID, full))
    yield "new_site_next", fsum(w * a / (a + b) for (a, b), w in zip(GRID, full))
    # The target site's outcomes enter the score only after fitting.
    training = site_weights(sites[:i] + sites[i + 1:])
    yield "unseen_site_next", fsum(w * a / (a + b) for (a, b), w in zip(GRID, training))
    mass = fsum(w * beta_binomial(y, n, a, b) for (a, b), w in zip(GRID, training))
    yield "held_out_mass", mass
    yield "held_out_log_score", log(mass)


# 8. All strings with the same total have equal mass under a shared latent rate.
def switch_counts(data):
    a, b = shapes(data)
    for key, lower in (("clustered", True), ("alternating", False)):
        observed = binary(data, key)
        n, y = len(observed), sum(observed)
        if not 1 <= n <= 16:
            raise ValueError("Enumerate sequences of length 1 to 16")
        switches = sum(x != z for x, z in zip(observed, observed[1:]))
        mass = [beta_binomial(k, n, a + y, b + n - y) / comb(n, k) for k in range(n + 1)]
        hits = [0] * (n + 1)
        for sequence in product((0, 1), repeat=n):
            changes = sum(x != z for x, z in zip(sequence, sequence[1:]))
            if (changes <= switches if lower else changes >= switches):
                hits[sum(sequence)] += 1
        yield key + "_switches", switches
        yield key + "_predictive_tail", fsum(h * w for h, w in zip(hits, mass))
        yield key + "_conditional_tail", hits[y] / comb(n, y)


# 9. Use one repeatable stream across languages. Each proposal consumes three draws.
def uniforms(seed):
    while True:
        seed = (16807 * seed) % 2147483647
        yield seed / 2147483647


def chain_comparison(data):
    a, b = shapes(data, "target")
    starts = data["starts"]
    warmup = count(scalar(data, "warmup"))
    retained = count(scalar(data, "retained"), 2)
    seed = count(scalar(data, "seed"), 1)
    if seed >= 2147483647 or len(starts) < 2 or not all(0 < p < 1 for p in starts):
        raise ValueError("Use a valid seed and at least two interior starting points")
    yield "target_mean", a / (a + b)
    stream = uniforms(seed)
    size = retained * len(starts)
    iid = [sorted(next(stream) for _ in range(a + b - 1))[a - 1] for _ in range(size)]
    yield "independent_mean", mean(iid)
    yield "independent_mcse", stdev(iid) / sqrt(size)

    def log_density(p):
        return (a - 1) * log(p) + (b - 1) * log(1 - p)

    for label in ("regular", "narrow"):
        scale = positive(data, label + "_sd")
        means = []
        accepted = 0
        for chain, p in enumerate(starts, 1):
            total = 0.0
            for step in range(warmup + retained):
                z = sqrt(-2 * log(next(stream))) * cos(2 * pi * next(stream))
                proposed = p + scale * z
                log_u = log(next(stream))
                if 0 < proposed < 1 and log_u < log_density(proposed) - log_density(p):
                    p = proposed
                    accepted += step >= warmup
                if step >= warmup:
                    total += p
            means.append(total / retained)
            yield f"{label}_chain_{chain}", means[-1]
        yield label + "_mean", mean(means)
        yield label + "_spread", max(means) - min(means)
        yield label + "_acceptance", accepted / size


# 10. A fixed discount and posterior learning about a mixture are different models.
def historical_weight(data):
    h, m = sample(data, "historical")
    y, n = sample(data, "current")
    for percent in (0, 25, 50, 75, 100):
        delta = percent / 100
        yield f"power_{percent}_mean", (1 + y + delta * h) / (2 + n + delta * m)
    for label in ("current", "aligned"):
        y, n = sample(data, label)
        history = beta_binomial(y, n, h + 1, m - h + 1)
        baseline = beta_binomial(y, n, 1, 1)
        weight = history / (history + baseline)
        yield label + "_history_weight", weight
        yield label + "_mixture_mean", (weight * (h + y + 1) / (m + n + 2)
                                        + (1 - weight) * (y + 1) / (n + 2))


# 11. Use the first crossing. Count each early success only once.
def stopping_rule(data):
    null = probability(data, "null_rate")
    threshold = probability(data, "threshold")
    early = count(scalar(data, "early"), 1)
    final = count(scalar(data, "final"), early + 1)

    def boundary(n):
        for y in range(n + 1):
            if beta_cdf(1 - null, n - y + 1, y + 1) >= threshold:
                return y
        return n + 1  # Unattainable at this look.

    first, last = boundary(early), boundary(final)
    yield "early_boundary", first
    yield "final_boundary", last
    for label, p in (("null", null), ("alternative", probability(data, "alternative"))):
        first_mass = [binomial(i, early, p) for i in range(early + 1)]
        second_mass = [binomial(j, final - early, p) for j in range(final - early + 1)]
        stop = fsum(first_mass[first:])
        later = fsum(w * fsum(second_mass[max(0, last - i):])
                     for i, w in enumerate(first_mass[:first]))
        yield label + "_final_only", fsum(binomial(y, final, p) for y in range(last, final + 1))
        yield label + "_two_looks", stop + later
        yield label + "_expected_n", early * stop + final * (1 - stop)


# 12. Integrate a polynomial on [0,1] using Gauss-Legendre nodes and weights.
def quadrature(order):
    for k in range(1, order + 1):
        x = cos(pi * (k - 0.25) / (order + 0.5))
        for _ in range(12):
            previous, current = 1.0, x
            for j in range(2, order + 1):
                previous, current = current, ((2*j - 1) * x * current - (j - 1) * previous) / j
            slope = order * (previous - x * current) / (1 - x*x)
            if abs(current / slope) < 1e-15:
                break
            x -= current / slope
        yield (1 + x) / 2, 1 / ((1 - x*x) * slope**2)


def difference_tail(experimental, control, margin, rule):
    """P(E − C > margin) with independent Beta posteriors."""
    if margin < 0:
        return 1 - difference_tail(control, experimental, -margin, rule)
    a, b = experimental
    c, d = control
    normalizer = (a + b - 1) * comb(a + b - 2, a - 1)
    width = 1 - margin
    terms = []
    for u, weight in rule:
        x = margin + width * u
        density = normalizer * x**(a - 1) * (1 - x)**(b - 1)
        terms.append(weight * density * beta_cdf(width * u, c, d))
    return width * fsum(terms)


def arm_difference(data):
    prior_a, prior_b = shapes(data)
    margin = scalar(data, "margin")
    if abs(margin) > 1:
        raise ValueError("The margin is a difference of two probabilities")
    for arm in ("experimental", "control"):
        broad, total = sample(data, "resp_" + arm)
        strict, denominator = sample(data, "cr_" + arm)
        if broad < strict or total != denominator:
            raise ValueError("Strict responses must be nested within broad responses")
    for label in ("resp", "cr"):
        y, n = sample(data, label + "_experimental")
        z, m = sample(data, label + "_control")
        a, b = prior_a + y, prior_b + n - y
        c, d = prior_a + z, prior_b + m - z
        rule = list(quadrature((a + b + c + d) // 2))

        def tail(x):
            return difference_tail((a, b), (c, d), x, rule)

        yield label + "_mean_difference", a / (a + b) - c / (c + d)
        yield label + "_above_zero", tail(0)
        yield label + "_above_margin", tail(margin)
        yield label + "_lower_90", quantile(lambda x: 1 - tail(x), 0.05, -1, 1)
        yield label + "_upper_90", quantile(lambda x: 1 - tail(x), 0.95, -1, 1)


if __name__ == "__main__":
    run([
        five_results, flagged_items, prior_surprise, batch_capacity, signal_rate,
        normal_slope, site_prediction, switch_counts, chain_comparison,
        historical_weight, stopping_rule, arm_difference,
    ])
