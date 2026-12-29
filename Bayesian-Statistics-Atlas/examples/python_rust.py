"""Read the exercise inputs in Python and compute every estimate in Rust."""
from inputs import run

try:
    import reviews_bayes
except ImportError as error:
    raise SystemExit("Build reviews_bayes in your active environment. See README.md.") from error


if __name__ == "__main__":
    run([
        reviews_bayes.five_results,
        reviews_bayes.flagged_items,
        reviews_bayes.prior_surprise,
        reviews_bayes.batch_capacity,
        reviews_bayes.signal_rate,
        reviews_bayes.normal_slope,
        reviews_bayes.site_prediction,
        reviews_bayes.switch_counts,
        reviews_bayes.chain_comparison,
        reviews_bayes.historical_weight,
        reviews_bayes.stopping_rule,
        reviews_bayes.arm_difference,
    ])
