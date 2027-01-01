# Acute Myeloid Leukemia Atlas

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/AML-Atlas/) · [Reference guide](AML-Reference.pdf) · [Trial evidence](AML-Trials.csv)

In AUGMENT-101, [13 of 57 evaluable patients with KMT2A-rearranged acute leukemia](https://pubmed.ncbi.nlm.nih.gov/39121437/) and [15 of 64 adults with NPM1-mutated AML](https://pubmed.ncbi.nlm.nih.gov/40332046/) achieved complete remission with full or partial hematologic recovery. The reports share [one registration](https://clinicaltrials.gov/study/NCT04065399). [Compare their cutoffs, response definitions and safety populations](https://gitbenlewis.github.io/reviews/AML-Atlas/#trials/26-27).

The review covers clonal evolution, molecular classification, single-cell data, residual disease and treatment studies through 13 December 2026. Constructed profiles illustrate specific assumptions.

## Local use

Open [AML-Atlas.html](AML-Atlas.html) in a browser for offline use, or extract it from [AML-Atlas.zip](AML-Atlas.zip). It includes the scripts, styles, fonts and trial CSV. Save the [reference guide](AML-Reference.pdf) separately for offline reading. The standalone page links to the online PDF.

To preview the web edition, open `index.html` with `atlas.js`, `atlas.css`, the CSV and the other downloads beside it. No installation or build is required. For a local web server, run `python3 -m http.server 8000` from the repository root and open [the atlas](http://localhost:8000/AML-Atlas/).

## Files

1. `index.html`, `atlas.css` and `atlas.js` are the web sources. The JavaScript includes the scientific data and references.
2. `AML-Atlas.zip` contains only `AML-Atlas.html`.
3. `AML-Reference.pdf` is generated from the [editable guide](guide/pages.json). Its chapter links point to [GitHub Pages](https://gitbenlewis.github.io/reviews/AML-Atlas/).
4. `AML-Trials.csv` contains the trial records, including separate cohorts and updates from the same trial. See [VIALE-A](https://gitbenlewis.github.io/reviews/AML-Atlas/#trials/0) for a worked comparison of randomized patients and evaluable responders.

[Case studies](https://gitbenlewis.github.io/reviews/AML-Atlas/#cases) pair each observation with its interpretation and sources.

## Maintenance

1. Edit the web sources. Keep the trial arrays and `atlas_cutoff` in the JSON object `D` in `atlas.js`. The browser and CSV use the same order for the main trials and menin inhibitor cohorts.
2. From the repository root, use Python 3.10 or later with `pypdf==6.21.4`, as in the review checks. Run `python -B scripts/build_atlases.py` to rebuild the myeloid HTML downloads, AML trial CSV, ZIP and PDF.
3. Run `python -B scripts/build_atlases.py --check` to verify the delivered files, extracted guide text and chapter links without writing.

### Editing the reference guide

The original edition included the finished PDF. The [page text and links](guide/pages.json), [styles](guide/styles.json) and [build script](guide/build.py) reconstruct that edition. The page artwork and embedded font subsets are in `guide/layout.pdf.in`. A clean build needs neither a previous guide nor locally installed fonts.

1. Edit a block in `guide/pages.json`. Each array of text lines retains its explicit line breaks. Keep the numbered references consistent with `atlas.js`. Links use a `url` or a one-based target `page` and a clickable `box`.
2. Coordinates use PDF points from the lower left. A block’s `at` is relative to its optional `origin`. The style table gives the typeface, size, baseline spacing and color. The optional `space` adjusts word spacing on individual lines.
3. Run `python -B AML-Atlas/guide/build.py` to rebuild only the guide. Run it with `--check` to compare against the saved copy. Inspect changed pages for overlap. The layout has fixed page breaks and the embedded fonts cover the original character set.
