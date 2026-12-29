import csv
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT/'examples'


def paired(folder, data):
    def run(*args):
        return subprocess.check_output([*args, str(data)], cwd=folder, text=True)
    python = run(sys.executable, '-B', 'analysis.py')
    r = run('Rscript', '--vanilla', 'analysis.R')
    return python, r


class Examples(unittest.TestCase):
    def test_same_analysis(self):
        py, r = paired(EXAMPLES, EXAMPLES/'data')
        self.assertEqual(py, r)
        self.assertEqual(py, (EXAMPLES/'expected.tsv').read_text())
        self.assertIn('km_at_12\t0.546875', py)
        self.assertIn('paired_change\t8.000000', py)

    def test_missing_and_repeated_contributions(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)/'data'
            shutil.copytree(EXAMPLES/'data', folder)
            for name in ['features','reports']:
                p = folder/(name+'.csv')
                p.write_text(p.read_text()+p.read_text().splitlines()[1]+'\n')
            (folder/'remission.csv').write_text('source,window,population,n,N\nx,3,empty,0,0\n')
            (folder/'surveys.csv').write_text('fictional_id,baseline,month3\nA,0,\nB,,20\n')
            (folder/'flow.csv').write_text('fictional_id,referral,enrollment,collection,infusion\nA,0,,,\n')
            (folder/'km.csv').write_text('fictional_id,months,status\nA,4,censored\nB,6,censored\n')
            py,r = paired(EXAMPLES, folder)
            self.assertEqual(py,r)
            result = {row[1]:row[2] for row in csv.reader(py.splitlines(),delimiter='\t')}
            for key in ['empty','km_at_12','observed_at_12','paired_change','collection_to_infusion',
                        'enrollment_days_among_treated']:
                self.assertEqual(result[key], 'NA', key)
            self.assertEqual(float(result['difference_in_means']),20)
            self.assertEqual(float(result['referral_to_infusion']),0)
            baseline = (EXAMPLES/'expected.tsv').read_text()
            for line in baseline.splitlines():
                if line.startswith(('2\t','3\t')):
                    self.assertIn(line,py)
            (folder/'km.csv').write_text('fictional_id,months,status\nA,4,event\nB,6,event\n')
            py,r = paired(EXAMPLES, folder)
            self.assertEqual(py,r)
            self.assertIn('km_at_12\t0.000000', py)
