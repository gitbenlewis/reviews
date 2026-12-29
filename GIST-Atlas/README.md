# Gastrointestinal Stromal Tumor Atlas

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/GIST-Atlas/) · [Print the 50-page guide](https://gitbenlewis.github.io/reviews/GIST-Atlas/output/pdf/GIST-reference-guide.pdf) · [Get 24 evidence tables](https://gitbenlewis.github.io/reviews/GIST-Atlas/output/data/GIST-evidence.zip) · [Download the Python, R, Rust and Python + Rust examples](https://gitbenlewis.github.io/reviews/GIST-Atlas/output/data/GIST-examples.zip)

A pathology report describes a gastric mass that stains for KIT. Does the tumor carry a KIT mutation? Would a later biopsy give the same answer? Follow these questions from the [gut wall](https://gitbenlewis.github.io/reviews/GIST-Atlas/#sites/b-stomach) through [diagnostic tests](https://gitbenlewis.github.io/reviews/GIST-Atlas/#assays) to [two lesions that stop agreeing](https://gitbenlewis.github.io/reviews/GIST-Atlas/#cases/e-branches).

This selective educational review covers public evidence available through **22 December 2026**. The clinical examples are fictional. The review cannot estimate an individual’s prognosis or recommend treatment.

## Reading routes

| Question | Interactive route | Guide |
| --- | --- | --- |
| What connects an interstitial cell of Cajal with a gastrointestinal stromal tumor (GIST)? | Start with the [first chapter](https://gitbenlewis.github.io/reviews/GIST-Atlas/#chapter/1), interpret a [specimen](https://gitbenlewis.github.io/reviews/GIST-Atlas/#specimens) and compare [molecular subtypes](https://gitbenlewis.github.io/reviews/GIST-Atlas/#subtypes). | pp. 3–9 |
| How can different pathways sustain the same tumor phenotype? | Compare [KIT and ETV1](https://gitbenlewis.github.io/reviews/GIST-Atlas/#pathways/b-path-etv1), [succinate dehydrogenase deficiency](https://gitbenlewis.github.io/reviews/GIST-Atlas/#pathways/b-path-sdh) and [loss of neurofibromin](https://gitbenlewis.github.io/reviews/GIST-Atlas/#pathways/b-path-nf1). | pp. 6–10 |
| What does the protein structure actually show? | Switch between the two recorded side-chain positions of [KIT Val654](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/1T46/654). Compare [Thr670 in 8PQ9](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/8PQ9/670) with [Ile670 in 8PQG](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/8PQG/670). Find the missing atoms in [PDGFRA Asp842](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/structures/8PQH/842). | pp. 11–12 |
| How do site and surgery change risk interpretation? | Compare the [stomach](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/risk/e-gastric) with the [jejunum](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/risk/e-jejunal). Work through [the missing operative note](https://gitbenlewis.github.io/reviews/GIST-Atlas/#cases/e-operative) and [adjuvant trial designs](https://gitbenlewis.github.io/reviews/GIST-Atlas/#chapter/13). | pp. 14–17, 29 |
| Who contributed to a clinical endpoint? | Compare the [NAVIGATOR regulatory analysis](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-navigator-fda) with [later follow-up](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-navigator). Separate [random assignment in PEAK](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-peak) from [crossover](https://gitbenlewis.github.io/reviews/GIST-Atlas/#trials/c-peak-crossover) and [US regulatory decisions](https://gitbenlewis.github.io/reviews/GIST-Atlas/#actions). | pp. 18–24 |
| Can two measurements of progression disagree? | Follow [divergent lesions](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/evolution/e-divergent), compare [CT size and density](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/imaging/e-fade) and change the [plasma analysis denominator](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/plasma). | pp. 25–27, 30 |

The [24 chapters](https://gitbenlewis.github.io/reviews/GIST-Atlas/#chapters) include 48 questions with explanations. Five separate pathology questions and [six case histories](https://gitbenlewis.github.io/reviews/GIST-Atlas/#cases) let you check interpretations before revealing additional evidence. Press `/` to find a gene, study or source. Use the numbered citations to inspect the source, its relevant section and other places it appears. Page 50 of the guide has a linked study finder.

## Which specimens are counted?

The [cohort explorer](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts) uses two Memorial Sloan Kettering (MSK) collections from cBioPortal. Each has a different purpose. Page 13 of the [guide](https://gitbenlewis.github.io/reviews/GIST-Atlas/output/pdf/GIST-reference-guide.pdf#page=13) explains the populations. Page 28 works through the arithmetic.

| Public collection | Tissue used for gene counts | Distinction to preserve |
| --- | --- | --- |
| [MSK 2023](https://www.cbioportal.org/study/summary?id=gist_msk_2023) | 469 tumors from 469 people, including 351 primary tumors, 113 metastases and five local recurrences | [Dermawan and colleagues](https://pubmed.ncbi.nlm.nih.gov/37477937/) developed recurrence models in selected primary gastric and small bowel tumors. The full series has a broader sampling frame. |
| [MSK 2025](https://www.cbioportal.org/study/summary?id=gist_msk_2025) | 42 tumor specimens from 23 people | The portal also has 141 cell-free DNA specimens and 25 people across specimen types. [Kelly and colleagues](https://pubmed.ncbi.nlm.nih.gov/40694085/) analyzed circulating DNA in 31 participants under separate eligibility rules. |

The tissue collections share 15 specimen keys and 19 patient keys. Keep them separate. A qualifying sequence call can be a passenger. Coverage depends on the gene panel, and a negative finding can reflect assay limits.

1. Open [KIT in MSK 2025](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk25-all/KIT/detected). Compare 41 of 42 specimens with 22 of 23 people. Switch to [MAX](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk25-all/MAX/detected) to see which denominator changes.
2. Open [RB1 in MSK 2023](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk23-all/RB1/deepLoss). Compare the original −2 code with the [portal grouping](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/cohorts/g-msk23-all/RB1/portalLoss). Six fractional calls explain the difference.
3. Download and extract the [exercise bundle](output/data/GIST-examples.zip). The [exercise notes](examples/README.md) explain how to reproduce the four comparisons offline using standard Python or base R. The [plasma exercise](https://gitbenlewis.github.io/reviews/GIST-Atlas/#labs/exercises/e-yield) uses the separate INTRIGUE trial.

The cohort, subset, gene count and overlap tables are adapted from [cBioPortal Datahub](https://github.com/cBioPortal/datahub) and available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). They contain aggregates only.

## Offline use and verification

Save [index.html](https://gitbenlewis.github.io/reviews/GIST-Atlas/index.html) and open it in a browser with JavaScript enabled. The lessons, controls, structures, guide and tables are included in that file. Following a link to an outside study requires a connection. In the structure viewer, drag or focus the model and use the arrow keys. Use `+` or `−` to zoom and `Home` to reset. The close view enlarges the site and ligand.

The [source index](REFERENCES.md) and [methods and validation report](VALIDATION_REPORT.md) explain evidence selection, study cutoffs, calculations, known gaps and verification. [Download the full source table](output/data/sources.csv) to match stable reference IDs to citations.

For related background, the [receptor tyrosine kinase atlas](https://gitbenlewis.github.io/reviews/RTK-Atlas/#kit) shows KIT activation by stem cell factor. The [RAS atlas](https://gitbenlewis.github.io/reviews/Ras-atlas/#switch) explains the switch affected by neurofibromin. The [farnesyltransferase inhibitor atlas](https://gitbenlewis.github.io/reviews/FTI-Atlas/#pathways) covers protein processing and signaling beyond RAS. Those reviews are separate from the GIST treatment evidence.

## Rebuild from the repository root

Use Python 3.10 or later with ReportLab and the fonts described in the [validation report](VALIDATION_REPORT.md). The browser tests use Node.js, Playwright and an installed Chrome browser. Base R enables the additional cross-language comparison.

```sh
python3 -B GIST-Atlas/build.py
python3 -B GIST-Atlas/build.py --check
python3 -B -m unittest discover -s GIST-Atlas/tests
node GIST-Atlas/tests/smoke.cjs
```

The normal build uses only local inputs and rewrites the generated atlas files. Its `--check` mode compares them without writing. Two optional checks require network access. Both read public data into memory and leave the saved snapshot unchanged.

1. Run `python3 -B GIST-Atlas/collect_cohorts.py --check-datahub` to reproduce the tissue counts from the exact Datahub revision. This check works independently of the cBioPortal server.
2. Run `python3 -B GIST-Atlas/collect_cohorts.py --check` to compare the saved summary with current portal profiles, including import metadata and the portal’s discrete copy codes. A server timeout leaves this second check unresolved. Review any reported differences before changing the snapshot.

## Compare implementations

Open [the exercise](index.html#labs/exercises) and compare the result with the original scripts. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
