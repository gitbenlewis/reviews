# Eight public-data exercises

These examples use aggregate evidence from the Parkinson’s Cell Therapy Atlas dated 28 December 2026. Both scripts read the files next to them. They run offline using the Python standard library or base R.

1. Extract the entire archive and open a terminal in that folder.
2. Run `python3 -B exercises.py` with Python 3.10 or later, or `Rscript --vanilla exercises.R` with R 4 or later.
3. Compare the printed answers with `expected.txt`. Read `exercises.csv` for each question, its reasoning and limits. The answer choices are JSON and the correct index starts at zero.
4. Look up each input in `outcomes.csv`, keeping the population, visit, measurement state and unit with the value. E02 additionally checks the cohort link in `studies.csv`. E08 uses study windows and the Japanese action in `decisions.csv`. Match space-separated reference IDs to `sources.csv`.

| Exercise | Interpretation |
| --- | --- |
| E01 | The Kyoto OFF and ON exams involve the same efficacy group. |
| E02 | An extension does not add another twelve recipients. |
| E03 | The higher-dose cohort’s printed diary means reproduce its published 18-month change. |
| E04 | A motor score and a PET signal have different units. |
| E05 | Multiple events can occur in one participant. Safety follow-up can end before a planned visit. |
| E06 | Relative change of rounded group means and the mean percentage change in the paper answer different questions. |
| E07 | Pilot cell lines can share donors. These counts provide no patient response data. |
| E08 | Regulatory terms, study targets and assessment windows belong to separate records. |

A blank denominator is either unresolved for a given visit or inapplicable to clinical participants. A blank SD means this summary has no standard deviation. The scripts do not estimate missing measurements, fit models, or compare effectiveness across studies.
