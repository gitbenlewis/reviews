# Chromatin Atlas calculations

Unzip the examples archive and keep the folder together. No download, account or third-party packages are needed.

1. From the extracted directory run `python3 analyze.py` with Python 3.10 or newer, or `Rscript --vanilla analyze.R` with base R. The scripts read the adjacent `data` directory.
2. To select one or more exercises, append their IDs. For example, `python3 analyze.py X11 X12 X13` or `Rscript --vanilla analyze.R X11 X12 X13`.
3. Match each value to the field order in `exercises.csv`. Python emits JSON. R emits tab-separated results in the same order. Values are calculated before rounding for display. The two languages can differ at machine precision.
4. Read `dictionary.md` for source conventions, licenses and units. `sources.csv` carries the original records. `SHA256SUMS.txt` covers the contents other than itself.

The 80 kb interval is deliberately small enough for simple base sets in Python and logical masks in R. For whole genomes, use sorted interval arithmetic or a genomic-range library. These examples start with published summaries and targeted public extracts. They do not process raw sequencing reads. The full contact triangles are in the separate evidence archive.

In the source checkout, build the chapter first, then extract the examples ZIP into a new directory. The build supplies the CSV inputs alongside copies of these scripts.
