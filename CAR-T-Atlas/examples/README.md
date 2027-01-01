# Six ways to audit a CAR-T result

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Extract the archive. From this folder run `python3 -B analysis.py` or `Rscript --vanilla analysis.R`. Both use only their standard libraries. Each writes the same tab-separated text as `expected.tsv`. To inspect a change, pass a folder containing copies of all six CSV files as the first argument. Empty cells mark missing values. An undefined answer prints as NA. The examples do not estimate treatment effects.

1. **Read a remission fraction.** The first ELIANA paper (C1) describes 61 responses within three months, among 75 treated and 92 enrolled. The US Kymriah label (R33) describes a different analysis, with 52 responses among 63 evaluable participants. Do not combine the analyses.
2. **Link study reports.** Count distinct study and report identifiers. Survey papers and updates may reuse participants. For example, the quality-of-life paper S1 and ELIANA papers C1–C3 all link to one trial. This small table omits other reports.
3. **Count overlapping features.** A variant can occur in several categories. Count each variant once per feature before counting all distinct variants. The five examples come from T1, T13, T15, T16 and T17. The table concerns intended configurations. A missing row does not establish absence.
4. **Change the start of the wait.** In the fictional flow file all ten referrals start on day zero. Calculate receipt among people reaching each milestone, then the median number of days among those infused. This conditional median excludes those still waiting or unable to proceed. It cannot estimate the wait for every referral.
5. **Include partial observation.** The fictional survival file follows eight responders from remission. At month 12 the observed fraction uses six with known status. The Kaplan–Meier calculation multiplies the conditional chance of remaining event-free at each event. At month 5 an event and a censoring share the same risk set. A censoring exactly at month 12 counts as followed through that visit. Censoring earlier cannot establish event-free status then. The estimate assumes that those censored would have similar subsequent risks to those still observed. No patient records were reconstructed.
6. **Compare the same people.** The fictional survey uses an arbitrary 0–100 scale. Calculate the difference of available means and the mean within-person change. These answer different questions when the respondent group changes. Neither calculation recovers the missing answers.

For the original medical reports, consult `sources.csv`. Factual extracts and all fictional examples are separate. The fictional examples refer to different groups. Repeated letters across files identify no common individuals.

## Rust and Python + Rust

Extract the whole archive. Work in the folder containing this README and `rust/`. Keep the relative paths intact. You can still run the original examples independently. The Rust library computes the results in both new paths. The Python companion prepares the inputs and calls the compiled extension directly.

### Standalone Rust

Install stable [Rust and Cargo](https://www.rust-lang.org/tools/install). Run all calculations or pass an exercise ID. The first build downloads the locked crates. Python and R are unnecessary.

```sh
cargo run --locked --manifest-path rust/Cargo.toml
cargo run --locked --manifest-path rust/Cargo.toml -- 5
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
python3 -B python_rust.py 5
```

On Windows, use `py -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell. Use `python` for the remaining Python commands. For offline builds, prepare the environment first, run `cargo fetch --locked --manifest-path rust/Cargo.toml` while connected, then add `--offline` to the Cargo and maturin build commands.

Read [the Python calls](python_rust.py), [the reviews_cart bindings](rust/bindings/src/lib.rs), [the calculations](rust/src/lib.rs) and [the standalone program](rust/src/main.rs) together. Omit the ID to run all exercises. Use `data/km.csv` to follow the eight fictional responders. To test changes with all four paths, edit a copy of the data folder inside a second extraction.
