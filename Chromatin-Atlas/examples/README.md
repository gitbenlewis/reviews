# Chromatin Atlas calculations

Unzip the examples archive and keep the folder together. No download, account or third-party packages are needed.

1. From the extracted directory run `python3 analyze.py` with Python 3.10 or newer, or `Rscript --vanilla analyze.R` with base R. The scripts read the adjacent `data` directory.
2. To select one or more calculations, append their IDs. For example, `python3 analyze.py X11 X12 X13` or `Rscript --vanilla analyze.R X11 X12 X13`.
3. Match each value to the field order in `exercises.csv`. Python emits JSON. R emits tab-separated results in the same order. Values are calculated before rounding for display. The two languages can differ at machine precision.
4. Read `dictionary.md` for source conventions, licenses and units. `sources.csv` carries the original records. `SHA256SUMS.txt` covers the contents other than itself.

The 80 kb interval is deliberately small enough for simple base sets in Python and logical masks in R. For whole genomes, use sorted interval arithmetic or a genomic-range library. These examples start with published summaries and targeted public extracts. They do not process raw sequencing reads. The full contact triangles are in the separate evidence archive.

In the source checkout, build the chapter first, then extract the examples ZIP into a new directory. The build supplies the CSV inputs alongside copies of these scripts.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an example ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- X11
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
python3 -B python_rust.py X11
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_chromatin bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all examples. The original Python script returns JSON. Use the field order in `exercises.csv` to compare the values with the tabular outputs.
