# Colorectal cancer · Six data exercises

Which people, specimens or measurements belong in the denominator? Each exercise changes one part of that question. The screening populations, RNA profiles and postoperative histories are fictional. The cohort tables and trial results describe groups. These exercises cannot predict an individual outcome.

## Run offline

1. Extract all of `CRC-examples.zip`. Keep the `examples/` and `output/data/` folders side by side. The same layout works in a built copy of the atlas.
2. From their parent directory, run either command below. Choose [Python 3.10 or later](crc_lab.py) or [base R](crc_lab.R). No extra packages are needed. From another directory, give the path to the script. Each script finds the CSVs relative to its own location.
3. Open the result as tab-separated text. If both runtimes are available, run both commands. On macOS or Linux, `diff -u python.tsv r.tsv` should print nothing.

```sh
python3 -B examples/crc_lab.py > python.tsv
Rscript --vanilla examples/crc_lab.R > r.tsv
```

The `exercise` column matches `id` in [exercises.csv](../output/data/exercises.csv). Read each `value` with its `unit`. The scripts print calculated percentages to four decimal places and RNA values to two. The `numerator` and `denominator` columns show the counts behind each fraction. In the output, a blank means the field does not apply. In the inputs, a blank can mean a missing observation.

## 1. What does a positive screen mean?

Find the two rows in [screening.csv](../output/data/screening.csv) with 100 or 1,000 cancers, 80% sensitivity and 95% specificity. Everyone receives reference assessment. Sensitivity acts on the people with cancer. Specificity acts on those without cancer.

| Cancers in 20,000 | True positive | False positive | False negative | True negative | Positive predictive value |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 80 | 995 | 20 | 18,905 | 80 / 1,075 = 7.4419% |
| 1,000 | 800 | 950 | 200 | 18,050 | 800 / 1,750 = 45.7143% |

In the first population, 5% of 19,900 people without cancer test positive. Those 995 false positives greatly outnumber the 80 true positives. The test assumptions stay fixed while prevalence changes. The fraction of positive screens that identify cancer therefore changes too. In [US screening guidance](https://www.cancer.org/health-care-professionals/american-cancer-society-prevention-early-detection-guidelines/colorectal-cancer-screening-guidelines.html), a positive non-colonoscopy test calls for diagnostic colonoscopy.

## 2. Which cases have both files?

Use [cohorts.csv](../output/data/cohorts.csv) for project sizes, [availability.csv](../output/data/availability.csv) for single-file counts and [overlaps.csv](../output/data/overlaps.csv) for the union, `either`. Within each project, add the cases with STAR RNA counts to those with masked somatic mutation files and subtract the cases with at least one file type. Check the result against `both`.

| GDC project | Intersection | RNA only | Mutation file only | Neither | All cases |
| --- | ---: | ---: | ---: | ---: | ---: |
| TCGA-COAD | 458 + 428 − 459 = 427 | 31 | 1 | 2 | 461 |
| TCGA-READ | 167 + 155 − 170 = 152 | 15 | 3 | 2 | 172 |

These are open-file queries from the National Cancer Institute’s Genomic Data Commons on 28 December 2026. “Only” refers to this pair of file types. A case can contain several specimens. Pairing the assays requires checking the specimen identities. A mutation file alone says nothing about whether a particular variant was detected.

## 3. Which specimens could show a TCF7L2 change?

Join `g-msk-all` in [strata.csv](../output/data/strata.csv) to `groupId` in [mutations.csv](../output/data/mutations.csv). Select `variant = any`. From 1,134 specimens, subtract those without sequencing and those on panels that omitted the gene.

| Gene | No sequence | Off panel | Positive specimens | Positive people |
| --- | ---: | ---: | ---: | ---: |
| KRAS | 0 | 0 | 495 / 1,134 = 43.6508% | 486 / 1,099 = 44.2220% |
| TCF7L2 | 0 | 214 | 124 / 920 = 13.4783% | 122 / 900 = 13.5556% |

The earliest panel in [Yaeger et al., Figure 1](https://pubmed.ncbi.nlm.nih.gov/29316426/) omitted TCF7L2. Treating those 214 specimens as negatives would depress the fraction. A person with several eligible specimens counts once and is positive if any eligible specimen is positive. Use the supplied person counts because specimen totals cannot identify repeats.

These [cBioPortal study](https://www.cbioportal.org/study/summary?id=crc_msk_2017) summaries exclude identified germline calls and retain calls with unspecified origin. Every positive specimen in these two rows has at least one call with unspecified origin. An unlisted change cannot establish complete coverage or normal function.

## 4. Can a matrix signal double with fixed profiles?

In [mixture.csv](../output/data/mixture.csv), hold each marker’s three values fixed. Change the shares of RNA contributed by epithelial, stromal and immune cells, in that order. Multiply each value by its share and add the contributions on the linear scale.

| RNA shares (%) | Matrix calculation | Matrix units | Shared marker units |
| --- | --- | ---: | ---: |
| 60 / 25 / 15 | 0.60 × 2 + 0.25 × 90 + 0.15 × 1 | 23.85 | 30.00 |
| 30 / 55 / 15 | 0.30 × 2 + 0.55 × 90 + 0.15 × 1 | 50.25 | 30.00 |

The matrix marker more than doubles because the stromal profile has the largest value. The shared marker stays at 30 because every profile contributes the same value per unit of RNA. These illustrative RNA shares cannot establish the proportions of cells in a tissue.

## 5. Who enters the postoperative comparison?

A landmark is a time when eligibility and the test result are assessed before counting subsequent events. Rebuild the groups from [landmarks.csv](../output/data/landmarks.csv) separately at weeks 4 and 12 after surgery.

1. Exclude recurrence at or before the landmark. This removes J at week 4 and A and J at week 12.
2. Of those remaining, exclude people whose observation ended before the landmark. This removes I at week 12.
3. Exclude missing draws among the remaining people. This removes E at week 4 and H at week 12. Ten people enter at week 4 and eight at week 12.

| Week | Circulating tumor DNA | Later recurrence by week 52 | Event-free through week 52 | Unknown at week 52 |
| ---: | --- | ---: | ---: | ---: |
| 4 | Detected | 2 | 1 | 1 |
| 4 | Undetected | 2 | 3 | 1 |
| 12 | Detected | 2 | 0 | 1 |
| 12 | Undetected | 1 | 4 | 0 |

Follow K in the output’s `detail` column. K has two detected draws, no recorded recurrence and observation only through week 35. K’s status at week 52 remains unknown in both analyses. A’s recurrence at week 8 counts after the first landmark and prevents entry at the second. The second analysis also has less time until week 52. See [Giobbie-Hurder et al.](https://pubmed.ncbi.nlm.nih.gov/23835712/) on time-dependent selection.

## 6. Which AZUR-1 interval can you reproduce?

[Response counts](../output/data/response.csv) come from [US prescribing information, Table 13](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761174s015lbl.pdf#page=31). AZUR-1 was a single-arm trial of dostarlimab in locally advanced rectal cancer with high microsatellite instability or deficient mismatch repair. The endpoint here is clinical complete response sustained for 12 months (cCR12). The clock starts at the first post-treatment assessment documenting that response.

| Assessment on 20 April 2026 | Responses / evaluable | cCR12 | Exact 95% interval | Label interval |
| --- | ---: | ---: | ---: | ---: |
| Independent central review | 54 / 116 | 46.5517% | 37.2381–56.0457% | 37–56% |
| Investigator | 98 / 144 | 68.0556% | 59.7780–75.5724% | 60–76% |

Both assessments draw from the same 154 treated people. At cutoff, 38 people with a centrally assessed complete response had less than 12 months of follow-up. Their sustained response was still pending. Assessment dates and response calls can differ. The aggregate counts cannot measure agreement between reviewers.

Python finds the lower Clopper–Pearson limit by varying the binomial probability until the chance of at least the observed number of successes is 0.025. It repeats the calculation for failures and subtracts that limit from one for the upper bound. R uses [binom.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html). Round only at the end. Both calculations reproduce Table 13. The [FDA notice](https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-dostarlimab-locally-advanced-rectal-cancer) gives 27–56% for central review. The output retains the conflicting lower limit separately.

## Trace the evidence

Split each input’s `refs` on the literal delimiter ` | ` and match each key to `id` in [sources.csv](../output/data/sources.csv). References for fictional examples explain their assumptions. The TCGA Research Network contributed the GDC data. The MSK summaries derive from cBioPortal and are offered under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/) where applicable. Consult the [portal’s licensing clarification](https://groups.google.com/g/cbioportal/c/j6TJOsUmdS8) and the original studies for reuse conditions.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- e-ex-screening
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
python3 -B python_rust.py e-ex-screening
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_crc bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Leave the adjacent data directory in its original location when extracting the archive.
