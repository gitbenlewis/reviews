# Bayesian statistics

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Methods review · Evidence through 29 December 2026

The [interactive review](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/) compares a fictional one-arm study with one or two planned looks. At a true success rate of 50%, the same 95% posterior rule produces false alarms in 5.7659% or 8.8888% of studies. Both exceed a 5% budget. The [worked analysis](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#report) counts first crossings and separates repeated decisions from the posterior given eight successes in ten.

[Printable guide](output/pdf/Bayesian-Statistics-reference-guide.pdf) · [Runnable examples](output/data/Bayesian-Statistics-examples.zip) · [Evidence and calculations](output/data/Bayesian-Statistics-evidence.zip) · [Sources](REFERENCES.md) · [Verification](VALIDATION_REPORT.md)

Open `index.html` directly in a browser. The HTML includes all the methods, diagrams, computations, code views, both ZIPs and the PDF. To use a fragment such as `#lab/7`, append it to the opened file’s address. Press `/` to search, then Escape to close.

## Methods and cases

1. **Forecasts** — [Update a rate](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#lab/1), [choose a capacity](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#lab/4) and [check an ordered sequence](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#lab/8). Keep the observation, the underlying rate and a future count separate.
2. **Methods** — The [methods index](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#course) connects worked calculations with interactive analyses. The [equation index](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#equations) and [glossary](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#glossary) link to the related examples.
3. **Investigations** — Follow [five inspections](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#case/inspections), [six fictional sites](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#case/sites), [a misleading computation](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#case/chains) or [a trial audit](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#case/aml). The last case uses a borrowing example, a one-arm design and a separate two-arm fictional study.
4. **Decision audit** — [Save a study rule](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#lab/11) and [compare two analysis schedules](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#report). Export an editable Markdown file with the worked analysis, settings and optional notes. Notes and recent calculations stay in memory for this tab until reload. A link contains only the calculation settings.
5. **Code** — Open the reproduction panel in an interactive analysis. Download [the project](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#downloads) to change an input. The [example instructions](examples/README.md) cover Python, base R, standalone Rust and Python calling Rust. The Rust executable and extension share the same solver.

## Scope and source selection

This is an applied review of Bayesian methods, checked on 29 December 2026. It uses selected methods papers, teaching materials, implementation documentation, a US draft guidance document and original examples. The [search record](methods/search.md) explains the evidence limits. No clinical efficacy cutoff applies. The thresholds and penalties are illustrative.

The [LUMEN-301 analysis](https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/#lab/12) uses the fictional study from the [clinical data course](../clinical_trial_data/README.md). It preserves planned assignment and the original response indicators by day 60. The two outcomes overlap. Neither comparison describes real treatment efficacy. The [Regression Atlas](../Regression-Atlas/methods/aml.md) fits age-adjusted odds ratios to the same participants. Here the target is an unadjusted difference between two response probabilities. Only aggregate counts and provenance are included.

The other analyses use explicit toy inputs. The sampler page uses saved draws, including a deliberately unreliable chain ensemble. Change a setting to select a run or a calibration algorithm. The separate programming exercise uses its own reproducible stream. See [numerical conventions](methods/README.md) and [diagnostic definitions](methods/diagnostics.md).

## Rebuild and verify

Use the chapter directory in the reviews repository. No installation is needed to open the reader. A rebuild uses the repository's shared example viewer, Python 3.10 or newer, ReportLab, DejaVu Sans and Serif including bold and italic, and Node.js. Set `BAYES_FONT_DIR` to the directory containing the DejaVu TTF files if automatic discovery misses them. PDF auditing uses pypdf. The existing analysis environment additionally uses NumPy, SciPy and R with jsonlite.

1. Check the synthetic records and saved calculations in the analysis environment. See the [validation report](VALIDATION_REPORT.md) for the tested versions. Omitting `--check` in a generator rewrites its local derived output.

   ```sh
   python3 -B analysis/derive.py --check
   python3 -B analysis/diagnostics.py --check
   Rscript --vanilla analysis/verify_diagnostics.R
   python3 -B analysis/reference.py --check
   ```

2. Build the PDF first. The HTML embeds it along with the two archives. The check modes compare bytes against the supplied builds.

   ```sh
   python3 -B build_guide.py
   python3 -B build.py
   python3 -B build_guide.py --check
   python3 -B build.py --check
   python3 -B tests/check_guide.py
   ```

3. Run the chapter tests with the analysis Python. Browser checks use Node.js 24, Playwright and Chrome. The square cover is a drawing of the lab 1 posterior, two prior curves and the five outcomes. Its generator writes the named WebP only when `--check` is omitted.

   ```sh
   python3 -B -m unittest discover -s tests -p 'test_*.py'
   node tests/smoke.cjs
   node build_cover.cjs --check
   ```

4. From the repository root, check the catalog and the full extracted programs. Rust and the native binding use the repository's locked crate set and maturin 1.10.2. The first compilation needs those dependencies available locally or from their usual registries.

   ```sh
   python3 -B scripts/build_catalog.py --check
   python3 -B tests/catalog.py
   python3 -B tests/example_coverage.py Bayesian-Statistics-Atlas
   node tests/examples.cjs Bayesian-Statistics-Atlas
   ```
