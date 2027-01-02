'use strict';
const pages=[];
const gotoPage=(key,title)=>`<a href="#guide-${key}">${e(title)} <span class="pg" data-page="${key}"></span></a>`;
const pointers=ids=>[...new Set(ids.map(k=>sourceById[k]))].map(s=>
  `<a href="#guide-ref-${s.number}">[${s.number}]</a>`).join(' ');
const lessonRef=k=>gotoPage('lesson-'+k,'Method · p.');
const exampleRef=k=>gotoPage('pair-'+k,exercises[k-1]+' · p.');
const fig=(title,unit,labels,series,caption='',kind='bar')=>plot({title,unit,labels,series,caption,kind,guide:true});
function add(id,group,body,px=17.5,extra=''){
  pages.push({id,group,body,px,extra});
}
const topic=(label,title)=>`<p class="eyebrow">${e(label)}</p><h2>${e(title)}</h2>`;
const callout=(title,body,cls='worked')=>`<div class="${cls}"><strong>${e(title)}</strong>　${e(body)}</div>`;
function introduction(){
  add('cover','Field guide',`<div class="cover-credit"><strong>Benjamin Lewis</strong> · <a href="https://gitbenlewis.github.io/reviews/">Scientific reviews</a> · <a href="https://gitbenlewis.github.io/reviews/#methodology">Methods &amp; sources</a><br>Selected methods review · Evidence through 29 December 2026</div>
    <h1>Regression and<br><em>statistical learning</em></h1>
    <p class="lead">A precise estimate of the conditional mean can coexist with wide uncertainty for a single response. The difference matters when a fitted coefficient becomes a prediction or a decision.</p>
    <div class="cover-plot"><h3>Three targets, three sources of uncertainty</h3>
    ${grid(['Target','Variation that matters'],[
      ['Mean response at x','Estimation of the regression function'],
      ['New outcome at x','Estimation plus individual response noise'],
      ['Prediction risk of a procedure','New training samples and new evaluation units']],'Estimation and prediction')}
    <p class="caption">${gotoPage('lesson-10','Intervals · p.')}　${gotoPage('lesson-21','Bias and variance · p.')}　${gotoPage('lesson-41','Cross-validation · p.')}</p></div>
    <div class="cols"><div><h3>Identifiability</h3><p>Two coefficient vectors can yield the same fitted values. The design matrix determines which contrasts are estimable. A penalty can select one solution while leaving the data unchanged. ${gotoPage('lesson-8','Rank · p.')}</p></div>
    <div><h3>Generalization</h3><p>For repeated observations, a split across rows and a split across subjects estimate different risks. The distinction survives an arbitrarily large number of visits per person. ${gotoPage('lesson-42','Group validation · p.')}</p></div></div>
    <p class="refs">${gotoPage('regularization','Ridge, lasso and elastic net · p.')}　${gotoPage('case-1','Worked applications · p.')}　${gotoPage('papers-1','Additional methods papers · p.')}</p>
    <p>${gotoPage('contents','Contents · p.')}　 ${gotoPage('choice','Model choice · p.')}　 ${gotoPage('sources-1','Sources · p.')}</p>`,18,'cover');
  const columns=[0,5].map(offset=>`<div>${parts.slice(offset,offset+5).map(([title],i)=>{
    const k=i+offset;
    return `<div class="block"><h3>${e(title)}</h3>${D.lessons.slice(k*5,k*5+5).map(l=>gotoPage('lesson-'+l.id,l.title)).join('')}</div>`;
  }).join('')}</div>`).join('');
  const extras=[['forecast','The forecast case'],['aml-1','Fictional AML trial'],['choice','Choose a model'],['splits','Choose a split'],['formulas','Equation reference'],['diagnosis','Diagnostic plots'],['pair-1','Worked analyses'],['models-1','Side-by-side methods'],['gloss-1','Glossary'],['sources-1','References and data'],['aml-6','Rust and Python + Rust'],[equationKey(4),'Worked equations'],['regularization','Ridge, lasso and elastic net'],['regularization-folds','Correlated predictors'],['case-1','Worked applications'],['papers-1','Methods papers']];
  add('contents','',`<h2>Contents</h2><div class="cols">${columns}</div><div class="extras">${extras.map(([id,t])=>gotoPage(id,t)).join('')}</div>`,16.5,'index');
  const first=D.bike[0];
  add('forecast','Case study',topic('Forecast timing','A holdout cannot repair leakage')+
    `<p class="lead">Adding the two components of a daily rental count achieves zero error in every future holdout. The components become known after the decision.</p>
    <p>Capital Bikeshare records casual and registered rentals on all ${D.overview.days} dates. At opening, only calendar fields and previously finalized counts enter these forecasts. The analysis assumes prior counts were available each morning. ${pointers(['D1','D5'])}</p>
    <div class="pair"><div>${plot({...D.lessons[0].figure,guide:true})}</div>
    <div><h3>A weekly baseline</h3><p>On ${first.date} the previous week’s count was ${first.seasonal}. The actual count was ${first.actual}. Using that earlier count predicts ${first.actual-first.seasonal} too few rentals. The residual is positive and the signed forecast error is negative.</p>
    <p>The relative cost of overstaffing and understaffing determines the appropriate loss.</p></div></div>
    <h3>Development windows</h3>
    <p>Use the first seven days as lag history. Fit on earlier dates only. Each of three 90-day validation windows follows the preceding training window. The comparison below uses the same 270 validation dates for every method.</p>
    ${grid(scoreHead,modelKeys.map(k=>[familyNames[k],...measures(D.forecast.scores.development[k])]),'Development scores')}
    <p>Errors are in rentals. Signed error averages forecast minus observed. R² uses the mean in the evaluation sample. Ridge leads by only 1.55 rentals in mean absolute error over OLS. This gap alone says little about the next period.</p>
    ${callout('Assessment on future dates','Only calendar terms and earlier totals enter the 184 later forecasts. The fitted coefficients stay fixed. Revisions based on these outcomes need a fresh assessment period.')}
    <div class="next">${exampleRef(1)}${exampleRef(5)}${gotoPage('forecast-results','Later dates · p.')}</div>`);
  const branches=[
    ['Continuous mean','Start with OLS','Check the residual shape and rank. If curvature remains, add a prespecified interaction or a smooth term. Use ridge when instability matters more than an unpenalized slope.',6],
    ['Binary outcome','Model a probability','A logit slope describes an odds contrast. Compare logit, probit and complementary log-log in the probability range where decisions occur. Inspect separation and calibration.',17],
    ['Count or rate','Define exposure','Use a log link and an offset for known positive exposure. Check whether a Poisson mean–variance relationship fits. Overdispersion may motivate a negative binomial model.',19],
    ['Many measurements','Reduce the search','Fit standardization, screening and component directions within training. Compare ridge and sparse penalties. A small-variance direction can predict the response.',25],
    ['Dependent visits','Separate two targets','Estimate a population trend and, if justified, group-specific departures. Define whether a new group or a known group’s future response matters. A marginal contrast may suit GEE.',35],
    ['Censored duration','Define the risk set','Choose the time origin, event and treatment of competing outcomes. Check proportional hazards. Consider a time interaction, time ratio or absolute risk at a supported horizon.',38]
  ];
  add('choice','Decision tree',topic('Outcome scale','Model families by prediction target')+
    `<p class="lead">The units of the outcome, dependence among observations and the information available at prediction time constrain the model.</p>
    <div class="decision">${branches.map(([k,title,t,l])=>`<div><span class="meta">${k}</span><h3>${title}</h3><p>${t}</p><div class="refs">${lessonRef(l)} · ${pointers(D.lessons[l-1].refs)}</div></div>`).join('')}</div>
    ${callout('Stop when the target is unclear','A request to change an outcome needs an intervention, timing and identification assumptions. Selecting the model with lower forecast error cannot supply these.','caution')}
    <div class="next">${gotoPage('models-1','Compare method pairs · p.')}${gotoPage('splits','Next · choose a split · p.')}</div>`);
  const splitRows=[
    ['A new independent row','Shuffle only if exchangeability is credible. Stratify rare outcomes where feasible. Compare five, ten or repeated folds for partition sensitivity.',41],
    ['A new person or site','Keep that identity together in every split. If there are few sites, show site-level errors and support. A row shuffle can answer the wrong question.',42],
    ['A later observation','Train on the past. Match look-ahead and reporting delay. For a known group, estimate its effect only from outcomes already available.',43],
    ['A selected pipeline','For each outer split, run inner selection, including transformations, screens, tuning and thresholds. Refit inside the outer training set. Score the outer set once.',44],
    ['A small final difference','Pair losses on identical observations. Resample people or defensible blocks of dates. Shared training data make fold losses dependent.',48],
    ['A claim beyond this setting','Describe the new population, date range and direction of drift. A new split of the same study cannot demonstrate transport to another system.',49]
  ];
  add('splits','Decision tree',topic('Model evaluation','Holdout units and prediction targets')+
    '<p class="lead">Set the unit, time, available inputs and loss before drawing a boundary. Recreate those conditions inside every training loop.</p>'+
    splitRows.map(([title,t,l])=>`<div class="list-row"><div><h3>${title}</h3><div class="refs">${lessonRef(l)}</div></div><p>${t}</p></div>`).join('')+
    callout('A frozen comparison','Inspect final data only after completing model choices. If you adapt the pipeline to those results, label it exploratory and find fresh observations.','caution')+
    `<div class="refs">Methods ${pointers(['D5','D11','D19','D20','D22'])}</div>`);
  const quick=[
    ['Residual and slope','r = y − ŷ · b = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²','In simple regression with an intercept, the line passes through (x̄, ȳ). A constant predictor has no estimable slope.',6],
    ['Uncertainty at x','SE(mean) = s√h · SE(new) = s√(1+h)','Under the usual linear model, residual SD s and leverage h set the scale. A new outcome contains its own noise.',10],
    ['Mean and link','g(μ) = η = Xβ · μ = g⁻¹(η)','The response family supplies a variance structure. A log link acts on a mean. A log-transformed outcome changes the target.',16],
    ['Fresh squared error','MSE = bias² + variance + noise','Average over repeated training outcomes and independent fresh noise at the same input. Fold variation alone cannot identify these parts.',21],
    ['Standardized ridge','RSS/(2n) + λ‖β‖²/2','The intercept is unpenalized. The scikit-learn Ridge parameter is nλ, so it changes with the training size at a fixed λ.',22],
    ['Partial pooling','w = nτ² / (nτ² + σ²)','For a Gaussian random intercept with known components, multiply the raw deviation by w. Residuals are independent given the intercept.',32],
    ['Hazard contrast','HR = exp(Δxᵀβ) · S₁ = S₀ᴴᴿ','At the same time under proportional hazards, raise reference survival to the hazard ratio. A ratio alone cannot establish absolute risk.',38]
  ];
  add('formulas','Formula reference',topic('Quick reference','Read the scale before the number')+quick.map(([title,formula,t,l])=>`<div class="list-row"><div><h3>${title}</h3><p>${formula}</p><div class="refs">${lessonRef(l)}</div></div><p>${t}</p></div>`).join(''));
  const z=D.diagnostics.examples;
  add('diagnosis','Diagnostic plots',topic('Four deliberately constructed examples','Residual patterns and model assumptions')+
    '<p class="lead">Leverage can conceal a large deletion error. A changing residual center and changing variance call for different model revisions.</p>'+
    '<div class="plate-grid">'+[['ordinary','Original line','The reference slope is '+num(z.ordinary.coef[1])+'. Compare the slope after extending the observed input range.'],['unusual','Distant point','The added point moves the slope to '+num(z.unusual.coef[1])+'. Verify its source before considering exclusion.'],['curve','Missing curvature','A bend in residuals suggests changing the mean specification. A more robust SE cannot supply the missing shape.'],['fan','Changing spread','The slope SE changes from '+num(z.fan.se[1])+' to '+num(z.fan.hc3[1])+' with HC3. Fitted means stay fixed.']].map(([key,title,caption])=>{
      const q=z[key],raw=['ordinary','unusual'].includes(key);
      return plot({title,unit:raw?'Minutes':'Residual minutes',axis:raw?'Job size':'Fitted minutes',x:raw?q.x:q.fit,
        series:raw?[series('Fit',q.fit),series('Observed',q.y,{kind:'dot'})]:[series('Residual',q.residual,{kind:'dot'})],zero:true,guide:true,caption});
    }).join('')+'</div>'+callout('Compare a sensitivity fit','Leverage depends on the inputs. Cook’s distance combines leverage and residual size. Compare fitted values and uncertainty with a justified alternative. Avoid automatic deletion.')+
    `<div class="refs">${lessonRef(11)} · ${lessonRef(12)} · ${pointers(['D6','D25'])}</div>`);
}

const equationGroups=[[4,29],[6,11],[8],[17,19],[21,28],[22],[23,24],[25,27],[32,34],[37,38],[46,47]];
const equationKey=id=>'calculation-'+equationGroups.find(group=>group.includes(id))[0];

function workedPages(){
  const ridge=D.lessons[21];
  for(const group of equationGroups){
    let body=group.map(id=>{
      const l=D.lessons[id-1];
      return `<article class="proof"><h2>${e(l.solution.title)}</h2>
        ${workedSteps(l.solution.steps)}
        <div class="refs">${gotoPage('lesson-'+id,l.title+' · p.')}　${pointers(l.refs)}</div></article>`;
    }).join('');
    if(group.includes(8)){
      body+=`<h3>Duplicating a standardized predictor</h3>
        <p>For the four observations in ${gotoPage(equationKey(22),'the ridge calculation · p.')}, the cross-product per row is three. ${e(ridge.duplicate)}</p>
        ${grid(['λ','One slope','Two slopes combined','Each if split equally'],ridge.figure.labels.map(label=>{
          const k=Number(label), combined=3/(1+k/2);
          return [label,num(3/(1+k),3),num(combined,3),num(combined/2,3)];
        }),'Same four observations, different design matrices')}
        <p class="caption">At λ = 0 the equal split is one of many least squares solutions. All splits with the same total make identical predictions.</p>`;
    }
    if(group.includes(22)){
      body+=`<div class="curve-pair"><div>${ridgeCurve(1,3)}</div><div>
        <h3>At λ = 1</h3><p>The solid curve adds the ridge penalty to the dashed error curve. The orange point uses the least squares slope. The ring minimizes the sum.</p>
        <p>For any change Δ from the minimizing slope, the total rises by (1 + λ)Δ²/2.</p></div></div>
        <p class="refs">${gotoPage(equationKey(8),'Duplicate predictors · p.')}　${gotoPage(equationKey(23),'Lasso and elastic net · p.')}　${gotoPage('path-loss','Six slopes · p.')}</p>`;
    }
    add(equationKey(group[0]),'Worked equations',body,17.5,'solutions');
    if(group.includes(24)){
      const path=D.features.paths.find(p=>p.mix===.5&&p.rho===.98);
      const row=path.rows.find(q=>q.lam===path.best);
      const calculation=pathMinimum(path,row);
      add('path-loss','Worked equations',`<h2>${e(calculation.title)}</h2>
        <p>Elastic net with α = 0.5 and strong correlation. The objective below uses all rows. The choice of λ minimizes mean validation error in a separate five-fold calculation.</p>
        ${grid(['x1','x2','x3','x4','x5','x6'],[row.coef.map(v=>num(v,5))],'Six standardized slopes · full fit')}
        ${workedSteps(calculation.steps)}
        <p class="caption">Validation fold MSEs　${row.folds.map(v=>num(v,4)).join('　')}<br>Mean ${num(row.mse,4)}　 ·　 Estimated SE ${num(row.se,4)}　 ·　 One-SE choice λ = ${path.one}</p>
        <div class="refs">${gotoPage(equationKey(23),'Selection rule · p.')}　${lessonRef(24)}　${pointers(D.lessons[23].refs)}</div>`,18,'solutions');
    }
  }
}

function lessonPages(){
  for(const l of D.lessons){
    const group=parts[Math.floor((l.id-1)/5)][0];
    add('lesson-'+l.id,'Statistical methods',
      topic(group,l.title)+`<p class="lead">${e(l.lead)}</p>
      ${l.theory.map(block=>theoryBlock(block,true)).join('')}
      <div class="next">${gotoPage('case-'+l.id,l.caseTitle+' · p.')}
        ${l.solution?gotoPage(equationKey(l.id),'Worked equations · p.'):''}
        ${penalties.some(p=>p.id===l.id)?gotoPage('regularization','Three penalties · p.'):''}
      </div>`,18,'theory-page');
  }
}

function applicationPages(){
  const {scores:{final},intervals:{ridge}}=D.forecast;
  for(const l of D.lessons){
    const i=Math.floor((l.id-1)/5),pair=Math.ceil(l.lab/2);
    add('case-'+l.id,parts[i][0],
      topic(l.origin,l.caseTitle)+
      `<p class="lead">${e(l.caseLead)}</p>
      ${l.explain.map(t=>'<p>'+e(t)+'</p>').join('')}
      <div class="pair">${plot({...l.figure,guide:true})}<div>
      <div class="formula">${formulaMarkup(l.formula)}</div><p>${e(l.math)}</p></div></div>
      ${callout('Worked example',l.worked)}
      ${callout('Interpretation and limits',l.caution,'caution')}
      <div class="refs">${primaryLink(l.primary)}　${pointers(l.refs)}</div>
      <div class="next">${gotoPage('lesson-'+l.id,'Theory · p.')}${l.solution?gotoPage(equationKey(l.id),'Worked equations · p.'):''}${gotoPage('pair-'+pair,D.labs[l.lab-1].title+' · p.')}</div>`,18,'lesson-page');
  }
  add('forecast-results','Application',topic('Capital Bikeshare','Assessment on later dates')+`
    <p class="lead">A perfect forecast after closing. Across ${D.overview.days} days, casual and registered rentals add up to the exact total. Neither count is available at opening.</p>
    <div class="cover-plot"><h3>Mean absolute error in daily rentals</h3>
    ${grid(['Information available','Method','Rentals per day'],[
      ['After closing · ineligible','Same-day sum','0.00'],
      ['At opening','Same weekday last week',num(final.seasonal.mae)],
      ['At opening','Ordinary least squares',num(final.ols.mae)],
      ['At opening','Ridge regression',num(final.ridge.mae)]],'Capital Bikeshare · original analysis')}
    <p class="caption">The models made 184 one-day forecasts from 1 July to 31 December 2012. Each used calendar terms or earlier counts. The analysis assumes that the previous day’s total was available at opening.</p></div>
    <div class="cols"><div><h3>Against last week</h3><p>Ridge reduced error by ${num(-ridge.change)} rentals per day. Resampling paired errors in seven-day blocks gave a descriptive 95% interval of ${num(-ridge.bounds[1])} to ${num(-ridge.bounds[0])} for that reduction. ${pointers(['B56'])}</p></div>
    <div><h3>Against least squares</h3><p>Ridge missed by just ${num(final.ols.mae-final.ridge.mae)} fewer rentals per day. The interval at left compares ridge with last week’s count. It cannot establish a stable ranking of the two fitted regressions.</p></div></div>
    <p class="refs">${primaryLink('D1','Hadi Fanaee-T · UCI Bike Sharing')} · day.csv · casual + registered = cnt. Original analysis in forecast.py, select, assess and block_interval. ${pointers(['D1'])}</p>
    <div class="next">${gotoPage('forecast','Forecast design · p.')}${gotoPage('lesson-50','Prediction under drift · p.')}</div>`,18);
}

function workbooks(){
  const f=D.features.paths.find(p=>p.rho===.98&&p.mix===.5);
  const h=D.survival, m=D.mixed.voice;
  const cases=[
    ['A clock on each prediction','Five forecasts assume earlier totals were available before opening.',
      grid(['Date','Yesterday','Last week','Ridge','Observed'],D.bike.slice(0,5).map(r=>[r.date,r.lag1,r.seasonal,num(r.ridge,1),r.actual]),'First five development forecasts'),
      'All dates use earlier counts. The first forecast uses parameters fitted through 4 October 2011. The analysis assumes the previous count was finalized before the next prediction.'],
    ['Residuals around a fitted line','At x = 1, 2 and 3 hundred pages the jobs take 2, 2 and 5 minutes. A slope of one provides a comparison with the least squares solution.',
      grid(['x','Observed','Fitted','Residual','Residual²'],[[1,2,1.5,.5,.25],[2,2,3,-1,1],[3,5,4.5,.5,.25]],'Least squares check'),
      'The mean-only residual sum of squares is 6. The new line reduces it to 1.5. Check the residual sum and the sum weighted by x. Both vanish. The fitted slope changes if the last response changes.'],
    ['An encoder needs a fallback','The training vocabulary retains levels seen at least three times and combines rare levels C and D. The first row with level E tests the fallback rule.',
      grid(['Level','Training rows','Line','At x = 3'],[['A',4,'2 + 3x',11],['B',4,'4 + 4x',16],['C and D',2,'3 + 2x',9],['E',0,'Use rare group',9]],'Conditional predictions by level'),
      'The E prediction relies on an assumption about similarity to C and D. Its own effect cannot be identified. The B minus A contrast at x = 3 is 5 under either reference coding.'],
    ['A change of scale','Exposure changes the expected count at a fixed rate. In the probability example, the same odds ratio acts on baseline probabilities of 10% and 50%.',
      grid(['Team','Weeks','Calls','Expected','Rate / week'],D.links.exposure.map((v,i)=>[i%2?'B':'A',v,D.links.counts[i],D.links.expected[i],D.links.expected[i]/v]),'Exposure-adjusted means'),
      'The expected count can double without any rate change. Doubling odds produces probabilities of 18.18% and 66.67% from the two starting points. A multiplier needs a reference.'],
    ['Four fits, two new outcomes','At the same input, tomorrow’s response is equally likely to be 8 or 12. The four possible training sets have equal weight.',
      grid(['Predictions','Bias²','Variance','Noise','MSE'],D.simulation.exact.map(r=>[r.values.join(', '),r.bias2,r.variance,r.noise,r.mse]),'Finite bias and variance decomposition'),
      'The unbiased rule is the most variable. In the separate elastic net path at mix 0.5 and predictor correlation '+num(f.corr,3)+', validation MSE is smallest at λ = '+f.best+'. The one-SE rule takes λ = '+f.one+'.'],
    ['Screening on the wrong side','The comparison uses the same held-out rows before and after permuting the responses. One screening rule improperly uses held-out labels.',
      grid(['Outcome','Screen within fold','All labels · invalid','Inner tuning'],['signal','permutation'].map(k=>[k,...['fixed','leaked','nested'].map(a=>num(D.features.genes.scores.find(q=>q.kind===k&&q.method===a).mse,3))]),'Simulated 500-feature mean squared errors'),
      'Each outer fold holds out 24 of 120 rows. The lower loss from the contaminated screen is an artifact even with permuted labels. Never enter that pipeline in a model competition.'],
    ['Generalization to new speakers','Predict an interpolated motor score from voice features. The two partitions use the same 42 people but only one holds out people completely.',
      grid(['Split','Shared people per fold','Person MAE','Recording MAE'],['row','person'].map(k=>[k,m[k].folds[0].overlap,num(m[k].ridge.macro,3),num(m[k].ridge.row,3)]),'Repeated recordings'),
      'This historical example estimates interpolated scores. To model later visits, use the separate constructed visits with known earlier histories and no future outcomes.'],
    ['Risk sets before ratios','In the small exercise A and B fail on day 3. C is censored at the same time. Eight are at risk. At a zero coefficient, the Efron denominator is 8 × 7. Here are separate results from the R lung dataset.',
      grid(['Horizon','Cases','Known beyond','AUC','Brier','Mean risk'],h.summary.map(r=>[r.day+' days',r.cases,r.controls,num(r.area,3),num(r.brier,3),pct(r.predicted)]),'Historical held-out survival scores'),
      'Use status 2 for a death and age in decades with sex as a second covariate. Within each training fold, estimate both baseline hazard and censoring. The prediction scores require censoring and follow-up assumptions.'],
    ['Selection on noise','The lowest error on 20 outcomes selects a model for evaluation on another 80. All candidates and responses are independent standard normal draws.',
      grid(['Candidates','Selected MSE','Fresh MSE','Fresh SE'],D.evaluation.tuning.map(v=>[v.k,num(v.val,3),num(v.test,3),num(v.se,3)]),'Noise search over 320 independent draws'),
      'Adding candidates cannot increase the minimum on the same validation outcomes. The new outcomes remain unpredictable. Use a nested loop when comparing selection rules.'],
    ['Forecasts on future dates','Four models selected during development predict recorded rentals on 184 days from 1 July through 31 December 2012.',
      grid(scoreHead,modelKeys.map(k=>[familyNames[k],...measures(D.forecast.scores.final[k])]),'Final assessment'),
      'Ridge MAE fell by 250.45 rentals relative to the weekly baseline. A descriptive 95% interval for the change runs from −483.69 to −70.10 using 2,000 paired seven-day block draws. Comparisons condition on fixed fits. One system and half a year cannot establish performance elsewhere.']
  ];
  cases.forEach(([title,lead,table,conclusion],i)=>{
    const labs=D.labs.slice(i*2,i*2+2);
    add('pair-'+(i+1),'Worked analyses',
      topic(exercises[i],title)+
      `<p class="lead">${e(lead)}</p>${table}<p>${e(conclusion)}</p>
      <div class="cols">${labs.map(l=>`<div><h3>${e(l.title)}</h3>
        <p>${e(l.action)}</p><p>${e(l.limit)}</p><div class="refs">${lessonRef(l.lessons[0])} · ${pointers(l.refs)}</div></div>`).join('')}</div>
      <div class="commands"><b>Reproduce the analysis</b><code>python3 -B exercises.py ${i+1} --details</code><code>Rscript --vanilla exercises.R ${i+1} --details</code></div>
      <p>${e(exerciseNotes[i])} The examples ZIP includes the inputs and Rust instructions for ID ${i+1}. Python requires NumPy.${i===7?' R requires survival.':''} The evidence download contains the full fits.</p>`,18,'lab-sheet');
  });
}
function methodPages(){
  const pairs=[['ols','ridge'],['lasso','elastic'],['pcr','pls'],['logit','probit'],['cloglog','poisson'],['nb','gamma'],['quantile','smooth'],['boost','ols'],['lmm','gee'],['glmm','gee'],['cox','varying'],['aft','cox']];
  const comparisons=['Ordinary least squares and ridge','Sparsity in lasso and elastic net','Principal components and partial least squares','Logit and probit probabilities','Events and event rates','Counts and positive measurements','Quantiles and smooth means','Predictive shape and transfer','Repeated measurements','Conditional and marginal effects','Proportional and varying hazards','Survival time and event rates'];
  pairs.forEach(([left,right],i)=>{
    const panel=key=>{
      const m=D.methods.find(q=>q.key===key);
      return `<article><h3>${e(m.name)}</h3><dl>${modelRows.map(([k,t])=>`<div><dt>${e(t)}</dt><dd>${k==='formula'?formulaMarkup(m[k]):e(m[k])}</dd></div>`).join('')}</dl><p class="refs">${lessonRef(m.lesson)} · ${pointers(D.lessons[m.lesson-1].refs)}</p></article>`;
    };
    add('models-'+(i+1),'Compare models',topic('Model comparison',comparisons[i])+
      `<div class="methods">${panel(left)}${panel(right)}</div>${i<2?gotoPage('regularization','Ridge, lasso and elastic net · p.'):''}`,17.5,'method-sheet');
  });
}
function referencePages(supplement){
  const list=[...sources.values()].filter(r=>r.id.startsWith('T')===supplement);
  for(let i=0;i<list.length;i+=7){
    const items=list.slice(i,i+7);
    add((supplement?'papers-':'sources-')+(i/7+1),'References and data',topic('Evidence through 29 December 2026','References '+items[0].number+'–'+items.at(-1).number)+
      (i===0&&!supplement?'<p>Software labels refer to the version used or the cited edition. Live manuals can change.</p>':'')+
      '<section class="references">'+items.map(r=>sourceItem(r).replace('<article class="source">','<article class="source" id="guide-ref-'+r.number+'">')).join('')+'</section>',16.5);
  }
}

function backMatter(){
  for(let i=0;i<D.terms.length;i+=13){
    const terms=D.terms.slice(i,i+13);
    add('gloss-'+(i/13+1),'Glossary',topic('Key terms',terms[0].term+' to '+terms.at(-1).term)+
      '<section class="gloss">'+terms.map(t=>`<div><strong>${e(t.term)}</strong>　${e(t.definition)} ${lessonRef(t.lesson)}</div>`).join('')+'</section>',16.5);
  }
  referencePages(false);
  add('colophon','Data notes',topic('Provenance and limits','What the examples can support')+
    `<p class="lead">This review covers selected statistical methods. It offers no individual clinical guidance. Data sources and modeling choices constrain every interpretation.</p>
    <h3>Reused data</h3>
    <p>Bike Sharing, Hadi Fanaee-T (2013), and Parkinsons Telemonitoring, A. Tsanas and M. Little (2009), UCI Machine Learning Repository. ${pointers(['D1','D2'])} Used under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Changes include line endings in the daily file, feature engineering, folds, fitted values, summaries and displays. No individual voice records accompany this guide.</p>
    <p>The R datasets ChickWeight and NCCTG lung support the growth and survival examples. ${pointers(['D3','D4'])} The lung dictionary gives survival in days without a clinical time origin. Original analyses use the recorded durations. The other experiments are constructed or simulated. The examples do not validate a deployed model.</p>
    ${callout('Check the comparison','Ask when inputs were measured, which observations shared an identity and which cases informed a choice. Report raw denominators, uncertainty, missingness and the cost of mistakes.')}
    <h3 style="margin-top:1em">Survival scoring</h3>
    <p>In the five training folds, estimate the baseline hazard and the probability G of staying uncensored. For the weighted Brier score, deaths by horizon h receive weight 1/G just before death and observations beyond h receive 1/G(h). Earlier censoring contributes zero. Divide by the full assessment count.</p>
    <p>Pool time-specific area over within-fold case–control pairs, weighting cases by inverse censoring probability. The marginal censoring distribution assumes independence from outcomes and risk predictors. Unadjusted concordance uses strictly ordered times where the earlier outcome is a death. Tied predictions receive half credit. ${pointers(['D17','D18'])}</p>
    <div class="refs">The evidence download includes the frozen comparison, analysis programs, dictionary, study citations, simulation seeds and split definitions. Use the interactive reader for complete numeric tables and the model report.</div>`);
}

function penaltyPages(){
  const fits=foldComparison(.98,'manual');
  add('regularization','Compare models',topic('Regularization · squared error',penaltyTitle)+
    `<p class="lead">At λ = 1 ridge shrinks this slope more than lasso. At λ = 2 the three fitted slopes coincide. Equal λ need not mean equal shrinkage.</p>
    <p>${penaltyData} The intercept is unpenalized. Each term applies to one standardized slope.</p>
    <div class="formula">${formulaMarkup(penaltyLoss)}</div>
    ${penaltyProfiles(true)}
    <div class="pair">${comparisonPaths(2,true)}
      <div><h3>Fitted slope by λ</h3>${grid(['λ',...penalties.map(p=>p.name)],[0,1,2,2.5,3,6].map(lam=>[lam,...penalties.map(p=>num(comparisonSlope(lam,p.mix),3))]),'Fitted slopes')}
      <p class="caption">Lasso reaches zero at 3, the half mix at 6. The ridge slope stays positive.</p></div>
    </div>
    <h3>The crossover at λ = 2</h3>
    <p>RSS/8 = [1 + (b − 3)²]/2. For b &gt; 0, set b − 3 + λ[(1 − α)b + α] = 0. If λα ≥ 3, zero minimizes Q. Together these give b̂ = max(3 − λα, 0) / [1 + λ(1 − α)].</p>
    <p>${penaltyCross}</p>
    <div class="refs">${primaryLink('A27','Friedman, Hastie & Tibshirani (2010), §2')}　${pointers(['A27','D8','D9'])}</div>
    <div class="next">${gotoPage(equationKey(22),'Ridge calculation · p.')}${gotoPage(equationKey(23),'Thresholds · p.')}${gotoPage('regularization-folds','Correlated predictors · p.')}</div>`,17.5,'penalties');
  add('regularization-folds','Compare models',topic('Ridge, lasso and elastic net · simulation','Correlated predictors can trade weight')+
    `<p class="lead">${penaltyDuplicates}</p>
    <p class="refs">${groupingSource}</p>
    <p>${penaltyFolds}</p>
    <h3>Different allocations at the same λ</h3>
    <p>At λ = 0.04, r = ${num(fits[0].path.corr,3)}. ${proxyAllocation(fits)}</p>
    ${foldResults(fits,true)}
    <p class="caption">${foldKey}</p>
    <h3>Each method at its own minimum</h3>
    <p>Of eight candidates, the one-SE rule takes the largest λ within one standard error of the minimum.</p>
    ${grid(['r','Method','Best λ','CV MSE','SE at best λ','One-SE λ'],[.1,.98].flatMap(rho=>foldComparison(rho,'min').map(({name,path,row})=>[num(path.corr,3),name,row.lam,num(row.mse,4),num(row.se,4),path.one])),'Five-fold tuning on two designs')}
    <p class="caption">SE = standard deviation of five errors / √5. Overlapping training sets limit its use to a tuning heuristic.</p>
    ${callout('Model selection',penaltyAssessment,'caution')}
    <p class="refs">Simulation · analysis/features.py and data/splits/paths.csv　${pointers(['D8','D9','A5','A6','A29'])}</p>
    <div class="next">${gotoPage('regularization','Three penalties · p.')}${gotoPage('path-loss','Six-slope objective · p.')}${gotoPage('splits','Validation designs · p.')}</div>`,17.5,'penalties');
}


function makeGuide(){
  state=new URLSearchParams();
  chartIndex=0;
  introduction();
  amlPages();
  lessonPages();
  workbooks();
  methodPages();
  backMatter();
  workedPages();
  penaltyPages();
  applicationPages();
  referencePages(true);
  const numbering=new Map(pages.map(({id},i)=>[id,i+1]));
  document.title='Regression and statistical learning · Benjamin Lewis';
  document.body.innerHTML=pages.map(({id,group,px,body,extra},i)=>`<section id="guide-${id}" data-section="${e(extra||group)}" class="leaf ${extra}">
    ${i?`<header class="running"><a href="#guide-contents">Regression Atlas</a><span>${e(group)}</span></header>`:''}
    <div class="sheet" style="font-size:${px}px"><div class="sheetbody">${body}</div></div>
    <footer class="folio"><a href="#guide-contents">${i?'Contents':'29 December 2026'}</a>
    <span>Benjamin Lewis · Regression and statistical learning</span><b>${i+1}</b></footer></section>`).join('');
  document.querySelectorAll('[data-page]').forEach(label=>{
    const target=numbering.get(label.dataset.page);
    if(!target)throw Error('Unknown page '+label.dataset.page);
    label.textContent=target;
  });
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    if(!document.getElementById(a.hash.slice(1)))throw Error('Broken guide reference '+a.hash);
  });
  return pages.length;
}
function fitGuide(){
  const stats=[];
  for(const page of document.querySelectorAll('.leaf')){
    const sheet=page.querySelector('.sheet'), content=sheet.firstElementChild;
    let px=parseFloat(sheet.style.fontSize);
    const fits=()=>content.getBoundingClientRect().height<=sheet.clientHeight-4&&content.scrollWidth<=sheet.clientWidth+1;
    while(!fits()&&px>13){
      px-=.25;
      sheet.style.fontSize=px+'px';
    }
    if(!fits())throw Error(page.id+' overflow '+content.scrollHeight+' / '+sheet.clientHeight+', width '+content.scrollWidth);
    stats.push({id:page.id,section:page.dataset.section,px,used:+(content.clientHeight/sheet.clientHeight).toFixed(2)});
  }
  return stats;
}

function amlPages(){
  const a=D.aml, v=a.lab, person=a.people.find(p=>amlId(p)==='016');
  const pages=['Trace a participant','Model remission','Follow repeated visits','Analyze survival','Assess transfer','Run the code'];
  const ref=i=>gotoPage('aml-'+i,pages[i-1]+' · p.');
  const end=(i,refs,l)=>`<div class="refs">Sources ${pointers(refs)}　${lessonRef(l)}</div>
    <div class="next">${i===1?gotoPage('contents','Contents · p.'):ref(i-1)}${i===6?ref(1):ref(i+1)}</div>`;
  const part=(i,title,text,refs,lesson)=>add('aml-'+i,'LUMEN-301 · Fictional AML trial',
    topic('Fictional AML trial',title)+text+end(i,refs,lesson),18,'aml-sheet');
  part(1,'Survival at the analysis cutoff',`
    <p class="lead">A fictional acute myeloid leukemia study includes ${a.completeDeaths} recorded death dates, but only ${a.OS.events} overall survival events. Follow ${e(person.USUBJID)} to find out why.</p>
    <p>Use the default rules from Clinical Trial Data Fundamentals. Each Analysis Data Model (ADaM) table answers a different question. Join by study and participant. Select the endpoint before joining, so repeated rows do not duplicate people.</p>
    ${grid(['Table','Unit','Example for participant 016'],[
      ['ADSL','Participant','Randomized '+person.RANDDT+' · '+person.TRT01P],
      ['ADRS','Response flag','Remission by day 60 · '+person.RESP],
      ['ADLB','Selected test at visit',person.visits.length+' neutrophil values'],
      ['ADTTE','Time to endpoint','OS · '+person.OSAVAL+' days · censored']
    ],'Participant trace')}
    <h3>The date that matters</h3>
    <p>The full extract records death on 30 July 2026. On 30 June, the analysis cutoff, this date lay in the future. The course censors the participant on 4 June, the last known alive date. Count randomization as day 1. The person contributes to risk sets through day 505.</p>
    ${callout('Reconcile the counts','Seven recorded deaths occur after the cutoff. Of '+a.n+' randomized participants, '+a.OS.events+' die by the cutoff and '+(a.n-a.OS.events)+' are censored. Derive event status from the endpoint row, using 1 − CNSR.')}
    <h3>Treatment group for the analysis</h3>
    <p>Participant 003 received an experimental kit after assignment to control. Participant 002 received no dose. Both stay in control for the randomized endpoints. The laboratory comparison uses the first actual treatment among the ${a.safety} treated participants. Only ${v.people} contribute selected neutrophil values.</p>
    ${callout('Scope','All records are invented. They illustrate analysis choices and supply no clinical evidence.','caution')}`,amlRefs.records,2);

  const resp=a.RESP;
  const pr=(age,arm)=>1/(1+Math.exp(-(resp.effects.beta[0]+resp.effects.beta[1]*(age-60)/10+resp.effects.beta[2]*arm)));
  const x=seq(resp.ageRange[1]-resp.ageRange[0]+1).map(i=>resp.ageRange[0]+i);
  part(2,'From a remission flag to odds',`
    <p class="lead">Each participant contributes one analysis flag by day 60. The outcome definition changes the model.</p>
    ${grid(['Flag','Definition','Control','Experimental','Total'],['RESP','CR'].map(k=>[k,k==='RESP'?'CR, CRh or CRi':'CR only',...a[k].byArm.map(z=>z.yes+' / '+z.n),a[k].successes+' / '+a.n]),'Day-60 outcomes')}
    <p>CR denotes complete remission. CRh and CRi allow incomplete blood count recovery under different criteria. The course counts a missing qualifying response as no. Do not turn repeated assessment rows into extra participants.</p>
    <div class="formula">log[p / (1 − p)] = β₀ + β₁ (age − 60)/10 + β₂ arm</div>
    <div class="pair">${plot({title:'Fitted remission',unit:'RESP probability',axis:'Age in years',x,ylim:[0,1],series:a.arms.map((t,i)=>series(t,x.map(age=>pr(age,i)))),guide:true})}
    <div><h3>Read a probability</h3>
    <p>At age 60, the fitted RESP probability is ${pct(pr(60,0))} in control and ${pct(pr(60,1))} in experimental. The gap changes with age, even with a constant conditional odds ratio.</p></div></div>
    ${contrastTable(resp,'Odds ratio',1)}
    <p>The table uses RESP and model-based Wald intervals. Code experimental as 1. Each ten-year increase in age adds β₁ to log odds. Exponentiate β₂ for the assigned-arm odds ratio. Under CR alone it becomes ${num(a.CR.effects.ratio[2],3)}.</p>
    ${callout('Test the prediction separately','These curves use everyone. A held-out prediction for participant 016 comes from a different fit that excludes the entire fifth fold.')}`,amlRefs.remission,17);

  part(3,'Why the unit of analysis changes',`
    <p class="lead">${a.labRaw.toLocaleString('en-US')} neutrophil rows become ${v.n} selected results from ${v.people} people. Results from one participant may be correlated.</p>
    <p>Keep NEUT rows with ANL01FL and SAFFL both Y. Group by first actual treatment. The observed values include follow-up after treatment ended. Actual day counts from first dose. Day 1 can include a predose sample.</p>
    ${grid(['Nominal visit','Actual day','People','Mean · 10⁹/L','SD · 10⁹/L'],v.visits.map(s=>[s.visit,s.days[0]===s.days[1]?s.days[0]:s.days.join('–'),s.n,num(s.avg,3),num(s.sd,3)]),'Observation counts by visit')}
    <div class="pair">${fig('Observed means','10⁹/L',v.visits.map(s=>s.visit.replace('Baseline','Base').replace('Day ','D')),a.arms.map((name,i)=>series(name,v.visits.map(s=>s.byArm[i].mean))),'Equal spacing marks visit categories.','line')}
    <div><h3>Fit a random intercept</h3>
    <p>Give each participant one shift from the common trajectory. Use a categorical visit effect and a constant group difference of ${num(v.beta[1],4)} × 10⁹/L. Baseline and control are the references.</p></div></div>
    <p>Restricted maximum likelihood gives group variance ${num(v.group,4)} and residual variance ${num(v.residual,4)}. The intraclass correlation is group variance divided by total variance, or ${num(v.icc,3)}.</p>
    ${callout('What the fit misses','The spread differs across visits. This working model assumes a common residual variance. Missing visits can change the group composition. An absent value is different from an observed zero.','caution')}`,amlRefs.visits,32);

  const armRows=['OS','EFS'].map(code=>{
    const z=a[code],b=z.effects;
    return [code,...z.arms.map(s=>s.events+' / '+s.n),num(b.ratio[1],3),num(b.low[1],3)+'–'+num(b.high[1],3),num(z.ph[2],3)];
  });
  part(4,'One death, two departures',`
    <p class="lead">On day 118 in the control arm, one participant dies and another leaves follow-up. Both are in the risk set just before that day.</p>
    <div class="pair">${plot({title:'Overall survival',unit:'Kaplan–Meier estimate',axis:'Days from randomization',ylim:[0,1],xlim:[0,533],cursor:118,
      series:a.OS.arms.map(({steps},i)=>series(a.arms[i],[1,...steps.map(s=>s.s)],{x:[0,...steps.map(s=>s.day)],step:true})),guide:true})}
    <div><h3>Start with 55</h3>
    <p>Both people contribute to the risk set just before day 118. One death multiplies survival by 54/55, giving ${pct(a.OS.arms[0].steps.find(s=>s.day===118).s,3)}. The censor also leaves the next risk set. It contains 53 people.</p></div></div>
    <h3>Change the endpoint</h3>
    <p>Overall survival (OS) counts death. The course’s event-free survival (EFS) includes induction failure, relapse and death. Its rules assign 25 induction failures and four deaths before remission to day 1 and censor six unevaluable participants that day. This timing comes from the definition.</p>
    ${grid(['Endpoint','Control events','Experimental','Arm HR','95% interval','PH test p'],armRows,'Fitted hazard ratios and global proportional hazards tests')}
    <p>The curves are unadjusted. The Cox models compare experimental with control at equal age using Efron weights for ties. For d tied events, remove successive fractions 0/d through (d−1)/d of the tied event weights from the risk sums.</p>
    ${callout('Hazard ratio interpretation','The hazard ratio (HR) compares instantaneous rates among those still at risk. It does not specify a survival probability. A global Schoenfeld residual test can miss changes in the HR over time. Check the proportional hazards (PH) assumption and the size of late risk sets.','caution')}`,amlRefs.survival,38);

  part(5,'Hold out people, then score',`
    <p class="lead">A model can explain patterns in these data and still fail to improve a prediction for someone new. The training fraction provides a baseline for the response predictions.</p>
    <p>Assign each randomized person to one of five folds, balancing planned arms. Keep all visits from that person together. Fit on the other four folds and repeat until each person has held-out predictions.</p>
    ${grid(['Held out','Randomized','With selected labs','Measurements'],v.folds.map(s=>[s.fold,a.folds[s.fold],s.people,s.visits]),'Participants and measurements by fold')}
    <h3>Binary flags at day 60</h3>
    ${grid(['Flag','Predictor','Brier','Log loss','AUC','Pairs'],['RESP','CR'].flatMap(k=>['model','reference'].map(m=>{
      const q=a[k][m];return [k,m==='model'?'Age + arm':'Training fraction',num(q.brier,5),num(q.logLoss,5),num(q.auc,3),q.pairs];
    })),'Held-out remission predictions')}
    <p>Smaller Brier scores and log losses indicate better probability estimates. For AUC, compare responders and nonresponders within each held-out fold. Weight by eligible pairs. A constant training fraction earns half credit on every tie.</p>
    <h3>Repeated visits</h3>
    <p>A new participant has no estimated individual shift. Use the fixed effects. Average absolute errors within person and then across people. The fitted error of ${num(v.error.person,5)} × 10⁹/L slightly exceeds ${num(v.reference.person,5)} for the training visit mean. A row average would give extra weight to frequent visitors.</p>
    ${callout('Limit the claim','Neither logistic fit improves the Brier score here. Small differences within one simulated trial cannot establish superiority elsewhere. The Cox fits summarize associations only.','caution')}`,amlRefs.validation,42);

  part(6,'Four ways to reproduce the fits',`
    <p class="lead">Compare two predictors across four outcomes. Use the same population, age scale, event direction and tie convention each time.</p>
    <p>In the extracted examples, enter <b>aml/</b>. In the evidence ZIP, start at the top level. Read <b>methods/aml.md</b> for setup. The compact table in data/inputs/aml/models.csv contains one unquoted row per participant.</p>
    <div class="commands"><b>Rust and Python calling Rust</b>
    <code>cargo run --quiet --offline --locked --manifest-path analysis/aml_rust/Cargo.toml</code>
    <code>cargo build --offline --locked --manifest-path analysis/aml_rust/Cargo.toml</code>
    <code>python3 -B analysis/aml_python_rust.py</code></div>
    <p>The Rust program fits the models offline. The second route passes numeric rows from Python directly to the compiled Rust library using ctypes. Both share a solver. Python computes the ratios and limits from the returned coefficients and standard errors.</p>
    <div class="commands"><b>Independent Python and R fits</b>
    <code>python3 -B analysis/aml.py --contrasts</code>
    <code>Rscript --vanilla analysis/aml.R --contrasts</code></div>
    <p>These commands rebuild model inputs from the analysis tables. Compare each log coefficient, standard error, ratio and 95% interval. The table shows the assigned-arm rows. The other four rows describe a ten-year age increase.</p>
    ${grid(['Outcome','Ratio type','Log coefficient','SE','Ratio','95% interval'],['RESP','CR','OS','EFS'].map((k,i)=>{
      const b=a[k].effects,j=i<2?2:1;
      return [k,i<2?'Odds':'Hazard',num(b.beta[j],5),num(b.se[j],5),num(b.ratio[j],4),num(b.low[j],3)+'–'+num(b.high[j],3)];
    }),'Assigned-arm contrast checks')}
    ${callout('Sensitivity to the input file','Changing one age in a copy of models.csv affects both Rust routes that read the copy. The independent fits continue to read the original tables.')}`,amlRefs.code,50);
}
