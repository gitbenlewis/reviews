# Pancreatic ductal adenocarcinoma · data exercises

These exercises use public aggregate data, published study counts and a separate fictional purity model. They describe measurement and study selection. They cannot determine a person's prognosis or treatment. No software packages or network connection are required beyond a standard Python or R installation.

## Getting started

1. Extract the whole archive and enter its folder. In the repository, build the atlas first and enter the examples directory.
2. Run `python3 -B pdac_lab.py > python.tsv` with Python 3.10 or later, or `Rscript --vanilla pdac_lab.R > r.tsv` with base R. Either script covers all five exercises.
3. Read the output as a tab-separated file. Join its record key to the id column of the input CSV. Percentages have four decimal places to allow exact cross-checks. A denominator of zero gives NA. A reported percentage with no published count pair stays in the original CSV only.

## Five questions

1. **Does a label count the same thing as a call?** Find g-msk-all-g12d in alleles.csv. The somatic sequence filter gives 889 tumors with a G12D call among 2,336 on panel. The study annotation gives 892 G12D labels among 2,194 nonblank labels. The two groups share 883 tumors. Reconstruct the six call-only and nine label-only assignments. A net difference of three hides 15 discordances. The nine label-only tumors carry the study’s manually reviewed subthreshold flag. All six call-only tumors have multiple qualifying KRAS protein changes and no single label. These observations do not reveal every curation decision.
2. **Which denominator answers a conditional question?** In counts.csv, add all four cells for g-msk-all-kras. Use 1,707/2,336 for both KRAS and TP53 among all jointly tested tumors. Use 1,707/2,187 for TP53 among KRAS-positive tumors in that set. Repeat for g-msk-all-znrf3. No eligible tumor has a qualifying ZNRF3 sequence event, so the conditional fraction is undefined.
3. **Which dosage categories are missing?** In dosage.csv, separate tumors with and without whole-genome doubling. Of the 223 doubled tumors with a study copy state, eight lack a dosage category. The remaining 215 include 95 labeled with at least three copies. The non-doubled group uses a different threshold. Compare these fractions with the gain field after removing tumors marked for selection of the wild-type allele, as in Fig. 3d. In the non-doubled group 201/934 fall in the higher dosage category, while 180/913 show a gain after selection. The change in denominator matters. Neither calculation reproduces a survival fit.
4. **Which study supplied this denominator?** Compare g-tcga-rich with g-tcga-dilute in contrasts.csv. The Cancer Genome Atlas investigators reported CDKN2A alterations in 42/76 versus 23/74 tumors, split by their estimated tumor fraction. Compare the PASS-01 RNA yield. An exact numerator for a rounded rate is deliberately left blank.
5. **How do two mixtures give 6%?** In purity.csv, compare e-sparse with e-branch. The code scales the illustrated mixture to 10,000 cells. Divide mutant copies by all copies at the locus, including two in each background cell. The first core has fewer cancer cells. In the second core, fewer of the cancer cells carry the altered copy. All cancer cells share the same total local copy count in each example.

## Sources and limits

MSK tables adapt the [public cBioPortal Datahub snapshot](https://github.com/cBioPortal/datahub/tree/407d7340aeee1bee00eeab729c9df411348cc424/public/pdac_msk_2024) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Credit [Varghese et al.](https://pubmed.ncbi.nlm.nih.gov/39753968/) and cBioPortal. Counts are descriptive. Every exported group has one profiled tumor per person. The sample-site and diagnosis-stage views overlap each other. Do not add them. Gene panels limit eligibility. Calls are restricted to somatic coding, splice and translation-start classes as specified in the atlas. These are separate from the investigators’ genomic groups. Other studies contribute reported analyses only.

Each CSV carries source identifiers, locations and URLs. See sources.csv for full credits and exercises.csv for the questions. The calculations never read individual records.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- e-exercise-compare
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
python3 -B python_rust.py e-exercise-compare
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_pdac bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises.
