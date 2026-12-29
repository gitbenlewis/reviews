# Replaying the CAR-T searches

[Review methods](../report.md) · [Queries](strategy.json) · [Executed searches](../../data/searches.csv) · [Refresh log](../../data/refresh.csv)

## Rebuild just the published results

From the top of an extracted evidence archive, run `python3 -B analysis/derive.py` with Python 3.10 or newer. This reads the retained decisions and rebuilds derived tables, the source list, findings and selection counts offline. The archive omits restricted full texts, bulk abstracts and raw service responses.

## Make a fresh discovery snapshot

Use an expendable copy of the extracted archive outside the publication tree. The indexing commands below **replace discovery tables in that copy**. The network calls can take considerable time. Observe the source services’ current access terms and rate limits. Keep downloaded material private. A new run cannot be expected to produce the historical index exactly.

1. Start in the copy’s top directory. Use a fresh destination for each run. The collectors reuse saved pages after an interruption.

```sh
python3 -B methods/searches/retrieve.py ./snap1 pubmed epmc ctgov
python3 -B methods/searches/supplement.py ./snap1
python3 -B methods/searches/metadata.py ./snap1 --linked
```

2. Check console errors and each block’s `manifest.json`, query, reported hits, exported occurrences and unique IDs. The supplemental collector can continue after a source fails. Compare the set of block names against [searches.csv](../../data/searches.csv) before indexing. Check that the saved identifiers have the expected service prefixes. PubMed and Europe PMC may index the same article under a MED key.
3. Build record links, registry fields and editorial relationships from the first snapshot. Check unresolved citations, shared DOIs, missing titles, corrections and suspected duplicates manually. The public [citation recovery table](../../data/citation_recovery.csv) documents the historical decisions.

```sh
python3 -B methods/searches/index_records.py ./snap1
python3 -B methods/searches/notices.py ./snap1
```

4. Retrieve each block again in a separate directory. Reconciliation checks that the query labels and wording match, then compares memberships and repeated identifiers. A record new to one block may already exist in another.

```sh
python3 -B methods/searches/retrieve.py ./snap2 pubmed epmc ctgov
python3 -B methods/searches/supplement.py ./snap2
python3 -B methods/searches/reconcile.py ./snap1 ./snap2
```

5. Inspect both new and lost identifiers. Update metadata, reporting links and the screening queues before using new records. Earlier votes describe the earlier text and date. Indexing, title matching and service-supplied study types cannot establish eligibility. A new synthesis requires explicit new decisions and reconciliation.

The supplemental script contains the historical European register terms, dissertation filter and citation seeds. Revisit the [targeted searches](../../data/targeted_searches.csv) and [access log](../../data/access.csv) separately. They include manual checks and unavailable sources. The search scripts cannot recreate a publisher’s search ranking or grant access to a restricted record.
