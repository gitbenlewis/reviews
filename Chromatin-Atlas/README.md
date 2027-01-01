# Chromatin and epigenomics

**Benjamin Lewis** · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods and sources](https://gitbenlewis.github.io/reviews/#methodology)

[Open the live atlas](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/) · [Offline reader](index.html) · [Reference guide](output/pdf/Chromatin-reference-guide.pdf) · [Evidence tables](output/data/Chromatin-evidence.zip) · [Python, R, Rust and Python + Rust examples](output/data/Chromatin-examples.zip)

Two K562 ATAC-seq intervals in [ENCFF333TAT](https://www.encodeproject.org/files/ENCFF333TAT/) overlap the [HBG1 transcript](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#locus/HBG1), but only one summit does. On GRCh38, the reverse-strand transcript starts at base 5,249,857 in one-based coordinates. Peak_9228 reaches its maximum at 5,249,959, 102 bases upstream. The overlap rule changes the answer even though the file stays fixed.

The interval browser aligns accessibility, histone modifications, DNA methylation and three-dimensional contacts in the β-globin neighborhood. The files share a cell-line label. They cannot establish that the measurements came from the same cells. Evidence date 28 December 2026.

## Reader and data

1. Visit the [live atlas](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/) or save `index.html` and open it in a browser with JavaScript enabled. The reader, illustrations, search and downloads work offline.
2. Open the [locus browser](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#locus). Switch from peak calls to summit positions and merged coverage. Choose a gene for a closer view. The selection panel also works without pointing at small peaks.
3. Follow a numbered reference to its source details. Use **Link to this source** for a stable address within the reader. Press `/` to search by method, mark, term, topic or accession. Press Escape to close the search or citation window.

| Topic | Assays and data | Case or calculation |
| --- | --- | --- |
| ATAC-seq | [Read quality and peak summits](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#accessibility/atac) · [Accessibility topics](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lessons/A) | [Independent samples](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#cases/cells) |
| Histone localization | [H3K27ac](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#histones/H3K27ac) · [Chemical labels by family](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#histones/labels) · [Evidence levels](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#histones/counts) | [Position numbering](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#cases/marks) |
| 5mC and 5hmC | [Chemistry comparison](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#methylation) · [Strand-specific CpGs](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#methylation/compare) | [Coverage sensitivity](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lab/X12) |
| Chromosome structure | [Structure methods](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#structure) · [Hi-C contact maps](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#structure/matrix) · [Loop 1 at its reported resolution](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#structure/matrix/1) | [Multiway observations](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lab/X18) |
| Regulatory evidence | [Three-way base overlap](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lab/X20) · [Data integration](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lessons/I) | [Globin case study](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#cases/regulation) |
| Study design and file formats | [Assay selector](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#choose) · [Compare methods](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#assays/compare) · [File guide](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#files) | [Assembly mismatch](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#cases/coordinates) |

The [topic index](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#lessons) links 68 topics, 12 cases and 20 reproducible calculations. The [method index](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#assays) contains 161 entries, including protocol variants, comparative methods and computational views. The [glossary](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#glossary) links each term to the relevant topic.

## What the data support

1. The 80 kb interval uses GRCh38, `chr11:[5230000,5310000)`. It includes five signal profiles, peak calls, canonical transcript spans and two whole-genome bisulfite sequencing files. The surrounding 500 kb Hi-C window has independent 5 kb and 10 kb extracts. The hg19 comparison file is excluded from the overlay. The experiments share a cell-line label. Material, passage and treatment may differ. A regional overlap alone cannot establish co-occurrence in a cell or regulation of a particular gene.
2. The histone inventory keeps every labeled cell from the five family sheets in the [CHHM workbook](https://www.ijbs.com/v20/p3760/ijbsv20p3760s3.xlsx). The reader separates reported, inferred, ambiguous and overlapping labels. Omitting broad methyl labels where a narrower label exists matches family totals in [Ma et al., Table 2](https://www.ijbs.com/v20p3760.htm#T2). At 16 positions the broad observation has stronger evidence. [A second count](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/#histones/counts) keeps those observations and omits the corresponding narrower database inference. This reproduces all 20 class counts without establishing the authors’ procedure.
3. The structure index covers every row in [Tavallaee et al., Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC11732852/) and additional methods. These are dated inventories. New and specialized assays, reagent performance and species-specific marks need separate review.
4. This is an educational analysis of released files and study results. It includes no private inputs, raw read reprocessing, clinical judgments or new differential analyses. The reader does not upload files, collect data or call an external analysis service.

## Reproduce a calculation

1. Extract the [examples archive](output/data/Chromatin-examples.zip) and keep its `data` folder beside the two scripts. The extracted examples use Python 3.10 or newer with the standard library, or base R.
2. Run `python3 analyze.py X11 X12 X13` or `Rscript --vanilla analyze.R X11 X12 X13` in the extracted folder. Omit the calculation IDs for the full set. Use `exercises.csv` for the output order and units. Python emits JSON and R emits tab-separated values.
3. Read the [data dictionary](data/dictionary.md), [numbered references](REFERENCES.md) and [validation report](VALIDATION_REPORT.md) for field definitions, attribution, source limitations and verification. Both archives include `SHA256SUMS.txt` for their contents.

## Build and check the chapter

The build uses the public extracts in `data/`, the reader in `src/` and the scripts in `examples/`. Run these commands from `Chromatin-Atlas/`. No network is needed. Use Python 3.10 or later with ReportLab and Pillow. The Python tests also use pypdf, Node.js and Rscript. Browser tests use Playwright and Chrome. The [validation report](VALIDATION_REPORT.md) records the versions used here.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

Edit the inputs and rebuild to change the generated HTML, PDF, archives or bibliography. The PDF uses local Arial and Georgia fonts or falls back to Liberation Sans and Liberation Serif on Linux. Byte comparison requires the same font files, renderer and compression libraries. The reader itself needs no installed analysis packages.

## Attribution

The tables identify the contributing ENCODE laboratories, experiments, files and analysis records. The CHHM adaptations credit Ma, Ding, Xu and Poon (2024) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Transcript spans come from Ensembl release 116. The original nucleosome illustration uses public [PDB 1KX5 coordinates](https://www.rcsb.org/structure/1KX5). The illustration is independent of the K562 experiments. See [scope and rights](data/dictionary.md#scope-and-rights) for the transformations and source policies.

## Compare implementations

Start with [X11](index.html#lab/X11) to compare the strand-specific CpG calculation. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
