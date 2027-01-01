const parts=[
 ['Prediction targets and timing', 'A daily rental count becomes known after the staffing decision.'],
 ['Ordinary least squares', 'A fitted line summarizes average duration and uncertainty for a single job.'],
 ['Diagnostics and feature engineering', 'Residuals and influential observations reveal how feature choices shape a fit.'],
 ['Generalized linear models', 'Families describe variation. Links connect means, probabilities and rates to predictors.'],
 ['Regularization and high dimensions', 'Shrinkage and dimension reduction can stabilize predictions from many inputs.'],
 ['Flexible regression', 'Curves, trees and quantiles capture different features of the outcome distribution.'],
 ['Mixed effects and repeated observations', 'Related visits share information and uncertainty.'],
 ['Survival and hazard ratios', 'Changing risk sets connect event rates to survival probabilities.'],
 ['Cross-validation and selection', 'The split controls what is known during model selection and fitting.'],
 ['Model evaluation and transfer', 'Losses, calibration and uncertainty determine which claims the comparison supports.']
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
const lessonLink=k=>link('lesson/'+k,D.lessons[k-1].title);
const labLink=k=>link('lab/'+k,D.labs[k-1].title);
const pathWithState=()=>route+(item?'/'+item:'')+(state.size?'?'+state:'');
const section=(label,title,lead='')=>`<div class="section-intro"><p class="eyebrow">${e(label)}</p><h1>${e(title)}</h1>${lead?`<p class="lead">${e(lead)}</p>`:''}</div>`;
const chapterNav=(kind,k,list)=>`<nav class="pager" aria-label="Related topics">${k>1?link(kind+'/'+(k-1),'← '+list[k-2].title):link(kind+'s',kind==='lesson'?'← All methods':'← All analyses')}${k<list.length?link(kind+'/'+(k+1),list[k].title+' →'):link('library/data','Data and code →')}</nav>`;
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
function primaryLink(id,caption){
  const {url,title}=sourceById[id];
  return `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(caption||title)} ↗</a>`;
}
function evidenceAt(id,location=''){
  const record=D.sources.find(s=>s.id===id);
  return `<div class="evidence-at">${primaryLink(id)} · ${e(location||record.locator)} ${referenceRow([id])}</div>`;
}
function forecastPanel(){
  markAssessment();
  const {scores:{final},intervals:{ridge}}=D.forecast;
  const days=D.bike.filter(r=>r.split==='final').length;
  const bar=(method,mae)=>`<div class="error-bar"><span>${method}</span><strong>${num(mae)}</strong>
    <span aria-hidden="true"><i style="width:${100*mae/final.seasonal.mae}%"></i></span></div>`;
  return `<figure class="forecast-panel">
    <figcaption><span class="eyebrow">Capital Bikeshare · Original analysis</span>
    <h2>Mean absolute error</h2><p>Rentals per day · lower is better</p></figcaption>
    <div class="invalid-score"><span>Same-day sum <small>After closing · ineligible</small></span><strong>0</strong></div>
    <p><b>Before opening</b> · ${days} one-day forecasts<br>1 July to 31 December 2012</p>
    ${bar('Same weekday last week',final.seasonal.mae)}
    ${bar('Ridge regression',final.ridge.mae)}
    <p>Ridge reduced the error by <strong>${num(-ridge.change)}</strong> rentals per day. For these fitted models and dates, the paired 95% bootstrap interval for the reduction was ${num(-ridge.bounds[1])} to ${num(-ridge.bounds[0])}.</p>
    <details><summary>Selection, uncertainty and saved predictions</summary>
    <p>Three earlier 90-day windows selected ridge with penalty 1 from 22 settings. We froze the fitted models on 30 June and updated the one-day and seven-day lags each morning. This assumes yesterday’s count was already available.</p>
    <p>Each of 2,000 resamples draws seven-day blocks of paired daily errors. The interval describes this period with fixed fits. Ordinary least squares averaged ${num(final.ols.mae)}, just ${num(final.ols.mae-final.ridge.mae)} above ridge. The interval compares ridge with the weekly baseline only.</p>
    <p>Revisions informed by these dates are exploratory. A new city or season requires a new evaluation.</p>
    <p><code>analysis/forecast.py</code> · select, assess and block_interval. ${link('lab/20','Paired errors and subgroups →')}</p>
    ${download('evidence','Predictions and code · ZIP')}</details></figure>`;
}
function home(){
  return `<section class="hero">
  <div class="hero-text"><p class="eyebrow"><span class="ruler"></span>Regression and statistical learning</p>
  <h1>A perfect forecast <em>after closing</em></h1>
  <p class="lead">Two same-day counts recover all ${D.overview.days} rental totals. Before opening, the best model from development missed by 879 rentals per day on later dates.</p>
  ${evidenceAt('D1','H. Fanaee-T · UCI · day.csv · casual + registered = cnt')}
  <div class="actions">${link('lab/1','Inspect input timing →','primary')}${link('lab/2?held=1&family=ridge','Daily errors →','under')}</div>
  </div>${forecastPanel()}</section>
  <section class="route-map"><div class="strip-heading"><h2>Prediction in practice</h2>${link('lessons','Browse methods →')}</div>
  <div class="route-links">${[['14?sample=voice','A new speaker','Holding out whole people changes the error for repeated voice recordings.'],['16?panel=observed','Survival analysis','A hazard ratio and a survival probability describe different contrasts.'],[20,'Forecast evaluation','The same fitted models face 184 later dates in one rental system.']].map(([id,title,text])=>
    `<a class="route-step" href="#lab/${id}"><span><strong>${e(title)} <i>↗</i></strong><small>${e(text)}</small></span></a>`).join('')}</div></section>
  <section class="hero"><div class="hero-text"><p class="eyebrow">Simulation · Polynomial regression</p>
  <h2>Training error falls as prediction error rises</h2>
  <p class="lead">The degree-12 curve can follow chance fluctuations in 20 noisy observations. A cubic fit leaves more error on the training points and predicts fresh observations more accurately on average.</p>
  ${link('lab/9','Bias, variance and noise →','under')}</div>
  <div class="hero-demo">${heroChart()}</div></section>
  ${amlBanner()}
  <section class="browse"><div class="strip-heading"><h2>Inside the atlas</h2>${link('lessons','All methods →')}</div>
  <div class="parts">${parts.map(([title,desc],i)=>`<a href="#lessons/${i+1}"><div><strong>${e(title)}</strong><small>${e(desc)}</small></div><i>→</i></a>`).join('')}</div></section>`;
}
function lessonIndex(k) {
  return section('Regression and statistical learning','Statistical methods','Worked examples connect the choice of outcome, assumptions about the data and evidence for predictions on new observations.')+
    `<div class="index-layout"><nav class="toc" aria-label="Method groups">${link('lessons','All methods',k?'':'active')}${parts.map(([t],i)=>link('lessons/'+(i+1),t,k===i+1?'active':'')).join('')}</nav>
    <div>${parts.map(([title,desc],i)=>!k||i===k-1?
    `<section class="part"><h2>${e(title)}</h2><p>${e(desc)}</p>
    ${D.lessons.slice(i*5,i*5+5).map(l=>`<a class="index-entry" href="#lesson/${l.id}"><div><strong>${e(l.title)}</strong><small>${e(l.lead)}</small></div><i>↗</i></a>`).join('')}</section>`:'').join('')}
    ${k?link(k<10?'lessons/'+(k+1):'labs',k<10?parts[k][0]+' →':'All analyses →','primary'):''}</div></div>`;
}
function workedSteps(steps){
  return steps.map(({label,lines,note})=>`<div class="algebra">
    <h4>${e(label)}</h4>
    <div class="equations">${lines.map(line=>`<div>${formulaMarkup(line.trim().replace(/ {3,}/g,' '))}</div>`).join('')}</div>
    <p>${e(note)}</p></div>`).join('');
}
function workedEquations(solution,extra=''){
  return `<details class="solution"${state.get('working')==='1'?' open':''}><summary><span class="eyebrow">Worked equations</span> ${e(solution.title)}</summary>
    <div class="steps">${workedSteps(solution.steps)}</div>${extra}</details>`;
}

// For the four observations in method 22, RSS = 4 + 4(b − 3)² after fitting the intercept.
function ridgeTerms(lambda,b){
  const error=(1+(b-3)**2)/2, penalty=lambda*b*b/2;
  return {error,penalty,total:error+penalty};
}
function ridgeCurve(lambda,b){
  const best=3/(1+lambda), objective=s=>ridgeTerms(lambda,s).total;
  const step=Math.ceil(Math.max(objective(0),objective(3.5))/4);
  const x=s=>37+96*s, y=q=>207-45*q/step;
  const line=(b1,q1,b2,q2)=>`<line x1="${x(b1)}" x2="${x(b2)}" y1="${y(q1)}" y2="${y(q2)}"/>`;
  // A quadratic Bézier reproduces the exact parabola using its tangent at b = 0.
  const curve=l=>`M${x(0)} ${y(5)} Q${x(1.75)} ${y(5-3*1.75)} ${x(3.5)} ${y(ridgeTerms(l,3.5).total)}`;
  return `<svg viewBox="0 0 396 259" class="loss-curve" role="img" aria-labelledby="loss-title"><title id="loss-title">${e(
      'Objective versus slope at λ = '+lambda+'. The minimum is '+labelNum(objective(best))+' at b = '+labelNum(best)+'. The selected slope '+labelNum(b)+' gives '+labelNum(objective(b))+'.')}</title>
    <g stroke="#d2ddd4">${seq(5).map(i=>line(0,i*step,3.5,i*step)).join('')}</g>
    <g text-anchor="end">${seq(5).map(i=>`<text x="27" y="${y(i*step)+5}">${i*step}</text>`).join('')}</g>
    <g text-anchor="middle">${seq(8).map(i=>`<text x="${x(i/2)}" y="229">${i/2}</text>`).join('')}
    <text x="205" y="253">Slope b</text></g>
    <g fill="none">
      <path d="${curve(0)}" stroke="#647873" stroke-dasharray="5 4" stroke-width="2"/>
      <path d="${curve(lambda)}" stroke="#076552" stroke-width="3"/>
      <g stroke="#076552" stroke-dasharray="3 3">${line(best,0,best,objective(best))}</g>
      <circle cx="${x(best)}" cy="${y(objective(best))}" r="6.5" fill="#fffef9" stroke="#076552" stroke-width="3"/>
      ${b===best?'':`<g stroke="#ad411d" stroke-width="1.5">${line(b,0,b,objective(b))}</g>`}
      <circle cx="${x(b)}" cy="${y(objective(b))}" r="4" fill="#ad411d"/>
    </g></svg>`;
}
function ridgeComparison(lambda,b){
  const best=3/(1+lambda), {error,penalty,total}=ridgeTerms(lambda,b);
  const gap=(1+lambda)*(b-best)**2/2, value=n=>Number(n.toFixed(6));
  return `<div class="loss-derivative">Q′(b) = ${lambda===0?'':labelNum(1+lambda)}b − 3 = 0  ⇒  b̂ = 3/${labelNum(1+lambda)} = ${labelNum(best)}</div>
    <dl class="loss-values">
    <div><dt>RSS / 8</dt><dd>${value(error)}</dd></div>
    <div><dt>λb² / 2</dt><dd>${value(penalty)}</dd></div>
    <div><dt>Total Q</dt><dd>${value(total)}</dd></div></dl>
    <p>${gap===0?'Minimum at b = '+labelNum(best)+'.':'At b = '+labelNum(b)+', Q is '+value(gap)+' above its minimum of '+labelNum(ridgeTerms(lambda,best).total)+' at b = '+labelNum(best)+'.'}
    At x = 1 the prediction is ${labelNum(10+b)}.</p>`;
}
function lossComparison(k){
  const choices=[[22,'Ridge','1.5'],[23,'Lasso','2'],[24,'Elastic net (α = ½)','5/3']];
  return '<p class="loss-links">Same four rows at λ = 1 '+choices.map(([id,label,slope])=>{
    const text=label+' · '+slope;
    return id===k?'<strong>'+text+'</strong>':link('lesson/'+id+'?working=1',text);
  }).join('  /  ')+'</p>';
}
function ridgeExplorer(figure){
  return `<section class="ridge-compare"><div>
    <h3>Where the minimum moves</h3>
    <p>The minimum balances the error RSS/8 and the penalty λb²/2. Moving b by Δ from that slope costs (1 + λ)Δ²/2.</p>
    <div class="slope-controls"><label>Penalty λ<select id="ridge-lambda">${figure.labels.map(v=>
      `<option${v==='1'?' selected':''}>${e(v)}</option>`).join('')}</select></label>
    <div><label for="ridge-slope">Slope b</label> <output id="ridge-value" for="ridge-slope">1.5</output><input id="ridge-slope" type="range" min="0" max="3.5" step="0.05" value="1.5"></div></div>
    <div id="ridge-report" aria-live="polite" aria-atomic="true">${ridgeComparison(1,1.5)}</div>
    <button type="button" class="reset-slope" id="ridge-fit">Use minimizing slope</button>
    </div><figure class="loss-plot">
    <figcaption class="loss-key"><span>Penalized loss Q</span><span>RSS / 8</span></figcaption>
    <div id="ridge-curve">${ridgeCurve(1,1.5)}</div>
    <p class="caption">The ring marks the minimum. The orange point is the selected slope. At λ = 0 the curves coincide.</p>
    </figure></section>`;
}
function moveRidge(minimize){
  const lambda=Number($('#ridge-lambda').value), slope=$('#ridge-slope');
  if(minimize)slope.value=3/(1+lambda);
  const b=Number(slope.value);
  $('#ridge-value').value=labelNum(b);
  $('#ridge-curve').innerHTML=ridgeCurve(lambda,b);
  $('#ridge-report').innerHTML=ridgeComparison(lambda,b);
}

function lessonWorking(l){
  const duplicate=l.id===22?ridgeExplorer(l.figure)+
    `<p>${e(l.duplicate)} ${link('lesson/8?working=1','Derive the split →')}</p>`:'';
  const compare=[22,23,24].includes(l.id)?lossComparison(l.id):'';
  return workedEquations(l.solution,duplicate+compare);
}

function lesson(l){
  const p=Math.floor((l.id-1)/5);
  return `<nav class="crumb">${link('lessons','Methods')} <span>/</span> ${link('lessons/'+(p+1),parts[p][0])}</nav>
    <article><div class="lesson-heading">${section(l.origin,l.title,l.lead)}${evidenceAt(l.primary)}</div>
    <div class="lesson-spread"><div class="prose">${l.explain.map(v=>'<p>'+e(v)+'</p>').join('')}
    <div class="formula">${formulaMarkup(l.formula)}</div>
    ${l.solution?`<p class="principle">${e(l.math)}</p>`:`<details><summary>How the equation works</summary><p>${e(l.math)}</p></details>`}</div>
    ${l.solution?lessonWorking(l):''}
    <aside>${plot(l.figure)}<div class="callout"><span class="eyebrow">Worked example</span><p>${e(l.worked)}</p></div></aside></div>
    <div class="reading-end">${note('Interpretation and limits',l.caution,'warn')}
    <div class="lab-jump"><div><span class="eyebrow">Interactive analysis</span><h3>${e(D.labs[l.lab-1].title)}</h3></div>
    ${link('lab/'+l.lab,'View analysis →','primary')}</div>
    ${amlLink(l.id)}${citations(l.refs)}</div>
    ${chapterNav('lesson',l.id,D.lessons)}</article>`;
}
function labIndex(){
  return section('Models and data','Interactive analyses','Each analysis pairs a figure or table with reproducible calculations in Python, R, Rust and Python + Rust.')+
  `<div class="lab-directory">${exercises.map((name,i)=>`<section><h2>${e(name)}</h2>
  ${D.labs.slice(i*2,i*2+2).map(l=>`<a class="index-entry" href="#lab/${l.id}"><div><strong>${e(l.title)}</strong><small>${e(l.intro)}</small></div><i>↗</i></a>`).join('')}</section>`).join('')}</div>`;
}

const modelRows=[['target','Quantity estimated'],['formula','Equation or criterion'],['loss','How it fits'],['scale','How to read a coefficient'],['assume','Assumptions'],['tune','Training choices'],['check','Diagnostic'],['validate','Fair evaluation'],['trade','When it helps and when it fails']];
function compare(){
  const c=new Controls();
  const outcome=c.choose('outcome','Outcome type',[['continuous','Continuous'],['binary','Binary event'],['count','Count or rate'],['positive','Strictly positive, skewed'],['time','Censored time to event'],['unknown','Outcome not yet defined'],['any','All outcome types']],'continuous');
  const unit=c.choose('unit','Independent unit',[['row','Independent observation'],['person','Person, donor or site'],['day','Ordered day'],['unknown','Unknown']],'row');
  const rep=c.choose('repeat','Repeated observations',[['no','One per unit'],['yes','Repeated within unit']],'no');
  const horizon=c.choose('horizon','Prediction setting',[['same','New rows, same setting'],['future','Future dates'],['new','New group or site'],['known','Later visit, known group'],['unknown','Undecided']],'same');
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
      '<div class="method-pair">'+picks.map(m=>`<article><p class="eyebrow">${e(parts[Math.floor((m.lesson-1)/5)][0])}</p><h2>${e(m.name)}</h2>
      <dl>${modelRows.map(([key,label])=>`<div><dt>${e(label)}</dt><dd class="${key==='formula'?'equation':''}">${key==='formula'?formulaMarkup(m[key]):e(m[key])}</dd></div>`).join('')}</dl>
      ${lessonLink(m.lesson)}<p>${referenceRow(D.lessons[m.lesson-1].refs)}</p></article>`).join('')+'</div>';
  }else body=note('Insufficient information for a recommendation',q.join(' '),'warn')+link('lesson/2','Define the unit and horizon →','under');
  return section('Model finder · '+D.methods.length+' methods','Compare models','Start with the decision. These filters narrow the methods covered here. They cannot certify a model or determine the sample size you need.')+
    `<div class="workbench"><aside class="controls"><div class="control-head"><h2>Analysis settings</h2><button data-reset>Reset</button></div>${c.html}</aside><div class="results">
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
      `<p>Methods review · 29 December 2026. These ${sources.size} linked resources are selected for teaching. Method and analysis notes identify the relevant sections. Software version labels describe the analyses or linked edition. Online manuals can change.</p>
      <label class="filter">Find a source<input type="search" id="filter" placeholder="Author, title or section" autocomplete="off"></label>
      ${[...sources.values()].map(r=>'<div data-filter>'+sourceItem(r)+'</div>').join('')}<p id="empty" hidden>No sources match.</p>`}</div>`;
  }else{
    body=`<div class="resources">
    <article><p class="eyebrow">Print</p><h2>Reference guide</h2><p>The illustrated guide pairs model comparisons and equations with worked case studies. The PDF is a separate companion to this reader.</p><a class="download" href="output/pdf/Regression-reference-guide.pdf" download>Get the guide · PDF ↓</a></article>
    <article><p class="eyebrow">Reproduce</p><h2>Worked examples</h2><p>Ten exercises in Python, R, Rust and Python + Rust with fixed inputs, a worked guide, scripts and expected results. Extract the ZIP before opening its README.</p>${download('examples','Exercises · ZIP')}</article>
    <article><p class="eyebrow">Inspect</p><h2>Evidence and code</h2><p>Get the data dictionary, evaluation plan, model scripts, split assignments, saved predictions and method notes. Start with methods/reproduce.md.</p>${download('evidence','Evidence · ZIP')}</article>
    </div>
    <div class="reading-end"><h2>Studies and prediction targets</h2>
    ${grid(['Study','Independent units','Target'],[['Bikes','731 dates · one system','Tomorrow’s demand'],['Voice','42 people · 5,875 recordings','Transfer to a new person'],['Growth','50 chicks · 578 weights','Population vs group trajectories'],['Lung','228 people · 165 deaths','Association and survival prediction']],'Studies and units')}
    <p>${link('aml','The LUMEN-301 case')} uses the fictional trial from Clinical Trial Data Fundamentals. The downloads include extracts of four analysis tables and ${link('aml/code','worked models in Rust, Python + Rust, Python and R')}. The trial is separate from the four observed studies.</p>
    <p>The daily rental table and derived support summaries use the UCI Bike Sharing and Parkinsons Telemonitoring datasets under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Changes include standardized line endings for day.csv, partitions, features, fits, derived summaries and figures. The evidence bundle documents these changes and omits raw participant and R dataset tables.</p>
    <p>The remaining experiments use constructed examples or simulations. Historical health data illustrate methods. They cannot support personal care decisions.</p>
    ${citations(['D1','D2','D3','D4'],'Study sources')}
    <h2>Reproduce a calculation</h2><p>Extract the examples ZIP. Python uses NumPy. The Cox example uses the R package survival. The README explains how to build the two Rust paths. Add --details for intermediate values.</p>
    <pre>python3 -B exercises.py 1 --details
Rscript --vanilla exercises.R 1 --details
cargo run --locked --manifest-path rust/Cargo.toml -- 1 --details
python3 -B python_rust.py 1 --details</pre>
    ${exercises.map((name,i)=>`<details><summary>${e(name)}</summary><p>${e(exerciseNotes[i])}</p>
      <div class="further">${labLink(2*i+1)}${labLink(2*i+2)}</div><example-code exercise="${i+1}"></example-code></details>`).join('')}
    <h2>Use the atlas offline</h2><p>Save the HTML file and keep the PDF separately. All text, charts, interactive analyses and both ZIPs work from the HTML alone. Analysis settings live in the address fragment. Reset removes your local choices from that view. Treat any revealed assessment data as seen.</p>
    <h3>Related applications</h3><p>Online readers can continue with the <a href="https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html">clinical trial data course</a> or the <a href="https://gitbenlewis.github.io/reviews/GRN-Atlas/">gene regulatory networks atlas</a>.</p></div>`;
  }
  return section('Reference and reproduction','Library')+nav+body;
}

function render(){
  chartIndex=0;
  const k=Number(item);
  if(route==='home'&&!item)return home();
  if(route==='lesson'&&k===50)markAssessment();
  if(route==='lessons'&&(!item||Number.isInteger(k)&&k>=1&&k<=parts.length))return lessonIndex(k);
  if(route==='lesson'&&Number.isInteger(k)&&D.lessons[k-1])return lesson(D.lessons[k-1]);
  if(route==='labs')return labIndex();
  if(route==='lab'&&Number.isInteger(k)&&D.labs[k-1])return lab(D.labs[k-1]);
  if(route==='compare')return compare();
  if(route==='aml')return amlCase(item);
  if(route==='library')return library(item);
  return section('Page unavailable','That section could not be found.')+link('home','Return to the atlas','primary');
}
function setTitle(){
  const title=route==='home'?'Regression and statistical learning':(main.querySelector('h1')?.textContent||'Regression')+' · Regression Atlas';
  document.title=title+' · Benjamin Lewis';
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
  setTitle();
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
     (item==='20'&&key==='guess'))){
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
  const panel=main.querySelector('details.solution');
  if(key!==null&&panel){
    if(panel.open)state.set('working','1');
    else state.delete('working');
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
  } else {
    main.innerHTML=html;
    setTitle();
  }
  if(key!==null)main.querySelectorAll('details').forEach((d,i)=>{if(open[i])d.open=true;});
  let focus=id?document.getElementById(id):null;
  if(selected)focus=[...main.querySelectorAll('[data-set]')].find(b=>b.dataset.set===selected&&b.dataset.to===to)||
    [...main.querySelectorAll('[data-set]')].find(b=>b.dataset.set===selected);
  if(key===null) focus=main.querySelector('[data-reset]');
  if(!focus&&node)focus=$('.controls input, .controls select, .controls button');
  if(focus&&document.activeElement!==focus)focus.focus({preventScroll:true});
  window.scrollTo(0,top);
  let msg=key===null?'Controls reset.':(main.querySelector('.metrics,.readout')?.innerText||'View updated.');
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
  if(b.id==='ridge-fit')moveRidge(true);
  else if(b.hasAttribute('data-reset'))refresh(null,null,b);
  else if(b.hasAttribute('data-set'))refresh(b.dataset.set,b.dataset.to,b);
  else if(b.hasAttribute('data-zip')){
    const name=b.dataset.zip;
    const raw=atob(JSON.parse($('#downloads').textContent)[name]);
    saveFile(name,new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'application/zip'}));
  }else if(b.hasAttribute('data-report'))saveFile('forecast-review.md',new Blob([reportText],{type:'text/markdown;charset=utf-8'}));
});
main.addEventListener('change',event=>{
  const el=event.target;
  if(el.id==='ridge-lambda')moveRidge(true);
  else if(el.hasAttribute('data-key')&&el.type!=='range')refresh(el.dataset.key,el.type==='checkbox'?+el.checked:el.value,el);
});
const norm=t=>String(t).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^a-z0-9α-ω]+/gu,' ').trim();
main.addEventListener('input',event=>{
  const el=event.target;
  if(el.id==='ridge-slope')moveRidge(false);
  else if(el.type==='range')refresh(el.dataset.key,el.value,el);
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
  ...D.lessons.map(l=>['Method',l.title,'lesson/'+l.id,[l.lead,...l.explain,l.math,l.worked].join(' ')]),
  ...Object.entries(amlPanels).map(([key,title])=>['AML case',title,'aml/'+key,'LUMEN-301 ADaM AML acute myeloid leukemia CDISC '+amlKeywords[key]]),
  ...D.labs.map(l=>['Analysis',l.title,'lab/'+l.id,l.intro+' '+l.action+' Python R Rust PyO3 Cargo Python + Rust']),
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
