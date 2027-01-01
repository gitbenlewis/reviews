"""Verify local assembly, offline downloads, printed destinations and extracted scripts."""
import base64
import csv
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build


def csv_rows(blob):
    return list(csv.DictReader(io.StringIO(blob.decode('utf-8'), newline='')))


def normalized(s):
    return ' '.join(s.replace('*', '').split())


class Delivery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.load()
        cls.files = build.build()
        html = cls.files['index.html'].decode()
        cls.reader = json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',
                                         html, re.S).group(1))
        cls.downloads = {k: base64.b64decode(v, validate=True) for k, v in cls.reader['files'].items()}

    def test_checked_in_outputs_and_embedded_tables(self):
        for name, blob in self.files.items():
            self.assertEqual(blob, (ROOT/name).read_bytes(), name)
        for key, rows in self.data.items():
            self.assertEqual(rows, self.reader[key])
            exported = csv_rows(self.downloads[key+'.csv'])
            self.assertEqual(exported, [{k: str(v) for k, v in r.items()} for r in rows], key)
        artifacts = {Path(k).name: v for k, v in self.files.items() if k.startswith('output/')}
        self.assertEqual(set(self.downloads), set(artifacts) | {k+'.csv' for k in self.data})
        for name, content in artifacts.items():
            self.assertEqual(self.downloads[name], content)
        html = self.files['index.html'].decode()
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/SGC-Atlas/">'
        self.assertEqual(html.count(canonical), 1)
        self.assertNotRegex(html.replace(canonical, ''), r'<(?:script|img|iframe)\b[^>]*\bsrc=|<link\b')
        self.assertNotRegex(html, r'agent_files|\.PLAN\.md|/Users/|/private/var/')
        self.assertIn('id="view"', html)

    def test_clean_rebuild_ignores_private_and_unrelated_inputs(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            selected = ['build.py', 'build_guide.py', 'illustration.py', 'chapter.json', 'data/dictionary.md',
                        'src/index.html', 'src/anatomy.svg', 'src/style.css', 'examples/README.md']
            selected.extend(f'data/{name}.json' for name in build.TABLES)
            selected.extend(f'src/{name}.js' for name in build.SCRIPTS)
            for key in ['common', *(r['id'] for r in self.data['exercises'])]:
                selected.extend([f'examples/{key}.py', f'examples/{key}.R'])
            selected.extend('examples/'+name for name in (*build.atlas_examples.NATIVE, 'reader.json'))
            for module in ('atlas_examples.py', 'atlas_examples.js'):
                shutil.copyfile(ROOT.parent/'scripts'/module, root/module)
            for name in selected:
                (root/name).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT/name, root/name)
            for name in ('agent_files/plans/private-sentinel.PLAN.md', 'src/note.js', 'data/local.json',
                         'examples/scratch.py', 'examples/data/private.csv'):
                (root/name).parent.mkdir(parents=True, exist_ok=True)
                (root/name).write_text('PRIVATE_REBUILD_SENTINEL', encoding='utf-8')
            subprocess.run([sys.executable, '-B', 'build.py'], cwd=root, capture_output=True, check=True)
            for name, content in self.files.items():
                self.assertEqual((root/name).read_bytes(), content, name)

    def test_evidence_archive_members_and_references(self):
        with zipfile.ZipFile(io.BytesIO(self.downloads['SGC-evidence.zip'])) as z, tempfile.TemporaryDirectory() as td:
            expected = {k+'.csv' for k in self.data} | {'dictionary.md', 'REFERENCES.md'}
            self.assertCountEqual(z.namelist(), expected)
            self.assertIsNone(z.testzip())
            z.extractall(td)
            for name in self.data:
                csv_name = name+'.csv'
                self.assertEqual((Path(td)/csv_name).read_bytes(), self.downloads[csv_name])
            self.assertEqual(z.read('dictionary.md'), (ROOT/'data/dictionary.md').read_bytes())
            refs = z.read('REFERENCES.md').decode()
            for number, r in enumerate(self.data['sources'], 1):
                self.assertIn(f"{number}. {r['author']} ({r['year']})", refs)
                self.assertIn(r['url'], refs)

    def test_extracted_examples_match_both_languages(self):
        self.assertTrue(shutil.which('Rscript'), 'Base R is required to verify the paired examples')
        with zipfile.ZipFile(io.BytesIO(self.downloads['SGC-examples.zip'])) as z, tempfile.TemporaryDirectory() as td:
            tasks = self.data['exercises']
            inputs = {'exercises', 'sources'} | {s for r in tasks for s in r['inputs'].split()}
            scripts = {k+ext for k in ['common', *(r['id'] for r in tasks)] for ext in ('.py', '.R')}
            self.assertCountEqual(z.namelist(), scripts | set(build.atlas_examples.NATIVE) | {'README.md', 'data/dictionary.md'}
                                  | {f'data/{n}.csv' for n in inputs})
            self.assertIsNone(z.testzip())
            z.extractall(td)
            for name in inputs:
                self.assertEqual(z.read('data/'+name+'.csv'), self.downloads[name+'.csv'])
            for task in csv_rows(z.read('data/exercises.csv')):
                for executable, ext in (([sys.executable, '-B'], '.py'), (['Rscript','--vanilla'], '.R')):
                    script = task['id']+ext
                    with self.subTest(script=script):
                        result = subprocess.run([*executable, script], cwd=td, capture_output=True,
                                                text=True, timeout=30)
                        self.assertEqual(result.returncode, 0, result.stderr)
                        self.assertEqual(result.stderr, '')
                        self.assertEqual(result.stdout.strip(), task['expected'])
                        self.assertIn(task['origin'], z.read(script).decode().splitlines()[0])

    def test_guide_content_and_destinations(self):
        reader = PdfReader(io.BytesIO(self.downloads['SGC-reference-guide.pdf']), strict=True)
        pages = {page.indirect_reference.idnum: normalized(page.extract_text()) for page in reader.pages}
        text = ' '.join(pages.values())
        external, internal = set(), set()
        for page in reader.pages:
            self.assertTrue(pages[page.indirect_reference.idnum])
            for link in page.get('/Annots', []):
                obj = link.get_object()
                x1, y1, x2, y2 = obj['/Rect']
                self.assertTrue(0 < x1 < x2 <= page.mediabox.width and 0 < y1 < y2 <= page.mediabox.height)
                if '/A' in obj:
                    external.add(obj['/A']['/URI'])
                else:
                    target = obj['/Dest'][0].idnum
                    self.assertIn(target, pages)
                    internal.add(target)
        self.assertEqual(external, {r['url'] for r in self.data['sources']} | {'https://gitbenlewis.github.io/reviews/'})
        for group, key in [('chapters','title'),('chapters','example'),('studies','name'),
                           ('cases','name'),('steps','explain'),('histology','name'),('exercises','expected'),
                           ('sources','title'),('terms','term')]:
            for r in self.data[group]:
                self.assertIn(normalized(r[key]), text, r['id'])
        for ch in self.data['chapters']:
            self.assertTrue(any(ch['id']+' /' in pages[i] and normalized(ch['title']) in pages[i]
                                for i in internal), ch['id'])
