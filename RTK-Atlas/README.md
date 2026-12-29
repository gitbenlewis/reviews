# RTK Atlas

## Receptor tyrosine kinases in health and cancer

[Open the atlas](https://gitbenlewis.github.io/reviews/RTK-Atlas/) · [Read the 66-page guide](https://gitbenlewis.github.io/reviews/RTK-Atlas/output/pdf/RTK-reference-guide.pdf) · [Download 21 evidence tables](https://gitbenlewis.github.io/reviews/RTK-Atlas/output/data/RTK-evidence.zip) · [Browse the sources](REFERENCES.md)

**Review through 22 December 2026 · Focused update on 29 December 2026**

A pathologist sees a positive KIT stain. Does the tumor depend on KIT? What evidence would show whether a drug helps? [Follow the same observation through four paths](https://gitbenlewis.github.io/reviews/RTK-Atlas/#paths). Each path includes four investigations. Change the inputs, make a prediction and open the worked example to check your interpretation.

| Reading path | Try an investigation |
| --- | --- |
| [A · Biology](https://gitbenlewis.github.io/reviews/RTK-Atlas/#paths/A) | [Identify the source of stem cell factor](https://gitbenlewis.github.io/reviews/RTK-Atlas/#lab/A1/marrow/marrow) in the bone marrow. Change the receiving cell and check which pair the study tested. |
| [B · Molecular biology](https://gitbenlewis.github.io/reviews/RTK-Atlas/#paths/B) | [Find KIT residue 446](https://gitbenlewis.github.io/reviews/RTK-Atlas/#lab/B1/2E9W/446). Compare it with 381 and 530. Why might a position lack coordinates? |
| [C · Cancer biology](https://gitbenlewis.github.io/reviews/RTK-Atlas/#paths/C) | [Compare ERBB2 sequence events and amplification](https://gitbenlewis.github.io/reviews/RTK-Atlas/#lab/C3/ERBB2/combined/amplification). Hold the six overlapping specimens fixed and change the denominator. |
| [D · Pharmacology](https://gitbenlewis.github.io/reviews/RTK-Atlas/#paths/D) | [Simulate removal of free ligand](https://gitbenlewis.github.io/reviews/RTK-Atlas/#lab/D1/10/10/0.01). Why can two ligands with the same equilibrium affinity leave at different rates? Then [compare three KIT studies](https://gitbenlewis.github.io/reviews/RTK-Atlas/#lab/D4). |

For paper study, start with the [activity map on page 29](output/pdf/RTK-reference-guide.pdf#page=29). Pages 30–45 have space for your answers. Compare them with the worked interpretations on pages 46–49. The numbered source list starts on page 50.

### Start with KIT

[Explore the KIT example](https://gitbenlewis.github.io/reviews/RTK-Atlas/#kit). KIT, also called CD117, helps explain how a protein that spans a cell membrane turns a signal outside the cell into a response inside it. The [print guide](output/pdf/RTK-reference-guide.pdf) shows the extracellular complex on page 6 and compares the kinase structures and trials on pages 25–26.

1. **Follow stem cell factor.** Open [2E9W](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/2E9W) and choose **Whole complex**. Hide and restore the amber stem cell factor backbone to distinguish it from the two KIT chains. Find [Arg381 in domain 4](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/2E9W/381) and check the [cell experiment](https://gitbenlewis.github.io/reviews/RTK-Atlas/#experiments/b-exp-kit-scf).
2. **Locate the regulatory segment and drug pocket.** Compare [Trp557 in 3G0E](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/3G0E/557) with the region modeled in [1T46](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/1T46/557). At [Thr670](https://gitbenlewis.github.io/reviews/RTK-Atlas/#kit/pocket), compare imatinib and sunitinib. A distance between two atoms tells you about that structural model.
3. **Ask which residue the model contains.** [D816V](https://gitbenlewis.github.io/reviews/RTK-Atlas/#kit/loop) replaces aspartate with valine. Both drug-bound structures in this review show the reference aspartate. The [mast cell experiments](https://gitbenlewis.github.io/reviews/RTK-Atlas/#alterations/b-alt-kit-d816v) address the effect of the substitution.
4. **Identify what the trial tested.** In advanced gastrointestinal stromal tumor, [S0033](https://gitbenlewis.github.io/reviews/RTK-Atlas/#trials/c-s0033) reports outcomes by observed genotype and [PEAK](https://gitbenlewis.github.io/reviews/RTK-Atlas/#trials/c-peak) compares two regimens. In indolent systemic mastocytosis, [PIONEER](https://gitbenlewis.github.io/reviews/RTK-Atlas/#trials/c-pioneer) measured a change in symptoms.

### Compare three tests for HER2

What does “HER2 positive” mean? In one study of lung adenocarcinoma, investigators tested 148 specimens for mutations, 175 for gene amplification and 25 for protein expression. Change the [test on the opening diagram](https://gitbenlewis.github.io/reviews/RTK-Atlas/#home/sequence) to see which part of the receptor each measurement describes and why the denominators differ. Check the [original study](https://pubmed.ncbi.nlm.nih.gov/26723242/) before drawing conclusions from a zero.

The 36 [chapters](https://gitbenlewis.github.io/reviews/RTK-Atlas/#chapters) contain 228 sections and 72 questions with cited explanations. The [source index](REFERENCES.md) lists 493 records. The directory covers 58 human proteins in 20 historical families. Biology, structures, drugs, trials and US regulatory actions are selected examples. This educational review does not give treatment advice.

## Use the atlas offline

Open [index.html](index.html) in a browser with JavaScript enabled. That one file contains the text, figures, models, questions, PDF, archive and individual tables. Original publications, registries and databases require an internet connection.

Use **Menu** for the full directory. Press `/` or select **Find** to look for a gene, drug, study or source. Select a citation number to see its reference and where to look in the paper. Copy the address after selecting a record to return to it in the same copy of the atlas.

| Question | Start here | Try this |
| --- | --- | --- |
| How can a receptor change a cell without activating RAS? | [Pathways](https://gitbenlewis.github.io/reviews/RTK-Atlas/#pathways/b-path-insr-glut4) and chapters 1–5 | Follow insulin signaling to glucose transport. Compare [FLT3 and STAT5](https://gitbenlewis.github.io/reviews/RTK-Atlas/#pathways/b-path-flt3-stat5) and [EphA4 and the cytoskeleton](https://gitbenlewis.github.io/reviews/RTK-Atlas/#pathways/b-path-epha4-rho). Open the experiment for the model and limits. |
| What can a sequence tell me? | [Receptor families](https://gitbenlewis.github.io/reviews/RTK-Atlas/#families/r-family-erbb) and chapters 2 and 6 | Find [Ala775 in HER2](https://gitbenlewis.github.io/reviews/RTK-Atlas/#receptors/ERBB2/775). Compare the kinase domain and the extracellular region in the [pertuzumab structure](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/1S78). Check what the construct omits. |
| Are a sequence event and amplification interchangeable? | [Assays](https://gitbenlewis.github.io/reviews/RTK-Atlas/#assays/r-test-her2-sequence) and chapters 7–8 | Change the denominator in [breast carcinoma](https://gitbenlewis.github.io/reviews/RTK-Atlas/#pairs/ERBB2/r-tcga-brca/intersection/givenSequence). Switch to the portal’s combined list. The underlying study stays the same. |
| Can a ligand still bind after a residue changes? | [Osimertinib in 6JXT](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/6JXT/797) and chapters 9–12 | Compare [6LUD at position 797](https://gitbenlewis.github.io/reviews/RTK-Atlas/#structures/6LUD/797). Check the atoms in the deposited construct and the [evidence on allelic phase](https://gitbenlewis.github.io/reviews/RTK-Atlas/#resistance/t-res-phase). |
| Does the clinical study answer my question? | [Cases](https://gitbenlewis.github.io/reviews/RTK-Atlas/#cases/c-case-met) and chapters 13–20 | Compare the MET assay, population, endpoint and control. Try the [acute myeloid leukemia case](https://gitbenlewis.github.io/reviews/RTK-Atlas/#cases/c-case-transplant) and distinguish the full study from a subgroup. Then check the dates and scope of the [US regulatory records](https://gitbenlewis.github.io/reviews/RTK-Atlas/#authorizations). |

In **Structures**, drag the model or focus it and use the arrow keys. Choose **Contact** to inspect two atoms or **Whole complex** for context. Enter a canonical protein position to locate a modeled residue. The inspector distinguishes the residue in the human sequence from the residue in the experimental construct. Read the selected distances and the missing-coordinate notes alongside the image.

## Reproduce a comparison

Use the [paired counts](output/data/pairs.csv) and [study definitions](output/data/cohorts.csv). Each row represents one gene, study and sample definition. The four cells count specimens with only a qualifying sequence event, only high-level amplification, both events or neither. The sample definitions overlap. Adding their totals would count specimens twice.

The following example uses Python’s standard library. Run it from the repository root. When working with the extracted ZIP, change the path to the extracted `pairs.csv`.

```python
import csv

with open("RTK-Atlas/output/data/pairs.csv", encoding="utf-8-sig", newline="") as handle:
    for row in csv.DictReader(handle):
        if row["gene"] != "ERBB2" or row["cohortId"] != "r-tcga-brca":
            continue
        both = int(row["both"])
        variant = both + int(row["mutationOnly"])
        amplified = both + int(row["amplificationOnly"])
        print(row["membership"], row["eligible"], f"{both}/{variant}", f"{both}/{amplified}")
```

| Sample definition | Eligible specimens | Amplified among variant-positive | Variant-positive among amplified |
| --- | ---: | ---: | ---: |
| Intersection of sequencing and copy profiles | 1,052 | 6/29 | 6/122 |
| Portal combined list | 996 | 6/29 | 6/118 |

The six specimens with both events contribute to both fractions. The question determines the denominator. In other cohorts a denominator can be zero, which makes the fraction undefined. A measured zero in a nonempty group remains zero. The [methods](VALIDATION_REPORT.md) specify included consequences, copy calls and missing measurements.

Download [the runnable ERBB2 comparison](output/data/RTK-examples.zip) and extract all files. From that folder, run the original [Python program](examples/compare.py) or the [Rust program](examples/rust/src/main.rs). For Python + Rust, first follow the [extension setup](examples/README.md#rust-and-python--rust). Both new paths call [conditional_counts](examples/rust/src/lib.rs) with one tuple per group. The tuple contains the overlap, the number with only a variant and the number with only amplification.

```sh
python3 -B compare.py
cargo run --locked --manifest-path rust/Cargo.toml -- ERBB2
python3 -B python_rust.py ERBB2
```

## Read the data

| Input | Contents |
| --- | --- |
| [Biology](data/biology.json) | Receptor activation, signaling routes, developmental roles, experiments and altered states. |
| [Reference](data/reference.json) | Human families, canonical sequences, selected annotations, molecular assays and public study aggregates. |
| [Therapy](data/therapy.json) and [structure files](data/structures/) | Interventions, PubChem drawings, experimental coordinate subsets, clinical and model evidence on resistance. |
| [Clinical evidence](data/clinical.json) | Trial analyses, cases and selected US regulatory actions. Several rows can describe one trial. |
| [Browser inputs](src/), [builder](build.py) and [guide renderer](build_guide.py) | Inputs for the single-file reader, linked guide, [source index](REFERENCES.md), [CSV tables and archive](output/data/). |

The expanded edition keeps the original 18 table headers and adds three tables.

| Table | Unit of observation |
| --- | --- |
| [tissues.csv](output/data/tissues.csv) | A tissue context or a limit on what is known about a family. Check the sender, receiver, signal and readout before generalizing. |
| [measurements.csv](output/data/measurements.csv) | One reported value with its system, units, assay conditions and interpretation. Compare like measurements within an experiment. |
| [investigations.csv](output/data/investigations.csv) | One activity linked by chapter number, with instructions, a worked example and the limit of the inference. Simulated values illustrate assumptions and cannot determine a dose. |

The CSVs use UTF-8 with a byte order mark. Use a CSV reader that respects quoted line breaks. Within a row, each line of `refs` corresponds to the same line of `locators` and `urls`. Join each source ID to `id` in [sources.csv](output/data/sources.csv). In [quizzes.csv](output/data/quizzes.csv), `correct` is the zero-based index into the line-separated choices. In [trials.csv](output/data/trials.csv), blank count fields mean the row supplies no single numerator and denominator. Read the endpoint, assessment and text estimate before using a number.

## Rebuild and check

Run the commands below from the repository root. Rebuilding the reviewed files needs no network access. The guide includes selected narrative summaries and figures. When changing a source result, check the corresponding chapter, figure and guide page as well.

1. Rebuild the standalone page, guide, tables and source index.

   ```sh
   python -B RTK-Atlas/build.py
   ```

2. Compare the saved outputs byte for byte, then check the data and browser interactions.

   ```sh
   python -B RTK-Atlas/build.py --check
   python -B RTK-Atlas/tests/test_receptors.py
   python -B RTK-Atlas/tests/test_build.py
   node RTK-Atlas/tests/smoke.cjs
   ```

3. Check the published catalog, search and chapter navigation.

   ```sh
   python -B scripts/build_catalog.py --check
   python -B tests/catalog.py
   node tests/site.cjs
   ```

4. Optionally compare the reviewed snapshot with live UniProtKB and cBioPortal data. This command uses the network and writes no files. A change in a database release, study import or sample list warrants review.

   ```sh
   python -B RTK-Atlas/collect_receptors.py --check
   ```

The build used Python 3.12.16, ReportLab 4.4.10 and Pillow 13.0.0. The guide uses Arial, Arial Bold and Georgia on macOS. The Linux fallback uses Liberation Sans and Liberation Serif in `/usr/share/fonts/truetype/liberation2/`. Changing fonts can alter line breaks, PDF bytes and the embedded copy in the HTML. The browser checks used Node.js 24.24.0, Playwright 1.62.1 and installed Chrome. For byte-level PDF and HTML comparisons use the same fonts and library versions. See the [validation report](VALIDATION_REPORT.md) for the environment, attribution, coverage and remaining limitations.

## Compare implementations

[Downloads](index.html#downloads) shows the ERBB2 comparison beside its source. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
