const options={
  1:{n:range(6),concentration:[2,4,10,40],simulate:[0,1]},
  2:{base:[1,5,10,20],hit:range(21).map(x=>5*x),falseFlag:range(21).map(x=>5*x),reports:['one','duplicate','independent']},
  3:{prior:[0,1,2],y:range(11),level:[50,80,90,95],reveal:[0,1]},
  4:{size:[1,5,10,20],loss:['4:1','1:1','1:4']},
  5:{events:range(21),hours:[0,1,2,3,6],future:[1,2,4],unit:['hours','minutes']},
  6:{sd:[.25,.5,1,5],x:range(7).map(x=>x-3)},
  7:{hold:range(6)},
  8:{order:['blocks','alternate'],conditional:[0,1]},
  9:{run:['independent','tuned','stuck'],calibration:['correct','omitted']},
  10:{current:[3,7],delta:[0,.25,.5,.75,1],transfer:['unset','yes','no']},
  11:{threshold:[.9,.95,.975,.99],truth:range(21).map(x=>x/20),schedule:['fixed','both'],locked:[0,1],compare:[0,1]},
  12:{endpoint:['RESP','CR'],prior:[1,2],margin:range(21)}
};
const blank=()=>Object.create(null);
const notes=blank(), snapshots=blank(), answers=blank();
let activeLab=0, state={}, problem='', survey=null;
function decode(id,query) {
  const s={...labs[id-1].defaults}, controls=options[id];
  for(const [k,value] of query){
    if(k==='bits' && id===1 && /^[01]{5}$/.test(value)) s.bits=value;
    else if(k==='count' && id===7 && /^\d{1,2}$/.test(value)) s.count=+value;
    else if(Object.hasOwn(controls,k) && controls[k].some(x=>String(x)===value))
      s[k]=typeof s[k]==='number'?Number(value):value;
    else problem='Some settings were outside this lab’s choices. The original defaults apply to those fields.';
  }
  if(id===7 && s.count>B.sites[s.hold][1]) { s.count=null; problem='That count exceeds the site size. Using the original held-out count.'; }
  if(id===11 && (!s.locked || notes.justified!==designKey(s))) s.compare=0;
  return s;
}
function settings(id,s) {
  const q=new URLSearchParams(), defaults=labs[id-1].defaults;
  Object.entries(s).forEach(([k,v])=>{if(v!==defaults[k] && !(id===11&&k==='compare')) q.set(k,String(v));});
  return `lab/${id}${q.size?'?'+q:''}`;
}
function choice(key,label,labels=null,disabled=false){
  return `<fieldset class="choice" ${disabled?'disabled':''}><legend>${label}</legend><div>${options[activeLab][key].map((v,i)=>
    `<button type="button" data-set="${key}" data-value="${v}" aria-pressed="${v===state[key]}">${esc(labels?labels[i]:v)}</button>`).join('')}</div></fieldset>`;
}
function slider(key,label,values=options[activeLab][key],fallback=state[key],unit=''){
  const scale=key==='truth'?100:1;
  const val=Math.round(fallback*scale);
  return `<label class="slider" for="range-${key}">${label}<output for="range-${key}">${val}${unit}</output>
    <input id="range-${key}" type="range" min="${values[0]}" max="${Math.round(values.at(-1)*scale)}" step="${Math.round((values[1]-values[0])*scale)}" value="${val}" data-set="${key}" data-scale="${scale}" data-unit="${unit}" aria-valuetext="${val}${unit}"></label>`;
}
const controls=(...s)=>`<div class="controls">${s.join('')}</div>`;
const action=(k,label,style='btn')=>`<button class="${style}" data-action="${k}">${label}</button>`;
const paragraph=s=>`<p>${s}</p>`;
const formula=s=>`<div class="formula" tabindex="0">${esc(s)}</div>`;
function observations(){
  return `<fieldset class="observations"><legend>Tap an outcome to change it</legend><div>${state.bits.split('').map((v,i)=>`<button data-flip="${i}" class="coin ${v==='1'?'yes':'no'} ${i>=state.n?'quiet':''}" aria-pressed="${v==='1'}" aria-label="Inspection ${i+1}${i>=state.n?' excluded':''}, ${+v?'success':'failure'}. Flip outcome">${+v?'✓':'×'}</button>`).join('')}</div><small>✓ Success &nbsp; × Failure</small></fieldset>`;
}
const probabilities=r=>metrics(['Next inspection',pct(r.m,2),'Chance of one success'],['Underlying rate',pct(r.tail,2),'Chance p exceeds 50%'],['Next ten inspections',pct(r.majority,2),'Chance of six or more successes']);
function updateView(r,s) {
  const seq=range(s.n+1).map(i=>[i,i?s.bits[i-1]:'prior',fmt(r.path[i],7)]);
  const prior=fmt(100*r.weight,1)+'%';
  return controls(observations(),slider('n','Include first n results'),choice('concentration','Prior strength · a + b'),action('reverse','Reverse order','outline'))
    +`<p class="finding">${r.n?`${r.y} of ${r.n} succeeded. The observed fraction is ${pct(r.rate)}.`:'No inspections included. There is no observed fraction.'} The reference analyst starts with Beta(2, 2) and now predicts <b>${pct(r.reference,2)}</b>. At strength 40 the prediction is <b>${pct(r.strong,2)}</b>.</p>`
    +probabilities(r)+columns(probabilityFigures(r),batchPlot(r))
    +formula(`Beta(${r.h} + ${r.y}, ${r.h} + ${r.n-r.y}) → Beta(${r.a}, ${r.b})     Mean = ${r.a}/${r.a+r.b}`)
    +paragraph(r.n?`The prior contributes ${prior} of the weight, centered at 50%. The observations contribute ${pct(1-r.weight)} at ${pct(r.rate)}. Reverse the complete sequence to test whether the endpoint changes.`:'With no observations the posterior is the prior. Each order starts in the same place.')
    +controls(choice('simulate','Independent draw check',['Off','4,096 draws']))
    +(s.simulate?note('Monte Carlo check',`Mean ${fmt(r.mc,6)}, estimated standard error ${fmt(r.se,6)}. Exact mean ${fmt(r.m,6)}. Seed 48101. Each draw is the ratio of two independent Gamma totals, X/(X + Y).`):'')
    +details('Tables · sequential updates and count forecast',table('Posterior after each prefix',['n','Result','Next chance'],seq)+
      table('Count probabilities',['Successes','Probability'],r.mass.map((v,k)=>[k,fmt(v,8)]))+
      table('Probability ruler',['Rate','Prior density','Posterior density','Relative likelihood'],ticks(0,1,20).map(x=>[fmt(x,2),fmt(B.pdf(r.h,r.h)(x)),fmt(B.pdf(r.a,r.b)(x)),fmt(x**r.y*(1-x)**(r.n-r.y)/(r.n?r.rate**r.y*(1-r.rate)**(r.n-r.y):1))])));
}
function flagView(r,s) {
  const count=x=>Number(x.toFixed(5)).toLocaleString('en-US',{maximumFractionDigits:5});
  const lr=r.lr===null?(r.tp?'∞':'undefined'):fmt(r.lr,3);
  return controls(choice('base','Affected share',['1%','5%','10%','20%']),slider('hit','Flag if affected',undefined,s.hit,'%'),slider('falseFlag','Flag if unaffected',undefined,s.falseFlag,'%'))
    +controls(choice('reports','Evidence',['One report','Same report twice','Two independent flags']))
    +table('Expected counts per 10,000 items',['Status','Flagged','Other','All'],[['Affected',count(r.tp),count(r.fn),count(r.affected)],['Unaffected',count(r.fp),count(r.tn),count(r.unaffected)],['All',count(r.tp+r.fp),count(r.fn+r.tn),'10,000']])
    +paragraph(s.reports==='independent'?'Both reports must flag. The model squares each conditional flag rate. These are expected counts, so fractions are possible.':s.reports==='duplicate'?'This is one report printed twice. No probability changes.':'Read down the flagged column. Then read across the affected row to answer the reverse question.')
    +metrics(['Affected among flags',pct(r.posterior,2),count(r.tp)+' / '+count(r.tp+r.fp)],['Prior odds',fmt(r.prior,4),'Affected / unaffected'],['Likelihood ratio',lr,'Evidence for affected status'])
    +(r.posterior==null?note('Empty denominator','There are no flagged items. Affected among flags is undefined. Increase at least one flag rate.',true):
      figure('Inside the flagged group',svg('Affected share of flagged items',67,
        `<rect x="4" y="8" width="450" height="22" fill="#f0c096"/><rect x="4" y="8" width="${450*r.posterior}" height="22" fill="${ink[0]}"/>`+
        svgText(4,54,'Affected '+pct(r.posterior,2),'start')+svgText(454,54,'Unaffected '+pct(1-r.posterior,2),'end')),
        r.lr===null?'With no false flags and some true flags, the likelihood ratio is infinite.':`Posterior odds = ${fmt(r.prior,5)} × ${lr} ≈ ${fmt(r.prior*r.lr,4)}. Divide these odds by one plus the odds to get a probability.`));
}
function conflictView(r,s) {
  let html=controls(choice('prior','Prior distribution',['Beta(2, 8)','Beta(1, 1)','Beta(8, 2)']))
    +columns(figure('Before the observation',bars('Prior predictive successes in ten',[r.mass],{highlight:8,shade:i=>i>=8}),'Bars from eight to ten form the prespecified upper tail.'),
      table('Chance of at least eight in ten',['Prior','Probability','Percent'],r.options.map(o=>[`Beta(${o.a}, ${o.b})`,fmt(o.priorTail,8),pct(o.priorTail,3)]))
       +paragraph('Which prior would lead you to recheck the measurement if you observed eight?'));
  if(!s.reveal) return html+action('reveal','Reveal the count →');
  return html+controls(slider('y','Successes in ten'),choice('level','Equal-tail interval',['50%','80%','90%','95%']),action('reveal','Hide count','outline'))
    +metrics(['Posterior',`Beta(${r.post.join(', ')})`,'After '+s.y+' successes'],['Mean',pct(r.m,2),'Updated success rate'],[s.level+'% interval',span(r.band,v=>pct(v,1)),'Equal probability outside each end'])
    +figure('Updated rate',graph('Prior and posterior density',[curve(B.pdf(...r.post),r.band),curve(B.pdf(r.a,r.b))],{fill:[0,...r.band]}),
      `Shaded area = ${s.level}%. The original check remains at eight even when you change the observed count.`,['Posterior','Prior'])
    +details('How often does a 90% interval cover a fixed truth?',paragraph('For a different question, fix p = 0.5 and repeat ten independent trials using a uniform prior. At 90%, the central posterior interval contains this truth for counts 3 through 7. Their binomial masses sum to 912/1024, or 89.06%. Coverage changes with the true rate and the prior.'))
    +details('Table · sensitivity to the prior',table('Same data, three priors',['a, b','Shapes after data','Mean','Interval','Prior P(Y ≥ observed)'],r.options.map(o=>[[o.a,o.b].join(', '),o.post.join(', '),fmt(o.m,6),span(o.band,v=>fmt(v)),fmt(o.observedTail,7)])));
}
function capacityView(r) {
  let c=0;
  const rows=r.mass.map((v,k)=>[k,fmt(v,7),fmt(r.plug[k],7),fmt(c+=v,7),fmt(r.risk[k],7)]);
  return controls(choice('size','Next batch size'),choice('loss','Cost per shortage : unused place'))
    +metrics(['Mean count',fmt(r.expected,3),'Both forecasts'],['Majority',pct(r.maj,2),`At least ${r.cutoff} of ${r.size}`],['Best capacity',r.optimal,`Expected cost ${fmt(r.risk[r.optimal],3)} units`])
    +columns(figure('Count probabilities',bars('Predictive mass and binomial mass',[r.mass,r.plug]),`Variance ${fmt(r.v,5)} versus ${fmt(r.vPlug,5)} count units squared. ${r.size===1?'One future observation gives identical forecasts.':'Integrating over the rate makes extreme counts more plausible here.'}`,['Predictive','Plug-in'],'box'),
      figure('Expected cost by capacity',graph('Loss at each integer capacity',[r.risk.map((v,i)=>[i,v])],{xmax:r.size,xticks:range(r.size+1).filter(i=>r.size<15||i%2===0),points:[[r.optimal,r.risk[r.optimal]]]}),
        `Reserve ${r.optimal}. This is the first capacity to cover at least ${pct(r.fractile,0)} of predicted counts. Compare before rounding.`))
    +paragraph(`The probability that the rate exceeds half is 63.67%. For the next ${r.size}, the plug-in majority probability is ${pct(r.majPlug,2)} and the predictive probability is ${pct(r.maj,2)}.`)
    +details('Table · predictive mass, cumulative probability and loss',table('k is a count or capacity',['k','Predictive','Plug-in','Cumulative','Cost'],rows))
    +note('A different question · which model predicted the original count?',`Start with equal prior model odds, 1 to 1. The probability of 3 of 5 is 5/16 under p = 0.5 and 3/14 under Beta(2, 2). The Bayes factor for the fixed model is 35/24. Its posterior probability among these two models is ${pct(r.model,2)}. That is a comparison of specified models, separate from the forecast above.`);
}
const prob=v=>v>0&&v<.000001?v.toExponential(4):fmt(v,7);
const deltaText=(mc,exact,se)=>`Simulation ${pct(mc,3)} · exact ${pct(exact,3)} · Monte Carlo standard error ${pct(se,3)} on the probability scale.`;
function exposureView(r,s) {
  const mins=s.unit==='minutes', factor=mins?60:1;
  const ctrl=controls(slider('events','Signals'),choice('hours','Observed '+s.unit,options[5].hours.map(v=>v*factor)),choice('future','Future '+s.unit,options[5].future.map(v=>v*factor)),choice('unit','Unit',['Hours','Minutes']));
  if(r.invalid) return ctrl+note('Incompatible observation','Positive counts require positive exposure. Select a positive duration or set the count to zero. No posterior is computed.',true);
  const cut=Math.min(r.mass.length-1,Math.ceil(r.m+3*Math.sqrt(r.v)));
  const plotted=[...r.mass.slice(0,cut),sum(r.mass.slice(cut))];
  return ctrl+paragraph(`Prior rate parameter ${factor} ${mins?'minutes':'hour'} + ${s.hours*factor} ${s.unit} observed. ${!s.hours?'There is no observation time. The prior remains unchanged.':!s.events?'The event-free interval changes the posterior even though the count is zero.':''}`)
    +metrics(['Posterior shape',r.shape,'Prior 2 plus '+r.events+' signals'],['Posterior rate',r.rate+' '+(mins?'min':'h'),`Scale = ${fmt(1/r.rate,5)} per ${mins?'minute':'hour'}`],['Expected intensity',fmt(r.lambda,5),`Signals per ${mins?'minute':'hour'}`])
    +columns(figure('Predicted signal count',bars('Negative binomial predictive mass',[plotted]),`The last bar combines counts from ${cut} up. The window spans ${r.time} ${s.unit}.`),
      heading('Two sources of variation')+paragraph(`Expected count <b>${fmt(r.m,4)}</b>. Poisson variation contributes ${fmt(r.m,4)} and uncertainty in the intensity adds ${fmt(r.extra,4)}. Total variance is <b>${fmt(r.v,4)}</b> count units squared.`)+formula(`${r.shape} × ${r.time} / ${r.rate} = ${fmt(r.m,4)} expected signals`)+paragraph('Switch units. The intensity changes by a factor of 60. The forecast count stays fixed.'))
    +details('Table · full predictive distribution',table('Forecast counts, remaining upper tail below 10⁻¹¹',['Signals','Probability'],r.mass.map((p,i)=>[i,prob(p)])));
}
function slopeView(r) {
  const z=1.6448536269514722;
  const ribbon=(i,color)=>(X,Y)=>{
    const upper=r.band.map(v=>[v[0],v[1]+z*v[i]]);
    const lower=r.band.map(v=>[v[0],v[1]-z*v[i]]).reverse();
    return `<path d="${path([...upper,...lower],X,Y)}Z" fill="${color}"/>`;
  };
  const b=graph('Response against x, posterior mean and 90% bands',[r.band.map(([x,y])=>[x,y]),[[-3,-2.1],[3,2.1]]],
    {xmin:-3,xmax:3,ymin:-5,ymax:5,xticks:options[6].x,height:284,
    overlay:(X,Y)=>ribbon(3,'#e2e5f6')(X,Y)+ribbon(2,'#95d8c7')(X,Y),points:r.xs.map((x,i)=>[x,r.ys[i]]),mark:r.x});
  return controls(choice('sd','Prior standard deviation'),choice('x','Predict at x'))
    +metrics(['Slope',fmt(r.m),`Ordinary least squares ${fmt(r.ols,2)}`],['Mean variance',fmt(r.mv,5),'Uncertainty at x = '+r.x],['Prediction variance',fmt(r.pv,5),'Includes new noise'])
    +columns(figure('Response versus x',b,'Points are observations. The inner green band covers mean responses. The wider lavender band covers new outcomes. Both are pointwise 90% intervals.',['Posterior mean','Least squares']),
      heading('Where the line comes from')+formula(`Σxy = 7    Σx² = 10    1/s² = ${fmt(r.prec,2)}`)
      +paragraph(`Posterior variance = 1 / (10 + ${fmt(r.prec,2)}) = ${fmt(r.v,6)}. Multiply by 7 to find the posterior slope. The prior pulls the estimate toward zero, as in ridge regression.`)
      +table('At x = '+r.x,['Target','Center','90% interval'],[2,3].map(i=>[i===2?'Mean':'New point',fmt(r.point[1],2),span([-1,1].map(sign=>r.point[1]+sign*z*r.point[i]),x=>fmt(x,2))])))
    +details('Table · x values and bands',table('The five observations and intervals',['x','y','Fitted mean','90% mean half-width','90% forecast half-width'],r.band.filter(([x])=>Number.isInteger(x)).map(([x,m,d,p])=>[x,r.ys[r.xs.indexOf(x)]??'—',fmt(m),fmt(z*d),fmt(z*p)])))
    +note('Different model · a slope of log(2)',`With intercept zero, a binary logit model gives 1/2 at x = 0 and 2/3 at x = 1 because the odds double. At x = ${r.x} it gives ${pct(r.logit,2)}. For a Poisson model with log link and one unit of exposure, the same coefficient yields a mean of ${fmt(r.log,3)} counts at that x.`);
}
function poolView(r,s) {
  const name='ABCDEF'[s.hold];
  const keys=['Hierarchical','Pooled','Separate'];
  return figure('Six sites · original data',sitePlot(r.estimates),'Solid dots show posterior means with 90% equal-tail intervals. Open circles show observed fractions. Each row retains its numerator and denominator.')
    +table('Fraction or estimated rate',['Site','Observed','Separate','Complete','Fixed q, κ','Hierarchical','90% interval'],r.estimates.map((o,i)=>['ABCDEF'[i],o.y+'/'+o.n,...[o.separate,o.pooled,o.fixed,o.m].map(v=>fmt(v,5)),span(o.band,x=>fmt(x,3))]))
    +paragraph('Separate fits use a Beta(1, 1) prior each. Complete pooling uses one Beta(1, 1) prior for the shared rate. Fixing q = 0.5 and κ = 8 gives the same Beta(4, 4) starting point at every site. The hierarchy learns from all six sites.')
    +heading('Refit without one site','Remove a whole site from training. The score below evaluates its count at the known number of trials. Larger log scores are better.')
    +controls(choice('hold','Hold out site','ABCDEF'.split('')),slider('count','Score successes out of '+r.n,range(r.n+1),r.y),action('restore-count','Original count','outline'))
    +metrics([`Another at ${name}`,pct(r.estimates[s.hold].m,2),'Original six-site fit'],['New site',pct(r.newSite.m,2),'After all six sites'],[`Unseen ${name}`,pct(r.unseen.m,2),'Per outcome before scoring'])
    +columns(figure('Predicted count before scoring',bars('Count forecast from the other five sites',[r.models[0]],{highlight:r.y}),`The dark bar marks ${r.y} successes. Original result at ${name} was ${r.original}/${r.n}. In 4,096 simulated sites of that size, ${r.replicated[r.y]} matched this count. Seed 48107.`),
      table('Whole-site prediction',['Model','Count probability','Natural log score'],r.scores.map((o,i)=>[keys[i],prob(o.p),fmt(o.log,5)]))
      +paragraph('The independent model has no previous data for a new site. Its predictive count is uniform. Changing only the scoreable count keeps every training weight fixed.'))
    +details('Training weights · all nine combinations',table('Each pair starts with probability 1/9',['q','κ','Full fit',`Fit without ${name}`],r.grid.map(([a,b],i)=>[a/(a+b),a+b,fmt(r.full[i],8),fmt(r.reduced[i],8)])),true)
    +details('Table · predictions and replicated sites',table('Forecast for the omitted site',['Successes',...keys,'Simulated frequency'],range(r.n+1).map(i=>[i,...r.models.map(m=>prob(m[i])),r.replicated[i]])));
}
function switchView(r,s) {
  const se=Math.sqrt(r.tail*(1-r.tail)/r.retained), event=r.observed===1?'T ≤ 1':'T ≥ 11';
  return controls(choice('order','Sequence',['Two blocks','Alternating']),choice('conditional','Replications',['All totals','Exactly six successes']))
    +`<div class="sequence" aria-label="Outcomes ${r.bits}">${r.bits.split('').map(x=>`<b class="v${x}">${x}</b>`).join('')}</div>`
    +metrics(['Adjacent switches',r.observed,'Across 11 pairs'],['Rate posterior','Beta(8, 8)','Six of twelve in either order'],[`Chance of ${event}`,pct(r.tail,4),s.conditional?'Given six successes':'All replicated sequences'])
    +columns(figure('How often do outcomes switch?',bars('Replicated switch count probabilities',[r.mass],{highlight:r.observed,shade:i=>r.observed===1&&i===0}),`The highlighted tail is ${event}. ${s.conditional?'Only arrangements with six successes remain.':'Both the pattern and total may change.'}`),
      heading('One rate per sequence')+paragraph(`${s.conditional?'The retained arrangements have equal weight. The exact tail is '+(r.observed===1?r.exact[0]+r.exact[1]:r.exact[11])+' / 924.':'The exact calculation adds the probabilities of all qualifying strings, weighted by their totals.'}`)
      +paragraph(`A second check generated 16,384 sequences and retained ${r.retained.toLocaleString('en-US')} under this condition. Seed 48108. ${deltaText(r.mc,r.tail,se)}`))
    +details('Table · compare both conditioning rules',table('Count of switches',['T','All totals','Strings with six','Given six','Simulated hits'],r.mass.map((p,i)=>[i,prob(r.total[i]),r.exact[i],prob(r.exact[i]/924),r.sample[i]])));
}
function diagnosticsView(d,s) {
  const r=d.runs[s.run], c=d.sbc, q=c[s.calibration], t=d.target;
  const keys=r.chains.map(o=>'Chain '+o.id);
  const labels=['Independent','Larger steps','Tiny steps'];
  const offset=r.index[0], last=r.index.at(-1);
  const traces=r.chains.map(o=>o.draws.map((v,j)=>[r.index[j],v]));
  const rank=r.chains.map(o=>o.rankBins.map((v,j)=>[j+1,v]));
  const acfs=r.chains.map(o=>o.acf.map((v,j)=>[j,v]));
  const grid=(i,key)=>[i,...r.chains.map(o=>fmt(o[key][i],6))];
  return controls(choice('run','Saved run',labels))
    +paragraph(`${d.generator} · ${r.algorithm}${r.proposalSD?` · Gaussian proposal SD ${r.proposalSD} · ${r.warmup} warmup iterations per chain · reject proposals outside (0, 1)`:' · no proposal or warmup'} · 4 × ${r.retained} retained draws.`)
    +metrics(['Pooled mean',fmt(r.mean,5),'Exact '+fmt(t.mean,5)],['R-hat',fmt(r.rhat,4),'Larger of rank and folded'],['Effective draws',fmt(r.essBulk,1),'Bulk · tail '+fmt(r.essTail,1)],['MC error of mean',fmt(r.mcse,5),'Mean ESS '+fmt(r.essMean,1)])
    +note(r.flagged?'Withhold this result':'No warning on these checks',r.flagged?
      'The chains concentrate near different starts. Almost every proposal is accepted because each step is tiny. The pooled mean and its error are diagnostic clues only. Inspect the larger steps before interpreting a posterior.':
      'The trace, rank and precision checks below describe the recorded draws. They cannot rule out a region missed by all chains. Compare the analytic answer and switch to tiny steps.',r.flagged)
    +figure('Trace · probability versus iteration',graph('Four trace paths on a common zero-to-one scale',traces,
      {xmax:last,xmin:offset,ymax:1,xticks:[offset,offset+255,offset+511,offset+767,last],width:1.2,height:228}),
      'Each line is a chain after warmup. The horizontal position is the original iteration. Compare the vertical range covered by each.',keys)
    +(r.warmup?details('Trace before discarding warmup',figure('From the start through iteration '+r.warmup,graph('Warmup paths on the original probability scale',r.chains.map(o=>[o.start,...o.warmup].map((v,i)=>[i,v])),{xmax:r.warmup,ymax:1,width:1.3}),'The first point is the starting value. No point in this panel contributes to the summaries.',keys)+
       '<div class="scrollrows">'+table('Warmup probabilities',['Iteration',...keys],range(r.warmup+1).map(i=>[i,...r.chains.map(o=>fmt(i?o.warmup[i-1]:o.start,6))]))+'</div>'):'')
    +table('Retained draws by chain',['Chain','Seed','Start','Accepted','Mean','Lag 1'],r.chains.map(o=>[o.id,o.seed,o.start??'—',o.acceptance==null?'—':pct(o.acceptance,2),fmt(o.mean,5),fmt(o.acf[1])]))
    +columns(figure('Pooled rank bins',graph('Counts per rank bin for each chain',rank,{xmin:1,xmax:16,xticks:[1,4,8,12,16],ylabel:v=>Math.round(v)}),'Each bin covers 256 pooled rank positions. Similar chains contribute about 64 draws per bin. Ties receive their average rank.',keys),
      figure('Autocorrelation',graph('Correlation against lag by chain',acfs,{xmax:40,ymin:-.2,ymax:1}),'The horizontal axis is lag in draws. Slow decay means nearby draws contain similar information.',keys))
    +table('Same target, different computation',['Run','Mean','Pr(p > ½)','Rank R-hat','Folded','Bulk ESS','Tail ESS','MC error'],
      [['Analytic',fmt(t.mean,6),fmt(t.aboveHalf,6),'—','—','—','—','—'],['200 grid cells',fmt(t.grid.mean,6),fmt(t.grid.aboveHalf,6),'—','—','—','—','—'],
        ...Object.values(d.runs).map(o=>[o.label,fmt(o.mean,6),fmt(o.aboveHalf,6),fmt(o.rhatRank),fmt(o.rhatFolded),fmt(o.essBulk,1),fmt(o.essTail,1),fmt(o.mcse,5)])])
    +paragraph(`Investigate R-hat ≥ 1.01, bulk or tail effective size below 400 across these four chains, or unavailable diagnostics. A constant or very short chain cannot certify convergence. Effective sizes count independent-draw equivalents, never participants. ${citation(['S08'])}`)
    +details('Tables · rank bins, lag correlations and retained draws',
      table('Rank bins (lower, upper]',['Ranks',...keys],range(16).map(i=>[d.rankEdges[i]+'–'+d.rankEdges[i+1],...r.chains.map(o=>o.rankBins[i])]))
      +table('Lag autocorrelations',['Lag',...keys],d.lags.map(i=>grid(i,'acf')))
      +`<div class="scrollrows">${table('Retained probabilities',['Iteration',...keys],r.index.map((iter,i)=>[iter,...r.chains.map(o=>fmt(o.draws[i],6))]))}</div>`)
    +details('A different warning · Hamiltonian divergences',paragraph(`In the cited Eight Schools model, a centered formulation can leave a narrow region of the posterior difficult to explore. A non-centered form starts with standardized effects, then shifts and scales them. Inspect geometry, information and fit when choosing between them. Only a Hamiltonian sampler can report its own divergent trajectories. These random walks have no Hamiltonian diagnostic. ${citation(['S09'])}`))
    +heading('Can the algorithm recover the truth?','Each of 2,000 studies draws p from Beta(2, 2), generates five outcomes at that p and counts how many of 99 independent fitted draws fall below the generating value.')
    +controls(choice('calibration','Algorithm',['Correct update','Omit failures']))
    +columns(figure('Studies by rank group',bars('Simulation-based calibration ranks',[q.counts],{scale:x=>Math.round(x),ref:c.expected,axis:x=>10*x}),'Each tick starts a bin of ten integer ranks. The dashed line marks 200 studies per bin under uniform ranks. Seed 9401.'),
      paragraph(`Mean rank <b>${fmt(q.meanRank,3)}</b>, compared with 49.5 under the reference. ${s.calibration==='correct'?'Matching the data generator and using independent exact draws should give approximately uniform ranks.':'Dropping failures leaves the second shape at 2. The resulting estimates run high, so the generating value often ranks near the bottom.'}`)+paragraph('Dependent posterior draws can distort these ranks. This checks a computational procedure over simulated data, separate from fit to one dataset.'))
    +details('Table · calibration by rank',table('Rank counts',['Ranks','Correct','Failures omitted','Uniform expectation'],range(10).map(i=>[i*10+'–'+(i*10+9),c.correct.counts[i],c.omitted.counts[i],c.expected])));
}
function borrowView(r,s){
  const question=controls(choice('transfer','Are the populations and outcomes comparable enough?',['Decide first','Plausibly','No or unclear']));
  if(s.transfer==='unset') return question+note('Check relevance before calculation','Do the participants meet the same eligibility rules? Does follow-up start at the same event? Does success mean the same thing? Choose a position above to open the sensitivity comparison.');
  const mix=x=>r.w[0]*B.pdf(...r.informed)(x)+r.w[1]*B.pdf(...r.weak)(x);
  return question+note(s.transfer==='yes'?'Carry the assumption forward':'Lead with no borrowing',s.transfer==='yes'?'Comparability is a modeling judgment. Check both alignment and conflict before choosing a weight.':'Use the historical scenarios below only as a sensitivity exercise. A discounted model cannot repair a different outcome definition.',s.transfer==='no')
    +controls(choice('current','Current successes',['3 of 10','7 of 10']),choice('delta','Fixed historical power δ'))
    +metrics(['No borrowing',pct(r.rates[1],2),'Current n = 10'],['Fixed power',pct(r.m,2),`Beta(${r.a}, ${r.b})`],['Mixture',pct(r.mixture,2),'Updated weights'])
    +columns(figure('Rate under three analyses',graph('Posterior density versus success rate',[curve(B.pdf(r.a,r.b)),curve(mix),curve(B.pdf(...r.weak))]),`A fixed power of ${s.delta} adds ${20*s.delta} shape units to the prior. The actual current sample stays at ten.`,['Fixed power','Mixture','No borrowing']),
      heading('How the mixture changes')+paragraph('Begin with equal weight on Beta(15, 7) and Beta(1, 1). Update each weight using how well that component predicted the current count.')
      +table('Component weights and means',['Component','Count mass','New weight','Rate mean'],['Historical','Weak'].map((k,i)=>[k,fmt(r.evidence[i],6),fmt(r.w[i],6),fmt(r.rates[i],6)]))
      +paragraph(`The historical component now has ${pct(r.w[0],2)} of the weight. The mixture mean averages the two updated rates. This is a separate model from the fixed power prior.`))
    +details('Table · all fixed powers',table('Discount sensitivity',['δ','Added shape units','Total shape','Mean rate'],r.path.map((v,i)=>[i/4,5*i,12+5*i,fmt(v,7)])));
}
const designKey=s=>[s.threshold,s.truth,s.schedule].join('/');
const noteBox=(key,label,lines=3,required=false)=>`<label class="notes">${label}<textarea rows="${lines}" maxlength="2400" data-note="${key}" ${required?'required':''}>${esc(notes[key]||'')}</textarea></label>`;
function trialView(r,s) {
  const two=s.schedule==='both';
  const pre=controls(choice('schedule','Scheduled looks',['20 only','10 and 20'],s.locked),choice('threshold','Posterior threshold',['90%','95%','97.5%','99%'],s.locked))
    +controls(slider('truth','True success rate for simulation',undefined,s.truth,'%'))
    +paragraph(`Under Beta(1, 1), declare success if Pr(p > 0.5 | data) ≥ ${s.threshold} ${two?'at 10 or, if needed, at 20':'at 20'}. Assume independent binary outcomes. The fixed null boundary is p = 0.5. ${s.truth>.5?'The selected alternative is p = '+s.truth+'.':'Choose a rate above 50% to examine power.'}`);
  if(!s.locked) return pre+action('lock','Save rule and reveal results →')+paragraph('The saved rule stays in this tab. Edit it to try a different schedule. Your notes stay out of copied links.');
  const compare=s.compare===1 && notes.justified===designKey(s);
  const schedules=compare?['fixed','both']:[s.schedule];
  const names={fixed:'Only 20',both:'10 and 20'};
  const key=two?'Early and final':'Final only';
  return pre+action('unlock','Edit rule','outline')
    +metrics([key,two?`${r.early}/10 or ${r.final}/20`:`${r.final}/20`,'Smallest success counts'],['False alarm',pct(r.nullCase[s.schedule],3),'At true p = 0.5'],[s.truth>.5?'Power':'Success probability',pct(r.pr,3),'At true p = '+s.truth],['Expected sample',fmt(r.expected,3),'At selected rate'])
    +columns(figure('Probability of declaring success',graph('Decision probability versus true rate',schedules.map(k=>r.curve.map(o=>[o.p,o[k]])),{ymax:1,mark:s.truth,points:[[s.truth,r.pr]],xlabel:v=>pct(v,0),ylabel:v=>pct(v,0)}),
        'Horizontal axis is the true success rate. The dot marks the selected design and rate. The vertical axis counts studies crossing the boundary.',schedules.map(k=>names[k])),
      heading('First crossing only')
      +paragraph(two?`At p = ${s.truth}, ${pct(r.chosen.first,3)} stop early and another ${pct(r.chosen.later,3)} first succeed at the final look. Expected sample size is 20 minus ten times the early probability.`:'Every trial reaches 20 observations. Sum the binomial probabilities from the final boundary through 20.')
      +paragraph(`20,000 trials · seed 48111. ${deltaText(r.mc,r.pr,r.se)} Simulated mean sample size ${fmt(r.meanN,3)}.`))
    +heading('Compare the two schedules')
    +(compare?paragraph('The two schedules can have different false-alarm rates. A fair power comparison may require calibrating thresholds to a common false-alarm target.')+paragraph(`Your reason · ${esc(notes.reason)}`)
      +table('Exact comparison',['Schedule','False alarm at 0.5','Declare at '+s.truth,'Mean n at '+s.truth],schedules.map(k=>[names[k],prob(r.nullCase[k]),prob(r.chosen[k]),fmt(k==='fixed'?20:r.chosen.expected,5)])):
      noteBox('reason','Before comparing, explain why a higher success probability alone could mislead.',2)+action('compare','Show both schedules','outline'))
    +details('Table · repeated-study probabilities',table('Evaluation grid, step 0.01',['True p',...schedules.map(k=>names[k]),'Expected n, selected'],r.curve.map(o=>[fmt(o.p,2),...schedules.map(k=>prob(o[k])),fmt(two?o.expected:20,4)])));
}
function contrastView(r,s) {
  const rows=Object.entries(aml.arms).map(([name,o],i)=>[name,o.RESP+'/'+o.n,o.CR+'/'+o.n,`Beta(${(i?r.ctrl:r.exp).join(', ')})`,pct((i?r.ctrl:r.exp)[0]/sum(i?r.ctrl:r.exp),2)]);
  const pp=x=>fmt(x*100,0);
  return controls(choice('endpoint','Day-60 endpoint',['Broad response','Strict CR']),choice('prior','Prior per arm',['Beta(1, 1)','Beta(2, 2)']),slider('margin','Margin',undefined,s.margin,' pp'))
    +table('Randomized participants · planned arm',['Planned arm','Broad','Strict','Selected posterior','Mean'],rows)
    +paragraph(`Broad response includes complete remission (CR), CR with partial hematologic recovery (CRh) and CR with incomplete hematologic recovery (CRi). Strict includes CR only. The two outcomes overlap in the same ${aml.randomized} participants. One percentage point (pp) is 0.01 on the probability scale.`)
    +metrics(['Mean difference',points(r.m),'Experimental minus control'],['Above zero',pct(r.zero,3),'Any positive difference'],['Above '+s.margin+' pp',pct(r.pr,3),'Strictly greater than margin'])
    +columns(figure('Arm-specific response rates',graph('Two arm densities on the probability scale',[curve(B.pdf(...r.exp)),curve(B.pdf(...r.ctrl))],{xlabel:x=>pct(x,0)}),
      'Horizontal axis is response probability. Each curve integrates to one. The arms have independent priors.',['Experimental','Control']),
      figure('Difference in percentage points',graph('Density of the experimental minus control probability, scaled per percentage point',[r.curve.filter(([x])=>Math.abs(x)<=.5).map(([x,y])=>[x,y/100])],
        {xmin:-.5,xmax:.5,ymax:.06,xlabel:pp,ylabel:v=>fmt(v,3),fill:[0,s.margin/100,.5],mark:s.margin/100}),
        `Vertical axis is density per pp. The middle 90% spans ${span(r.band,v=>points(v))}. Shading starts at the margin. The view shows ±50 pp. Integration uses the full range from −100 to 100 pp.`))
    +paragraph(`Two independent arm draws form one difference. With ${r.runs.toLocaleString('en-US')} pairs and seed 48112, ${deltaText(r.mc,r.pr,r.se)} The interval comes from the distribution of differences. Subtracting two marginal interval limits gives the wrong interval.`)
    +details('Audit the denominator and original sources',paragraph(`This synthetic study has a 30 June 2026 cutoff. Use randomized ADSL rows with ITTFL = Y and planned assignment TRT01P. Join on STUDYID and USUBJID to one selected ADRS flag per endpoint with ANL01FL = Y and AVALC equal to Y or N.`)
      +paragraph(`${aml.selected} selected flags, ${aml.duplicates} duplicates, ${aml.missing} missing. All ${aml.regressionMatches} participant matches agree with the Regression projection. A course-derived N is a valid flag. An absent flag would stop the calculation.`)
      +paragraph(`See the <a href="https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#columns/ADRS" rel="noreferrer">course columns ↗</a> and the <a href="https://gitbenlewis.github.io/reviews/Regression-Atlas/#aml" rel="noreferrer">Regression case ↗</a>. ${citation(['S13'])}`))
    +details('Table · densities on the difference scale',table('Difference, full range',['Difference in pp','Density per pp'],r.curve.map(([x,y])=>[pp(x),prob(y/100)])));
}
const renderers=[updateView,flagView,conflictView,capacityView,exposureView,slopeView,poolView,switchView,diagnosticsView,borrowView,trialView,contrastView];
const labData=(lab,s)=>lab.id===9?diagnostics:B[lab.method](s,aml.arms);
const related=id=>cases.filter(c=>c.steps.some(([n])=>n===id)).map(c=>link('case/'+c.id,c.title+' →')).join(' ');
const quickRoute=id=>({1:link('lab/4','Next in 15 minutes · Predict a batch →'),4:link('lab/8','Next in 15 minutes · Check the order →'),8:link('report','Finish the short route · Audit a claim →')})[id]||'';
const labAside=id=>`<div class="readmore">${quickRoute(id)}${tag('Related lessons')}${lessons.slice(id*3-3,id*3).map(l=>link('lesson/'+l.id,pad(l.id)+' · '+esc(l.title))).join('')}${tag('Investigations')}${related(id)}</div>`;
function summary(id,r,s) {
  switch(id) {
    case 1:return `Posterior Beta(${r.a}, ${r.b}), mean ${fmt(r.m,6)}, middle 90% ${span(r.band,x=>fmt(x,6))}. P(p > 0.5) ${fmt(r.tail,6)}, P(K ≥ 6) ${fmt(r.majority,6)}.`;
    case 2:return `Affected and flagged ${fmt(r.tp,3)}, unaffected and flagged ${fmt(r.fp,3)}. Affected among flags ${pct(r.posterior,3)}.`;
    case 3:return `Prior predictive P(Y ≥ 8) ${fmt(r.priorTail,7)}.${s.reveal?` Posterior Beta(${r.post.join(', ')}), mean ${fmt(r.m,5)}, interval ${span(r.band)}.`:''}`;
    case 4:return `Majority ${pct(r.maj,3)}, smallest optimal capacity ${r.optimal}, expected loss ${fmt(r.risk[r.optimal],6)}.`;
    case 5:return r.invalid?'Invalid exposure':`Gamma(${r.shape}, rate ${r.rate} ${s.unit}), forecast mean ${fmt(r.m)}, variance ${fmt(r.v)}.`;
    case 6:return `Slope ${fmt(r.m)}, variance ${fmt(r.v,6)}. At x = ${r.x}, mean and new point variances ${fmt(r.mv)} and ${fmt(r.pv)}.`;
    case 7:return `Omit ${'ABCDEF'[s.hold]} and score ${r.y}/${r.n}. Log scores (hierarchical, pooled, separate) ${r.scores.map(o=>fmt(o.log,5)).join(', ')}. Original rate estimates (raw, separate, complete, hierarchy) ${['raw','separate','pooled','m'].map(k=>fmt(r.estimates[s.hold][k],5)).join(', ')}.`;
    case 8:return `${r.bits}, observed switches ${r.observed}. ${s.conditional?'Given six':'All totals'}, predictive P(T ${r.observed===1?'≤ 1':'≥ 11'}) ${fmt(r.tail,7)}.`;
    case 9:{
      const t=r.runs[s.run];
      return `${t.algorithm} targeting Beta(5,4), chain means ${t.chains.map(o=>fmt(o.mean)).join(', ')}, R-hat ${fmt(t.rhat)}, bulk ESS ${fmt(t.essBulk,2)}, tail ESS ${fmt(t.essTail,2)}, MCSE ${fmt(t.mcse,5)}. ${t.flagged?'Withhold this run.':'No diagnostic flag.'} Calibration mean rank ${fmt(r.sbc[s.calibration].meanRank,4)}.`;
    }
    case 10:return `No borrowing ${pct(r.rates[1],3)}, selected power ${pct(r.m,3)}, mixture ${pct(r.mixture,3)}, historical weight ${pct(r.w[0],3)}. Current n = 10.`;
    case 11:return `Beta(1, 1), success if P(p > 0.5 | data) ≥ ${s.threshold}. Boundaries ${s.schedule==='both'?r.early+'/10 or ':''}${r.final}/20. At p = 0.5 false alarm ${pct(r.nullCase[s.schedule],4)}. At p = ${s.truth} declare ${pct(r.pr,4)}, mean sample ${fmt(r.expected,4)}. Simulated ${pct(r.mc,4)}, MCSE ${pct(r.se,4)}.`;
    case 12:return `Fictional study, ${s.endpoint} by day 60, planned assignment. Experimental ${aml.arms.Experimental[s.endpoint]}/${aml.arms.Experimental.n}, Control ${aml.arms.Control[s.endpoint]}/${aml.arms.Control.n}. Difference ${points(r.m)}, 90% interval ${span(r.band,v=>points(v))}, probability above ${s.margin} pp ${pct(r.pr,3)}.`;
  }
}
function recordLab(id,s,r){
  const item={id,settings:{...s},summary:summary(id,r,s)};
  snapshots[id]=item;
  if(id===11) survey=item;
}
function labView(lab) {
  const id=lab.id, s=state;
  const r=labData(lab,s), ready=!r.invalid && !(id===10 && s.transfer==='unset') && !(id===11 && !s.locked);
  if(ready) recordLab(id,s,r);
  else if(id!==11 || !survey) delete snapshots[id];
  const first=`<div class="row tools">${link('labs','← All labs')}<div>${action('copy','Copy settings link','subtle')}${action('reset','Reset','subtle')}</div></div>`
    +tag(`Lab ${pad(id)} of 12 · ${lab.title}`)
    +`<h1>${esc(lab.question)}</h1><p class="lead">${esc(lab.intro)} ${citation(lab.refs)}</p>`;
  const backstage=details('Work through the calculation',formula(lab.equation)+paragraph(esc(lab.derive))+
    paragraph('Values on screen are rounded to the digits shown. Boundaries use unrounded values. The JSON file retains full calculator precision.')+
    (ready && !(id===3&&!s.reveal)?action('numbers','Save values as JSON','outline'):''))
    +details('Reproduce the example in Python, R, Rust or Python + Rust',paragraph('The source below reproduces the documented exercise inputs. Editing a control here leaves the example files unchanged. '+link('downloads','Get the complete project →'))
      +`<example-code exercise="${id}"></example-code>`);
  return first+(problem?note('Check settings',problem,true):'')
    +`<section aria-label="Interactive calculation" class="experiment">${renderers[id-1](r,s)}</section>`
    +note('Check the assumption',esc(lab.limit))
    +columns(noteBox('lab'+id,esc(lab.reflect))+paragraph('This note stays in the tab for your '+link('report','audit report')+'.'),labAside(id),'reflect')
    +backstage+pager('lab',id,12,labs);
}
