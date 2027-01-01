"""Rebuild the human-readable tables from the retained review decisions. No network needed."""

from collections import Counter, defaultdict
from hashlib import sha256
from io import StringIO
from pathlib import Path
import csv
import json
import re
from urllib.parse import urlsplit

if __package__:
    from .coverage import coverage
    from .screen import title_pass
    from .report import flow_summary, references, results
else:
    from coverage import coverage
    from screen import title_pass
    from report import flow_summary, references, results

ROOT = Path(__file__).resolve().parents[1]
DATE = "2026-12-29"
SEP = " | "


def load(name):
    return json.loads((ROOT/'data'/f'{name}.json').read_text(encoding='utf-8'))


def read(name):
    with (ROOT/'data'/f'{name}.csv').open(encoding='utf-8',newline='') as stream:
        return list(csv.DictReader(stream))


def table(columns, rows):
    names = columns.split()
    buf = StringIO(newline='')
    out = csv.writer(buf,lineterminator='\n')
    out.writerow(names)
    for row in rows:
        if isinstance(row,dict):
            row = [row[k] for k in names]
        fields = [SEP.join(x) if isinstance(x,list) else x for x in row]
        if len(fields)!=len(names):
            raise ValueError((columns,fields))
        out.writerow(fields)
    return buf.getvalue()


def key(url, pmid=''):
    if pmid:
        return 'MED:'+str(pmid)
    ref = urlsplit(url)
    if ref.hostname=='clinicaltrials.gov':
        return 'NCT:'+re.search('NCT[0-9]{8}',url)[0]
    name = ref.netloc+ref.path.rstrip('/')
    if ref.query and ref.hostname in {'dailymed.nlm.nih.gov','onlineprogram.hematology.org'}:
        name += '?'+ref.query
    return 'DOC:'+sha256(name.encode()).hexdigest()[:16]


def merge():
    atlas = dict(sources=[],studies=[],**load('chapters'))
    for name in ['tech','clinical','supplement','reading','regulatory','supplementary_sources','followup','direct','extensions','clinical_registry','negative','recovered','negative_followup','trial_profiles','other_technology','late_reports','last_week','title_followup']:
        for collection,items in load(name).items():
            if collection=='updates':
                for sid,update in items.items():
                    study = next(s for s in atlas['studies'] if s['id']==sid)
                    for field in ('refs','outcomes'):
                        study[field].extend(update[field])
            else:
                atlas.setdefault(collection,[]).extend(items)
    for name in ['cases','findings','appraisal','comparison_checks']:
        atlas[name]=load(name)
    for name in ['technology_audit','expanded','updates']:
        if (ROOT/'data'/f'{name}.json').exists():
            atlas[name]=load(name)
    atlas['crosswalk']=read('study_products')
    atlas['contrasts']=read('contrasts')
    atlas['searches']=read('searches')
    atlas['priority']=read('priority')
    atlas['access']=read('access')
    atlas['exclusions']=read('full_text_exclusions')
    atlas['checks']=read('independent_checks')
    atlas['registryReview']=read('registry_review')
    atlas['refresh']=read('refresh')
    atlas['recovery']=read('citation_recovery')
    original={r['ref']:r['report'] for r in atlas['recovery'] if r['ref']}
    atlas['sourcesByID']={s['id']:s for s in atlas['sources']}
    for source in atlas['sources']:
        source['report']=original.get(source['id']) or key(source['url'],source['pmid'])
    return atlas


def review_tables(atlas,tables):
    records=read('records')
    title_rows,title_codes,title_flow=title_pass(read('title_votes'))
    tables['title_screen']=table('report batch first second route basis',title_rows)
    atlas['titleCodes']=title_codes
    groups=defaultdict(list)
    main=set()
    for r in records:
        groups[r['report']].append(r['record'])
        main.add(r['report'])
    sources=defaultdict(list)
    links=defaultdict(list)
    profiles=defaultdict(list)
    requests=defaultdict(list)
    checks=defaultdict(list)
    papers=defaultdict(list)
    legs=defaultdict(list)
    for s in atlas['sources']:
        sources[s['report']].append(s)
    for domain,link in [('studies',links),('variants',profiles)]:
        for v in atlas[domain]:
            for sid in v['refs']:
                link[atlas['sourcesByID'][sid]['report']].append(v['id'])
    for row in read('targeted_screen'):
        requests['MED:'+row['pmid']].append(row)
    recovered_urls={x['url']:x['report'] for x in atlas['recovery'] if x['ref']}
    for row in atlas['checks']:
        report=recovered_urls.get(row['url']) or key(row['url'],row['pmid'])
        checks[report].append(row)
    for row in read('notices'):
        papers['MED:'+row['pmid']].append(row['relationship']+(' '+row['linked_pmid'] if row['linked_pmid'] else ''))
    for x in atlas['crosswalk']:
        role='comparator' if x['relationship']=='Comparator' else 'intervention'
        legs[x['study'],role].append(x['variant'])
    recovered={x['report']:x for x in atlas['recovery']}
    priorities={r['record']:r for r in atlas['priority']}
    expanded={r['report']:r for r in atlas.get('expanded',[])}
    registry={'NCT:'+r['id']:r for r in atlas['registryReview']}
    corrections={r['report']:r for r in read('notice_review')+read('screen_followup')}
    excluded={'MED:'+r['pmid']:r for r in atlas['exclusions']}
    all_reports = main|sources.keys()|requests.keys()|checks.keys()|priorities.keys()|excluded.keys()
    reports=[]
    selection=[]
    tray=Counter()
    article_status=Counter()
    scope=Counter()
    streams=Counter()
    index=[]
    for k in sorted(all_reports):
        src=sources[k]
        tracks={t for s in src for t in s['eligibility'].split('+') if t in ('A','B')}
        track='+'.join(sorted(tracks))
        p=priorities.get(k)
        check=checks[k]
        outcome='unreviewed'
        reason='No eligibility decision yet'
        if k in excluded:
            outcome='full-text exclusion'
            reason=excluded[k]['reason']+'. '+excluded[k]['scope']
        elif src:
            outcome='used' if track else 'context'
            reason=SEP.join(dict.fromkeys(s['reason'] for s in src))
        elif k in recovered:
            meta=recovered[k]
            outcome={'exclude':'initial exclusion','context':'context','awaiting':'pending'}[meta['decision']]
            reason=meta['reason']
        elif k in registry:
            meta=registry[k]
            outcome='registry audit'
            reason=meta['comparison']+' '+meta['limit']
        elif p:
            outcome={'context':'context','exclude':'initial exclusion','awaiting':'pending'}.get(p['reconciled'],'retrieve')
            reason=p['reason1'] if p['reviewer1']==p['reviewer2'] else p['decision_basis']
        elif check:
            outcome={'exclude':'initial exclusion','awaiting':'pending','context':'context'}.get(check[0]['track'],'retrieve')
            reason=check[0]['reason']
        elif requests[k]:
            decisions={r['decision']for r in requests[k]}
            outcome='context' if decisions=={'context'} else 'pending'
            reason=SEP.join(r['basis'] for r in requests[k])
        if k in expanded and not src and k not in excluded:
            note=expanded[k]
            outcome={'context':'context','exclude':'initial exclusion','awaiting':'pending'}.get(note['decision'],'mapped')
            reason=note['reason']
        if any(s.startswith(('Retracted Publication','RetractionIn','ExpressionOfConcernIn')) for s in papers[k]):
            if outcome=='used':
                raise ValueError('Check notice before inclusion '+k)
            outcome='notice hold'
            reason='Linked retraction or expression of concern. Check notice and article identity before any use.'
        if any(s.startswith(('RetractionOf','ExpressionOfConcernFor')) for s in papers[k]) and not src and outcome!='notice hold':
            outcome='context'
            reason='Editorial notice about another report. Review the linked article separately.'
        if k in corrections:
            meta=corrections[k]
            if track:
                raise ValueError('Review status before use '+k)
            outcome=meta['status']
            reason=meta['reason']+' See '+meta['source']+'.'
        origin='indexed' if k in main else 'additional'
        tray[outcome]+=1
        article_status[origin,outcome]+=1
        if track:
            scope[track]+=1
        sources_used=[s['id'] for s in src]
        candidates=SEP.join(dict.fromkeys(r['decision']for r in requests[k]))
        flags=SEP.join(papers[k])
        selection.append([k,origin,outcome,track,p['reconciled'] if p else '',candidates,
                          SEP.join(r['track'] for r in check),reason,flags,sources_used])
        access=list(dict.fromkeys([s['kind'] for s in src]+[r['basis'] for r in check]))
        if k in corrections:
            access.append('Publication status and version check')
        if k in title_codes:
            access.append('Paired title triage')
        if k in recovered:
            access.append(recovered[k]['locator'])
        if k in excluded:
            access.append('Selected full text')
        if p:
            access.append(p['stage'])
        if k in registry:
            access.append('Official registration and posting check')
        if k in expanded:
            access.append(expanded[k]['basis'])
        if requests[k] and not access:
            access.append('Targeted identification')
        url=(src[0]['url'] if src else check[0]['url'] if check else recovered[k]['url'] if k in recovered else record_url(k))
        reports.append([k,origin,groups.get(k,[]),sources_used,list(dict.fromkeys(links[k])),
                        list(dict.fromkeys(profiles[k])),url,access or ['Record only'],DATE,'Discovery metadata and original annotations. Source terms apply.'])
        if outcome!='unreviewed':
            index.append(dict(key=k,origin=origin,status=outcome,tracks=track,refs=sources_used,
                              studies=list(dict.fromkeys(links[k])),variants=list(dict.fromkeys(profiles[k])),
                              basis=reason,notices=flags,url=url,access=access))
    tables['reports']=table('report origin record_keys refs studies variants url basis retrieved reuse',reports)
    tables['selection']=table('report origin status used_for paired_priority targeted_screen independent_check basis notices refs',selection)
    # Keep concise provenance for untouched records without embedding source texts.
    used={r['key'] for r in index}
    atlas['backlog']=[k for k in sorted(main-used)]
    atlas['overlap']={k:v for k,v in groups.items() if len(v)>1}
    atlas['audit']=index
    for r in records:
        streams[r['record'].split(':')[0]]+=1
    hits=sum(int(s['exported']) for s in atlas['searches'])
    by_platform=defaultdict(set)
    for r in records:
        for block in r['searches'].split(SEP):
            by_platform[block.split('-')[0]].add(r['record'])
    flow={
        'as_of':DATE,'phase':'Interim systematic review · screening in progress',
        'title_screen':title_flow,'recovered':len(recovered),
        'index_unrouted':len(main-title_codes.keys()-priorities.keys()-recovered.keys()),
        'blocks':len(atlas['searches']),'hits':hits,'identifiers':len(records),
        'repeated_occurrences':hits-len(records),'doi_index_pairs':len(records)-len(main),
        'indexed_report_keys':len(main),'additional_report_keys':len(all_reports)-len(main),
        'report_keys':len(all_reports),'stream_keys':dict(streams),
        'platform_unique':{k:len(v) for k,v in by_platform.items()},
        'status':dict(sorted(tray.items())),
        'by_origin':{o:{s:article_status[o,s] for s in sorted(tray)}for o in ['indexed','additional']},
        'use':dict(sorted(scope.items())),
        'priority_groups':dict(Counter('Additional clinical studies' if r['batch'].startswith('trials-') else 'Enriched trial search' if r['batch']=='enriched' else 'Initial priority sample' for r in priorities.values())),
        'expanded':len(expanded),'priority':len(priorities),'priority_agree':sum(r['reviewer1']==r['reviewer2'] for r in priorities.values()),
        'priority_route':dict(Counter(r['reconciled'] for r in priorities.values())),
        'independent_checks':len(atlas['checks']),'checked_and_cited':sum(bool(checks[k]) and bool(sources[k]) for k in all_reports),
        'technology_checks':len(atlas['technology_audit']),
        'profiles_checked':len({x['variant']for x in atlas['technology_audit']}),
        'profiles':len(atlas['variants']),'stages':dict(Counter(v['stage'] for v in atlas['variants'])),
        'features':sum(len(v['features']) for v in atlas['variants']),
        'registrations_pending':len(atlas['pending']),'registrations_checked':len(atlas['registryReview']),
        'clinical_profiles':len(atlas['studies']),
        'outcomes':sum(len(s['outcomes'])for s in atlas['studies']),
        'outcome_types':dict(Counter(o['type']for s in atlas['studies']for o in s['outcomes'])),
        'decisions':len(atlas['decisions']),'source_locators':len(atlas['sources']),
        'unique_cited':len({s['report'] for s in atlas['sources']}),
        'cited_abstracts':len({s['report']for s in atlas['sources'] if 'abstract' in s['kind'].lower()}),
        'cited_notices':len({s['report']for s in atlas['sources']if 'correction' in s['kind'].lower()}),
        'included_article_or_record':sum(bool(s[3])for s in selection if s[2]=='used')
    }
    atlas['flow']=flow
    return legs


def record_url(k):
    if k.startswith('DOC:') or k.startswith('UNRESOLVED:'):
        return ''
    kind,code=k.split(':',1)
    if kind=='NCT':
        return 'https://clinicaltrials.gov/study/'+code
    if kind=='MED':
        return 'https://pubmed.ncbi.nlm.nih.gov/'+code+'/'
    if kind=='EUCTR':
        return 'https://www.clinicaltrialsregister.eu/ctr-search/search?query='+code
    if kind=='PMC':
        return 'https://pmc.ncbi.nlm.nih.gov/articles/'+code+'/'
    if kind=='OA':
        return 'https://openalex.org/'+code
    return 'https://europepmc.org/article/'+kind+'/'+code


def exports(atlas):
    tables = {}
    product_links = review_tables(atlas,tables)
    defs=atlas['sourcesByID']
    tables['sources']=table('id report title author year kind url pmid locator eligibility reason retrieved reuse',
        ({**s,'retrieved':DATE,'reuse':'Citation and commentary. Source terms apply.',
          'locator':s['locator'] + ''.join(f" {m['label']} (checked 1 January 2027) {m['url']}"
                                           for m in s.get('materials', []))} for s in atlas['sources']))
    axis_rows,trial_rows=coverage(atlas,read('profile_context'),read('version_links'))
    tables['coverage']=table('variant setting stage axis status terms refs reports trials',axis_rows)
    tables['profile_trials']=table('variant registry basis',trial_rows)
    tables['variants']=table('id name stage indication target origin format change purpose observed limit refs',atlas['variants'])
    tables['technologies']=table('id title question summary example limit refs',atlas['axes'])
    tables['features']=table('variant axis term note ref report',
        ({**f,'variant':v['id'],'report':defs[f['ref']]['report']}for v in atlas['variants'] for f in v['features']))
    tables['aliases']=table('variant label type',([v['id'],a,'Display name' if i==0 else 'Discovery term']
        for v in atlas['variants'] for i,a in enumerate([v['name'],*v['aliases']])))
    tables['decisions']=table('id brand generic target country first stage body ref',atlas['decisions'])
    tables['studies']=table('id name registry disease design intervention comparator population summary limits refs',atlas['studies'])
    tables['registrations_pending']=table('id name registry disease design intervention comparator population summary limits refs',atlas['pending'])
    tables['report_links']=table('report ref entity id link',
        ([defs[ref]['report'],ref,field,s['id'],'Study or product reference. A shared citation need not imply identical populations.']
        for field in ['studies','variants','pending'] for s in atlas[field] for ref in s['refs']))
    tables['arms']=table('study role description profiles',
        ([s['id'],kind,s[kind],product_links[s['id'],kind]]
        for s in atlas['studies'] for kind in ('intervention','comparator')))
    outcomes=[]
    groups={}
    for s in atlas['studies']:
        for i,o in enumerate(s['outcomes'],1):
            lookup=(s['id'],o['ref'],o['group'],o['origin'],o['cutoff'])
            pop=groups.setdefault(lookup,'p'+str(len(groups)+1).zfill(4))
            measures={**o,'id':s['id']+'-'+str(i).zfill(3),'study':s['id'],'population':pop,
                      'report':defs[o['ref']]['report'],'locator':defs[o['ref']]['locator']}
            outcomes.append(measures)
            o.update({k:measures[k]for k in ('id','population')})
    tables['populations']=table('population study ref group origin cutoff',([ident,*pop]for pop,ident in groups.items()))
    for name,rows in [('outcomes',outcomes),('harms',[r for r in outcomes if r['type']=='harm'])]:
        tables[name]=table('id study report ref type measure group population origin time n N result interval cutoff note locator',rows)
    tables['bias']=table('study sources initial_appraisal scope',([v['id'],v['refs'],v['bias'],'Narrative study-level assessment. Formal review pending.']for v in atlas['studies']))
    tables['certainty']=table('study sources interpretation scope',([v['id'],v['refs'],v['confidence'],'Clinical interpretation only. Formal grading pending.']for v in atlas['studies']))
    tables['comparison_checks']=table('study result ref hr low high analysis source locator assignment missingness ascertainment reporting conflicts certainty reason resolution',atlas['comparison_checks'])
    tables['direct_appraisal']=table('study ref result confounding selection classification deviations missing measurement reporting overlap overall locator',atlas['appraisals'])
    tables['result_appraisal']=table('study result pmid locator assignment deviations missing measurement reporting overall precision transfer overlap limitations',atlas['appraisal'])
    tables['evidence_links']=table('entity id sources',([k,row.get('id',row.get('part')),row['refs']] for k in ('chapters','cases','axes','findings')for row in atlas[k])) if 'cases' in atlas else ''
    return {**{'data/'+k+'.csv':v.encode() for k,v in tables.items()},
            'methods/flow.md':flow_summary(atlas['flow']).encode(),
            'methods/results.md':results(atlas).encode(),
            'REFERENCES.md':references(atlas).encode(),
            'methods/flow.json':(json.dumps(atlas['flow'],ensure_ascii=False,indent=2,sort_keys=True)+'\n').encode()}


if __name__=='__main__':
    atlas=merge()
    data=exports(atlas)
    for path,raw in data.items():
        (ROOT/path).write_bytes(raw)
    print(json.dumps(atlas['flow'],indent=2))
