"""Profiles, feature coverage and registration links. No linkage based solely on a target."""

from collections import defaultdict
import re


def coverage(atlas, contexts, links):
    by_id={s['id']:s for s in atlas['studies']}
    settings={x['variant']:x['setting'] for x in contexts}
    trials=defaultdict(dict)
    for v in atlas['variants']:
        for code in re.findall(r'NCT\d{8}', ' '.join(v['aliases'])):
            trials[v['id']][code]='Profile identifier'
    for row in atlas['crosswalk']:
        s=by_id[row['study']]
        # A compound registry label may include an unrelated follow-up or a control.
        match=re.fullmatch(r'(NCT\d{8})(?: · (?:EudraCT|follow-up) .*)?',s['registry'])
        if match:
            trials[row['variant']][match[1]]='Study profile · '+s['id']
    for vid,code in [('v-allo501','NCT03939026'),('v-cema-cel','NCT04416984')]:
        trials[vid][code]='ALPHA or ALPHA2 · T18'
    atlas['versionLinks']=links
    axis_rows=[]
    trial_rows=[]
    brief={}
    for v in atlas['variants']:
        vid=v['id']
        codes=sorted(trials[vid])
        trial_rows.extend([vid,c,trials[vid][c]] for c in codes)
        statuses={}
        for axis in atlas['axes']:
            k=axis['id']
            terms=[f for f in v['features'] if f['axis']==k]
            refs=list(dict.fromkeys(f['ref'] for f in terms))
            status='Reported' if terms else 'Not extracted'
            if not terms and k in (1,4):
                descriptor=v['origin' if k==1 else 'format']
                if 'unconfirmed' in descriptor.lower() or 'not established' in descriptor.lower():
                    status='Unclear'
                elif 'not specified in the extracted abstract' in descriptor.lower():
                    status='Not stated in abstract'
            if not terms and k==15 and v['stage'] in ('Cell model','Animal model','Preclinical model','Patent disclosure'):
                status='Not applicable to clinical care'
            if (vid,k) in {('v-fr-gamma',6),('v-cema-cel',9),('v-gpc3-first',10)} and terms:
                status='Reported absence of a component'
            if status not in ('Reported','Not extracted'):
                statuses[k]=status
            reports=list(dict.fromkeys(atlas['sourcesByID'][rid]['report']for rid in refs))
            axis_rows.append([vid,settings[vid],v['stage'],k,status,[f['term']for f in terms],refs,reports,codes])
        brief[vid]=dict(setting=settings[vid],trials=codes,status=statuses)
    atlas['contexts']=brief
    return axis_rows,trial_rows
