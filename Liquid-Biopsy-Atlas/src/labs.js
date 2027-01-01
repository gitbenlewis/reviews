const labelState={detected:'Detected',undetected:'Undetected',failed:'Failed',not_collected:'Not collected',below_quantification:'Detected below quantification',quantified:'Quantified'};
const positive=s=>['detected','below_quantification','quantified'].includes(s);
const fictional=()=>typeLabel('Fictional example','fictional');
function metric(value,label){
  return `<div class="metric"><strong>${E(value)}</strong> <span>${E(label)}</span></div>`;
}
const observation=(label,body)=>`<div class="observation"><h3>${E(label)}</h3><p>${E(body)}</p></div>`;
function ideal(n,p){
  const zero=Math.pow(1-p,n),one=n===0?0:n*p*Math.pow(1-p,n-1);
  return {zero,one,many:Math.max(0,1-zero-one)};
}
function sampleLab({n,p}){
  const {zero,one,many}=ideal(+n,+p);
  const data=[['Zero',zero],['One',one],['At least two',many]];
  const summary=+n===0?'No independent templates. A specimen interpretation is unavailable.':
    `${pct(zero)} chance of sampling no targets. ${pct(1-zero)} chance of at least one.`;
  return {summary,view:`${metric(pct(zero),'probability of zero targets')}
    ${barChart(data)}
    ${table('Exact binomial model · rounded probabilities',['Target count','Probability'],data.map(([name,x])=>[name,pct(x)]))}
    ${observation(+n===0?'An empty draw':+p===0?'No target in the model':`Expected count · ${Number((n*p).toPrecision(6))}`,summary)}
    <details><summary>See the probability tree and equations</summary>${samplingTree(n,p,zero,one,many)}
    <p>Each template is an independent chance to sample a target. For X targets in N templates, P(X = 0) = (1 − p)ᴺ. For N ≥ 1, P(X = 1) = Np(1 − p)ᴺ⁻¹. Subtract both from one to get P(X ≥ 2). At N = 0, X = 0 with certainty.</p></details>
    ${note('Model boundary.','A draw with a target can still fail measurement. These probabilities describe ideal sampling alone. They supply no clinical cutoff or sensitivity.') }`};
}
function readsLab({copies}){
  const {zero}=ideal(1000,.001);
  const label=`${fmt(1000*copies)} reads from 1,000 independent templates. The probability of zero targets stays at ${pct(zero)}.`;
  return {summary:label,view:`${metric(fmt(1000*copies),'reads of the original templates')}
    <div class="read-stack" aria-hidden="true">${['A','B','C'].map(name=>`<div><b>${name}</b><span>${Array.from({length:Number(copies)},()=>'<i></i>').join('')}</span></div>`).join('')}</div>
    <p class="caption">Three of the 1,000 templates, shown schematically. Each mark is another observation of the same molecule in that row.</p>
    ${table('One pool · target probability 0.001 per template',['Templates','Reads each','Total reads','No target'],[[fmt(1000),copies,fmt(1000*copies),pct(zero)]])}
    ${observation('The original draw stays fixed',label+' Real recovery and measurement error are outside this model.') }`};
}
function attributionLab({match}){
  const o=byID(D.teaching.origins,match);
  return {summary:o.meaning,view:`<div class="match"><strong>Plasma · signal present</strong><div>${[['Tumor',o.tumor],['White blood cells',o.blood]].map(([name,value])=>`<div class="${value==='Same signal'?'matched':''}">${name}<b>${E(value)}</b></div>`).join('')}</div></div>
    ${observation(o.meaning,o.reason)}
    ${note('Keep the source open.','“Not seen” means this comparison did not show the signal. “Unavailable” means we have no such observation.') }`};
}
function timelineLab({visit,scan}){
  const items=D.draws.filter(r=>r.fictional_id==='P01').map(r=>[Number(r.actual_day||r.planned_day),r.visit_id==='D90'?visit:r.status]);
  const first=items.find(([,s])=>positive(s))[0],days=+scan-first;
  const summary=days>0?`Molecular detection preceded imaging by ${days} days.`:
    days===0?'Both detections occurred on the same day.':`Imaging came first by ${-days} days. There is no positive molecular lead time.`;
  const trace=items.map(([day,state])=>[day,'Plasma',labelState[state]]);
  trace.push([+scan,'Imaging','First positive scan']);
  return {summary,view:`${metric(days?Math.abs(days)+' days':'Same day',days>0?'from molecular detection to imaging':days===0?'both observations':'from imaging to molecular detection')}
    ${timeline(items,+scan,first)}
    ${table('P01 · days after surgery',['Day','Observation','Result'],trace.sort((a,b)=>a[0]-b[0]))}
    ${observation(summary,({failed:'A sample was collected on day 90 but could not be evaluated.',not_collected:'No sample was collected on day 90.',undetected:'Day 90 was evaluable and the signal was undetected.',detected:'The first observed molecular detection moves forward to day 90.'})[visit]+' The interval cannot establish when recurrence began or whether survival changed.')}
    ${note('Scan timing',+scan===210?'The original positive scan stays on day 210. Earlier visits without a positive scan are omitted.':'This alternative scan schedule replaces the original imaging history. We hold the draws fixed, even after an earlier scan, only to illustrate ordering. The landmark analysis retains the original records.')}`};
}
function predictLab({risk}){
  const d=byID(D.teaching.populations,risk);
  const {tp,fp,tn,fn,unknownNegative:un,unknownPositive:up}=d;
  const pos=tp+fp+up,neg=tn+fn+un;
  const ppv=pct(tp/pos),npv=pct(tn/neg);
  const desc=un?`The negative predictive value is bounded by ${npv} and ${pct((tn+un)/neg)}. There is no unique estimate.`:
    `${fmt(fn)} of ${fmt(neg)} negative results preceded a recurrence (${pct(fn/neg)}).`;
  const ratio=un?`${fmt(tn)}/${fmt(neg)} to ${fmt(tn+un)}/${fmt(neg)}`:`${fmt(tn)}/${fmt(neg)}`;
  return {summary:`Positive predictive value ${ppv}. ${desc}`,view:`
    ${table('One year after testing · people by reference outcome',['Test','Recurrence','No recurrence','Unknown','Total'],[
      ['Positive',tp,fp,up,pos],['Negative',fn,tn,un,neg],['Total',tp+fn,tn+fp,up+un,d.total]
    ].map(([k,...values])=>[k,...values.map(fmt)]))}
    <div class="stats">${metric(ppv,`PPV · ${tp}/${fmt(pos)}`)}${metric(un?npv+'–'+pct((tn+un)/neg):npv,`NPV${un?' bounds':''} · ${ratio}`)}</div>
    ${observation('Among those who tested negative',desc)}
    <p>Positive predictive value (PPV) asks how often a positive test preceded recurrence. Negative predictive value (NPV) asks how often a negative test preceded a full year without recurrence.</p>
    ${un?note('Bounds for unresolved outcomes','If all 25 unresolved people had an event, only 830 negatives remained event-free. If none did, 855 did. Dropping the 25 may select people with different risk. A single complete-case estimate requires assumptions about missingness.'):
       note('Fixed sensitivity and specificity','In both complete populations, sensitivity is 80% among people with recurrence and specificity is 95% among people without it. Lower recurrence makes false positives a larger share of positive tests.')}
    <p class="caption">Separate teaching populations. These figures do not use the eight fictional timelines or any clinical trial.</p>`};
}
function landmarkRows(day){
  return D.events.map(e=>{
    const id=e.fictional_id,draws=D.draws.filter(d=>d.fictional_id===id);
    const draw=draws.find(d=>+d.planned_day===+day);
    const end=e.recurrence_day?'Recurrence':e.death_day?'Competing death':e.censor_reason==='administrative'?'End of study':'Lost to follow-up';
    const excluded=(e.recurrence_day&&+e.recurrence_day<=day)||(e.death_day&&+e.death_day<=day)||+e.last_day<day;
    const late=draw?.actual_day&&Number(draw.actual_day)>day;
    const valid=Boolean(!excluded&&draw?.evaluable==='1'&&draw.actual_day&&!late);
    return {id,end:`${end} · day ${e.last_day}`,eligible:!excluded,valid,hit:valid&&positive(draw.status),
      status:excluded?'Outside risk set':late?'Not yet collected':labelState[draw?.status||'not_collected'],
      first:draws.filter(d=>d.evaluable==='1'&&positive(d.status)).sort((a,b)=>a.actual_day-b.actual_day)[0]?.actual_day,
      history:draws.map(r=>`Day ${r.planned_day} · ${labelState[r.status]}`).join(' / ')};
  });
}
function landmarkLab({day}){
  const ever=day==='ever',rows=landmarkRows(ever?30:+day);
  const eligible=rows.filter(x=>x.eligible).length,valid=rows.filter(x=>x.valid).length,hits=rows.filter(x=>x.hit).length;
  const warning='Using later results would put future information into a baseline group. There is no valid baseline comparison here.';
  const summary=ever?warning:`At day ${day}, ${eligible} people remain eligible. ${valid} have evaluable samples and ${hits} test positive.`;
  return {summary,view:`
    ${ever?callout('Stop at the time origin',warning+' Someone with more visits has more chances to be called positive.','warn'):
    `<div class="stats">${metric(eligible,'eligible')}${metric(valid,'evaluable')}${metric(hits,'detected')}</div>
      <p>Include people under observation and alive without recurrence through day ${day}. Evaluate only the draw at that time. Exclude recurrence or death on or before that day.</p>`}
    ${table(ever?'Full histories · descriptive only':`Day ${day} · eligibility and specimen status`,ever?['Person','First detection','Last observation']:['Person','Eligible','Draw','Last observation'],rows.map(x=>ever?[x.id,x.first?'Day '+x.first:'None recorded',x.end]:[x.id,x.eligible?'Yes':'No',x.status,x.end]))}
    ${observation(ever?'Why the classification fails':'Check the exclusions',ever?'P01 is undetected at day 30. Only a later draw, on day 150, places P01 among those ever positive.':day==='30'?'P04 had a failed assay. This person is eligible but has no valid result. Later observations cannot repair this draw.':'P03 had a recurrence, P06 left observation and P07 died before day 150. P05 remains eligible but had no collection.')}
    <details><summary>See all planned draws</summary>${table('Fictional plasma records · days from surgery',['Person','Draw history'],rows.map(x=>[x.id,x.history]))}</details>
    ${note('One-year status.','P02 left follow-up on day 180. Treating that person as event-free at day 365 would assume an unobserved outcome. A death before recurrence is a competing event.') }`};
}
function assayDetails(a){
  return `${eyeline(a.assay_version)}<h2>${E(a.signal)}</h2>
  ${dl([['Clinical setting',a.intended_use],['Specimen',a.specimen],['When',a.window],['Measurement',a.measurement],['Unit or denominator',a.unit]])}
  ${observation('Definition in this study',a.definition)}
  <p>${E(a.validation_context)}</p>${refline(a.source_ids)}`;
}
function definitionLab({assay}){
  const a=byID(D.assays,assay);
  return {summary:`${a.setting}. ${a.specimen}. ${a.window}.`,view:assayDetails(a)+note('Compare definitions.','Each switch replaces the complete record. There is no shared cutoff across plasma DNA, transcript measurements and cellular phenotypes.')};
}
const groupLabels={entry:'Entry',assay:'Assay group',random:'Randomized',analysis:'Analysis'};
function groups(s){
  const entry=['entry',s.screened,s.screened_note];
  const assay=['assay',s.assay_evaluable,s.assay_note];
  const random=['random',s.randomized,s.randomized_note];
  const analysis=['analysis',s.analysis_n,s.analysis_note];
  if(s.study_id==='dynamic2')return [entry,random,analysis,assay];
  return s.design==='strategy'?[entry,random,assay,analysis]:[entry,assay,random,analysis];
}
function participantFlow(s,group){
  return `<ol class="flow">${groups(s).map(([id,n,text])=>`<li class="${id===group?'chosen':''}">
    <div><span>${E(groupLabels[id])}</span><b>${fmt(n)}</b></div><p>${E(text)}</p></li>`).join('')}</ol>`;
}
function flowLab({study:id,group}){
  const s=study(id);
  const [,n,desc]=groups(s).find(row=>row[0]===group);
  const first=D.results.find(r=>r.study_id===id);
  const summary=`${groupLabels[group]} · ${fmt(n)} people. ${desc}`;
  return {summary,view:`${eyeline(design[s.design])}<h2>${E(s.setting)}</h2>
    <p>${E(s.sampling)}</p>
    ${participantFlow(s,group)}
    <section class="fixed-result"><h3>${E(first.endpoint)} · ${E(first.horizon)}</h3>
      <p>${E(first.population)}. ${E(first.arm)} (n = ${fmt(first.denominator)}), ${E(first.value)}. ${E(first.comparator)} (n = ${fmt(first.comparator_denominator)}), ${E(first.comparator_value)}.</p>
      <p>${E(first.estimate)}. ${E(first.interval)}. ${E(first.interpretation)}</p>
      <p class="evidence-point">${paper(endpointSource(first),first.locator)} · ${weakLink(resultURL(first),'Outcome details')}</p>
    </section>
    <p class="caption">Highlighting a count leaves the outcome comparison unchanged. Some counts overlap or refer to one arm only.</p>
    ${group==='random'&&s.design!=='cohort'?dl([['Assigned strategy or treatment',s.arm],['Randomized control',s.comparator]]):''}
    ${observation('Limits of the comparison',s.limitation)}${studySources(s)}${refline(s.source_ids)}
    ${weakLink('lab/9?study='+id,'Other endpoints and analysis populations')}`};
}
function resultRows(r){
  const row=(key,n,d,v)=>[key,n?fmt(n):'—',d?fmt(d):'—',v];
  const rows=[row(r.arm,r.numerator,r.denominator,r.value)];
  if(r.comparator)rows.push(row(r.comparator,r.comparator_numerator,r.comparator_denominator,r.comparator_value));
  return rows;
}
function resultURL(r){
  return 'lab/9?'+new URLSearchParams({study:r.study_id,report:r.report_id,population:r.population_id,result:r.result_id});
}
function resultBody(r){
  const s=study(r.study_id);
  const status=!r.comparator?'Single observed group':s.design==='cohort'?'Observational comparison':design[s.design];
  return `${eyeline(status)}<h2>${E(r.endpoint)}</h2>
  ${dl([['Report',s.name+' · '+r.report],['Population',r.population],['Time horizon',r.horizon],['Data cutoff',r.cutoff],['Follow-up',r.follow_up]])}
  ${table('Reported outcomes',['Group','Numerator','Group size','Result'],resultRows(r))}
  <p class="caption">A dash means the count is unavailable or does not apply. Estimated survival and medians cannot supply event counts.</p>
  ${dl([['Estimate',r.estimate],['Uncertainty',r.interval],['Noninferiority margin',r.margin||'None applied to this result']])}
  ${observation('Interpretation',r.interpretation)}<p>${E(r.limitation)}</p>
  <p class="caption">${paper(endpointSource(r),r.locator)} · Record ${E(r.result_id)}</p>
  ${r.source_ids.includes('dynamic3-sap')?endpointBasis():''}
  ${r.population_id==='imvigor011-negative'?'<p class="caption">The host slide heading is incorrect. The embedded figure and its eligibility footnote describe the 357 participants who remained negative.</p>':''}${refline(r.source_ids)}`;
}
function endpointLab({result}){
  const r=D.results.find(x=>x.result_id===result);
  const summary=`${r.report}. ${r.population}. ${r.endpoint}. ${r.interpretation}`;
  return {summary,view:resultBody(r)+weakLink('lab/8?study='+r.study_id,'Trace who entered this study')};
}
function labModel(id,params={}){
  const state={},controls=[],changes=[];
  function choose(key,label,pairs,initial,select=false){
    const wanted=String(params[key]??initial??pairs[0][0]);
    const valid=pairs.some(([k])=>String(k)===wanted);
    const value=valid?wanted:String(initial??pairs[0][0]);
    if(!valid)changes.push(label);
    state[key]=value;
    controls.push((select?selectField:pills)(key,label,pairs,value));
    return value;
  }
  const numbers=arr=>arr.map(n=>[n,fmt(n)]);
  if(id===1){
    choose('n','Independent templates · N',numbers([0,100,1000,2000]),1000);
    choose('p','Target probability · p',[['0','0'],['0.001','0.001'],['0.01','0.01']],'0.001');
  }
  if(id===2)choose('copies','Reads per template',numbers([1,5,20]));
  if(id===3)choose('match','Comparison evidence',D.teaching.origins.map(o=>[o.id,o.title]));
  if(id===4){
    choose('visit','Day 90 plasma draw',['not_collected','failed','undetected','detected'].map(v=>[v,labelState[v]]));
    choose('scan','Positive scan · day',numbers([75,120,150,210,270]),210);
  }
  if(id===5)choose('risk','One-year population',D.teaching.populations.map(o=>[o.id,o.label]));
  if(id===6)choose('day','Start of observation',[['30','Day 30'],['150','Day 150'],['ever','Ever positive']]);
  if(id===7)choose('assay','Study setting',D.assays.map(a=>[a.id,a.setting]),null,true);
  if(id===8||id===9){
    const key=choose('study','Study',D.studies.map(s=>[s.study_id,s.name]),null,true);
    if(id===8)choose('group','Highlight a population',groups(study(key)).map(([k])=>[k,groupLabels[k]]),study(key).design==='cohort'?'analysis':'random');
    if(id===9){
      const list=D.results.filter(r=>r.study_id===key);
      const uniquePairs=(data,field,label)=>[...new Map(data.map(r=>[r[field],r[label]]))];
      const report=choose('report','Report',uniquePairs(list,'report_id','report'),null,true);
      const reportRows=list.filter(r=>r.report_id===report);
      const population=choose('population','Analysis population',uniquePairs(reportRows,'population_id','population'),null,true);
      const endpoints=reportRows.filter(r=>r.population_id===population);
      choose('result','Endpoint and horizon',endpoints.map(r=>[r.result_id,r.endpoint+' · '+r.horizon]),null,true);
    }
  }
  const lab=[sampleLab,readsLab,attributionLab,timelineLab,predictLab,landmarkLab,definitionLab,flowLab,endpointLab][id-1](state);
  const changed=changes.length?'Incompatible options were reset for '+changes.join(', ')+'. ':'';
  return {...lab,controls:controls.join(''),state,changed};
}
