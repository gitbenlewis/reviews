# GRN Atlas · worked examples

## Replay the twelve exercises

1. Extract this entire archive. In a terminal, change to the extracted folder.
2. Run either command below. The first uses Python 3.10 or newer with its standard library. The second uses base R. Each reads the supplied CSVs from beside the script, prints E01 through E12 and compares the results with `expected.txt`. Neither script downloads anything.

```sh
python3 answers.py
Rscript --vanilla answers.R
```

3. Read `REFERENCES.md` in the ZIP or the source register in the reader. The evidence ZIP has a full dictionary. Use the same pairs and scores in both languages. For E06, centered cross-products preserve the correlation without distributing individual expression profiles. E07 uses anonymous, already paired counts. E09 uses a logic check and an audit of the extra mouse prior. E10 scores reference membership and groups tied scores. E11 uses released model edges. E12 recomputes dot products for a separate local simulation and its control. The demonstrated minimum is an extreme selected for illustration.

## Fit the CellOracle example separately

4. Read the [Morris lab terms](https://github.com/morris-lab/CellOracle/blob/7948870a3b70f7d228e54734e1fa9ed3291fc23b/LICENSE) and check whether your use is covered. The lab limits use to noncommercial academic purposes unless arranged separately. The atlas distributes original analysis code and calculated summaries. It does not include the CellOracle software, a training matrix or a serialized model.
5. Review the [network example](https://morris-lab.github.io/CellOracle.documentation/notebooks/04_Network_analysis/Network_analysis_with_Paul_etal_2015_data.html) and the [Gata1 simulation](https://morris-lab.github.io/CellOracle.documentation/notebooks/05_simulation/Gata1_KO_simulation_with_Paul_etal_2015_data.html). Obtain the three public files at the revision listed in `celloracle-inputs.csv`. Save them under the specified filenames in a folder named `inputs`. The walkthrough checks their SHA-256 values. The supplementary CSV expands the candidate network. The example never loads a downloaded Python object.
6. Use a separate, compatible CellOracle environment. The reference run used Python 3.10.20 on macOS arm64, CellOracle 0.20.0, NumPy 1.26.4, pandas 1.5.3, SciPy 1.11.4, Scanpy 1.9.8, AnnData 0.10.8 and scikit-learn 1.3.2. `celloracle-versions.txt` records the actual installed distributions. It documents one environment. Native build tools, OpenMP and compatible binary wheels depend on platform. Consult the [project’s installation instructions](https://morris-lab.github.io/CellOracle.documentation/) before installing.
7. In the activated environment, run the following commands from the extracted folder. Use a new output folder. This calculation can require substantial memory, CPU time and disk space. The example uses a single worker where supported.

```sh
export PYTHONHASHSEED=0 MPLBACKEND=Agg LOKY_MAX_CPU_COUNT=1
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
export MKL_NUM_THREADS=1 NUMBA_NUM_THREADS=1
python -m pip check
python celloracle_walkthrough.py inputs fit
```

8. Inspect the fitted cluster CSVs and `fit/simulation.json`. To repeat the projection using your own unchanged local fits, run the command below in the same environment. It writes a new `simulation.json` in that output directory. Preserve a copy of your previous summary if comparing two runs.

```sh
python celloracle_walkthrough.py inputs fit --replay-fit
```

9. Check the count layer, the group names, 45 PCA dimensions, k = 66 and the base-network orientation. The tutorial H5AD contains a diffusion ordering called `dpt_pseudotime`. The lab’s simulation notebook uses a separate object with a field named `Pseudotime`. This walkthrough builds its own reference gradient. It follows the published choices where specified and evaluates two additional parameter settings.
10. Interpret `networks` by maximum links per group. The selected factor is Gata1. `grid` rows contain position, x, y, fitted pseudotime, gradient x and gradient y. For each run in matching order, `vectors` contains model x, model y, control x, control y, model dot product and control dot product. The mass mask retains sufficiently supported positions in both fields. The model projects changes into the existing layout. Neither control scores nor predicted vectors measure observed cell motion.
11. The initial 10,000-link, three-step run retained 350 locations. Tiny differences in versions, fitting order, native math libraries or the supplied files can alter numerical results. The deterministic answer checks use the included values. No new package fit is needed for them.

## Attribution

12. `shared.csv` is a filtered and realigned derivative of [BEAR-GRN by Karamveer K and colleagues](https://doi.org/10.5281/zenodo.20704929), distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Scores use absolute magnitudes and the maximum per ordered pair. Only pairs shared by the two ranked lists enter this table. See references 24–26 and 77 for context.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- E11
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
python3 -B python_rust.py E11
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_grn bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. By default, E01 through E12 are checked against `expected.txt`. To explore changes to these inputs, append `--explore` after the exercise ID.

### Check an exported CellOracle result

The nine checks `O1` through `O9` correspond to the steps in the reader’s Python guide. Replace `O9` in the commands to change the step.

```sh
cargo run --locked --manifest-path rust/Cargo.toml -- O9
python3 -B python_rust.py O9
```

Inspect [the checks](rust/src/oracle.rs) with [the network summaries](data/oracle.json) and [the local simulation](data/simulation.json). These checks use exported values. Only the separate [Python walkthrough](celloracle_walkthrough.py) reads the original tutorial inputs, verifies their hashes, fits the network and runs the perturbation. Agreement on exported values cannot validate those fits.
