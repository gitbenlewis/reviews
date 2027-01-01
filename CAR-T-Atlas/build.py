"""Build the offline reader and release tables from retained public source files."""

import argparse
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import zipfile

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

from analysis.derive import ROOT, exports, load, merge, read

GUIDE = 'output/pdf/CAR-T-reference-guide.pdf'
EVIDENCE = 'output/data/CAR-T-evidence.zip'
EXAMPLES = 'output/data/CAR-T-examples.zip'
COVER = ROOT.parent/'assets/covers/car-t-receptor.webp'


def zip_bytes(files):
    data = BytesIO()
    files = dict(files)
    files['SHA256SUMS.txt']=''.join(sha256(b).hexdigest()+'  '+k+'\n' for k,b in sorted(files.items())).encode()
    with zipfile.ZipFile(data,'w') as archive:
        for name,raw in sorted(files.items()):
            info=zipfile.ZipInfo(name,(2026,12,29,0,0,0))
            info.create_system=3
            info.external_attr=0o100644<<16
            archive.writestr(info,raw,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    return data.getvalue()


def collect(directory,extensions):
    start=ROOT/directory
    return {p.relative_to(ROOT).as_posix():p.read_bytes() for p in sorted(start.rglob('*'))
            if p.is_file() and p.suffix in extensions and not p.is_symlink()
            and not any(s.startswith('.') or s=='agent_files' for s in p.relative_to(ROOT).parts)}


def encoded(b):
    return base64.b64encode(b).decode('ascii')


def prepare():
    a=merge()
    generated=exports(a)
    methods=collect('methods',{'.csv','.json','.md','.py'})
    data=collect('data',{'.md','.csv','.json'})
    analysis=collect('analysis',{'.py','.md'})
    package={**methods,**data,**analysis,**generated,'README.md':b'# CAR-T therapy review archive\n\nBenjamin Lewis | [Scientific reviews](https://gitbenlewis.github.io/reviews/) | [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology) | Evidence through 29 Dec 2026\n\nInterim systematic review with incomplete eligibility assessment and appraisal. Start with the [findings](methods/results.md), [selection flow](methods/flow.md), [methods](methods/report.md), [source readings](REFERENCES.md) and [data dictionary](data/dictionary.md).\n\nVerify the files against SHA256SUMS.txt before rebuilding. Run `python3 -B analysis/derive.py` in the extracted archive with Python 3.10 or later. This uses the included inputs offline. See the [search replay instructions](methods/searches/README.md) for separate network retrieval.\n'}
    generated[EVIDENCE]=zip_bytes(package)
    practice=('features','flow','km','remission','reports','surveys')
    snippets=atlas_examples.files(ROOT,extra=('README.md','analysis.py','analysis.R','expected.tsv',
                                            *(f'data/{name}.csv' for name in practice)))
    snippets['sources.csv']=generated['data/sources.csv']
    generated[EXAMPLES]=zip_bytes(snippets)
    registry=read('registry')
    a['registry']=[list(row.values()) for row in registry]
    a['registryFields']=list(registry[0])
    a['glossary']=load('glossary')
    a['lessonData']={name:read_example(ROOT/'examples/data'/f'{name}.csv') for name in practice}
    a['downloads']={k:{'file':p,'size':len(generated[p]),'hash':sha256(generated[p]).hexdigest()}
                    for k,p in [('examples',EXAMPLES),('evidence',EVIDENCE)]}
    a['guide']=GUIDE
    del a['sourcesByID']
    content=json.dumps(a,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e')
    def src(name):
        return (ROOT/'src'/name).read_text(encoding='utf-8')
    scripts='\n'.join(src(script+'.js') for script in ['art','labs','coverage','reader'])
    html=src('shell.html')
    for k,v in [('CSS',src('atlas.css')),('COVER','data:image/webp;base64,'+encoded(COVER.read_bytes())),
                ('SCRIPT',scripts),('ATLAS',content),('EVIDENCE',encoded(generated[EVIDENCE])),
                ('EXAMPLES',encoded(generated[EXAMPLES]))]:
        token='@@'+k+'@@'
        if token not in html:
            raise ValueError('Missing template slot '+k)
        html=html.replace(token,v)
    generated['index.html']=atlas_examples.embed(html,ROOT).encode()
    return generated


def read_example(path):
    import csv
    with path.open(encoding='utf-8',newline='') as stream:
        return list(csv.DictReader(stream))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    check=parser.parse_args().check
    outputs=prepare()
    outdated=[]
    for name,raw in outputs.items():
        path=ROOT/name
        if not path.is_file() or path.read_bytes()!=raw:
            if check:
                outdated.append(name)
            else:
                path.parent.mkdir(exist_ok=True,parents=True)
                path.write_bytes(raw)
    if outdated:
        raise SystemExit('Outdated artifacts: '+', '.join(outdated))
    print('Checked' if check else 'Built',len(outputs),'files, including',len(outputs['index.html']),'reader bytes.')
