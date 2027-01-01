// LUMEN-301 is the deterministic fictional trial from Clinical Trial Data Fundamentals.
const amlPanels={records:'Trace one record',remission:'Remission',visits:'Repeated labs',survival:'Survival',validation:'Validation',code:'Run the code'};
const amlKeywords={records:'ADSL ADRS ADTTE ADLB joins assignment cutoff',remission:'GLM logistic odds probability CR',
  visits:'neutrophils mixed effects repeated measurements REML',survival:'Cox hazard ratio OS EFS censoring',
  validation:'cross-validation grouped Brier discrimination',code:'Rust Python R ctypes cargo Cox logistic model estimates'};
const amlLessons={records:[2,3,13],remission:[16,17,18],visits:[31,32,33,34,35],survival:[36,37,38,39,40],validation:[41,42,44,47,48,49],code:[17,37,38,50]};
const amlRefs={records:['D28','D29'],remission:['D28','D7'],visits:['D28','D12','D30'],
  survival:['D29','D13','D14','D16','D31'],validation:['D28','D19','D21','D27'],code:['D28','D29','D7','D13']};
function amlLink(i){
  const panel=Object.keys(amlLessons).find(k=>amlLessons[k].includes(i));
  return panel?`<div class="crosslink"><span class="eyebrow">Fictional AML trial</span> ${link('aml/'+panel,'Apply this to LUMEN-301 · '+amlPanels[panel]+' →')}</div>`:'';
}
function amlBanner(){
  return `<a class="case-banner" href="#aml"><div><p class="eyebrow">Clinical case · Fictional AML trial</p>
  <h2>Survival at the analysis cutoff</h2><p>Seven deaths in the complete trial record occurred after the analysis cutoff. The model uses follow-up available at that date.</p></div>
  <div class="case-count"><strong>61</strong><small>Recorded deaths</small></div>
  <div class="case-count"><strong>54</strong><small>At the cutoff</small></div>
  <span class="under">Explore LUMEN-301 →</span></a>`;
}
function amlId(p){return p.USUBJID.slice(-3);}
function amlRecords(c,r){
  const a=D.aml;
  const last=a.people.find(p=>p.afterCutoff);
  const mix=a.people.find(p=>p.SAFFL==='Y'&&p.TRT01A!==p.TRT01P);
  const no=a.people.find(p=>p.SAFFL==='N');
  c.hint('These records illustrate treatment assignment, missing exposure and follow-up timing.');
  c.button('person',amlId(last),'Death after cutoff · '+amlId(last));
  c.button('person',amlId(mix),'Different kit · '+amlId(mix));
  c.button('person',amlId(no),'No dose · '+amlId(no));
  return metrics(['Randomized',a.n],['Treated',a.safety],['With selected labs',a.lab.people])+
    `<h2>${e(r.USUBJID)}</h2>
    <p>One row in <b>ADSL</b> identifies the participant. Use study and participant IDs together. Choose one parameter in each outcome table before joining to this row.</p>
    ${grid(['Source','Field','Recorded value'],[
      ['ADSL','Randomization · RANDDT',r.RANDDT],['ADSL','Age at entry',r.AGE+' years'],
      ['ADSL','Planned arm · TRT01P',r.TRT01P],['ADSL','First actual arm · TRT01A',r.TRT01A],
      ['ADRS','RESP / CR by day 60',r.RESP+' / '+r.CR],['ADLB','Selected neutrophil visits',r.visits.length],
      ['ADTTE','OS · follow-up',r.OSAVAL+' days'],['ADTTE','OS · end date / CNSR',r.OSADT+' / '+r.OSCNSR],
      ['ADSL','Complete extract · DTHDT',r.DTHDT||'No recorded death']
    ],'Fictional participant trace')}
    ${r.afterCutoff?note('Why this death is censored','The last evidence of being alive is dated '+r.OSADT+'. The recorded death on '+r.DTHDT+' is later than the 30 June 2026 cutoff. The analysis uses '+r.OSAVAL+' days and CNSR = 1. The later death must stay out of that snapshot.','warn'):
      r.TRT01P!==r.TRT01A?note('Planned assignment','The participant stays in the '+r.TRT01P.toLowerCase()+' group for randomized endpoints. '+(r.SAFFL==='N'?'Without a dose, the participant is absent from the safety analysis.':'The received kit differs from the assigned arm. Use the first actual arm for the descriptive laboratory comparison.'),'warn'):
      note('Read the end of follow-up',r.OSEVNTDESC+' on '+r.OSADT+'. The analysis time includes the randomization day. An event has CNSR = 0 and a censored observation has CNSR = 1.')}
    <h3>Status at the cutoff</h3>
    ${metrics(['Complete death dates',a.completeDeaths],['After cutoff',a.afterCutoff],['OS events',a.OS.events],['Censored',a.n-a.OS.events])}
    <p>Never infer events from a nonempty death-date field alone. The study’s time-to-event table applies the cutoff first. No outcome, future treatment history or follow-up measurement enters the baseline models.</p>
    ${foldTable(['Participant','Last known alive','Later death','OS days'],a.people.filter(p=>p.afterCutoff).map(p=>[p.USUBJID,p.OSADT,p.DTHDT,p.OSAVAL]),'Trace all post-cutoff deaths')}
    ${foldTable(['Participant','Planned','Actual','Fold'],a.people.map(p=>[p.USUBJID,p.TRT01P,p.TRT01A,p.fold]),'Inspect planned and received arms')}`;
}
function contrastTable(z,label,skip){
  const b=z.effects;
  return grid(['Conditional contrast',label,'95% lower','95% upper','Log-scale SE'],['Age +10 years','Assigned experimental vs control'].map((t,i)=>{
    const j=i+skip;
    return [t,num(b.ratio[j],3),num(b.low[j],3),num(b.high[j],3),num(b.se[j],3)];
  }),label+' and model-based Wald intervals');
}
function amlResponse(c,r){
  const a=D.aml;
  const code=c.choose('response','Day-60 outcome',[['RESP','Remission'],['CR','Complete remission']],'RESP',true);
  const z=a[code], b=z.effects.beta;
  const age=c.range('age','Fitted example · age',...z.ageRange,1,r.AGE);
  const prob=(v,t)=>1/(1+Math.exp(-(b[0]+b[1]*(v-60)/10+b[2]*t)));
  const years=seq(z.ageRange[1]-z.ageRange[0]+1).map(v=>z.ageRange[0]+v);
  return metrics(['Outcome',code],['Yes',z.successes+' / '+a.n],['Assigned-arm OR',num(z.effects.ratio[2],2)])+
    note('Choose one day-60 flag',code==='RESP'?'The course counts complete remission (CR) and two remission categories with incomplete blood count recovery (CRh and CRi). It counts missing qualifying response as no.':'Only a complete remission classified CR by day 60 qualifies. Use the supplied binary analysis flag. Do not count repeated adjudication rows as separate participants.')+
    grid(['Planned arm','Yes','Randomized','Observed fraction'],a.arms.map((s,i)=>[s,z.byArm[i].yes,z.byArm[i].n,pct(z.byArm[i].yes/z.byArm[i].n)]),'Day-60 analysis flags')+
    plot({title:'Age-adjusted logistic model',unit:'Fitted probability',axis:'Age in years',x:years,ylim:[0,1],cursor:age,
      series:a.arms.map((s,i)=>series(s,years.map(v=>prob(v,i)))),caption:'Illustrative full-sample curves. The selected age changes both probabilities. The log-odds difference stays fixed because this model has no interaction.'})+
    metrics(['Age',age],['Control',pct(prob(age,0))],['Experimental',pct(prob(age,1))],['Difference',num((prob(age,1)-prob(age,0))*100,1)+' pp'])+
    '<div class="formula">log[p / (1−p)] = '+num(b[0],3)+' + '+num(b[1],3)+' × (age − 60)/10 + '+num(b[2],3)+' × arm</div>'+
    contrastTable(z,'Odds ratio',1)+
    '<p>Code the planned experimental arm as 1 and control as 0. Exponentiate a coefficient to obtain its conditional odds ratio. The difference above is in percentage points. Each 95% interval exponentiates the log contrast plus or minus 1.96 standard errors.</p>'+
    note('Trace '+r.USUBJID,'Observed '+code+' = '+r[code]+'. A model trained without fold '+r.fold+' estimated '+pct(r[code+'_prob'])+' at the recorded age of '+r.AGE+'. The illustrated curves include this participant. Use held-out values for scoring.');
}
function amlLab(c,r){
  const z=D.aml.lab;
  const panel=c.choose('summary','Display',[['means','Observed means'],['fit','Mixed model'],['support','Visits available']],'means');
  const labels=z.visits.map(v=>v.visit.replace('Baseline','Base').replace('Day ','D'));
  const lines=panel==='support'?[series('Observed participants',z.visits.map(v=>v.n))]:
    D.aml.arms.map((arm,i)=>series(arm,z.visits.map(v=>panel==='means'?v.byArm[i].mean:v.fit[i])));
  return metrics(['Selected values',z.n],['Participants',z.people],['ICC',num(z.icc,3)])+
    plot({title:panel==='support'?'Follow-up thins over time':panel==='fit'?'Fitted means by first actual arm':'Observed means by first actual arm',
      labels,axis:'Nominal visit · categories, not elapsed time',unit:panel==='support'?'People':'Neutrophils · 10⁹/L',kind:panel==='support'?'bar':'line',zero:true,series:lines,
      caption:'Select ADLB rows with PARAMCD = NEUT, ANL01FL = Y and SAFFL = Y. An observed zero is a value. Do not fill an absent visit with zero.'})+
    grid(['Visit','Actual day','People','Control n','Experimental n','Mean','SD'],z.visits.map(v=>[v.visit,v.days[0]===v.days[1]?v.days[0]:v.days.join('–'),v.n,v.byArm[0].n,v.byArm[1].n,num(v.avg),num(v.sd)]),'Visit support and variability')+
    '<h3>One intercept per participant</h3><div class="formula">yᵢⱼ = β₀ + βvisitⱼ + βarm × receivedᵢ + bᵢ + εᵢⱼ</div>'+
    '<p>Visit is categorical, with baseline as the reference. The model shifts the whole trajectory for each participant. The fitted constant experimental-minus-control difference is '+num(z.beta[1],4)+' × 10⁹/L. Group by first actual treatment. Follow-up includes measurements after treatment ended. Actual day counts from the first dose, with a predose baseline possible on day 1. The model imposes a common visit pattern and a common residual variance.</p>'+
    metrics(['Group variance',num(z.group,4)],['Residual variance',num(z.residual,4)],['Day 85 support',z.visits.at(-1).n+' / '+z.people])+
    note('Check what the model overlooks','The observed spread changes by visit. Restricted maximum likelihood estimates one group variance and one common residual variance. The intraclass correlation (ICC) equals group variance divided by the sum of group and residual variances. Uneven follow-up can change the mix of participants.','warn')+
    (r.visits.length?grid(['Nominal visit','Actual day','Value · 10⁹/L'],r.visits.map(([name,value,day])=>[name,day,value]),'Selected visits for '+r.USUBJID)+'<p>All '+r.visits.length+' observations for '+r.USUBJID+' belong to fold '+r.fold+'.</p>':note(r.USUBJID,'This participant has no selected neutrophil visit in the safety analysis. Retain their randomized endpoints.'));
}
function amlSurvival(c,r){
  const a=D.aml;
  const code=c.choose('endpoint','Endpoint',[['OS','Overall survival'],['EFS','Event-free survival']],'OS',true);
  const z=a[code], os=code==='OS';
  const last=Math.max(...z.arms.map(arm=>arm.steps.at(-1).day));
  const day=c.range('day','Inspect day',1,last,1,os?118:1);
  c.button('day',os?118:1,os?'Find the tie · day 118':'Inspect induction · day 1');
  c.hint('Count everyone still followed just before the day. Then count events and censors separately.');
  const names=['Assigned arm','At risk','Events','Censors','Remaining','Survival'];
  const at=z.arms.map(({steps},i)=>{
    const s=steps.find(v=>v.day>=day);
    const past=steps.filter(v=>v.day<=day);
    const risk=s?.n||0, d=s?.day===day?s.d:0, cens=s?.day===day?s.c:0;
    return [a.arms[i],risk,d,cens,risk-d-cens,risk?pct(past.at(-1)?.s??1,2):'Beyond support'];
  });
  return metrics(['Events',z.events+' / '+a.n],['Censored',a.n-z.events],['Assigned-arm HR',num(z.effects.ratio[1],3)])+
    plot({title:os?'Overall survival':'Event-free survival',unit:'Kaplan–Meier estimate',axis:'Days from randomization',ylim:[0,1],xlim:[0,last],cursor:day,
      series:z.arms.map(({steps},i)=>series(a.arms[i],[1,...steps.map(v=>v.s)],{x:[0,...steps.map(v=>v.day)],step:true})),
      caption:'Unadjusted curves by assigned arm. The dashed vertical line marks the selected day. Few people remain late in follow-up.'})+
    '<h3>Day '+day+' · risk sets</h3>'+grid(names,at,'Risk sets on day '+day)+
    (os?note('Why day 118 matters','In the control arm, 55 participants are at risk. One dies and one is censored. Both count in the denominator. Only the death reduces survival, so the multiplier is 54/55. The next risk set contains 53 people.'):
      note('Why the curve drops immediately','The course assigns 25 induction failures and 4 deaths before remission to day 1. It also censors 6 people without an evaluable induction response on day 1. These assignments reflect the endpoint definition. They do not date 29 physical events to the day of randomization.','warn'))+
    note(r.USUBJID+' · '+code,r[code+'EVNTDESC']+' on analysis day '+r[code+'AVAL']+' (CNSR = '+r[code+'CNSR']+'). '+(day<=r[code+'AVAL']?'This participant belongs to the '+r.TRT01P.toLowerCase()+' risk set just before day '+day+'.':'This participant has already left the risk set.'))+
    foldTable(['Classification','Reason','People'],z.reasons.map(([flag,t,n])=>[flag?'Censored':'Event',t,n]),'Reconcile events and censoring')+
    foldTable(['Assigned arm','Day',...names.slice(1)],z.arms.flatMap((arm,i)=>arm.steps.map(s=>[a.arms[i],s.day,s.n,s.d,s.c,s.n-s.d-s.c,pct(s.s,3)])),'Inspect all risk sets')+
    '<h3>Adjust for age with a Cox model</h3><div class="formula">h(t | x) = h₀(t) exp[β₁ (age − 60)/10 + β₂ arm]</div>'+
    contrastTable(z,'Hazard ratio',0)+
    '<p>Compare instantaneous event rates at the same time among those still at risk. The two arms share one baseline hazard. The model uses Efron weights for tied events. This ratio alone cannot tell you the chance of an event by day 365.</p>'+
    note('Check proportional hazards','A scaled Schoenfeld residual test checks whether the fitted coefficients vary with time. The p-values are '+num(z.ph[0],3)+' for age, '+num(z.ph[1],3)+' for arm and '+num(z.ph[2],3)+' jointly. Limited events can hide departures. Inspect timing and follow-up before using a constant ratio.','warn')+
    '<p>Follow-up starts at randomization, counted as day 1. Read ADTTE separately for each endpoint. Relapse-free survival starts among responders and duration of response uses its own qualifying population. Pooling these rows would mix different time origins and denominators.</p>';
}

function amlValidation(c,r){
  const a=D.aml, v=a.lab;
  const k=c.choose('fold','Held-out fold',Object.keys(a.folds),String(r.fold),true);
  const test=a.people.filter(p=>String(p.fold)===k);
  const train=a.people.filter(p=>String(p.fold)!==k);
  const labs=v.folds.find(f=>String(f.fold)===k);
  const count=(people,key)=>people.filter(p=>p[key]==='Y').length;
  c.hint('Each participant appears in one held-out fold. The first table changes with your choice. The scores below it use all five folds.');
  return metrics(['Training people',train.length],['Held-out people',test.length],['Held-out lab rows',labs.visits])+
    '<h2>Fold '+k+'</h2>'+
    grid(['People','Control','Experimental','RESP yes','CR yes','With labs'],[['Training',train],['Held out',test]].map(([label,people])=>[label,...a.arms.map(a=>people.filter(p=>p.TRT01P===a).length),count(people,'RESP'),count(people,'CR'),people.filter(p=>p.visits.length).length]),'Assignments and outcomes by partition')+
    note('Keep one person together',r.USUBJID+' is in fold '+r.fold+'. '+(k===String(r.fold)?'Each fit used for this participant’s predictions excludes this entire fold.':'This participant belongs to the training partition for the selected fold.')+' The split balances planned arms. It uses no outcome information.')+
    foldTable(['Participant','Planned','RESP','Predicted','CR','Predicted','Visits'],test.map(p=>[p.USUBJID,p.TRT01P,p.RESP,pct(p.RESP_prob),p.CR,pct(p.CR_prob),p.visits.length]),'Inspect predictions for fold '+k)+
    '<h3>Prediction errors with age and assignment</h3>'+
    grid(['Endpoint','Predictor','Brier ↓','Log loss ↓','AUC ↑','Pairs'],['RESP','CR'].flatMap(code=>['model','reference'].map(m=>{
      const q=a[code][m];
      return [code,m==='model'?'Age + assignment':'Training fraction',num(q.brier,5),num(q.logLoss,5),num(q.auc,3),q.pairs];
    })),'Out-of-fold binary scores')+
    '<p>The Brier score averages squared probability errors. Log loss penalizes confident errors. Lower is better for each. For the area under the ROC curve (AUC), compare a responder and a nonresponder scored by the same fit. Weight each fold by its eligible pairs. The training fraction ties every pair within a fold and earns 0.5.</p>'+
    '<h3>Lab measurements in new participants</h3>'+
    grid(['Predictor','MAE by person','MAE by measurement'],[['Random intercept',v.error],['Training visit mean',v.reference]].map(([t,p])=>[t,num(p.person,5),num(p.row,5)]),'Held-out mean absolute error in 10⁹/L')+
    '<p>Refit on the other four folds. A new person has no estimated individual intercept, so predict with fixed effects only. Averaging absolute errors first within each person gives everyone equal weight. Averaging across measurements gives frequent visitors more influence. Units are 10⁹/L.</p>'+
    note('The simpler benchmarks hold up','The two logistic fits have higher Brier scores than the training fractions. The repeated-visit model also has slightly higher mean absolute error than visit means alone. These small differences describe one internal split of fictional data. The survival fits above estimate associations and have no held-out prediction scores.','warn');
}

function amlSource(file,language,model){
  const logit=model==='logistic';
  const name=file==='aml.R'?(logit?'glm':'coxph'):file==='aml.py'?(logit?'sm.GLM':'PHReg'):
    language==='hybrid'?'aml_'+model:model;
  const text=D.amlCode[file];
  const pos=text.indexOf(file==='aml_python_rust.py'?name:name+'(');
  if(pos<0)throw Error('Missing example function '+name+' in '+file);
  const code=e(text.slice(0,pos))+'<mark>'+e(name)+'</mark>'+e(text.slice(pos+name.length));
  return `<details class="case-source"><summary>analysis/${e(file)}</summary><pre tabindex="0" aria-label="${e(file)}">${code}</pre></details>`;
}
document.addEventListener('toggle',ev=>{
  if(!ev.target.open||!ev.target.matches('.case-source'))return;
  const block=ev.target.querySelector('pre'), mark=block.querySelector('mark');
  block.scrollTop=mark.offsetTop-block.clientHeight/3;
  block.scrollLeft=Math.max(0,mark.offsetLeft+mark.offsetWidth-block.clientWidth+25);
},true);
function amlCode(c,r){
  const modes={
    rust:['Rust','Read one compact row per randomized participant. The Rust command line program builds four design matrices. The library solves the score equations and calculates model-based standard errors without third-party crates.',
      'cargo run --quiet --offline --locked --manifest-path analysis/aml_rust/Cargo.toml',['aml_rust/src/main.rs','aml_rust/src/lib.rs']],
    hybrid:['Python + Rust','Python prepares contiguous arrays of doubles. Its standard ctypes library calls the same Rust functions in memory. Rust returns the log coefficients and standard errors. Python converts them to ratios and intervals.',
      'cargo build --offline --locked --manifest-path analysis/aml_rust/Cargo.toml\npython3 -B analysis/aml_python_rust.py',['aml_python_rust.py','aml_rust/src/lib.rs']],
    python:['Python','Join analysis tables by study and participant. Fit two binomial GLMs and two Cox models with statsmodels. The full analysis also fits the repeated-visit model and computes held-out predictions.',
      'python3 -B analysis/aml.py --contrasts',['aml.py']],
    r:['R','Use glm with a logit link and survival::coxph with Efron ties. R independently rebuilds the joins and checks Kaplan–Meier curves and proportional hazards.',
      'Rscript --vanilla analysis/aml.R --contrasts',['aml.R']]
  };
  const key=c.choose('language','Implementation',Object.entries(modes).map(([k,v])=>[k,v[0]]),'rust',true);
  const [label,desc,cmd,files]=modes[key];
  const model=c.choose('model','Highlight in source',[['logistic','Logistic'],['cox','Cox']],'logistic',true);
  c.hint('Open a source file to jump to the selected call. All four models run when you use the commands locally.');
  const rows=['RESP','CR','OS','EFS'].flatMap((k,i)=>{
    const b=D.aml[k].effects;
    return ['Age +10 years','Assigned arm'].map((t,j)=>{
      const pos=i<2?j+1:j;
      return [k,t,...['beta','se','ratio','low','high'].map(field=>num(b[field][pos],5))];
    });
  });
  return `<h2>${e(label)}</h2><p>${e(desc)}</p>
    <p>Extract the examples ZIP and enter <code>aml/</code>. The same files sit at the top level of the evidence ZIP. See <code>methods/aml.md</code> for setup and assumptions.</p>
    <pre>${e(cmd)}</pre>${download('examples','Get examples')}
    <h3>One row in models.csv</h3>
    ${grid(['ID','Age','Experimental','RESP','CR','OS days','OS event','EFS days','EFS event'],
    [[r.USUBJID,r.AGE,+(r.TRT01P==='Experimental'),+(r.RESP==='Y'),+(r.CR==='Y'),r.OSAVAL,1-r.OSCNSR,r.EFSAVAL,1-r.EFSCNSR]],'Compact model input')}
    <p>The experimental indicator uses planned assignment. Event equals 1 − CNSR. The Rust routes read this compact table. Python and R rebuild the inputs from ADaM records.</p>
    <h3>Read the source</h3>
    <p>${model==='logistic'?'Follow the binary fit for RESP and CR. Each row supplies age, planned arm and the response flag.':'Follow the time-to-event fit for OS and EFS. Each row supplies age, planned arm, follow-up days and the event indicator.'} ${key==='hybrid'?'The highlighted Python call and Rust entry point share the same name.':''}</p>
    ${files.map(f=>amlSource(f,key,model)).join('')}
    <h3>Expected output · full sample</h3>
    ${grid(['Outcome','Predictor','β','SE','Ratio','95% lower','95% upper'],rows,'Model-based estimates and Wald intervals')}
    <p>RESP and CR use odds ratios. OS and EFS use hazard ratios. Small numerical differences can arise from convergence tolerances. The hybrid and Rust programs share one solver. Use the separate Python and R fits to check the estimates independently.</p>`;
}
function amlCase(item){
  const panel=Object.hasOwn(amlPanels,item)?item:'records';
  const c=new Controls();
  const who=c.choose('person','Fictional participant',D.aml.people.map(p=>[amlId(p),p.USUBJID]),'016');
  const r=D.aml.people.find(p=>amlId(p)===who);
  const renderers={records:amlRecords,remission:amlResponse,visits:amlLab,survival:amlSurvival,validation:amlValidation,code:amlCode};
  const result=renderers[panel](c,r);
  const go=k=>'aml/'+k+'?person='+who;
  const nav=Object.entries(amlPanels).map(([k,t])=>`<a href="#${go(k)}" ${k===panel?'class="active" aria-current="page"':''}>${e(t)}</a>`).join('');
  const keys=Object.keys(amlPanels),next=keys[keys.indexOf(panel)+1];
  const findings={
    records:['One person, several analysis populations','Of 120 randomized participants, 117 received a dose. Joining visits to people changes the number of rows without changing who was randomized.'],
    remission:['Response depends on the endpoint','The same 120 participants contribute to both binary models. The broader remission endpoint includes responses that fall short of complete remission.'],
    visits:['Repeated counts within participants','The analysis uses 649 measured neutrophil counts. Several measurements from one person share a baseline and cannot stand in for independent people.'],
    survival:['Seven deaths fall after the cutoff','The complete file contains 61 deaths. Only 54 contribute events to the overall survival comparison at 30 June 2026.'],
    validation:['Assessment follows the participant','Each of five folds holds out 24 participants. Repeated records from the same person stay together.'],
    code:['The same model across implementations','The endpoint flag and analysis time determine which records enter each likelihood. Each implementation uses the same fixed participant table.']
  };
  return section('LUMEN-301 · Fictional acute myeloid leukemia trial',...findings[panel])+
    evidenceAt(amlRefs[panel][0],'Synthetic records at 30 June 2026 · analysis/aml.py and data/aml.json. These examples provide no clinical evidence.')+
    `<nav class="tabs case-tabs" aria-label="AML analysis">${nav}</nav>
    <div class="workbench"><aside class="controls"><div class="control-head"><h2>${e(amlPanels[panel])}</h2><button data-reset>Reset</button></div>${c.html}</aside>
    <div class="results" id="results">${result}</div></div>
    <div class="fast"><span class="eyebrow">${e(r.USUBJID)} · Fold ${r.fold}</span>${next?link(go(next),amlPanels[next]+' →','primary'):link('library/data','Visit the library →','primary')}</div>
    <section class="reading-end"><h2>Follow the calculation</h2>
    <div class="further">${amlLessons[panel].map(lessonLink).join('')}</div>
    <p>Inspect the <a href="${e(sourceById.D28.url)}" target="_blank" rel="noopener noreferrer">original clinical data course</a> for the analysis tables and derivation rules. This case uses the default 30 June 2026 cutoff.</p>
    <p>${link(go('code'),'Compare Rust, Python + Rust, Python and R')} or download the analysis, split assignments and saved predictions.</p>
    ${download('examples','Get examples')} ${download('evidence','Get evidence')}${citations(amlRefs[panel])}</section>`;
}
