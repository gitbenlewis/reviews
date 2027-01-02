"""A count and a missing observation have different likelihoods. Standard library."""
from math import exp, lgamma, log, log1p


def nb_log_prob(x: int, mu: float, theta: float) -> float:
    """Negative binomial with mean mu and inverse dispersion theta."""
    return (lgamma(x + theta) - lgamma(theta) - lgamma(x + 1)
            + theta * log(theta / (theta + mu)) + x * log(mu / (theta + mu)))


def mixture(x: int, mu: float, theta: float, pi: float) -> float:
    return (pi if x == 0 else 0) + (1 - pi) * exp(nb_log_prob(x, mu, theta))


def kl_normal(m: float, variance: float) -> float:
    return (m*m + variance - 1 - log(variance)) / 2


def results():
    rows = []
    for mu, gate in [(4.0, 0.0), (4.0, 0.25), (16/3, 0.25)]:
        zero = mixture(0, mu, 2, gate)
        rows.append(dict(mu=mu, gate=gate, mean=(1-gate)*mu, zero=zero,
                         cost=-log(zero), one=mixture(1, mu, 2, gate)))
    return rows


if __name__ == "__main__":
    for row in results():
        print("NB mean {mu:.4f}, gate {gate:.2f}, mean {mean:.2f}, "
              "P(0) {zero:.6f}, P(1) {one:.6f}, -log P(0) {cost:.6f}".format(**row))
    print(f"Positive-count cost increment at fixed component mean {-log1p(-0.25):.6f} nats")
    print(f"KL from N(1,1) to N(0,1) {kl_normal(1,1):.2f} nats")
    print(f"Zero methylated reads at 20 trials and p=0.2: {0.8**20:.8f}")
