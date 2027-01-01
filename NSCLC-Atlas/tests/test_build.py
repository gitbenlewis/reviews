"""Offline release integrity, cross-format references and worked examples."""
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
from zipfile import ZipFile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import build, load, validate, atlas_examples


class DeliveryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = load()
        cls.files = build()
        cls.html = cls.files['index.html'].decode()
        cls.payload = json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>', cls.html, re.S)[1])

    def test_published_bytes(self):
        for path, content in self.files.items():
            self.assertEqual((ROOT / path).read_bytes(), content, path)

    def test_data_links(self):
        validate(self.data)
        for key,rows in self.data.items():
            self.assertEqual(self.payload[key], rows)
            exported = list(csv.DictReader(io.StringIO(self.files[f'output/data/{key}.csv'].decode())))
            self.assertEqual(exported, [{k: str(v) for k, v in row.items()} for row in rows])

    def test_followup_sources_distinguish_all_patients_from_censored_patients(self):
        trials = {row['id']: row for row in self.payload['trials']}
        for key in ('laura', 'fla'):
            self.assertIn('all patients', trials[key]['followup'])
            self.assertIn('tagEMA', trials[key]['sources'].split())
        self.assertIn('censored patients', trials['flaos']['followup'])
        self.assertIn('tagOS', trials['flaos']['sources'].split())

    def test_broken_source_links(self):
        for field, value in [('locator', ''),('url', 'file:///example')]:
            data = load()
            data['sources'][0][field] = value
            with self.assertRaisesRegex(ValueError, 'Incomplete source'):
                validate(data)
        data = load()
        data['chapters'][0]['sources'] = 'lost'
        with self.assertRaisesRegex(ValueError, 'Unresolved source'):
            validate(data)

    def test_duplicate_id(self):
        data = load()
        data['chapters'][1]['id'] = data['chapters'][0]['id']
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            validate(data)

    def test_embedded_files(self):
        embedded = self.payload['files']
        self.assertEqual(set(embedded), {Path(p).name for p in self.files if p.startswith('output/')})
        for p, content in self.files.items():
            if p.startswith('output/'):
                self.assertEqual(base64.b64decode(embedded[Path(p).name]['bytes'], validate=True), content, p)

    def test_no_working_files(self):
        for name, data in self.files.items():
            for token in (b'agent_files/', b'.PLAN.md', b'/Users/', b'/private/tmp/', b'file:///'):
                self.assertNotIn(token, data, name)
        for kind in ['evidence','examples']:
            with ZipFile(io.BytesIO(self.files[f'output/data/NSCLC-{kind}.zip'])) as z:
                self.assertIsNone(z.testzip())
                expected = ({k+'.csv' for k in self.data}|{'README.md','REFERENCES.md'} if kind=='evidence'
                            else {'solve.py','solve.R','README.md','profiles.csv','observations.csv','expected.csv',
                                  'flow.csv','landscape.csv','sources.csv','exercises.csv'} | set(atlas_examples.NATIVE))
                self.assertEqual(set(z.namelist()), expected)
                for name in expected:
                    path = (ROOT/'examples'/name if kind=='examples' else ROOT/'data/dictionary.md'
                            if name=='README.md' else ROOT/name if name=='REFERENCES.md' else ROOT/'output/data'/name)
                    self.assertEqual(z.read(name), path.read_bytes())

    def test_guide(self):
        pdf = PdfReader(io.BytesIO(self.files['output/pdf/NSCLC-reference-guide.pdf']))
        self.assertEqual(len(pdf.outline),len(pdf.pages))
        targets = {p.indirect_reference.idnum: n for n,p in enumerate(pdf.pages)}
        links=[]
        texts=[]
        for n,page in enumerate(pdf.pages):
            self.assertEqual(pdf.get_destination_page_number(pdf.outline[n]), n)
            body=page.extract_text()
            texts.append(body)
            self.assertNotIn('\ufffd',body)
            self.assertNotIn('/Users/',body)
            for ann in page.get('/Annots', []):
                item=ann.get_object()
                if '/Dest' in item:
                    self.assertIn(item['/Dest'][0].idnum,targets)
                else:
                    links.append(item['/A']['/URI'])
        registries={r['id']:r['url'] for r in self.data['registries']}
        study_links=[registries[key] for t in self.data['trials'] for key in t['registry'].split()]
        self.assertEqual(pdf.metadata.author, 'Benjamin Lewis')
        self.assertIn('36 findings in 254 attempts', texts[0])
        self.assertEqual(links, ['https://gitbenlewis.github.io/reviews/'] + study_links + [r['url'] for r in self.data['sources']])
        self.assertTrue(any('14.2%' in t and '15.5%' in t for t in texts))
        for chapter in self.data['chapters']:
            self.assertIn('CHAPTER '+chapter['id']+'   /', '\n'.join(texts))

    def run_examples(self, command):
        with tempfile.TemporaryDirectory() as out:
            with ZipFile(io.BytesIO(self.files['output/data/NSCLC-examples.zip'])) as z:
                z.extractall(out)
            expected = (Path(out)/'expected.csv').read_text().splitlines()
            actual = subprocess.check_output(command,cwd=out,text=True).splitlines()
            self.assertEqual(actual,expected)

    def test_python(self):
        self.run_examples([sys.executable,'-B','solve.py'])

    @unittest.skipUnless(shutil.which('Rscript'), 'Rscript missing from PATH')
    def test_r(self):
        self.run_examples(['Rscript','--vanilla','solve.R'])

    def test_empty_eligible_group(self):
        with tempfile.TemporaryDirectory() as out:
            with ZipFile(io.BytesIO(self.files['output/data/NSCLC-examples.zip'])) as z:
                z.extractall(out)
            flow=Path(out)/'flow.csv'
            with flow.open() as f:
                rows=list(csv.DictReader(f))
            for row in rows:
                if row['id'] in ('successful','positive'):
                    row['count']='0'
            with flow.open('w',newline='') as f:
                writer=csv.DictWriter(f,rows[0].keys())
                writer.writeheader()
                writer.writerows(rows)
            commands=[[sys.executable,'-B','solve.py']]
            if shutil.which('Rscript'):
                commands.append(['Rscript','--vanilla','solve.R'])
            for command in commands:
                output=subprocess.check_output(command,cwd=out,text=True).splitlines()
                self.assertIn('1,attempted,0.000000',output)
                self.assertIn('1,successful,NA',output)

    def test_clean_build_and_read_only_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            temp=Path(tmp)
            for module in ('atlas_examples.py', 'atlas_examples.js'):
                shutil.copyfile(ROOT.parent/'scripts'/module,temp/module)
            for name in ['build.py','build_guide.py','illustration.py']:
                shutil.copyfile(ROOT/name,temp/name)
            for name in ['data','src','examples']:
                shutil.copytree(ROOT/name,temp/name)
            for path in self.files:
                if path.startswith('examples/'):
                    (temp/path).unlink()
            (temp/'examples'/'private.PLAN.md').write_text('private-canary')
            (temp/'data'/'scratch.csv').write_text('private-canary')
            command=[sys.executable,'-B','build.py']
            subprocess.run(command,cwd=temp,capture_output=True,check=True)
            for name,data in self.files.items():
                self.assertEqual((temp/name).read_bytes(),data,name)
            (temp/'index.html').write_text('edited')
            (temp/'output/data/trials.csv').unlink()
            result=subprocess.run(command+['--check'],cwd=temp,capture_output=True,text=True)
            self.assertNotEqual(result.returncode,0)
            self.assertIn('trials.csv',result.stderr)
            self.assertIn('index.html',result.stderr)
            self.assertFalse((temp/'output/data/trials.csv').exists())
            self.assertEqual((temp/'index.html').read_text(),'edited')


if __name__=='__main__':
    unittest.main()
