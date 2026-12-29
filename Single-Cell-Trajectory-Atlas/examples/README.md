# Practice with the exported tables

1. Extract the complete example ZIP. Open a terminal in the extracted folder.
2. Read [exercises.md](exercises.md) for the sixteen questions and explanations. The numerical exercises use the supplied data folder. E04 and E11 are interpretation questions. E06 checks four status labels without printing an extra line.
3. Run `python3 check.py` with Python 3.10 or later or `Rscript --vanilla check.R` with base R. Compare the printed figures with [expected.txt](expected.txt). Fractions are on the 0 to 1 scale. E03 gives two display IDs. E16 reports turns.
4. Change a calculation and explain the effect. For E15, compare the equal-family mean with a mean weighted by day-6 family size. For E16, shift both angles modulo one before recomputing the circular distance.

These small scripts recompute summaries from the exported values. Model fitting and original data retrieval are documented in the [public analysis folder](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Trajectory-Atlas/analysis).
