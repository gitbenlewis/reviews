# Non-small cell lung cancer · computational exercises

Run from an extracted copy of this folder. Use Python 3.10 or newer and R 4 with the standard libraries. No internet or installation is needed for the calculations if those interpreters are present.

```sh
python3 -B solve.py > python.csv
Rscript --vanilla solve.R > r.csv
diff -u expected.csv python.csv
diff -u expected.csv r.csv
```

Each script prints the same keys in the same order with numbers rounded to six decimal places. A successful diff prints nothing. Fractions use the 0 to 1 scale. Compare counts and risk sets exactly. The six decimal output is a display convention. The scripts round only at output.

The file exercises.csv contains the analysis description, column meanings, worked interpretation and limitation of each exercise. Sources are keyed to sources.csv in the download or to the atlas bibliography. The code demonstrates descriptive calculations on fixed teaching inputs. It does not analyze a new clinical population.

1. flow.csv and landscape.csv reproduce study aggregates. A blank positive count means only a rounded percentage is represented. The Cancer Genome Atlas (TCGA) call sets and the RNA study have different denominators. In exercise 1 an empty eligible population gives `NA` for its fraction. A measured zero with a positive denominator gives `0.000000`.
2. profiles.csv contains invented profiles. A 1 indicates a positive call, 0 a measured negative and NA unavailable coverage. The two-digit output key records KRAS first and TP53 second. Keep leading zeros as text.
3. observations.csv is entirely synthetic. Each lab has its own a, b and c columns, defined in exercises.csv. Empty fields are unused. No profile represents a real participant.
4. The included expected.csv applies only to the supplied inputs. Work on copies when changing the numbers. Keep the same field names, use positive denominators for the example calculations and rerun both languages.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- 8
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
python3 -B python_rust.py 8
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_nsclc bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Compare the complete CSV with `expected.csv`.

### Call the Rust function from Python

After the build above, open Python in the same virtual environment. These six follow-up times come from the fictional participants T1 to T6 in [observations.csv](observations.csv). Each time pairs with one outcome. `True` means a death was observed. `False` means follow-up ended without an observed death.

```python
from reviews_nsclc import km_steps

times = [2, 2, 4, 5, 7, 9]
events = [True, False, True, False, True, False]

for time, at_risk, deaths, survival in km_steps(times, events):
    print(time, at_risk, deaths, f"{survival:.6f}")
```

The [binding](rust/bindings/src/lib.rs) converts the two Python lists to Rust vectors. It calls `nsclc_lab::km_steps(&times, &events)`, the same [calculation](rust/src/lib.rs) used by the standalone program. Each returned tuple describes one time at which a death occurred.

| Time | At risk | Deaths | Survival through this time |
| ---: | ---: | ---: | ---: |
| 2 | 6 | 1 | 0.833333 |
| 4 | 4 | 1 | 0.625000 |
| 7 | 2 | 1 | 0.312500 |

T2 is censored at time 2 and still contributes to the first risk set. Multiply 5/6 × 3/4 × 1/2 to get 0.312500. Change the second value in `times` to 1 and run the loop again. The first risk set falls to five and the final survival estimate becomes 0.300000. To repeat the change in standalone Rust, edit T2 in a copy of the extracted CSV and rerun exercise 8.
