# CAR-T therapy

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/) · [Illustrated guide](output/pdf/CAR-T-reference-guide.pdf) · [Evidence archive](output/data/CAR-T-evidence.zip) · [Worked examples](output/data/CAR-T-examples.zip) · [Offline reader](index.html)

**Interim systematic review · Evidence checked 29 December 2026 UTC**

In the ELIANA trial, 61 young people achieved remission. Should you divide by the number who received an infusion, enrolled in the study or entered screening? The atlas starts with that question and follows it through the technology, access to treatment, clinical outcomes and longer follow-up.

## Choose a question

| Question | Where to start |
| --- | --- |
| What happens between referral and follow-up? | [Follow a fictional patient](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#chapter/1) or [browse the course](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#course). |
| What changes when a therapy has two targets? | [Compare two CD19 and CD22 approaches](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#compare?left=v-loop&right=v-auto3) and [count targets, receptors and infusions](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#lab/4). |
| Which designs have actually been studied? | Browse the [technology profiles](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#technology), [evidence coverage](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#coverage) and [related versions](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#lineage). |
| What do we know about benefits and harms? | Read the [findings](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#findings), [randomized comparisons](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#synthesis) and [individual studies](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#studies). |
| How were the reports selected? | Inspect [methods](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#review), [title assessments](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#titles) and [screening decisions](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#audit). |
| Can I repeat an analysis? | Try the [evidence labs](https://gitbenlewis.github.io/reviews/CAR-T-Atlas/#labs) and [six worked examples](examples/README.md) in Python, R, Rust and Python calling Rust. |

Forty illustrated chapters, eight cases and twelve interactive labs connect clinical questions to receptor design, cell source, biological function and evidence. The sixteen technology dimensions cover both research and clinical settings. A profile may describe a product, a variation, a course of treatment or a related platform. Several reports can describe the same participants. A missing entry indicates a gap in what was extracted.

## Read the review without JavaScript

[Findings and limitations](methods/results.md) · [Selection flow](methods/flow.md) · [Methods](methods/report.md) · [Protocol](methods/protocol.md) · [Amendments](methods/amendments.csv) · [Sources](REFERENCES.md) · [Dictionary](data/dictionary.md) · [Validation](VALIDATION_REPORT.md)

The [evidence tables](data/) connect each feature and observation to a source and locator. Check the population, time origin, assessment window, data cutoff and analysis type together. The [selection log](data/selection.csv) includes undecided reports. Paired AI screening, title prioritization and targeted checks do not establish complete coverage. Full-text eligibility assessment, formal bias and certainty assessment and independent human review remain outstanding. This educational atlas cannot guide individual treatment or establish a ranking of products.

## Use offline

Save [index.html](index.html) and open it in a browser with JavaScript enabled. The reader includes the illustrations, clinical summaries, data, exercises and both downloadable ZIPs. Opening publications or trial registries requires a connection. The separate PDF can be saved beside the reader at `output/pdf/CAR-T-reference-guide.pdf`. Each archive includes a SHA-256 manifest. The [evidence archive](output/data/CAR-T-evidence.zip) includes a standalone Python rebuild of the review tables and the [search replay instructions](methods/searches/README.md).

## Rebuild from this repository

Run these commands in `CAR-T-Atlas/` using Python 3.10 or later, pypdf for PDF checks, Node.js, Playwright and Chrome. The build uses the repository’s [example generator](../scripts/atlas_examples.py) and [cover](../assets/covers/car-t-receptor.webp). The cover is a conceptual illustration. It does not depict a measured structure.

```sh
python3 -B build.py
node build_guide.cjs
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node build_guide.cjs --check
node tests/smoke.cjs
```

The build reads local inputs. It does not rerun literature searches. The PDF check compares bytes and can vary with the browser build and installed fonts. For the extracted programs, see the [example requirements](examples/README.md) and run `python3 -B tests/example_coverage.py CAR-T-Atlas` from the repository root.
