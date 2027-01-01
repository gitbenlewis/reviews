"""Checks for the review units, clinical denominators and offline release."""

import base64
from collections import Counter, defaultdict
import csv
import hashlib
from io import StringIO
import json
from pathlib import Path, PurePosixPath
from urllib.parse import parse_qs, urlsplit
import re
import sys
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from analysis.derive import SEP, exports, key, load, merge, read


def keyed(rows, field='id'):
    result = {row[field]: row for row in rows}
    if not all(result) or len(result) != len(rows):
        raise ValueError(f'Missing or duplicate {field}')
    return result


class Atlas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.a = merge()
        cls.generated = exports(cls.a)
        cls.sources = keyed(cls.a['sources'])
        cls.studies = keyed(cls.a['studies'])
        cls.variants = keyed(cls.a['variants'])

    def test_rebuild(self):
        for f, raw in self.generated.items():
            self.assertEqual((ROOT/f).read_bytes(), raw, f)

    def test_source_identity_and_relations(self):
        restored=keyed(self.a['recovery'],'report')
        original=keyed([x for x in restored.values() if x['ref']],'ref')
        self.assertTrue(original.keys() <= self.sources.keys())
        self.assertTrue(restored.keys() <= {r['report']for r in read('records')})
        for sid, s in self.sources.items():
            self.assertTrue(all(s[k].strip() for k in ['title','locator','author','reason','year']), sid)
            self.assertRegex(s['url'], r'^https://[^\s]+$', sid)
            self.assertIn(s['eligibility'], {'A', 'A+B', 'B', 'context'})
            if sid in original:
                self.assertEqual(s['report'],original[sid]['report'])
                self.assertEqual(s['url'],original[sid]['url'])
            else:
                self.assertEqual(s['report'], key(s['url'],s['pmid']))
        live = self.sources.keys()
        for field in ['chapters','cases','axes','studies','variants','pending','findings']:
            for r in self.a[field]:
                self.assertTrue(r['refs'] and set(r['refs']) <= live, (field,r.get('id'),r['refs']))
                self.assertEqual(len(set(r['refs'])),len(r['refs']))
        decisions=keyed(self.a['decisions'])
        for d in decisions.values():
            self.assertIn(d['ref'],live)
            self.assertRegex(d['first'],r'^\d{4}-\d{2}(-\d{2})?$')
            self.assertTrue(d['country'] and d['brand'] and d['stage'])
        self.assertNotEqual(key('https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a'),
                            key('https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b'))
        self.assertEqual(key('https://clinicaltrials.gov/study/NCT03391466?tab=results'), 'NCT:NCT03391466')

    def test_screening_topology(self):
        reports=keyed(read('reports'),'report')
        selection=keyed(read('selection'),'report')
        records=keyed(read('records'),'record')
        self.assertEqual(reports.keys(),selection.keys())
        occurrence=defaultdict(list)
        matches=Counter()
        for k,r in records.items():
            occurrence[r['report']].append(k)
            matches.update(r['searches'].split(SEP))
            if r['report']!=k:
                self.assertTrue(k.startswith('PPR:') and r['report'].startswith('MED:'))
                self.assertTrue(r['doi'] and r['doi']==records[r['report']]['doi'])
        searches=keyed(self.a['searches'])
        self.assertEqual(matches,{k:int(r['exported'])for k,r in searches.items() if int(r['exported'])})
        self.assertEqual(set(searches),set(keyed(self.a['refresh'],'search')))
        for k,r in reports.items():
            self.assertEqual(r['record_keys'],SEP.join(occurrence.get(k,[])))
            self.assertEqual(k in occurrence,r['origin']=='indexed')
            if r['refs']:
                self.assertTrue(all(self.sources[x]['report']==k for x in r['refs'].split(SEP)))
        for r in read('notices'):
            k='MED:'+r['pmid']
            if k in selection and r['relationship'] in {'Retracted Publication','RetractionIn','ExpressionOfConcernIn'}:
                self.assertEqual(selection[k]['status'],'notice hold')
        f=self.a['flow']
        self.assertEqual(f['status'],Counter(r['status']for r in selection.values()))
        self.assertEqual(f['use'],Counter(r['used_for'] for r in selection.values()if r['status']=='used'))
        self.assertEqual(f['hits']-f['repeated_occurrences']-f['doi_index_pairs'],len(occurrence))
        self.assertEqual(len(occurrence)+f['additional_report_keys'],len(reports))
        self.assertEqual(set(self.a['backlog']),{k for k,v in selection.items()if v['status']=='unreviewed'})
        for p,r in keyed(self.a['priority'],'record').items():
            self.assertEqual(r['reconciled'],selection[p]['paired_priority'])
            self.assertTrue(all(r[k]for k in ('reason1','reason2','stage','decision_basis')))
            for k in ('reviewer1','reviewer2','reconciled'):
                self.assertIn(r[k],{'A','B','A+B','exclude','context','awaiting'})
        for r in self.a['exclusions']:
            self.assertEqual(selection['MED:'+r['pmid']]['status'],'full-text exclusion')

    def test_title_routing_and_followup(self):
        votes=keyed(read('title_votes'),'report')
        routed=keyed(read('title_screen'),'report')
        self.assertEqual(votes.keys(),routed.keys())
        priority={r['record']for r in self.a['priority']}
        restored={r['report']for r in self.a['recovery']}
        indexed={r['report']for r in read('records')}
        self.assertFalse(priority & restored or votes.keys() & (priority|restored))
        self.assertEqual(indexed,priority|restored|votes.keys())
        for k,x in votes.items():
            a,b=x['first'],x['second']
            self.assertTrue({a,b} <= set('PRUX'))
            self.assertEqual(routed[k]['route'],a if a==b else 'P' if 'P'in (a,b) else 'U')
            self.assertEqual(self.a['titleCodes'][k],a+b+routed[k]['route'])
        counts=self.a['flow']['title_screen']
        self.assertEqual(counts['agreed'],sum(x['first']==x['second']for x in votes.values()))
        self.assertEqual(counts['routes'],Counter(x['route']for x in routed.values()))
        select=keyed(read('selection'),'report')
        decisions=keyed(read('screen_followup')+read('notice_review'),'report')
        for k,r in decisions.items():
            self.assertTrue(r['source'] and r['reason'])
            self.assertEqual(select[k]['status'],r['status'])
            self.assertFalse(select[k]['used_for'])
        self.assertEqual({r['id']for r in self.a['searches']},keyed(self.a['refresh'],'search').keys())

    def test_profile_coverage(self):
        contexts=keyed(read('profile_context'),'variant')
        self.assertEqual(contexts.keys(),self.variants.keys())
        trials=defaultdict(set)
        for r in read('profile_trials'):
            v,reg=r['variant'],r['registry']
            self.assertIn(v,self.variants)
            self.assertRegex(reg,r'^NCT\d{8}$')
            self.assertTrue(r['basis'])
            self.assertNotIn(reg,trials[v])
            trials[v].add(reg)
        axes={x['id']for x in self.a['axes']}
        pairs=set()
        for r in read('coverage'):
            v,i=r['variant'],int(r['axis'])
            self.assertNotIn((v,i),pairs)
            pairs.add((v,i))
            self.assertEqual(r['setting'],contexts[v]['setting'])
            self.assertEqual(r['stage'],self.variants[v]['stage'])
            self.assertEqual(r['trials'],SEP.join(sorted(trials[v])))
            terms=[f for f in self.variants[v]['features'] if f['axis']==i]
            refs=list(dict.fromkeys(f['ref'] for f in terms))
            self.assertEqual(r['terms'],SEP.join(f['term']for f in terms))
            self.assertEqual(r['refs'],SEP.join(refs))
            self.assertEqual(r['reports'],SEP.join(dict.fromkeys(self.sources[k]['report']for k in refs)))
            self.assertEqual(r['status'].startswith('Reported'),bool(terms))
        self.assertEqual(pairs,{(v,i)for v in self.variants for i in axes})
        for r in read('version_links'):
            self.assertNotEqual(r['first'],r['second'])
            self.assertTrue({r['first'],r['second']}<=self.variants.keys())
            self.assertTrue(set(r['refs'].split(SEP))<=self.sources.keys())
            self.assertIn(r['scope'],{'distinct','course','possible'})

    def test_technology_versions(self):
        axes=keyed(self.a['axes'])
        seen=set()
        for vid,v in self.variants.items():
            self.assertTrue(v['limit'] and v['observed'] and v['features'])
            for f in v['features']:
                self.assertIn(f['axis'],axes)
                self.assertIn(f['ref'],v['refs'])
                self.assertTrue(f['term'].strip() and f['note'].strip())
                item=(vid,f['axis'],f['term'],f['ref'])
                self.assertNotIn(item,seen)
                seen.add(item)
        known={(v,axis,r)for v,axis,t,r in seen}
        for x in self.a['technology_audit']:
            self.assertIn((x['variant'],x['axis'],x['ref']),known)
            self.assertTrue(x['locator'] and x['verified'])
        self.assertEqual({x['variant']for x in self.a['technology_audit']},self.variants.keys())
        self.assertEqual({x[1] for x in known},set(axes))
        self.assertEqual(len(seen),self.a['flow']['features'])
        for item in self.a['crosswalk']:
            self.assertIn(item['study'],self.studies)
            self.assertIn(item['variant'],self.variants)
        for row in read('arms'):
            for v in row['profiles'].split(SEP) if row['profiles'] else []:
                link,=[x for x in self.a['crosswalk']if x['study']==row['study'] and x['variant']==v]
                self.assertEqual(row['role']=='comparator',link['relationship']=='Comparator')
        self.assertEqual({x['study'] for x in read('arms')},self.studies.keys())

    def test_descar_t_correction_preserves_the_registry_denominator(self):
        report = keyed(self.a['expanded'], 'report')['MED:39779930']
        notice = next(row for row in read('independent_checks') if row['pmid'] == '40281205')
        self.assertIn('3,066', report['finding'])
        self.assertIn(notice['pmid'], report['locator'])
        self.assertIn('hg38', report['limitations'])
        self.assertIn('hg38', notice['findings'])

    def test_supplementary_analysis_sets(self):
        reports = keyed(read('sources'))
        outcomes = keyed(read('outcomes'))
        q = outcomes['karmma-3-015']
        self.assertEqual(q['report'], 'MED:38423700')
        self.assertIn('27/35 versus 9/10', q['note'])
        self.assertIn('32 versus 10 patients', q['note'])
        self.assertIn('Table S2', reports['C17']['locator'])
        self.assertIn('S235230262400005X-gr1.jpg', reports['C17']['locator'])
        n = next(x for x in outcomes.values() if x['ref']=='C28' and x['measure'].startswith('Neurotoxicity'))
        self.assertEqual((int(n['n']), int(n['N'])), (16 + 12 - 8, 97))
        self.assertIn('S0140673621009338-mmc1.pdf', reports['C28']['locator'])

    def test_enterocolitis_denominators(self):
        outcomes = keyed(read('outcomes'))
        classified, incidence = (outcomes['iec-ec-00'+k] for k in ('1', '2'))
        self.assertEqual((int(classified['n']), int(classified['N'])), (31 + 10, 54 - 1))
        self.assertEqual(int(classified['N']) - int(classified['n']), 12)
        self.assertEqual((int(incidence['n']), int(incidence['N'])), (int(classified['n']) - 2, 1308))
        self.assertIn('Figure 1b', classified['note'])
        self.assertIn('MOESM3_ESM.pdf#page=6', keyed(read('sources'))['C126']['locator'])

    def test_belinda_cutoffs(self):
        observations = keyed(read('outcomes'))
        self.assertIn('0.82–1.40', observations['belinda-001']['interval'])
        self.assertIn('1.12 (95% CI 0.86–1.46)', observations['belinda-001']['note'])
        self.assertEqual(observations['belinda-014']['result'], '1.24')
        self.assertIn('1.07 (95% CI 0.79–1.46)', observations['belinda-014']['note'])
        self.assertIn('2023-508343-48-00', keyed(read('sources'))['C4']['locator'])

    def test_endpoint_hierarchy_and_censoring(self):
        outcomes = keyed(read('outcomes'))
        self.assertIn('0.41 (95% CI 0.30–0.56)', outcomes['cartitude-4-001']['note'])
        self.assertIn('Panel C', outcomes['ct041-st-01-013']['note'])
        self.assertIn('exploratory', outcomes['daly-2-eu-018']['note'])
        rows = {(r['study'], r['result']): r for r in read('comparison_checks')}
        pfs = rows['cartitude-4', 'PFS']
        self.assertIn('65 versus 119', pfs['reporting'])
        self.assertIn('65 versus 122', pfs['reporting'])
        self.assertIn('157 versus 124', rows['cartitude-4', 'OS']['missingness'])

    def test_repeated_infusions_have_distinct_units(self):
        rows = keyed(read('outcomes'))
        tian = rows['gd2-midline-005']
        self.assertEqual((tian['n'], tian['N']), ('11', '11'))
        self.assertIn('44/62', tian['note'])
        crs = rows['gd2-midline-006']
        self.assertEqual((crs['n'], crs['N']), ('3', '8'))
        self.assertIn('21/62', crs['note'])

    def test_study_populations_and_access(self):
        pending=keyed(self.a['pending'])
        self.assertFalse(pending.keys() & self.studies.keys())
        registry=keyed(read('registry'))
        for p in pending.values():
            self.assertIn(p['registry'],registry)
            self.assertFalse(p['outcomes'])
        for r in keyed(self.a['registryReview']).values():
            self.assertIn(r['id'],registry)
            self.assertTrue(r['comparison'] and r['limit'])
        rows=keyed(read('outcomes'))
        pop=keyed(read('populations'),'population')
        self.assertEqual({k for k,o in rows.items()if o['type']=='harm'},keyed(read('harms')).keys())
        self.assertEqual({x['population']for x in rows.values()},pop.keys())
        for oid,r in rows.items():
            self.assertIn(r['ref'],self.studies[r['study']]['refs'])
            self.assertEqual(self.sources[r['ref']]['report'],r['report'])
            self.assertTrue(all(r[k] for k in 'type measure group origin time result interval cutoff note locator'.split()),oid)
            self.assertTrue(all(pop[r['population']][k]==r[k] for k in 'study group ref origin cutoff'.split()))
            if r['N']:
                self.assertGreater(int(r['N']),0)
            if r['n']:
                self.assertGreaterEqual(int(r['n']),0)
                if r['N']:
                    self.assertLessEqual(int(r['n']),int(r['N']),oid)
        with (ROOT/'examples/data/remission.csv').open(encoding='utf-8') as stream:
            for x in csv.DictReader(stream):
                matches=[r for r in rows.values()if r['study']=='eliana' and r['ref']==x['source']
                         and r['type']=='benefit' and r['n']==x['n'] and r['N']==x['N']]
                self.assertEqual(len(matches),1,x)
                self.assertIn('95%',matches[0]['interval'])

    def test_linked_reports_and_different_denominators(self):
        for x,y in [('C155','T281'),('C253','T200'),('C254','T361')]:
            self.assertEqual(self.sources[x]['report'],self.sources[y]['report'])
        bpx=self.studies['bpx-601']['outcomes']
        for disease in ('pancreatic','prostate'):
            observations=[x for x in bpx if disease in x['group'].lower()]
            safety={x['N']for x in observations if x['type']=='harm'}
            efficacy={x['N']for x in observations if x['type']=='benefit'}
            self.assertTrue(safety and efficacy)
            self.assertLess(max(efficacy),min(safety))
        followup=[o for o in self.studies['zuma-3']['outcomes']
                  if o['group']=='Combined phase 1 and 2 recipients' and o['measure']=='Overall survival']
        self.assertTrue({'C38','C257'}<={o['ref']for o in followup})
        self.assertEqual(len({o['N']for o in followup}),1)
        self.assertGreater(len({o['cutoff']for o in followup}),1)
        self.assertTrue({'C69','C118','C255'}<=set(self.studies['znf384']['refs']))

    def test_reading_links(self):
        for item in keyed(self.a['findings']).values():
            self.assertTrue(item['text'] and item['meaning'] and item['links'])
            for url,label in item['links']:
                self.assertTrue(label)
                target=urlsplit(url)
                section,_,ident=target.path.partition('/')
                if section=='study':
                    self.assertIn(ident,self.studies)
                elif section=='variant':
                    self.assertIn(ident,self.variants)
                elif section=='compare':
                    params=parse_qs(target.query)
                    for k in ('left','right'):
                        self.assertIn(params[k][0],self.variants)
        references=(ROOT/'REFERENCES.md').read_text()
        self.assertEqual(set(re.findall(r'^### ([A-Z]\d+)$',references,re.M)),self.sources.keys())
        for path in [ROOT/'REFERENCES.md',ROOT/'data/dictionary.md',*ROOT.glob('methods/**/*.md')]:
            for dest in re.findall(r'\]\(([^)]+)\)',path.read_text()):
                if dest.startswith(('https://','<https://','#')):
                    continue
                link=urlsplit(dest)
                self.assertTrue((path.parent/link.path).is_file(),(path.name,dest))
                if link.path.endswith('REFERENCES.md') and link.fragment:
                    self.assertIn(link.fragment.upper(),self.sources)

    def test_comparisons(self):
        def pair(x):
            return x['study'],x['result']
        for group in ('appraisal','comparison_checks','contrasts'):
            labels=[pair(x)for x in self.a[group]]
            self.assertEqual(len(set(labels)),len(labels))
            self.assertEqual(set(labels),{pair(r) for r in self.a['contrasts']})
        for r in self.a['contrasts']:
            check,=[c for c in self.a['comparison_checks']if pair(r)==pair(c)]
            self.assertIn(r['ref'],self.studies[r['study']]['refs'])
            self.assertEqual(r['ref'],check['ref'])
            self.assertTrue(0 < float(r['low']) <= float(r['hr']) <= float(r['high']))
            for k in ('low','hr','high'):
                self.assertEqual(float(r[k]),check[k])
            self.assertTrue(check['resolution'] and check['locator'])
        for a in self.a['appraisals']:
            self.assertIn(a['ref'],self.studies[a['study']]['refs'])
            self.assertTrue(a['overall'] and a['locator'])

    def test_chapter_navigation(self):
        for group,field in (('chapters','id'),('cases','part'),('axes','id'),('parts','part')):
            for i,row in enumerate(self.a[group],1):
                self.assertEqual(row[field],i)
                self.assertNotIn('quiz',row)
        for chapter in self.a['chapters']:
            self.assertTrue(all(chapter[k] for k in ('title','lead','text','detail','limit','refs')))
        for case in self.a['cases']:
            self.assertTrue(all(case[k] for k in ('story','currentTitle','current','altTitle','alt','decision','refs')))
        self.assertEqual({p['part']for p in self.a['parts']},{p['part']for p in self.a['cases']})
        for term in load('glossary'):
            self.assertTrue(0 < term['chapter'] <= len(self.a['chapters']))

    def test_archives(self):
        html=(ROOT/'index.html').read_text(encoding='utf-8')
        for name in ('evidence','examples'):
            path=ROOT/'output/data'/f'CAR-T-{name}.zip'
            match=re.search(r'id="'+name+r'">([A-Za-z0-9+/=]+)</script>',html)
            self.assertIsNotNone(match)
            self.assertEqual(base64.b64decode(match.group(1)),path.read_bytes())
            with zipfile.ZipFile(path)as z:
                names=set(z.namelist())
                self.assertEqual(len(names),len(z.namelist()))
                manifest=z.read('SHA256SUMS.txt').decode().splitlines()
                self.assertEqual(names-{'SHA256SUMS.txt'},{x.split('  ',1)[1]for x in manifest})
                for row in manifest:
                    digest,filename=row.split('  ',1)
                    components=PurePosixPath(filename)
                    self.assertFalse(components.is_absolute() or set(components.parts)&{'..','agent_files','.git','target'})
                    self.assertNotIn('.PLAN.',filename)
                    payload=z.read(filename)
                    self.assertEqual(hashlib.sha256(payload).hexdigest(),digest)
                    self.assertNotIn(b'/Users/',payload)
                    self.assertNotIn(b'file:///',payload)
                    if filename.endswith('.csv'):
                        reader=csv.reader(StringIO(payload.decode('utf-8')))
                        fields=next(reader)
                        self.assertEqual(len(set(fields)),len(fields))
                        self.assertTrue(all(len(r)==len(fields) for r in reader),filename)
                if name=='evidence':
                    self.assertTrue({'REFERENCES.md','methods/report.md','methods/protocol.md','methods/results.md','methods/flow.md','methods/flow.json','methods/searches/README.md','data/dictionary.md','data/outcomes.csv'}<=names)
                    self.assertEqual(json.loads(z.read('methods/flow.json')),self.a['flow'])
                else:
                    self.assertTrue({'data/km.csv','expected.tsv','analysis.py','analysis.R','sources.csv'}<=names)


if __name__=='__main__':
    unittest.main()
