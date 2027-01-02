# Scientific reviews

[Browse the library](https://gitbenlewis.github.io/reviews/) · [Reading paths](https://gitbenlewis.github.io/reviews/#paths) · [Downloads](https://gitbenlewis.github.io/reviews/#downloads) · [Editorial methodology](https://gitbenlewis.github.io/reviews/#methodology) · [Project documentation](https://gitbenlewis.github.io/)

Explore interactive atlases, research and technical reviews, and a clinical trial data course by Benjamin Lewis. Topics include cancer biology, hematology, immunology, neuroscience, genomics, pharmacology, statistics and scientific computing. These AI-assisted educational materials open in a browser.

Press `/` to search by topic, gene, trial or method. Copy the address to share your search, topic and sort order. The downloads library lists offline readers, PDF guides, evidence tables, trial data and practice files. Chapter references and review dates describe the scope of the evidence.

## Run an example

Search the [download library](https://gitbenlewis.github.io/reviews/#downloads) for `Rust`, `Python + Rust` or `PyO3`. Look for **Worked examples** in a review or atlas, or **Practice files** in the clinical course. Extract the complete ZIP and read its README. The readers show the source and run instructions. The programs run locally on your computer.

[Rust fundamentals](https://gitbenlewis.github.io/reviews/Rust-Fundamentals/) compares three ways to handle a failed read. Its [standalone Rust package](Rust-Fundamentals/examples/README.md) runs offline with Cargo and the Rust standard library.

Start with [six fictional observations](https://gitbenlewis.github.io/reviews/NSCLC-Atlas/#exercises/8) to see how censoring changes a survival calculation. [Call the Rust function from Python](NSCLC-Atlas/examples/README.md#call-the-rust-function-from-python) and check each step by hand. For a second example, [reverse the denominator](https://gitbenlewis.github.io/reviews/RTK-Atlas/#downloads) in a comparison of ERBB2 alterations. Where a Python extension is available, it shares the Rust library with the standalone program. The original Python and R programs remain independent where offered.

## Chapters

<!-- BEGIN GENERATED CHAPTERS -->

### [Acute myeloid leukemia](https://gitbenlewis.github.io/reviews/AML-Atlas/)

AUGMENT-101 reported responses in distinct KMT2A-rearranged and NPM1-mutated cohorts. Response denominators differ between the published analyses and the US label.

### [Myelodysplastic syndromes](https://gitbenlewis.github.io/reviews/MDS-Atlas/)

Identical allele frequencies can hide different clonal histories. Paired samples, single-cell genotypes and IPSS-M clarify the limits of bulk sequencing.

### [p53 in cancer](https://gitbenlewis.github.io/reviews/p53-atlas/)

In MOLM13 leukemia cells, deleting one TP53 allele preserved p21 induction after daunorubicin. Replacing that allele with R248Q abolished the response.

### [Clinical trial data](https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html)

Follow a fictional acute myeloid leukemia trial from source records to CDISC datasets, then analyze safety and survival in Python, R, Rust or Python + Rust.

### [RAS signaling in cancer](https://gitbenlewis.github.io/reviews/Ras-atlas/)

Sotorasib and adagrasib both bind KRAS G12C. In cell models, some substitutions at His95 impaired only adagrasib activity.

### [Farnesyltransferase inhibitors](https://gitbenlewis.github.io/reviews/FTI-Atlas/)

K-Ras can retain a lipid anchor when farnesylation is blocked. RHEB rescue experiments and progerin processing reveal other effects of inhibition.

### [Receptor tyrosine kinases](https://gitbenlewis.github.io/reviews/RTK-Atlas/)

A positive KIT stain identifies protein expression. Phosphorylation assays measure activation. In GIST, genotype helps explain the response to imatinib.

### [Gastrointestinal stromal tumors](https://gitbenlewis.github.io/reviews/GIST-Atlas/)

A spindle cell mass can contain KIT-positive cells even when its tumor cells lack KIT. Stain distribution and sequencing narrow the diagnosis.

### [Pancreatic ductal adenocarcinoma](https://gitbenlewis.github.io/reviews/PDAC-Atlas/)

In 292 resected tumors, proximity of M2-like macrophages to tumor cells was associated with shorter disease-free survival. Density gave a different estimate.

### [Non-small cell lung cancer](https://gitbenlewis.github.io/reviews/NSCLC-Atlas/)

After DNA testing found no driver, RNA sequencing uncovered 36 alterations. The yield was 15.5% among successful tests and 14.2% across all attempts.

### [Renal cell carcinoma](https://gitbenlewis.github.io/reviews/RCC-Atlas/)

In a simulated tumor, two cores disagree on PBRM1. A failed third test leaves two histories possible. Multiregion studies put those limits in context.

### [Salivary gland cancer](https://gitbenlewis.github.io/reviews/SGC-Atlas/)

Mucoepidermoid carcinoma accounted for 8.9% of all tumors and 25.6% of malignancies in a 15-center series. Fusion-selected trials use another population.

### [Colorectal cancer](https://gitbenlewis.github.io/reviews/CRC-Atlas/)

ATOMIC measured disease-free survival after colon surgery. AZUR-1 assessed sustained clinical complete response in rectal cancer. The time origins differ.

### [Stem cell therapies for Parkinson’s disease](https://gitbenlewis.github.io/reviews/Parkinson-Cell-Therapy-Atlas/)

Seven people received grafts in Kyoto. Six entered the efficacy analysis. Motor scores, daily diaries and dopamine imaging capture different effects.

### [Developmental and epileptic encephalopathies](https://gitbenlewis.github.io/reviews/DEE-Atlas/)

The share of EIMFS cases linked to KCNT1 differs from the share of KCNT1 cases with EIMFS. The entry criteria determine which estimate applies.

### [The immune system](https://gitbenlewis.github.io/reviews/Immune-System-Atlas/)

A second airway exposure encounters resident memory cells and antibodies alongside innate defenses. The response to pollen illustrates a different form of recall.

### [Gene regulatory networks](https://gitbenlewis.github.io/reviews/GRN-Atlas/)

ISG15 rose in CD14+ monocytes across paired donors after interferon exposure. Pooling cells and averaging donor responses give different estimates.

### [Chromatin and epigenomics](https://gitbenlewis.github.io/reviews/Chromatin-Atlas/)

Two K562 accessibility peaks overlap HBG1. Only one summit falls inside the transcript. Peak boundaries, strand and genome build affect the comparison.

### [Autoimmune diseases](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/)

Antibodies binding the TSH receptor can stimulate or block it. Functional assays resolve a distinction a binding result alone can miss.

### [Single-cell trajectory analysis](https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/)

Changing the root shifts one pancreatic cell’s pseudotime on an unchanged graph. Lineage tracing provides a separate test of predicted fate.

### [CAR-T therapy](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/)

In ELIANA, 61 remissions represent 81% of recipients and 66% of enrollees. This interim systematic review separates clinical outcomes from CAR design evidence.

### [Linear Algebra for Machine Learning and Bioinformatics](https://gitbenlewis.github.io/reviews/Linear-Algebra-Atlas/)

Reversing a principal axis preserves the fit. Including a held-out airway pair in the fit changes it. The same geometry underlies regression and classification.

### [Regression and statistical learning](https://gitbenlewis.github.io/reviews/Regression-Atlas/)

Compare regression models through the quantities they estimate, the assumptions behind their uncertainty and the validation designs that measure prediction error.

### [Single-cell communication analysis](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/)

TGFB2 ranks first for a tumor expression program, yet CellChat retains no TGFB2 complex under its trimean rule. The same cells support different comparisons.

### [Bayesian statistics](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/)

In a hypothetical trial, adding a look at 10 of 20 outcomes raises the exact false-positive rate from 5.77% to 8.89% under the same posterior rule.

### [Liquid biopsy and measurable residual disease](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/)

DYNAMIC randomized a testing strategy. IMvigor011 randomized treatment after a positive ctDNA result. Trial entry changes what each study can establish.

### [Rust fundamentals](https://gitbenlewis.github.io/reviews/Rust-Fundamentals/)

A read error can turn a partial file into a plausible total. Compare Rust ownership, iteration and error handling in a streaming parser.

### [Neural networks for single-cell analysis](https://gitbenlewis.github.io/reviews/Single-Cell-Neural-Networks-Atlas/)

Across nine marrow donors, scANVI outperformed a PCA classifier on mean macro-F1. For scVI, changing which cell labels counted reversed the comparison.

<!-- END GENERATED CHAPTERS -->

**Clinical trial data resources** · [Field guide (PDF)](https://gitbenlewis.github.io/reviews/clinical_trial_data/output/pdf/CDISC_Cheat_Sheet.pdf) · [Chapter notes and offline instructions](clinical_trial_data/#start-here)

**Farnesyltransferase inhibitor resources** · [Reference guide (PDF)](https://gitbenlewis.github.io/reviews/FTI-Atlas/output/pdf/FTI-reference-guide.pdf) · [Evidence tables (ZIP)](https://gitbenlewis.github.io/reviews/FTI-Atlas/output/data/FTI-evidence.zip) · [Chapter notes and offline instructions](FTI-Atlas/)

**Receptor tyrosine kinase resources** · [KIT example](https://gitbenlewis.github.io/reviews/RTK-Atlas/#kit) · [Reference guide (PDF)](https://gitbenlewis.github.io/reviews/RTK-Atlas/output/pdf/RTK-reference-guide.pdf) · [Evidence tables (ZIP)](https://gitbenlewis.github.io/reviews/RTK-Atlas/output/data/RTK-evidence.zip) · [Chapter notes and offline instructions](RTK-Atlas/)

## Add a chapter

Start with the [standalone chapter template](templates/chapter/README.md). From the repository root, use Python 3.10 or later to regenerate the library and this chapter list with `python -B scripts/build_catalog.py`. Only top-level chapters whose `chapter.json` sets `status` to `published` appear. The generator builds links from each chapter’s declared files. It includes a reading path only when all its chapters are published. Use `python -B scripts/build_catalog.py --check` to detect stale content without writing files.

The library uses `index.html`, `assets/catalog.css` and `assets/catalog.js`. Its filters reflect primary subjects. Search also covers related keywords. The recommended order uses the chapter’s `order` field. Release dates come from the recorded chapter history in UTC. The first nine entries share the earliest preserved release on 22 December 2026. Later edits to catalog artwork and labels leave those dates unchanged.

## Check the site locally

With Node.js 24, Playwright and Google Chrome available, run this command from the repository root.

```sh
node tests/site.cjs
```

The test serves the public pages under `/reviews/` on a temporary loopback port. It checks shareable searches, filters, reading paths and sorting, compares downloads with the release files, follows each chapter link and exercises interactive content. Missing assets, JavaScript errors and pages stuck loading fail the check. If you use Playwright’s bundled Chromium, set `BROWSER_CHANNEL=chromium`.

The local site test also checks the standalone acute myeloid leukemia and myelodysplastic syndromes atlases without network access and compares the downloaded trial CSV with its companion file. It requires no R installation. [GitHub Actions](.github/workflows/reviews.yml) also runs the [course checks](clinical_trial_data/VALIDATION_REPORT.md), including the Python and R examples, numerical comparisons, PDF checks and offline browser tests.

### Check the downloadable programs

From the repository root, run `python3 -B tests/example_coverage.py --inspect` to compare exercise IDs, source files and ZIP contents. Run `node tests/examples.cjs` with the browser setup above to check code panels and downloads on a local server and from offline files.

For the numerical checks, use Python 3.12 with pip, NumPy and maturin 1.10.2, stable Rust with Cargo and rustfmt, and R with the survival package. The [review workflow](.github/workflows/reviews.yml) lists the tested package versions. The first compilation can download pinned crates.

```sh
python3 -B tests/example_coverage.py NSCLC-Atlas
python3 -B tests/example_coverage.py
```

The first command checks one atlas. The second checks all published packages that list Python + Rust. Both extract the downloads into temporary directories, build the standalone programs, install each Python extension in a separate environment and check the results. Use `--drafts` with an explicit chapter folder to test an unpublished package locally. `tests/catalog.py` checks each published download’s language labels against its files.

### Check Safari on an iPhone

The automated checks use Chrome at 320, 390 and 768 CSS pixels with emulated touch, keyboard navigation and horizontal scrolling. Physical iPhone Safari verification remains pending. Use the release under review in portrait and landscape.

1. In **Myelodysplastic syndromes → Single cell**, move **Cells sampled**. Confirm that the result changes and **Reset example** restores it.
2. In **Acute myeloid leukemia → Trials**, tap **Compare two**. Confirm that both study selectors and evidence columns remain readable.
3. In **Clinical trial data → Dataset explorer**, select a participant and swipe across the records. Check that only the table scrolls sideways and the filters remain reachable.
4. Record the tested revision, device, iOS version, orientations and any failures.
