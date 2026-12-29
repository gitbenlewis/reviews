# Single-cell trajectory analysis

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/) · [Read the illustrated guide](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/pdf/Trajectory-reference-guide.pdf) · [Download the tables](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/data/Trajectory-evidence.zip) · [Try Python, R, Rust or Python + Rust](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/output/data/Trajectory-examples.zip)

**Where is this cell going, and how could we tell?** Start with a single pancreatic progenitor in a public mouse embryo study. The same cell appears in three analyses. The choice of starting point changes its pseudotime. RNA measurements constrain its local direction. A model of movement between cells assigns probabilities to possible endpoints.

## Follow cell 1154

1. [Change the starting cell](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/pancreas?cell=1154). With an Ngn3-low origin the selected cell has diffusion pseudotime 0.515. Set the Ngn3-high cell itself as the origin. Its value becomes zero on the same graph. Neither number measures hours.
2. [Inspect Cpe](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/velocity?cell=1154&gene=Cpe). The raw counts for this cell are both zero. Compare the neighborhood averages with the fitted derivative. Decide which evidence comes from the cell itself.
3. [Change the transition model](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/fates?cell=1154). Keep four endpoints. The estimated chance of reaching Beta first changes from 75.1% under the supplied velocity model to 34.9% under the local pseudotime model. Now remove Delta and inspect a former Delta stopping cell. Each setting solves a separate first-arrival problem.
4. [Test a forecast against observed relatives](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/clones). In a different experiment, use day-2 RNA to predict the composition of day-6 relatives in held-out families. Compare against two simple baselines and inspect which families were recovered.

## Choose a question

| Question | Investigation |
| --- | --- |
| Where do two lineage methods agree? | [Compare Palantir and Slingshot in human marrow](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/marrow) and inspect a separate mouse tradeSeq example. |
| Can velocity point backwards? | [Examine changing erythroid kinetics](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/erythroid) with a schematic keyed to a published figure. |
| Can we interpolate an unobserved collection? | [Hold out day 17.5](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/transport) and compare transport with a simple mixture. |
| What happens at a cycle boundary? | [Move the phase cut](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#case/cycle) and compare imaging with expression in matched cells. |

The [method chooser](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#tools) filters 20 approaches by available inputs and goal. Seven [learning paths](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#lessons) cover 42 lessons. The [16 exercises](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#labs) include answer explanations. Use `/` to search. You can select a point on a map or enter its display number. Copy the current URL to share the selected model and cell.

## Use offline or rebuild

5. Open [Downloads](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/#downloads) and save the offline reader. It includes the entire guide and both archives. In a checkout, open `index.html` directly. External references require a connection.
6. For a light numerical check, extract the [examples ZIP](output/data/Trajectory-examples.zip) and run `python3 check.py` or `Rscript --vanilla check.R` inside it. Compare the output with `expected.txt`.
7. To rebuild from the included tables, use Python 3.10 or later in this folder. `python3 -B build.py` writes the standalone page, reference list and ZIP files. It embeds the existing PDF. If lesson text or evidence changes, regenerate the guide first with `python3 -B build_guide.py` using ReportLab and the fonts listed in the [analysis notes](analysis/README.md).
8. Run the checks below. The PDF test uses pypdf. The R test uses base R. The browser test uses Playwright and Chrome. See the [validation report](VALIDATION_REPORT.md) for scope and limitations.

```sh
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
```

See the [source register](REFERENCES.md), [input manifest](analysis/inputs.csv), [analysis and reproduction notes](analysis/README.md) and [table dictionary](data/README.md). All study inputs are public. The reader uses fixed model outputs, small calculations on those outputs and labeled teaching examples. Fate probabilities are conditional estimates. Only the clonal study links sampled relatives across collection times.

## Compare implementations

[Choose an exercise](index.html#labs), answer the question, then inspect the calculation. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
