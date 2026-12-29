"""Save a resumable local search in a new folder. Cached pages are never release inputs by default."""

import argparse
import datetime as dt
import gzip
import json
from pathlib import Path
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ENDPOINT = {
    'pubmed': 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',
    'ctgov': 'https://clinicaltrials.gov/api/v2/studies',
    'epmc': 'https://www.ebi.ac.uk/europepmc/webservices/rest/search',
}
FIELDS = ('NCTId,BriefTitle,OfficialTitle,StudyType,Phase,OverallStatus,Condition,InterventionName,'
          'InterventionOtherName,EnrollmentCount,EnrollmentType,StartDate,CompletionDate,'
          'StudyFirstPostDate,LastUpdatePostDate,LeadSponsorName,LocationCountry,WhyStopped,'
          'ReferencePMID,ReferenceType,PrimaryOutcomeMeasure,PrimaryOutcomeTimeFrame,'
          'DesignAllocation,DesignInterventionModel,MinimumAge,MaximumAge,BriefSummary')


def fetch(folder, name, url):
    path = folder / (name + '.json.gz')
    if path.is_file():
        return json.loads(gzip.decompress(path.read_bytes()))
    for attempt in range(4):
        time.sleep(.55)
        try:
            with urlopen(Request(url, headers={'User-Agent': 'ReviewAtlas/1.0'}), timeout=75) as res:
                raw = res.read()
            result = json.loads(raw)
            if 'error' in result or 'ERROR' in result or 'error' in result.get('esearchresult', {}):
                raise ValueError(str(result)[:280])
            tmp = path.with_suffix('.tmp')
            tmp.write_bytes(gzip.compress(raw, compresslevel=4, mtime=0))
            tmp.replace(path)
            return result
        except (URLError, TimeoutError, ValueError, ConnectionError) as exc:
            if isinstance(exc, HTTPError) and exc.code in (400, 403, 404):
                raise ValueError(exc.read()[:320]) from exc
            if attempt == 3:
                raise
            print(name, str(exc)[:170], 'retry', attempt+1, flush=True)
            time.sleep(3 * 2**attempt)


def pubmed(folder, query):
    # PubMed ESearch caps a response at 9,999 IDs. Partition on entry date,
    # preserving publication dates and checking that no IDs are lost.
    def get(name, term):
        url = ENDPOINT['pubmed'] + '?' + urlencode(
            dict(db='pubmed', term=term, retmode='json', retmax=9999, tool='ReviewAtlas'))
        return fetch(folder, name, url)['esearchresult']

    base = get('all', query)
    total = int(base['count'])
    if total <= 9999:
        return total, base['idlist']
    data = []
    ranges = [(1000, 2019), (2020, 2022), (2023, 2024), (2025, 2025), (2026, 3000)]
    while ranges:
        a, b = ranges.pop(0)
        result = get(f'{a}-{b}', f'({query}) AND ({a}:{b}[edat])')
        if int(result['count']) > 9999:
            if a == b:
                raise ValueError(f'Partition {a} with finer date windows')
            mid = (a+b)//2
            ranges[:0] = [(a,mid), (mid+1,b)]
        else:
            data.extend(result['idlist'])
    return total, data


def paged(folder, platform, query):
    page = 1
    cursor = None
    ids = []
    while True:
        if platform == 'ctgov':
            params = {'query.term': query, 'countTotal': 'true', 'fields': FIELDS, 'pageSize': 250}
            if cursor:
                params['pageToken'] = cursor
        else:
            params = dict(query=query, format='json', resultType='lite', pageSize=1000,
                          cursorMark=cursor or '*')
        data = fetch(folder, f'page-{page:04}', ENDPOINT[platform]+'?'+urlencode(params))
        if platform == 'ctgov':
            n = data.get('totalCount')  # ClinicalTrials.gov returns the count on the first page only.
            rows = [v['protocolSection']['identificationModule']['nctId'] for v in data['studies']]
            nxt = data.get('nextPageToken')
        else:
            n = data['hitCount']
            rows = [f"{x['source']}:{x['id']}" for x in data['resultList']['result']]
            nxt = data.get('nextCursorMark')
        if page == 1:
            total = n
        ids.extend(rows)
        if not nxt or nxt == cursor or not rows or len(ids) >= total:
            return total, ids
        page += 1
        cursor = nxt


def run(root, platforms):
    strategy = json.loads(Path(__file__).with_name('strategy.json').read_text())
    for platform in platforms:
        for idx, query in enumerate(strategy[platform], 1):
            key = platform + '-' + str(idx)
            folder = root / key
            folder.mkdir(parents=True, exist_ok=True)
            spec = folder / 'query.txt'
            if spec.exists() and spec.read_text() != query:
                raise ValueError('Use a new destination after a strategy change')
            spec.write_text(query)
            count, ids = (pubmed(folder, query) if platform == 'pubmed'
                          else paged(folder, platform, query))
            print(key, count, len(ids), len(set(ids)), flush=True)
            (folder / 'manifest.json').write_text(json.dumps(dict(
                platform=platform, search=key, query=query, url=ENDPOINT[platform],
                date=dt.datetime.now(dt.timezone.utc).date().isoformat(),
                reported=count, exported=len(ids), unique=len(set(ids)), ids=ids)))
            if len(set(ids)) != count:
                print('Check snapshot drift', key, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    parser.add_argument('platforms', choices=ENDPOINT, nargs='+')
    args = parser.parse_args()
    run(args.destination, args.platforms)
