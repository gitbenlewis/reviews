# Non-small cell lung cancer atlas

**[Open the interactive atlas](https://gitbenlewis.github.io/reviews/NSCLC-Atlas/) · Educational review · 28 December 2026**

An RNA sequencing study found 36 additional alterations. One reader gets 14.2% and another gets 15.5%. [Open the atlas](index.html) and switch the denominator to see why. Follow the numbered citation to [Benayed and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679790/) and check what happened to the specimens that failed sequencing.

The atlas follows lung adenocarcinoma and squamous cell carcinoma from tissue sampling through molecular testing, treatment studies and progression. It is designed for computational biologists and translational researchers. It cannot diagnose, select treatment for an individual or establish current prescribing requirements.

## Explore offline

Open `index.html` in a browser with JavaScript enabled. The reader, diagrams, three molecular structures, search and downloads work from that single file. Links to original publications, study registries and other reviews need a connection.

| Question | Start here | What to check |
| --- | --- | --- |
| What did a negative panel miss? | [Follow the biopsy](index.html#cases/specimen/1) | Tissue availability, coverage, test failure and the [RNA denominator](index.html#labs/rna/attempted) |
| How does one EGFR finding lead to different study questions? | [Three clinical settings](index.html#cases/egfr/1) | Surgery, prior chemoradiation and untreated advanced disease |
| Who entered a squamous study? | [From biopsy to enrollment](index.html#cases/squamous/1) | Histology, treatment timing and [two KEYNOTE-407 analyses](index.html#trials/kn/kn5) |
| What changed at progression? | [Compare the sites](index.html#cases/progression/1) | The difference between tissue, a blood draw, a missed visit and imaging |
| Can I reproduce the published result? | [Audit a figure](index.html#cases/audit/1) | Count the exclusions, check the original source and [run both solutions](examples/README.md) |

1. [Read the 32 chapters](index.html#chapters) in sequence or use **Search** or the `/` key to look up a gene alias, trial name or registry ID. Each chapter includes a worked interpretation, its limitations and two questions with cited feedback.
2. [Try the 13 labs](index.html#labs). In the [EGFR viewer](index.html#labs/structure/2ITZ/858), drag the structure or focus the canvas and use the arrow keys. A table gives the nearest modeled atoms and distances. Use **Reset view** to undo rotation and magnification.
3. [Compare reports](index.html#trials/ada/laura). Check the [outcome definitions](index.html#measures) before comparing the two columns. Search the [targets](index.html#targets), [drugs](index.html#drugs) or [dated US decisions](index.html#actions) separately. Phase and lead sponsor belong to the linked registry record.
4. Select a numbered citation for a locator, original link and list of uses. Use **Return to figure or text** to return to your place. Copy a fragment link to revisit a report pair, assay denominator, lab settings or selected residue. Quiz answers and canvas rotations are temporary.

## Files to take away

| File | Contents |
| --- | --- |
| [Illustrated reference guide](output/pdf/NSCLC-reference-guide.pdf) | Printable chapters, worked figures, study reports, dated decisions, target notes and exercises. Contents, chapter numbers, citations and registry identifiers are links. |
| [Evidence archive](output/data/NSCLC-evidence.zip) | 18 UTF-8 CSV tables, [field definitions](data/dictionary.md) and a [numbered bibliography](REFERENCES.md). Treat IDs such as `01` as text. |
| [Exercise archive](output/data/NSCLC-examples.zip) | Ten exercises with Python, R, Rust and Python + Rust, plus inputs, interpretations and expected output. Extract the complete archive before running a program. |
| [Validation report](VALIDATION_REPORT.md) | Evidence selection, checks, limitations and build environment for this edition. |

## Scope of the evidence

The literature cutoff and review date for this selected edition are 28 December 2026. It includes primary studies, experimental structures, assay and statistical methods, consensus papers, trial registries and dated US Food and Drug Administration (FDA) records. The review is selective. The US timeline covers five decisions from 2024 and 2025. Consult later decisions and the current official label when status matters.

The observations use publication-specific populations. Each clinical estimate stays with its original study, analysis population, endpoint and data cutoff. Multiple reports from the same trial can include the same participants. The comparison tool supplies no pooled estimates or rankings. A sponsor shown in the registry can change over time.

The case histories, sample-level profiles and teaching measurements are fictional. Only the first computational exercise uses published aggregates. Coordinates are derived from the worldwide Protein Data Bank under [CC0](https://www.wwpdb.org/about/usage-policies). The anatomical drawings and pathology schematics were created for this atlas. They are teaching illustrations.

## Rebuild and verify

Run these commands from this directory. No build or server is required to read the existing edition.

1. For regeneration use Python 3.10 or newer with ReportLab. The guide uses system Arial and Georgia on macOS, with Liberation Sans and Serif as Linux alternatives. Exact PDF bytes depend on those font files and the runtime. The [validation report](VALIDATION_REPORT.md) records the tested versions.
2. Regenerate from the source files with `python3 -B build.py`. Use `python3 -B build.py --check` for a read-only comparison. The builder reads the curated JSON and coordinate extracts in `data/`, the reader in `src/`, the drawing and guide modules, and the exercise inputs and solutions. It does not retrieve remote data.
3. Run `python3 -B -m unittest discover -s tests -v` with pypdf available. Include Rscript on the search path to check both languages. The tests extract the examples to temporary folders and build from a clean copy.
4. Run `node tests/smoke.cjs` using Node.js, Playwright and Chrome. The browser checks open the reader directly and on a temporary server bound to the loopback address. The test also exports the repository’s `smoke(page)` entry point.
5. Edit the source JSON or templates, then rebuild. The top-level HTML, bibliography, output files and the copies of `flow.csv`, `landscape.csv`, `exercises.csv` and `sources.csv` in `examples/` are generated.

## Compare four implementations

Open [exercise 8](index.html#exercises/8) to inspect who remains at risk. Choose Python, R, Rust or Python + Rust. The [example project](output/data/NSCLC-examples.zip) contains source and inputs. Follow the [setup and worked change](examples/README.md#rust-and-python--rust). To rebuild the reader from source, retain [the shared reader tools](../scripts/) beside the chapter directory.
