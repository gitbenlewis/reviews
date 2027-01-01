# Public evidence tables

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

**Parkinson’s Cell Therapy Atlas · 28 December 2026**

These UTF-8 files describe studies, assays and published aggregate results. They contain no participant identifiers or invented observations. External sites may have changed since the review. Read `REFERENCES.md` for locators and qualifications.

## Reading a row

1. Treat identifiers as text. Match each space-separated `refs` value to `sources.id`. The `number` field is the bracketed reference in the reader and guide.
2. Match an observation’s `study` to `studies.id`. The exception `quality` denotes preclinical pilot counts in the Bratt-Leal paper. It is outside the clinical study table.
3. Read `metric`, `state`, `visit`, `population`, `stat`, `value` and `unit` together. Use the row’s `locator` to check the source. Values in this table are reported, including signs expressed as follow-up minus baseline. The exercises label calculated quantities separately.
4. Read `denominator` as the number of people contributing to the stated analysis or group. Counts can refer to events, people, cell lines or donors. Blank clinical n indicates an unresolved visit count at month 48. No clinical denominator applies to the pilot manufacturing counts. Blank SD means the selected summary supplies no standard deviation. A measured zero stays numeric.
5. Before combining reports, check the `cohort` field and the source. The extension of exPDite follows the original people. The two Japanese studies have distinct purposes. Uncertain overlap does not justify adding counts.

## Files and fields

| File | Meaning |
| --- | --- |
| `sources.csv` | Source key, citation number, type, title or short description, authors or responsible organization, date, locator, provenance note, link and date checked. Snapshot dates denote review dates where a publication date is unavailable. |
| `programs.csv` | Profile, product names, aliases, cell origin, donor relationship, region, immune treatment, public evidence, limitations, follow-up considerations, topic and related studies. A development code does not establish product interchangeability. |
| `studies.csv` | Key, parent program, registry identifier, cohort family, design, selected primary outcomes, assessment window, interpretation, phase or study type, status, sponsor, version, masking roles and registry results status. `n` belongs with `countType`. Estimated enrollment is a target. ClinicalTrials.gov records and the indexed Japanese postmarketing record reflect the listed revisions. For the original Kyoto study, the date and count in this table refer to the paper and its treated group. The registry revision has its own date in the sources table. |
| `outcomes.csv` | Published aggregate measurements. `role` distinguishes safety, secondary measures, other follow-up and preclinical observations. SD is within-group spread where reported. The measure filter uses `category`. The two STEM-PD median motor changes include `rangeLow` and `rangeHigh` for the observed extremes. These are not confidence limits. The Ki label identifies an influx rate constant as displayed in the fluorodopa publication. ON and OFF refer to medication states where applicable. No cross-trial effect estimates are supplied. |
| `timeline.csv` | Report, registry and decision events. Dates are publication dates or the stated event dates. The text names data cutoffs and follow-up when they differ. |
| `decisions.csv` | Territory, authority, product, date, administrative action or public list check, term, scope, conditions and limits. Authorization duration is independent of follow-up. |
| `lessons.csv` | Topic identifier, narrative, limitations and related analysis. `visual` stores label and value pairs as JSON. |
| `glossary.csv` | Term, explanation and corresponding topic. |
| `exercises.csv` | Topic, analysis summary, explanation, calculation, limits and referenced observations. E08 uses the Japan decision and trial windows directly. |

## Reuse and interpretation

1. Distinguish trial plans, measured data, computed examples and regulatory actions. Definitions and review notes are original summaries. Individual records cannot be recovered from these tables.
2. This is a selected review for education. Check current registry versions, source disclosures and local authorizations. The conclusions are descriptive. Results across different trials do not establish a ranking.
3. The archive contains original summaries, public facts and citations. Consult the original publishers before reproducing their material. No clinical rating form, participant image or full paper is included.
