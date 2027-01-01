# Single-cell trajectory analysis

**Benjamin Lewis** · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods and sources](https://gitbenlewis.github.io/reviews/#methodology)

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/) · [Read the illustrated guide](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/pdf/Trajectory-reference-guide.pdf) · [Download the tables](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/data/Trajectory-evidence.zip) · [Try Python, R, Rust or Python + Rust](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/data/Trajectory-examples.zip)

[Cell 1154](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/pancreas?cell=1154) is an Ngn3-high progenitor in a graph of 2,531 pancreatic cells from mouse embryos at day 15.5. Its diffusion pseudotime changes from **0.515** relative to Ngn3-low cell 1701 to **0** when it serves as its own origin. Both values describe relative position, with no elapsed hours attached.

The [original study](https://pubmed.ncbi.nlm.nih.gov/31160421/) supplied the biological setting. The local comparison uses [processed releases](analysis/inputs.csv) matched by barcode and gene. Including 3,696 cells in a new graph changes the result again, even with the original Ngn3-low reference.

## What this cell reveals

Both raw [Cpe counts](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/velocity?cell=1154&gene=Cpe) are zero. Neighboring cells contribute information to its positive fitted derivative. In the [four-endpoint models](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/fates?cell=1154), the predicted probability of reaching Beta first is 75.1% with the supplied velocity kernel and 34.9% with the local pseudotime kernel. Both the graph and the directional rule differ. Dropping Delta changes which cells stop a trajectory.

The pancreas study did not follow this cell’s descendants. In a [separate experiment](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/clones), observed relatives in held-out families allow a comparison between a forecast from day-2 RNA and day-6 cell composition.

## Studies and comparisons

| Topic | Investigation |
| --- | --- |
| Agreement between lineage methods | [Compare Palantir and Slingshot in human marrow](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/marrow) and inspect a separate mouse tradeSeq example. |
| Reversed velocity | [Examine changing erythroid kinetics](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/erythroid) with a schematic keyed to a published figure. |
| Interpolation at a held-out collection | [Hold out day 17.5](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/transport) and compare transport with a simple mixture. |
| Phase across a cycle boundary | [Move the phase cut](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/cycle) and compare imaging with expression in matched cells. |

The [method chooser](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#tools) filters 20 approaches by available inputs and goal. Seven [sections](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#lessons) cover 42 topics. The [16 worked examples](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#labs) link calculations to their interpretation. Use `/` to search. You can select a point on a map or enter its display number. Copy the current URL to share the selected model and cell.

## Use offline or rebuild

1. Open [Downloads](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#downloads) and save the offline reader. It includes the entire guide and both archives. In a checkout, open `index.html` directly.
2. For a light numerical check, extract the [examples ZIP](output/data/Trajectory-examples.zip) and run `python3 check.py` or `Rscript --vanilla check.R` inside it. Compare the output with `expected.txt`.
3. To rebuild from the included tables, use Python 3.10 or later in this folder. `python3 -B build.py` writes the standalone page, reference list and ZIP files. It embeds the existing PDF. If topic text or evidence changes, regenerate the guide first with `python3 -B build_guide.py` using ReportLab and the fonts listed in the [analysis notes](analysis/README.md).
4. Run the checks below. The PDF test uses pypdf. The R test uses base R. The browser test uses Playwright and Chrome. See the [validation report](VALIDATION_REPORT.md) for scope and limitations.

```sh
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
```

See the [source register](REFERENCES.md), [input manifest](analysis/inputs.csv), [analysis and reproduction notes](analysis/README.md) and [table dictionary](data/README.md). All study inputs are public. The reader uses fixed model outputs, small calculations on those outputs and labeled teaching examples. Fate probabilities are conditional estimates. Only the clonal study links sampled relatives across collection times.

## Compare implementations

[Worked examples](index.html#labs) pair each result with its calculation and interpretation. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
