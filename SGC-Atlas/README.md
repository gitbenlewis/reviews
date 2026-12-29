# Salivary gland cancer atlas

**[Open the interactive atlas](index.html) · [Explore HRAS-mutant disease](index.html#hras) · [Read the PDF](output/pdf/SGC-reference-guide.pdf)**

An international pathology series counted 508 mucoepidermoid carcinomas. How can that be both 9% and 26%? [Change the denominator](index.html#labs/X01), open the numbered source and check [Table 1 in Alsanie and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC9729635/).

The second route starts with two fictional tumors carrying *HRAS* p.Q61R. [Compare their tissue patterns](index.html#hras), then [trace a clinical response claim](index.html#cases/claim/1). Ask which patients entered the study, which had evaluable imaging and which findings came from a selected table.

## Find a topic

| Question | Where to start |
| --- | --- |
| Where did the tumor arise? | [Gland map](index.html#glands/parotid) · [A mass in the palate](index.html#cases/site/1) |
| Which patterns can look alike? | [Compare tumor types](index.html#types/acc/accc) · [Review a historical diagnosis](index.html#cases/fusion/1) |
| What can a test establish? | [Biomarker index](index.html#assays) · [Assay results](index.html#labs/X03) · [Variant allele fraction](index.html#labs/X08) |
| What happens after surgery and radiation? | [Local treatment](index.html#chapter/G17) · [Nerve involvement](index.html#cases/nerve/1) · [Follow-up gaps](index.html#labs/X04) |
| Which outcomes can I compare? | [Study reports](index.html#studies/acc/key) · [Endpoint glossary](index.html#glossary) · [Dated US decisions](index.html#actions) |
| How does HRAS fit the diagnosis? | [Pathology series](index.html#labs/X06) · [Co-alterations](index.html#labs/X07) · [Lipid processing](index.html#hras/mechanism) |
| What do the clinical reports show? | [Tipifarnib](index.html#chapter/H06) · [FIT-001 table audit](index.html#labs/X10) · [Evidence timeline](index.html#hras/evidence) |

## Use the reader

1. Open `index.html` in a browser with JavaScript enabled. The file includes all figures, tables, exercises and downloads. Internet access is needed only for the optional external links.
2. Read [24 general chapters and eight HRAS chapters](index.html#chapters), or choose among [seven cases](index.html#cases) and [ten labs](index.html#labs). Each chapter has a worked interpretation and two questions with feedback. Try the questions before reading the solutions in the guide.
3. Press `/` or select **Search**. Try `HRAS-m`, `p.Q61R`, `MASC`, `R115777`, `KO-2806`, `FIT-001` or a trial identifier. Press Enter for the first match. Use the menu to see all sections.
4. Select a numbered citation to see the source, location and correction where applicable. Press Escape or choose **Return to reading**. Fragment links retain a selected comparison, case step or lab condition. Answers, expanded panels and alternative fictional findings are temporary.
5. Use **Print chapter** for the open lesson. For a complete reference with linked contents, worked solutions and citations, use the [74-page guide](output/pdf/SGC-reference-guide.pdf).

## Offline resources

| File | Contents |
| --- | --- |
| [Evidence ZIP](output/data/SGC-evidence.zip) | 21 CSV tables, [field definitions](data/dictionary.md) and the [numbered bibliography](REFERENCES.md) |
| [Examples ZIP](output/data/SGC-examples.zip) | Ten exercises in Python, R, Rust and Python + Rust, local inputs, explanations, expected outputs and [instructions](examples/README.md) |
| [Validation report](VALIDATION_REPORT.md) | Source review, calculation checks, offline and browser testing, and limitations |

## Scope and evidence

Selected evidence reviewed **28 December 2026**. The atlas focuses on adult primary epithelial cancers of the major and minor salivary glands of the head and neck. It identifies relevant mimics, benign precursors, mixed cohorts and reports that include other sites. Historical US regulatory actions are separate from study results and sponsor plans.

The material is for research education. It does not assign a diagnosis or stage, recommend therapy, predict an individual's outcome or provide current recruitment advice. Data include published aggregate observations and explicitly labeled simulations. The schematics are original illustrations. They are unsuitable for diagnostic interpretation. Consult the source record and current professional guidance before using clinical claims.

## Rebuild and check

6. From `SGC-Atlas/`, run the following with Python 3.10 or later, ReportLab, pypdf, base R, Node.js 24, Playwright and Chrome available. The guide uses local Arial and Georgia fonts, with Liberation fonts as a fallback. Exact PDF and HTML bytes depend on fonts and runtime versions. Building from reviewed inputs requires no network access.

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B -m unittest discover -s tests -v
node tests/smoke.cjs
```

7. Edit the source JSON in `data/`, the templates and reader code in `src/`, the drawing and guide builders, or the paired scripts in `examples/`. Rebuild to refresh the reader, references, printable guide, archives and `examples/data/`. The assembler reads an explicit list of inputs. The browser test serves only the chapter entry on a temporary loopback port and checks the standalone file offline.
8. Run the repository catalog checks from the parent directory. These commands verify the existing catalog and exercise the publication rules in a temporary copy.

```sh
python3 -B scripts/build_catalog.py --check
python3 -B tests/catalog.py
```

## Compare implementations

[Open the first lab](index.html#labs/X01) to compare the same study definition across languages. See the [setup and commands](examples/README.md#rust-and-python--rust) to run standalone Rust or Python + Rust with the same inputs. The reader embeds source for offline study. Rebuild the reader from the repository root or keep this chapter alongside the shared `scripts/atlas_examples.py` and `scripts/atlas_examples.js`. Building the reader does not require Rust.
