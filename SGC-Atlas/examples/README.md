# Reproduce the SGC Atlas labs

1. Download and extract `SGC-examples.zip`. In a source checkout, run `python3 -B build.py` in the chapter first. Open a terminal in the folder with this README and the scripts.
2. Run `python3 -B X01.py` with Python 3.10+ or `Rscript --vanilla X01.R` with base R. Use X02 through X10 for the other labs. Each script needs its matching common file and the CSVs in `data/`. No network or third-party analysis package is used.
3. Compare the one-line output with the `expected` field in `data/exercises.csv`. The same row describes the question, inputs, interpretation, chapter and citation keys. For X06 the display order is all HRAS variants in EMC, Q61R in mutant EMC, Q61R in all EMC, mutant de novo, mutant arising in pleomorphic adenoma and an empty selection. For X10 read the treated and evaluable counts separately.

Read `data/dictionary.md` for units, provenance and missing states. Follow `sources` keys to `data/sources.csv`. Simulated data in X02–X04, X07 and X08 contain no patient records. X07 keeps published and simulated results separate. Published counts are selected aggregates. Do not pool across reports or apply these examples to patient care.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- X01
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
python3 -B python_rust.py X01
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_sgc bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. For a reference solution, see `X01.py` or `X01.R` and the corresponding shared `common` file.
