# FTI Atlas

## Farnesyltransferase inhibitors

[Open the interactive review](https://gitbenlewis.github.io/reviews/FTI-Atlas/) · [Print the reference guide](output/pdf/FTI-reference-guide.pdf) · [Download the evidence tables](output/data/FTI-evidence.zip)

Which cellular functions depend on protein farnesylation, and when does blocking that step create a therapeutic opportunity? The 18 chapters follow the evidence from the chemistry of a protein tail to clinical endpoints in cancer and Hutchinson-Gilford progeria syndrome.

For offline use, download [index.html](index.html) and open it in a browser with JavaScript enabled. The diagrams, chapter text, knowledge checks, citation details and downloads travel with that file. Opening an original paper, registry, label or database record requires a connection. On a small screen, tap a compound drawing, choose **Original size** and scroll inside the image to inspect individual atoms.

## Three routes through the review

| Starting question | Where to look | What to compare |
| --- | --- | --- |
| Which proteins can take a different lipid? | [Network](index.html#network) and [proteins](index.html#proteins) | Compare HRAS with KRAS, then try RHEB and RhoB. Check whether the experiment measured lipid identity, location or function. |
| What else changes when FTase is inhibited? | [Chapters](index.html#chapters) 7–12 and [pathways](index.html#pathways) | Follow RHEB to mTOR complex 1, progerin to the nuclear envelope, Spindly to chromosome alignment and DNAJA1 to selected mutant p53 proteins. |
| Does biochemical activity translate to patient benefit? | [Structures](index.html#structures), [compounds](index.html#compounds), [trials](index.html#trials) and [evidence](index.html#evidence) | Compare substrate processing, response and survival. Keep the disease, selection rule, assessor, analysis group and follow-up period attached to the result. |

## How to read the evidence

This is an educational narrative review of selected reports available through **22 December 2026**, reviewed on that date. It includes experimental studies, peer-reviewed trials, conference reports, registry results, chemical and structural records and the US lonafarnib label. It does not provide treatment recommendations, a systematic literature search or a current list of recruiting trials.

The network illustrates possible changes to newly modified proteins. It does not predict concentration, timing, tumor response or the effects of a particular regimen. The protein list is a curated sample. It separates direct substrates from processing enzymes, downstream effects and controls. Two entries describe distinct forms derived from `LMNA`. HDJ-2 and DNAJA1 name the same protein. Chapter 18 labels its fictional cell-line example explicitly.

The 21 clinical records cover 16 disease contexts. A record may represent a particular cohort, outcome analysis or regulatory comparison. One study can contribute several records and a single record can cover several diseases. Read the denominator and limitations before comparing results. Use [the reference list](REFERENCES.md) to identify the relevant figure, table, section or registry endpoint and [the verification report](VALIDATION_REPORT.md) to review corrections and limitations.

The printable guide summarizes the chapters and three case studies. It numbers 68 selected sources in order of first use. The interactive review numbers all 146 sources. To match a reference across editions, use the source ID printed after the year in the guide. For example, `c-label` identifies the US lonafarnib label in both editions and in [sources.csv](output/data/sources.csv).

## Files and rebuild

| Location | Purpose |
| --- | --- |
| [Biology](data/biology.json), [therapeutics](data/drugs.json), [clinical and translational evidence](data/clinical.json) | Chapter prose, questions, curated data and shared source identifiers. |
| [Molecular data](data/structures/) | Seven chemical diagrams and selected experimental coordinates from five structures. Individual source records describe provenance. |
| [Browser source](src/) | HTML template, styles and interactions. |
| [Builder](build.py) and [guide renderer](build_guide.py) | Generate the portable review, reference list, evidence archive and PDF from the curated data. |
| [Evidence files](output/data/) | Individual CSV files and a ZIP. In each row, the lines in `refs`, `locators` and `urls` correspond in order. Match each identifier to `id` in [sources.csv](output/data/sources.csv). |
| [Checks](tests/) | Build and offline browser checks. |

Use the same Python environment and fonts for byte comparisons. The reviewed build used Python 3.12.16, ReportLab 4.4.10, Pillow 13.0.0 and the macOS fonts Arial, Arial Bold and Georgia. The Linux fallback uses Liberation Sans and Liberation Serif and may change PDF layout and file hashes. Browser checks require Node.js, Playwright and Chrome. Activate the Python environment and run these steps from the repository root.

1. Regenerate the outputs after editing the source files.

   ```sh
   python -B FTI-Atlas/build.py
   ```

2. Check that the saved artifacts match their sources and run the focused tests.

   ```sh
   python -B FTI-Atlas/build.py --check
   python -B FTI-Atlas/tests/test_build.py
   node FTI-Atlas/tests/smoke.cjs
   ```

3. Verify the public catalog against the [chapter metadata](chapter.json).

   ```sh
   python -B scripts/build_catalog.py --check
   python -B tests/catalog.py
   ```

## Molecular data credits

Six compound drawings come from [NCBI PubChem](https://pubchem.ncbi.nlm.nih.gov/). The [darlifarnib drawing](data/structures/darlifarnib.png) is a PNG conversion of the [EMBL-EBI ChEMBL structure CHEMBL6164353](https://www.ebi.ac.uk/chembl/api/data/molecule/CHEMBL6164353.json) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The three-dimensional views use selected coordinates from the [Protein Data Bank](https://www.wwpdb.org/about/usage-policies). See [molecular identity and provenance](VALIDATION_REPORT.md#molecular-identity-and-provenance) for individual records and verification.
