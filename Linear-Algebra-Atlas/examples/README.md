# Ten calculations in Python and R

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026

From the directory containing both `data/` and `examples/`, run the lines below with installed tools. Each runner prints the requested numeric results as a key and a value separated by a tab. Omit exercise IDs to print the full set. The two languages read the same inputs. They do not call one another.

```sh
python3 -B examples/atlas.py E01 E05
Rscript --vanilla examples/atlas.R E01 E05
python3 -B examples/check.py
python3 -B examples/check.py --only r
```

1. Start with [the calculations](../data/exercises.json) or the interactive reader. Run each calculation before comparing [the reference outputs](expected.tsv). The [data notes](../data/README.md) and [source register](../data/sources.json) cover provenance, units and reuse.
2. Python requires Python 3.10 or later with NumPy. R uses base and recommended components shipped with R. These examples were checked on Python 3.12.16 with NumPy 2.3.5 and R 4.5.3 using double precision. The normal programs do not install software, fetch data or require Bioconductor. The separate optional public data audit uses SummarizedExperiment 1.40.0.
3. Compare values with relative and absolute tolerances of 10⁻⁸. In E04 the deliberately near-dependent system uses 2×10⁻⁷ relative and 5×10⁻⁷ absolute for cross-platform QR calculations. The rank rule retains singular values above max(n,p) ε σ₁. Binary64 ε is about 2.22×10⁻¹⁶. Tiny residuals can differ between libraries. Keep full precision during calculation. The reader normally displays four decimal places, percentage results two and exercise values up to six. The command line prints twelve significant digits.
4. Use [the worked audits](AUDIT.md) for interpretation of E10. The final test results are fixed. Opening the solution files reveals them.

| ID | Work to reproduce | Inputs and controls |
| --- | --- | --- |
| E01 | Reorder by sample ID, then compute Xw | teaching.csv, labels.csv and the weight row of vectors.csv |
| E02 | Reverse a nearest-neighbor decision | Q, U and V in vectors.csv, first coordinate ×3 |
| E03 | Recover two basis coordinates and test dependence | (4,3) in the basis (2,1), (0,1), then replace the second arrow by (4,2) |
| E04 | Check orthogonality and sensitivity | fit.csv, two QR fits at δ=0.001 and 0.0000001 |
| E05 | Recover covariance eigenvalues and singular values | Center teaching.csv, divide the Gram by n−1. Compare projectors and score magnitudes |
| E06 | Measure three reconstruction errors | Teaching table, seed 17, modulus 2147483647 and multiplier 48271 for one probe |
| E07 | Audit a gradient and a masked-attention building block | Smooth two-layer example with step 0.00001 and token rows of vectors.csv with all keys allowed |
| E08 | Compare a paired coefficient and a held-out projection | airway_counts.csv, airway_samples.csv. Withhold N061011 together for transfer |
| E09 | Center implicitly and advance one probability row | vectors.csv, cells.csv. Use k=2, a C–D bridge and a self-loop at I in the walk |
| E10 | Evaluate the two separate public studies | wine.csv fold IDs and the paired airway panel. Keep label and split keys out of numerical features |

## Optional Rust comparison

1. With an installed Rust compiler, run the standalone program on the unquoted teaching table. These commands write the executable only in a temporary directory. They were checked with rustc 1.101.0.

```sh
build_dir="$(mktemp -d)"
rustc --edition=2021 examples/project.rs -o "$build_dir/project"
"$build_dir/project" < data/teaching.csv
```

2. For a Python caller that cleans up its temporary executable, use `python3 -B examples/call_rust.py` or `python3 -B examples/check.py --rust`. The interface is a command-line subprocess with CSV on standard input and output. It checks the hand-derived (A−B)/√2, C−4 coordinates and E01 weight scores. The directions are specific to this teaching fixture.
3. Signs of computed singular vectors can differ across SVD implementations. Compare an entire tied projector, fitted values and distances before concluding that two analyses differ.
