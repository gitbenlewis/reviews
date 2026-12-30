# Acute Myeloid Leukemia Atlas

[Open the interactive atlas](https://gitbenlewis.github.io/reviews/AML-Atlas/) · [Reference guide](AML-Reference.pdf) · [Trial evidence](AML-Trials.csv)

Explore AML molecular drivers, clonal evolution, single-cell genomics, classification, MRD, therapeutic mechanisms and trial data. This edition has a research cutoff of December 13, 2026. Teaching models and simulated examples are for education only.

## Local use

Open [AML-Atlas.html](AML-Atlas.html) in a browser for offline use, or extract it from [AML-Atlas.zip](AML-Atlas.zip). It includes the scripts, styles, fonts and trial CSV. Save the [reference guide](AML-Reference.pdf) separately for offline reading. The standalone page links to the online PDF.

To preview the web edition, open `index.html` with `atlas.js`, `atlas.css`, the CSV and the other downloads beside it. No installation or build is required. For a local web server, run `python3 -m http.server 8000` from the repository root and open [the atlas](http://localhost:8000/AML-Atlas/).

## Files

1. `index.html`, `atlas.css` and `atlas.js` are the web sources. The JavaScript includes the scientific data and references.
2. `AML-Atlas.zip` contains only `AML-Atlas.html`.
3. `AML-Reference.pdf` is a separately maintained field guide. Its chapter links point to [GitHub Pages](https://gitbenlewis.github.io/reviews/AML-Atlas/).
4. `AML-Trials.csv` contains the trial records, including separate cohorts and updates from the same trial. See [VIALE-A](https://gitbenlewis.github.io/reviews/AML-Atlas/#trials/0) for a worked comparison of randomized patients and evaluable responders.

[Case studies](https://gitbenlewis.github.io/reviews/AML-Atlas/#cases) pair each observation with its interpretation and sources.

## Maintenance

1. Edit the web sources. Keep the trial arrays and `atlas_cutoff` in the JSON object `D` in `atlas.js`. The browser and CSV use the same order for the main trials and menin inhibitor cohorts.
2. Run `python -B scripts/build_atlases.py` from the repository root with Python 3.10 or later. This rebuilds both myeloid atlas HTML downloads, the acute myeloid leukemia ZIP and the CSV.
3. Run `python -B scripts/build_atlases.py --check` with the course test dependency `pypdf` available. It compares the saved downloads with the web sources, checks the ZIP contents and verifies that PDF chapter links lead to known atlas sections. It does not regenerate the PDF. Recheck the guide’s numbered citations if you change the bibliography.
