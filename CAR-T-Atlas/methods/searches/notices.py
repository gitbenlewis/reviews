"""Extract publication notices from the saved MEDLINE metadata without redistributing abstracts."""

import csv
import gzip
from pathlib import Path
import sys
import xml.etree.ElementTree as ET


def notices(raw):
    for path in sorted((raw/'metadata').glob('*.xml.gz')):
        for article in ET.parse(gzip.open(path)).getroot():
            pmid = article.findtext('.//PMID')
            for link in article.findall('.//CommentsCorrections'):
                kind = link.get('RefType')
                if kind in ('ErratumFor','ErratumIn','RetractionOf','RetractionIn','ExpressionOfConcernFor',
                            'ExpressionOfConcernIn','CorrectedandRepublishedIn','CorrectedandRepublishedFrom',
                            'UpdateOf','UpdateIn','RepublishedIn','RepublishedFrom'):
                    yield (pmid,kind,link.findtext('PMID',''))
            for t in article.findall('.//PublicationType'):
                if t.text in ('Retracted Publication','Retraction of Publication','Published Erratum',
                              'Expression of Concern','Corrected and Republished Article','Duplicate Publication'):
                    yield (pmid,t.text,'')


if __name__ == '__main__':
    dest = Path(__file__).resolve().parents[2]/'data'/'notices.csv'
    with dest.open('w',encoding='utf-8',newline='') as stream:
        writer = csv.writer(stream,lineterminator='\n')
        writer.writerow(['pmid','relationship','linked_pmid'])
        writer.writerows(sorted(set(notices(Path(sys.argv[1])))))
