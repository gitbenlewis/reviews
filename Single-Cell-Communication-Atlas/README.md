# Single-cell communication analysis

**Benjamin Lewis** · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods and sources](https://gitbenlewis.github.io/reviews/#methodology)

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/) · [Illustrated guide](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/output/pdf/Communication-reference-guide.pdf) · [Evidence tables](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/output/data/Communication-evidence.zip) · [Python and R examples](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/output/data/Communication-examples.zip)

In the [matched analysis](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/compare), **TGFB2** ranks first among 212 ligands for a malignant cell program. CellChat retains none of its four candidate receptor assemblies with the trimean. With a 10% trimmed mean only ACVR1 + TGFBR1 + TGFBR2 passes the unadjusted cutoff. None of 100 shuffled scores exceeded this score. The finite comparison leaves uncertainty.

The analysis uses 404 cancer-associated fibroblasts and 1,388 malignant cells across ten shared tumor labels from [GSE103322](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE103322) and a [matched matrix](https://zenodo.org/records/3260758). [Puram et al., Figure 4G–I](https://pmc.ncbi.nlm.nih.gov/articles/PMC5878932/#F4) report a response to TGF-β3 in the SCC9 cell line. The role of TGF-β2 in these tumors remains unresolved.

The atlas uses only public data. It separates reported experiments, author-supplied model objects, local analyses and illustrative arithmetic. No cell-level RNA matrices or serialized package objects are bundled.

## Investigations

| Start here | What to inspect |
|---|---|
| [A · Expression](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/signal) | Recount detections in primary tumors or lymph nodes. Compare both receptor genes within each malignant cell. |
| [B · Receptor assemblies](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/receptors) | Separate required subunits, alternatives and modifiers. Resolve the CXCR7 and ACKR3 name change. |
| [C · CellChat](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/cellchat) | Rebuild a directed skin network from interaction scores. Inspect screens, group filters, pathway boundaries and three local settings. |
| [D · NicheNet](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/nichenet) | Reproduce the public head and neck cancer tutorial. Examine gene weights, precision and recall, background choices and sender restrictions. |
| [E · Two models on the same cells](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/compare) | Compare a receptor-specific route with a ligand’s ability to explain partial epithelial–mesenchymal transition. |
| [F · Biological replication](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/paired) | Count usable participants. Inspect a fixed paired RNA contrast and a [MultiNicheNet refit](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/paired?analysis=multi) with independently verified raw counts. |
| [G · Tissue geometry](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/spatial) | Map a mouse Visium section and compare one or two spot spacings with local shuffles. |
| [H · Validation](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#case/validation) | Evidence from the SCC9 experiment and limits on its interpretation. |

Use the [method chooser](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#methods) to compare analysis goals and available measurements. Browse [42 topics](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#lessons), read the [18 worked examples](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#exercises) or look up a term in the [glossary](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#glossary).

## Use offline

1. In [Downloads](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/#downloads), choose **Save the reader**. Alternatively, save the chapter’s `index.html`. Open the file in a browser with JavaScript enabled. It includes all three downloads.
2. Press `/` to search. A copied atlas link preserves the current study and controls.
3. Extract the example ZIP into a new directory. Run `python3 -B explore.py` or `Rscript --vanilla explore.R` there. Neither example needs additional packages. Compare with `expected.txt`.

## Interpretation and reproducibility

The observed cells and predicted interactions have different units. The two pooled skin networks support descriptive comparisons. The paired skin carcinoma analyses use participant-level models. The MultiNicheNet case keeps the tutorial cell labels and reconstructs original RNA counts from GSE144236 because the supplied totals match the SCT metadata. Treat that case as a custom analysis. A gene-level test, a ligand rank and a composite priority do not establish causal signaling.

The [source register](REFERENCES.md) links to studies, data releases and exact package code. See the [field dictionary](data/README.md), [refit instructions](analysis/README.md), [input hashes](analysis/inputs.csv) and [validation report](VALIDATION_REPORT.md). Downloading the upstream inputs requires a network connection. The reviewed sources are a teaching selection through 29 December 2026.

## Build and check

From the chapter directory, run the following commands with Python 3.10 or newer. The assembly step uses the standard library and the checked-in guide. To redraw the PDF first, run `python3 -B build_guide.py` with ReportLab and either the macOS Arial and Georgia fonts or Linux Liberation fonts. Type metrics and PDF bytes can vary across font installations. The tests require pypdf. Browser checks use Node.js, Playwright and Chrome.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
```

Use the separate analysis instructions only when refitting the public studies. The page performs filtering and arithmetic on reviewed summaries in the browser. The R models run during analysis.
