# Developmental and epileptic encephalopathies

**[Open the DEE Atlas](https://gitbenlewis.github.io/reviews/DEE-Atlas/) · [Start with KCNT1](https://gitbenlewis.github.io/reviews/DEE-Atlas/#kcnt1) · [Read the 96-page guide](output/pdf/DEE-reference-guide.pdf)**

When spasms stop, what happens to development? In the International Collaborative Infantile Spasms Study (ICISS), the [first report](https://pubmed.ncbi.nlm.nih.gov/27838190/) followed witnessed spasms during a defined period. The [follow-up](https://pubmed.ncbi.nlm.nih.gov/30236380/) measured adaptive skills at 18 months of age. [Switch between outcomes](index.html#iciss/early) and see which children contributed to each comparison.

The *KCNT1* section starts with a different question. How often did researchers find a *KCNT1* cause among people selected for migrating seizures, and how often did people selected for *KCNT1* have that syndrome? [Switch the starting group](index.html#kcnt1/cohorts) and compare the [syndrome series](https://pubmed.ncbi.nlm.nih.gov/31618474/) with the [gene series](https://pubmed.ncbi.nlm.nih.gov/34114611/).

## Find a topic

| Reader question | Where to start |
| --- | --- |
| What is DEE, and how can it change over time? | [First lesson](index.html#chapter/G01) · [Syndrome comparison](index.html#patterns) · [Transition to adult care](index.html#cases/transition/1) |
| What can an electroencephalogram (EEG) show? | [Newborn seizure study](index.html#cases/newborn/1) · [Sleep and development](index.html#cases/sleep/1) · [Migration within a seizure](index.html#patterns/migration) |
| What does a genetic finding establish? | [Looking for a cause](index.html#cases/cause/1) · [Variant evidence](index.html#chapter/G16) · [One family, different features](index.html#cases/family/1) |
| How can I read clinical trials? | [Dravet syndrome](index.html#studies/dravet) · [Lennox-Gastaut syndrome](index.html#studies/lgs) · [Seizure frequency and responders](index.html#labs/X04) |
| How does KCNT1 affect a channel? | [Channel model](index.html#kcnt1/mechanism) · [Neurons](index.html#kcnt1/mechanism/neurons) · [Variant names](index.html#chapter/K05) |
| Which outcomes matter to families? | [Daily function](index.html#chapter/G22) · [Natural history](index.html#studies/natural) · [Caregiver perspectives](index.html#studies/caregivers) |
| What has been studied in KCNT1-related epilepsy? | [Quinidine](index.html#chapter/K10) · [Experimental RNA therapy](index.html#chapter/K11) · [KYRON reports](index.html#kcnt1/evidence) · [Audit a preliminary claim](index.html#labs/X12) |

## Use the reader

1. Save [index.html](index.html) and open it in a browser with JavaScript enabled. The reader, graphics and downloads work offline. External references require internet access.
2. Choose from [24 DEE lessons and 12 KCNT1 lessons](index.html#chapters). Each lesson has a worked interpretation and two questions. The [eight evidence cases](index.html#practice) and [twelve labs](index.html#practice/labs) can be used independently.
3. Press `/` to search. Try `EIMFS`, `R474H`, `S230815`, `JZP6979` or a study identifier. Press Enter to open the first result. Copy the current URL to share the selected lesson, comparison or exercise. Answers remain temporary.
4. Select a citation to view the report, source location and any linked correction. Press Escape to return to the page. The [glossary](index.html#glossary) explains clinical and statistical terms.
5. For a single lesson, use **Print lesson**. For the complete course, use the guide. Its contents, footers and numbered citations link to other pages. The reference titles open public sources.

## Download and audit

| File | Contents |
| --- | --- |
| [Evidence ZIP](output/data/DEE-evidence.zip) | 13 CSV tables, the [data dictionary](data/dictionary.md) and [84 numbered sources](REFERENCES.md) |
| [Examples ZIP](output/data/DEE-examples.zip) | 12 exercises in Python, base R, Rust and Python + Rust, local inputs, 38 checked results and [instructions](examples/README.md) |
| [Validation report](VALIDATION_REPORT.md) | Evidence checks, discrepancies, reproducibility, browser tests and limits |

## Scope

Selected public evidence reviewed through **28 December 2026**. The general course follows developmental and epileptic encephalopathies from infancy through adult care. The dedicated section includes other forms of *KCNT1*-related epilepsy. The review uses public study summaries, aggregate results, journal articles, classifications, clinical guidance, regulatory records, trial registries and labeled preliminary reports. Source availability varies. Some findings rely on public abstracts.

The cases describe named public studies. There are no personal records, simulated patients, uploaded data or synthesized EEG readings. The diagrams are explanatory drawings. The catalog illustration shows a mannequin wearing an EEG cap. Neither can be used to interpret a recording or position electrodes.

This is an educational review. It cannot diagnose an individual, determine the meaning of a personal variant, select treatment or establish current trial eligibility. [Methods and safety resources](index.html#about) explain the scope. Clinical decisions require a qualified professional.

## Rebuild and verify

6. From `DEE-Atlas/`, use Python 3.10 or later with ReportLab and pypdf, base R, Node.js 24, Playwright and Chrome. The examples themselves need only Python or base R. The build uses local Arial and Georgia fonts with a Liberation fallback on Linux. Different fonts, libraries or compression versions can change the generated bytes.
7. To verify existing artifacts, run the last three commands below in the build environment. To regenerate after editing the inputs, start with the first command.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

8. Maintain the JSON tables and dictionary in `data/`, browser sources in `src/`, guide in `build_guide.py` and calculation scripts in `examples/`. The build refreshes the generated HTML, bibliography, CSV copies, guide and both ZIPs from named inputs. The tests exercise the single file offline and through a temporary loopback server.
9. From the repository root, check discovery and navigation with `python3 -B scripts/build_catalog.py --check`, `python3 -B tests/catalog.py` and `node tests/site.cjs`.

## Compare implementations

Start with [the first lab](index.html#labs/X01) to check which children enter the denominator. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
