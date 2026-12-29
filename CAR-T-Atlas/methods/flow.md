# Selection and evidence coverage

**Interim systematic review · screening in progress** · 2026-12-29 UTC

[Methods](report.md) · [Numeric flow](flow.json) · [Selection log](../data/selection.csv)

## Identification

```text
115,679 search occurrences from 53 executed search blocks
        ├── 75,773 repeated occurrences of an identifier
        └── 39,906 distinct identifiers
            ├── 328 provisional preprint and index links by DOI
            └── 39,578 indexed report keys
     85 additional report keys from other retrieval routes
 39,663 total report keys for assessment
```

The same document can have multiple identifiers. A report key is a working link. It does not imply one study or one patient group. Additional sources include product documents, targeted reports and methods sources. Platform totals can overlap.

## First reading of the indexed set

The initial queues are disjoint. The clinical subset contains **1,643** title or title-and-abstract records, including 1,526 identical initial routes and 117 resolved differences. A separate pair of title passes covers **37,908** keys. Another **27** records needed title recovery. **0** indexed keys await an initial route. See the [clinical votes](../data/priority.csv), [title routes](../data/title_screen.csv) and [recovery log](../data/citation_recovery.csv).

Title judgments agreed on 31,618 of 37,908 records. A possible primary report flagged in either pass stays on the retrieval list. All other disagreements remain unclear. No title decision alone determines inclusion or exclusion.

| Queue | Possible primary | Apparent secondary | Unclear | No clear connection | Different votes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Technology | 2,480 | 223 | 659 | 1,559 | 339 |
| Clinical | 1,874 | 208 | 271 | 276 | 222 |
| Registry | 2,795 | 0 | 165 | 2,837 | 98 |
| Other | 2,032 | 146 | 352 | 596 | 208 |
| General | 4,585 | 1,126 | 1,857 | 1,784 | 1,550 |
| Reviews | 184 | 5,949 | 4,033 | 1,917 | 3,873 |

## Current report status

A report has one current status. This table gives a cross-section, not consecutive stages of full-text review. Status can change after retrieval. The primary event counts and voting records remain available separately.

| Status | Indexed | Additional | Total |
| --- | ---: | ---: | ---: |
| `context` | 282 | 50 | 332 |
| `full-text exclusion` | 3 | 0 | 3 |
| `initial exclusion` | 370 | 2 | 372 |
| `mapped` | 61 | 0 | 61 |
| `notice hold` | 41 | 0 | 41 |
| `pending` | 65 | 5 | 70 |
| `registry audit` | 176 | 0 | 176 |
| `retrieve` | 668 | 0 | 668 |
| `unreviewed` | 37,374 | 0 | 37,374 |
| `used` | 538 | 28 | 566 |
| **All keys** | **39,578** | **85** | **39,663** |

The `unreviewed` group contains 37,374 records with no eligibility decision. Many have a preliminary title judgment. Some positive screens remain in `retrieve`. Abstract-only readings can inform a provisional profile. The [scope-specific full-text exclusions](../data/full_text_exclusions.csv) document only those decisions reached so far. Access attempts are incomplete. Full-text and final inclusion counts cannot yet be supplied.

## Evidence used in this edition

The 566 keys used for a primary evidence track include 145 for technology only, 101 for clinical outcomes only and 320 for both. Background and notices also appear in the 755 source readings covering 671 keys.

373 technology profiles contain 2,339 cited features. 165 clinical profiles contain 1,014 observations, including 376 about harms. These are neither patient totals nor unique trial counts. 191 selected registrations have a separate record check.

196 separate source checks and 474 feature checks on 373 profiles are documented. These counts include targeted checks and do not establish complete independent extraction. See [methods and limitations](report.md).
