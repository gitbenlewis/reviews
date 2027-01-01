# Pancreatic Ductal Adenocarcinoma Atlas

[Open the interactive review](https://gitbenlewis.github.io/reviews/PDAC-Atlas/) · [Read the 60-page guide](https://gitbenlewis.github.io/reviews/PDAC-Atlas/output/pdf/PDAC-reference-guide.pdf) · [Get 27 evidence tables](https://gitbenlewis.github.io/reviews/PDAC-Atlas/output/data/PDAC-evidence.zip) · [Python, R, Rust and Python + Rust examples](https://gitbenlewis.github.io/reviews/PDAC-Atlas/output/data/PDAC-examples.zip)

**Evidence through 22 December 2026**

Two biopsies each show a KRAS variant in 6% of the DNA copies at one position. In the first, 12% of cells are cancer cells and all of them carry the variant. In the second, 60% are cancer cells and only one in five of those carries it. In both examples, each cell has two copies of the gene and each carrier has one altered copy. [Compare the mixtures](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/purity/e-sparse) and switch to **Small subclone** to see how both observations can be true.

This standalone review connects pancreatic anatomy, tissue diagnosis, tumor biology, treatment studies and molecular measurements. It focuses on pancreatic ductal adenocarcinoma (PDAC). It discusses other pancreatic tumors where distinguishing them changes the interpretation. The clinical histories and pathology exercises are fictional. This educational resource cannot recommend treatment or predict an individual outcome.

## Topics

| Topic | Explore | Read |
| --- | --- | --- |
| Anatomy and jaundice | [Follow the bile duct](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#sites/bile) and [work through a presentation](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#cases/e-head). | [Anatomy and risk](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/1) |
| Ductal morphology and cell of origin | [Trace a possible lineage](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/evolution) and [inspect a biopsy](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#specimens/b-specimen-duct). | [Cell state and ancestry](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/2) |
| Limits of detection | [Review DNA and RNA assays](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#assays/b-rna) and [follow a case without a KRAS call](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#cases/e-fusion). | [Alternative drivers](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/7) |
| KRAS protein changes | [Compare codons](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#variants/b-g12d), [rotate a G12D structure](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/structures/7RPZ/12) and [inspect a ternary complex](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/structures/9BG6/12). | [Alleles and dosage](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/5) |
| Pathway recovery | [Follow receptor feedback](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#pathways/b-path-feedback) and [inspect a second signaling route](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#pathways/b-path-pi3k). | [Adaptive signaling](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/8) |
| Cell composition and bulk RNA | [Mix the signals](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/expression) and [highlight neighboring cell types](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/spatial). | [Cell states](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/11) and [spatial studies](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/12) |
| Time origin in treatment studies | [Follow a maintenance decision](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#cases/e-brca) and [compare two POLO endpoints](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/trials/c-polo/c-polo-os). | [Maintenance studies](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/20) |
| Overlapping study reports | [Compare the overall RASolute 302 population with its RAS G12 subset](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/trials/c-rasolute/c-rasolute-g12), then [compare two data cutoffs](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/trials/c-rasolute/c-rasolute-update). | [RAS inhibition](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/22) |
| Discordant blood markers | [Follow three fictional histories](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/liquid) and [a postoperative signal](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#cases/e-relapse). | [Monitoring](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/23) and [symptoms and nutrition](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapter/24) |

The [28 chapters](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#chapters) include 170 sections with linked sources. Six [specimen examples](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#specimens), eight [case histories](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#cases) and eight [interactive labs](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs) provide other entry points. Compare [study analyses](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#trials) with [therapy profiles](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#drugs) and [dated US decisions](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#actions). Each uses a different unit of evidence.

## Study populations

Start with the [cohort explorer](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts). A cohort is the group of people included in a study. Each study below answers a different question. The atlas keeps the studies separate.

| Population | Starting group | Denominator definition |
| --- | --- | --- |
| [Memorial Sloan Kettering](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-msk-all/KRAS/sequence) | 2,336 people, one profiled tumor each | Specimen site, stage at diagnosis, panel coverage, clinical annotations and availability of a copy-number fit. |
| [The Cancer Genome Atlas](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-tcga) | 150 resected primary ductal adenocarcinomas in the 2017 report | The investigators divided tumors by estimated cancer cell fraction. The broader pancreas project includes additional diagnoses. |
| [PASS-01](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-pass) | 160 randomized participants with metastatic disease | Treatment receipt, successful molecular profiling and second-line treatment select different groups. |
| [Hwang and colleagues](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-hwang) | 48 people with resected tumors | Single-nucleus data came from 43 tumors and spatial profiles from 21. Eighteen contributed to both assays. |

1. [Compare G12D calls and labels](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-msk-all/G12D/allele). The totals differ by three. The groups differ on 15 tumors.
2. [Inspect KRAS and TP53 together](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-msk-all/KRAS/paired). Keep the numerator fixed and change the denominator. Then switch to ZNRF3 to see the difference between a measured zero and an undefined fraction.
3. [Check KRAS dosage](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#labs/cohorts/g-msk-all/wgd/dosage). Count usable dosage labels. Start again from the full group before comparing the gain measure with the published analysis.

The MSK aggregates adapt the [fixed cBioPortal Datahub release in a public fork](https://github.com/cbioportal-curation-gene-update/datahub/tree/407d7340aeee1bee00eeab729c9df411348cc424/public/pdac_msk_2024) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Credit [Varghese and colleagues](https://pubmed.ncbi.nlm.nih.gov/39753968/) and cBioPortal. Only aggregate values are distributed. The [current portal](https://www.cbioportal.org/study/summary?id=pdac_msk_2024) groups KMT2D and MLL2 under one gene identifier and returns integer copy codes. The atlas retains exact gene symbols and the original fractional codes. The [comparison](VALIDATION_REPORT.md#msk-snapshot-and-scope-of-reuse) gives the counts. The other three studies contribute published results.

## Read and reproduce offline

1. Save [index.html](https://gitbenlewis.github.io/reviews/PDAC-Atlas/index.html) and open it in a browser with JavaScript enabled. The reader, drawings, coordinates, evidence and downloads travel together. Search by gene, trial name, source or registry identifier.
2. Open a numbered citation to find the original work and its evidence location. Use the [source directory](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#sources) to see where a source appears. The same identifiers connect the [bibliography](REFERENCES.md) and [downloadable tables](https://gitbenlewis.github.io/reviews/PDAC-Atlas/#downloads).
3. Follow the [exercise instructions](examples/README.md) to reproduce the selected calculations in Python or R. See the [validation report](VALIDATION_REPORT.md) for methods, source limits, software, checks and file digests.

## Rebuild from the repository root

Use Python 3.10 or newer, ReportLab and the fonts described in the validation report. The browser checks use Node.js, Playwright and Chrome. Run these commands from the repository root.

```sh
python3 -B PDAC-Atlas/build.py --check
python3 -B -m unittest discover -s PDAC-Atlas/tests
node PDAC-Atlas/tests/smoke.cjs
```

The build check uses local files and reports missing or changed outputs without rewriting them. To regenerate this atlas after an edit, run `python3 -B PDAC-Atlas/build.py`. The optional network command `python3 -B PDAC-Atlas/collect_cohorts.py --check` reads the pinned public study in memory and compares its summaries with the local data. It does not update the snapshot.

## Compare implementations

Open [the exercise](index.html#downloads/e-exercise-compare) and compare the result with the original scripts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
