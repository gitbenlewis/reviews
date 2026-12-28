# Reproduce the SGC Atlas labs

1. Download and extract `SGC-examples.zip`. In a source checkout, run `python3 -B build.py` in the chapter first. Open a terminal in the folder with this README and the scripts.
2. Run `python3 -B X01.py` with Python 3.10+ or `Rscript --vanilla X01.R` with base R. Use X02 through X10 for the other labs. Each script needs its matching common file and the CSVs in `data/`. No network or third-party analysis package is used.
3. Compare the one-line output with the `expected` field in `data/exercises.csv`. The same row describes the question, inputs, interpretation, chapter and citation keys. For X06 the display order is all HRAS variants in EMC, Q61R in mutant EMC, Q61R in all EMC, mutant de novo, mutant arising in pleomorphic adenoma and an empty selection. For X10 read the treated and evaluable counts separately.

Read `data/dictionary.md` for units, provenance and missing states. Follow `sources` keys to `data/sources.csv`. Simulated data in X02–X04, X07 and X08 contain no patient records. X07 keeps published and simulated results separate. Published counts are selected aggregates. Do not pool across reports or apply these examples to patient care.
