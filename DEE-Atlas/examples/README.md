# DEE Atlas · Calculation notebook

The examples reproduce descriptive calculations using published group data. Python 3.10 or newer and base R are sufficient. All inputs are local. No packages, accounts, network access or participant records are needed.

1. Extract the complete archive if using the ZIP. Run `python3 -B X08.py` or `Rscript --vanilla X08.R` from the extracted folder to compare the EIMFS and KCNT1 cohorts.
2. The two programs print the calculation ID, rounded result and unit. Open `data/calculations.csv` for the question, inputs, expected value and interpretation. The output uses one decimal place for comparison across languages. Integral counts remain counts.
3. For each measurement ID, look up its definition in `data/facts.csv` and follow the source key to `data/sources.csv`. The reader and guide use the same measurements. `data/dictionary.md` explains units and limits. A reported frequency reduction, a participant fraction and a difference in percentage points are distinct measures.
4. Run any pair below. Do not combine observations from overlapping reports or extrapolate from group summaries to an individual.

| Pair | Topic |
| --- | --- |
| [X01 Python](X01.py) · [R](X01.R) | How common among whom? |
| [X02 Python](X02.py) · [R](X02.R) | Follow the diagnostic workup |
| [X03 Python](X03.py) · [R](X03.R) | Audit a seizure diary comparison |
| [X04 Python](X04.py) · [R](X04.R) | Frequency versus responders |
| [X05 Python](X05.py) · [R](X05.R) | Read a developmental scale |
| [X06 Python](X06.py) · [R](X06.R) | Use the original fractions |
| [X07 Python](X07.py) · [R](X07.R) | Who returned at 18 months? |
| [X08 Python](X08.py) · [R](X08.R) | Turn the question around |
| [X09 Python](X09.py) · [R](X09.R) | Separate new and published cases |
| [X10 Python](X10.py) · [R](X10.R) | Two definitions of response |
| [X11 Python](X11.py) · [R](X11.R) | Safety and completion |
| [X12 Python](X12.py) · [R](X12.R) | Deconstruct an early headline |

## Limits

These exercises reproduce selected arithmetic, not patient-level analyses. Data are transcribed from public reports. Published adjusted contrasts, confidence intervals and model-based estimates are identified as reported values. The scripts do not impute missing outcomes, estimate individual effects or recommend therapy.
