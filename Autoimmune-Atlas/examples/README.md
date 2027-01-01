# Autoimmune Disease Atlas · Worked investigations

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

The examples use published aggregate measurements, study designs and a pooled two-dimensional cell map. They teach interpretation and arithmetic. The original Python and R paths run offline without extra packages. The two Rust paths require a one-time build.

1. Extract the entire examples archive into one directory. Preserve the `inputs/` directory. Use Python 3.10 or later, or base R. Run commands from the extracted directory.
2. For the lupus trials, run `python3 -B E06.py` or `Rscript --vanilla E06.R`. Both read `inputs/tulip.csv` and print the same lines as `E06.txt`. “pp” means percentage points.
3. Choose another question in the table and substitute its ID in the command. Each script writes only to standard output. Running a script alone does not change the reference outputs. The repository tests compare both programs with each expected file.

| ID | Question | What to check |
| --- | --- | --- |
| E01 | Are prevalence estimates comparable? | Read the study definitions, periods, selected disorders and extrapolation. Do not divide a national estimate by a health-system denominator. |
| E02 | How does survey weighting matter? | Compare crude positive fractions with published weighted estimates. Only selected age bands are shown. |
| E03 | How many people and samples? | Count technical repeats separately. A missing healthy donor count remains unknown. |
| E04 | Can we account for the plotted cells? | Sum the occupied grid bins and source totals independently. The two views describe the same captured cells. |
| E05 | Can one marker appear in two diseases? | Group reported alleles by marker. No allele harmonization, pooling or individual risk prediction is performed. |
| E06 | Can division reproduce an adjusted difference? | Compute crude rates from group counts. Compare them with the published estimates and retain the original and post hoc versions. |
| E07 | Do the units agree? | Keep observed fractions, annualized rates, registry fields and C-peptide outcomes separate. The registry field labeled per 100 participant-years conflicts with the primary paper. |
| E08 | How did each study measure response? | Inspect disease-specific definitions, follow-up and the lack of concurrent controls. Never add participants across potentially overlapping reports. |

Source keys in the CSV inputs resolve through the accompanying `sources.csv` in the archive or through `../data/sources.json` in the repository. The source notes and data dictionary travel with the archive. Preserve the original units and citations when reusing a result.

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

Read [the Python calls](python_rust.py), [the reviews_autoimmune bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Compare the results with the matching E01–E08 text file.
