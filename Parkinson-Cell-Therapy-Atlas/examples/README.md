# Analyses of published results

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

These examples use aggregate evidence from the Parkinson’s Cell Therapy Atlas dated 28 December 2026. Both scripts read the files next to them. They run offline using the Python standard library or base R.

1. Extract the entire archive and open a terminal in that folder.
2. Run `python3 -B exercises.py` with Python 3.10 or later, or `Rscript --vanilla exercises.R` with R 4 or later.
3. Compare the printed results with `expected.txt`. The file `exercises.csv` contains the reasoning and limits for each calculation.
4. Look up each input in `outcomes.csv`, keeping the population, visit, measurement state and unit with the value. E02 additionally checks the cohort link in `studies.csv`. E08 uses study windows and the Japanese action in `decisions.csv`. Match space-separated reference IDs to `sources.csv`.

| Analysis | Interpretation |
| --- | --- |
| E01 | The Kyoto OFF and ON exams involve the same efficacy group. |
| E02 | An extension does not add another twelve recipients. |
| E03 | The higher-dose cohort’s printed diary means reproduce its published 18-month change. |
| E04 | A motor score and a PET signal have different units. |
| E05 | Multiple events can occur in one participant. Safety follow-up can end before a planned visit. |
| E06 | Relative change of rounded group means and the mean percentage change in the paper answer different questions. |
| E07 | Pilot cell lines can share donors. These counts provide no patient response data. |
| E08 | Regulatory terms, study targets and assessment windows belong to separate records. |

A blank denominator is either unresolved for a given visit or inapplicable to clinical participants. A blank SD means this summary has no standard deviation. The scripts do not estimate missing measurements, fit models, or compare effectiveness across studies.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- E06
cargo test --locked --manifest-path rust/Cargo.toml
```

### Python + Rust

Use Python 3.10 or later with Rust installed. In a fresh macOS or Linux shell outside Conda, create a virtual environment and install the pinned build tool. Rebuild after each edit to Rust.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install maturin==1.10.2
cd rust/bindings
maturin develop --release --locked
cd ../..
python3 -B python_rust.py E06
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_pdcell bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Compare the printed results with `expected.txt`.
