const parts=[
 ['Prediction targets and timing','Loss determines which feature of the conditional distribution to predict. The information available at the decision and the unit sampled for assessment determine which risk can be estimated.'],
 ['Ordinary least squares','Projection determines fitted values. Rank determines which coefficients are identified. Error covariance and the prediction target determine which uncertainty belongs in an interval.'],
 ['Diagnostics and feature engineering','Under a correct linear mean, residuals project the errors off the fitted design. Leverage affects their variance. Deleting an observation reveals its influence. Recoding a design can preserve the fit while imputation, interactions and penalties change it.'],
 ['Generalized linear models','A link sets the scale of a contrast. A variance function sets the weight each observation receives in estimation. Misspecifying either has different consequences for coefficients and uncertainty.'],
 ['Regularization and high dimensions','A penalty trades bias against sampling variance. Its geometry governs which directions shrink, which coefficients can vanish and how a fit allocates weight among correlated predictors.'],
 ['Flexible regression','Local weighting, tree ensembles and quantile loss change different parts of the prediction problem. Flexibility, the target functional and the scope of a coverage guarantee are separate choices.'],
 ['Mixed effects and repeated observations','Within-cluster covariance governs precision and partial pooling. Prediction for a known cluster can use its history. A new cluster requires averaging over the distribution of unobserved effects.'],
 ['Survival and hazard ratios','Risk sets connect event rates to survival. Entry, censoring and competing events determine who contributes to a comparison and which absolute probabilities can be recovered.'],
 ['Cross-validation and selection','The split defines the population and training size represented by a validation score. Every operation learned from the data, including the choice of model, belongs inside that design.'],
 ['Model evaluation and transfer','Ranking, probability calibration and decision loss reward different properties. Paired comparisons and changes in population mix determine whether a measured advantage transfers.']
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
    <div class="hero-text"><p class="eyebrow"><span class="ruler"></span>Estimation and prediction</p>
    <h1>Regression and <em>statistical learning</em></h1>
    <p class="lead">A model can estimate a conditional mean precisely and still predict an individual outcome poorly. Loss, dependence and the population being predicted determine what a fit can support.</p>
    <div class="actions">${link('lessons','Statistical methods →','primary')}${link('compare','Compare models →','under')}</div>
    </div>
    <div class="hero-demo"><h2>Bias, variance and noise</h2>
      <p>Expected squared error separates into irreducible noise, squared bias and variance across training samples.</p>
      ${heroChart()}<p class="caption">Simulated fits · ${link('lesson/21','Derive the decomposition')}</p>
    </div></section>
    <section class="browse"><div class="strip-heading"><h2>Statistical methods</h2>${link('lessons','All methods →')}</div>
    <div class="parts">${parts.map(([title,desc],i)=>`<a href="#lessons/${i+1}"><div><strong>${e(title)}</strong><small>${e(desc)}</small></div><i>→</i></a>`).join('')}</div></section>
    <section class="hero">
    <div class="hero-text"><p class="eyebrow">Application · Daily forecasts</p>
    <h2>A perfect forecast after closing</h2>
    <p class="lead">Two same-day counts recover all ${D.overview.days} rental totals. Before opening, the best model from development missed by 879 rentals per day on later dates.</p>
    ${evidenceAt('D1','H. Fanaee-T · UCI · day.csv · casual + registered = cnt')}
    <div class="actions">${link('lab/1','Inspect input timing →','primary')}${link('lab/2?held=1&family=ridge','Daily errors →','under')}</div>
    </div>${forecastPanel()}</section>

  <section class="route-map"><div class="strip-heading"><h2>Prediction in practice</h2>${link('lessons','Browse methods →')}</div>
  <div class="route-links">${[['14?sample=voice','A new speaker','Holding out whole people changes the error for repeated voice recordings.'],['16?panel=observed','Survival analysis','A hazard ratio and a survival probability describe different contrasts.'],[20,'Forecast evaluation','The same fitted models face 184 later dates in one rental system.']].map(([id,title,text])=>
    `<a class="route-step" href="#lab/${id}"><span><strong>${e(title)} <i>↗</i></strong><small>${e(text)}</small></span></a>`).join('')}</div></section>
  ${amlBanner()}`;
}
function lessonIndex(k) {
  return section(k?'Statistical methods':'Regression and statistical learning',k?parts[k-1][0]:'Statistical methods',
    k?parts[k-1][1]:'A regression coefficient, a conditional prediction and a validation score answer different questions. Their interpretation depends on the model, the loss and which observations are independent.')+
    `<div class="index-layout"><nav class="toc" aria-label="Method groups">${link('lessons','All methods',k?'':'active')}${parts.map(([t],i)=>link('lessons/'+(i+1),t,k===i+1?'active':'')).join('')}</nav>
    <div>${parts.map(([title,desc],i)=>!k||i===k-1?
    `<section class="part">${k?'':`<h2>${e(title)}</h2><p>${e(desc)}</p>`}${i===4?penaltyLink():''}
    ${D.lessons.slice(i*5,i*5+5).map(l=>`<a class="index-entry" href="#lesson/${l.id}"><div><strong>${e(l.title)}</strong><small>${e(l.lead)}</small></div><i>↗</i></a>`).join('')}</section>`:'').join('')}
    </div></div>`;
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

function hc3Values(end){
  const conventional=Math.sqrt(42/16), robust=Math.sqrt(end)/(4*(7/12));
  return `<dl class="loss-values">
    <div><dt>Endpoint RSS</dt><dd>${num(end)} min²</dd></div>
    <div><dt>Center RSS</dt><dd>${num(42-end)} min²</dd></div>
    <div><dt>HC3 slope SE</dt><dd>${num(robust)} min/step</dd></div>
    </dl><p>${pct(end/42,2)} of RSS at the endpoints. The HC3 slope SE is ${num(robust/conventional,3)} times the conventional estimate.</p>`;
}
function hc3Explorer(){
  return `<section class="ridge-compare"><div>
    <h3>The crossover in slope uncertainty</h3>
    <p>Hold the three pair means fixed. Keep total RSS at 42 min² while redistributing the paired deviations. Only the fraction q of RSS at the two endpoints enters the ratio of slope variances.</p>
    <div class="equations">V(HC3) / V(conventional) = q / (7/12)²</div>
    <p>At q = 49/144 the standard errors agree. With all residual variation at the center the HC3 estimate falls to zero. This extreme estimate gives no assurance that the true slope is known exactly.</p>
    </div><div><label for="endpoint-rss">Endpoint sum of squares (min²)</label>
    <input id="endpoint-rss" type="range" min="0" max="42" step="any" value="34">
    <div id="hc3-estimates" aria-live="polite" aria-atomic="true">${hc3Values(34)}</div>
    <div class="hc3-presets">${[[34,'±4 at endpoint'],[42*(7/12)**2,'Equal SEs'],[10,'±4 at center']].map(([n,label])=>
      `<button type="button" class="reset-slope" data-endpoint="${n}">${label}</button>`).join('')}</div>
    </div></section>`;
}

function lessonWorking(l){
  if(l.id===11)return workedEquations(l.solution,hc3Explorer());
  const duplicate=l.id===22?ridgeExplorer(l.figure)+
    `<p>${e(l.duplicate)} ${link('lesson/8?working=1','Derive the split →')}</p>`:'';
  const compare=[22,23,24].includes(l.id)?lossComparison(l.id):'';
  return workedEquations(l.solution,duplicate+compare);
}

// Some fallback fonts give standalone Unicode indices a full character of spacing.
function notation(text){
  return e(text)
    .replace(/([_^])\{([^{}]+)\}/g,(_,op,value)=>
      op==='_'?'<sub>'+value+'</sub>':'<sup>'+value+'</sup>')
    .replace(/[₀-₉₊₋ₐₑₖₗₘₙₒₛₜᵢᵣᵤⱼ]+/gu,v=>'<sub>'+v.normalize('NFKC')+'</sub>')
    .replace(/[ᵀᵗᵈᵖʲ]+/gu,v=>'<sup>'+v.normalize('NFKC')+'</sup>');
}

function theoryBlock(block,print=false){
  const {heading,argument,equations,implication,refs}=block;
  const cites=print?pointers(refs):refs.map(id=>{
    const r=sourceById[id];
    const label=r.title+' · '+[...r.locators].join(' ');
    return `<a href="${e(r.url)}" target="_blank" rel="noopener noreferrer" title="${e(label)}" aria-label="Source ${r.number}. ${e(label)}">[${r.number}]</a>`;
  }).join(' ');
  return `<section class="theorem">
    <${print?'h3':'h2'}>${e(heading)} <span class="theory-cites">${cites}</span></${print?'h3':'h2'}>
    <p>${notation(argument)}</p>
    <div class="identity">${equations.map(v=>'<div>'+notation(v)+'</div>').join('')}</div>
    <p>${notation(implication)}</p>
  </section>`;
}

function lesson(l){
  const p=Math.floor((l.id-1)/5);
  const sources=l.theory.flatMap(block=>block.refs);
  return `<nav class="crumb">${link('lessons','Methods')} <span>/</span> ${link('lessons/'+(p+1),parts[p][0])}</nav>
    <article><div class="lesson-heading">
      <h1>${e(l.title)}</h1><p class="lead">${e(l.lead)}</p>
      <div class="further"><a class="under" href="#lesson/${l.id}?section=case">${e(l.caseTitle)} ↓</a>${penalties.some(p=>p.id===l.id)?penaltyLink():''}</div>
    </div>
    <div class="method-theory">${l.theory.map(block=>theoryBlock(block)).join('')}</div>
    ${citations(sources,'Theory sources and locations')}
    <section class="method-case" aria-labelledby="case-${l.id}">
    <div class="strip-heading"><p class="eyebrow">${e(l.origin)}</p>${link('lesson/'+l.id,'Back to theory ↑','under')}</div><h2 id="case-${l.id}" tabindex="-1">${e(l.caseTitle)}</h2>
    <p class="lead">${e(l.caseLead)}</p>${evidenceAt(l.primary)}
    <div class="lesson-spread"><div class="prose">${l.explain.map(v=>'<p>'+e(v)+'</p>').join('')}
    <div class="formula">${formulaMarkup(l.formula)}</div>
    ${l.solution?`<p class="principle">${e(l.math)}</p>`:`<details><summary>How the equation works</summary><p>${e(l.math)}</p></details>`}</div>
    ${l.solution?lessonWorking(l):''}
    <aside>${plot(l.figure)}<div class="callout"><span class="eyebrow">Worked example</span><p>${e(l.worked)}</p></div></aside></div>
    <div class="reading-end">${note('Interpretation and limits',l.caution,'warn')}
    <div class="lab-jump"><div><span class="eyebrow">Interactive analysis</span><h3>${e(D.labs[l.lab-1].title)}</h3></div>
    ${link('lab/'+l.lab,'View analysis →','primary')}</div>
    ${amlLink(l.id)}${citations(l.refs,'Example sources and locations')}</div></section>
    ${chapterNav('lesson',l.id,D.lessons)}</article>`;
}

function labIndex(){
  return section('Models and data','Interactive analyses','Each analysis pairs a figure or table with reproducible calculations in Python, R, Rust and Python + Rust.')+
  `<div class="lab-directory">${exercises.map((name,i)=>`<section><h2>${e(name)}</h2>
  ${D.labs.slice(i*2,i*2+2).map(l=>`<a class="index-entry" href="#lab/${l.id}"><div><strong>${e(l.title)}</strong><small>${e(l.intro)}</small></div><i>↗</i></a>`).join('')}</section>`).join('')}</div>`;
}

const modelRows=[['target','Quantity estimated'],['formula','Equation or criterion'],['loss','How it fits'],['scale','How to read a coefficient'],['assume','Assumptions'],['tune','Training choices'],['check','Diagnostic'],['validate','Fair evaluation'],['trade','When it helps and when it fails']];
const penaltyTitle='Ridge, lasso and elastic net';
const penaltyRoute='compare/regularization';
const penaltyLink=()=>link(penaltyRoute,'Compare ridge, lasso and elastic net →','under');
const penalties=[
  {id:22,name:'Ridge',mix:0,term:'λb²/2',fit:'For many small effects, L2 shrinkage trades bias for lower variance. The marginal cost grows with |b|. No threshold forces small slopes to zero.'},
  {id:23,name:'Lasso',mix:1,term:'λ|b|',fit:'L1 can set slopes exactly to zero, reducing the measurements needed for prediction. Correlated substitutes can exchange places across samples.'},
  {id:24,name:'Elastic net',mix:.5,term:'λ(b²/4 + |b|/2)',fit:'With 0 < α < 1, L1 permits zeros and L2 favors sharing among correlated predictors. Tuning α as well as λ adds selection uncertainty.'}
];
const penaltyData='Four observations with x = (−1, −1, 1, 1) and y = (6, 8, 12, 14) give an intercept of 10 and a least squares slope of 3.';
const penaltyLoss='Q(b) = RSS/(2n) + λ[(1 − α)Σbⱼ²/2 + αΣ|bⱼ|]';
const penaltyCross='At b = 1, the derivatives of b²/2 and |b| are both 1. At λ = 2 they exactly offset the error derivative 1 − 3 = −2. The crossover depends on the data and units.';
const penaltyDuplicates='For identical columns, every nonnegative split of a fixed positive slope costs the same under lasso. Any positive L2 component forces an equal split. With near duplicates the split can vary.';
const groupingSource='<a href="https://doi.org/10.1111/j.1467-9868.2005.00503.x" target="_blank" rel="noopener noreferrer">Zou &amp; Hastie (2005), §2.3, Lemma 2 and Theorem 1 ↗</a>';
const penaltyFolds='In a separate simulation, only x₁ and x₃ of six predictors generate the outcome. Varying x₂ changes its correlation with x₁ while keeping 100 outcomes and five folds fixed. Each split uses 80 training rows to scale both training and 20 validation rows.';
const penaltyAssessment='Compare methods on matched splits. Repeat scaling, model choice and tuning of λ and any free α inside each outer training set. Estimate error on untouched outer folds or a separate test set.';

function penaltyProfiles(guide=false){
  return '<div class="penalty-profiles">'+penalties.map(({id,name,mix,term,fit})=>
    `<section><h3>${guide?gotoPage('lesson-'+id,name+' · p.'):link('lesson/'+id+'?working=1',name)}</h3>
    <div>α = ${mix}　 ·　 ${term}</div><p>${e(fit)}</p></section>`).join('')+'</div>';
}

// For a single standardized column, the cross-product per row is 3.
const comparisonSlope=(lam,mix)=>Math.max(3-lam*mix,0)/(1+lam*(1-mix));
function comparisonPaths(lam,guide=false){
  const x=seq(61).map(i=>i/10);
  return plot({title:'One standardized predictor',unit:'Fitted slope',axis:'Penalty strength λ',
    x,xlim:[0,6],ylim:[-.12,3.12],cursor:lam,guide,
    series:penalties.map(p=>series(p.name,x.map(t=>comparisonSlope(t,p.mix))))});
}

function foldComparison(rho,rule){
  return penalties.map(({name,mix})=>{
    const path=D.features.paths.find(p=>p.mix===mix&&p.rho===rho);
    const lambda=rule==='min'?path.best:rule==='one'?path.one:.04;
    const row=path.rows.find(q=>q.lam===lambda);
    return {name,mix,path,row};
  });
}
function foldResults(fits,guide=false){
  const data=[['Method','λ','b₁','b₂','x₂ in folds','Nonzero','CV MSE'],
    ...fits.map(({name,row:r})=>[name,r.lam,num(r.coef[0],3),num(r.coef[1],3),
      Math.round(5*r.active[1])+' / 5',r.coef.filter(b=>Math.abs(b)>1e-7).length,num(r.mse,4)])];
  const [header,...rows]=guide?data:data[0].map((_,j)=>data.map(row=>row[j]));
  return grid(header,rows,'Full-sample standardized slopes, training-fold inclusion and validation error');
}
const foldKey='Standardized slopes and nonzero counts use all 100 rows. Fold inclusion counts training fits with |b₂| > 10⁻⁷, the cutoff for a nonzero slope. CV MSE averages five validation mean squared errors.';

function proxyAllocation(fits){
  const totals=fits.map(({row:{coef}})=>coef[0]+coef[1]);
  const fractions=fits.map(({name,row},i)=>pct(row.coef[1]/totals[i])+' for '+name.toLowerCase());
  return `The combined slopes b₁ + b₂ range from ${num(Math.min(...totals),3)} to ${num(Math.max(...totals),3)}. The share b₂ / (b₁ + b₂) is ${fractions[0]}, ${fractions[1]} and ${fractions[2]}.`;
}

function comparePenalties(){
  const strength=new Controls(), tuning=new Controls();
  const lam=strength.choose('lambda','Penalty strength λ',[0,.5,1,2,2.5,3,4,6],1,true);
  const rho=tuning.choose('rho','Predictors 1 and 2',[[.1,'Weak correlation'],[.98,'Strong correlation']],.98,true);
  const rule=tuning.choose('rule','Choice of λ',[['manual','λ = 0.04'],['min','Min. CV error'],['one','One SE']],'manual',true);
  const fits=foldComparison(rho,rule);
  const slopes=[],costs=[];
  for(const {name,mix} of penalties){
    const b=comparisonSlope(lam,mix);
    const {error,penalty}=ridgeTerms(lam,b), l1=lam*mix*b, l2=(1-mix)*penalty;
    slopes.push([name,num(b,3),num(10+b,3),num(8*error,3)]);
    costs.push([name,num(error,3),num(l1,3),num(l2,3),num(error+l1+l2,3)]);
  }
  const interpretation=lam===0?'All three fits recover least squares.':
    lam<2?'Ridge shrinks this slope most. Lasso gives the largest slope.':
    lam===2?'All three slopes equal 1. The predictions match even though the penalties differ.':
    lam<3?'Lasso now shrinks the slope most. Ridge gives the largest slope.':
    lam<6?'Lasso reaches zero at λ = 3. Elastic net and ridge still retain the predictor.':
    'Elastic net reaches zero at λ = 6. Ridge stays positive at every finite λ in this example.';
  const corr=num(fits[0].path.corr,3);
  return `<nav class="crumb">${link('compare','Compare models')} <span>/</span> ${link('lessons/5',parts[4][0])}</nav>
    <article class="penalty-review">
    ${section('Regularization · squared error',penaltyTitle,'In this four-row fit, ridge shrinks the slope most at λ = 1. All three slopes equal 1 at λ = 2. At λ = 3 only lasso reaches zero.')}
    <div class="penalty-pair">
      <div><p>${penaltyData}</p>${strength.html}
        ${grid(['Method','Slope','ŷ at x = 1','RSS'],slopes,'Four-row fits at λ = '+lam)}
        <p class="penalty-current">${interpretation}</p>
        <p class="caption">RSS is the training residual sum of squares. Elastic net uses an equal mix (α = 0.5). The vertical line marks the selected λ.</p>
      </div>${comparisonPaths(lam)}
    </div>
    <section><h2>Sparsity, shrinkage and the cost of a slope</h2>
      <p>Standardize predictors on the training rows and leave the intercept unpenalized. The mixing parameter α weights the absolute penalty (L1) against the squared penalty (L2). Each term below applies to one slope b.</p>
      <div class="formula">${formulaMarkup(penaltyLoss)}</div>
      ${penaltyProfiles()}
      ${workedEquations({title:'The crossover and the two zero thresholds',steps:[
        {label:'One loss, three penalties',lines:['RSS/8 = [1 + (b − 3)²]/2','Q′(b) = b − 3 + λ[(1 − α)b + α]　for b > 0'],
          note:'For b < 0 the absolute term contributes −λα, and the derivative stays negative. The minimum therefore lies at zero or on the positive branch.'},
        {label:'Solve the positive branch',lines:['[1 + λ(1 − α)]b = 3 − λα','b̂ = max(3 − λα, 0) / [1 + λ(1 − α)]'],note:penaltyCross},
        {label:'Test the boundary',lines:['0 ∈ [−3 − λα, −3 + λα]　⇔　λα ≥ 3'],
          note:'At zero the absolute term admits a range of slopes. Lasso crosses the threshold at λ = 3 and the half mix at 6. Ridge has α = 0. With other columns present, test the absolute cross-product per row with the partial residual after subtracting their fitted contributions.'}
      ]},`<h3>Objective at each fitted slope · λ = ${lam}</h3>
      ${grid(['Method','RSS/8','L1','L2','Q'],costs,'Error and penalty terms at each minimizing slope')}
      <p class="caption">Q adds the unrounded error and penalty terms. Each row minimizes a different objective when λ is positive. Use held-out prediction error to compare fits.</p>`)}
      <p class="caption">${primaryLink('A27','Friedman, Hastie & Tibshirani (2010), §2')} · With this scaling, scikit-learn uses ${primaryLink('D8','Ridge')} with alpha = nλ and ${primaryLink('D9','ElasticNet')} with alpha = λ and l1_ratio = α. Setting l1_ratio = 1 gives lasso.</p>
    </section>
    <section><h2>Correlated predictors can trade weight</h2>
      <p>${penaltyDuplicates} ${groupingSource}</p>
      <p>${penaltyFolds}</p>
      <div class="penalty-settings">${tuning.html}</div>
      <h3>Sample correlation r = ${corr}</h3>
      ${foldResults(fits)}
      <p class="caption">${foldKey}</p>
      <p class="proxy-share">${proxyAllocation(fits)} These shares describe standardized coefficients, not fractions of variance explained.</p>
      <p>${rule==='one'?'The one-SE rule picks the largest candidate λ within one estimated standard error of each minimum. Training sets overlap, so this cutoff has no confidence-interval interpretation.':
          rule==='min'?'Each method minimizes its own five-fold error across eight candidates. Reusing that minimum to report performance can make a tuned model look too accurate.':
          'Holding λ at 0.04 isolates the change in penalty. The training loss and the penalized objectives cannot identify the best predictor of new outcomes.'}</p>
      <div class="further"><strong>Full paths</strong>${fits.map(({name,mix,path,row})=>
        link('lab/10?mix='+mix+'&rho='+rho+'&rule='+rule+'&lambda='+path.rows.indexOf(row)+'&working=1',name+' →')).join('')}</div>
      ${note('Model selection',penaltyAssessment)}
      <p class="caption">Simulation and fits · <code>analysis/features.py</code> · Fold assignments in <code>data/splits/paths.csv</code> · ${primaryLink('A6','Cawley & Talbot (2010), §4')}</p>
      ${download('evidence','Data and analysis')}
      ${citations(['A27','D8','D9','A5','A29','A6'])}
    </section></article>`;
}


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
    `${penaltyLink()}<div class="workbench"><aside class="controls"><div class="control-head"><h2>Analysis settings</h2><button data-reset>Reset</button></div>${c.html}</aside><div class="results">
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
      `<p>Methods review · 29 December 2026. These ${sources.size} sources cover statistical theory, study design, software and underlying data. Method and analysis notes identify the relevant sections. Software version labels describe the analyses or linked edition. Online manuals can change.</p>
      <label class="filter">Find a source<input type="search" id="filter" placeholder="Author, title or section" autocomplete="off"></label>
      ${[...sources.values()].map(r=>'<div data-filter>'+sourceItem(r)+'</div>').join('')}<p id="empty" hidden>No sources match.</p>`}</div>`;
  }else{
    body=`<div class="resources">
    <article><p class="eyebrow">Print</p><h2>Reference guide</h2><p>The guide links each derivation to its assumptions, sources and numerical application. The PDF is a separate companion to this reader.</p><a class="download" href="output/pdf/Regression-reference-guide.pdf" download>Get the guide · PDF ↓</a></article>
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
  if(route==='compare')return item==='regularization'?comparePenalties():compare();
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
  const active=main.querySelector('.toc .active');
  if(active){
    active.setAttribute('aria-current','page');
    const menu=active.parentElement;
    menu.scrollLeft=active.offsetLeft-menu.offsetLeft-(menu.clientWidth-active.offsetWidth)/2;
  }
  for(const a of document.querySelectorAll('#sections a')){
    if(a.getAttribute('href')==='#'+({lesson:'lessons',lab:'labs'}[route]||route))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  setTitle();
  window.scrollTo(0,0);
  if(route==='lesson'){
    const target=state.get('section')==='case'?$('.method-case h2'):$('.solution[open] summary');
    if(target){
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
      return;
    }
  }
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
  if(route==='compare'&&item==='regularization'){
    msg=(key==='lambda'?$('.penalty-current'):$('.proxy-share')).textContent;
  }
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
  if(b.hasAttribute('data-endpoint')){
    const input=$('#endpoint-rss');
    input.value=b.dataset.endpoint;
    $('#hc3-estimates').innerHTML=hc3Values(+input.value);
  }
  else if(b.id==='ridge-fit')moveRidge(true);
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
  if(el.id==='endpoint-rss')$('#hc3-estimates').innerHTML=hc3Values(+el.value);
  else if(el.id==='ridge-slope')moveRidge(false);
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
  ['Comparison',penaltyTitle,penaltyRoute,'Regularization L1 L2 shrinkage coefficients correlation sparsity cross-validation'],
  ...D.lessons.map(l=>['Method',l.title,'lesson/'+l.id,[l.lead,l.caseTitle,l.caseLead,...l.explain,l.math,l.worked,
    ...l.theory.flatMap(b=>[b.heading,b.argument,...b.equations,b.implication])].join(' ')]),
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
