# Gastrointestinal stromal tumor data exercises

The bundle uses public aggregate observations. The examples run offline with standard Python 3.10 or newer and base R. No individual records or additional libraries are required. Use the examples to study measurement and trial design. These summaries cannot predict individual outcomes.

## Run the exercises

1. Extract the entire archive and enter the extracted folder. When using the repository, build the chapter first and enter its examples directory.
2. Run `python3 -B gist_lab.py > python.tsv` or `Rscript --vanilla gist_lab.R > r.tsv`. Either language covers all exercises.
3. Open the result as a tab-separated table. If you used both languages, compare the rows. Percentages have four decimal places to enable direct checks. A denominator of zero yields NA.

## Interpret the results

1. **Specimens and people.** In `cohorts.csv` find the 2025 series. The 183 records include 141 cell-free DNA specimens and 42 tumor specimens. In the output, find `g-msk25-all` and KIT. Compare 41/42 tumor specimens with 22/23 represented people. The latter counts a person once if any eligible tumor has a qualifying variant. MAX uses a different panel denominator. Check `sharedKeys.csv` before comparing the two series. Do not add the cohorts or their subsets.
2. **Source coding.** For RB1 in `g-msk23-all`, the source has nine values equal to −2 and six equal to −1.5. The portal reports 15 at −2. The measures use specimens on a panel containing the gene with an available copy call. These categories do not specify the exact number of copies in a tumor cell.
3. **Counting once.** In `subsets.csv`, check the 2023 tumor series. The count with either a KIT or PDGFRA variant is 351 + 50 + 2 = 403. Both genes have calls in two tumors, so the sum of marginal counts is too large. A qualifying call can be a passenger. The absence of a qualifying call leaves other mechanisms open.
4. **Plasma yield.** In `plasma.csv`, trace 453 randomized participants to 362 analyzed, 280 with detectable circulating tumor DNA and 213 with detectable KIT mutations. Compare 213/362 with 213/453. The second denominator includes 91 participants who lack an analyzed sample. Their molecular status is unknown here.

## Data and credit

The gene summaries include qualifying protein-altering and splice calls, exclude records marked germline and count a gene once per eligible specimen. Unspecified origin remains unresolved. The joint groups use specimens with both genes on panel. Only tissue contributes to gene frequencies. Subsets are descriptive, with no correction for repeated sampling. See the chapter methods and the locators and URLs in each table.

The repository collector `collect_cohorts.py` accepts nine mutation classifications. They are `Missense_Mutation`, `Nonsense_Mutation`, `Nonstop_Mutation`, `Splice_Site`, `Frame_Shift_Del`, `Frame_Shift_Ins`, `In_Frame_Del`, `In_Frame_Ins` and `Translation_Start_Site`. The two bundled scripts start from the exported counts. They do not reclassify variants.

The adapted cohort, subset, count and overlap tables from [cBioPortal Datahub](https://github.com/cBioPortal/datahub) are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [Dermawan and colleagues](https://pubmed.ncbi.nlm.nih.gov/37477937/) and [Kelly and colleagues](https://pubmed.ncbi.nlm.nih.gov/40694085/) for the studies and their distinct analysis populations. Plasma counts come from [INTRIGUE, Figure 1](https://www.nature.com/articles/s41591-023-02734-5).

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- e-specimen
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
python3 -B python_rust.py e-specimen
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_gist bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises.
