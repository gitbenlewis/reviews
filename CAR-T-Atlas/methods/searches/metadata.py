"""Cache MEDLINE records for internal title and abstract screening, at most two requests per second."""

import gzip
import json
from pathlib import Path
import sys
import time
import urllib.parse as up
import urllib.request as req
import xml.etree.ElementTree as ET

SERVICE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"


def batch(folder, keys):
    dest = folder / (keys[0] + '-' + keys[-1] + '.xml.gz')
    if dest.is_file():
        return
    args = dict(db='pubmed', retmode='xml', id=','.join(keys), tool='ReviewAtlas')
    for attempt in range(4):
        time.sleep(.8)
        try:
            with req.urlopen(SERVICE+'?'+up.urlencode(args), timeout=90) as res:
                raw = res.read()
            root = ET.fromstring(raw)
            found = {v.text for v in root.findall('./PubmedArticle/MedlineCitation/PMID')}
            found.update(v.text for v in root.findall('./PubmedBookArticle/BookDocument/PMID'))
            if len(found) != len(keys):
                print('Missing', sorted(set(keys)-found)[:12], flush=True)
                if not found:
                    raise ValueError('No metadata returned')
            temp = dest.with_suffix('.temp')
            temp.write_bytes(gzip.compress(raw, compresslevel=3, mtime=0))
            temp.replace(dest)
            return
        except (OSError, ValueError, ET.ParseError) as e:
            print(str(e)[:120], flush=True)
            if attempt == 3:
                raise
            time.sleep(3 * 2**attempt)


if __name__ == '__main__':
    root = Path(sys.argv[1])
    folder = root / 'metadata'
    folder.mkdir(exist_ok=True)
    cached = {node.findtext('.//PMID') for path in folder.glob('*.xml.gz')
              for node in ET.parse(gzip.open(path)).getroot()}
    wanted = {ident for p in root.glob('pubmed-*/manifest.json')
              for ident in json.loads(p.read_text())['ids']}
    if '--linked' in sys.argv[2:]:
        wanted.update(ident[4:] for p in root.glob('*/manifest.json')
                      for ident in json.loads(p.read_text())['ids']
                      if ident.startswith('MED:') and ident[4:].isdigit())
    ids = sorted(wanted - cached, key=int, reverse=True)
    for start in range(0,len(ids),180):
        batch(folder, ids[start:start+180])
        if start%3600 == 0:
            print(start, 'of', len(ids), flush=True)
