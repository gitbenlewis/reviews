# Immune System Atlas · Evidence tables

Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)

Reviewed 28 December 2026. Start with [the study methods](studies/README.md) for the human data, reuse conditions, linked articles and reporting discrepancies. These tables describe selected published observations and original teaching material. No participant records are included. The separate exercise archive contains simulated measurements.

## Read the tables

All CSV files use UTF-8, commas and a header. A vertical bar separates list elements within a field. A blank field is unavailable or inapplicable. A numeric zero is a reported value. A person, specimen, captured cell, visit and study group are different units.

| File | Row and key | How to use it |
| --- | --- | --- |
| sources.csv | One citation record per id | Join ref or refs to id. Number is the display number in this edition. Consult locator before using a result. Multiple records can point to different passages of one source. |
| observations.csv | One published comparison per title | Follow the locator and refs to the original figure. Each limit describes what the observation cannot establish. These measurements are separate from the fictional airway stories. |
| studies.csv | One study or resource per id | Read the population summary, sources, limitations, uncertainty and reuse notes together. Lab is the interactive activity number. |
| study-*.csv | One selected fact per id | Join study to studies.csv. Interpret value with unit, denominator, locator and ref. Reported percentages can be approximate. The studies overlap and should not be totaled. |
| chapters.csv | One chapter per id | Part, lead paragraph, summary, related lab and source keys orient further reading. |
| diagrams.csv | One panel per chapter and step | Steps are in reading order. The caption distinguishes comparisons from sequences. |
| cells.csv | One symbolic portrait per icon | Origin, signal, action, partners and fate describe representative cell states. Chapters and refs link back to the reader. |
| structures.csv | One chain per PDB entry and chain identifier | Ranges use author numbering. Observed alpha carbon counts come from deposited coordinates. Missing residue numbers come from REMARK 465. The viewer splits gaps over 4.5 angstroms. See the deposition for insertions, constructs and atom records. |
| airway-stories.csv | One stage in a fictional encounter | Steps organize the explanation. Timing is qualitative and the phases can overlap. |
| reference-cards.csv | One row per antibody class or complement step | Observation and interpretation are educational summaries with source keys. |
| labs.csv | One lab per id | Slug is the last segment of the lab address. Read the description, interpretation and limit together. |
| terms.csv | One term per row | Chapter is an entry point into the review. |
| fictional-cases.csv | One invented story per id | Observe describes the event, reason provides an explanation and limit identifies what remains uncertain. No numerical result should be inferred about a patient. |

## Checks

The companion studies.json reproduces the four human study records. The optional verify_hca.py uses the public Human Cell Atlas aggregate summary service to check selected specimen and donor counts. It needs a network connection. SHA256SUMS lists every other file in this archive. To verify after extracting, run `shasum -a 256 -c SHA256SUMS` in this directory.
