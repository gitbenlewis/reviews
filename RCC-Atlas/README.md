# Renal Cell Carcinoma Atlas

[Open the illustrated reader](https://gitbenlewis.github.io/reviews/RCC-Atlas/) · [Read the 67-page guide](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/pdf/RCC-reference-guide.pdf) · [Get 35 evidence tables](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/data/RCC-evidence.zip) · [Try the Python, R, Rust and Python + Rust exercises](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/data/RCC-examples.zip)

**Evidence reviewed through 28 December 2026**

**How much of a kidney tumor can one biopsy describe?** [Sample region A](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/sampling/A) in a fictional tumor. Predict what a second core might show. Add B and C, then switch from the kidney map to the test matrix. The PBRM1 test detected an alteration in B and failed in C. Can you say the alteration is confined to B? Reveal the simulated lineage tree and compare the hidden state with what the tests actually established.

This educational review focuses on adult renal cell carcinoma (RCC) and conditions that can resemble it. Its 30 chapters link anatomy, pathology, molecular measurements and clinical evidence. The ten case histories, diagnostic exercises and simulated measurements are fictional. The atlas cannot diagnose an individual, predict an outcome or recommend treatment.

## Choose a route

| Question | Start here | Continue with |
| --- | --- | --- |
| Where did the mass arise? | [Follow blood and urine through the kidney](https://gitbenlewis.github.io/reviews/RCC-Atlas/#chapter/1) | [A small mass and a reassuring-looking core](https://gitbenlewis.github.io/reviews/RCC-Atlas/#cases/e-small/1) |
| How much does a stain establish? | [Work through a specimen in stages](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/diagnostics/b-specimen-fh) | [FH and SDH deficiency](https://gitbenlewis.github.io/reviews/RCC-Atlas/#chapter/13) and [hereditary risk](https://gitbenlewis.github.io/reviews/RCC-Atlas/#chapter/16) |
| What changes when the cell loses functional VHL? | [Change oxygen, VHL and HIF-2 inhibition](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/oxygen/110) | Rotate [human VHL with a HIF-1α peptide](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/structures/1LM8/98) and [mouse HIF-2 with belzutifan](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/structures/7W80/252) |
| Can a gene appear more frequent after excluding positive tumors? | [Change the clear cell assay requirement](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/cohorts/g-integrated/g-hist-clear/maf/VHL) | [Check the arithmetic](examples/README.md) and [compare people, tumors and regions](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/cohorts/g-tracerx) |
| How does a mixture of cells affect a tissue result? | [Compare RNA and protein, then change the mixture](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/expression) | [Which cells are neighbors?](https://gitbenlewis.github.io/reviews/RCC-Atlas/#chapter/20) |
| Does vein involvement change the stage? | [Change the tumor extent and clinical setting](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/risk) | [Follow two courses after diagnosis](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/course) |
| What did the control group receive after surgery? | [Compare LITESPARK-022 with KEYNOTE-564](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/trials/c-ls022/c-kn564) | [Read the adjuvant chapter](https://gitbenlewis.github.io/reviews/RCC-Atlas/#chapter/25) and [compare later treatment with initial treatment](https://gitbenlewis.github.io/reviews/RCC-Atlas/#labs/trials/c-ls011-final/c-ls012) |

To read offline, save the [standalone HTML file](index.html) and open it in a browser with JavaScript enabled. The file includes the figures, source index and downloads. You can move it to another folder and use it offline. Only links to original sources and other reviews need internet access.

Use **Find** or press `/` to look up a gene, disease, trial or source ID. Select a numbered citation for the relevant passage, table or figure. Press Escape to return. Links in the address bar retain the current chapter, case stage or lab settings. A local file address works on another computer when you copy the file and use the part beginning with `#`.

## Read the evidence

1. [Study populations](output/data/cohorts.csv) identify the people or cases behind each analysis. Three National Cancer Institute project views, a pathology-reviewed TCGA series, two TRACERx Renal analyses, a CPTAC tissue study and a spatial RNA study during sunitinib exposure answer different questions. Some populations overlap. File availability alone cannot establish a gene result.
2. [Trial analyses](output/data/trials.csv) separate endpoints, subgroups and follow-up reports. Of 138 analysis records, 133 cite 53 distinct ClinicalTrials.gov identifiers. One cites the Chinese Clinical Trial Registry. Four list no registry number, including two analyses of a single institutional series. Check eligibility, prior treatment, comparator, assessment method and cutoff before comparing results. [Selected US decisions](output/data/actions.csv) have their own dates and indications. Meeting abstracts and protocols are identified separately.
3. [Reference index](REFERENCES.md) and [source table](output/data/sources.csv) use the reader’s numbers. In each evidence table, join the IDs in `refs` to `sources.id`. The [evidence archive](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/data/RCC-evidence.zip) includes a table directory, keys, units, rights and missing-value conventions. Preserve an explicit zero and leave missing numeric values blank.
4. [Illustrated guide](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/pdf/RCC-reference-guide.pdf) includes the chapter sections, cases, eight illustrated plates, ten selected questions with explanations and numbered sources. The reader contains all 60 questions, nine interactive labs and the underlying tables.
5. [Worked exercises](examples/README.md) reproduce five calculations from the extracted CSV files alone. All four paths use the same tables. Python 3.10 or newer and base R work independently of Rust.

## Reproduce this edition

The [validation report](VALIDATION_REPORT.md) records the source checks, scientific limits, tool versions, local tests and file hashes. The reader needs no build tools. To rebuild from the repository root, use Python 3.10 or newer with ReportLab and the fonts used by [the guide builder](build_guide.py). The reference build uses Arial and Georgia on macOS. Font or compression differences can change the generated bytes.

```sh
python3 -B RCC-Atlas/build.py
python3 -B RCC-Atlas/build.py --check
python3 -B -m unittest discover -s RCC-Atlas/tests
node RCC-Atlas/tests/smoke.cjs
```

The build reads only local data, coordinates, scripts and reader sources. The second command compares all generated outputs without writing. For the paired exercise test, make `Rscript` available on the search path. The browser test uses Node.js, Playwright and an installed Chrome browser.

A separate online command compares public Genomic Data Commons counts, article versions and published workbook summaries with the saved inputs. It leaves the snapshot in place. Review any difference against the source before changing a denominator. Interpretive claims and trial updates need separate review.

```sh
python3 -B RCC-Atlas/collect_cohorts.py --check
```

## Data credits

The [TCGA Research Network](https://www.cancer.gov/about-nci/organization/dcb/research-programs/past-programs/tcga) contributed renal cancer data. The atlas groups [Ricketts et al., Table S1](https://pubmed.ncbi.nlm.nih.gov/29617669/) by histology and assay and reorganizes [Clark et al., Table S4](https://pubmed.ncbi.nlm.nih.gov/31675502/) by gene and program. Both adaptations use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [input inventory](output/data/inputs.csv) records dates, queries, releases, rights and digests. Published counts retain their original units. The review includes no participant records.

The structural viewer uses the original [1LM8](https://www.rcsb.org/structure/1LM8) and [7W80](https://www.rcsb.org/structure/7W80) coordinates from the worldwide Protein Data Bank under its [CC0 policy](https://www.rcsb.org/pages/usage-policy). Its distances describe one deposited structure. Missing atoms, species and the limits of the experimental construct matter when interpreting a contact.

## Compare implementations

Open [the exercise](index.html#downloads/e-eligibility) and compare the result with the original scripts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
