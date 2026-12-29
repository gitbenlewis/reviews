# Autoimmune Disease Atlas · Worked investigations

The examples use published aggregate measurements, study designs and a pooled two-dimensional cell map. They teach interpretation and arithmetic. No internet connection, account, participant records or extra packages are required.

1. Extract the entire examples archive into one directory. Preserve the `inputs/` directory. Use Python 3.10 or later, or base R. Run commands from the extracted directory.
2. For the lupus trials, run `python3 -B E06.py` or `Rscript --vanilla E06.R`. Both read `inputs/tulip.csv` and print the same lines as `E06.txt`. “pp” means percentage points.
3. Choose another question in the table and substitute its ID in the command. Each script writes only to standard output. Running a script alone does not change the reference outputs. The repository tests compare both programs with each expected file.

| ID | Question | What to check |
| --- | --- | --- |
| E01 | Are prevalence estimates comparable? | Read the study definitions, periods, selected disorders and extrapolation. Do not divide a national estimate by a health-system denominator. |
| E02 | How does survey weighting matter? | Compare crude positive fractions with published weighted estimates. Only selected age bands are shown. |
| E03 | How many people and samples? | Count technical repeats separately. A missing healthy donor count remains unknown. |
| E04 | Can we account for the plotted cells? | Sum the occupied grid bins and source totals independently. The two views describe the same captured cells. |
| E05 | Can one marker appear in two diseases? | Group reported alleles by marker. No allele harmonization, pooling or individual risk prediction is performed. |
| E06 | Can division reproduce an adjusted difference? | Compute crude rates from group counts. Compare them with the published estimates and retain the original and post hoc versions. |
| E07 | Do the units agree? | Keep observed fractions, annualized rates, registry fields and C-peptide outcomes separate. The registry field labeled per 100 participant-years conflicts with the primary paper. |
| E08 | How did each study measure response? | Inspect disease-specific definitions, follow-up and the lack of concurrent controls. Never add participants across potentially overlapping reports. |

Source keys in the CSV inputs resolve through the accompanying `sources.csv` in the archive or through `../data/sources.json` in the repository. The source notes and data dictionary travel with the archive. Preserve the original units and citations when reusing a result.
