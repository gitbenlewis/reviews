"""Use Python's CSV reader and call the compiled Rust functions for each exercise."""

from solve import run

try:
    import reviews_mrd as lab
except ImportError as exc:
    raise SystemExit("Build reviews_mrd in the active environment as described in README.md.") from exc


if __name__ == "__main__":
    run({
        "1": lambda n, p: lab.count_templates(n, p),
        "2": lambda n, p, copies: lab.repeated_reads(n, p, copies),
        "4": lambda draws, scan: lab.first_signal(draws, scan),
        "5": lambda total, events, se, sp, missing: lab.predictive_table(total, events, se, sp, missing),
        "6": lambda day, people: lab.landmark_counts(day, people),
        "8": lambda entered, evaluable, detected, a, b, selected:
            lab.participant_flow(entered, evaluable, detected, a, b, selected),
    })
