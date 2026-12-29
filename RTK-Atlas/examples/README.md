# When the denominator changes

In the breast cancer study `r-tcga-brca`, how often does an ERBB2 sequence variant coincide with high-level amplification? The two rows for this gene use different, overlapping specimen definitions. Do not pool them. The [RTK Atlas](https://gitbenlewis.github.io/reviews/RTK-Atlas/#pairs) describes the study and shows both directions of the comparison.

Open a terminal in the extracted folder, alongside `pairs.csv`. Run `python3 -B compare.py` with Python 3.10 or later. The first two output fields identify the sample definition and the number of eligible specimens. Then read the two fractions from left to right.

| Specimen definition | Eligible | Amplified among variant-positive | Variant-positive among amplified |
| --- | ---: | ---: | ---: |
| Sequencing and copy profiles | 1,052 | 6/29 | 6/122 |
| Portal combined list | 996 | 6/29 | 6/118 |

The numerator is always the overlap. Add the 23 variant-only specimens to get 29. For the reverse question, add 116 or 112 amplification-only specimens instead. If a denominator is zero, interpret the fraction as undefined. Follow the references, locators and URLs in `pairs.csv` to check the sources.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- ERBB2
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
python3 -B python_rust.py ERBB2
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_rtk bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises.
