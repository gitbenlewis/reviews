# Practice with the exported tables

1. Extract the complete example ZIP. Open a terminal in the extracted folder.
2. Read [exercises.md](exercises.md) for the sixteen questions and explanations. The numerical exercises use the supplied data folder. E04 and E11 are interpretation questions. E06 checks four status labels without printing an extra line.
3. Run `python3 check.py` with Python 3.10 or later or `Rscript --vanilla check.R` with base R. Compare the printed figures with [expected.txt](expected.txt). Fractions are on the 0 to 1 scale. E03 gives two display IDs. E16 reports turns.
4. Change a calculation and explain the effect. For E15, compare the equal-family mean with a mean weighted by day-6 family size. For E16, shift both angles modulo one before recomputing the circular distance.

These small scripts recompute summaries from the exported values. Model fitting and original data retrieval are documented in the [public analysis folder](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Trajectory-Atlas/analysis).

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- E01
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
python3 -B python_rust.py E01
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_trajectory bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. The default run checks the exported tables. Use `E04` and `E11` individually to read the discussion prompts. `E06` checks gene status and exits silently on success. Model fitting remains in the separate analysis workflow.
