# Standalone chapter template

Open `index.html` directly to try the fictional survey exercise. The example uses no network resources. Its smoke test opens the answer with the keyboard, verifies the calculation and follows the citation at a narrow screen width.

## Adapt the chapter

1. Copy this directory into a top-level folder with a unique URL-safe name. Preserve its capitalization. Keep `status` set to `draft` in `chapter.json` until publication is approved. Draft status excludes a chapter from the catalog. Files in a public repository or site can still be read by anyone with the URL.
2. Replace the sample content and this README. State the question, scope, evidence types, literature cutoff, review date and limitations. Mark simulated data and state when a literature cutoff does not apply.
3. Cite each claim with a numbered link, such as `<a href="#source-1">[1]</a>`. Give the corresponding source `id="source-1"`. Include the authors, title, journal or registry, year, page or figure, and a DOI or stable URL. For study results, identify the population, denominator, endpoint and data cutoff.
4. Update the metadata below. Keep the entry page self-contained so it works both online and from disk.
5. Adapt `tests/smoke.cjs` to exercise an interaction and verify its result. Keep the exported `smoke(page)` function so the site test can exercise the same behavior. From the copied directory run `node tests/smoke.cjs` with Node.js 24, Playwright and Chrome.

## Catalog fields

| Field | Purpose |
| --- | --- |
| `status` | Only `published` chapters appear in the catalog. |
| `order` | Numeric display order, lowest first. Equal values use folder-name order. |
| `entry` | Exact HTML filename inside the chapter. `index.html` uses the folder URL. |
| `title`, `summary` | Plain-text heading and one-sentence description for the homepage and README. Spell out disease names. |
| `category`, `action` | Homepage label and link prompt. |
| `topics` | One or more filter keys from `blood`, `cancer`, `clinical`, `genes`. |
| `keywords` | Additional searchable terms, separated by spaces. |
| `artwork` | Filename of a unique square WebP in `assets/covers/` at the repository root. Replace the example `survey.webp` with your own filename before publication. Match capitalization exactly. |

## Verify the catalog from the repository root

1. Run `python -B scripts/build_catalog.py --check` while the chapter is a draft. Both published lists must remain current.
2. Add a 560 × 560 pixel cover with a recognizable subject and no embedded text. Run `python -B tests/catalog.py` to exercise draft and published states in a temporary copy.
3. After approval, change the chapter status to `published` and remove the draft label from the page. Run `python -B scripts/build_catalog.py`.
4. Run `node tests/site.cjs` to check the catalog, URLs and interactions. Review the generated changes to `index.html` and `README.md` before publishing.
