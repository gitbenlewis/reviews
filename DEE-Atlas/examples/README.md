# DEE Atlas · Calculation notebook

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

The examples reproduce descriptive calculations using published group data. Python 3.10 or newer and base R are sufficient. All inputs are local. No packages, accounts, network access or participant records are needed.

1. Extract the complete archive if using the ZIP. Run `python3 -B X08.py` or `Rscript --vanilla X08.R` from the extracted folder to compare the EIMFS and KCNT1 cohorts.
2. The two programs print the calculation ID, rounded result and unit. Open `data/calculations.csv` for the measure, inputs, expected value and interpretation. The output uses one decimal place for comparison across languages. Integral counts remain counts.
3. For each measurement ID, look up its definition in `data/facts.csv` and follow the source key to `data/sources.csv`. The reader and guide use the same measurements. `data/dictionary.md` explains units and limits. A reported frequency reduction, a participant fraction and a difference in percentage points are distinct measures.
4. Run any pair below. Do not combine observations from overlapping reports or extrapolate from group summaries to an individual.

| Pair | Topic |
| --- | --- |
| [X01 Python](X01.py) · [R](X01.R) | DEE frequency in a selected group |
| [X02 Python](X02.py) · [R](X02.R) | Diagnostic yield across stages |
| [X03 Python](X03.py) · [R](X03.R) | Seizure diaries and overnight recordings |
| [X04 Python](X04.py) · [R](X04.R) | Frequency versus responders |
| [X05 Python](X05.py) · [R](X05.R) | Developmental scale changes |
| [X06 Python](X06.py) · [R](X06.R) | Absolute difference in spasm control |
| [X07 Python](X07.py) · [R](X07.R) | Follow-up at 18 months |
| [X08 Python](X08.py) · [R](X08.R) | EIMFS and KCNT1 ascertainment |
| [X09 Python](X09.py) · [R](X09.R) | New and previously published cases |
| [X10 Python](X10.py) · [R](X10.R) | Two definitions of response |
| [X11 Python](X11.py) · [R](X11.R) | Safety and completion |
| [X12 Python](X12.py) · [R](X12.R) | Early outcomes and adverse events |

## Limits

These calculations use group summaries. Data are transcribed from public reports. Published adjusted contrasts, confidence intervals and model-based estimates are identified as reported values. The scripts do not impute missing outcomes, estimate individual effects or recommend therapy.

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

Read [the Python calls](python_rust.py), [the reviews_dee bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. In either Rust command, replace `X01` with `M01` to check just its first calculation. The original Python and R scripts run a full lab. Match calculation IDs, rounding and units to `data/calculations.csv`.
