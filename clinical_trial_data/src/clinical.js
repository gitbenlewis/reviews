function studyNote(i,open=false) {
  const n=D.trial.notes[i];
  return detail(h(n.title),`<p>${annotated(n.body)}</p>`+refs(n.refs.map(k=>k==='oELN'?'cELN':k==='oMRD'?'cMRD':k)),open);
}
const cases=[['001','Assay to death'],['002','Never dosed'],['003','Other kit'],['004','Zero baseline'],['005','Failed assay'],['006','Lab limits'],['007','No labs'],['008','Tied death'],['009','Partial date'],['013','Death after transplant'],['014','Missing visits'],['016','New therapy']];
const caseButtons=()=>row(cases.map(([k,t])=>btn(k+' · '+t,()=>{state.person='LUMEN-301-'+k;save();render();},'pill '+(short(state.person)===k?'selected':''))).join(''),'tools');
function historyData(person) {
  const {s,a,analysis}=person, d=Study.day, entries=[];
  const add=(track,r,start,end,label,tone='sd',k=null)=>{
    const [lo,hi]=Study.range(start);
    if(lo==null)return;
    const reportedEnd=d(end);
    entries.push({track,r,lo,hi,reportedEnd,end:Math.max(lo,reportedEnd??hi),label,tone,k:k||important(r),start});
  };
  for(const r of s.DS)add(0,r,r.DSSTDTC,null,r.DSDECOD,r.DSDECOD==='DEATH'?'warn':'sd');
  for(const r of s.GF)add(1,r,r.GFDTC,null,r.GFSYM+' '+(r.GFSTRESC||'unknown'),'ad');
  for(const r of s.EX)add(2,r,r.EXSTDTC,r.EXENDTC,r.EXTRT+' · '+r.EXDOSE+' '+r.EXDOSU,'out');
  for(const r of s.LB)add(3,r,r.LBDTC,null,r.LBTESTCD+' '+(r.LBSTRESC||r.LBSTAT||'—')+' '+(r.LBSTRESU||''),'sd');
  for(const r of s.VS)add(4,r,r.VSDTC,null,r.VSTESTCD+' '+r.VSSTRESN+' '+r.VSSTRESU,'sd');
  for(const r of s.AE)add(5,r,r.AESTDTC,r.AEENDTC,r.AEDECOD+' · grade '+r.AETOXGR,'warn');
  for(const r of s.RS)add(6,r,r.RSDTC,null,r.RSSTRESC,r.RSSTRESC==='RELAPSE'?'warn':'ad');
  for(const r of s.CM)add(7,r,r.CMSTDTC,r.CMENDTC,r.CMTRT,'src');
  for(const r of s.PR)add(8,r,r.PRSTDTC,null,r.PRTRT,'src');
  for(const r of s.SS)add(9,r,r.SSDTC,null,r.SSSTRESC,'sd');
  for(const r of analysis.ADTTE)if(r.PARAMCD===prefs.endpoint)add(10,r,Study.iso(r.ADT),null,r.PARAMCD+' · '+r.EVNTDESC,'out','AVAL');
  return entries.sort((i,j)=>i.lo-j.lo||i.track-j.track);
}
const lanes=['Disposition','Biomarkers','Exposure','Lab results','Vital signs','Adverse events','Response','Other therapy','Transplant','Vital status','Analysis end'];
function timeline(entries,subject) {
  const origin=subject.RANDDT,min=Math.min(origin-9,...entries.map(x=>x.lo)),max=Math.max(origin+25,...entries.map(x=>x.end));
  const w=890,X=t=>139+712*(t-min)/(max-min),Y=i=>35+32*i;
  let lines='',marks='',axis='';
  for(let i=0;i<lanes.length;i++){
    if(i%2===0)lines+=`<rect x="0" y="${Y(i)-15}" width="885" height="30" rx="4" fill="var(--tint)" opacity=".58"/>`;
    lines+=`<text x="9" y="${Y(i)+4}">${lanes[i]}</text><path d="M136 ${Y(i)}H861" stroke="var(--line)"/>`;
  }
  const inc=max-origin<55?10:max-origin<250?30:90;
  for(let n=0;n<=max-origin;n+=inc){
    const x=X(origin+n);
    axis+=`<path d="M${x} 16V373" stroke="var(--line2)" stroke-dasharray="3 4"/><text x="${x}" y="390" text-anchor="middle">${n?'+'+n:'Rand.'}</text>`;
  }
  const cut=Study.day(prefs.cutoff);
  if(cut>=min&&cut<max)axis+=`<rect x="${X(cut)}" y="16" width="${861-X(cut)}" height="355" fill="var(--quiet)" opacity=".10"/><path d="M${X(cut)} 15V371" stroke="var(--warn)" stroke-dasharray="4 4"/><text x="${X(cut)}" y="11" text-anchor="end">Cutoff</text>`;
  const stacks={};
  for(const e of entries){
    const key=e.track+'-'+e.lo,ix=stacks[key]||0;stacks[key]=ix+1;
    const x=X(e.lo),yy=Y(e.track)+(ix===0?(e.track===1||e.track===3||e.track===4?-4:0):ix*8-4);
    const desc=e.start+(e.reportedEnd!=null?' to '+Study.iso(e.reportedEnd):'')+' · '+e.label,c='var(--'+e.tone+')';
    const textLabel=e.track===6&&max-min<650||e.track===10;
    const anchor=x>763?'end':'start',xx=x+(x>763?-7:7);
    marks+=`<g ${svgRun(()=>inspect(e.r,e.k),desc)}><title>${h(desc)}</title>
      ${e.end>e.lo?`<path d="M${x} ${yy}H${X(e.end)}" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity=".75" stroke-dasharray="${e.lo!==e.hi?'3 3':'none'}"/>`:''}
      <circle class="event-hit" cx="${x}" cy="${yy}" r="${e.track===3||e.track===4?3.2:4.4}" fill="${c}" stroke="var(--panel)" stroke-width=".8"/>
      ${textLabel?`<text x="${xx}" y="${yy+4}" text-anchor="${anchor}" style="font-size:11px;fill:${c}">${h(e.track===10?e.r.CNSR?'Censored':e.r.PARAMCD:e.label)}</text>`:''}</g>`;
  }
  return `<div class="chart"><svg class="wide" viewBox="0 0 ${w} 401" role="group" aria-label="Participant event timeline by days since randomization">${lines+axis+marks}</svg></div>`;
}
let historyTrack='all';
function historyTable(entries){
  const show=entries.filter(e=>historyTrack==='all'||e.track===+historyTrack);
  return table(['Date or interval','Clinical observation','Details','Trace record'],show.map(e=>[
    h(e.start)+(e.reportedEnd!=null?' to '+Study.iso(e.reportedEnd):''),tag(lanes[e.track],e.tone==='warn'?'bad':e.tone),h(e.label),recordBtn(e.r,e.k)]));
}
pageMap.patient=()=>{
  const person=selected(),{a,s,analysis}=person,entries=historyData(person);
  const edc=M.raw.RAWEDC.find(r=>r.ID===state.person),index=M.adam.ADSL.indexOf(a);
  const at=delta=>setPerson(M.adam.ADSL[(index+delta+M.adam.ADSL.length)%M.adam.ADSL.length].USUBJID);
  return titleBlock('LUMEN-301 / fictional Phase III study','Patient timeline','Inspect the full synthetic history alongside the active analysis cutoff. Select a point for the source record.',row(ib('left','Previous participant',()=>at(-1))+patientPick()+ib('right','Next participant',()=>at(1))))+
    box(spread(row(`<h2>${h(state.person)}</h2>`+tag(a.TRT01P+' assigned','sd')+tag(a.TRT01A?a.TRT01A+' received':'Never dosed','ad'))+
      row(recordBtn(a,'SAFFL','Subject record','btn mini')+link('FLT3 trace','markers','btn mini')))+
      `<p>Age ${a.AGE} · Sex ${h(a.SEX)} · ${h(edc.DIAGNOSIS.replace('AML','acute myeloid leukemia'))} · Marrow blasts ${edc.MARROW_PCT}% · ${h(a.CYTORISK.toLowerCase())} cytogenetic risk</p>`+
      row(tag('FLT3-ITD · '+a.FLT3,'ad')+tag('NPM1 · '+a.NPM1,'ad')+tag('ITT · '+a.ITTFL,'out')+tag('Safety · '+a.SAFFL,'out')+recordBtn(edc,'MARROW_PCT','Enrollment form'))+
      detail('Find a designed edge case',caseButtons()+`<p class="small">${h(D.trial.notes[7].body)}</p>`),'flow')+
    box(head('Clinical history',row(tag('Cutoff '+prefs.cutoff)+link('Change endpoint','survival','btn mini')))+timeline(entries,a)+
      `<p class="small muted">Axis shows elapsed days from randomization. Lines show intervals. A dashed interval indicates an imprecise onset. The shaded region, when present, lies after cutoff. Open the event log for nearby or overlapping points.</p>`+
      row(tag('Clinical','sd')+tag('Response / assay','ad')+tag('Adverse event / death / relapse','bad')+tag('Other treatment','src')+tag('Exposure / analysis','out')),'flow')+
    box(head('Endpoint clocks',link('Open simulator','survival','btn mini'))+
      records(analysis.ADTTE,['PARAMCD','STARTDT','ADT','AVAL','CNSR','EVNTDESC','SRCVAR'])+
      `<p class="small muted">${h(M.excluded.filter(x=>x.id===state.person).map(x=>x.ep+' · '+x.reason).join(' / ')||'All endpoint origins are available.')} Durations include both dates.</p>`,'flow')+
    box(head('Event log',combo('Filter track',historyTrack,[['all','All tracks'],...lanes.map((s,i)=>[i,s])],v=>{historyTrack=v;$('historyRows').innerHTML=historyTable(entries);}))+
      `<div id="historyRows">${historyTable(entries)}</div>`)+
    box(head('Explore every record')+row(Object.entries(s).map(([k,v])=>btn(k+' · '+v.length,()=>jumpTable(k,state.person),'pill')).join(''))+
      row(Object.keys(M.raw).map(k=>btn(k+' · '+M.raw[k].filter(r=>r.ID===state.person).length,()=>jumpTable(k,state.person),'pill')).join('')),'flow')+
    box(head('Trial design and source provenance')+hint('Every participant, visit, assay and outcome is generated locally from fixed synthetic rules and designed exceptions. No patient data were imported. Published criteria inform teaching definitions only.','out')+D.trial.notes.map((_,i)=>studyNote(i,i===0)).join(''),'flow');
};
let safetyGroup='AEDECOD',safetyLevel='all',gradeThreshold=1,shiftTest='NEUT',shiftArm='All';
function aeControls(){
 return ruleSelect('Days after last dose','aeDays',[0,7,14,28,30,60])+
   ruleSelect('Partial onset','partial',{possible:'Include possible overlap',exclude:'Require complete date'})+
   combo('Linked worsening',prefs.worsening?'yes':'no',{yes:'Include grade increase',no:'New episodes only'},v=>recalc({worsening:v==='yes'}),'','worsening');
}
function safetyDetail(label,s,group) {
  dialog(label+' · '+group,()=>hint(`<b>${s.n} / ${s.N} = ${percent(s.n,s.N)}</b> ${s.rows.length} event rows. Person-time ${fmt(s.years,3)} years. First-event rate = 100 × ${s.n} / ${fmt(s.years,3)} = ${fmt(s.rate,2)} per 100 person-years.`,'out')+
    row(btn('Event CSV',()=>exportCSV('emergent_events',s.rows,fieldsFor('ADAE')),'btn mini')+btn('Inspect denominator',()=>contributionDialog(group+' · safety denominator',s.members,'One subject per positive exposure. Actual first product determines the arm.'),'btn mini'))+
    records(s.rows,['USUBJID','AESEQ','AEDECOD','AETOXGR','AESTDTC','ASTDT','ASTDTF','AESER','AEREL','TRTEMFL'])+
    detail('Person-time by participant',table(['ID','Start','Through','Days','First qualifying event'],s.days.map(x=>[personLink(x.id),Study.iso(x.start),Study.iso(x.end),x.days,x.first?recordBtn(x.first):'None']))));
}
function shiftPanel(){
  const pop=M.adam.ADSL.filter(a=>a.SAFFL==='Y'&&(shiftArm==='All'||a.TRT01A===shiftArm));
  const bands=['0','1','2','3','4','Missing'];
  const data=pop.map(a=>{
    const x=(M.patients[a.USUBJID].analysis.ADLB||[]).filter(r=>r.PARAMCD===shiftTest),w=x.find(r=>r.WORSTFL==='Y'),b=x.find(r=>r.ABLFL==='Y');
    return {a,w,b,base:b?.BTOXGR??'Missing',post:w?.ATOXGR??'Missing'};
  });
  const cell=(from,to)=>{
    const rows=data.filter(r=>r.base===from&&r.post===to);
    return !rows.length?'<span class="muted">0</span>':btn(String(rows.length),()=>dialog('Grade '+from+' → '+to,table(['Participant','Baseline record','Worst post-dose','Actual product'],rows.map(v=>[personLink(v.a.USUBJID),recordBtn(v.b,'BTOXGR'),recordBtn(v.w,'WORSTFL'),h(v.a.TRT01A)]))),'link');
  };
  return box(head('Baseline to worst post-dose grade',tag('Teaching bands','src'))+
    `<div class="filterbar">${combo('Test',shiftTest,{NEUT:'Neutrophils',PLAT:'Platelets'},v=>{shiftTest=v;render();})}${combo('Actual arm',shiftArm,['All','Control','Experimental'],v=>{shiftArm=v;render();})}</div>`+
    table(['Baseline ↓ / Worst →',...bands,'Total'],bands.map(b=>[b,...bands.map(t=>cell(b,t)),data.filter(x=>x.base===b).length]))+
    `<p class="small muted">One of ${data.length} treated people per count. Grade is the number of cutoffs strictly above the measured count in 10⁹/L. ${shiftTest==='NEUT'?'Neutrophil cutoffs are 0.5, 1, 1.5 and 2.':'Platelet cutoffs are 25, 50, 75 and 150.'} Maximize the grade, then take earliest date and sequence. These are fictional bands. Use the protocol’s CTCAE version and term-specific criteria in real studies.</p>`,'flow');
}
pageMap.safety=()=>{
  const keep=r=>+r.AETOXGR>=gradeThreshold&&(safetyLevel==='all'||(safetyLevel==='serious'?r.AESER==='Y':r.AEREL==='RELATED'));
  const overall=Study.safety(M,keep),all=overall.All;
  const groupNames=[...new Set(M.adam.ADAE.filter(keep).map(x=>x[safetyGroup]))].sort();
  const rows=[['Any qualifying event',overall],...groupNames.map(g=>[g,Study.safety(M,r=>keep(r)&&r[safetyGroup]===g)])];
  const cols=['Experimental','Control','All'];
  return titleBlock('Safety / ADAE','Safety analysis','Count distinct participants within each category by actual first treatment. Select a cell for the event rows and time-at-risk calculation.',resetButton())+
    box(`<div class="filterbar">${aeControls()}</div><div class="filterbar">${combo('Summarize by',safetyGroup,{AEDECOD:'Illustrative preferred term',AEBODSYS:'Illustrative system group',AETOXGR:'Reported grade'},v=>{safetyGroup=v;render();})}
    ${combo('Event filter',safetyLevel,{all:'All emergent',serious:'Serious only',related:'Related only'},v=>{safetyLevel=v;render();})}
    ${combo('Minimum grade',gradeThreshold,[1,2,3,4],v=>{gradeThreshold=+v;render();})}</div>`+impactLine()+
    hint('Full safety extract, independent of the efficacy cutoff. A new onset or eligible increase must fall from first dose through the last dose plus the selected number of days, inclusive. A partially known date can overlap without a known exact onset.','neutral'),'flow')+
    metrics(metric('Safety population',all.N,'At least one dose',()=>contributionDialog('Treated participants',all.members,'Actual treatment only.'))+
      metric('Affected',all.n,percent(all.n,all.N)+' of treated',()=>safetyDetail('Any qualifying event',all,'All'))+
      metric('Event rows',all.rows.length,'Repeated episodes retained',()=>safetyDetail('Any qualifying event',all,'All'))+
      metric('Rate / 100 person-years',fmt(all.rate,1),fmt(all.years,2)+' years at risk',()=>safetyDetail('Any qualifying event',all,'All')))+
    box(head('Treatment-emergent events',tag('People / N (%)','out'))+
      table(['Category',...cols.map(l=>l+' (N='+overall[l].N+')'),'Rows','Rate¹'],rows.map(([g,s])=>[h(g),...cols.map(c=>btn(s[c].n+' / '+s[c].N+' ('+percent(s[c].n,s[c].N)+')',()=>safetyDetail(g,s[c],c),'link')),s.All.rows.length,btn(fmt(s.All.rate,2),()=>safetyDetail(g,s.All,'All'),'link')]))+
      `<p class="small muted">¹ First-event incidence per 100 person-years across arms. Follow from first dose through first qualifying onset or the end of risk time, inclusive, capped by fatal or last available follow-up evidence. Divide days by 365.25. A participant can appear in several rows. Do not sum category percentages.</p>`+
      detail('Read a repeated event',`<p>Participant 001 has two episodes of upper digestive symptoms. Each is an event record, yet the participant contributes once to the term incidence. Inspect the linked pre-dose episode and the higher-grade segment on treatment.</p>`+
      records(M.patients['LUMEN-301-001'].analysis.ADAE,['AESEQ','AEDECOD','AESTDTC','ASTDY','AETOXGR','AESER','AEREL','TRTEMFL']))+studyNote(10),'flow')+
    shiftPanel()+refs(['aCTCAE','aSAE','aMed']);
};
function markerPanel() {
  const {s,a,analysis}=selected(),gf=s.GF.find(r=>r.GFSYM==='FLT3'),assay=meta(gf).parents.find(r=>r.GENE==='FLT3'),end=analysis.ADTTE.find(r=>r.PARAMCD==='OS');
  const groups=['POSITIVE','NEGATIVE','UNKNOWN'];
  return box(spread(`<h2>${h(state.person)} · FLT3-ITD</h2>`+patientPick())+
    row(tag('Source assay','src')+recordBtn(assay,'CALL')+icon('arrow')+recordBtn(gf,'GFSTRESC','GF · '+pretty(gf.GFSTRESC),'tag sd')+icon('arrow')+
      recordBtn(a,'FLT3','ADSL · '+a.FLT3,'tag ad')+icon('arrow')+recordBtn(end,'AVAL','OS · '+end.AVAL+' days','tag out'))+
    records([assay],['SPECIMEN','TISSUE','COLLECTED','REPORT','GENE','TARGET','CALL','QC','METHOD','BUILD','ASSAY','PIPELINE'])+
    records(s.GF,['GFSEQ','GFSYM','GFTESTCD','GFTSTDTL','GFSTRESC','GFSTAT','GFREASND','GFDTC','GFREFID'])+
    hint('Keep the symbol, targeted alteration, tissue, specimen identifier, report date, genome build, assay and quality state together. The study-specific FLT3 field concerns ITDs only. UNKNOWN prevents a failed assay from entering the negative group.','ad')+
    row(btn('Open this subgroup',()=>openOS(a.FLT3),'btn primary')+
      btn('View mapping',()=>{resetMapping();go('mapping/GF');})+link('Compare lineage','lineage/marker')),'flow')+
    box(head('Survival by baseline assay',tag('Exploratory','src'))+`<p class="small muted">All randomized participants by planned arm, regardless of the simulator’s population filter. Uses the selected OS cutoff and intervention rules. Select counts for analysis records.</p>`+
      table(['FLT3-ITD','Planned arm','N','Deaths','Day 365 KM','Median days'],groups.flatMap(g=>['Experimental','Control'].map(arm=>{
        const rows=M.adam.ADTTE.filter(r=>r.PARAMCD==='OS'&&r.TRT01P===arm&&M.patients[r.USUBJID].a.FLT3===g);
        const fit=Stats.km(rows),p=Stats.at(fit,365);
        const list=()=>contributionDialog(g+' · '+arm,rows,'Baseline assay stratum linked to one overall survival record per randomized participant.');
        return [g,armLabel(arm),btn(String(rows.length),list,'link'),btn(String(fit.events),()=>contributionDialog('Deaths',rows.filter(r=>!r.CNSR),g+' · '+arm),'link'),
          fit.last<365?'No support':p?btn(percent(p.S,1),()=>stepDialog(fit,arm,p),'link'):'100%',fit.median?btn(String(fit.median),list,'link'):'Not reached'];
      })))+hint('Separate subgroup estimates do not test effect modification. Prespecify a treatment × marker interaction, scale, missing-assay strategy and multiplicity control. Positive and negative strata have different event counts.','out')+studyNote(8),'flow');
}
pageMap.markers=()=>titleBlock('Translational science / genomics','Biomarkers and clinical outcomes','Follow one issued result from a mock molecular report to a patient-level stratum, then inspect the survival records behind each estimate.')+markerPanel()+
  box(detail('Reproduce the default FLT3 groups and survival estimates',analysisCode('Biomarkers'))) +
  box(head('Which artifact belongs where?')+table(['Layer','Example','What must survive'],[
    ['Molecular archive','FASTQ → alignment → VCF','Read provenance, reference assembly, caller release, filters, assay scope and sample chain of custody.'],
    ['Reported result','Somatic FLT3-ITD status','Specimen identity, approved interpretation, quality and report version. Link corrected results to earlier reports.'],
    ['Clinical observation','GF for genomic findings, with version-appropriate alternatives','Separate assay definition from result and collection time. Check GF, LB, IS or disease-specific options against the measured concept and guide.'],
    ['Analysis covariate','ADSL.FLT3 or an analysis parameter','Freeze baseline timing and no-call rules. Time-varying measurable residual disease needs time-aware analysis.'],
    ['Exploratory model','Treatment × marker interaction','Document available-case selection, uncertainty, sensitivity and validation. Separate prediction from prognosis.']
  ])+row(link('Full translational lesson','course/14','inline-link')+link('GF variable guide','atlas/GF','inline-link'))+refs(['aGene','aEln']),'flow');
