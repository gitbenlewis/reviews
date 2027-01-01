"""Test the relationships that determine the interpretation of the teaching cases."""
import copy
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
import sys
import unittest
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.load()
        cls.tables = {name: {r['id']: r for r in rows} for name, rows in cls.data.items()}
        cls.n = {r['id']: r['value'] for r in cls.data['cohorts']}

    def test_sources_and_corrections(self):
        sources = self.tables['sources']
        used = {s for table in self.data.values() for r in table for s in r.get('sources', '').split()}
        self.assertEqual(used, sources.keys())
        for record in sources.values():
            url = urlparse(record['url'])
            self.assertEqual(url.scheme, 'https')
            self.assertTrue(url.hostname and record['locator'].strip())
            if record['pmid']:
                self.assertRegex(record['pmid'], r'^\d+$')
        for key, correction in [('esmo', 'esmoErr'), ('omics', 'omErr'), ('ho', 'hoErr')]:
            self.assertEqual(sources[key]['update'], correction)
            self.assertNotEqual(sources[key]['pmid'], sources[correction]['pmid'])

    def test_chapter_and_case_evidence(self):
        chapters = self.tables['chapters']
        for ch in chapters.values():
            self.assertTrue(ch['lead'] and ch['example'] and ch['caution'] and ch['sources'])
        for case in self.data['cases']:
            steps = [s for s in self.data['steps'] if s['caseId'] == case['id']]
            self.assertTrue(steps and all(r['story'] and r['explain'] and r['sources'] for r in steps))
        for site in self.data['sites']:
            self.assertIn(site['related'], chapters)
        self.assertNotEqual(self.tables['histology']['acc']['name'], self.tables['histology']['accc']['name'])
        self.assertIn('1 January 2026', chapters['G07']['detail'])

    def test_case_mix_and_mutation_denominators(self):
        c = self.n
        self.assertEqual(c['benign']+c['malignant'], c['all'])
        self.assertEqual(c['denovo']+c['expa'], c['emc'])
        self.assertEqual(c['denovom']+c['expam'], c['mut'])
        for num, den, expected in [('mec','all','8.9'), ('mec','malignant','25.6'),
                                   ('mut','emc','79.5'), ('q61r','mut','83.3'),
                                   ('q61r','emc','66.3'), ('denovom','denovo','86.8'),
                                   ('expam','expa','0.0'), ('sdcp','sdcm','92.9')]:
            fraction = (Decimal(c[num])*100/c[den]).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)
            self.assertEqual(str(fraction), expected)
        self.assertNotEqual(c['stain'], c['q61r'])
        self.assertEqual(self.tables['cohorts']['sdcp']['parent'], 'sdcm')
        self.assertNotEqual(self.tables['cohorts']['sdcm']['group'], self.tables['cohorts']['mut']['group'])

    def test_salivary_biomarker_reports_share_registration(self):
        # The abstract of Fushimi et al. conflicts with its Methods and the UMIN record.
        for key in ('ar', 'her2'):
            study = self.tables['studies'][key]
            self.assertEqual(study['registry'], 'UMIN000009437')
            self.assertIn('uminAR', study['sources'].split())
        self.assertIn('R000011090', self.tables['sources']['uminAR']['url'])

    def test_salivary_response_flow(self):
        c = self.n
        self.assertEqual(c['protocol']+c['access'], c['tip'])
        self.assertEqual(c['eval']+c['ne'], c['tip'])
        self.assertEqual(c['pr']+c['sd']+c['pd'], c['eval'])
        self.assertEqual((c['pr'], c['sd'], c['pd'], c['ne']), (1, 7, 4, 1))
        self.assertEqual((c['adjust'], c['vafset']), (6, 11))
        self.assertEqual([round(c[k]*100/c['eval'], 1) for k in ('pr','sd')], [8.3, 58.3])
        sal, sq = (self.tables['studies'][k] for k in ['tip', 'ho'])
        self.assertEqual(sal['registry'], sq['registry'])
        self.assertNotIn('55%', sal['result'])
        self.assertIn('55%', sq['result'])
        self.assertIn('squamous', sq['name'].lower())
        self.assertIn('range', sal['limit'])

    def test_selected_cases_and_forecast_are_separate(self):
        c = self.n
        self.assertLessEqual(c['fithe'], c['fite'])
        self.assertLess(c['fitb'], c['fithe'])
        self.assertEqual(c['fitpr']+c['fitsd'], c['fits'])
        self.assertEqual(self.tables['cohorts']['fits']['parent'], 'fitb')
        self.assertIn('unavailable', self.tables['studies']['fit']['result'])
        self.assertEqual(self.tables['evidence']['plan']['kind'], 'Sponsor forecast')
        self.assertFalse({'plan', 'kura', 'sec'} & set(self.n))
        self.assertFalse(any('darlifarnib' in r['drug'].lower() for r in self.data['actions']))

    def test_reported_survival_and_response(self):
        values = {(r['arm'],r['endpoint']): r['percent'] for r in self.data['accOutcomes']}
        self.assertEqual(values[('Axitinib', '6-month PFS')], 73)
        self.assertEqual(values[('Observation', '6-month PFS')], 23)
        self.assertEqual(values[('Axitinib', 'ORR')], 0)
        self.assertIn('different interval', self.tables['studies']['acc']['selection'])
        for r in self.data['registries']:
            self.assertTrue(any(r['id'] in s['registry'] for s in self.data['studies']))

    def test_simulation_boundaries(self):
        for table in ['specimens', 'testing', 'visits', 'profiles', 'reads']:
            self.assertTrue(all(r['origin']=='Simulated' for r in self.data[table]))
        self.assertTrue(any(r['primary']=='Unknown' for r in self.data['specimens']))
        self.assertTrue(any(r['local']==r['distant']=='Missing' for r in self.data['visits']))
        self.assertTrue({'Not tested','Failed','Negative','Unresolved'} <= {r['rna'] for r in self.data['testing']})
        for sample in self.data['profiles']:
            self.assertTrue({sample['hras'], sample['pik3ca']} <= {0,1})
        for sample in self.data['reads']:
            depth, variant = sample['depth'], sample['variant']
            if not depth:
                self.assertEqual(variant, 0)
                continue
            p = sample['purity']/100
            self.assertAlmostEqual(variant/depth, p/(p*sample['copies']+(1-p)*2))

    def test_invalid_relationships_rejected(self):
        for name, field, value in [('steps','caseId','missing'), ('steps','explain',''),
                                   ('chapters','sources','missing'), ('cohorts','value',-1),
                                   ('exercises','inputs','private'), ('sources','url','')]:
            data = copy.deepcopy(self.data)
            data[name][0][field] = value
            with self.subTest(table=name), self.assertRaises(ValueError):
                build.validate(data)
