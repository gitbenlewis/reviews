# The immune system

**Innate and adaptive immunity** · Reviewed 28 December 2026 · Standalone educational edition

[Open the live atlas](https://gitbenlewis.github.io/reviews/Immune-System-Atlas/) · [Offline reader](index.html) · [Read the illustrated guide](output/pdf/Immune-System-reference-guide.pdf) · [Evidence tables](output/data/Immune-System-evidence.zip) · [Python, R, Rust and Python + Rust exercises](output/data/Immune-System-examples.zip)

Why can an airway respond differently to the same virus a second time? Why might two people with pollen-specific IgE have very different walks outdoors? The opening stories follow the same tissue through three encounters. Make a prediction, reveal what happened and trace the cells and signals involved. Try the same reasoning on a paper cut.

## Find a route

1. **Guided introduction.** Start with [the first encounter](index.html#case/1). The first three cases have a step-by-step tissue view. The fourth moves to skin. Allow about 15 minutes.
2. **Follow a cell.** [Compare two cells](index.html#labs/cells), from a neutrophil or dendritic cell to a memory B cell or a mucosal-associated invariant T cell. Each profile links to the chapters where its behavior matters.
3. **Full course.** Read [48 illustrated chapters](index.html#course) across eight parts. The course starts with healthy barriers, moves through recognition and memory, and ends with disease, measurement and intervention. Each chapter has two questions with explained answers.
4. **Labs.** The [12 labs](index.html#labs) include a tissue map, comparative timelines, complement pathways, a molecular viewer and three human data investigations. Use Copy link to save a lab’s settings. A file address only works where that copy is available.
5. **Library.** Use [the glossary](index.html#glossary), [study tables](index.html#library), [numbered sources](index.html#sources) and [worked exercises](examples/README.md). Press `/` to search or use the Search button. Escape closes the dialog.

## Course map

| Chapters | Question | Starting point |
| --- | --- | --- |
| 1–6 | Where does immunity live? | [Movement between tissue, blood and lymph](index.html#chapter/1) |
| 7–12 | How does a tissue respond? | [Damage signals, inflammation and innate defenses](index.html#chapter/7) |
| 13–18 | How is a response selected? | [Dendritic cells, receptors and T cell activation](index.html#chapter/13) |
| 19–24 | What changes after exposure? | [B cell responses, antibody classes and memory](index.html#chapter/19) |
| 25–30 | What does the challenge require? | [Infection, injury and repair](index.html#chapter/25) |
| 31–36 | How does balance change across life? | [Tolerance, early life and aging](index.html#chapter/31) |
| 37–42 | What happens when control fails? | [Allergy, autoimmunity, immune deficiency and sepsis](index.html#chapter/37) |
| 43–48 | How can immunity be measured and changed? | [Measurements, vaccines, transplants and treatment](index.html#chapter/43) |

## Reading the evidence

This is a selective human immunology review. It draws on mechanistic studies, research in human tissue, clinical studies, specialist reviews and reference works available by the review date. The [bibliography](REFERENCES.md) gives specific locations for the claims. An article can have several entries for distinct passages. Publication years and online dates can differ. Follow the individual records for dates and corrections.

There are 12 fictional cases. The people and their outcomes are invented. The course separates these examples from reported results and distinguishes experimental models from human findings. Neither a lab result nor a teaching vignette can establish a diagnosis or guide individual care.

The data labs offer a published evidence view and simulated practice. The [study notes](data/studies/README.md) explain eligibility, assays, time points, the limitations of recovered cell counts and discrepancies in the original reports. The tissue, age, vaccine and resource records cannot be added together. [The table dictionary](data/dictionary.md) explains how to read each export in the evidence archive.

The [structure viewer](index.html#labs/structure) projects observed backbone coordinates from [1FDL](https://www.rcsb.org/structure/1FDL) and [1AO7](https://www.rcsb.org/structure/1AO7). It uses the first or A alternate alpha-carbon position, skips unobserved residues and breaks the trace across a gap exceeding 4.5 Å. These are incomplete experimental constructs. The contact shown on the cover is an AI-generated illustration. The other artwork is schematic and the diagrams are not to scale.

## Open and rebuild

Open `index.html` directly in a browser with JavaScript enabled. It embeds the reading material, diagrams, both ZIP downloads and practice CSV files. Keep `output/pdf/Immune-System-reference-guide.pdf` beside it in that relative location for the guide download. Only external papers and optional source checks require a connection.

The following commands run from this directory. The HTML and archives use Python 3.10+ and its standard library. The guide uses Node.js 24, Playwright and installed Chrome. The tests also use pypdf and base R. No package installation is part of a build.

1. Regenerate the reader, [references](REFERENCES.md) and data archives. The guide reads the resulting HTML and shares its diagrams and records.

   ```sh
   python3 -B build.py
   node build_guide.cjs
   ```

2. Verify the outputs and run the checks. Keep `Rscript` on the path for full cross-language coverage. The PDF comparison is byte-for-byte on the same Chrome build, platform and fonts. Other rendering environments may change font metrics or PDF serialization.

   ```sh
   python3 -B build.py --check
   node build_guide.cjs --check
   python3 -B -m unittest discover -s tests -v
   node tests/smoke.cjs
   ```

3. Optionally compare the stored data with the current public coordinate files and Human Cell Atlas summary service. These commands perform network reads. Inspect any difference before updating a snapshot.

   ```sh
   python3 -B collect_structures.py --check
   python3 -B data/studies/verify_hca.py
   ```

See [validation results and limits](VALIDATION_REPORT.md) for the tested environment and coverage.

## Compare implementations

The [library](index.html#library) separates the six simulations from the public tissue counts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
