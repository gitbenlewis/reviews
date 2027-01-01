# Autoimmune Disease Atlas

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

[Open the atlas](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/) · [Illustrated PDF](output/pdf/Autoimmune-reference-guide.pdf) · [Evidence tables](output/data/Autoimmune-evidence.zip) · [Python, R, Rust and Python + Rust exercises](output/data/Autoimmune-examples.zip)

An antibody can stimulate the thyroid, weaken a muscle or appear in someone without the suspected disease. The review links these different effects to their molecular targets and the evidence behind each measurement.

This selective educational review uses publicly accessible human evidence through **29 December 2026**. It covers 40 topics, 32 full profiles, 12 investigations and eight worked analyses. It cannot establish an individual diagnosis, treatment plan, prognosis or trial eligibility.

## Selected comparisons

| Topic | In the reader |
| --- | --- |
| Antibody function | [Compare Graves’ and Hashimoto’s, then switch to the nerve–muscle junction and an ANA test](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#case/antibody/thyroid) |
| Organ involvement | [Explore the organ map](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#diseases) or [compare two profiles](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#compare/10/11) |
| Biopsy findings | [Compare kidney staining patterns](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#organ/kidney) |
| Targets of intervention | [Follow B cells, antibodies, recycling and downstream effects](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#mechanism/b-cells) |
| Response definitions | [Check the TULIP analyses](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#case/tulip/1) and [recalculate them](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#exercise/6) |
| Proportions and rates | [Compare the TN-10 article and registry](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#case/tn10/rates) |
| T-cell samples | [Explore the synovial T-cell study](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#case/joint/source) |

See the [topic index](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#course) for the full review. Use the **/** key to search. Choose a numbered citation to inspect the source and its location. Escape closes the dialog. Copy a page address to share the current selection. The reader collects no health information.

## Evidence and scope

1. The [wider index](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#directory) preserves all 131 displayed labels in the [June 2025 NIH portfolio table](https://orwh.od.nih.gov/sites/nih_site/files/docs/Updated-Portfolio-Table_6.27.25.pdf) across 15 groups. The [NIH overview](https://orwh.od.nih.gov/OADR-ORWH/ADR-Across-NIH) describes 144 conditions. Some labels group multiple conditions. We could not reconcile the two counts exactly. Neither total establishes how many diseases have a proven autoimmune cause.
2. The profiles emphasize clinically useful comparisons across tissues. The [boundary examples](https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/#boundaries) distinguish immune-mediated disease, autoinflammation, coexisting conditions and uncertain mechanisms. Organ tags overlap. Each mechanism filter highlights one aspect of a disease.
3. The [source list](REFERENCES.md) records literature, corrections, public registries, medical references, regulatory labels and study data. Some summaries use public abstracts. US regulatory discussions reflect the cited label at the review date. An identified retraction appears only in the discussion of evidence quality.
4. The illustrations are original schematics. The joint projection uses pooled counts from the public [GSE202375 supplement](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE202375). The releases contain aggregate observations and original explanations. They exclude patient records, individual cell identifiers, protected scales, raw sequencing reads and copied publication figures. Source owners retain their reuse terms.

## Read and reproduce offline

1. Save [index.html](index.html) and open it in a current browser. The topics, diagrams, search, study calculations and both ZIPs are embedded. To keep the PDF link working, retain the guide under `output/pdf/` beside the reader.
2. Extract the [examples archive](output/data/Autoimmune-examples.zip) with its `inputs/` folder intact. In that directory, run `python3 -B E06.py` or `Rscript --vanilla E06.R`. Compare the output to `E06.txt`. The exercises use the Python standard library or base R. See the [exercise guide](examples/README.md) and [data dictionary](data/dictionary.md).
3. For a full build, use Python 3.10 or newer, Node.js 24, the repository’s Playwright and Chrome. Checks also use R and pypdf. From this chapter directory, run the following commands in order.

```sh
python3 -B build.py
node build_guide.cjs
python3 -B build.py --check
node build_guide.cjs --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

To compare the snapshot with current ClinicalTrials.gov and GEO records, run `python3 -B tests/check_sources.py` while connected. The check reads public data in memory and leaves the reviewed snapshot unchanged. Review any change in record dates or content before updating. See the [validation report](VALIDATION_REPORT.md) for the build environment, results and limitations.

## Compare implementations

Choose a language on [the first analysis](index.html#exercise/1/rust). The next analysis keeps your choice. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
