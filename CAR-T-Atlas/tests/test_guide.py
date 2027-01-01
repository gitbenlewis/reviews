"""Check the links, destinations and reading text inside the shipped guide."""

import csv
import json
from pathlib import Path
import unittest

from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[1]


class Guide(unittest.TestCase):
    def test_pdf(self):
        path=ROOT/'output/pdf/CAR-T-reference-guide.pdf'
        self.assertNotIn(b'/Users/',path.read_bytes())
        pdf=PdfReader(path)
        with (ROOT/'data/sources.csv').open(encoding='utf-8') as stream:
            sources={row['id']:row['url'] for row in csv.DictReader(stream)}
        pages=pdf.pages
        targets={name:pdf.get_destination_page_number(dest)
                 for name,dest in pdf.named_destinations.items()}
        self.assertIn('/contents',targets)
        self.assertIn('/early',targets)
        self.assertTrue(all(0<=n<len(pages) for n in targets.values()))
        seen=set()
        online=set()
        for page in pages:
            size=page.mediabox
            self.assertGreater(float(size.height),float(size.width))
            self.assertIn('CAR-T',page.extract_text().replace('\n',' '))
            for item in page.get('/Annots',[]):
                link=item.get_object()
                if link['/Subtype']!='/Link':
                    continue
                left,bottom,right,top=map(float,link['/Rect'])
                self.assertTrue(-1<=left<right<=float(size.width)+1)
                self.assertTrue(-1<=bottom<top<=float(size.height)+1)
                if '/Dest' in link:
                    name=link['/Dest']
                    self.assertIn(name,targets)
                    if name.startswith('/source-'):
                        seen.add(name.removeprefix('/source-'))
                else:
                    action=link['/A']
                    self.assertEqual(action['/S'],'/URI')
                    self.assertTrue(action['/URI'].startswith('https://'))
                    online.add(str(action['/URI']))
        self.assertTrue(seen)
        self.assertTrue(seen<=sources.keys())
        self.assertIn("Benjamin Lewis", pages[0].extract_text())
        self.assertIn("INTERIM SYSTEMATIC REVIEW", pages[0].extract_text())
        library={"https://gitbenlewis.github.io/reviews/", "https://gitbenlewis.github.io/reviews/#methodology"}
        attached = {m['url'] for name in ('clinical', 'followup')
                    for r in json.loads((ROOT/'data'/f'{name}.json').read_text(encoding='utf-8'))['sources']
                    if r['id'] in seen for m in r.get('materials', [])}
        self.assertTrue({'S4', 'C125', 'C126'} <= seen)
        self.assertTrue({'C1', 'C4', 'C17', 'C28'} <= seen)
        self.assertEqual(online,{sources[k]for k in seen}|library|attached)
        self.assertIn('CARTITUDE-4',pages[targets['/early']].extract_text())
        for c in json.loads((ROOT/'data/cases.json').read_text()):
            content=' '.join(pages[targets[f'/case-{c["part"]}']].extract_text().split())
            for label in ('currentTitle','altTitle'):
                self.assertIn(c[label],content)
        self.assertTrue(pdf.trailer['/Root']['/StructTreeRoot'])


if __name__=='__main__':
    unittest.main()
