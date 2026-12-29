# Trace a signal in Python or R

Extract the entire archive and open a terminal in the folder containing this file. Use Python 3.10+ or R 4.5. The examples need no add-on packages or network access.

1. Run `python3 -B explore.py` or `Rscript --vanilla explore.R`.
2. Compare each line with `expected.txt`, ignoring trailing whitespace.
3. Switch the network filter from `<` to `<=`. Identify which condition changes, then restore the strict comparison.
4. Pass both `CXCR7` and `ACKR3` to `harmonize` and inspect the collision error. Try a duplicate group key with `align`.
5. Vary the minimum count in the paired example. A larger cell threshold changes the available people.

The scripts reproduce selected calculations in exercises E02–E15. The complex and Hill constants are illustrative. All study values come from the supplied public-data summaries. These exercises use saved scores. [Full model refits](https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Communication-Atlas/analysis) have separate requirements.

| File | Interpretation |
| --- | --- |
| primary.csv | Primary GSE103322 groups. Positive RNA counts and the TGFBR1–TGFBR2 intersection. |
| skin.csv | Positive entries in the two deposited CellChat skin objects. LS is lesional and NL non-lesional. A missing row cannot be treated as a tested negative. |
| tgfb2.csv | Recall and precision at both ends of every recall change in the literal NicheNet replay. Integrate by trapezoids. The scoring universe contains 96 positive rows out of 6,287. |
| pairs.csv | Each row is a matched participant in GSE144236. The four columns are counts of broad labels in each tissue. |

See `sources.csv` for authors, input links and reuse notes. The [reader](https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/) provides the biological context and limitations.
