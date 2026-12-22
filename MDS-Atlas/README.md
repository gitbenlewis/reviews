# Myelodysplastic syndromes atlas

[Open the web edition](https://gitbenlewis.github.io/reviews/MDS-Atlas/) · [Standalone HTML](MDS-Atlas.html)

Open `MDS-Atlas.html` in a browser to explore clonal evolution, molecular drivers, single-cell measurements and clinical studies offline. The file includes the scripts, styles and fonts. External publications require internet access.

## Maintenance

1. Edit `index.html`, `atlas.css` or `atlas.js`. Keep these files together for a local preview of the web edition.
2. Run `python -B scripts/build_atlases.py` from the repository root with Python 3.10 or later. It rebuilds both myeloid atlas downloads from their web sources.
3. Run `python -B scripts/build_atlases.py --check` with the course test dependency `pypdf` available to verify the release files and companion links.
