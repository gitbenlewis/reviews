"""Index a search snapshot. Keyword flags aid retrieval and never set eligibility."""

import csv
import gzip
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict

ROOT = Path(__file__).resolve().parents[2]
DATE = '2026-12-29'
DIRECT = re.compile(
    r'\b(?:car[- ‐‑–]t(?:s|reg[s]?|[- ]?cells?|[- ]?\d+)?|cart(?:s?[- ]?cells?|[- ]?\d+|regs?)|caart|ucart\w*|'
    r'chim(?:a)?eric (?:antigen|autoantibody) receptor[s]?|car[- ](?:modified|engineered|redirected|transduced|expressing) t|'
    r'tisagenlecleucel|axicabtagene|brexucabtagene|lisocabtagene|obecabtagene|idecabtagene|'
    r'ciltacabtagene|anitocabtagene|relmacabtagene|satricabtagene|equecabtagene|zevorcabtagene|'
    r'kymriah|yescarta|abecma|tecartus|carvykti|aucatzyl|breyanzi|zenddmya|ctl019|'
    r'(?:tisa|axi|cilta|ide|liso|obe|brexu|anito|satri)[- ]cel)\b|嵌合抗原受[體体]', re.I)
TECH = {
    'Donor terms': r'\b(?:allogeneic|donor[- ]derived|off[- ]the[- ]shelf|universal car|ucart\w*)\b',
    'Autologous': r'\bautologous\b',
    'Multiple targets': r'\b(?:bispecific|bi-specific|dual|tandem|bivalent|biepitopic|biparatopic|multi[- ]?target\w*|bicistronic|trispecific)\b',
    'RNA': r'\b(?:mRNA|RNA[- ](?:based|car|delivered))\b',
    'In vivo wording': r'\bin[- ]vivo\b',
    'Regulatory cells': r'\b(?:Treg[s]?|regulatory T cells?|CAR[- ]?Tregs?)\b',
    'Switch or adapter': r'\b(?:switchable|switch|suicide|on[- ]switch|off[- ]switch|adaptor|adapter|unicar)\b',
    'Logic': r'\b(?:synnotch|gated|logic[- ]gate\w*|inhibitory car|tmod)\b',
    'Additional functions': r'\b(?:armou?red|secreting|secretory|TRUCKs?)\b',
    'Editing': r'\b(?:CRISPR|gene[- ]edited|gene editing|base[- ]editing)\b',
    'Alternate cell types': r'\b(?:gamma[- ]?delta|gdT|MAIT|iNKT|CAR[- ]?NKT|CAR[- ]?CIK|CAR[- ]?NK|iPSC)\b|γδ',
    'Local delivery': r'\b(?:intraventricular|intracranial|regional delivery|intrathecal|intrapleural|intraperitoneal|locoregional)\b',
    'Production': r'\b(?:manufactur\w*|point[- ]of[- ]care|vein[- ]to[- ]vein|decentralized)\b',
    'Experience': r'\b(?:quality of life|patient[- ]reported|caregiver\w*|financial toxicity)\b',
    'Clinical safety': r'\b(?:toxicit\w*|cytokine release|ICANS|neurotoxicity|secondary malignan\w*)\b',
    'Randomization': r'\b(?:randomi[sz]ed|randomi[sz]ation)\b',
}
TECH = {key:re.compile(pat,re.I) for key,pat in TECH.items()}
ANTIGEN = re.compile(r'\b(?:BCMA|GPRC5D|SLAMF7|DLL3|GD2|GD3|GPC[- ]?3|CD[- ]?\d{1,3}[a-z]?|HER[- ]?2|CLDN[- ]?18[.]?2|PSMA|MSLN|mesothelin|EGFRvIII|B7[- ]?H3|MUC1|ROR1|IL13R[aα]2)\b',re.I)


def terms(text):
    return ' | '.join(tag for tag,pat in TECH.items() if pat.search(text))


def words(node):
    return ' '.join(node.itertext()) if node is not None else ''


def table(path, fields, rows):
    with (ROOT / 'data'/path).open('w',encoding='utf-8',newline='') as out:
        writer = csv.writer(out,lineterminator='\n')
        writer.writerow(fields.split())
        writer.writerows(rows)


def identifier(key, value):
    if key=='pubmed':
        return 'MED:'+value
    if key=='ctgov':
        return 'NCT:'+value
    if key=='euctr':
        return 'EUCTR:'+value
    if key=='openalex':
        return 'OA:'+value
    return value


def parse_med(raw):
    for path in sorted((raw/'metadata').glob('*.xml.gz')):
        for node in ET.parse(gzip.open(path)).getroot():
            pmid = node.findtext('.//PMID')
            title = words(node.find('.//ArticleTitle'))
            text = title+' '+' '.join(words(a) for a in node.findall('.//AbstractText'))
            year = node.findtext('.//PubDate/Year') or node.findtext('.//PubDate/MedlineDate','')[:4]
            doi = node.findtext('.//ArticleId[@IdType="doi"]','')
            kind = ' | '.join(words(x) for x in node.findall('.//PublicationType'))
            yield 'MED:'+pmid, (year,doi,title,text,kind)


def registry(raw):
    seen = set()
    for file in sorted(raw.glob('ctgov-*/page-*.json.gz')):
        for st in json.load(gzip.open(file))['studies']:
            p = st['protocolSection']
            ident, status = p['identificationModule'], p['statusModule']
            id_ = ident['nctId']
            if id_ in seen:
                continue
            seen.add(id_)
            design = p.get('designModule',{})
            interventions = p.get('armsInterventionsModule',{}).get('interventions',[])
            names = [n for a in interventions for n in [a.get('name',''),*a.get('otherNames',[])]]
            title = ident.get('officialTitle','') + ' ' + ident.get('briefTitle','')
            hit = 'intervention' if any(DIRECT.search(n) for n in names) else 'title' if DIRECT.search(title) else 'other'
            words = title+' '+' '.join(names)
            phase = '+'.join(design.get('phases',[])) or 'Unspecified'
            countries = sorted(set(l['country'] for l in p.get('contactsLocationsModule',{}).get('locations',[]) if l.get('country')))
            targets = sorted(set(re.sub(r'[ -]', '',v.upper()).replace('MESOTHELIN','MSLN') for v in ANTIGEN.findall(words)))
            allocation=design.get('designInfo',{}).get('allocation','')
            model=design.get('designInfo',{}).get('interventionModel','')
            yield [id_,status.get('studyFirstPostDateStruct',{}).get('date',''),
                   status.get('lastUpdatePostDateStruct',{}).get('date',''),status.get('overallStatus',''),
                   design.get('studyType',''),phase,' | '.join(countries),
                   ' | '.join(p.get('conditionsModule',{}).get('conditions',[])),hit,' | '.join(targets),terms(words),allocation,model]


def index(raw):
    occurrences = defaultdict(list)
    searches = []
    for m in sorted(raw.glob('*/manifest.json')):
        info = json.loads(m.read_text())
        k = info['platform']
        for v in info['ids']:
            occurrences[identifier(k,v)].append(info['search'])
        searches.append([info[x] for x in ['search','platform','date','query','url','reported','exported','unique']])
    table('searches.csv','id source date query endpoint reported exported distinct_in_block',searches)
    meta = {}
    for file in sorted(raw.glob('epmc-*/page-*.json.gz')):
        for item in json.load(gzip.open(file))['resultList']['result']:
            title=item.get('title','')
            meta[item['source']+':'+item['id']] = (item.get('pubYear',''),item.get('doi',''),title,title,item.get('pubType',''))
    for file in sorted(raw.glob('theses-*/page-*.json.gz')):
        for item in json.load(gzip.open(file))['results']:
            title=item.get('title') or ''
            meta['OA:'+item['id'].split('/')[-1]] = (item.get('publication_year',''),item.get('doi') or '',title,title,'Dissertation')
    for mode in ['references','citations']:
        for file in sorted(raw.glob(mode+'-*/page-*.json.gz')):
            label=mode[:-1]
            for item in json.load(gzip.open(file)).get(label+'List',{}).get(label,[]):
                if item.get('source') and item.get('id'):
                    title=item.get('title','')
                    meta.setdefault(item['source']+':'+item['id'],(item.get('pubYear',''),item.get('doi',''),title,title,''))
    details = dict(parse_med(raw))
    meta.update(details)
    by_doi = defaultdict(list)
    by_title = defaultdict(list)
    rows = []
    for key in sorted(occurrences, key=lambda x:(not x.startswith('MED:'),x)):
        sources = occurrences[key]
        year,doi,title,text,kind = meta.get(key,('','','','',''))
        doi = (doi or '').strip().lower().removeprefix('https://doi.org/')
        # Correspondence can share a DOI across different authors and PMIDs.
        # Only pair a preprint index entry with an unambiguous MED counterpart.
        report = key
        if doi.startswith('10.'):
            if key.startswith('PPR:') and len(by_doi[doi]) == 1 and by_doi[doi][0].startswith('MED:'):
                report = by_doi[doi][0]
            by_doi[doi].append(key)
        if title:
            by_title[re.sub(r'\W+','',title.lower())].append(key)
        scan = ('Title and abstract' if key in details and text.removeprefix(title).strip() else 'Title' if title else
                'Registry' if key.startswith('NCT:') else 'Identifier')
        rows.append([key,report,' | '.join(sources),year,doi,scan,
                     'mention' if DIRECT.search(text) else 'no signal' if text else 'not scanned',
                     terms(text),kind])
    table('records.csv','record report searches year doi fields recognition signals publication_type',rows)
    table('possible_overlap.csv','candidate_keys',([ ' | '.join(v)] for k,v in sorted(by_title.items()) if len(k)>40 and len(v)>1))
    table('shared_doi.csv','doi records',([d,' | '.join(keys)] for d,keys in sorted(by_doi.items())
                                      if len(keys)>1))
    reg = sorted(registry(raw))
    table('registry.csv','id posted updated status design phase countries conditions match markers signals allocation model',reg)
    print('Searches',len(searches),'hits',sum(len(v) for v in occurrences.values()),'unique identifiers',len(rows),
          'report keys',len(set(r[1] for r in rows)),'MEDLINE entries',len(details))
    print('Registry',len(reg),Counter(r[8] for r in reg))
    print('Fields',Counter(r[5] for r in rows))


if __name__=='__main__':
    index(Path(sys.argv[1]))
