const recipe={
 ADSL:['Subject-level analysis','Who was randomized, who started treatment, and did they receive the assigned product?','Keep all randomized participants. Begin the safety population at the first positive exposure. Retain the planned and actual arms independently.',
 'Anchor on DM. Resolve DS randomization. Sort positive EX by date and sequence. Derive first and last exposure, population flags and baseline molecular strata. Join once per person.',
 '002 has no positive dose. 003 has the other product. Neither discrepancy changes the planned assignment.',
 'Assert one row per study and participant. Compare randomization, dose evidence and the missing-dose EC records with the exposure ledger.'],
 ADAE:['Treatment-emergent adverse events','Which adverse events start or worsen in the period of interest?','A new episode or increased grade of a linked pre-dose event qualifies between first dose and the chosen end, inclusive. A month-only onset can qualify by possible overlap.',
 'Bound a partial onset by its first and last possible calendar dates, cap by a known end, then intersect with the risk interval. Compare linked grades. Store the analysis start and imputation flag separately.',
 '001 has a pre-existing episode, a grade increase, repeat symptoms and two events on days 30 and 31 after the last dose. 009 has an incomplete date.',
 'Test both boundaries. Reconcile event records to AESEQ. Deduplicate people within each reported category and preserve full episode counts.'],
 ADLB:['Laboratory baseline, visits and toxicity','How much did the standardized count change at the selected visit?','Only a nonmissing result before dose or explicitly pre-dose on the same day can serve as baseline. Select one post-dose row within each window. Grade low neutrophil and platelet counts using teaching bands.',
 'Group by person, test and unit. Select the reference. Compute CHG = AVAL − BASE and PCHG = 100 × CHG / BASE only for a nonzero reference. Choose the nearest visit, then break ties and use sequence. For worst grade use all numeric post-dose values.',
 '001 has three baseline candidates and an equal-distance day-29 tie. 004 has a zero baseline. 006 has a bound and a clotted sample. 007 has no laboratory measurements.',
 'Check unique baseline, missing percentages at zero and one selected result per window. Verify the worst grade independently from the analysis visit flag.'],
 ADVS:['Vital signs analysis','What is the weight or temperature change at the selected visit?','Apply the same pre-dose timing and visit rules within each measurement and unit. Preserve all available results.',
 'Reshape paired source measurements to VS. Parse the collected date, standardize units, select baseline and compute the difference at observed time. Map actual days to the nearest scheduled visit.',
 'A missing visit contributes no change. A person can have two different parameters on the same date. 007 has no vital sign transfers.',
 'Check the pair of source measures, no cross-unit baseline and no duplicate subject–parameter–visit flag. Absolute change is preferable for temperature on a Celsius scale.'],
 ADRS:['Response and complete remission','What proportion of randomized participants had a qualifying remission by day 60?','Use all randomized people by planned arm. By default count CR, CRh or CRi for the broad response flag and only CR for the strict flag. Missing response counts as no for the rate.',
 'Inspect adequate RS rows through the inclusive landmark. Derive one RESP and one CR record per person alongside visit-level data. The rate is the sum of Y flags divided by randomized participants.',
 '009 first responds on the last eligible day. 011 achieves strict CR after day 60. The latter can enter duration of response even when day-60 strict CR is N.',
 'Check agreement with the dated assessment. The strict numerator must be a subset of the broad numerator. Distinguish NE from confirmed nonresponse in visit records.'],
 ADEX:['Exposure duration','How many calendar days was a participant exposed?','Count inclusive days in documented positive-dose intervals. Distinguish the number of tablets, interval length and time between first and last doses.',
 'Sort intervals by start date. Add only days later than the previous running maximum end. Sum the union within subject so overlapping days are counted once.',
 'An interrupted course can have fewer exposed days than its calendar span. A nonstarter has no ADEX interval and contributes zero treated days in this check.',
 'Reconcile ADEX to EX and collected EC, preserve missed administrations and test start ≤ end. Verify the union cannot exceed the calendar span.'],
 ADCM:['Medication timing','Which medication courses began before treatment or overlapped dosing?','A pre-treatment start and an on-treatment overlap are separate, nonexclusive indicators. For a missing end, require observed initiation inside treatment to confirm overlap here.',
 'Compare CMSTDTC with TRTSDT. For a dated course check start ≤ TRTEDT and end ≥ TRTSDT. Classify subsequent anticancer therapy using its recorded purpose, independently of overlap.',
 '001 starts supportive medication before first dose and continues into treatment. The subsequent regimen begins after the initial study product stops.',
 'Compare course and participant counts. Check unknown ends separately and avoid using a medication start alone to identify all overlaps.'],
 ADTTE:['Time-to-event analysis','What happens when the origin, event definition or censoring strategy changes?','Create one duration per eligible participant and endpoint. Qualify responders before starting conditional clocks. Count both calendar endpoints.',
 'Restrict observed evidence to the cutoff, apply any earlier intercurrent-event cap, identify the first qualifying event and otherwise select the last allowed evidence. Use ADT − STARTDT + 1 and record the reason.',
 '002 dies early. 013 dies after transplant without relapse. 014 misses two visits. 016 starts a subsequent regimen before relapse. 001 shows four different durations.',
 'Check source pointers and reason ordering. A future observation cannot establish earlier follow-up. Independently rebuild risk sets on tied event days.']
};
let analysisTest='NEUT',vitalTest='WEIGHT',analysisVisit=29,chosenLab='',changedReport='';
function labEditor() {
  const candidates=raw.RAWLAB.filter((r,i)=>r.ID===state.person && (analysisTest==='NEUT'?'ANC':'PLT')===r.ANALYTE && r.UNIT &&
    Number.isFinite(+D.raw.RAWLAB[i].RESULT) && D.raw.RAWLAB[i].RESULT!==null &&
    Study.day(r.DRAW)<=selected().a.TRTSDT && !raw.RAWLAB.some(x=>x.ID===r.ID&&x.ACCESSION===r.ACCESSION&&x.ANALYTE===r.ANALYTE&&x.REV>r.REV));
  if(!candidates.length)return hint('No editable baseline measurement for this person and test. Try 001.','src');
  const r=candidates.find(v=>v.ROWID===chosenLab)||candidates.at(-1);
  const original=D.raw.RAWLAB.find(x=>x.ROWID===r.ROWID);
  function update(result){
    const next=result===''?null:+result===+original.RESULT?original.RESULT:String(Number(result));
    chosenLab=r.ROWID;
    if(next!=null&&(!Number.isFinite(+next)||+next<0)){toast('Enter a nonnegative count or leave the result blank.');return;}
    const before=selected().analysis.ADLB.find(x=>x.PARAMCD===analysisTest&&x.ABLFL==='Y')?.AVAL;
    raw={...raw,RAWLAB:raw.RAWLAB.map(x=>x===r?{...x,RESULT:next}:x)};
    edited=raw.RAWLAB.some((x,i)=>x.RESULT!==D.raw.RAWLAB[i].RESULT);
    recalc({},true);
    const after=selected().analysis.ADLB.find(x=>x.PARAMCD===analysisTest&&x.ABLFL==='Y')?.AVAL;
    changedReport=r.ROWID+' · '+pretty(r.RESULT)+' → '+pretty(next)+' '+r.UNIT+'. Selected reference '+pretty(before)+' → '+pretty(after)+' in 10⁹/L.';
    if($('editNotes'))$('editNotes').textContent=changedReport;
  }
  return `<div class="flow"><div class="filterbar">
    ${combo('Source result',r.ROWID,candidates.map(x=>[x.ROWID,x.ROWID+' · '+x.DRAW+' · r'+x.REV]),v=>{chosenLab=v;changedReport='';render();},'wide','editLabRow')}
    ${input('Value ('+r.UNIT+')',r.RESULT,()=>{},'type="number" min="0" step="any" id="labValue"')}
    ${btn('Apply value',()=>{const el=$('labValue');if(!el.reportValidity())return;update(el.value);},'btn primary')}
    ${btn('Restore row',()=>update(original.RESULT),'btn')}</div><div id="editNotes" class="small sea" role="status">${edited?(changedReport.startsWith(r.ROWID+' ')?h(changedReport):'This session contains edited laboratory results.'):'The original source values are active.'}</div>
    <p class="small muted">Try zero or clear the field to simulate missingness. Only this in-memory laboratory copy changes. The adjudicated response stays fixed. Reopening the file restores the original study.</p></div>`;
}
function liveChange(n){
  const lab=n==='ADLB',test=lab?analysisTest:vitalTest;
  const rows=(selected().analysis[n]||[]).filter(r=>r.PARAMCD===test);
  const ref=rows.find(r=>r.ABLFL==='Y'),chosen=rows.find(r=>r.AVISITN===analysisVisit&&r.ANL01FL==='Y');
  const guide=!chosen?'No measured value in this window.':!ref?'Change is missing without an eligible baseline.':
    ref.AVAL===0?'A zero baseline permits a difference, but percentage change is undefined.':
    test==='TEMP'?'Use the absolute difference for a Celsius temperature.':
    'Percentage change = 100 × change / baseline.';
  const val=(r,k,unit='')=>r&&r[k]!=null?recordBtn(r,k,fmt(r[k],4)+unit):'—';
  return `<div class="flow" id="liveChange" aria-live="polite">${table(['Baseline','Target day','Selected day','Value','Change','% change'],[[
    val(ref,'AVAL'),analysisVisit,chosen?val(chosen,'ADY'):'—',val(chosen,'AVAL'),val(chosen,'CHG'),test==='TEMP'?'—':val(chosen,'PCHG','%')]])}
    <p class="small muted">${h(rows[0]?.PARAM||test)} · ${guide}</p></div>`;
}
function changeControls(n){
  const lab=n==='ADLB';
  return `<div class="filterbar">${combo('Parameter',lab?analysisTest:vitalTest,lab?{NEUT:'Neutrophils',PLAT:'Platelets'}:{WEIGHT:'Weight',TEMP:'Temperature'},v=>{if(lab)analysisTest=v;else vitalTest=v;chosenLab='';render();},'','testSelect')}
    ${ruleSelect('Baseline','baseline',{latest:'Latest eligible',prior:'Before dose date',first:'Earliest eligible'})}
    ${combo('Target day',analysisVisit,[8,15,29,57,85],v=>{analysisVisit=+v;render();},'','visitDay')}
    ${ruleSelect('Window ± days','window',[0,1,2,3,5,7])}
    ${ruleSelect('Equal-distance tie','tie',{early:'Earlier first',late:'Later first'})}</div>`;
}
function analysisOutput(n){
  const p=selected(),ad=p.analysis[n]||[],s=p.s,a=p.a;
  const cols={ADSL:['USUBJID','TRT01P','TRT01A','ITTFL','SAFFL','RANDDT','TRTSDT','TRTEDT','FLT3','NPM1'],
    ADAE:['AESEQ','AEDECOD','AESTDTC','ASTDT','ASTDTF','ASTDY','AETOXGR','TRTEMFL','AESER','AEREL'],
    ADLB:['ADY','AVISIT','AVAL','ABLFL','BASE','CHG','PCHG','ANL01FL','ATOXGR','WORSTFL','SRCSEQ'],
    ADVS:['ADY','AVISIT','AVAL','ABLFL','BASE','CHG','ANL01FL','SRCSEQ'], ADEX:['EXTRT','ADT','AENDT','AVAL','EXDOSE','EXDOSU','SRCSEQ'],
    ADCM:['CMTRT','CMCAT','ASTDT','AENDT','PREFL','ONTRTFL','SRCSEQ'],ADRS:['PARAMCD','AVALC','ADT','ANL01FL','SRCSEQ'],
    ADTTE:['PARAMCD','STARTDT','ADT','AVAL','CNSR','EVNTDESC','SRCDOM','SRCSEQ']}[n];
  let show=ad,chosen=ad[0],field,stat='',calc='',more='',source=[];
  const groupButton=(label,rows,explanation)=>btn(h(label),()=>contributionDialog(n+' · '+label,rows,explanation),'link');
  if(n==='ADSL'){
    source=[s.DM[0],...s.DS.filter(r=>r.DSDECOD==='RANDOMIZED'),...s.EC,...s.EX,...s.GF,...s.SC];
    field='SAFFL';calc=meta(a).detail+' SAFFL = '+a.SAFFL+'. ITTFL = '+a.ITTFL+'. Assigned '+a.TRT01P+', observed '+(a.TRT01A??'no exposure')+'.';
    stat=table(['Planned','Randomized','Exposed','Actual differs','No dose'],['Experimental','Control'].map(arm=>{
      const subset=M.adam.ADSL.filter(r=>r.TRT01P===arm&&r.ITTFL==='Y');
      return [arm,...[subset,subset.filter(r=>r.SAFFL==='Y'),subset.filter(r=>r.TRT01A&&r.TRT01A!==arm),subset.filter(r=>!r.TRT01A)].map(x=>groupButton(x.length,x,'Planned arm '+arm+'. Each row represents a distinct person.'))];
    }));
  }else if(n==='ADAE'){
    source=[...s.AE,...s.EX];field='TRTEMFL';chosen=ad.find(r=>r.TRTEMFL)||ad[0];
    const set=Study.safety(M).All;
    calc=ad.filter(r=>r.TRTEMFL==='Y').length+' flagged of '+ad.length+' episode rows. '+(chosen?meta(chosen).detail:'');
    stat=btn(set.n+' / '+set.N+' treated people ('+percent(set.n,set.N)+') · '+set.rows.length+' qualifying episodes',()=>safetyDetail('Any qualifying event',set,'All'),'link');
    more=link('Inspect safety tables','safety','inline-link');
  }else if(['ADLB','ADVS'].includes(n)){
    const code=n==='ADLB'?analysisTest:vitalTest;
    show=ad.filter(r=>r.PARAMCD===code);field='CHG';
    const d=n.slice(2);
    source=s[d].filter(r=>r[d+'TESTCD']===code);
    chosen=show.find(r=>r.AVISITN===analysisVisit&&r.ANL01FL==='Y');
    const b=show.find(r=>r.ABLFL==='Y'),w=show.find(r=>r.WORSTFL==='Y'),candidates=show.filter(r=>r.AVISITN===analysisVisit);
    calc='Reference '+(b?pretty(b.AVAL)+' on '+Study.iso(b.ADT):'missing')+'. Day '+analysisVisit+' candidates by actual day '+(candidates.map(x=>x.ADY).join(', ')||'none')+'. '+
      (chosen?'Chosen day '+chosen.ADY+'. '+meta(chosen).why.CHG+(n==='ADLB'?' '+meta(chosen).why.PCHG:''):'No usable record in window. ')+
      (w?' Worst illustrative grade '+w.ATOXGR+' on day '+w.ADY+'.':'');
    stat=table(['Actual arm','Nonmissing changes','Mean change','Sum of changes'],['Experimental','Control'].map(arm=>{
      const rows=M.adam[n].filter(r=>r.PARAMCD===code&&r.SAFFL==='Y'&&r.TRT01A===arm&&r.AVISITN===analysisVisit&&r.ANL01FL==='Y'&&r.CHG!=null);
      const sum=rows.reduce((v,r)=>v+r.CHG,0);
      return [arm,groupButton(rows.length,rows,'One eligible change per participant. Denominator excludes missing changes.'),groupButton(fmt(sum/rows.length,4),rows,'Mean = '+fmt(sum,5)+' / '+rows.length),fmt(sum,5)];
    }));
    more=n==='ADLB'?row(link('Worst grade shifts','safety','inline-link')+link('Trace a change','lineage/lab','inline-link')):'';
  }else if(n==='ADRS'){
    source=s.RS;chosen=ad.find(r=>r.PARAMCD==='RESP');field='AVALC';
    calc=chosen?meta(chosen).detail:'No visit.';
    stat=table(['Planned arm','Response by day 60','Strict CR by day 60'],['Experimental','Control'].map(arm=>[arm,...['RESP','CR'].map(code=>{
      const r=M.adam.ADRS.filter(r=>r.PARAMCD===code&&r.TRT01P===arm&&r.ITTFL==='Y'),yes=r.filter(v=>v.AVALC==='Y').length;
      return groupButton(yes+' / '+r.length+' · '+percent(yes,r.length),r,'Count Y among randomized participants. Inspect any N with no evaluable visit.');
    })]));
    const grouped=M.adam.ADRS.filter(r=>r.PARAMCD==='RESP').reduce((groups,r)=>{
      const visits=meta(r).parents.filter(x=>meta(x).name==='RS');
      const group=r.AVALC==='Y'?'Remission':!visits.length?'No assessment':visits.every(x=>x.RSSTRESC==='NE')?'Unevaluable only':'Evaluable without remission';
      (groups[group]??=[]).push(r);return groups;
    },{});
    more=head('What does the response flag mean?')+
      table(['Evidence through day 60','RESP flag','Randomized participants'],Object.entries(grouped).map(([g,rs])=>[
        h(g),rs[0].AVALC,groupButton(rs.length,rs,g+'. Each participant remains in the rate denominator. Inspect the visit evidence before interpreting the flag.')]))+
      hint('A missing form and an unevaluable assessment are distinct. They contribute the same binary value here. Inspect the observed RS categories before interpreting a negative flag.','sd')+
      row(link('Trace the rate','lineage/response','inline-link'))+studyNote(1)+studyNote(5);
  }else if(n==='ADEX'){
    source=[...s.EC,...s.EX];field='AVAL';calc='Exclusive of interruptions, '+Study.intervals(ad)+' observed days across '+ad.length+' intervals. '+(ad.length?'First-to-last calendar span = '+(a.TRTEDT-a.TRTSDT+1)+'.':'No dose.');
    stat=table(['Actual arm','Treated','Total days','Mean days'],['Experimental','Control'].map(arm=>{
      const r=M.adam.ADSL.filter(v=>v.TRT01A===arm);
      const total=r.reduce((n,x)=>n+Study.intervals(M.patients[x.USUBJID].analysis.ADEX||[]),0);
      return [arm,r.length,groupButton(total,M.adam.ADEX.filter(v=>v.TRT01A===arm),'Union of all inclusive intervals per participant.'),fmt(total/r.length)];
    }));
  }else if(n==='ADCM'){
    source=[...s.CM,...s.EX];field='ONTRTFL';calc=ad.filter(x=>x.ONTRTFL==='Y').length+' treated-period courses. '+(chosen?meta(chosen).detail:'');
    const on=M.adam.ADCM.filter(r=>r.ONTRTFL==='Y');
    stat=groupButton(new Set(on.map(x=>x.USUBJID)).size+' people with '+on.length+' overlapping courses',on,'Includes all courses meeting the on-treatment overlap condition.');
  }else{
    chosen=ad.find(r=>r.PARAMCD===prefs.endpoint);field='AVAL';
    source=chosen?meta(chosen).parents.filter(r=>meta(r).name!=='ADSL'):[...s.RS,...s.DS];calc=chosen?meta(chosen).detail:M.excluded.find(z=>z.ep===prefs.endpoint&&z.id===state.person)?.reason;
    const fit=fits();stat=survivalSummary(fit);
    more=row(btn('Open survival simulator',()=>{endpointTab='aml';go('survival');},'btn mini primary')+btn('Risk and model inputs',()=>modelDialog(fit),'btn mini'));
  }
  return box(head('1  Source observations',tag(state.person,'sd'))+
    (source.length?sourceTable(source):hint('No source observation for this subject and parameter. The subject is retained in ADSL.','src'))+
    head('2  Apply the specification')+`<p>${h(recipe[n][3])}</p>`+hint(h(calc),'ad')+
    head('3  '+n+' records',btn('Open in explorer',()=>jumpTable(n,state.person),'btn mini'))+
    records(show,cols,{isSelected:(r,k)=>r===chosen&&k===field})+
    (chosen?recordBtn(chosen,field,'Inspect '+field+' and upstream evidence','btn mini'):'')+
    head('4  Statistical output')+stat+more,'flow');
}
pageMap.derive=()=>{
  const n=Object.hasOwn(recipe,arg)?arg:'ADLB',spec=recipe[n];
  const config=n==='ADSL'?'':n==='ADAE'?`<div class="filterbar">${aeControls()}</div>`:['ADLB','ADVS'].includes(n)?changeControls(n):n==='ADRS'?ruleSelect('Response rule','response',{broad:'CR, CRh or CRi',strict:'CR only'}):'';
  return titleBlock('Analysis / live derivations','Derivation lab','Choose a dataset, follow one person through the algorithm, then inspect the cohort result. Changes are temporary and shared across the workbench.',resetButton())+
    tabs(Object.keys(recipe).map(k=>[k,k,adNames[k]+' · '+grainFor(k)]),n,k=>go('derive/'+k))+
    box(spread(`<div><div class="eyebrow">${h(n)} · ${h(AD_SPECS[n][0])}</div><h2>${h(spec[0])}</h2></div>`+patientPick())+
      `<p><b>${h(spec[1])}</b></p>`+hint('<b>Teaching SAP</b> '+h(spec[2])+(n==='ADTTE'?' '+h(timeSpecification(prefs.endpoint)):''),'ad')+
      config+(n==='ADLB'?labEditor():'')+(['ADLB','ADVS'].includes(n)?liveChange(n):'')+(n!=='ADTTE'?impactLine():'')+
      detail('Designed edge cases',`<p>${h(spec[4])}</p>`+caseButtons()),'flow')+
    (n==='ADTTE'?tteSettings():'')+analysisOutput(n)+
    box(head('5  Verification and code',link('Full analysis','code/analysis','btn mini'))+
      hint(h(spec[5]),'out')+(n==='ADLB'?link('Field guide · day-29 changes','code/day29','inline-link small'):'')+analysisCode(n)+refs(['aAdam',...(n==='ADTTE'?['aTte','aEln']:[])]),'flow');
};
