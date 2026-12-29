let bands=true,showCensors=true,focusDay=180,endpointTab='aml',solidSum=42,solidNew=false,solidNon=false,solidDeath='none',solidMiss=false,solidCut=180,solidEvent='PFS';
function openOS(marker='all'){
  endpointTab='aml';focusDay=365;
  prefs={...prefs,marker,endpoint:'OS',population:'ITT',censor:prefs.censor==='contact'?'contact':'standard'};
  M=Study.derive(raw,mapped,prefs);
  impact='Overall survival · randomized participants · '+(marker==='all'?'all FLT3-ITD statuses':'FLT3-ITD '+marker)+'.';
  go('survival');
}
const fits=()=>Stats.compare(M.cohort,r=>Study.arm(r,prefs));
const armLabel=(label,short=false)=>`<span class="legend"><i class="swatch ${label.toLowerCase()}"></i>${short?label.slice(0,3):label}</span>`;
const survivalLegend=()=>row(armLabel('Experimental')+armLabel('Control')+(showCensors?'<span class="legend">+ Censored</span>':'')+(bands?'<span class="legend">Shading · 95% CI</span>':''));
function riskDialog(k,label,t) {
  const people=Stats.atRisk(k,t);
  contributionDialog(label+' · at risk on day '+t,people,people.length+' of '+k.N+' duration records have AVAL ≥ '+t+'. Include people with an event or censoring exactly at this time.',['USUBJID','PARAMCD','STARTDT','ADT','AVAL','CNSR','EVNTDESC']);
}
function stepDialog(k,label,point){
  const q=point;
  dialog(label+' · day '+q.time,()=>hint(`<b>${fmt(q.previous,6)} × (1 − ${q.d} / ${q.n}) = ${fmt(q.S,6)}</b><br>${q.d} event(s) and ${q.c} censor(s) at this time. ${q.n-q.d-q.c} remain immediately after it.`,'out')+
    row(tag(q.S>0&&q.S<1?'95% CI '+percent(q.lower,1)+' – '+percent(q.upper,1):'Log-log interval undefined at boundary','sd')+
      btn(q.n+' at risk',()=>riskDialog(k,label,q.time),'btn mini'))+
    `<p class="small muted">The table shows exits on this day. Select any field for its event definition and source observations.</p>`+
    records([...q.events,...q.censors],['USUBJID','PARAMCD','AVAL','CNSR','EVNTDESC','STARTDT','ADT','SRCDOM','SRCSEQ'])+
    detail('All preceding event multipliers',table(['Day','n','d','1 − d/n','Survival'],k.steps.filter(x=>x.time<=q.time&&x.d).map(x=>[x.time,x.n,x.d,fmt(1-x.d/x.n,5),fmt(x.S,6)]))));
}
function survivalLedger(rows){
  const fit=Stats.km(rows),at=Math.min(365,fit.last),label=rows[0].TRT01P,step=Stats.at(fit,at);
  dialog(label+' · survival through day '+at,()=>
    hint('Start at 1. Multiply by (1 − events / at risk) at each event time through day '+at+'. The estimate is '+percent(step?.S??1,1)+'. Same-day censors leave after the event calculation.','out')+
    row(btn('At risk on day '+at,()=>riskDialog(fit,label,at),'btn mini')+
      btn('All '+fit.N+' durations',()=>contributionDialog(label+' · OS inputs',rows,'One OS duration per eligible participant.'),'btn mini'))+
    table(['Day','At risk','Deaths','Censored','Multiplier','Survival'],fit.steps.filter(x=>x.time<=at).map(x=>[
      btn(String(x.time),()=>stepDialog(fit,label,x),'link'),btn(String(x.n),()=>riskDialog(fit,label,x.time),'link'),x.d,x.c,fmt(1-x.d/x.n,6),fmt(x.S,6)])));
}
function xySteps(fit,key,fx,fy,start=1) {
  const points=[[fx(0),fy(start)]];
  for(const x of fit.steps){points.push([fx(x.time),points.at(-1)[1]],[fx(x.time),fy(x[key])]);}
  return points;
}
const pointsText=pts=>pts.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
function kmChart(fit,small=false,cif=false) {
  const narrow=small&&matchMedia('(max-width:540px)').matches;
  const W=narrow?348:small?620:880,H=narrow?215:small?255:326,left=small?49:55,right=W-18,top=13,bottom=H-43;
  const maxT=Math.max(fit.control.last,fit.test.last,1), inc=maxT<=135?30:maxT<=280?60:maxT<=480?90:120, last=inc*Math.ceil(maxT/inc);
  const x=t=>left+(right-left)*t/last, y=s=>top+(bottom-top)*(1-s);
  const ticks=Array.from({length:last/inc+1},(_,i)=>i*inc);
  const series=[['Control',fit.control,'var(--c-arm)'],['Experimental',fit.test,'var(--e-arm)']];
  let grid='',lines='',fills='',symbols='';
  for(const v of [0,.25,.5,.75,1])grid+=`<path d="M${left} ${y(v)}H${right}" stroke="${v===.5?'var(--line2)':'var(--line)'}" stroke-dasharray="${v===.5?'4 4':'none'}"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end">${v*100}%</text>`;
  for(const t of ticks)grid+=`<text x="${x(t)}" y="${bottom+18}" text-anchor="middle">${t}</text>`;
  grid+=`<text x="${(left+right)/2}" y="${H-3}" text-anchor="middle">Days from ${cif?'remission':prefs.endpoint==='RFS'?'remission':prefs.endpoint==='DOR'?'first complete remission':'randomization'}</text>`;
  for(const [label,k,color] of series){
    if(!k.N)continue;
    const pts=(f,v=1)=>xySteps(k,f,x,y,v);
    if(bands&&!cif&&!small)fills+=`<polygon fill="${color}" fill-opacity=".105" points="${pointsText([...pts('upper'),...pts('lower').reverse()])}"/>`;
    lines+=`<polyline points="${pointsText(pts(cif?'relapse':'S',cif?0:1))}" fill="none" stroke="${color}" stroke-width="${small?2.4:2.5}" stroke-linejoin="round"/>`;
    if(cif)lines+=`<polyline points="${pointsText(pts('naive',0))}" fill="none" stroke="${color}" stroke-dasharray="5 4" stroke-width="1.5"/>`;
    for (const p of k.steps) {
      if(!p.d&&!showCensors&&!cif)continue;
      const xx=x(p.time),yy=y(cif?p.relapse:p.S);
      const sel=[...p.events,...p.censors].some(r=>r.USUBJID===state.person);
      const labelTxt=label+' · day '+p.time+' · '+percent(cif?p.relapse:p.S,1)+' · '+p.n+' at risk · '+p.d+' events · '+p.c+' censored';
      const action=cif?()=>riskDialog(k,label,p.time):()=>stepDialog(k,label,p);
      symbols+=`<g ${svgRun(action,labelTxt)} transform="translate(${xx.toFixed(2)} ${yy.toFixed(2)})"><title>${h(labelTxt)}</title>
      ${sel&&!small?`<circle fill="var(--panel)" stroke="${color}" stroke-width="2" r="6.2"/>`:''}
      <circle r="${p.d?2.1:0}" fill="${color}"/>
      ${p.c&&showCensors&&!cif?`<path d="M-4 0H4M0 -4V4" stroke="${color}" stroke-width="1.6"/>`:''}
      <circle class="event-hit" r="5.1" fill="transparent"/></g>`;
    }
  }
  const risk=small||cif?'':table(['At risk',...ticks.map(t=>'Day '+t)],series.map(([label,k])=>[armLabel(label),...ticks.map(t=>btn(String(Stats.atRisk(k,t).length),()=>riskDialog(k,label,t),'link',label+' at risk at day '+t))]));
  return `<div class="chart"><svg class="${small?'compact':'wide'}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${cif?'Relapse cumulative incidence':'Kaplan–Meier estimate'} by arm">${grid+fills+lines+symbols}</svg></div>`+risk;
}
function modelDialog(fit){
  dialog('Two-arm model and log-rank calculation',()=>hint('Experimental = 1, Control = 0. '+(prefs.population==='ITT'?'Planned assignment.':'Actual treatment among exposed participants.')+' The coefficient is the log hazard ratio. This demonstration assumes a common baseline hazard with proportional treatment effects.','ad')+
    `<p>Log-rank score Σ(O − E) = ${fmt(fit.u,6)}. Sum of hypergeometric variances = ${fmt(fit.v,6)}. χ² = score² / variance = ${fmt(fit.chisq,6)} with one degree of freedom. Two-sided p = ${fmt(fit.p,7)}.</p>`+
    (fit.cox?`<p>Cox partial likelihood, Breslow ties. At each event time use q = n₁ exp(β) / (n₀ + n₁ exp(β)). Solve Σ(d₁ − d q) = 0. β = ${fmt(fit.cox.beta,6)}, SE = ${fmt(fit.cox.se,6)}. Exponentiate β ± 1.96 SE for the interval.</p>`:hint('A finite hazard ratio is unavailable. Check for no events, an empty arm or complete separation.','src'))+
    row(btn('All contributing durations',()=>contributionDialog('Cox and log-rank inputs',M.cohort,'One selected duration per participant. Review eligibility, arm, event and time.'))) +
    `<p class="small muted">Each row is a pooled event time. n₁ and n₀ count those still under observation before exits. Select a risk count to inspect people.</p>`+
    table(['Day','n₁','n₀','d₁','d₀','Expected d₁','Variance'],fit.ledger.map(x=>[x.t,btn(String(x.n1),()=>riskDialog(fit.test,'Experimental',x.t),'link'),btn(String(x.n0),()=>riskDialog(fit.control,'Control',x.t),'link'),x.d1,x.d0,fmt(x.e,4),fmt(x.variance,4)]))+refs(['aCox','aLogrank']));
}
function armSummaries(fit) {
  return table(['Treatment','N','Events','Censored','Median days','Estimate at day '+focusDay,'95% pointwise CI'],[['Experimental',fit.test],['Control',fit.control]].map(([arm,f])=>{
    const s=Stats.at(f,focusDay),available=f.N&&focusDay<=f.last,med=f.steps.find(x=>x.time===f.median);
    const group=(a,n,desc)=>btn(String(n),()=>contributionDialog(arm+' · '+desc,a,desc+' for '+prefs.endpoint+' in the selected analysis cohort.'),'link');
    return [armLabel(arm),group(f.rows,f.N,'Eligible'),group(f.rows.filter(r=>!r.CNSR),f.events,'Events'),
      group(f.rows.filter(r=>r.CNSR),f.N-f.events,'Censored'),med?btn(String(f.median),()=>stepDialog(f,arm,med),'link'):f.N?'Not reached':'—',
      !available?'No support':s?btn(percent(s.S,1),()=>stepDialog(f,arm,s),'link'):'100%',
      available&&s&&s.S>0&&s.S<1?percent(s.lower,1)+' – '+percent(s.upper,1):'—'];
  }));
}
function survivalSummary(fit,compact=false) {
  const c=fit.cox,hr=c?fmt(c.hr,3):'—',p=fit.p==null?'—':fit.p<.0001?'<0.0001':fmt(fit.p,4);
  return metrics(metric('Analyzed',String(M.cohort.length),'Of '+M.pop.length+' in selected set',()=>contributionDialog('Analysis population',M.cohort,'One qualifying '+prefs.endpoint+' row per person.'))+
    metric('Events',String(fit.test.events+fit.control.events),String(M.cohort.length-fit.test.events-fit.control.events)+' censored',()=>contributionDialog('Observed events',M.cohort.filter(r=>!r.CNSR),'CNSR = 0.'))+
    metric('Hazard ratio',hr,c?'95% CI '+fmt(c.lower,2)+' – '+fmt(c.upper,2):'Not estimable',()=>modelDialog(fit))+
    metric('Log-rank p',h(p),fit.chisq==null?'No test information':'χ² '+fmt(fit.chisq,3)+' · 1 df',()=>modelDialog(fit)));
}
function ruleSelect(label,k,choices,cls=''){
  return combo(label,prefs[k],choices,v=>{if(k==='endpoint'){endpointTab='aml';recalc({endpoint:v,censor:'standard'});}else recalc({[k]:typeof Study.defaults[k]==='number'?Number(v):v});},cls,'rule-'+k);
}
const populationSelect=()=>ruleSelect('Analysis set','population',{ITT:'Randomized · planned arm',SAF:'Safety · actual arm'});
const markerSelect=()=>ruleSelect('FLT3-ITD','marker',{all:'All statuses',POSITIVE:'Detected',NEGATIVE:'Not detected',UNKNOWN:'Unknown'});
const followChoice={follow:'Continue follow-up',censor:'Censor before'};
function tteSettings(){
  const os=prefs.endpoint==='OS';
  return box(spread(`<h2>Derivation settings</h2>`+row(tag('Study-specific rules','ad')+resetButton()))+
    `<div class="filterbar">${ruleSelect('Endpoint','endpoint',Object.entries(Study.endpoints).map(([k,v])=>[k,k+' · '+v]),'wide')}
    ${input('Data cutoff',prefs.cutoff,(v,el)=>{if(!el.validity.valid||!v){el.value=prefs.cutoff;toast('Choose 1 July 2025 through 30 September 2026.');return;}recalc({cutoff:v});},'type="date" id="cutoff" min="2025-07-01" max="2026-09-30" required')}
    ${populationSelect()}${markerSelect()}</div>
    <div class="filterbar">
    ${ruleSelect('Subsequent therapy','therapy',followChoice)}${ruleSelect('Transplantation','transplant',followChoice)}
    ${ruleSelect('Censor evidence','censor',os?{standard:'Last known alive',contact:'Status form or origin'}:{standard:'Endpoint default',contact:'Status form or origin',assessment:'Last adequate response',alive:'All alive evidence'})}
    ${os?'':ruleSelect('After remission','gap',{keep:'Use later evidence',stop:'Stop at first NE'})}
    ${['EFS','RFS'].includes(prefs.endpoint)?ruleSelect('Qualifying remission','response',{broad:'CR / CRh / CRi',strict:'Strict CR only'}):''}
    ${prefs.endpoint==='EFS'?ruleSelect('Failure timing','failure',{origin:'Day 1',landmark:'Death or landmark'}):''}
    </div>`+impactLine()+
    `<p class="small muted">Earliest cutoff follows every day-60 induction review. Censor before an intervention uses evidence strictly earlier than its date. Switching these strategies changes the clinical question and may create informative censoring.</p>`,'flow');
}
function timeSpecification(ep){
  return ({
    OS:'Randomization to death from any cause. Otherwise censor at the latest supported date alive through the cutoff. By default use positive vital-status checks and dated observations such as adequate responses and measured labs. A later report cannot move an earlier cutoff forward.',
    EFS:'Randomization to the first of induction failure, relapse or death. By default, evaluable nonresponse by day 60 or death before remission by then is assigned to day 1. Participants alive at day 60 without adequate induction data are censored on day 1, even if death comes later. Responders without events are censored at their last adequate response assessment.',
    RFS:'Only participants achieving the selected remission qualify. Start at first qualification and count relapse or death, whichever comes first. The default censors at last known alive. A responder comparison is conditional on a post-randomization outcome and loses the original randomized comparability.',
    DOR:'This illustrative duration starts at the first strict complete remission, including later conversions after day 60. Relapse or death ends it. Otherwise censor at the last adequate response assessment. The earlier day-60 response rate can have a smaller numerator.'
  })[ep];
}
function subjectTte(){
  const id=state.person,r=selected().analysis.ADTTE?.find(x=>x.PARAMCD===prefs.endpoint),skip=M.excluded.find(x=>x.id===id&&x.ep===prefs.endpoint);
  return box(spread(`<div><div class="eyebrow">Subject-level trace</div><h2>${h(id)}</h2></div>`+patientPick())+
    (r?(M.cohort.includes(r)?'':hint('Derived row available. This participant is outside the selected population or biomarker stratum.','src'))+
      records([r],['PARAMCD','STARTDT','ADT','AVAL','CNSR','EVNTDESC','SRCDOM','SRCVAR','SRCSEQ'])+
      hint(h(meta(r).detail),'ad')+row(recordBtn(r,'AVAL','View contributing records','btn mini')+link('Patient timeline','patient','btn mini')):hint(h(skip?.reason||'No eligible duration.'),'src')),'flow');
}
function competition(){
  const rows=M.adam.ADTTE.filter(r=>r.PARAMCD==='RFS'&&Study.eligible(M.patients[r.USUBJID].a,prefs));
  const f=Stats.compare(rows,r=>Study.arm(r,prefs));
  return box(head('Death before relapse',tag('Competing risks','sd'))+
    `<p>Among remitters, death precludes a future first relapse. At each time add the preceding relapse-free probability times the fraction relapsing. The solid lines show that cumulative incidence. The dashed lines use 1 − Kaplan–Meier after treating competing deaths as censors.</p>`+
    hint('This comparison always uses the current RFS cohort. For the ELN-style relapse incidence censoring rule choose RFS and last adequate response. At the standard setting RFS uses last known alive.','src')+
    row(armLabel('Experimental')+armLabel('Control'))+kmChart(f,false,true)+
    table(['Arm','Remitters','Last day','Relapse CIF','Death first CIF','Naive relapse'],[['Experimental',f.test],['Control',f.control]].map(([l,k])=>{
      const end=k.steps.at(-1);
      return [l,btn(String(k.N),()=>contributionDialog(l+' remission cohort',k.rows,'Death and relapse are competing first events.'),'link'),end?.time,percent(end?.relapse,1),percent(end?.deathCif,1),percent(end?.naive,1)];
    }))+`<p class="small muted">End-of-follow-up estimates use different horizons. Compare arms at a prespecified common time. Open a point to inspect the risk set.</p>`+refs(['aFit','aEln']),'flow');
}
let orrConfirmation=true,orrSet='all';
function responseRate(scan,observed) {
  const rows=[['S01','PR',observed?scan:'—'],['S02','CR','CR'],['S03','PR','PR'],['S04','SD','PR'],['S05','PD','—'],['S06','NE','NE']];
  const yes=x=>['CR','PR'].includes(x);
  const flags=rows.map(([id,first,second])=>{
    if(solidCut<113)second='—';
    const ok=orrSet==='all'||[first,second].some(x=>!['NE','—'].includes(x));
    const resp=orrConfirmation?yes(first)&&yes(second):yes(first)||yes(second);
    return {id,first,second,ok,resp};
  });
  const eligible=flags.filter(x=>x.ok),responders=eligible.filter(x=>x.resp);
  return box(head('Overall response rate (ORR)',tag('Separate solid-tumor cohort','src'))+
    `<p>Six fictional participants have measurable disease at baseline. S01 uses the scan above. The cutoff applies to all six. S02–S06 use fixed investigator assessments. S05 stopped at progression. S06 has no evaluable scan.</p>`+
    `<div class="filterbar">${combo('Response rule',orrConfirmation?'yes':'no',{yes:'CR or PR at both visits',no:'CR or PR at either visit'},v=>{orrConfirmation=v==='yes';render();},'wide','orrConfirm')}
    ${combo('Denominator',orrSet,{all:'All six participants',evaluable:'At least one evaluable scan'},v=>{orrSet=v;render();},'wide','orrSet')}</div>`+
    hint(`<b id="orrValue">${responders.length} / ${eligible.length} = ${percent(responders.length,eligible.length)}</b> ${responders.map(r=>r.id).join(', ')||'No qualifying responses yet.'}`,'out')+
    table(['Participant','Day 57','Day 113','Denominator','Responder'],flags.map(x=>[x.id,x.first,x.second,x.ok?'Yes':'Excluded',x.ok?(x.resp?'Yes':'No'):'—']))+
    `<p class="small muted">CR = complete response, PR = partial response, SD = stable disease, PD = progression, NE = not evaluable, — = no scan in view. S01 can die before the second scan. Death alone does not supply a response assessment.</p>`+
    hint('The two scans are 56 days apart. This simplified confirmation rule counts a response at both visits. RECIST 1.1 typically requires confirmation when response is the primary endpoint of a nonrandomized trial. State the protocol rule. Restricting the denominator to assessed people can bias the estimate.','sd')+
    detail('Reproduce response rates · Python, R, Rust and Python + Rust',analysisCode('ORR'))+refs(['aRecist','oRecistGuide']),'flow');
}
function solidCase(){
  const a=Stats.solid({current:solidSum,newLesion:solidNew,nonTarget:solidNon});
  const useDFS=solidEvent==='DFS',start=useDFS?15:1;
  const death=solidDeath==='none'?Infinity:+solidDeath;
  const observed=solidCut>=113&&death>=113&&!solidMiss;
  const relapse=observed&&(useDFS?solidNew:a.label==='PD');
  const event=Math.min(death,relapse?113:Infinity);
  const ev=event<=solidCut;
  const last=[start,57,...(solidMiss?[]:[113])].filter(d=>d<=solidCut&&d<=death).at(-1);
  const end=ev?event:last,days=end-start+1;
  return box(head('Two independent solid-tumor exercises',tag('Outside LUMEN-301','src'))+
    `<div class="filterbar">${combo('Endpoint',solidEvent,{PFS:'PFS · metastatic setting',DFS:'DFS · post-resection'},v=>{solidEvent=v;render();})}
    ${combo('Cutoff day',solidCut,[60,100,113,150,180],v=>{solidCut=+v;render();})}
    ${combo('Death',solidDeath,{none:'None observed',85:'Day 85',140:'Day 140'},v=>{solidDeath=v;render();})}</div>`+
    (!useDFS?`<p>RECIST 1.1 illustration with two non-nodal targets. Baseline 30 + 20 = 50 mm. Day 57 sum 20 + 15 = 35 mm, a 30% decrease and a partial response. No pathologic nodes or persistent non-target disease are assumed unless specified. Day 113 is a hypothetical next scan.</p>
    <div class="filterbar">${input('Day 113 sum (mm)',solidSum,(v,e)=>{if(e.validity.valid&&v!==''){solidSum=+v;render();}else e.value=solidSum;},'type="number" min="0" max="150" required step="1" id="solidSum"')}
    ${toggle('Unequivocal non-target progression',solidNon,v=>{solidNon=v;render();})}</div>`:
    `<p>This separate curative-intent example starts with no evidence of disease after definitive treatment on day 15. Day 57 is recurrence-free. Count a confirmed recurrence at day 113 or death. Other trials may include new primary malignancies and use a different time origin.</p>`)+
    row(toggle(useDFS?'Confirmed recurrence on day 113':'New lesion on day 113',solidNew,v=>{solidNew=v;render();})+toggle('Day 113 assessment missing',solidMiss,v=>{solidMiss=v;render();})+btn('Reset case',()=>{solidCut=180;solidSum=42;solidDeath='none';solidNew=false;solidNon=false;solidMiss=false;solidEvent='PFS';orrConfirmation=true;orrSet='all';render();},'btn mini'))+
    (!useDFS?hint('Hypothetical scan · '+a.label+' · '+fmt(a.vsBase,1)+'% vs baseline, '+fmt(a.vsNadir,1)+'% vs prior nadir ('+fmt(a.delta)+' mm). Target progression needs ≥20% growth and ≥5 mm absolute increase. A new lesion or unequivocal non-target progression can determine PD independently. Assess confirmation separately.','sd'):'')+
    metrics(metric('Origin','Day '+start,useDFS?'Disease-free':'Randomization')+metric('Date used','Day '+end,ev?event===death?'Death':useDFS?'Recurrence':'Progression':'Last adequate review')+metric('AVAL',days,'Inclusive days')+metric('CNSR',ev?'0':'1',ev?'Event':'Censored'))+
    `<p>${observed?'The day-113 assessment is observable.':'The day-113 assessment is unavailable, after cutoff or after death. Exclude its hypothetical result.'} This example counts death through cutoff even across a missed scan. Verify that choice in the SAP.</p>`+
    '<p class="small muted">The ORBIT-21 domain examples below use a separate visit schedule. Match tumor identifiers (TU) to measurement records (TR), then trace the grouped measurements to the overall response (RS).</p>'+
    row(['TU','TR','RS','RELREC'].map(n=>link(n+' records','atlas/'+n,'btn mini')).join(''))+refs(['aRecist']),'flow')+(useDFS?'':responseRate(a.label,observed));
}
pageMap.survival=()=>{
  const fit=fits(),ep=prefs.endpoint;
  return titleBlock('Efficacy / ADTTE','Survival analysis','Every change recalculates individual durations, risk sets and two-arm estimates. All observations are fictional.',endpointTab==='solid'?'':btn(icon('download')+' ADTTE',()=>exportCSV('ADTTE_'+ep,M.cohort,fieldsFor('ADTTE'))))+
    tabs([['aml','Acute myeloid leukemia'],['competing','Competing risks'],['solid','Solid tumors · PFS & DFS']],endpointTab,v=>{endpointTab=v;if(v==='competing')recalc({endpoint:'RFS',censor:'assessment'});else render();})+
    (endpointTab==='solid'?solidCase():tteSettings()+(endpointTab==='competing'?competition()+subjectTte():
    survivalSummary(fit)+box(spread(`<div><div class="eyebrow">Kaplan–Meier estimate</div><h2>${h(Study.endpoints[ep])}</h2></div>`+row(toggle('95% CI',bands,v=>{bands=v;render();})+toggle('Censor marks',showCensors,v=>{showCensors=v;render();})))+
      survivalLegend()+kmChart(fit)+
      `<p class="small muted">Select a curve point or an at-risk count to see the contributing records. An outlined point marks participant ${short(state.person)} when present. Follow-up ends at the last observed duration in each arm.</p>`+
      spread(combo('Estimate at day',focusDay,[30,60,90,180,270,365,450],v=>{focusDay=+v;render();})+btn('Inspect Cox and log-rank steps',()=>modelDialog(fit),'btn mini'))+
      armSummaries(fit),'flow')+
    subjectTte()+box(head('Read the endpoint')+`<p>${h(timeSpecification(ep))}</p>`+
      hint('Durations are inclusive. Use 1 − CNSR as the event indicator for these binary data. Alternative rules are exploratory and can change the estimand.','ad')+
      row(link('Default OS · day 118, log-rank and Cox','code/operations','btn mini')+link('Kaplan–Meier examples','course/10','btn mini'))+
      detail('Estimation details and limitations',`<p>Each step multiplies the previous estimate by (n − d) / n. At ties, count events before removing same-time censors. The first step at or below 50% defines the median. The R default can return a midpoint on a plateau.</p><p>Intervals are pointwise 95% log-log limits with Greenwood variance. The chart pins the endpoints to 0 or 1 when the transform is undefined and the table leaves that interval blank. Do not extrapolate beyond support.</p><p>The unadjusted Cox model uses experimental versus control with Breslow ties. Check proportional hazards before interpreting a constant ratio. The ordinary log-rank test uses pooled hypergeometric variance. Tiny subsets can have no estimable contrast. There is no multiplicity adjustment.</p>`)+
      refs(['aEln','aAML','aFit','aLogrank','aCox']),'flow')));
};
