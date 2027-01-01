# Gene regulatory networks

**Benjamin Lewis** · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods and sources](https://gitbenlewis.github.io/reviews/#methodology)

[Open the live atlas](https://gitbenlewis.github.io/reviews/GRN-Atlas/) · [Offline reader](index.html) · [Explore CellOracle](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle) · [Choose a tool](https://gitbenlewis.github.io/reviews/GRN-Atlas/#tools) · [Read the illustrated guide](output/pdf/GRN-reference-guide.pdf)

This review connects regulatory DNA, protein occupancy and expression measurements with network models of cell-state changes. It includes six interactive cases, 23 analysis tools and 12 worked examples. Each case links results to the underlying paper, data or software.

**Reviewed 28 December 2026.** To read offline, save `index.html` and open it in a browser with JavaScript enabled. The reader, figures, summaries and three downloads work offline from this one file. Follow external citations when connected. Press `/` to search and Escape to return from a citation.

## Eight donors and two ways to combine their cells

[ISG15 in CD14+ monocytes](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/paired) increased in every paired comparison after six hours of interferon-β exposure. The average donor change was +7.26 on the log₂(1 + counts per million) scale. Combining the counts first gave +6.59. Both estimates use 5,385 cells. Pooling weights donors by total counts and applies the log transform after combining them.

[Kang et al., Figure 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC5784859/#F3) describes the experiment. The changes above come from local analysis of [GSE96583, batch 2](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE96583). Each condition had a separate pooled library, so technical effects can contribute to a shared response. RNA changes alone cannot establish direct regulation.

## CellOracle models of mouse blood development

The [mouse cell map](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle) contains 2,671 cells in 24 groups. Its layers distinguish detected RNA from the number of predicted targets. A change in Gata1 abundance need not change the number of [fitted links](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/network). A proposed link to Ube2c also depends on the prior, fitted coefficient and rank within a group such as Ery_4.

The [published controls](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/shift) and [independent local fit](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/projection) show predicted movement relative to randomized comparisons. A projection [score](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/score) measures alignment with a reference direction. It cannot establish that a cell changed fate.

[Python guide](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/celloracle/python) · [CellOracle topics](https://gitbenlewis.github.io/reviews/GRN-Atlas/#lessons/O) · [Target overlap](https://gitbenlewis.github.io/reviews/GRN-Atlas/#lab/E11) · [Projection score](https://gitbenlewis.github.io/reviews/GRN-Atlas/#lab/E12)

## Related studies

| Topic | Investigation | Comparison |
| --- | --- | --- |
| Regional peaks and local protection | [Fetal globin](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/globin) | The BCL11A enhancer, γ-globin promoters, local cuts, cellular HbF and RNA fractions |
| Feedback and timing | [p53](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/p53/binding) | Binding and RNA on a common time axis, a second p53 input condition and a separate zero-input calculation |
| Connectivity and regulation | [Bulk expression](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/bulk) | Co-expression, weighted connectivity, resampling and a tree-based prediction across 462 profiles |
| Independent biological samples | [Interferon response](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/paired) | Detection in cells, pooled counts and paired responses in eight donors |
| Reference sets and rankings | [K562 evaluation](https://gitbenlewis.github.io/reviews/GRN-Atlas/#case/benchmark) | CellOracle and SCENIC+ on their full lists and on the same directed pairs |

The [tool selector](https://gitbenlewis.github.io/reviews/GRN-Atlas/#tools) filters by question, input data, study design, prior information, language and computational load. Compare two methods side by side. Consult the [glossary](https://gitbenlewis.github.io/reviews/GRN-Atlas/#glossary) for definitions and [methods and scope](https://gitbenlewis.github.io/reviews/GRN-Atlas/#about) for the status of each analysis.

## Read, calculate or audit

| Resource | What it contains |
| --- | --- |
| [78-page PDF](output/pdf/GRN-reference-guide.pdf) | Illustrated guide, linked contents, methods, worked examples and source register |
| [Examples ZIP](output/data/GRN-examples.zip) | Small CSVs, standard-library Python and base R calculations, plus a separate CellOracle 0.20.0 walkthrough |
| [Evidence ZIP](output/data/GRN-evidence.zip) | Network tables, study summaries, model coefficients, projections, rankings, sources and a [field dictionary](data/dictionary.md) |
| [93 sources](REFERENCES.md) | Numbered sources with data accessions, figure and table locations, documentation and interpretation notes |
| [Analysis notes](analysis/README.md) · [Example instructions](examples/README.md) · [Validation report](VALIDATION_REPORT.md) | Input hashes, analytical choices, executed checks and limitations |

Only public sources were used. The reader distinguishes reported results, reanalysis of released estimates, independent calculations and explanatory examples. A fitted sign describes a model. A direct regulatory mechanism needs additional evidence. Check [the source terms](REFERENCES.md) before reuse, especially the [CellOracle license](https://github.com/morris-lab/CellOracle/blob/7948870a3b70f7d228e54734e1fa9ed3291fc23b/LICENSE). The K562 tables adapt [BEAR-GRN](https://doi.org/10.5281/zenodo.20704929) by Karamveer K and colleagues under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The dictionary describes the filtering and recalculation.

## Rebuild the reader

5. Work from this folder. The build reads the reviewed records in `data/` and templates in `src/`. It requires Python with ReportLab and the fonts selected in `build_guide.py`. The checks also use pypdf, Node.js, Playwright and Chrome. Put `Rscript` on the path to check both languages. The [validation report](VALIDATION_REPORT.md) gives the tested versions. Rebuilding the reader does not require raw data, CellOracle or network access.
6. Run the following commands. The first writes derived files when needed. The second compares all generated bytes without writing. The remaining commands check the science, archives, PDF and browser interactions.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

7. To verify the calculations without the build tools, run `python3 examples/answers.py` or `Rscript --vanilla examples/answers.R`. Both read the same CSVs and compare their results with [expected.txt](examples/expected.txt).

## Compare implementations

Open [E11](index.html#lab/E11) or the separate [CellOracle walkthrough](index.html#case/celloracle/python). See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
