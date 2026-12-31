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
| `topics` | Choose the main subjects from `blood`, `cancer`, `clinical`, `genes`, `immunity`, `neuro`, `pharma`, `statistics` and `computing`. Use `keywords` for secondary subjects. |
| `keywords` | Additional searchable terms, separated by spaces. |
| `exampleLanguages` | List verified paths for a chapter with an `examples` or `practice` archive. Omit this field for other chapters. |
| `artwork` | Filename of a unique square WebP in `assets/covers/` at the repository root. Replace the example `survey.webp` with your own filename before publication. Match capitalization exactly. |

## Downloads

Include only release files you intend to offer. For a standalone chapter with a guide, tables and four working implementations, the metadata could contain the following object.

```json
{
  "exampleLanguages": ["Python", "R", "Rust", "Python + Rust"],
  "resources": {
    "guide": "output/pdf/Example-reference-guide.pdf",
    "evidence": "output/data/Example-evidence.zip",
    "examples": "output/data/Example-examples.zip",
    "offline": "index.html"
  }
}
```

The generator also supports a chapter-level PDF or trial CSV (`trials`), a practice ZIP in `data/` (`practice`) and a chapter-level offline HTML or ZIP file (`offline`). All paths must match the release filenames exactly. The generator reads file sizes for the download list. Regenerate the catalog after rebuilding those files.

## Add runnable examples

1. Start with a calculation that readers can verify by hand. Use [NSCLC exercise 8](../../NSCLC-Atlas/examples/reader.json) for a flat archive, [CRC](../../CRC-Atlas/build.py) for an archive with adjacent `examples/` and `output/data/` directories or [RTK](../../RTK-Atlas/examples/reader.json) for a Python-only reference. Keep teaching code separate from the scripts that build the reader.
2. Adapt [the example project](../../NSCLC-Atlas/examples/rust/) to the new question. Use a unique package name and Python module name. Keep the pure Rust functions in `rust/src/lib.rs`, CLI in `rust/src/main.rs` and PyO3 binding in `rust/bindings/src/lib.rs`. In `python_rust.py`, call the named Rust function directly. Retain the original reference scripts, input units, eligibility rules and missing-value conventions.
3. Place the question IDs, titles, Rust function names and short expected results in `examples/reader.json`. Specify original script paths under `python` and, where applicable, `r`. Set `nested` for archives with a separate examples folder. Follow [the builder](../../NSCLC-Atlas/build.py) to add the explicit source list with `atlas_examples.files` and inject the viewer using `atlas_examples.embed`. Place `<example-code exercise="8"></example-code>` at the matching exercise, using the real ID. Without an ID the element offers all calculations.
4. Include a README with extraction, build, offline and troubleshooting instructions. Ship manifests, Cargo.lock, tested code, source credits and only the required tables. Leave out virtual environments, compiled files, build directories and private notes.
5. Test the extracted ZIP in a fresh directory with `cargo test --locked --manifest-path rust/Cargo.toml`, install the local extension in a clean environment and compare every result with independent references. Change one input in a temporary copy to check that code recomputes the answer. Verify keyboard access, small screens, downloadable source, offline HTML and print. Update the guide and register the chapter in the numerical and browser tests before adding the languages to the catalog.

## Verify the catalog from the repository root

1. Run `python -B scripts/build_catalog.py --check` while the chapter is a draft. Both published lists must remain current.
2. Add a 560 × 560 pixel cover with a recognizable subject and no embedded text. Run `python -B tests/catalog.py` to exercise draft and published states in a temporary copy.
3. After approval, change the chapter status to `published` and remove the draft label from the page. Run `python -B scripts/build_catalog.py`.
4. Run `node tests/site.cjs` to check the catalog, URLs and interactions. Review the generated changes to `index.html` and `README.md` before publishing.
5. For a Python + Rust examples archive, run `python -B tests/example_coverage.py --drafts Example-Review` and `node tests/examples.cjs --drafts Example-Review` before promotion. Substitute the actual folder. Use `--inspect` for a Python-only check of the packaged files and reader. The full checks require Rust with rustfmt, maturin 1.10.2, Python 3.10+ with pip, the original scripts’ prerequisites, and Playwright with Chrome.
6. For Rust-only examples, declare `"exampleLanguages": ["Rust"]` and check the extracted archive and reader with the chapter’s own tests. See the [Rust fundamentals build and checks](../../Rust-Fundamentals/README.md#rebuild-and-check).
