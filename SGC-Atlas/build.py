"""Assemble the offline reader, data exports and reproducible downloads."""
import argparse
import base64
import csv
import io
import json
from pathlib import Path
import zipfile

from illustration import plate
from build_guide import guide

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
TABLES = ('sources', 'cohorts', 'teaching', 'histology', 'biology', 'clinical', 'drugs', 'cases', 'exercises')
SCRIPTS = ('app', 'labs', 'reader', 'evidence', 'practice', 'finder', 'routes')


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def load():
    data = {}
    for file in TABLES:
        for table, rows in json.loads(read(f'data/{file}.json')).items():
            if table in data or not rows:
                raise ValueError(f'Duplicate or empty table {table}')
            data[table] = rows
    validate(data)
    return data


def validate(data):
    by_id = {name: {r['id']: r for r in rows} for name, rows in data.items()}
    optional = {'sources': {'update', 'doi', 'pmid'}, 'cohorts': {'parent'}}
    for name, records in data.items():
        if len(by_id[name]) != len(records):
            raise ValueError(f'Duplicate ID in {name}')
        for r in records:
            key = name + '/' + r['id']
            if r.keys() != records[0].keys() or any(
                    v is None or (v == '' and k not in optional.get(name, ())) for k, v in r.items()):
                raise ValueError(f'Incomplete record {key}')
            if set(r.get('sources', '').split()) - by_id['sources'].keys():
                raise ValueError(f'Unresolved citation in {key}')
            for field, target in [('chapter', 'chapters'), ('related', 'chapters'),
                                  ('caseId', 'cases'), ('update', 'sources')]:
                if r.get(field) and r[field] not in by_id[target]:
                    raise ValueError(f'Invalid {field} in {key}')
            if 'answer' in r and (r['answer'] not in ('a', 'b') or r['a'] == r['b']):
                raise ValueError(f'Invalid choices in {key}')
    for c in data['cohorts']:
        if not isinstance(c['value'], int) or c['value'] < 0:
            raise ValueError(f"Invalid count {c['id']}")
        if c['parent']:
            parent = by_id['cohorts'][c['parent']]
            if (c['value'] > parent['value'] or c['unit'] != parent['unit']
                    or c['group'] != parent['group']):
                raise ValueError(f"Invalid subset {c['id']}")
    for study in data['studies']:
        for ident in study['registry'].split():
            if ident.startswith('NCT') and ident not in by_id['registries']:
                raise ValueError(f'Unknown registry {ident}')
    for case in data['cases']:
        steps = [s for s in data['steps'] if s['caseId'] == case['id']]
        if not steps or any(r['step'] != i or r['origin'] != case['origin']
                            for i, r in enumerate(steps, 1)):
            raise ValueError(f"Invalid case sequence {case['id']}")
    for ex in data['exercises']:
        if set(ex['inputs'].split()) - data.keys():
            raise ValueError(f"Unknown exercise input for {ex['id']}")


def csv_bytes(rows):
    out = io.StringIO(newline='')
    writer = csv.DictWriter(out, fieldnames=rows[0].keys(), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue().encode('utf-8')


def archive(members):
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as z:
        for name, content in sorted(members.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return out.getvalue()


def references(sources):
    result = ['# Salivary gland cancer · Sources', '',
              'Selected evidence reviewed 28 December 2026. Numbers match the reader and the printed guide.', '']
    numbers = {r['id']: i for i, r in enumerate(sources, 1)}
    for n, r in enumerate(sources, 1):
        correction = f" See correction [{numbers[r['update']]}]." if r['update'] else ''
        result += [f"{n}. {r['author']} ({r['year']}). [{r['title']}]({r['url']}). "
                   f"{r['venue']}. {r['locator']}{correction}"]
    return ('\n'.join(result)+'\n').encode('utf-8')


def render(data, files):
    src = read('src/index.html')
    scripts = '\n'.join(read(f'src/{name}.js') for name in SCRIPTS)
    downloads = {Path(name).name: base64.b64encode(blob).decode('ascii')
                 for name, blob in files.items() if name.endswith(('.pdf', '.zip')) or ('/' not in name and name.endswith('.csv'))}
    payload = dict(data, plate=plate(), files=downloads)
    encoded = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    draft = json.loads(read('chapter.json'))['status'] == 'draft'
    return (src.replace('/*EDITION*/', ('Draft · ' if draft else '')+'28 Dec 2026')
            .replace('/*STYLE*/', read('src/style.css'))
            .replace('/*SCRIPT*/', scripts).replace('/*DATA*/', encoded)).encode('utf-8')


def build():
    data = load()
    files = {'REFERENCES.md': references(data['sources'])}
    tables = {name+'.csv': csv_bytes(rows) for name, rows in data.items()}
    dictionary = read('data/dictionary.md').encode()
    files['output/data/SGC-evidence.zip'] = archive({**tables, **files, 'dictionary.md': dictionary})
    inputs = {'exercises', 'sources'} | {name for ex in data['exercises'] for name in ex['inputs'].split()}
    examples = {f'data/{name}.csv': tables[name+'.csv'] for name in sorted(inputs)}
    examples['data/dictionary.md'] = dictionary
    files.update({'examples/'+name: blob for name, blob in examples.items()})
    scripts = ['README.md'] + [key + ext for key in ['common', *(r['id'] for r in data['exercises'])]
                               for ext in ('.py', '.R')]
    examples.update({name: read('examples/'+name).encode() for name in scripts})
    examples.update(atlas_examples.files(ROOT))
    files['output/data/SGC-examples.zip'] = archive(examples)
    files['output/pdf/SGC-reference-guide.pdf'] = guide(data)
    files['index.html'] = atlas_examples.embed(render(data, {**files, **tables}), ROOT)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    files = build()
    for name, content in files.items():
        target = ROOT / name
        if args.check:
            if not target.is_file() or target.read_bytes() != content:
                raise SystemExit(f'Rebuild {name}')
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        print('Verified' if args.check else 'Built', name, len(content), 'bytes')


if __name__ == '__main__':
    main()
