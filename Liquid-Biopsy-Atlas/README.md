# Liquid Biopsy and Measurable Residual Disease Atlas

**Evidence cutoff and review date 29 December 2026 UTC**

What does a negative result at one time point leave unresolved? Follow an invented plasma sample after surgery, change the next observation and decide which clinical comparison could support a claim of benefit.

[Open the live atlas](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/) · [Reference guide](output/pdf/Liquid-Biopsy-reference-guide.pdf) · [Evidence and methods](output/data/Liquid-Biopsy-evidence.zip) · [Worked examples](output/data/Liquid-Biopsy-examples.zip) · [Verification](VALIDATION_REPORT.md)

## Read or teach

1. Open `index.html` in a modern browser with JavaScript enabled. The reader, search, charts, answer keys and three embedded downloads work offline. External publications and related reviews need internet access. Press `/` to search and Escape to close the search window.
2. For a short introduction, use [Lab 01](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/1) to ask whether a sample can miss a target. Change the missed visit in [Lab 04](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/4). Compare assignment in [Lab 08](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/8) and finish with [Case C](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#case/C).
3. For the methods route, rebuild [predictive values](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/5), compare [day 30 with day 150](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/6?day=150), inspect [assay definitions](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/7) and follow an [endpoint](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#lab/9) back to its report. Lab addresses preserve selected inputs. For a local file, copy the fragment starting with `#` and append it to another copy of the reader.
4. Complete the [claim audit](https://gitbenlewis.github.io/reviews/Liquid-Biopsy-Atlas/#capstone). The answer checks stay in the current tab until reload. A completed audit can be saved as Markdown. The downloadable reader excludes answers you entered.
5. For print, the [51-page guide](output/pdf/Liquid-Biopsy-reference-guide.pdf) includes the probability tree on page 10, the timeline on page 12, the participant comparison on page 17, the endpoint worksheet on page 18 and source locators from page 44.

## Scope

The seven units contain 28 lessons with questions, nine interactive labs, three investigations, a six-part capstone and 47 glossary entries. The atlas distinguishes a target entering a sample, a test predicting an outcome, and an intervention improving an outcome. It does not interpret a personal test, set a clinical threshold, give laboratory instructions or recommend treatment.

The [measurement records](data/assays.csv) connect the [colorectal cancer review](../CRC-Atlas/README.md) and [acute myeloid leukemia review](../AML-Atlas/README.md). The meaning of a result changes with the marker, specimen, window and unit. The AML examples draw on AML17 and can include some of the same participants. Exact individual overlap was unavailable.

The [study table](data/studies.csv) and [results table](data/results.csv) describe five study families, six reports and 20 selected results in 11 analysis populations. Follow-up reports remain attached to their parent study. The monitored group in IMvigor011 is observational. The primary and exploratory analyses in ALTAIR are distinguished. The DYNAMIC-III records keep separate journal and conference follow-up summaries and flag unavailable fields.

### Evidence and reuse

1. Read the [search history](methods/search.md) and [clinical evidence notes](methods/trials.md) for the search terms, selection, versions, access limitations, competing events and missing information. This is a targeted educational review. No systematic screen, pooled analysis or external peer review is claimed.
2. The [core references](data/sources.json) and [clinical references](data/trials_sources.json) include source IDs, links, dates, access levels, locators and interpretation limits. The source register in the reader provides reverse links to the material supported. Recheck original reports, corrections and local regulatory scope before reuse.
3. See the [data dictionary](data/dictionary.md) for table joins. The eight fictional people and their repeated visits are separate from the invented one-year populations and published study summaries. Blank counts can indicate an unavailable or inapplicable quantity. The archives contain no patient-level clinical data or copies of articles.
4. Extract the [examples ZIP](output/data/Liquid-Biopsy-examples.zip) to reproduce six exercises in Python, R, standalone Rust or Python calling Rust. The last two share the calculation library. The [examples README](examples/README.md) describes commands, inputs, expected values and the optional native build.

## Rebuild

From this chapter, use Python 3.10 or later, Node.js 24, Playwright and Chrome. The builder uses the repository’s [shared example renderer](../scripts/atlas_examples.py). Set `NODE_PATH` to the existing Node module directory when Playwright is outside normal module lookup. A matching browser and fonts matter for a byte-identical PDF.

```sh
node build_guide.cjs
python3 -B build.py
node build_guide.cjs --check
python3 -B build.py --check
python3 -B -m unittest discover -s tests
node tests/smoke.cjs
```

The guide builder obtains its input directly from the source files. The Python builder then embeds the PDF and both archives in the reader. Rebuild in that order after changing any common material. The [validation report](VALIDATION_REPORT.md) lists additional archive and repository checks.
