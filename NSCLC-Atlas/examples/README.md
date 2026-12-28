# Non-small cell lung cancer · computational exercises

Run from an extracted copy of this folder. Use Python 3.10 or newer and R 4 with the standard libraries. No internet or installation is needed for the calculations if those interpreters are present.

```sh
python3 -B solve.py > python.csv
Rscript --vanilla solve.R > r.csv
diff -u expected.csv python.csv
diff -u expected.csv r.csv
```

Each script prints the same keys in the same order with numbers rounded to six decimal places. A successful diff prints nothing. Fractions use the 0 to 1 scale. Compare counts and risk sets exactly. The six decimal output is a display convention. The scripts round only at output.

Read exercises.csv for the question, column meanings, worked interpretation and limitation of each exercise. Sources are keyed to sources.csv in the download or to the atlas bibliography. The code demonstrates descriptive calculations on fixed teaching inputs. It does not analyze a new clinical population.

1. flow.csv and landscape.csv reproduce study aggregates. A blank positive count means only a rounded percentage is represented. The Cancer Genome Atlas (TCGA) call sets and the RNA study have different denominators. In exercise 1 an empty eligible population gives `NA` for its fraction. A measured zero with a positive denominator gives `0.000000`.
2. profiles.csv contains invented profiles. A 1 indicates a positive call, 0 a measured negative and NA unavailable coverage. The two-digit output key records KRAS first and TP53 second. Keep leading zeros as text.
3. observations.csv is entirely synthetic. Each lab has its own a, b and c columns, defined in exercises.csv. Empty fields are unused. No profile represents a real participant.
4. The included expected.csv applies only to the supplied inputs. Work on copies when changing the numbers. Keep the same field names, use positive denominators for the example calculations and rerun both languages.
