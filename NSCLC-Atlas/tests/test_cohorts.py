"""Scientific checks over the reported and teaching populations."""
import csv
import json
from collections import Counter
from math import dist
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import load, validate


class CohortTests(unittest.TestCase):
    def setUp(self):
        self.data = load()

    def test_assay_populations(self):
        n = {r['id']: r['count'] for r in self.data['flow']}
        self.assertEqual(n['negative'] - n['tissue'], 314)
        self.assertEqual(n['tissue'] - n['attempted'], 21)
        self.assertEqual(n['attempted'] - n['successful'], 22)
        self.assertEqual(n['successful'] - n['positive'], 196)
        self.assertEqual([round(100*n['positive']/n[i], 1) for i in ('attempted', 'successful')], [14.2, 15.5])

    def test_landmark_overlap(self):
        rows = {r['id']: (r['numerator'], r['denominator']) for r in self.data['landmark']}
        n = rows['eligible'][0]
        a, b = rows['detected'][0], rows['relapse'][0]
        c = rows['ppv'][0]
        self.assertEqual(rows['sensitivity'], (c, b))
        self.assertEqual(rows['ppv'], (c, a))
        self.assertEqual((c, a-c, b-c, n-a-b+c), (25, 2, 26, 55))

    def test_preserve_published_precision(self):
        egfr = [r for r in self.data['landscape'] if r['feature'] == 'EGFR']
        self.assertEqual({(r['positive'], r['reported_percent']) for r in egfr}, {(26, ''), ('', 14)})
        egfr[0]['reported_percent'] = 11
        with self.assertRaisesRegex(ValueError, 'landscape'):
            validate(self.data)

    def test_missing_is_not_negative(self):
        with (ROOT/'examples/profiles.csv').open() as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len({r['sample'] for r in rows}), len(rows))
        sq = [r for r in rows if r['histology'] == 'Squamous']
        self.assertTrue(sq and all(r['STK11'] == 'NA' for r in sq))
        self.assertTrue(all(r['EGFR'] == '0' for r in sq))
        joint = Counter(r['KRAS'] + r['TP53'] for r in rows if 'NA' not in (r['KRAS'], r['TP53']))
        self.assertEqual(joint, {'11': 2, '10': 1, '01': 6, '00': 3})

    def test_nested_and_distinct_reports(self):
        t = {r['id']: r for r in self.data['trials']}
        for a,b in [('fla','flaos'), ('kn','kn5'), ('cm','cmos')]:
            self.assertEqual(t[a]['registry'], t[b]['registry'])
            self.assertEqual((t[a]['n1'],t[a]['n2']), (t[b]['n1'],t[b]['n2']))
            self.assertLess(t[a]['cutoff'], t[b]['cutoff'])
        self.assertEqual(t['pac']['registry'], 'NCT02125461')
        self.assertEqual(t['alex']['n1']+t['alex']['n2'], 29)
        self.assertEqual(t['alexos']['n1']+t['alexos']['n2'], 303)
        t['nrg']['n2'] = 93
        with self.assertRaisesRegex(ValueError, 'population'):
            validate(self.data)

    def test_no_double_counted_updates(self):
        t = self.data['trials']
        t.append(dict(t[0], id='another-report'))
        with self.assertRaisesRegex(ValueError, 'Duplicate report'):
            validate(self.data)

    def test_bad_denominator(self):
        self.data['landmark'][0]['denominator'] = 0
        with self.assertRaisesRegex(ValueError, 'landmark'):
            validate(self.data)

    def test_distances_and_gaps(self):
        for m in self.data['models']:
            model = json.loads((ROOT / 'data/structures' / (m['id']+'.json')).read_text())
            coords = {r[0] for r in model['trace']}
            missing = set()
            for segment in m['missing'].split(', '):
                ends = list(map(int, segment.split('–')))
                missing.update(range(ends[0], ends[-1]+1))
            partial_gaps = {int(n) for n in m['without_ca'].split()}
            self.assertFalse(missing & partial_gaps)
            self.assertEqual(set(range(696,1023))-coords, missing | partial_gaps)
            self.assertEqual(len(coords), len(model['trace']))
            for r in self.data['contacts']:
                if r['pdb'] != m['id']:
                    continue
                protein = model['side'][str(r['residue'])]
                nearest = min((dist(a[1:],b[1:]), a[0], b[0]) for a in protein for b in model['ligand'])
                self.assertAlmostEqual(nearest[0],r['angstrom'],delta=.00051)
                self.assertEqual(nearest[1:], (r['atom'],r['ligand_atom']))
                self.assertIn(r['residue'], coords)
            for i,j in model['bonds']:
                self.assertLess(dist(model['ligand'][i][1:], model['ligand'][j][1:]), 2.1)


if __name__ == '__main__':
    unittest.main()
