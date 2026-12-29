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
| `order` | Recommended reading order, lowest first. Equal values use folder-name order. |
| `format` | Used for the title counts. Choose `atlas`, `review`, `course` or `exercise`. |
| `added`, `updated` | Replace the sample `added` value at release. Use UTC in `YYYY-MM-DDTHH:MM:SSZ` format. Set `updated` for a later chapter revision. It defaults to `added`. |
| `resources` | Optional map of resource types to release files relative to this chapter. Include an offline reader only when it works from disk. |
| `activity` | Optional pair with a short label and the fragment for a working interaction, such as `["Cases", "cases"]`. |
| `entry` | Exact HTML filename inside the chapter. `index.html` uses the folder URL. |
| `title`, `summary` | Plain-text heading and one-sentence description for the homepage and README. Spell out disease names. |
| `category`, `action` | Homepage label and link prompt. |
| `topics` | Choose the main subjects from `blood`, `cancer`, `clinical`, `genes`, `immunity`, `neuro`, `pharma` and `statistics`. Use `keywords` for secondary subjects. |
| `keywords` | Additional searchable terms, separated by spaces. |
| `artwork` | Filename of a unique square WebP in `assets/covers/` at the repository root. Replace the example `survey.webp` with your own filename before publication. Match capitalization exactly. |

## Downloads

Include only release files you intend to offer. For a standalone chapter with a guide, tables and Python and R examples, the metadata could contain the following object.

```json
{
  "resources": {
    "guide": "output/pdf/Example-reference-guide.pdf",
    "evidence": "output/data/Example-evidence.zip",
    "examples": "output/data/Example-examples.zip",
    "offline": "index.html"
  }
}
```

The generator also supports a chapter-level PDF or trial CSV (`trials`), a practice ZIP in `data/` (`practice`) and a chapter-level offline HTML or ZIP file (`offline`). All paths must match the release filenames exactly. The generator reads file sizes for the download list. Regenerate the catalog after rebuilding those files.

## Verify the catalog from the repository root

1. Run `python -B scripts/build_catalog.py --check` while the chapter is a draft. Both published lists must remain current.
2. Add a 560 × 560 pixel cover with a recognizable subject and no embedded text. Run `python -B tests/catalog.py` to exercise draft and published states in a temporary copy.
3. After approval, change the chapter status to `published` and remove the draft label from the page. Run `python -B scripts/build_catalog.py`.
4. Run `node tests/site.cjs` to check the catalog, URLs and interactions. Review the generated changes to `index.html` and `README.md` before publishing.
