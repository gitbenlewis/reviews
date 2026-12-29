"""Assemble the self-contained atlas from the reviewed inputs, without network access."""
import argparse
import base64
import csv
import io
import json
import zipfile
from datetime import date
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

from illustration import lung_svg
from build_guide import guide

ROOT = Path(__file__).resolve().parent
INPUTS = ('sources', 'cohorts', 'teaching', 'biology', 'clinical', 'context', 'drugs', 'models', 'targets', 'exercises')
SCRIPTS = ('app', 'views', 'labs', 'structure', 'router')


def load():
    data = {}
    for name in INPUTS:
        for key, rows in json.loads((ROOT / 'data' / f'{name}.json').read_text(encoding='utf8')).items():
            if key in data:
                raise ValueError(f'Duplicate table {key}')
            data[key] = rows
    return data


def table(rows):
    output = io.StringIO()
    writer = csv.DictWriter(output, rows[0].keys(), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return output.getvalue().encode('utf8')


def render(data, files, inputs, coords):
    src = ROOT / 'src'
    page = (src / 'index.html').read_text(encoding='utf8')
    script = '\n'.join((src / f'{name}.js').read_text(encoding='utf8') for name in SCRIPTS)
    mime = {'.csv': 'text/csv', '.zip': 'application/zip', '.pdf': 'application/pdf'}
    payload = dict(data, **inputs, coordinates=coords, lung=lung_svg(), files={
        Path(path).name: {'type': mime[Path(path).suffix], 'bytes': base64.b64encode(content).decode('ascii')}
        for path, content in files.items() if path.startswith('output/') and Path(path).suffix in mime
    })
    encoded = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    return (page.replace('/*STYLE*/', (src / 'style.css').read_text(encoding='utf8'))
            .replace('/*SCRIPT*/', script).replace('/*DATA*/', encoded)).encode('utf8')


def validate(data):
    ids = {key: {r['id'] for r in rows} for key, rows in data.items()}
    for key, rows in data.items():
        if len(ids[key]) != len(rows) or '' in ids[key]:
            raise ValueError(f'Duplicate or empty key in {key}')
        for row in rows:
            if set(row) != set(rows[0]) or None in row.values():
                raise ValueError(f'Inconsistent fields in {key}: {row["id"]}')
            refs = row.get('sources', '').split()
            if key not in ('sources', 'registries') and (not refs or set(refs) - ids['sources']):
                raise ValueError(f'Unresolved source in {key}: {row["id"]}')
    for row in data['sources']:
        if not row['locator'].strip() or not row['url'].startswith('https://'):
            raise ValueError(f'Incomplete source {row["id"]}')
    for name, col, target in [
        ('trials', 'registry', 'registries'), ('burden', 'trial', 'trials'),
        ('actions', 'trial', 'trials'), ('drugs', 'reports', 'trials'),
        ('targets', 'trial', 'trials'), ('targets', 'chapter', 'chapters'),
        ('questions', 'chapter', 'chapters'), ('steps', 'route', 'cases'),
        ('contacts', 'pdb', 'models')
    ]:
        for row in data[name]:
            if set(row[col].split()) - ids[target]:
                raise ValueError(f'Unknown {col} in {name}: {row["id"]}')
    for row in data['chapters']:
        qs = [q for q in data['questions'] if q['chapter'] == row['id']]
        if len(qs) < 2 or any(q['right'] == q['wrong'] or not q['why'] for q in qs):
            raise ValueError(f'Incomplete question pair for chapter {row["id"]}')
    for row in data['landscape']:
        n, p = row['positive'], row['reported_percent']
        if (n == '') == (p == '') or (n != '' and not 0 <= n <= row['cohort_size']) or (p != '' and not 0 <= p <= 100):
            raise ValueError(f'Invalid landscape measurement {row["id"]}')
    counts = [r['count'] for r in data['flow']]
    if min(counts) < 0 or counts != sorted(counts, reverse=True):
        raise ValueError('Sample counts must be nested')
    for r in data['landmark']:
        if not 0 <= r['numerator'] <= r['denominator'] or not r['denominator']:
            raise ValueError('Invalid landmark fraction')
    analyses = set()
    for t in data['trials']:
        date.fromisoformat(t['cutoff'])
        key = t['registry'], t['endpoint'], t['cutoff'], t['eligibility']
        if key in analyses:
            raise ValueError('Duplicate report population and endpoint')
        analyses.add(key)
        single = t['control'] in ('Single arm', 'Pooled single arms')
        if not t['registry'] or t['n1'] <= 0 or single != (t['n2'] == '') or (not single and t['n2'] <= 0):
            raise ValueError(f'Inconsistent analysis population {t["id"]}')


def bibliography(data):
    lines = ['# Non-small cell lung cancer · evidence directory', '',
             'Selected evidence reviewed on 28 December 2026. Source numbers follow the offline reader. '
             'Registry identifiers and posted dates appear in registries.csv. The original documents require a connection.', '',
             '## Sources', '']
    for n, s in enumerate(data['sources'], 1):
        lines.append(f"{n}. `{s['id']}` · {s['author']} [{s['title']}]({s['url']}). "
                     f"{s['venue']} · {s['year']}. {s['locator']}.")
    lines.extend(['', '## Trial registries', ''])
    for r in data['registries']:
        lines.append(f"- [{r['id']}]({r['url']}) · {r['study']}, {r['phase']}. Last update posted {r['updated']}.")
    return ('\n'.join(lines) + '\n').encode('utf8')


def archive(contents):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as zf:
        for name, content in sorted(contents.items()):
            info = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zf.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def build():
    data = load()
    validate(data)
    tables = {name + '.csv': table(rows) for name, rows in data.items()}
    files = {'output/data/' + k: v for k, v in tables.items()}
    files['REFERENCES.md'] = bibliography(data)
    evidence = dict(tables)
    evidence['README.md'] = (ROOT / 'data/dictionary.md').read_bytes()
    evidence['REFERENCES.md'] = files['REFERENCES.md']
    files['output/data/NSCLC-evidence.zip'] = archive(evidence)
    examples = {k: (ROOT / 'examples' / k).read_bytes() for k in (
        'README.md', 'solve.py', 'solve.R', 'observations.csv', 'profiles.csv', 'expected.csv')}
    for name in ('flow.csv', 'landscape.csv', 'sources.csv', 'exercises.csv'):
        files['examples/' + name] = tables[name]
        examples[name] = tables[name]
    examples.update(atlas_examples.files(ROOT))
    files['output/data/NSCLC-examples.zip'] = archive(examples)
    inputs = {}
    for name in ('profiles', 'observations', 'expected'):
        with (ROOT / 'examples' / f'{name}.csv').open(encoding='utf8') as stream:
            inputs[name] = list(csv.DictReader(stream))
    coords = {m['id']: json.loads((ROOT / 'data/structures' / (m['id'] + '.json')).read_text())
              for m in data['models']}
    files['output/pdf/NSCLC-reference-guide.pdf'] = guide(data, coords, inputs['observations'])
    files['index.html'] = atlas_examples.embed(render(data, files, inputs, coords), ROOT)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='compare outputs in memory, without writing')
    args = parser.parse_args()
    files = build()
    changed = []
    for name, content in files.items():
        path = ROOT / name
        if args.check:
            if not path.is_file() or path.read_bytes() != content:
                changed.append(name)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
    if changed:
        raise SystemExit('Missing or stale outputs: ' + ', '.join(changed))
    print('Verified' if args.check else 'Generated', len(files), 'atlas files')


if __name__ == '__main__':
    main()
