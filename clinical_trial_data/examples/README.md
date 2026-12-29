# LUMEN-301 practice programs

Extract the whole practice ZIP. Start in the folder containing `examples/` and `data/`. The original Python and R walkthroughs use `python3 -B examples/worked.py` and `Rscript --vanilla examples/worked.R`. Substitute `analysis` for the second walkthrough. The original Python lessons use pandas. The R examples use dplyr and survival. The six-section SAS file received static review only.

## Standalone Rust

Use a current stable Rust compiler and Cargo. The first build may download crates. Standalone Rust reads the CSVs directly. It needs neither Python nor R.

```sh
cargo run --locked --manifest-path examples/rust/Cargo.toml -- lesson_01
cargo run --locked --manifest-path examples/rust/Cargo.toml -- exercise_09
cargo test --locked --manifest-path examples/rust/Cargo.toml
```

## Python + Rust

Use Python 3.10 or newer and Rust. From a fresh macOS or Linux shell outside Conda, create an isolated environment. Run the setup once and rebuild the extension whenever you edit Rust.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install maturin==1.10.2
cd examples/rust/bindings
maturin develop --release --locked
cd ../../..
python3 -B examples/python_rust.py lesson_01
python3 -B examples/python_rust.py exercise_09
```

On Windows use `py -m venv .venv`, activate with `.venv\Scripts\Activate.ps1` in PowerShell and run Python commands with `python`. The adapter uses the standard library and the installed extension. To prepare for offline use, install the build tools and run `cargo fetch --locked --manifest-path examples/rust/Cargo.toml` while connected. Then add `--offline` to the Cargo and maturin commands. Keep the Python environment active.

## Choose an example

| ID | Exercise |
|---|---|
| `lesson_01` through `lesson_15` | Numbered course examples. Use two digits. |
| `exercise_01` through `exercise_10` | Programming questions 111 through 120. |
| `worked` | Six sections. Recreate LB, ADSL, ADLB and OS before comparing every exported field. |
| `analysis` | Eight ADaM datasets, biomarker survival and the separate fictional panel in `examples/scans.csv`. |
| `day29` | Field guide page 2. Check measured changes by actual treatment. |
| `operations` | Check text identifiers, dates and reshaped vital signs, then inspect the control tie on day 118, the log-rank test and the unadjusted Breslow Cox fit. |

Pass multiple IDs separated by spaces or omit IDs for all examples. Use `cargo run --locked --manifest-path examples/rust/Cargo.toml -- worked analysis` or `python3 -B examples/python_rust.py worked analysis`. Run on the same extracted files. Both entry points return CSV columns for ID, section, group, measure, full value, display value and unit. A blank value displays as `NA`. For a survival median this means the curve has yet to reach 50%. For a fixed-day estimate check observed follow-up. Counts and date offsets are whole numbers. Probabilities use the 0–1 scale. Percentages use 0–100 for rates and signed percentages for changes.

The standalone entry point is [main.rs](rust/src/main.rs). [python_rust.py](python_rust.py) reads text CSV rows, selects the relevant tables and calls named functions in [reviews_clinical](rust/bindings/src/lib.rs). Each call receives a dictionary from table name to a list of row dictionaries. The compiled extension checks the columns and calls the same [Rust calculation](rust/src/lib.rs) as the standalone program. The returned records contain section, group, measure, optional number, text, unit and display precision. Python formats the output and checks lesson 13 independently with SQLite. Rust compares two ranking algorithms for that lesson. Neither path reads XPORT files. The operations example checks imported CSV values and keys. Use a separate transport reader when working with XPORT.

## Check the inputs

All trial rows are fictional. Use one study per batch. Keep text identifiers intact, preserve reported date precision and treat blank CSV fields as missing. Numeric analysis days count from 1960-01-01. The two dose clocks have no study day zero. OS starts at randomization and counts both endpoints. CNSR 0 denotes an event and 1 denotes censoring.

For a change you can check by hand, make a copy of the extraction. In `data/sdtm/LB.csv` change only the numeric `LBSTRESN` value on participant 001’s sequence 11 from 0.8 to 1.0. Run `lesson_09` with both entry points. The new change should be 1.00 − 1.32 = −0.32 × 10⁹/L, or −24.24%. The separate `worked` cross-check should now reject the edited export. Restore the original file before running the other examples.
