# RAS Atlas

## RAS signaling in cancer

[Open the atlas](index.html) · [Read the printable guide](output/pdf/RAS-reference-guide.pdf) · [Download the evidence tables](output/data/RAS-evidence.zip) · [Try the Python, R, Rust and Python + Rust exercises](output/data/RAS-examples.zip)

Why does the same KRAS substitution lead to different questions in lung cancer and colorectal cancer? Start with the GDP–GTP switch. Follow the altered residue into a structure, test the proposed mechanism against a biochemical assay, then check who entered each study and what investigators measured.

The 22 chapters include 44 questions with cited explanations. For offline use, save [index.html](index.html) and open it in a browser with JavaScript enabled. The text, structures, diagrams, quizzes, data and downloads are embedded. Original articles, registries, regulatory documents and database records require internet access.

On a computer, press `/` to search for a variant, drug, study or source. In the [3D viewer](index.html#structures/6OIM), drag or use the arrow keys to rotate. Choose **Contact** to center the selected atoms and **Reset** to restore the view. On a small screen, choose **Enlarge** on a compound drawing and **Original size** to inspect the bonds.

## Choose a route

| Starting question | Where to start | What to try |
| --- | --- | --- |
| How does RAS transmit a signal? | [The switch](index.html#switch) and chapters 1–6 | Compare GDP, GTP and inhibitor binding. Compare how KRAS4A and KRAS4B attach to membranes. Follow an effector branch in a specified model. |
| What changes at a particular residue? | [Protein sequences](index.html#sequence) and chapters 3, 4 and 7 | Compare protein and structure numbering. Find [Cys12 in 6OIM](index.html#structures/6OIM/12), then compare the two BBO-8520 complexes. Compare [rates from one assay](index.html#genes). |
| How common is the alteration? | [Cancer map](index.html#landscape) and chapters 8–11 | In lung adenocarcinoma, compare KRAS G12C among all profiled specimens with its share among specimens with a KRAS hotspot. Inspect the [four counts for STK11](index.html#comutations). |
| What does the drug bind? | [Therapies](index.html#drugs) and chapters 12–19 | Compare binding to GDP-loaded and active RAS. Check the assay, mutant, model and treatment history before interpreting resistance or a combination. |
| Does an effect translate to patients? | [Four original cohorts](index.html#evidence), [clinical studies](index.html#trials) and chapters 20–21 | Trace a report back to its study arm, reviewer, data cutoff and endpoint. Then check the [separate regulatory history](index.html#authorizations) for that regimen and indication. |
| Can I reproduce the calculation? | [Exercises](index.html#exercises) and chapter 22 | Change a purity assumption, separate donors or ask how often a limited blood draw could miss rare DNA. [Run the worked examples](examples/README.md) with either language. |

[Six cases](index.html#cases) follow KRAS G12C in non-small cell lung cancer and colorectal cancer, multiselective RAS inhibition in metastatic pancreatic adenocarcinoma, clonal change in acute myeloid leukemia, NRAS-mutant melanoma and HRAS-mutant head and neck squamous cell carcinoma.

## How to interpret the review

The evidence cutoff and review date are **22 December 2026**. This is a selective narrative review for education. It does not provide patient-specific treatment advice. Each result retains the population, time point and limitations of its source. The [source index](REFERENCES.md) includes 237 PubMed records and 188 other sources. [Verification notes](VALIDATION_REPORT.md) describe source discrepancies, coverage and checks.

1. **Compare like with like.** A purified protein rate, a cellular readout and a patient outcome answer different questions. Clinical observations can reuse participants. A treatment response, a mutation frequency and a time-to-event endpoint require different denominators.
2. **Read the sample definition.** The Cancer Genome Atlas (TCGA) tables use sequenced specimens in each of 32 PanCancer Atlas studies. The separate AACR Project GENIE results come from published patient groups. A missing combination means the review has no comparable count. A zero means the specified search returned no qualifying calls.
3. **Check the date and jurisdiction.** A trial status reflects a dated registry record. A data cutoff belongs to a particular analysis. US Food and Drug Administration (FDA) actions refer to the stated regimen, disease and setting. Check current agency documents before reusing a status.
4. **Keep synthetic data separate.** The [nine example datasets](data/examples/) are invented for teaching. The public cohort tables contain aggregate counts. No patient-level records are included.

## Source and output files

| File | Contents |
| --- | --- |
| [Biology](data/biology.json) | Timeline, reference proteins, variant comparisons, assays and pathway experiments. |
| [Therapy](data/therapy.json) and [structures](data/structures/) | Drug profiles, chemical drawings, coordinate subsets, combination studies and provenance. |
| [Clinical evidence](data/clinical.json) | Observations, six cases, biomarkers, resistance and US regulatory actions. The [original four records](data/evidence.csv) retain their source numbers. |
| [Research](data/research.json) and [examples](examples/) | Cohorts, frequencies, co-mutation tables, computational methods and runnable scripts. |
| [Browser sources](src/) | HTML template, CSS and JavaScript for the offline page. |
| [Builder](build.py) and [guide renderer](build_guide.py) | Generate the standalone page, source index, [evidence tables and archives](output/data/) and [guide](output/pdf/). |
| [Checks](tests/) and [example tests](examples/test_lab.py) | Build, browser, aggregation and computation checks. |

The [20 UTF-8 tables](output/data/) use stable record IDs. Read the lines in `refs`, `locators` and `urls` in parallel and join on `id` in [sources.csv](output/data/sources.csv). In [quizzes.csv](output/data/quizzes.csv), `correct` is the zero-based position among the line-separated choices. A blank number can mean the source supplied no count or a measurement fell below detection. Consult the accompanying text before doing arithmetic.

## Rebuild and check

The PDF has its own explanatory text and selected comparisons in [build_guide.py](build_guide.py). When a reviewed result changes, recheck the relevant page, figures and case summaries against the source data. The guide uses a shorter numbered bibliography. Use the source ID to find the same record in both editions.

Run these commands from the repository root. The local build uses Python 3.12.16 with ReportLab 4.4.10 and Pillow 13.0.0. Use the same fonts and library versions for byte-for-byte PDF and HTML comparisons. The reviewed PDF uses Arial, Arial Bold and Georgia on macOS. The Linux fallback uses Liberation Sans and Liberation Serif from `/usr/share/fonts/truetype/liberation2/`. Font changes can alter wrapping and the bytes of the PDF and page. Browser tests use Node.js, Playwright and Chrome. The examples need only Python 3.10 or later or base R. Make `Rscript` available on the command path for the parity tests.

1. Rebuild after editing the reviewed inputs. This step works offline.

   ```sh
   python -B Ras-atlas/build.py
   ```

2. Check the saved artifacts and run the focused tests.

   ```sh
   python -B Ras-atlas/build.py --check
   python -B Ras-atlas/tests/test_build.py
   python -B Ras-atlas/examples/test_lab.py
   node Ras-atlas/tests/smoke.cjs
   ```

3. Check the six local entry points and [catalog metadata](chapter.json).

   ```sh
   python -B scripts/build_catalog.py --check
   python -B tests/catalog.py
   node tests/site.cjs
   ```

4. Optionally compare the reviewed TCGA snapshot with the live portal. This command requires internet access and writes no files. Check any differences against the portal import dates and study definitions before revising the review.

   ```sh
   python -B Ras-atlas/collect_landscape.py --check
   ```

## Source credits

[UniProt](https://www.uniprot.org/help/license) provides the full protein sequences under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The full strings are unchanged. Tail segments are extracted for comparison. Three-dimensional views use selected atoms and annotations derived from the [Protein Data Bank](https://www.wwpdb.org/about/usage-policies). Each model lists its accession, construct, ligands and limitations.

Thirty-two chemical diagrams come from [NCBI PubChem](https://pubchem.ncbi.nlm.nih.gov/). The [darlifarnib image](data/structures/darlifarnib.png) is a PNG conversion of the RDKit SVG from [EMBL-EBI ChEMBL, CHEMBL6164353](https://www.ebi.ac.uk/chembl/api/data/molecule/CHEMBL6164353.json) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The [molecular checks](VALIDATION_REPORT.md#molecular-identity-and-provenance) explain why some profiles have no drawing.

Public TCGA aggregates use the [cBioPortal web API](https://docs.cbioportal.org/web-api-and-clients/). The cohort table records study identifiers and import dates. Published AACR Project GENIE measurements retain their original citations and eligibility criteria.

## Compare implementations

Open [the exercise](index.html#exercises/r-ex-variants) and compare the result with the original scripts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
