# Renal cell carcinoma · five data exercises

How can a percentage rise when the number of positive tumors falls? Start with the assay requirement, then change the unit of analysis, the handling of missing tests and the clinical endpoint. Each script runs all five exercises offline. The biopsy example is fictional. The study summaries describe groups and cannot guide individual care.

## Run either script

1. Extract the entire `RCC-examples.zip` archive. Keep `examples/` and `output/data/` under the same parent folder. These instructions also work in a built copy of the atlas.
2. From that parent folder, run either command below. From another working directory, supply the path to the script. Both scripts locate the CSV files relative to their own location.
3. Open the resulting file as tab-separated text. If you have both Python 3.10 or later and base R, run both commands and compare the files. On macOS or Linux, `diff -u python.tsv r.tsv` should print nothing.

```sh
python3 -B examples/rcc_lab.py > python.tsv
Rscript --vanilla examples/rcc_lab.R > r.tsv
```

The `exercise` column links to [exercises.csv](../output/data/exercises.csv). Read `value` with `unit`. For rates and means, `numerator` and `denominator` show the inputs. The scripts print these results to four decimal places, median correlations to two and the final difference to one. In the sampling exercise, `detail` gives the regions or the interpretation. A blank field in the output means the field does not apply.

## Change the assay requirement

Filter [mutations.csv](../output/data/mutations.csv) to `groupId = g-hist-clear` and `gene = VHL`. Of 488 reviewed clear cell tumors in the TCGA study, which ones contribute to each fraction? The mutation annotation file (MAF) supplies the first selection. The joint selection also requires copy number and messenger RNA data.

| Selection | Listed / included | Listed (%) | Included but unlisted | Excluded |
| --- | ---: | ---: | ---: | ---: |
| MAF | 255 / 463 | 55.0756 | 208 | 25 |
| Joint | 254 / 457 | 55.5799 | 203 | 31 |

Subtract `annotated` from `included` to count unlisted tumors. Subtract `included` from `eligible` to count exclusions. Requiring three assays removes one listed tumor and five unlisted tumors, so the listed fraction rises. A blank gene annotation cannot establish complete coverage. Across histologies, Table S1 flags 803 mutation inclusions while the Methods report 804 exomes. The calculation uses the clear cell flags in Table S1.

## Count people, tumors and regions

In [observations.csv](../output/data/observations.csv), `g-ob-people`, `g-ob-tumors` and `g-ob-regions` describe the primary TRACERx Renal study. The 101 participants contributed 106 primary tumors and 1,206 regions. The mean is 1,206 / 106 = **11.3774 regions per tumor**. Repeated sampling increases spatial detail without increasing the participant count.

The 77 tumors with a VHL mutation are included in the 95 with pathway disruption. The broader definition adds 18 tumors, including 17 with methylation and one with a TCEB1 event. Both rates use 106 tumors. The companion spread study counts 38 overlapping participants, 463 primary regions, 56 pairs and 169 matched regions separately.

## Distinguish unknown from absent

In [sampling.csv](../output/data/sampling.csv), three regions belong to one fictional tumor. Read `call` before looking at `truth`. A 1 means detected, 0 means assessed and absent, and a blank means the test failed. The scripts report all observed patterns before revealing the simulation.

| Feature | A | B | C | Conclusion from the tests |
| --- | --- | --- | --- | --- |
| Chromosome 3p loss | 1 | 1 | 1 | Shared across all sampled regions |
| VHL | 1 | 1 | 1 | Shared across all sampled regions |
| PBRM1 | 0 | 1 | Failed | Regional variation, exclusivity unresolved |
| MTOR | 0 | 1 | 0 | Private to B among these regions |
| SETD2 | 0 | 0 | 1 | Private to C among these regions |

PBRM1 is detected in B, absent in A and unknown in C. Calling the blank a zero would make PBRM1 look private to B. The fictional truth places it in B and C. Complete results in these cores still leave unsampled parts of the tumor unobserved.

## Summarize paired measurements

Each row of [pairs.csv](../output/data/pairs.csv) represents one gene. Spearman’s rho describes how closely RNA and protein rank the same specimens. Take the median of `tumorRho` and `normalRho` separately. Split `programs` on the literal delimiter ` | ` to test membership. Keep genes without a program in the overall analysis. A gene may belong to several programs.

| Gene set | Genes | Tumor median | Adjacent kidney median |
| --- | ---: | ---: | ---: |
| All genes | 7,026 | 0.43 | 0.34 |
| Glycolysis | 22 | 0.63 | 0.41 |
| Oxidative phosphorylation | 79 | 0.15 | 0.48 |

The CPTAC study paired RNA and protein within 103 tumors and 72 adjacent kidney tissues. The Results mention 7,027 pairs. The Methods and the named genes in Table S4 give the 7,026 used here. Adjacent tissue came from people with cancer. These medians summarize reported rank correlations. They cannot establish which pathway a tumor depends on.

## Keep the response denominator

Find `c-ls005-response` and `c-ls005-control` in [trials.csv](../output/data/trials.csv). In the September 2026 [US belzutifan label, Table 18](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215383s013lbl.pdf#page=28), LITESPARK-005 randomized 374 people to belzutifan and 372 to everolimus. The confirmed objective response calculation uses those with measurable disease at baseline.

| Arm | Responses / measurable | Response (%) |
| --- | ---: | ---: |
| Belzutifan | 82 / 373 | 21.9839 |
| Everolimus | 13 / 364 | 3.5714 |

Calculate `100 * (82 / 373 - 13 / 364)` before rounding. The difference is **18.4 percentage points**. Subtracting the label’s rounded percentages would give 18. The scripts require explicit counts and stop if either arm lacks them. This descriptive contrast cannot replace a time-to-event analysis or its confidence interval.

## Sources

Use each input row’s `refs` to find source titles, URLs and locations in [sources.csv](../output/data/sources.csv). The TCGA Research Network’s [Ricketts et al. Table S1](https://pubmed.ncbi.nlm.nih.gov/29617669/) was grouped by histology and assay. [Clark et al. Table S4](https://pubmed.ncbi.nlm.nih.gov/31675502/) was reorganized by gene and program. Both adaptations are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The TRACERx counts come from the [primary tumor report](https://pubmed.ncbi.nlm.nih.gov/29656894/) and [companion spread study](https://pubmed.ncbi.nlm.nih.gov/29656895/).

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- e-eligibility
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
python3 -B python_rust.py e-eligibility
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_rcc bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Leave the adjacent data directory in its original location when extracting the archive.
