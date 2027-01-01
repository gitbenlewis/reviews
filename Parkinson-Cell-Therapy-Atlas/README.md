# Stem cell therapies for Parkinson’s disease

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

**[Open the interactive atlas](https://gitbenlewis.github.io/reviews/Parkinson-Cell-Therapy-Atlas/) · Educational review · 28 December 2026**

Seven people received grafts in Kyoto. Four of the six assessed for benefit improved on a movement exam in the OFF state. The [American Parkinson Disease Association article](https://www.apdaparkinson.org/article/japan-approves-first-stem-cell-therapy-for-parkinsons-disease/) and the [Kyoto study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12095070/) describe the same participants from different perspectives. [Compare the two populations](index.html#case/kyoto/group), [compare the exam with daily life](index.html#case/kyoto/measures) and then [read the Japanese decision](index.html#case/kyoto/decision).

Open [the offline atlas](index.html) directly in a modern browser with JavaScript enabled. The file contains the illustrations, public data, analyses and downloads.

## Review topics

1. **Daily life and study participation.** Read about [movement and symptoms](index.html#lessons/family), explore the [dopamine pathway](index.html#lesson/P02) and consider [participation and support](index.html#lesson/P25). Page 3 of the [reference guide](output/pdf/PD-cell-reference-guide.pdf) is a one-page handout.
2. **Cell sources and studies.** [Compare programs](index.html#programs/aspen/kyoto). Select a study to check its design and assessment window. Each program has a separate profile and timeline. Explore [Aspen Neuroscience](index.html#program/aspen), [BlueRock Therapeutics](index.html#program/blue), [STEM-PD](index.html#program/stem) or [Kyoto University and Sumitomo Pharma](index.html#program/kyoto).
3. **Daily function.** Select a visit in the [exPDite diary](index.html#case/diary/hi). Switch cohorts to see why rounded visit means can give a different answer from the reported change. Follow the [study record](index.html#trials/expdite) to the [original paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC12095069/) and compare the [two randomized designs](index.html#case/diary/design).
4. **Published data.** [Cell biology and clinical evidence](index.html#lessons/research) opens the available observation tables within the review. See [the PET calculation](index.html#lab/E06) or another [analysis](index.html#labs). Use a numbered citation to check a source and its figure or section. Press Escape or select **Return to reading** to resume.
5. **Terms and studies.** Press `/` or use Search to find a product name, registry identifier, author or term. Explore the [glossary](index.html#glossary) or [filter the sources](index.html#sources). A link such as [source 2](index.html#source-2) also opens directly. Searches stay in the browser.

## Downloads

| File | Contents |
| --- | --- |
| [Reference guide](output/pdf/PD-cell-reference-guide.pdf) | Illustrated PDF with a visit handout, two cases, four profiles, 28 topics, study records, observations, analyses, glossary and linked references. |
| [Evidence archive](output/data/PD-cell-evidence.zip) | Nine UTF-8 CSV tables, [field definitions](data/dictionary.md) and a [numbered source register](REFERENCES.md). Match the source keys before using an observation. |
| [Example archive](output/data/PD-cell-examples.zip) | Eight examples in Python, R, Rust and Python + Rust with public inputs, explanations and expected output. Extract the entire archive first. See [instructions](examples/README.md). |
| [Validation report](VALIDATION_REPORT.md) | Evidence selection, known gaps, checks and build environment for this edition. |

## Scope and limitations

The literature cutoff and review date are 28 December 2026. The four programs were selected to explain how cell source, donor relationship, trial design and regulatory decisions affect interpretation. This educational review also covers earlier graft research, a personalized case, a separate Korean study and a different hypothesis for stromal cells. It does not cover every clinical program or country.

All clinical and preclinical observations are public aggregates. No invented participant records, simulated outcomes or confidential data enter the atlas or its exercises. Illustrations are original schematics. The [source register](REFERENCES.md) distinguishes study reports, public filings, registry plans, regulator documents, meeting material and developer statements. Multiple reports can cover the same people. Estimates retain their own population, measure and follow-up. The atlas does not pool uncontrolled results or rank the products.

Direct access to the Japanese registry varied. The [methods](index.html#about) explain the use of indexed registry fields. Check current study records and local decisions before relying on a dated status. This edition has had no independent clinical review. It cannot determine personal eligibility or recommend treatment.

## Rebuild and verify

1. Work from this directory. Edit the reviewed records in `data/`, the reader in `src/` or the build sources. The builder regenerates the HTML, numbered references, exercise CSVs, PDF and ZIPs. It makes no network requests.
2. For a rebuild use Python 3.10 or later with ReportLab and the fonts described in the [validation report](VALIDATION_REPORT.md). For tests use pypdf, Rscript, Node.js, Playwright and Chrome. Reading the existing files requires none of these tools.
3. Run the following commands. The first writes the generated files. The second compares them with a fresh in-memory build without writing. The remaining commands check the evidence, downloads and browser interactions.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

The browser check uses offline files and a temporary loopback server that serves only the reader. The original examples use the Python standard library and base R.

## Compare implementations

In [E06](index.html#lab/E06), compare the calculations while keeping the measurement units and follow-up visits together. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
