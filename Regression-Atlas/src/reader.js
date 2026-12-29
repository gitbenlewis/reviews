const parts=[
 ['Frame the question','Reject the perfect forecast and define a fair comparison.'],
 ['Ordinary least squares','Follow the path from a residual to an interval.'],
 ['Diagnostics and feature engineering','Find what the fitted line leaves behind.'],
 ['Generalized linear models','Match measurements, probabilities and rates to a link.'],
 ['Regularization and high dimensions','Trade flexibility for stability and compress many predictors.'],
 ['Flexible regression','Find the cost of fitting a bend, a tail or an interaction.'],
 ['Mixed effects and repeated observations','Decide what can be learned from other members of a group.'],
 ['Survival and hazard ratios','Rebuild the risk set and distinguish a rate from a probability.'],
 ['Cross-validation and selection','Keep every learned step on the right side of a split.'],
 ['Evaluate and communicate','Choose a loss, assess transfer and defend a conclusion.']
];
const exercises=['Forecast errors','Line and influence','Categories and interactions','Odds and exposure',
 'Bias and shrinkage','Components and screening','Repeated observations','Event times and Cox regression',
 'Fold assignments and tuning','Calibration and reporting'];
const sources=new Map();
const sourceById={};
for(const item of D.sources) {
  const key=item.url.replace(/\/$/,'');
  if(!sources.has(key)) sources.set(key,{...item,number:sources.size+1,locators:new Set(),ids:[]});
  const record=sources.get(key);
  record.locators.add(item.locator);
  record.ids.push(item.id);
  sourceById[item.id]=record;
}
let route='', item='', state=new URLSearchParams();
let assessmentSeen=false;
try { assessmentSeen=sessionStorage.getItem('regression-assessment')==='seen'; } catch {}
function markAssessment(){
  assessmentSeen=true;
  try { sessionStorage.setItem('regression-assessment','seen'); } catch {}
}
const main=$('#main');
const link=(path,text,cls='')=>`<a class="${cls}" href="#${e(path)}">${e(text)}</a>`;
const lessonLink=k=>link('lesson/'+k,digits(k)+' · '+D.lessons[k-1].title);
const labLink=k=>link('lab/'+k,digits(k)+' · '+D.labs[k-1].title);
const pathWithState=()=>route+(item?'/'+item:'')+(state.size?'?'+state:'');
const section=(label,title,lead='')=>`<div class="section-intro"><p class="eyebrow">${e(label)}</p><h1>${e(title)}</h1>${lead?`<p class="lead">${e(lead)}</p>`:''}</div>`;
const chapterNav=(kind,k,list)=>`<nav class="pager" aria-label="Adjacent ${kind}s">${k>1?link(kind+'/'+(k-1),'← '+list[k-2].title):link(kind+'s','← All '+kind+'s')}${k<list.length?link(kind+'/'+(k+1),list[k].title+' →'):link('library/data','Data and exercises →')}</nav>`;
const download=(part,caption)=>`<button class="download" data-zip="Regression-${part}.zip">${e(caption)} ↓</button>`;
function citations(ids,title='Sources and locations'){
  const groups=[...new Set(ids.map(k=>sourceById[k]))];
  return `<details class="sources"><summary>${e(title)} · ${groups.length}</summary>${groups.map(sourceItem).join('')}</details>`;
}
function sourceItem(r){
  return `<article class="source"><div class="sn">[${r.number}]</div><div><a href="${e(r.url)}" target="_blank" rel="noopener noreferrer">${e(r.title)} ↗</a><p>${e(r.author)} · ${e(r.year)}</p><small>${e([...r.locators].join(' '))}</small></div></article>`;
}
function referenceRow(ids){
  return [...new Set(ids.map(k=>sourceById[k]))].map(s=>
    `<a class="ref" href="#library/sources?ref=${s.number}" title="${e(s.title)}" aria-label="Source ${s.number}, ${e(s.title)}">[${s.number}]</a>`).join(' ');
}
function heroChart(){
  const degree=[1,3,12].includes(+state.get('degree'))?+state.get('degree'):3;
  const t=D.simulation.trials.find(t=>t.degree===degree&&t.sd===.8&&t.n===20);
  const X=v=>308+v*248, Y=v=>177-v*65;
  const curve=(a,extra)=>`<path d="${a.map((v,i)=>(i?'L':'M')+X(D.simulation.grid[i])+' '+Y(v)).join(' ')}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  return `<div class="hero-controls"><span class="eyebrow">Model flexibility</span><div class="segment" role="group" aria-label="Model flexibility">${[[1,'Low'],[3,'Medium'],[12,'High']].map(([k,v])=>
    `<button data-set="degree" data-to="${k}" aria-pressed="${k===degree}">${v}</button>`).join('')}</div></div>
  <svg class="hero-chart" role="img" viewBox="0 0 600 340" aria-labelledby="curve-title">
  <title id="curve-title">Degree ${degree} polynomial on 20 simulated observations, showing fitted curves for nine samples and the known mean.</title>
  <defs><clipPath id="panel"><rect x="42" y="10" width="532" height="302"/></clipPath></defs>
  <g fill="none" stroke="#b1c7bc" stroke-width=".85" stroke-dasharray="2 5">
  ${seq(9).map(j=>`<path d="M${60+j*62} 12v294"/>`).join('')}
  ${[-2,-1,0,1,2].map(v=>`<path d="M44 ${Y(v)}H574"/>`).join('')}</g>
  <g class="graph-labels" text-anchor="end">${[-2,-1,0,1,2].map(v=>`<text x="32" y="${Y(v)+6}">${v}</text>`).join('')}</g>
  <g class="graph-labels" text-anchor="middle">${[-1,-.5,0,.5,1].map(v=>`<text x="${X(v)}" y="334">${v}</text>`).join('')}</g>
  <g clip-path="url(#panel)">
  ${t.curves.slice(1).map(row=>curve(row,'stroke="#277f74" stroke-width="1.8" opacity=".27"')).join('')}
  ${curve(D.simulation.truth,'stroke="#9f4728" stroke-width="2.5" stroke-dasharray="7 7"')}
  ${curve(t.curves[0],'stroke="#064c41" stroke-width="5"')}
  ${t.x.map((x,i)=>`<circle cx="${X(x)}" cy="${Y(t.y[i])}" r="6.7" fill="#cf5025" stroke="#fffaf0" stroke-width="2.2"/>`).join('')}
  </g></svg>
  <div class="hero-legend"><span><i class="dot"></i> Training points</span><span><i></i> Fitted curve</span><span><i class="dash"></i> True mean</span></div>
  <div class="readout"><div><small>Training error</small><b>${num(t.train)}</b></div><div><small>New data error</small><b>${num(t.measured)}</b></div>
  <div class="hero-caption">Mean squared error over 320 samples<br>${link('lab/9?n=20&sd=0.8&degree='+degree,'Inspect the simulation →')}</div></div>
  <details class="hero-info"><summary>About the plot and data</summary>
    <p>Input x runs from −1 to 1. The vertical axis is response y. The solid line fits the orange points. Faint lines show eight other fits. The dashed line is sin(3x) + 0.4x². Lines outside the displayed range are clipped. Errors average 320 draws with noise SD 0.8.</p>
    ${grid(['x','Observed y'],t.x.map((x,i)=>[x,t.y[i]]),'First training sample')}
    ${grid(['x','Mean',...seq(9).map(i=>'Fit '+(i+1))],D.simulation.grid.map((x,i)=>[x,D.simulation.truth[i],...t.curves.map(c=>c[i])]),'Fitted curves')}</details>`;
}
function home(){
  return `<section class="hero">
  <div class="hero-text"><p class="eyebrow"><span class="ruler"></span>An interactive field guide</p>
  <h1>Regression and <em>statistical learning</em></h1>
  <p class="lead">A model predicts daily bike rentals perfectly. Would you use it to plan tomorrow’s staffing?</p>
  <div class="actions">${link('lab/1','Investigate the forecast →','primary')}${link('lessons','Browse 50 lessons','under')}</div>
  </div><div class="hero-demo">${heroChart()}</div></section>
  <section class="route-map"><div class="strip-heading"><h2>The 15-minute route</h2><span>Three experiments · No code required</span></div>
  <div class="route-links">${[[1,'Spot the leak','Choose what you know before the first rental.'],[9,'Fit the noise','Watch training error fall as new data get harder to predict.'],[20,'Defend a decision','Audit a claim and take your model report with you.']].map(([id,title,text],i)=>
    `<a class="route-step" href="#lab/${id}"><span class="step-no">${digits(i+1)}</span><span><strong>${e(title)} <i>↗</i></strong><small>${e(text)}</small></span></a>`).join('')}</div></section>
  ${amlBanner()}
  <section class="browse"><div class="strip-heading"><h2>Inside the atlas</h2>${link('lessons','View all 50 lessons →')}</div>
  <div class="parts">${parts.map(([title,desc],i)=>`<a href="#lessons/${i+1}"><span>${digits(i+1)}</span><div><strong>${e(title)}</strong><small>${e(desc)}</small></div><i>→</i></a>`).join('')}</div></section>`;
}
function lessonIndex(k) {
  return section('Study guide · 10 parts','Lessons','Follow a problem from the first observation to the final evaluation. Each lesson includes a worked example and two questions.')+
    `<div class="index-layout"><nav class="toc" aria-label="Lesson parts">${link('lessons','All lessons',k?'':'active')}${parts.map(([t],i)=>link('lessons/'+(i+1),digits(i+1)+'  '+t,k===i+1?'active':'')).join('')}</nav>
    <div>${parts.map(([title,desc],i)=>!k||i===k-1?
    `<section class="part"><p class="eyebrow">Part ${digits(i+1)}</p><h2>${e(title)}</h2><p>${e(desc)}</p>
    ${D.lessons.slice(i*5,i*5+5).map(l=>`<a class="index-entry" href="#lesson/${l.id}"><span>${digits(l.id)}</span><div><strong>${e(l.title)}</strong><small>${e(l.question)}</small></div><i>↗</i></a>`).join('')}</section>`:'').join('')}
    ${k?link(k<10?'lessons/'+(k+1):'labs',k<10?'Next part →':'All labs →','primary'):''}</div></div>`;
}
function quizCard(q,i){
  const selected=state.get('q'+i), answered=selected!==null&&q.options[+selected]!==undefined;
  const correct=answered&&+selected===q.answer;
  return `<fieldset class="quiz"><legend>${i+1}. ${e(q.q)}</legend>${q.options.map((option,j)=>
    `<button data-set="q${i}" data-to="${j}" aria-pressed="${selected===String(j)}" class="${selected===String(j)?correct?'good':'bad':''}"><span>${'ABCDEF'[j]}</span>${e(option)}</button>`).join('')}
    ${answered?note(correct?'Correct':'Look again · '+q.options[q.answer],q.why,correct?'':'warn'):''}</fieldset>`;
}
function lesson(l){
  const p=Math.floor((l.id-1)/5);
  return `<nav class="crumb">${link('lessons','Lessons')} <span>/</span> ${link('lessons/'+(p+1),parts[p][0])}</nav>
    <article><div class="lesson-heading">${section('Lesson '+digits(l.id)+' of 50',l.title,l.question)}</div>
    <div class="lesson-spread"><div class="prose"><h2>${e(l.lead)}</h2>${l.explain.map(v=>'<p>'+e(v)+'</p>').join('')}
    <div class="formula">${formulaMarkup(l.formula)}</div>
    <details><summary>How the equation works</summary><p>${e(l.math)}</p></details></div>
    <aside>${plot(l.figure)}<div class="callout"><span class="eyebrow">Worked example</span><p>${e(l.worked)}</p></div></aside></div>
    <div class="reading-end">${note('What can go wrong',l.caution,'warn')}
    <div class="lab-jump"><div><span class="eyebrow">Try lab ${digits(l.lab)}</span><h3>${e(D.labs[l.lab-1].title)}</h3></div>
    ${link('lab/'+l.lab,'Open lab →','primary')}</div>
    ${amlLink(l.id)}${citations(l.refs)}</div>
    <section class="checks"><div class="strip-heading"><h2>Check your reasoning</h2><button data-reset>Reset answers</button></div><div class="two">${l.quiz.map(quizCard).join('')}</div></section>
    ${chapterNav('lesson',l.id,D.lessons)}</article>`;
}
function labIndex(){
  return section('Practice · 20 interactive labs','Labs','Change an assumption, inspect the result and compare it with the same calculation in Python, R, Rust and Python + Rust.')+
  `<div class="lab-directory">${exercises.map((name,i)=>`<section><p class="eyebrow">Exercise ${digits(i+1)}</p><h2>${e(name)}</h2>
  ${D.labs.slice(i*2,i*2+2).map(l=>`<a class="index-entry" href="#lab/${l.id}"><span>${digits(l.id)}</span><div><strong>${e(l.title)}</strong><small>${e(l.question)}</small></div><i>↗</i></a>`).join('')}</section>`).join('')}</div>`;
}

const modelRows=[['target','Quantity estimated'],['formula','Equation or criterion'],['loss','How it fits'],['scale','How to read a coefficient'],['assume','Assumptions'],['tune','Training choices'],['check','Diagnostic'],['validate','Fair evaluation'],['trade','When it helps and when it fails']];
function compare(){
  const c=new Controls();
  const outcome=c.choose('outcome','What is measured?',[['continuous','Continuous'],['binary','Binary event'],['count','Count or rate'],['positive','Strictly positive, skewed'],['time','Censored time to event'],['unknown','Outcome not yet defined'],['any','All outcome types']],'continuous');
  const unit=c.choose('unit','Independent unit',[['row','Independent observation'],['person','Person, donor or site'],['day','Ordered day'],['unknown','Unknown']],'row');
  const rep=c.choose('repeat','Repeated observations',[['no','One per unit'],['yes','Repeated within unit']],'no');
  const horizon=c.choose('horizon','Where will it be used?',[['same','New rows, same setting'],['future','Future dates'],['new','New group or site'],['known','Later visit, known group'],['unknown','Undecided']],'same');
  const size=c.choose('size','Effective sample size',[['any','No size constraint'],['small','Few independent observations'],['wide','More predictors than units'],['large','Many independent units']],'any');
  const missing=c.choose('missing','Missing values',[['none','Complete inputs'],['some','Some predictors missing'],['event','Outcome or follow-up missing'],['absent','Feature unavailable at prediction']],'none');
  const need=c.choose('need','Main aim',[['either','Compare methods'],['explain','Read an adjusted coefficient'],['predict','Predict new outcomes'],['causal','Estimate an intervention effect']],'either');
  const grouped=rep==='yes', manual=outcome==='any';
  const q=[];
  if([outcome,unit,horizon].includes('unknown')) q.push('Define the outcome, independent unit and application first.');
  if(need==='causal')q.push('Specify the intervention, timing, confounders and identification assumptions. Prediction accuracy cannot identify this effect.');
  if(missing==='absent')q.push('Remove the unavailable input or change the prediction time. Imputation cannot recreate future information.');
  if(missing==='event')q.push('Clarify censoring, dropout or label missingness and assumptions before evaluating performance.');
  if(horizon==='known'&&!grouped)q.push('A later visit requires an observed group history. Specify repeated measurements.');
  if(grouped&&unit==='row')q.push('Choose the independent person, donor or site for repeated measurements.');
  if(horizon==='new'&&unit!=='person')q.push('Identify the group or site that must be absent from training.');
  const list=D.methods.filter(m=>{
    if(!manual&&!m.outcomes.includes(outcome))return false;
    if(!manual&&(grouped!==(m.form==='group')))return false;
    if(need==='explain'&&m.form==='derived')return false;
    if(size==='small'&&!['small','wide'].includes(m.size))return false;
    if(size==='wide'&&m.size!=='wide')return false;
    return true;
  });
  if(!list.length)q.push('No reviewed pair meets this combination. Examine whether a simpler question, more independent data or a specialized model is needed.');
  const valid=q.length===0;
  const strategy=[
    horizon==='known'?'Freeze group histories before the forecast. Assess later observations without using later labels.':
    horizon==='new'?'Hold out whole groups or sites at both tuning and evaluation.':
    horizon==='future'||unit==='day'?'Use forward splits with a gap for delayed labels and a horizon-matched baseline.':
    grouped?'Keep each group together when predicting beyond observed groups.':'Split independent units before learning any transformations.',
    missing==='some'?'Learn imputation and missingness indicators inside training. Test sensitivity to the missingness mechanism.':'',
    need==='explain'?'Predefine the contrast, scale, adjustment set and uncertainty method. Penalized slopes need special care after selection.':'',
    size==='small'?'Keep the number of estimated terms modest and report instability. Effective size depends on independent units, events and design.':'',
    need==='predict'?'Compare on the same held-out units against a practical baseline. Select using the loss that represents the decision.':''
  ].filter(Boolean).join(' ');
  let body='';
  if(valid){
    const opts=list.map(v=>[v.key,v.name]);
    const a=c.choose('left','First method',opts,opts[0][0]);
    const remaining=opts.filter(([key])=>key!==a);
    const b=remaining.length?c.choose('right','Second method',remaining,remaining[0][0]):null;
    const picks=[a,b].filter(Boolean).map(k=>list.find(m=>m.key===k));
    body=note(manual?'Manual comparison · all outcomes':list.length+' eligible '+(list.length===1?'method':'methods'),
      (manual?'This view ignores outcome and grouping filters. Check applicability before comparing. ':'')+strategy)+
      '<div class="method-pair">'+picks.map(m=>`<article><p class="eyebrow">Lesson ${digits(m.lesson)}</p><h2>${e(m.name)}</h2>
      <dl>${modelRows.map(([key,label])=>`<div><dt>${e(label)}</dt><dd class="${key==='formula'?'equation':''}">${key==='formula'?formulaMarkup(m[key]):e(m[key])}</dd></div>`).join('')}</dl>
      ${lessonLink(m.lesson)}<p>${referenceRow(D.lessons[m.lesson-1].refs)}</p></article>`).join('')+'</div>';
  }else body=note('Insufficient information for a recommendation',q.join(' '),'warn')+link('lesson/2','Define the unit and horizon →','under');
  return section('Model finder · '+D.methods.length+' methods','Compare models','Start with the decision. These filters narrow the methods covered here. They cannot certify a model or determine the sample size you need.')+
    `<div class="workbench"><aside class="controls"><div class="control-head"><h2>Your task</h2><button data-reset>Reset</button></div>${c.html}</aside><div class="results">
    ${body}<div class="shortcuts"><h3>Useful comparisons</h3>
    ${link('compare?left=lasso&right=elastic','Lasso and elastic net')}
    ${link('compare?left=pcr&right=pls','PCR and PLS')}
    ${link('compare?outcome=binary&left=logit&right=cloglog','Logit and complementary log-log')}
    ${link('compare?outcome=count','Poisson and negative binomial')}
    ${link('compare?outcome=binary&repeat=yes&unit=person&horizon=new','GLMM and GEE')}
    ${link('compare?outcome=time','Cox and changing effects')}
    ${link('compare?left=ols&right=boost&unit=day&horizon=future','Linear and boosted forecasts')}</div></div></div>`;
}
function library(tab){
  const panels={data:'Data and code',glossary:'Glossary',sources:'Sources'};
  const key=Object.hasOwn(panels,tab)?tab:'data';
  const nav=`<nav class="tabs" aria-label="Library">${Object.entries(panels).map(([k,v])=>link('library/'+k,v,k===key?'active':'')).join('')}</nav>`;
  let body='';
  if(key==='glossary'){
    body=`<label class="filter">Filter ${D.terms.length} terms<input type="search" id="filter" placeholder="Try partial pooling or censoring" autocomplete="off"></label>
      <div class="terms">${D.terms.map(t=>`<article data-filter><h3>${e(t.term)}</h3><p>${e(t.definition)}</p>${lessonLink(t.lesson)}</article>`).join('')}</div><p id="empty" hidden>No matching terms. Try another word.</p>`;
  }else if(key==='sources'){
    const ref=Number(state.get('ref'));
    const chosen=[...sources.values()].find(z=>z.number===ref);
    body=`<div class="source-list">${chosen?sourceItem(chosen)+link('library/sources','All sources →','under'):
      `<p>Methods review · 29 December 2026. These ${sources.size} linked resources are selected for teaching. Lesson and lab notes identify the relevant sections. External pages need internet access. Software version labels describe the analyses or linked edition. Online manuals can change.</p>
      <label class="filter">Find a source<input type="search" id="filter" placeholder="Author, title or section" autocomplete="off"></label>
      ${[...sources.values()].map(r=>'<div data-filter>'+sourceItem(r)+'</div>').join('')}<p id="empty" hidden>No sources match.</p>`}</div>`;
  }else{
    body=`<div class="resources">
    <article><p class="eyebrow">01 · Print</p><h2>Reference guide</h2><p>Follow the decision tree, work through the illustrated lessons and check the answer key. The PDF is a separate companion to this reader.</p><a class="download" href="output/pdf/Regression-reference-guide.pdf" download>Get the guide · PDF ↓</a></article>
    <article><p class="eyebrow">02 · Reproduce</p><h2>Worked examples</h2><p>Ten exercises in Python, R, Rust and Python + Rust with fixed inputs, a worked guide, scripts and expected results. Extract the ZIP before opening its README.</p>${download('examples','Exercises · ZIP')}</article>
    <article><p class="eyebrow">03 · Inspect</p><h2>Evidence and code</h2><p>Get the data dictionary, evaluation plan, model scripts, split assignments, saved predictions and lesson records. Start with methods/reproduce.md.</p>${download('evidence','Evidence · ZIP')}</article>
    </div>
    <div class="reading-end"><h2>What’s in the data?</h2>
    ${grid(['Study','Independent units','Learning question'],[['Bikes','731 dates · one system','Tomorrow’s demand'],['Voice','42 people · 5,875 recordings','Transfer to a new person'],['Growth','50 chicks · 578 weights','Population vs group trajectories'],['Lung','228 people · 165 deaths','Association and survival prediction']],'Studies and units')}
    <p>${link('aml','The LUMEN-301 case')} uses the fictional trial from Clinical Trial Data Fundamentals. The downloads include extracts of four analysis tables and ${link('aml/code','worked models in Rust, Python + Rust, Python and R')}. The trial is separate from the four observed studies.</p>
    <p>The daily rental table and derived support summaries use the UCI Bike Sharing and Parkinsons Telemonitoring datasets under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Changes include standardized line endings for day.csv, partitions, features, fits, derived summaries and figures. The evidence bundle documents these changes and omits raw participant and R dataset tables.</p>
    <p>The remaining experiments use constructed examples or simulations. Historical health data illustrate methods. They cannot support personal care decisions.</p>
    ${citations(['D1','D2','D3','D4'],'Study sources')}
    <h2>Run an exercise</h2><p>Extract the examples ZIP. Python uses NumPy. R uses survival for exercise 8. The README explains how to build the two Rust paths. Add --details for intermediate values.</p>
    <pre>python3 -B exercises.py 1 --details
Rscript --vanilla exercises.R 1 --details
cargo run --locked --manifest-path rust/Cargo.toml -- 1 --details
python3 -B python_rust.py 1 --details</pre>
    ${exercises.map((name,i)=>`<details><summary>${digits(i+1)} · ${e(name)}</summary><p>${e(exerciseNotes[i])}</p>
      <div class="further">${labLink(2*i+1)}${labLink(2*i+2)}</div><example-code exercise="${i+1}"></example-code></details>`).join('')}
    <h2>Use the atlas offline</h2><p>Save the HTML file and keep the PDF separately. All lesson text, charts, questions, labs and both ZIPs work from the HTML alone. Lab settings live in the address fragment. Reset removes your local choices from that view. Treat any revealed assessment data as seen.</p>
    <h3>Related applications</h3><p>Online readers can continue with the <a href="https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html">clinical trial data course</a> or the <a href="https://gitbenlewis.github.io/reviews/GRN-Atlas/">gene regulatory networks atlas</a>.</p></div>`;
  }
  return section('Reference and reproduction','Library')+nav+body;
}

function render(){
  chartIndex=0;
  const k=Number(item);
  if(route==='home'&&!item)return home();
  if(route==='lessons'&&(!item||Number.isInteger(k)&&k>=1&&k<=parts.length))return lessonIndex(k);
  if(route==='lesson'&&Number.isInteger(k)&&D.lessons[k-1])return lesson(D.lessons[k-1]);
  if(route==='labs')return labIndex();
  if(route==='lab'&&Number.isInteger(k)&&D.labs[k-1])return lab(D.labs[k-1]);
  if(route==='compare')return compare();
  if(route==='aml')return amlCase(item);
  if(route==='library')return library(item);
  return section('Page unavailable','That section could not be found.')+link('home','Return to the atlas','primary');
}
function navigate(){
  if(location.hash==='#main'){
    main.focus();
    return;
  }
  const [where,params]=location.hash.slice(1).split('?');
  [route,item='']=(where||'home').split('/');
  state=new URLSearchParams(params);
  main.innerHTML=render();
  for(const a of document.querySelectorAll('#sections a')){
    if(a.getAttribute('href')==='#'+({lesson:'lessons',lab:'labs'}[route]||route))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=(main.querySelector('h1')?.textContent||'Regression')+' · Regression Atlas';
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}
function replaceFragment(){
  history.replaceState(null,'','#'+pathWithState());
}
function refresh(key,value,node){
  const selected=node?.dataset.set, to=node?.dataset.to;
  if(route==='lab'&&assessmentSeen&&
    ((item==='2'&&state.get('held')!=='1'&&['family','lags','param','depth'].includes(key))||
     (item==='20'&&['design','baseline','guess'].includes(key)))){
    state.set('revised','1');
  }
  const id=node?.id;
  const top=window.scrollY;
  if(key===null) state=new URLSearchParams();
  else state.set(key,String(value));
  if(route==='aml'&&key==='person')state.delete('age');
  if(route==='lab'&&item==='3'&&(key==='intercept'||key==='slope'))state.delete('fit');
  if(route==='lab'&&item==='3'&&state.get('fit')==='1'){
    const y=Number($('#c-y').value);
    state.set('slope',String((y-2)/2));
    state.set('intercept',String(+((4+y)/3-(y-2)).toFixed(4)));
  }
  replaceFragment();
  const open=key===null?[]:[...main.querySelectorAll('details')].map(el=>el.open);
  const html=render();
  // Keep slider elements connected during a drag and keyboard repeat.
  if(node?.type==='range'&&['lab','aml'].includes(route)){
    const template=document.createElement('template');
    template.innerHTML=html;
    const updated=template.content;
    $('.results').replaceWith(updated.querySelector('.results'));
    for(const range of updated.querySelectorAll('.controls input[type="range"]')){
      const live=document.getElementById(range.id);
      live.value=range.value;
      live.setAttribute('aria-valuetext',range.getAttribute('aria-valuetext'));
      live.parentElement.querySelector('output').textContent=range.parentElement.querySelector('output').textContent;
    }
  } else main.innerHTML=html;
  if(key!==null)main.querySelectorAll('details').forEach((d,i)=>{if(open[i])d.open=true;});
  let focus=id?document.getElementById(id):null;
  if(selected)focus=[...main.querySelectorAll('[data-set]')].find(b=>b.dataset.set===selected&&b.dataset.to===to)||
    [...main.querySelectorAll('[data-set]')].find(b=>b.dataset.set===selected);
  if(key===null) focus=main.querySelector('[data-reset]');
  if(!focus&&node)focus=$('.controls input, .controls select, .controls button');
  if(focus&&document.activeElement!==focus)focus.focus({preventScroll:true});
  window.scrollTo(0,top);
  let msg=key===null?'Controls reset.':(main.querySelector('.metrics,.readout')?.innerText||'View updated.');
  if(route==='lesson'&&selected)msg=focus?.closest('.quiz')?.querySelector('.note')?.innerText||msg;
  $('#announce').textContent=msg;
}
function saveFile(name,blob){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url; a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),15000);
}
main.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-reset'))refresh(null,null,b);
  else if(b.hasAttribute('data-set'))refresh(b.dataset.set,b.dataset.to,b);
  else if(b.hasAttribute('data-zip')){
    const name=b.dataset.zip;
    const raw=atob(JSON.parse($('#downloads').textContent)[name]);
    saveFile(name,new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'application/zip'}));
  }else if(b.hasAttribute('data-report'))saveFile('forecast-review.md',new Blob([reportText],{type:'text/markdown;charset=utf-8'}));
});
main.addEventListener('change',event=>{
  const el=event.target;
  if(el.hasAttribute('data-key')&&el.type!=='range')refresh(el.dataset.key,el.type==='checkbox'?+el.checked:el.value,el);
});
const norm=t=>String(t).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^a-z0-9α-ω]+/gu,' ').trim();
main.addEventListener('input',event=>{
  const el=event.target;
  if(el.type==='range')refresh(el.dataset.key,el.value,el);
  if(el.id==='filter'){
    const words=norm(el.value).split(' ');
    let found=0;
    for(const block of main.querySelectorAll('[data-filter]')){
      const text=norm(block.textContent);
      block.hidden=!words.every(word=>text.includes(word));
      if(!block.hidden)found++;
    }
    $('#empty').hidden=found>0;
    $('#announce').textContent=found+' results';
  }
});
let dragging=null;
function dragPoint(ev){
  if(!dragging||dragging.pointer!==ev.pointerId)return;
  const {box,scale,domain,slope}=dragging;
  const [xmin,xmax,ymin,ymax,L,R,T,B]=domain;
  const x=xmin+((ev.clientX-box.left)*scale-L)*(xmax-xmin)/(R-L);
  const y=ymax-((ev.clientY-box.top)*scale-T)*(ymax-ymin)/(B-T);
  const a=Math.max(-5,Math.min(6,Math.round(20*(y-slope*x))/20));
  refresh('intercept',a,$('#c-intercept'));
}
main.addEventListener('pointerdown',ev=>{
  const svg=ev.target.closest('[data-drag]');
  if(!svg||ev.button!==0)return;
  const box=svg.getBoundingClientRect();
  ev.preventDefault();
  main.setPointerCapture(ev.pointerId);
  dragging={pointer:ev.pointerId,box,scale:560/box.width,domain:svg.dataset.drag.split(',').map(Number),slope:Number($('#c-slope').value)};
  dragPoint(ev);
});
main.addEventListener('pointermove',dragPoint);
for(const key of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(key,()=>{dragging=null;});

const directory=[
  ...D.lessons.map(l=>['Lesson '+digits(l.id),l.title,'lesson/'+l.id,[l.question,l.lead,...l.explain,l.math,l.worked].join(' ')]),
  ...Object.entries(amlPanels).map(([key,title])=>['AML case',title,'aml/'+key,'LUMEN-301 ADaM AML acute myeloid leukemia CDISC '+amlKeywords[key]]),
  ...D.labs.map(l=>['Lab '+digits(l.id),l.title,'lab/'+l.id,l.question+' '+l.action+' Python R Rust PyO3 Cargo Python + Rust']),
  ...D.methods.map(m=>['Model',m.name,'compare?outcome=any&left='+m.key,m.target+' '+m.scale]),
  ...D.terms.map(q=>['Term',q.term,'lesson/'+q.lesson,q.definition]),
  ...[...sources.values()].map(s=>['Source',s.title,'library/sources?ref='+s.number,s.author+' '+[...s.locators].join(' ')])
].map(([label,title,href,body])=>({label,title,href,front:norm(title),search:norm([label,title,body].join(' '))}));
const dialog=$('#search'), query=$('#query');
function find(){
  const q=norm(query.value),words=q.split(' ');
  const list=q?directory.filter(r=>words.every(v=>r.search.includes(v))).sort((a,b)=>Number(b.front.includes(q))-Number(a.front.includes(q))):
    directory.filter(r=>['lesson/6','lesson/16','lab/9','lab/14','lab/16','lab/17'].includes(r.href));
  $('#matches').innerHTML=`<p class="eyebrow" aria-live="polite">${q?list.length+(list.length===1?' match':' matches'):'Suggested starting points'}</p>`+
    list.slice(0,60).map(r=>`<a href="#${e(r.href)}"><small>${e(r.label)}</small>${e(r.title)}</a>`).join('')+
    (list.length>60?'<p>Showing the first 60 results. Add a term to narrow this list.</p>':'')+
    (!list.length?'<p>Try a shorter phrase, for example “bias” or “survival”.</p>':'');
}
function openSearch(){
  query.value='';
  find();
  dialog.showModal();
  query.focus();
}
$('#find').addEventListener('click',openSearch);
$('#close-search').addEventListener('click',()=>dialog.close());
query.addEventListener('input',find);
$('#matches').addEventListener('click',ev=>{if(ev.target.closest('a'))dialog.close();});
dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();});
document.addEventListener('keydown',ev=>{
  if(ev.key==='/'&&!dialog.open&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.target.matches('input,textarea,select')){
    ev.preventDefault();openSearch();
  }else if(dialog.open&&ev.key==='Escape'){
    ev.preventDefault();
    dialog.close();
  }else if(dialog.open&&ev.target===query){
    if(ev.key==='Enter'){ev.preventDefault();$('#matches a')?.click();}
    if(ev.key==='ArrowDown'){$('#matches a')?.focus();ev.preventDefault();}
  }
});
window.addEventListener('hashchange',navigate);
if('scrollRestoration' in history)history.scrollRestoration='manual';
navigate();
