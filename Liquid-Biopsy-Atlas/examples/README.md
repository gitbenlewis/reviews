# Six calculations for the Liquid Biopsy and MRD Atlas

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Targeted clinical review · Evidence through 29 December 2026

Every record and probability in these exercises is fictional. The examples illustrate how definitions change an analysis. They cannot establish assay performance, predict an individual's outcome or guide care.

## Run the examples

1. Extract the entire examples ZIP. Open a terminal in the folder containing this README, the CSV files and the `rust/` directory. A repository checkout uses the same draw and event tables from the adjacent `data/` folder.
2. Choose any of the four implementations. Python 3.10 or later uses only its standard library. Base R includes the statistical functions used here. Either can run offline immediately. Stable Rust and the Python extension require the locked build dependencies described below.
3. Omit the final exercise number to run all six. Each command prints four tab-separated columns without a header. Read them as exercise ID, scenario prefixed with `fictional_`, quantity and value. Compare the complete output with [expected.tsv](expected.tsv). An unavailable value prints as `NA`. Counts and days are integers. Probabilities are proportions rounded to eight decimal places.

```sh
python3 -B solve.py 5
Rscript --vanilla solve.R 5
cargo run --locked --manifest-path rust/Cargo.toml -- 5
python3 -B python_rust.py 5
```

## Worked calculations

| Program ID | Calculation | Result and interpretation |
| --- | --- | --- |
| 1 | Count independent templates | With N = 1,000 and p = 0.001, the probability of zero targets is (1 − p)ᴺ = 0.36769542. The probability of one is Np(1 − p)ᴺ⁻¹. Subtract both from one to obtain 0.26424109 for at least two. The probability of any target is 1 − 0.36769542. At N = 0 there is no specimen information. |
| 2 | Compare one, five and twenty reads per template | The read count rises from 1,000 to 20,000 while the chance of zero targets stays unchanged. The hypothetical sampling model ignores recovery, measurement error and all clinical decisions. |
| 4 | Follow P01 from surgery to imaging | The first evaluable detection is on day 150. The first positive scan is on day 210. The signed gap is +60 days. A negative gap would put imaging first. A missing detection or scan leaves the gap unknown. Lead time cannot demonstrate survival gained. |
| 5 | Rebuild one-year predictive values | With 100 events among 1,000 people, the four cells TP, FP, FN, TN are 80, 45, 20, 855. Positive predictive value is TP/(TP+FP) = 64%. Negative predictive value is TN/(TN+FN) = 97.71%. Keep 100 events but use 10,000 people. The 495 false positives now give 80/575 = 13.91% positive predictive value. |
| 6 | Select people at risk on days 30 and 150 | Start with one row per person. On day 30 P04 has a failed test. Seven of eight eligible people have a result. By day 150, P03 had a recurrence, P06 was lost and P07 died without a prior recurrence. P05 lacks a sample, leaving four of five eligible people with an evaluable result. |
| 8 | Reconcile two hypothetical assignment designs | Both start with 100 entrants. Strategy randomization assigns 50 to each arm before the test result. The selected design has 80 evaluable results, 24 detections and 10 people per randomized arm. The other 80 comprise 20 unevaluable, 56 undetected and four detected but unassigned. They are outside the randomized comparison. |

### Read the inputs

1. [inputs.csv](inputs.csv) sets the hypothetical template count and probability, two population sizes, one recurrence count, assumed sensitivity and specificity in whole percentage points, missing outcomes and assignment counts. For the population examples, use percentages that yield whole people. The scenarios use different constructed populations. A row in the assignment example has no identity link to the serial example.
2. `draws.csv` holds the scheduled and actual day, status and evaluability for each fictional visit. Blank days mark an absent collection. Failed samples retain a collection day. The timeline uses P01’s actual collection days. The landmark analysis uses only tests for the scheduled day that were evaluable and already available in this teaching model. An evaluable result labeled `detected`, `below_quantification` or `quantified` counts as positive in this exercise. P04’s day 90 signal was detected without a reliable amount. That visit falls between the two selected landmarks.
3. `events.csv` sets day zero at surgery. `recurrence_day` is the first scan showing recurrence in this example. People remain eligible through their last observed day unless recurrence or death has already occurred, including on the landmark day. The first event determines the exclusion. If the two event dates coincide, count the recurrence first. An early last observation cannot establish one-year status.
4. In the predictive value tables, TP and FP mean true and false positives. FN and TN mean false and true negatives. The incomplete scenario hides 25 outcomes from the original true-negative cell. An observer sees 20 known recurrences and 830 known non-events among 875 negative results. Treat all 25 unknowns as recurrences for the lower bound and as non-events for the upper bound. The result is 830/875 through 855/875, or 94.86% to 97.71%. The point estimate is unavailable. These bounds describe missing outcomes only.

### The effect of a day 90 detection

Work in a second copy of the extracted project. In `draws.csv` change the P01 day 90 record from `P01,D90,90,,plasma,ctDNA,not_collected,0` to `P01,D90,90,90,plasma,ctDNA,detected,1`. Run each command above with `4`. Expect a first detection on day 90 and an interval of 120 days. Imaging and follow-up did not change. Restore the original file before comparing with the reference results.

## Native implementations

1. The [standalone program](rust/src/main.rs) and [Python binding](rust/bindings/src/lib.rs) share the [calculation library](rust/src/lib.rs). The [Python companion](python_rust.py) reuses the reference script’s input handling and printing. It sends the prepared inputs directly to the compiled `reviews_mrd` functions. The independent [Python](solve.py) and [R](solve.R) references do their own arithmetic.
2. Use stable Rust with Cargo. For a standalone check run `cargo test --locked --manifest-path rust/Cargo.toml`. The first build may download crates. Cache them with `cargo fetch --locked --manifest-path rust/Cargo.toml` before going offline. Add `--offline` after `cargo run` or `cargo test` when using the cache.
3. For Python + Rust, prepare the virtual environment and build once from the extracted directory. On macOS or Linux run the following commands. Rebuild the extension after changing the Rust code.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install maturin==1.10.2
cd rust/bindings
maturin develop --release --locked
cd ../..
python3 -B python_rust.py 4
```

4. On Windows, use `py -m venv .venv`, activate in PowerShell with `.venv\Scripts\Activate.ps1` and use `python` for the remaining Python commands. For an offline extension build, first prepare the virtual environment, maturin and crate cache while connected. Add `--offline` to the maturin command. If `reviews_mrd` cannot be imported, confirm that the active Python environment is the one used to build it.

All CSV inputs are original teaching fixtures for this atlas. The study reports and their clinical populations are documented separately in the evidence archive.
