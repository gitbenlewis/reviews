# Colorectal Cancer Atlas

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/CRC-Atlas/) · [Read the 82-page guide](https://gitbenlewis.github.io/reviews/CRC-Atlas/output/pdf/CRC-reference-guide.pdf) · [Download 34 evidence tables](https://gitbenlewis.github.io/reviews/CRC-Atlas/output/data/CRC-evidence.zip) · [Get the Python, R, Rust and Python + Rust exercises](https://gitbenlewis.github.io/reviews/CRC-Atlas/output/data/CRC-examples.zip)

**Evidence reviewed through 28 December 2026**

**Two tumors have the same DNA repair defect. What counts as success?** A surgeon has removed a [colon tumor](https://gitbenlewis.github.io/reviews/CRC-Atlas/#home/colon). A [rectal tumor](https://gitbenlewis.github.io/reviews/CRC-Atlas/#home/rectum) is still in place. Compare the stains and then switch to **Outcome**. Why can one investigation measure recurrence after surgery while another asks how long a response lasts? Follow [the two studies side by side](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/trials/c-atomic/c-azur-icr/open).

This educational review covers adenocarcinoma of the adult colon and rectum. It brings pathology, molecular biology, computational methods and clinical evidence together in 36 chapters. The 12 cases, 12 diagnostic specimens and teaching simulations are fictional. The atlas cannot establish a diagnosis, estimate an individual outcome or recommend treatment.

## How to read it

1. For offline use, save the [standalone HTML file](index.html) and open it in a browser with JavaScript enabled. You can move that file to another folder and disconnect from the network. The figures, search, chapters, questions and all downloads remain available. Opening an original paper or another review requires a connection.
2. Use **Menu** for the full contents. Press `/` to find a gene, a trial, a source ID or a citation number such as `#12`. Select a numbered citation for the source and locator. Select **Find this source in the review** to see where the evidence appears.
3. Use **Downloads** for an illustrated guide, the evidence archive and the Python, R, Rust and Python + Rust exercises. The [reference index](REFERENCES.md) and [source table](output/data/sources.csv) share the numbers in the reader and guide.

## Choose a question

| Question | Try it | Read further |
| --- | --- | --- |
| How much does a positive screen tell us? | [Change the frequency of cancer](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/screening/100/80/95) while holding sensitivity and specificity fixed. | [Screening and symptoms](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/2) and [a positive screen](https://gitbenlewis.github.io/reviews/CRC-Atlas/#cases/e-screen/1) |
| Can a stain establish inherited risk? | [Check the internal controls](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/diagnostics/b-specimen-controls) before interpreting lost staining. | [Inherited susceptibility](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/12) and [a family history](https://gitbenlewis.github.io/reviews/CRC-Atlas/#cases/e-family/1) |
| How does a signal return after an inhibitor? | [Follow EGFR feedback](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/signaling/m-braf-one). | [A BRAF result in two settings](https://gitbenlewis.github.io/reviews/CRC-Atlas/#cases/e-braf/1) |
| Why are EGFR positions 468 and 492 both in use? | [Rotate the observed complex](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/structures/5SX5/468) and compare the same aligned position in two other structures. | [A clue in the blood](https://gitbenlewis.github.io/reviews/CRC-Atlas/#cases/e-escape/1) and [evolution under therapy](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/17) |
| Who was eligible for a particular gene test? | [Compare specimens with people](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/cohorts/g-msk/g-msk-all/TCF7L2/any) in a clinical sequencing study. | [Case and specimen selection](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/15) and [the denominator table](output/data/strata.csv) |
| Can a bulk RNA result change without a change within any cell type? | [Change the RNA mixture](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/mixture/60/25), then [compare matched tissues](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/cohorts/g-htan/KRT20/Primary-Metastasis). | [Bulk and single-cell measurements](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/16) |
| What does a 1 mm gap on MRI mean? | [Change the nearest finding](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/pelvis/e-pelvis-direct/1) and compare the primary with a smooth node. | [Pelvic anatomy](https://gitbenlewis.github.io/reviews/CRC-Atlas/#sites/b-mesorectum) and [rectal staging](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/25) |
| Why does one trial report two response rates? | [Switch the AZUR-1 reviewer](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/response). | [Two readings of one response](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/29) and [the calculation](https://gitbenlewis.github.io/reviews/CRC-Atlas/#downloads/e-ex-response) |
| Who can enter a week-12 study of recurrence? | [Move the blood draw from week 4](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/blood/landmark/4). | [What can a blood result predict?](https://gitbenlewis.github.io/reviews/CRC-Atlas/#chapter/18) and [a postoperative test](https://gitbenlewis.github.io/reviews/CRC-Atlas/#cases/e-blood/1) |
| Are two treatment reports independent? | [Compare CHRONOS with a pooled analysis](https://gitbenlewis.github.io/reviews/CRC-Atlas/#labs/trials/c-chronos/c-rechallenge-pool). | [Trial reports](https://gitbenlewis.github.io/reviews/CRC-Atlas/#trials), [therapy profiles](https://gitbenlewis.github.io/reviews/CRC-Atlas/#drugs) and [dated US actions](https://gitbenlewis.github.io/reviews/CRC-Atlas/#actions) |

## What the evidence covers

1. The reader links each chapter section to evidence. The [clinical table](output/data/trials.csv) contains separate analyses for initial reports, follow-up, comparison arms, assessment methods and selected subgroups. It includes protocols without results. A registration number can recur across rows. Apparent differences between studies cannot establish treatment superiority.
2. Screening guidance and regulatory records use a US context. The evidence includes international studies. The [timeline](output/data/actions.csv) preserves original authorizations, conversions and withdrawals. An application or planned review date conveys no approval. Check current guidance and labeling for any use beyond education.
3. The [six data collections](output/data/cohorts.csv) count GDC cases, sequenced samples or expression specimens. The [input inventory](output/data/inputs.csv) identifies sources, releases and checksums. Read [how the validation handled overlap](VALIDATION_REPORT.md) before combining any counts. These selected collections cannot estimate population prevalence.
4. The [structure measurements](output/data/measurements.csv) use observed atoms from five deposited complexes. Missing coordinates stay blank. A short distance does not establish binding affinity, a resistance mechanism in a specific tumor or benefit from a drug.
5. This narrative review selects peer-reviewed studies, protocols, regulatory documents, meeting reports and explicitly identified sponsor updates. It does not cover every study. No independent clinician has signed off on it.

## Reproduce the local build

Run these commands from `CRC-Atlas/` with Python 3.10 or later and ReportLab. The [guide builder](build_guide.py) uses Arial and Georgia on macOS, or Liberation Sans and Liberation Serif from the Linux liberation2 directory. The exact output bytes depend on the fonts and toolchain. The [exercises](examples/README.md) use only Python’s standard library and base R.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -p 'test_*.py'
node tests/smoke.cjs
```

The first command regenerates the reader, reference list, guide, CSV files and archives from the local data. The second checks those outputs without writing. Put `Rscript` on the path for the cross-language test. The browser test uses Playwright and Chrome. To compare the stored aggregates with current GDC and cBioPortal data, run `python3 -B collect_cohorts.py --check` with network access. This separate check can flag changes after the review date. Inspect any differences before updating a snapshot.

## Data credits

The TCGA Research Network contributed the GDC and publication series. The cBioPortal summaries also draw on studies by Yaeger, Cercek and Moorman and colleagues. See the [portal licensing clarification](https://groups.google.com/g/cbioportal/c/j6TJOsUmdS8) and the terms of each study. The derived cBioPortal database is offered under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/) where applicable. The [wwPDB archive](https://www.rcsb.org/pages/usage-policy) provides the deposited coordinates under CC0. No participant-level research files are distributed.

[Read the validation report](VALIDATION_REPORT.md) for methods, corrections, reproducibility and known limits.

## Compare implementations

Open [the exercise](index.html#downloads/e-ex-screening) and compare the result with the original scripts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
