# Six simulated immune system analyses

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

**Exercises 1–6 use simulated inputs and outputs.** The examples use invented people, visits, cell counts and outcomes. They are separate from the human studies in the atlas. Repeated letters in different files refer to different fictional people.

## Run and check the examples

1. Keep the two scripts, `inputs/` and [expected.tsv](expected.tsv) together. Open a terminal in this folder. Choose [Python 3.10 or later](immune_lab.py) or [base R](immune_lab.R). Neither script needs a network connection or extra packages.
2. Run a script without an argument for all six exercises. Add a number from 1 to 6 to run just that exercise. Both scripts find their inputs relative to the script location.

   ```sh
   python3 -B immune_lab.py
   Rscript --vanilla immune_lab.R
   python3 -B immune_lab.py 2
   Rscript --vanilla immune_lab.R 2
   ```

3. Check the full output against the expected output. On macOS or Linux, each command below should print nothing when the values and labels match.

   ```sh
   python3 -B immune_lab.py | diff -u expected.tsv -
   Rscript --vanilla immune_lab.R | diff -u expected.tsv -
   ```

4. Try changing an input in a separate copy. Predict which result should move first. The worked answers describe the original files.

## Read the answers

[exercises.json](exercises.json) contains each description, method, result, limitation, lab number and input filename. [expected.tsv](expected.tsv) contains the numerical answers as tab-separated text. The scripts round to at most four decimal places at output.

| Output field | Meaning |
| --- | --- |
| `exercise`, `group`, `measure` | Exercise number, group or visit and the result being reported. |
| `value`, `unit` | Read these together. A blank value means the quantity cannot be estimated. Zero means a measured or calculated zero. |
| `numerator`, `denominator`, `basis` | Counts behind a percentage, or the number and type of contributors to a summary. Unused fields are blank. The denominator of a donor mean counts donors. |
| `origin` | Always `simulated`, in every input and output. |

`cells/uL` means cells per microliter of blood. `AU` means arbitrary units on a fictional scale. The two examples that use AU have unrelated scales. A change in percentage points is a subtraction of percentages.

## 1. The same count can give two percentages

In [counts.csv](inputs/counts.csv), `sample` identifies a whole-blood specimen. `lymphocytes_per_ul` is its lymphocyte concentration. `b_percent` is the percentage of those lymphocytes that are B cells.

| Sample | Calculation | B cells per microliter |
| --- | --- | ---: |
| First | 1,200 × 0.20 | 240 |
| Second | 2,400 × 0.10 | 240 |
| Third | 1,600 × 0.20 | 320 |

The second specimen has twice as many lymphocytes per microliter as the first. Its B cell percentage can therefore halve while its B cell count stays the same. The third specimen shows why equal percentages need not mean equal counts.

## 2. Pooled cells and donor averages

In [tissue.csv](inputs/tissue.csv), `tissue`, `donor` and `sample` identify the site, fictional contributor and specimen. For a measured sample, `total` counts recovered immune cells. `b_cells` and `t_cells` count two of the cell classes. Other classes can account for the balance.

| `status` | What to count |
| --- | --- |
| `measured` | Keep all measured counts, including zero. A zero among 20 recovered cells differs from having no measurement. |
| `excluded` | A specimen exists but failed a technical check. Its counts are blank and it contributes no fraction. |
| `unsampled` | No specimen exists for this donor and site. Its specimen code and counts are blank. |

For blood B cells, pooling gives (90 + 1) / (100 + 10) = **82.7273%**. The mean of the two donor fractions is (90% + 10%) / 2 = **50%**. The pooled fraction gives each recovered cell equal weight. The mean gives each contributor equal weight.

For lung B cells, combine A’s samples first. A contributes 10/100, B contributes 0/20 and C contributes 10/30. Four samples represent three donors. Pooling gives 20/150 = **13.3333%**. The mean of the three donor fractions is **14.4444%**. Neither summary establishes the fraction of cells in an intact organ.

## 3. A blood fraction and a concentration answer different questions

In [age.csv](inputs/age.csv), each row describes an age `group` and an `assay`. `eligible` counts people considered for that measurement. `measured` counts those with a usable result. The groups represent a single cross-sectional comparison, with no repeated visits over a lifetime.

| Assay | Input and denominator |
| --- | --- |
| PBMC RNA | `b_cells` counts recovered B cells. `total` counts all recovered peripheral blood mononuclear cells (PBMCs) with RNA profiles. These counts are pooled across measured people. |
| Whole blood | `absolute_per_ul` gives the mean B cell concentration measured separately in whole blood. Only people with a usable blood count contribute to that mean. |

Children have 40/400 B cells among recovered PBMCs, and younger adults have 60/600. Both give **10%**. Coverage differs, with 4/6 and 6/6 people contributing RNA profiles. Separate whole-blood means are **380** and **180** B cells per microliter. The contributors need not be identical across assays. In the older group, whole-blood coverage is 0/2, so the mean is blank. Fields belonging to the other assay also stay blank.

## 4. Pair visits before averaging

In [vaccine.csv](inputs/vaccine.csv), each `participant` received a fictional vaccine. `baseline_au` and `day28_au` measure serum binding antibodies in AU. `day1_rna_log2` is the base-2 logarithm of a blood RNA signal divided by its own day 0 signal. A zero means an unchanged signal. A blank means the result is missing.

| Measurement | Included people | Result |
| --- | --- | --- |
| Day 28 minus baseline | A, B, C, F | Changes of +30, +20, +15 and −10 AU average **+13.75 AU**. |
| Paired observations with day 1 RNA | A, B, F | **3 of 4** pairs. B has a measured zero. C lacks the RNA result. |

D lacks a day 28 result. E lacks baseline antibody. Comparing the two visit averages without pairing would use different people. A relationship with an antibody change alone cannot show how many infections a vaccine prevented.

## 5. Separate the remaining signal from a new contribution

In [decay.csv](inputs/decay.csv), `day` measures elapsed days from a fictional starting point. `initial_au` is the initial amount. `half_life_days` is the time each component takes to halve. At `recall_day`, add `recall_au` once. Each row contains the same assumptions so the two components can be calculated directly for any listed day.

The remaining initial amount equals 80 × 2^(−day/20). The recall amount is zero before day 40. From day 40 onward it equals 60 × 2^(−(day − 40)/20).

| Day | Initial component (AU) | Recall component (AU) | Total (AU) |
| ---: | ---: | ---: | ---: |
| 20 | 40 | 0 | 40 |
| 40 | 20 | 60 | 80 |
| 60 | 10 | 30 | 40 |

The assumed addition happens instantly. Real recall responses take time. This model alone cannot estimate memory cell abundance or protection.

## 6. Absolute and relative reductions

[risk.csv](inputs/risk.csv) describes a separate fictional trial. Within each `arm`, `events` counts people who had at least one symptomatic infection. `people` counts everyone followed for the full period in `months`. Each person counts at most once. No participant is lost to follow-up.

| Quantity | Calculation | Result |
| --- | --- | ---: |
| Six-month control risk | 40 / 1,000 | 4% |
| Six-month vaccine risk | 10 / 1,000 | 1% |
| Absolute risk reduction | 4% − 1% | 3 percentage points |
| Relative risk reduction | (4% − 1%) / 4% | 75% |

The absolute reduction corresponds to **30 fewer people with symptoms per 1,000** in this example. The relative reduction uses the control risk as its denominator. If control risk is zero, the relative reduction is undefined. The trial is unrelated to the measurements in exercise 4.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- 1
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
python3 -B python_rust.py 1
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_immune bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. The default command runs the six simulations.

## Check public counts separately

The [recorded summary](hca.json) contains aggregate counts from Human Cell Atlas catalog `dcp60` on 29 December 2026. Project `04e4292c-f62f-4098-ae9b-fd69ae002a90` covers 12 donors and 100 specimens. Each site can include the same people. Compare each row separately to `studies/studies.json`. Avoid adding the rows.

```sh
cargo run --locked --manifest-path rust/Cargo.toml -- hca
python3 -B python_rust.py hca
```

To query the public service, use one of the following commands with an internet connection. These checks do not change the files. If counts differ, inspect project membership and catalog version before drawing conclusions.

```sh
python3 -B studies/verify_hca.py
cargo run --locked --manifest-path rust/Cargo.toml --features online -- hca-online
python3 -B python_rust.py hca-online
```
