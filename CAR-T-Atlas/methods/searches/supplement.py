"""Supplement the database union with public dissertation metadata, EudraCT and citation chains."""

from html import unescape
from pathlib import Path
import json
import re
import sys
import time
import urllib.request as http
from urllib.parse import urlencode
from retrieve import fetch

LEGACY = "https://www.clinicaltrialsregister.eu/ctr-search/search"
DISS = "https://api.openalex.org/works"
CITE = "https://www.ebi.ac.uk/europepmc/webservices/rest/MED/"
DIS_FILTER = 'title.search:"chimeric antigen receptor"|"CAR-T",type:dissertation'
PAPERS = ['29385370','34891224','34904798','36542826','36762851','40460847','41501497','34642489','34312556','40617243','39946666','42393377']


def legacy(folder, term):
    page = 1
    data = []
    while True:
        p = folder/f'page-{page}.html'
        if not p.exists():
            time.sleep(.9)
            url = LEGACY + '?' + urlencode(dict(query=term, page=page))
            with http.urlopen(url, timeout=45) as r:
                p.write_bytes(r.read())
        raw = p.read_text()
        plain = ' '.join(unescape(re.sub('<[^>]*>', ' ', raw)).split())
        pattern = re.search(r'([\d,]+) result\(s\) found.*?Displaying page (\d+) of (\d+)',plain)
        if not pattern:
            raise ValueError(plain[plain.find('result(s) found')-30:plain.find('result(s) found')+120])
        n = int(pattern[1].replace(',',''))
        data += re.findall(r'EudraCT Number:\s*(\d{4}-\d{6}-\d{2})', plain)
        if page == int(pattern[3]):
            return n, data
        page += 1


def dissertations(folder):
    page = 1
    ids = []
    while True:
        q = dict(filter=DIS_FILTER,per_page=100,select='id,doi,title,publication_year',page=page)
        x = fetch(folder,f'page-{page}',DISS+'?'+urlencode(q))
        ids.extend(r['id'].split('/')[-1] for r in x['results'])
        if len(ids) >= x['meta']['count'] or not x['results']:
            return x['meta']['count'], ids
        page += 1


def citations(folder, pmid, kind):
    page = 1
    result = []
    while True:
        url = CITE+pmid+'/'+kind+'?'+urlencode(dict(pageSize=1000,page=page,format='json'))
        x = fetch(folder, f'page-{page}', url)
        label = kind[:-1]
        items = x.get(label+'List',{}).get(label,[])
        for idx,r in enumerate(items):
            if r.get('id') and r.get('source'):
                result.append(r['source']+':'+str(r['id']))
            else:
                result.append('UNRESOLVED:'+pmid+'-'+kind+'-'+str(page)+'-'+str(idx))
        if len(result) >= x['hitCount'] or not items:
            return x['hitCount'], result
        page += 1


def run(dest):
    for tag, platform, terms, url in [
        ('euctr-1','euctr','car-t',LEGACY),('euctr-2','euctr','"chimeric antigen receptor"',LEGACY),
        ('theses-1','openalex',DIS_FILTER,DISS),
        *((kind+'-'+pmid,kind,pmid,CITE+pmid+'/'+kind) for pmid in PAPERS
          for kind in ('references','citations'))]:
        folder = dest/tag
        folder.mkdir(exist_ok=True,parents=True)
        out = folder/'manifest.json'
        if out.exists():
            continue
        try:
            if platform=='euctr':
                n, ids = legacy(folder,terms)
            elif platform=='openalex':
                n,ids = dissertations(folder)
            else:
                n,ids = citations(folder,terms,platform)
            print(tag, n,len(ids),len(set(ids)),flush=True)
            out.write_text(json.dumps(dict(platform=platform,search=tag,query=terms,url=url,
                date=time.strftime('%Y-%m-%d',time.gmtime()),reported=n,exported=len(ids),
                unique=len(set(ids)),ids=ids)))
        except (ValueError,OSError,KeyError) as exc:
            print(tag,str(exc)[:150],flush=True)


if __name__=='__main__':
    run(Path(sys.argv[1]))
