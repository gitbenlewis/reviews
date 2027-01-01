// Control values round-trip through the fragment. Only listed choices and in-range numbers are used.
class Controls {
  html='';
  choose(key,label,items,def,buttons=false){
    const pairs=items.map(a=>Array.isArray(a)?a:[a,a]);
    const selected=pairs.find(([k])=>String(k)===state.get(key))||pairs.find(([k])=>k===def)||pairs[0];
    const body=buttons?`<fieldset><legend>${e(label)}</legend><div class="segment">${pairs.map(([k,t])=>
      `<button type="button" data-set="${key}" data-to="${e(k)}" aria-pressed="${k===selected[0]}">${e(t)}</button>`).join('')}</div></fieldset>`:
    `<label for="c-${key}">${e(label)}</label><select id="c-${key}" data-key="${key}">
    ${pairs.map(([k,t])=>`<option value="${e(k)}" ${k===selected[0]?'selected':''}>${e(t)}</option>`).join('')}</select>`;
    this.html+='<div class="control">'+body+'</div>';
    return selected[0];
  }
  range(key,label,min,max,step,def,format=labelNum){
    const raw=Number(state.get(key));
    const val=(!state.has(key)||!Number.isFinite(raw)||raw<min||raw>max)?def:
      +(min+Math.round((raw-min)/step)*step).toFixed(8);
    this.html+=`<div class="control"><label for="c-${key}">${e(label)} <output>${e(format(val))}</output></label>
      <input type="range" id="c-${key}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${val}" aria-valuetext="${e(format(val))}"></div>`;
    return val;
  }
  check(key,label,def=false){
    const checked=state.has(key)?state.get(key)==='1':def;
    this.html+=`<label class="tick"><input type="checkbox" id="c-${key}" data-key="${key}" ${checked?'checked':''}>${e(label)}</label>`;
    return checked;
  }
  hint(body){ this.html+=`<p class="hint">${e(body)}</p>`; }
  button(key,to,label) { this.html+=`<button class="primary" data-set="${key}" data-to="${to}">${e(label)}</button>`; }
}

function analysisHeading(l){
  if(l.id===14&&state.get('sample')==='voice')
    return ['Observed · Parkinsons Telemonitoring','A new speaker changes the error','On 5,875 recordings from 42 people, participant-weighted mean absolute error rises from 6.57 to 7.03 motor-score points with whole-speaker folds. Scores are interpolated.','D2','UCI · subject#, motor_UPDRS and the 16 voice measures. Original analysis in mixed.py, voice.'];
  if(l.id===14&&state.get('sample')==='growth')
    return ['Observed · ChickWeight','Growth trajectories in unseen chicks','The 578 measurements come from 50 chicks. Holding out a chick removes its full growth history, including its earliest weight.','D3','Format · weight, Time, Chick and Diet. Original analysis in mixed.py, growth.'];
  if(l.id===16&&['observed','ph','score'].includes(state.get('panel')))
    return ['Observed · NCCTG lung','Survival over recorded follow-up','In 228 records with 165 deaths, the age-adjusted hazard ratio for recorded female versus male sex was 0.60 (95% Wald interval 0.43 to 0.83). This is a full-sample association.','D4','Format · time in days, status 2 for death, age and sex. The data dictionary does not specify the clinical time origin. Original analysis in survival.R.'];
  if(l.id===16&&state.get('panel')==='vary')
    return ['Simulated · changing hazards','A constant coefficient can hide a reversal','Different effects early and late can yield a single fitted ratio that describes neither period.','D14','Schoenfeld diagnostics · cox.zph. The simulated records in survival.R are separate from the lung data.'];
  if(l.id===2&&state.get('held')==='1')
    return [l.source,'184 forecasts with fixed models','On the later dates the weekly baseline missed by 1,129.79 rentals per day on average. Ridge missed by 879.34 and least squares by 880.10.',l.primary,l.origin];
  return [l.source,l.title,l.intro,l.primary,l.origin];
}
function lab(l){
  const c=new Controls(), ex=Math.ceil(l.id/2);
  const result=experiments[l.id-1](c);
  const [source,title,intro,primary,origin]=analysisHeading(l);
  return `<nav class="crumb">${link('labs','Analyses')} <span>/</span> ${e(exercises[ex-1])}</nav>
  <section class="lab-heading"><p class="eyebrow">${e(source)}</p><h1>${e(title)}</h1>
  <p class="lead">${e(intro)}</p>${evidenceAt(primary,origin)}${l.id===1?forecastPanel():''}</section>
  <div class="workbench">
    <aside class="controls"><div class="control-head"><h2>Inputs</h2><button data-reset>Reset</button></div>
    <p>${e(l.action)}</p>${c.html}</aside>
    <div class="results" id="results">${result}
    <div class="note"><p>${e(l.read)}</p></div>${note('Limits',l.limit,'warn')}
    </div>
  </div>
  <section class="reading-end"><h2>Related methods</h2>
  <div class="further">${l.lessons.map(lessonLink).join('')}${l.id===10?penaltyLink():''}</div>
  <details><summary>Code in Python, R, Rust and Python + Rust</summary>
    <p>Extract the examples folder and open it in a terminal. Add <code>--details</code> to see intermediate values. Use <code>--explore</code> when changing inputs.</p>
    <example-code exercise="${ex}"></example-code>
    <p>${e(exerciseNotes[ex-1])} The scripts use fixed inputs, independent of your current controls. The evidence bundle contains the full analysis.</p>
    ${download('examples','Get exercises')} ${download('evidence','Get evidence')}</details>
  ${ex===8?`<details><summary>Day 118 in the fictional AML trial</summary>
    <p>In the LUMEN-301 control arm, one person dies and one is censored on day 118. Both belong to the 55 people at risk just before that day.</p>
    <p>Only the death lowers the Kaplan–Meier curve. Multiply the previous estimate by 54/55. Both exits reduce the next risk set to 53. The multiplier describes one step, while cumulative survival through day 118 is 0.915517.</p>
    <p>${link('aml/survival','Explore the separate AML case')} or <a href="https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#survival" target="_blank" rel="noopener">inspect the clinical course table</a> for overall survival by assigned arm.</p></details>`:''}
  ${citations(l.refs)}</section>${chapterNav('lab',l.id,D.labs)}`;
}
const exerciseNotes=[
 'Recompute metrics on saved bike predictions. Use the evidence scripts to refit the forecasting models.',
 'Fit the three points, compute intervals and check what changes when the third job takes two extra minutes.',
 'Refit two category encodings and score E with the pooled rare-level line.',
 'Fit grouped logistic and Poisson regressions, including the same four team exposures.',
 'Enumerate all eight errors per rule and refit ridge on a separate small curve.',
 'Fit PCR on a smaller example and audit a separate simulated no-signal screen.',
 'Use the same visits and known variance components to compare population and group predictions.',
 'Recreate the original risk sets, fit the Efron Cox model and transform a survival probability.',
 'Rebuild the nested assignments and errors for a separate compact regression.',
 'Recreate the 40 outcomes, calibration slopes and confusion counts, then inspect a subgroup report.'
];
const familyNames={seasonal:'Seven days ago',ols:'OLS',ridge:'Ridge',boost:'Boosting'};
const modelKeys=Object.keys(familyNames);
const score=(y,p)=>{
  const diff=y.map((v,i)=>p[i]-v), mu=mean(y), den=sum(y.map(v=>(v-mu)**2));
  const mse=mean(diff.map(v=>v*v));
  return {mae:mean(diff.map(Math.abs)),rmse:Math.sqrt(mse),bias:mean(diff),r2:den===0?null:1-mse*y.length/den};
};
const measures=s=>[num(s.mae,1),num(s.rmse,1),num(s.bias,1),num(s.r2,3)];
const scoreHead=['Forecast','MAE','RMSE','Signed error','R²'];
function firstForecast(c){
  const before=c.choose('time','Time of calculation',[['start','Start of day'],['end','After closing']],'start',true)==='start';
  const flags=[['calendar','Weekday and holiday'],['lag','Earlier rental totals'],['weather','Today’s recorded weather'],['casual','Casual rentals today'],['registered','Registered rentals today']];
  const chosen=flags.filter(([key,title],i)=>c.check(key,title,i===0)).map(([k])=>k);
  const leak=chosen.includes('registered')&&chosen.includes('casual');
  const future=chosen.filter(k=>!['lag','calendar'].includes(k));
  const o=D.overview;
  return metrics(['Casual',o.firstCasual],['Registered',o.firstRegistered],['Total',o.firstTotal])+
  note(!before?'A reconciliation after closing':!chosen.length?'Start with a baseline':future.length?'Future information entered the forecast':'The timing check passes',
    (leak?'331 + 654 = 985. The two counts reconstruct every total in the file. ':'The two user counts add to 985. ')+
    (!before?'This can verify the records, but the staffing decision has already passed.':future.length?'Remove all same-day counts and the observed weather.':chosen.includes('lag')?'The lag is usable on later dates. This first row needs a calendar-only fallback or a warm-up period.':'Calendar fields are available. A useful next baseline uses the same weekday one week earlier.'),before&&future.length?'warn':'')+
    grid(['Selected input','Available at opening','When known'],flags.filter(([key])=>chosen.includes(key)).map(([k,t])=>[t,k==='calendar'?'Yes':k==='lag'?'After warm-up':'No',k==='calendar'?'In advance':k==='lag'?'After earlier days':'At closing']),'Field availability')+
    '<p>Across '+o.days+' daily records, the number of exceptions to casual + registered = total is zero.</p>'+link('lab/2','Compare fair forecasts →','primary');
}
function forecast(c){
  const final=state.get('held')==='1';
  if(final)markAssessment();
  const period=final?'final':'development';
  const family=c.choose('family','Forecast',Object.entries(familyNames),'ridge');
  const all=D.bike.filter(r=>r.split===period);
  let spec=D.selection.selected[family],candidate;
  if(!final){
    const extra=family==='seasonal'?0:c.choose('lags','Calendar and lags',[[0,'Calendar only'],[1,'Add seven days ago'],[2,'Add seven days ago and yesterday']],spec[1]);
    const param=family==='ridge'?c.choose('param','Ridge alpha',[1,100,1000],1,true):
      family==='boost'?c.choose('depth','Tree depth',[1,2,3],1,true):0;
    spec=[family,extra,param];
  }
  const ci=D.selection.candidates.findIndex(v=>v.spec.every((q,i)=>q===spec[i]));
  candidate=D.selection.candidates[ci];
  const win=final?0:c.choose('window','Validation window',[[1,'5 Oct 2011 – 2 Jan 2012'],[2,'3 Jan – 1 Apr 2012'],[3,'2 Apr – 30 Jun 2012'],[0,'All development dates']],1);
  const data=all.map((r,i)=>({...r,p:final?r[family]:D.practice[ci][i]})).filter(r=>!win||+r.fold===win);
  const field=c.choose('plot','Vertical axis',[['values','Rentals'],['residual','Residuals']],'values',true);
  const day=c.range('day','Inspect date',1,data.length,1,1,k=>data[k-1].date);
  c.hint(final?'The final period uses the frozen choices. Revisions informed by these dates require fresh assessment data.':'Use only the development windows when deciding on a model. The final choice is already locked by mean absolute error.');
  c.button('held',final?0:1,final?'Development windows':'Final period →');
  const y=data.map(r=>r.actual),p=data.map(r=>r.p),s=score(y,p), selected=data[day-1],base=data.map(r=>r.seasonal);
  const rows=data.map(r=>[r.date,r.through,r.actual,r.lag1,r.seasonal,num(r.p),num(r.p-r.actual)]);
  const m=familyNames[family];
  const ref=family==='seasonal'?[]:[series('Seven days ago',base.map((v,i)=>field==='values'?v:y[i]-v),{color:palette(2),width:1.8,dash:'5 5'})];
  const lines=field==='values'?[series('Observed',y,{width:2.4}),series(m,p,{width:2.5}),...ref]:[series(m,y.map((v,i)=>v-p[i]),{width:2.3}),...ref];
  const interval=D.forecast.intervals[family];
  const practice=state.get('revised')==='1'?note('Exploratory change','A development setting changed after the final period was visible. The archived model choice is fixed. Any new choice needs another assessment period.','warn'):'';
  return `${practice}<p class="eyebrow">${final?'Final assessment · locked':'Development'} · ${data.length} days</p>
    ${metrics(['MAE · rentals',num(s.mae,1)],['RMSE · rentals',num(s.rmse,1)],['Signed error',num(s.bias,1)],['R²',num(s.r2,3)])}
    ${plot({title:data[0].date+' to '+data.at(-1).date,unit:'Rentals',axis:'Day in this window',series:lines,x:seq(data.length).map(i=>i+1),cursor:day,zero:true,caption:field==='values'?'The vertical marker locates the selected date.':'Residual = observed minus forecast. A positive value indicates underprediction.'})}
    <h3>${selected.date} · model trained through ${selected.through}</h3>
    ${metrics(['Observed',selected.actual],['Forecast',num(selected.p)],['Seven days ago',selected.seasonal],['Forecast − actual',num(selected.p-selected.actual)])}
    <p>Yesterday’s total was ${selected.lag1}. ${family==='seasonal'?'The baseline uses only the same weekday last week.':'This model uses the calendar'+['',' and the seven-day lag',' and both available lags'][spec[1]]+'.'} ${family==='ridge'?'Alpha = '+spec[2]+'.':family==='boost'?'Depth = '+spec[2]+', 80 stages, learning rate 0.05.':''}</p>
    ${foldTable(['Date','Fit through','Observed','Yesterday','Lag 7','Prediction','Signed error'],rows,'Inspect every forecast in this window')}
    ${!final?grid(['MAE in rentals','Window 1','Window 2','Window 3'],[['Training',...candidate.train.map(v=>num(v,1))],['Validation',...candidate.windows.map(v=>num(v,1))]],'Expanding windows'):
      interval?note('Change from the baseline',num(interval.change,1)+' rentals in MAE. A descriptive 95% interval from 2,000 paired seven-day moving-block resamples runs from '+num(interval.bounds[0],1)+' to '+num(interval.bounds[1],1)+'. It conditions on the fits and can miss long-term shifts.') :''}
    <h3>${final?'Final dates':'All three windows'} · locked configurations</h3>
    ${grid(scoreHead,modelKeys.map(k=>[familyNames[k],...measures(D.forecast.scores[period][k])]),'Locked comparison')}
    <p>The calendar uses elapsed days, weekday indicators relative to Sunday, a holiday flag and annual sine and cosine. Scale on training rows. R² compares squared errors with using the evaluated sample’s mean. A negative value is possible.</p>
    <p>${final?'All parameters were frozen through 30 June 2012. Yesterday’s observed count updates the inputs. This is a sequence of one-day forecasts.':'Ridge with both lags and alpha 1 won on development MAE. The table uses the best settings per family across all windows. Tuning on those dates makes their reported errors optimistic.'}</p>`;
}

function fitLine(c){
  const y3=c.range('y','Third response',1,8,.5,5);
  const y=[2,2,y3], x=[1,2,3];
  const b=(y3-2)/2, a=mean(y)-b*2;
  const slope=c.range('slope','Slope',-1,4,.05,1);
  const intercept=c.range('intercept','Intercept',-5,6,.05,1);
  c.button('fit','1','Find least squares fit');
  const duplicate=c.check('duplicate','Include 2x as another predictor');
  const fitted=state.get('fit')==='1', usedB=fitted?b:slope,usedA=fitted?a:intercept;
  const p=x.map(v=>usedA+v*usedB), optimum=x.map(v=>a+v*b), r=y.map((v,i)=>v-p[i]);
  const rss=sum(r.map(v=>v*v)),best=sum(y.map((v,i)=>(v-optimum[i])**2)),base=sum(y.map(v=>(v-mean(y))**2));
  return metrics(['Intercept',num(usedA,3)],['Slope',num(usedB,3)],['Residual SS',num(rss,3)],['Mean-only SS',num(base,3)])+
    plot({title:'Move the line',x,axis:'Hundreds of pages x',unit:'Minutes',drag:true,
      xlim:[.75,3.25],ylim:[Math.min(0,...p)-.5,Math.max(7,...p,y3)+.5],
      residuals:y.map((v,i)=>[v,p[i]]),
      series:[series('Your line',p,{dots:true}),series('Observed',y,{kind:'dot',r:6}),series('Mean only',y.map(()=>mean(y)))],
      caption:'Drag inside the plot to move the intercept. Use the slope and intercept sliders with arrow keys for finer control. Vertical segments show residuals.'})+
    grid(['x','Observed','Fitted','Residual','Squared'],x.map((v,i)=>[v,y[i],p[i],r[i],r[i]**2]),'Residual calculations')+
    note(Math.abs(rss-best)<1e-8?'Minimum reached':'There is room to improve',
      'The minimum sum of squares is '+num(best,3)+'. Here Σr = '+num(sum(r),3)+' and Σxr = '+num(sum(r.map((v,i)=>v*x[i])),3)+'. The optimal slope equals (y₃ − y₁)/2 and the intercept is ȳ − 2 × slope.')+
    workedEquations({title:'Find the minimum for the current observations',steps:[
      {label:'Remove the intercept',lines:['ȳ = (2 + 2 + '+y3+')/3 ≈ '+num(mean(y),4),'a = ȳ − 2b','Σ(xᵢ − 2)² = 1 + 0 + 1 = 2'],
        note:'The intercept derivative vanishes when the line goes through the two means. The remaining loss depends on the combined slope b.'},
      {label:'Set the slope derivative to zero',lines:['RSS′ = 4b − 2('+y3+' − 2)','b̂ = ('+y3+' − 2)/2 = '+labelNum(b),'â = ȳ − 2b̂ ≈ '+num(a,4)],
        note:'The positive second derivative is 4. With the extra column 2x, b represents the sum of the first slope and twice the second.'},
      {label:'Account for the excess error',lines:['RSS − min RSS = 2(b − b̂)²','+ 3(a + 2b − ȳ)²',
        '≈ '+num(2*(usedB-b)**2,4)+' + '+num(3*(usedA+2*usedB-mean(y))**2,4)+' ≈ '+num(rss-best,4)],
        note:'The terms measure the slope error and the error at the mean input. The minimum RSS is '+num(best,4)+'.'}
    ]})+
    (duplicate?note('Rank 2 with 3 columns','The slopes '+num(b,3)+' and 0 on x and 2x give the same fitted values as 0 and '+num(b/2,3)+'. Only their combined slope is identified.','warn'):
      '<p>With distinct x values, the two-column design has rank two. The fitted response is the projection of y onto the space spanned by a constant and x.</p>');
}

function movedPoint(X,Y){
  const d=D.diagnostics.examples.ordinary, x=[...d.x,X],y=[...d.y,Y];
  const n=x.length, mx=mean(x),my=mean(y),dx=x.map(v=>v-mx);
  const xx=sum(dx.map(v=>v*v)), b=sum(dx.map((v,i)=>v*y[i]))/xx,a=my-b*mx;
  const fit=x.map(v=>a+b*v),residual=y.map((v,i)=>v-fit[i]);
  const leverage=dx.map(v=>1/n+v*v/xx),s2=sum(residual.map(v=>v*v))/(n-2);
  const cook=leverage.map((v,i)=>residual[i]**2*v/(2*s2*(1-v)**2));
  const hc3=Math.sqrt(sum(residual.map((v,i)=>(v*dx[i]/(xx*(1-leverage[i])))**2)));
  const center=a+5*b, h=1/n+(5-mx)**2/xx, half=v=>2.2621571628540993*Math.sqrt(s2*v);
  return {x,y,fit,coef:[a,b],residual,leverage,cook,se:[null,Math.sqrt(s2/xx)],hc3:[null,hc3],
    theoretical:D.diagnostics.examples.unusual.theoretical,
    atFive:[center,Math.sqrt(h*s2),center-half(h),center+half(h),center-half(1+h),center+half(1+h)]};
}
function diagnose(c){
  const type=c.choose('case','Sample',[['ordinary','Original ten jobs'],['unusual','Move an extra point'],['fan','Changing spread'],['curve','Missing curvature']],'unusual');
  const q=type==='unusual'?movedPoint(c.range('px','Extra point · x',1,20,1,16),c.range('py','Extra point · minutes',0,45,1,5)):D.diagnostics.examples[type];
  const view=c.choose('view','Diagnostic',[['fit','Fitted line'],['res','Residuals vs fitted'],['qq','Normal quantiles'],['lev','Leverage'],['cook','Cook’s distance']],'fit');
  const worst=q.cook.indexOf(Math.max(...q.cook)),h=q.atFive;
  const order=seq(q.x.length).sort((i,j)=>q.x[i]-q.x[j]);
  const options={
    fit:{title:'Least squares fit',unit:'Minutes',axis:'Job size x',x:order.map(i=>q.x[i]),series:[series('Fitted',order.map(i=>q.fit[i])),series('Observed',q.y,{kind:'dot',x:q.x,r:5})]},
    res:{title:'Residuals versus fitted',unit:'Residual minutes',axis:'Fitted minutes',x:q.fit,zero:true,series:[series('Residual',q.residual,{kind:'dot'})]},
    qq:{title:'Normal quantile plot',unit:'Ordered residual',axis:'Normal quantile',x:q.theoretical,series:[series('Residual',q.residual.slice().sort((a,b)=>a-b),{kind:'dot'})]},
    lev:{title:'Design leverage',unit:'Hat diagonal',axis:'Job',kind:'bar',labels:q.x.map((_,i)=>''+(i+1)),series:[series('Leverage',q.leverage)]},
    cook:{title:'Influence on the fitted line',unit:'Cook’s D',axis:'Job',kind:'bar',labels:q.x.map((_,i)=>''+(i+1)),series:[series('Cook’s D',q.cook)]}
  };
  return metrics(['Slope',num(q.coef[1],3)],['Usual SE',num(q.se[1],3)],['HC3 SE',num(q.hc3[1],3)],['Max Cook’s D',num(q.cook[worst],3)])+
    plot(options[view])+
    note('Inspect job '+(worst+1),'Its leverage is '+num(q.leverage[worst],3)+' and its residual is '+num(q.residual[worst],2)+' minutes. The original ten-job slope is '+num(D.diagnostics.examples.ordinary.coef[1],3)+'. Inspect the data source before making exclusions.')+
    grid(['At x = 5','Estimate','95% lower','95% upper'],[['Mean',h[0],h[2],h[3]],['New job',h[0],h[4],h[5]]],'Textbook intervals in minutes')+
    '<p>Textbook intervals use a Student t reference with '+(q.x.length-2)+' residual degrees of freedom. Their nominal coverage relies on independent, equal-variance Gaussian errors and a correct line. The fan and bend intentionally challenge these requirements.</p>'+
    foldTable(['Job','x','y','Fitted','Residual','Leverage','Cook’s D'],q.x.map((x,i)=>[i+1,x,q.y[i],q.fit[i],q.residual[i],q.leverage[i],q.cook[i]]),'See all job diagnostics')+
    intervalStudy(c);
}
function intervalStudy(c){
  const z=D.evaluation.intervals;
  const shifted=c.choose('shift','Interval experiment',[[0,'Original mix'],[1,'Shifted mix']],0,true);
  const a=z.sets[shifted];
  return `<details><summary>Coverage for new responses</summary><p>In ${z.draws} independent straight-line fits at x = 0, the nominal 95% mean interval covered the mean ${pct(z.meanCoverage)} of the time but included a fresh response only ${pct(z.wrongCoverage)} of the time. The individual interval covered ${pct(z.predCoverage)}. Mean widths were ${num(z.meanWidth)} and ${num(z.predWidth)}.</p>
    <p>In a separate split conformal experiment, fit on 200 rows, take the 90th smallest absolute error among 99 calibration rows and add and subtract that radius. The target is 90% marginal coverage under exchangeability. A single fitted interval can miss the target, especially within groups.</p>
    ${metrics(['All '+a.n,pct(a.coverage)],['Quiet · '+(a.n-a.high),pct(a.quiet)],['Noisy · '+a.high,pct(a.noisy)],['Width',num(a.width)])}
    <p>Each test case has a ${pct(a.rate,0)} chance of high noise. Training and calibration use a 20% chance. Changing who arrives can break the coverage guarantee. Use the interval experiment switch to compare.</p></details>`;
}
function relevel(c){
  const ref=c.choose('ref','Reference group',['A','B'],'A',true);
  const center=c.range('center','Origin of x',0,4,1,0);
  const x=c.range('x','Compare at x',0,4,.5,1);
  const interaction=c.check('product','Include the interaction',true);
  const f=ref==='A'?1:-1;
  const a=v=>interaction?2+3*v:1.25+3.5*v;
  const b=v=>interaction?4+4*v:4.75+3.5*v;
  const base=ref==='A'?a:b, compare=ref==='A'?b:a;
  const xs=[0,1,2,3,4],coef=[base(center),base(1)-base(0),compare(center)-base(center),interaction?f:0];
  return metrics(['A at x = '+x,num(a(x))],['B at x = '+x,num(b(x))],['B − A',num(b(x)-a(x))])+
    plot({title:'Group-specific fitted means',unit:'Minutes',axis:'Job size x',x:xs,cursor:x,series:[series('A',xs.map(a)),series('B',xs.map(b)),
      series('Original A',[2,5,8,11],{kind:'dot',x:xs.slice(0,4),color:palette(0),symbol:0}),
      series('Original B',[4,8,12,16],{kind:'dot',x:xs.slice(0,4),color:palette(1),symbol:1})],caption:'An illustrative fit to four observations in each group. Values beyond x = 3 extrapolate the fitted lines.'})+
    grid(['Term','Coefficient'],['Intercept','Centered x','Indicator for '+(ref==='A'?'B':'A'),'Product'].map((v,i)=>[v,i===3&&!interaction?'Omitted':coef[i]]),'Reference-coded terms')+
    note(interaction?'The group difference varies with x':'Parallel lines hide the interaction', 'The indicator compares the other group with '+ref+' at x = '+center+'. Centering changes the group coefficient only when slopes differ. Swapping the reference changes its sign. Compare the same B − A contrast at the same x. The simpler model averages across the four training sizes.');
}
function encoding(c){
  const threshold=c.choose('min','Minimum count to retain a level',[1,2,3,4],3,true);
  const level=c.choose('level','New row’s category',['A','B','C','D','E'],'E',true);
  const missing=c.check('missing','Measurement x is missing');
  const tr=D.categories.filter(a=>a.split==='train');
  const freq={};
  for(const z of tr) freq[z.level]=(freq[z.level]||0)+1;
  const rare=Object.keys(freq).filter(k=>freq[k]<threshold);
  const mapped=(freq[level]||0)>=threshold?level:rare.length?'Other':null;
  const ordered=tr.map(r=>r.x).sort((a,b)=>a-b);
  const median=(ordered[4]+ordered[5])/2,x=missing?median:3;
  const mu=mean(ordered),sd=Math.sqrt(mean(ordered.map(v=>(v-mu)**2)));
  const values={A:2+3*x,B:4+4*x,Other:3+2*x};
  const valid=Object.hasOwn(values,mapped);
  return metrics(['Training median',num(median,1)],['x used',num(x,1)],['Standardized x',num((x-mu)/sd,3)])+
    grid(['Level','Training rows','Encoded as'],Object.entries(freq).map(([k,f])=>[k,f,rare.includes(k)?'Other':k]),'Training vocabulary')+
    note(mapped?'Input '+level+' → '+mapped:'No learned fallback',
      !mapped?'E is absent from training and there is no pooled group. Decline to score until a fallback is specified.':
      valid?'With A as the reference, B = '+Number(mapped==='B')+' and pooled indicator = '+Number(mapped==='Other')+'. The fitted group line gives '+num(values[mapped])+' minutes at x = '+x+'.':
      'A single observation cannot identify an intercept and a slope for this level. Pool rare training levels or restrict the interaction.',valid?'':'warn')+
    '<p>The training lines are A = 2 + 3x and B = 4 + 4x. Pooling C and D gives Other = 3 + 2x, based on just two records. A threshold of 1 leaves two singleton lines unidentified. Only the supported contrasts are shown.</p>'+
    (missing?note('Imputation is an assumption','Set the missing value to the training median. There are no missing x values in training, so the effect of a missingness indicator is unidentifiable.','warn'):'')+
    foldTable(['Split','Level','x','Observed'],D.categories.map(d=>[d.split,d.level,d.x,d.y]),'Inspect the category table');
}
function inverseLink(c){
  const z=D.links.links,keys={logit:'Logit',probit:'Probit',cloglog:'Complementary log-log'};
  const type=c.choose('link','Link function',Object.entries(keys),'logit');
  const eta=c.range('eta','Linear predictor η',-4,4,.125,0), i=Math.round((eta+4)*8);
  const p=z[type][i],odds=p/(1-p);
  const p0=c.choose('base','Starting probability for doubled odds',[[.1,'10%'],[.5,'50%']],.1,true);
  const formula={logit:'p = 1 / (1 + exp(−η))',probit:'p = Φ(η)',cloglog:'p = 1 − exp(−exp(η))'};
  return metrics(['η',num(eta,3)],['Probability',p===1?'≈ 1':num(p,5)],['Odds',p===1?'Beyond precision':num(odds,3)])+
    plot({title:'Same score, different tails',unit:'Probability',axis:'Linear predictor η',x:z.eta,ylim:[0,1],cursor:eta,series:Object.entries(keys).map(([k,v])=>series(v,z[k],{width:type===k?5:2}))})+
    '<div class="formula">'+e(formula[type])+'</div>'+
    note('Double the odds under a logit link','Start at '+pct(p0,0)+'. Add log(2) to log odds. The new probability is 2p / (1 + p) = '+pct(2*p0/(1+p0),2)+'. This same multiplier has a different effect at another starting probability.')+
    '<p>Φ is the standard normal cumulative distribution function. Very large positive scores under the complementary log-log link can round to a displayed probability of one.</p>';
}
function exposure(c){
  const x=c.choose('team','Team',[[0,'A'],[1,'B']],0,true), t=c.range('exposure','Team-weeks',0,40,1,10);
  const z=D.links,rate=Math.exp(z.coef[0]+x*z.coef[1]);
  const pearson=sum(z.expected.map((v,i)=>(z.counts[i]-v)**2/v));
  return (t>0?metrics(['Rate per week',num(rate)],['Expected calls',num(t*rate)],['log exposure',num(Math.log(t),3)]):
    note('No rate score','At zero exposure the log offset is undefined. Check the observation window and any calls recorded outside it. Do not invent a tiny positive duration.','warn'))+
    plot({kind:'bar',title:'Poisson fit on four observations',unit:'Calls',axis:'Team and weeks of observation',labels:['A · 10','B · 10','A · 20','B · 20'],series:[series('Observed',z.counts),series('Expected',z.expected)]})+
    '<div class="formula">log μ = log(weeks) + log(0.5) + x log(2)</div>'+
    grid(['Team','Weeks','Count','Observed rate','Fitted rate','Residual'],z.exposure.map((t,i)=>[i%2?'B':'A',t,z.counts[i],z.counts[i]/t,z.expected[i]/t,z.counts[i]-z.expected[i]]),'Rate residuals')+
    metrics(['Rate ratio',num(Math.exp(z.coef[1]))],['Mean deviance',num(z.deviance/z.counts.length,3)],['Pearson / df',num(pearson/2,3)])+
    '<p>Team A contributes 15 calls in 30 weeks. Team B contributes 30 in 30. Their fitted rate ratio is two. This tiny fit has two residual degrees of freedom. It cannot establish stable dispersion. The count deviance uses a zero contribution for the y log(y/μ) term at y = 0.</p>';
}

function biasVariance(c){
  const s=D.simulation;
  const view=c.choose('display','Experiment',[['fit','Repeated fits'],['exact','Four possible fits'],['point','Error at one input'],['curve','Learning curves'],['flex','Degree and error'],['coverage','Prediction intervals']],'fit');
  if(view==='exact'){
    const pick=c.choose('rule','Rule',[[0,'Always 8'],[1,'Moderate spread'],[2,'Unstable but unbiased']],1);
    const r=s.exact[pick];
    return metrics(['Squared bias',r.bias2],['Variance',r.variance],['Noise',r.noise],['Expected MSE',r.mse])+
      plot({title:'The same input in four training worlds',unit:'Predicted outcome',labels:['Fit 1','Fit 2','Fit 3','Fit 4'],kind:'bar',series:[series('Prediction',r.values),series('True mean',[10,10,10,10])]})+
      '<p>A new response is equally likely to be 8 or 12. Its mean is 10. Each training world is equally likely and independent of the new response. Use divisor four for the variance of these four possibilities.</p>'+
      grid(['Fit','Prediction','Error² if 8','Error² if 12','Average'],r.values.map((v,i)=>[i+1,v,(v-8)**2,(v-12)**2,((v-8)**2+(v-12)**2)/2]),'Eight equally likely squared errors')+
      note('Average all eight cells','The fitted mean is '+mean(r.values)+'. Squared bias '+r.bias2+' + variance '+r.variance+' + noise 4 = '+r.mse+'. Being right on average can still carry high prediction error.');
  }
  if(view==='coverage')return intervalStudy(c).replace('<details>','<details open>');
  const n=c.choose('n','Training observations',[20,40,80,160],20,true);
  const sd=c.choose('sd','Noise standard deviation',[.25,.8],.8,true);
  const degree=c.choose('degree','Polynomial degree',[1,3,6,12],3,true);
  const t=s.trials.find(v=>v.n===n&&v.sd===sd&&v.degree===degree);
  const draw=view==='fit'?c.range('draw','Highlight training draw',1,9,1,1):1;
  const cursor=view==='point'?c.range('cursor','Grid point',0,40,1,20,i=>num(s.grid[i])):null;
  const rows=s.trials.filter(v=>v.sd===sd&&(view==='curve'?v.degree===degree:v.n===n));
  let art='';
  if(view==='fit'){
    const lines=[series('True mean',s.truth,{dash:'8 4',color:palette(1)}),series('Average of 320',t.fitted,{dash:'',width:4,color:palette(0)})];
    if(draw===1)lines.push(series('First sample',t.y,{x:t.x,kind:'dot',color:'#a43612',r:3.2,symbol:0}));
    lines.push(...t.curves.map((v,i)=>series('Draw '+(i+1),v,{color:palette(2),width:draw===i+1?3:1.4,opacity:draw===i+1?1:.24,silent:draw!==i+1,dash:''})));
    art=plot({title:'Fitted curves across samples',unit:'Response',x:s.grid,axis:'Input x',series:lines,caption:'Faint curves are other fits. Draw 1 includes the actual training points. All fits use the same input spacing within a sample size.'});
  } else if(view==='point'){
    art=plot({title:'Pointwise decomposition',unit:'Squared units',x:s.grid,cursor:s.grid[cursor],zero:true,axis:'Input x',series:[series('Squared bias',t.pointBias),series('Variance',t.pointVar),series('Noise',s.grid.map(()=>t.noise))]})+
      metrics(['x',num(s.grid[cursor])],['Bias² here',num(t.pointBias[cursor],4)],['Variance here',num(t.pointVar[cursor],4)],['Total here',num(t.pointBias[cursor]+t.pointVar[cursor]+t.noise,4)]);
  } else {
    const learning=view==='curve';
    art=plot({title:learning?'More observations':'More flexibility',unit:'MSE',zero:true,axis:learning?'Training observations':'Polynomial degree',
      x:rows.map(v=>learning?v.n:v.degree),series:[series('Training',rows.map(v=>v.train),{dots:true}),series('Fresh responses',rows.map(v=>v.measured),{dots:true})],cursor:learning?n:degree});
  }
  return metrics(['Training MSE',num(t.train,3)],['Fresh MSE',num(t.measured,3)],['Simulation SE',num(t.se,4)])+
    art+'<h3>Across the common input grid</h3>'+
    metrics(['Bias²',num(t.bias2,4)],['Variance',num(t.variance,4)],['Noise',num(t.noise,4)],['Sum',num(t.expected,4)])+
    '<p>The true mean is sin(3x) + 0.4x². Each of 320 independent training samples produces a fit. At each of 41 inputs we evaluate against 40 fresh responses per fit. The simulation SE describes variation in the direct error average across training draws.</p>'+
    note('Compare like with like','Keep noise at 0.8 and sample size at 20. Degrees 3 and 12 use the same responses. The more flexible curve fits training data better but usually wanders farther from the known mean in this experiment.')+
    foldTable(['n','Degree','Training','Bias²','Variance','Noise','Sum','Fresh MSE','SE'],s.trials.filter(v=>v.sd===sd).map(v=>[v.n,v.degree,v.train,v.bias2,v.variance,v.noise,v.expected,v.measured,v.se]),'All sizes and degrees for this noise level');
}
function pathMinimum(path,row){
  const m=D.features.moments.find(g=>g.rho===path.rho);
  const {coef:b,lam}=row, l1=lam*path.mix, l2=lam*(1-path.mix);
  const product=m.gram.map(g=>sum(g.map((v,i)=>v*b[i])));
  const scores=m.xy.map((z,i)=>z-(product[i]-m.gram[i][i]*b[i]));
  const soft=t=>Math.sign(t)*Math.max(0,Math.abs(t)-l1);
  const score=scores[0], shrunk=soft(score);
  const gap=Math.max(...scores.map((t,i)=>Math.abs(soft(t)/(m.gram[i][i]+l2)-b[i])));
  const square=sum(b.map(v=>v*v)), absolute=sum(b.map(Math.abs));
  const error=(m.yy+sum(b.map((v,i)=>v*(product[i]-2*m.xy[i]))))/2;
  const a=l1*absolute, c=l2*square/2;
  return {title:'Reconstruct the full fit at λ = '+lam,steps:[
    {label:'Center all '+m.n+' rows',lines:['u = y − ȳ,     ȳ ≈ '+num(m.intercept,5),
      'G = XᵀX/n,     z = Xᵀu/n','uᵀu/n ≈ '+num(m.yy,5)+',     z₁ ≈ '+num(m.xy[0],5)],
    note:'X contains six standardized predictors. These full-sample products and coefficients are in features.json. Each fold uses a separate fit and scaler.'},
    {label:'Minimize over the first slope',lines:[
      't = z₁ − (G₁₂b₂ + … + G₁₆b₆)','t ≈ '+num(score,5),
      'Q(v) = (1 + '+labelNum(l2)+')v²/2 − tv','+ '+labelNum(l1)+'|v| + constant',
      'b₁ ≈ '+num(shrunk,5)+' / '+labelNum(1+l2)+' ≈ '+num(shrunk/(1+l2),5)],
    note:'Hold the other five slopes fixed and set b₁ = v. Soft threshold t by λα = '+labelNum(l1)+', then divide by G₁₁ + λ(1 − α). Each diagonal entry of G is one.'},
    {label:'Check all six slopes',lines:[
      'S(t) = sign(t) max(|t| − λα, 0)','bⱼ = S(tⱼ) / [Gⱼⱼ + λ(1 − α)]',
      'Largest update ≈ '+gap.toExponential(2)],
    note:'Recompute each partial score with that column omitted from the sum. At the convex minimum every coordinate update leaves its slope unchanged, including zero slopes with |tⱼ| ≤ λα. The discrepancy uses unrounded fits.'},
    {label:'Evaluate the full objective',lines:['RSS/(2n) = (uᵀu/n − 2zᵀb + bᵀGb)/2',
      'L1 ≈ '+num(a,5)+',     L2 ≈ '+num(c,5),'Q ≈ '+num(error,5)+' + '+num(a+c,5),
      '≈ '+num(error+a+c,5)],
    note:'L1 = λαΣ|bⱼ| and L2 = λ(1 − α)Σbⱼ²/2. The loss plot averages unpenalized MSE across five refits. Its training value cannot be substituted into this calculation.'}
  ]};
}

function penalty(c){
  const mix=c.choose('mix','Model',[[0,'Ridge'],[.5,'Elastic net'],[1,'Lasso']],.5,true);
  const rho=c.choose('rho','Predictors 1 and 2',[[.1,'Weak correlation'],[.98,'Strong correlation']],.98,true);
  const p=D.features.paths.find(v=>v.mix===mix&&v.rho===rho);
  const rule=c.choose('rule','Selection rule',[['manual','Move λ'],['min','Minimum loss'],['one','One SE']],'manual',true);
  const index=rule==='manual'?c.range('lambda','Penalty λ',0,p.rows.length-1,1,2,i=>p.rows[i].lam):p.rows.findIndex(v=>v.lam===(rule==='min'?p.best:p.one));
  const r=p.rows[index];
  const view=c.choose('path','Vertical axis',[['coef','Coefficients'],['error','Loss'],['freq','Selection frequency'],['df','Effective complexity']],'coef');
  const rows=p.rows, labs=rows.map(q=>String(q.lam)),active=r.coef.filter(v=>Math.abs(v)>1e-7).length;
  const traces=k=>seq(6).map(i=>series('x'+(i+1),rows.map(q=>q[k][i]),{dots:true}));
  const z={coef:['Coefficient paths','Slope',traces('coef')],error:['Five-fold tuning','MSE',[series('Training',rows.map(q=>q.train)),series('Validation',rows.map(q=>q.mse))]],
    freq:['Entered across folds','Fraction',traces('active')],df:['Local smoother trace','Effective df',[series('Including intercept',rows.map(q=>q.df))]]}[view];
  return metrics(['λ',r.lam],['Validation MSE',num(r.mse,4)],['Nonzero slopes',active],['Local df',num(r.df)])+
    plot({title:z[0],unit:z[1],axis:'λ · ordered candidates',labels:labs,series:z[2],cursor:index,zero:true})+
    grid(['Term','Slope on standardized x','Nonzero in training folds'],r.coef.map((v,i)=>['x'+(i+1),num(v,5),Math.round(r.active[i]*5)+' / 5']),'Coefficients and support')+
    note('Minimum λ choice '+p.best+' · one-SE choice '+p.one,'The first two predictors have sample correlation '+num(p.corr,3)+'. The minimum uses the smallest mean validation loss. One SE takes the largest λ within the SE estimated at that minimum. Compare active sets and predictions.')+
    '<div class="formula">RSS/(2n) + λ[(1−α)‖β‖²/2 + α‖β‖₁]</div><p>Here α = '+mix+'. Center and scale in each training fold and leave the intercept alone. '+
    (mix?'In scikit-learn use ElasticNet alpha = '+r.lam+' and l1_ratio = '+mix+'.':'In scikit-learn use Ridge alpha = nλ. This is '+num(80*r.lam,3)+' in an 80-row training fold and '+num(100*r.lam,3)+' for all 100 rows.')+
    ' Coefficients use the full demonstration fit. Local degrees of freedom sum one for the intercept and s² / [s² + nλ(1−α)] per active singular value s. We count slopes above 10⁻⁷ in magnitude.</p>'+
    workedEquations(pathMinimum(p,r))+
    foldTable(['λ','Training MSE','Validation MSE','Estimated SE','Effective df'],rows.map(q=>[q.lam,q.train,q.mse,q.se,q.df]),'All tuning candidates');
}
function componentFit(sample){
  const m=D.features.componentMoments.find(t=>t.axis===sample.axis);
  const g=m.gram.map((row,i)=>row[i]);
  const ols=m.xy.map((v,i)=>v/g[i]);
  const b=m.xy.map((v,i)=>v/(g[i]+1));
  const penalty=sum(b.map(v=>v*v)),total=m.yy-sum(b.map((v,i)=>v*m.xy[i]));
  const errors=sample.x.map(([x,z],i)=>sample.truth[i]-m.intercept-b[0]*x-b[1]*z);
  const sse=sum(errors.map(v=>v*v));
  return workedEquations({title:'Ridge and PCR on the same two directions',steps:[
    {label:'Fit both ridge slopes',lines:[
      'J = ‖u − Xb‖² + b₁² + b₂²',
      'b₁ ≈ '+num(m.xy[0],5)+' / 2001 ≈ '+num(b[0],5),
      'b₂ ≈ '+num(m.xy[1],5)+' / 13.8 ≈ '+num(b[1],5)],
    note:'Subtract the training mean '+num(m.intercept,5)+' to obtain u. The columns are orthogonal. Setting each derivative to zero divides the cross-product by the squared column length plus one.'},
    {label:'Keep the test outcomes separate',lines:[
      'J ≈ '+num(total-penalty,5)+' + '+num(penalty,5)+' ≈ '+num(total,5),
      'Test SSE ≈ '+num(sse,5),
      'RMSE ≈ √('+num(sse,5)+'/80) ≈ '+num(Math.sqrt(sse/80),3)],
    note:'The first sum combines training RSS and the ridge penalty. The test sum uses only squared prediction errors. For the point-by-point comparison select Ridge above.'},
    {label:'Change the number of PCR scores',lines:[
      'PCR slopes ≈ ('+num(ols[0],5)+', '+num(sample.k===1?0:ols[1],5)+')',
      'PCR test MSE ≈ '+num(sample.pcrMSE,5),
      'PCR test RMSE ≈ '+num(Math.sqrt(sample.pcrMSE),3)],
    note:sample.k===1?'The first score keeps the wide direction. PCR removes the narrow slope entirely, whereas ridge retains 12.8/13.8 of its ordinary value.':'Both scores recover the ordinary slopes in the original coordinates. PCR keeps both without shrinkage. The ridge fit is independent of the PCR component control.'}
  ]});
}

function components(c){
  const axis=c.choose('axis','Signal location',[[1,'Narrow axis'],[0,'Wide axis']],1,true);
  const k=c.choose('k','Components',[1,2],1,true);
  const a=D.features.components.find(t=>t.axis===axis&&t.k===k);
  const view=c.choose('method','Show predictions for',[['pcr','PCR'],['pls','PLS'],['ols','Original features'],['screen','Screen one'],['ridge','Ridge']], 'pcr');
  const keys={pcr:'PCR',pls:'PLS',ols:'OLS',screen:'Screen one',ridge:'Ridge'};
  const limits=[Math.min(...a.truth,...a[view]),Math.max(...a.truth,...a[view])];
  return metrics(['PCR variance retained',pct(a.explained,2)],['PCR RMSE',num(Math.sqrt(a.pcrMSE),3)],['PLS RMSE',num(Math.sqrt(a.plsMSE),3)])+
    plot({title:keys[view]+' on 80 held-out observations',unit:'Predicted',axis:'Observed response',x:a.truth,series:[series('Held out',a[view],{kind:'dot',r:3.6}),series('Perfect prediction',limits,{x:limits})]})+
    grid(['Method','Held-out MSE','Held-out RMSE'],Object.keys(keys).map(key=>[keys[key],a[key+'MSE'],Math.sqrt(a[key+'MSE'])]),'Independent component comparison')+
    '<p>Use 80 training rows with orthogonal directions. Their variances with divisor 80 are 25 and 0.16. The response uses twice the standardized signal direction plus noise with SD 0.25. The comparison holds the 80 assessment rows fixed. Screening chooses the strongest univariate F statistic on training data. Ridge uses alpha 1 in the original units.</p>'+
    note(axis?'The small component matters':'The first component points toward the signal',
      'Only PCR and PLS change with the component control. Variance retained describes the PCR projection. One PLS direction can also struggle if scale and noise pull the covariance away from the narrow signal.')+
    componentFit(a)+
    foldTable(['Large axis','Small axis','Response','Selected prediction'],a.x.map(([x,y],i)=>[x,y,a.truth[i],a[view][i]]),'Inspect each held-out point');
}
const labelList=ids=>ids.join(', ');
function screenFeatures(c){
  const kind=c.choose('kind','Outcome',[['signal','Three signals'],['permutation','Permuted labels']],'permutation',true);
  const fold=c.choose('fold','Outer assessment fold',[1,2,3,4,5],1,true);
  const g=D.features.genes, rows=g.scores.filter(q=>q.kind===kind), folds=g.folds.filter(q=>q.kind===kind), f=folds[fold-1];
  const names={fixed:'Within fold · 10',leaked:'Leaked · 10',nested:'Nested choice'};
  const counts=new Map();
  for(const t of folds)for(const id of t.selected.fixed)counts.set(id,(counts.get(id)||0)+1);
  const all=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  return plot({title:'Mean squared error on the same 120 rows',kind:'bar',unit:'Squared units',labels:['Fixed','Leaked','Nested'],series:[series('Outer-fold predictions',rows.map(q=>q.mse))],
      caption:'Fixed screens within training. Leaked sees all outcomes before the split and is invalid. Nested chooses a feature count using training rows only.'})+
    grid(['Screening','MSE','Eligible for assessment'],rows.map(r=>[names[r.method],r.mse,r.method==='leaked'?'No':'Yes']),'Screening comparison')+
    '<p>Generate 500 features in correlated blocks of ten. In the signal setting, y = x₁ − x₁₁ + 0.6x₂₁ + noise. The control shuffles y across independent rows. Each valid fit ranks predictors by training F statistics, then standardizes the chosen columns and fits ridge with alpha 20.</p>'+
    note('Outer fold '+fold+' chose '+f.k+' features','The five outer splits each hold out 24 independent rows. The procedure uses the four inner validation partitions to choose among 3, 10, 40 and 100 features. The resulting outer error measures the whole procedure.')+
    grid(['Feature count','Mean inner MSE'],g.candidates.map((k,i)=>[k,f.validation[i]]),'Inner choice')+
    `<details><summary>Selected features and stability</summary><p><b>Fixed ten</b> ${labelList(f.selected.fixed)}</p>
    <p><b>Nested choice</b> ${labelList(f.selected.nested)}</p>
    <p>${all.filter(([_,k])=>k===5).length} of ${all.length} features ever selected by the fixed-ten rule appeared in every fold. A stable list can still be confounded.</p>
    ${grid(['Feature','Folds selected out of 5'],all,'Fixed-ten selection frequencies')}</details>`+
    link('lab/18?mode=nested&outer='+fold+'&kind='+kind,'Trace these split IDs →','under');
}
function pooling(c){
  const n=c.range('n','Earlier visits',1,24,1,1);
  const within=c.range('within','Residual variance',.5,10,.5,4),tau=c.range('between','Group variance',.25,4,.25,1);
  const raw=c.range('raw','Observed group mean',5,20,.5,15);
  const w=k=>k*tau/(k*tau+within), est=k=>10+w(k)*(raw-10);
  const xs=seq(24).map(i=>i+1);
  return metrics(['ICC',num(tau/(tau+within),3)],['Group weight',pct(w(n))],['Partial mean',num(est(n))])+
    plot({title:'Estimated means by visit count',axis:'Earlier visits',unit:'Estimated mean',x:xs,cursor:n,series:[
      series('Partial pooling',xs.map(est)),series('Separate',xs.map(()=>raw)),series('Complete',xs.map(()=>10))]})+
    '<div class="formula">w = nτ² / (nτ² + σ²) · μ̂ = 10 + w(ȳ − 10)</div>'+
    grid(['Visits','Group weight','Estimated mean'],[...new Set([1,n,16])].sort((a,b)=>a-b).map(k=>[k,w(k),est(k)]),'Group size comparison')+
    '<p>τ² is between-group variance. σ² is residual variance. Their ratio τ²/(τ² + σ²) is the intraclass correlation (ICC) of two distinct observations in the same group under this model.</p>';
}
function groups(c){
  const sample=c.choose('sample','Study',[['visits','Simulated visits'],['voice','Repeated voice recordings'],['growth','Chick growth']],'visits');
  if(sample==='visits'){
    const target=c.choose('target','Prediction target',[['later','Known person'],['new','New person']],'later',true);
    const test=D.visits.filter(r=>r.split===target);
    const rows=test.map(r=>{
      const past=D.visits.filter(v=>v.person===r.person&&v.split==='past').map(v=>v.y);
      const pred=(40+sum(past))/(4+past.length);
      return [r.person,r.visit,past.length,pred,r.y,Math.abs(pred-r.y)];
    });
    const people=[...new Set(rows.map(v=>v[0]))],averages=people.map(p=>mean(rows.filter(r=>r[0]===p).map(r=>r[5])));
    return metrics(['People',people.length],['Visits',rows.length],['MAE per person',num(mean(averages),3)],['MAE per visit',num(mean(rows.map(r=>r[5])),3)])+
      grid(['Person','Visit','Earlier rows','Forecast','Observed','Error size'],rows,'Visit predictions')+
      note('Available visit history',target==='later'?'A has one earlier visit and B has sixteen. Both earlier means are 15. Freeze those histories and forecast the whole later block, so A keeps the same estimate at all three visits.':'C and D have no recorded history. Both receive the population mean of 10. Using even one new outcome to estimate their group effects would change the task.')+
      foldTable(['Person','Visit','Role','Value'],D.visits.map(r=>[r.person,r.visit,r.split,r.y]),'All simulated visits');
  }
  if(sample==='voice'){
    const method=c.choose('split','Partition',[['person','People'],['row','Recordings']],'person',true);
    const d=D.mixed.voice, f=d[method];
    return metrics(['Participants',42],['Recordings',5875],['Equal-person MAE',num(f.ridge.macro,3)],['Recording MAE',num(f.ridge.row,3)])+
      plot({kind:'bar',title:'Error by holdout unit',unit:'MAE · motor score points',labels:['By recording','By person'],series:[series('Training mean',[d.row.mean.macro,d.person.mean.macro]),series('Ridge',[d.row.ridge.macro,d.person.ridge.macro])],
        caption:'Pool all held-out predictions for each person, then average the 42 personal MAEs. Rows in the table below describe the selected split.'})+
      grid(['Fold','Train','Test','People','Shared people','Person MAE','Row MAE'],f.folds.map(r=>[r.fold,r.training,r.assessment,r.ridge.groups,r.overlap,r.ridge.macro,r.ridge.row]),'Six assessment folds')+
      grid(['Personal MAE','Minimum','Q1','Median','Q3','Maximum'],[['Ridge',...f.ridge.distribution],['Training mean',...f.mean.distribution]],'Distribution across people')+
      note(method==='row'?'People cross the boundary':'No people cross the boundary','Estimate an interpolated motor UPDRS score from 16 standardized voice features with training-only scaling and Ridge alpha 100. Identifiers, time, demographics and both scores stay out of the design. The measured score can reflect later exams. This task cannot establish prospective clinical accuracy.',method==='row'?'warn':'');
  }
  const g=D.mixed.growth,r=g.reml;
  const view=c.choose('growth','Growth display',[['count','Observed follow-up'],['fit','Group predictions'],['res','Residuals by day'],['icc','Variance share']],'fit');
  const names=['Pooled','Intercept','Slope','Slope + curve'];
  const plots={
    count:{title:'Uneven follow-up',unit:'Chicks measured',series:g.counts.map(v=>series('Diet '+v.diet,v.at,{dots:true}))},
    fit:{title:'Population and group trajectories',unit:'Weight · grams',series:[series('Population',g.population),...g.examples.map(v=>series('Example · diet '+v.diet,v.conditional.filter((_,i)=>g.days[i]<=v.lastDay),{x:g.days.filter(day=>day<=v.lastDay)}))]},
    res:{title:'A bend left behind',unit:'Mean residual · grams',series:g.variants.map((q,i)=>series(names[i],q.meanResidual,{dots:true}))},
    icc:{title:'Between-chick share at equal ages',unit:'Variance fraction',ylim:[0,1],series:[series('Variance share',r.icc,{dots:true})]}
  };
  return metrics(['Chicks',50],['Observed weights',578],['Same-age share at day 0',pct(r.icc[0])])+
    plot({...plots[view],x:g.days,axis:'Age in days',zero:true})+
    grid(['ML specification','Log likelihood','AIC','New chick MAE','Weight MAE'],g.variants.map((v,i)=>[names[i],num(v.logLik),num(v.aic),num(v.macro),num(v.row)]),'Growth model assessment')+
    '<p>Compare a pooled line, random intercept, random intercept and slope, then add a fixed quadratic time term. Maximum likelihood (ML) fits use identical rows. Five folds hold out whole chicks and use the population prediction. The two MAEs weight chicks or weight measurements equally, in grams.</p>'+
    note('Read the curves conditionally','Population and group trajectories and variance shares use restricted maximum likelihood (REML) with time in weeks. Residual curves use the four ML fits, including fitted group effects where present. Examples use the first chick in each diet. These are fitted trajectories. Diet itself is absent from the time model.')+
    `<details><summary>REML estimates and boundaries</summary>
    ${grid(['Fixed effect','Estimate','SE'],['Intercept','Weeks','Weeks squared'].map((s,i)=>[s,r.fe[i],r.se[i]]),'Fixed effects')}
    <p>Random intercept variance ${num(r.cov[0][0])}, slope variance ${num(r.cov[1][1])}, covariance ${num(r.cov[0][1])} and residual variance ${num(r.scale)}. Both covariance eigenvalues are positive (${r.eigenvalues.map(v=>num(v)).join(', ')}). All reported fits converged.</p>
    <p>The between-group variance at week t is [1, t] G [1, t]ᵀ for covariance matrix G. A single correlation cannot describe every pair of times. Uneven follow-up can also change who contributes at each age.</p></details>`;
}

function riskSets(c){
  const time=c.choose('time','Event day',[3,5,7,8,9],3,true);
  const leave=c.range('leave','Day C is censored',1,10,1,3);
  const beta=c.range('beta','Trial log hazard ratio',-1.5,1.5,.1,0);
  const rows=D.events.map(v=>v.id==='C'?{...v,time:leave}:v);
  let survival=1;
  const steps=[3,5,7,8,9].map(t=>{
    const eligible=rows.filter(v=>v.entry<t&&v.time>=t);
    const deaths=eligible.filter(v=>v.event&&v.time===t);
    const denom=sum(eligible.map(v=>Math.exp(beta*v.x)));
    const fail=sum(deaths.map(v=>Math.exp(beta*v.x)));
    const factors=seq(deaths.length).map(i=>denom-fail*i/deaths.length);
    const product=Math.exp(beta*sum(deaths.map(d=>d.x)))/factors.reduce((a,b)=>a*b,1);
    survival*=1-deaths.length/eligible.length;
    return {t,eligible,deaths,factors,product,survival};
  });
  const row=steps.find(v=>v.t===time), ids=a=>a.map(v=>v.id).join(', ');
  return metrics(['At risk',row.eligible.length],['Events',row.deaths.length],['KM survival',num(row.survival,4)],['Likelihood factor',num(row.product,5)])+
    note('Day '+time+' · '+ids(row.eligible),'Deaths at this time are '+ids(row.deaths)+'. Multiply the prior survival by 1 − '+row.deaths.length+'/'+row.eligible.length+'. A row enters only after its entry time and contributes through its exit time.')+
    plot({title:'Product-limit survival',x:[0,...steps.map(v=>v.t),10],unit:'Survival probability',axis:'Days since common origin',ylim:[0,1],cursor:time,
      series:[series('Kaplan–Meier',[1,...steps.map(v=>v.survival),steps.at(-1).survival],{step:true,dots:true})]})+
    grid(['Day','Risk set','Deaths','Survival','Factor'],steps.map(v=>[v.t,ids(v.eligible),ids(v.deaths),num(v.survival,4),num(v.product,6)]),'Risk set at each failure')+
    '<h3>Efron contribution on day '+time+'</h3><div class="formula">exp('+num(beta,1)+' × '+sum(row.deaths.map(v=>v.x))+') / ('+row.factors.map(v=>num(v,4)).join(' × ')+') = '+num(row.product,6)+'</div>'+
    '<p>Each weight is exp(βx). For d tied deaths subtract 0/d, 1/d, …, (d−1)/d of their combined weight from the risk sum in successive denominators. With β = 0 and C censored on day 3, the first factor is 1/(8 × 7). The Kaplan–Meier calculation is independent of β.</p>'+
    grid(['ID','Enter','Exit','Outcome','x','At risk'],rows.map(v=>[v.id,v.entry,v.time,v.event?'Event':'Censor',v.x,row.eligible.includes(v)?'Yes':'No']),'Constructed delayed-entry case');
}
function hazard(c){
  const d=D.survival;
  const page=c.choose('panel','Investigation',[['transform','Hazard ratio to survival'],['observed','Observed Cox model'],['ph','Proportional hazards check'],['vary','Changing effect simulation'],['score','Held-out survival scores']],'transform');
  if(page==='transform'){
    const hr=c.range('hr','Hazard ratio',.1,3,.05,.5);
    const baseline=c.range('base','Reference survival',.01,.99,.01,.81),p=baseline**hr;
    const xs=seq(101).map(i=>i/100);
    return metrics(['Reference survival',pct(baseline)],['Other survival',pct(p,p<.001?4:2)],['Risk difference',num((baseline-p)*100,1)+' pp'])+
      plot({title:'One horizon, many possible reference risks',unit:'Comparison survival',axis:'Reference survival at the same time',x:xs,cursor:baseline,ylim:[0,1],series:[series('Under HR '+hr,xs.map(x=>x**hr)),series('Equal hazards',xs)]})+
      '<div class="formula">S₁(t) = S₀(t)<sup>HR</sup> = '+num(baseline)+'<sup>'+num(hr)+'</sup> = '+num(p,p<.001?6:4)+'</div>'+
      '<p>Event risk is 1 − survival. Subtract the reference event risk from the comparison event risk for the percentage-point (pp) difference. Here the risk ratio is '+num((1-p)/(1-baseline),3)+'. Both groups share a time origin and baseline hazard structure. There are no competing events in this illustration.</p>';
  }
  if(page==='observed'){
    const unit=c.choose('unit','Age increment',[[1,'1 year'],[10,'10 years']],10,true);
    const reverse=c.choose('ref','Recorded sex reference',[[0,'Male'],[1,'Female']],0,true);
    const t=c.choose('horizon','Horizon in days',[180,365],180,true);
    const j=d.days.indexOf(t);
    const effect=d.estimates[1].beta;
    const M=d.H0.map(v=>Math.exp(-v)),F=d.H0.map(v=>Math.exp(-v*Math.exp(effect)));
    return metrics(['People',d.n],['Deaths',d.events],['Censored',d.n-d.events],['Excluded',d.excluded])+
      grid(['Adjusted contrast','Log HR','SE','HR','95% lower','95% upper'],d.estimates.map((v,i)=>{
        const mult=i?(reverse?-1:1):unit/10;
        return [i?(reverse?'Male vs female':'Female vs male'):'Age +'+unit+' y',v.beta*mult,v.se*Math.abs(mult),Math.exp(v.beta*mult),mult>0?v.lower**mult:v.upper**mult,mult>0?v.upper**mult:v.lower**mult];
      }),'Efron Cox model · 95% Wald intervals')+
      '<p>Encode status 2 as death and 1 as censoring. Center age at 60, use a decade as the fit unit and code female as 1. Compare at fixed values of the other covariate. A Wald interval is exp(contrast ± 1.96 × SE) on the hazard ratio scale.</p>'+
      plot({title:'NCCTG · model-based survival at age 60',unit:'Survival',x:d.days,axis:'Follow-up in days',ylim:[0,1],cursor:t,series:[series('Male',M,{dots:true}),series('Female',F,{dots:true})],caption:'Full-data estimates at displayed grid times, joined as a visual guide. The underlying cumulative hazard changes at event times. Late support is limited.'})+
      metrics(['At risk on day '+t,d.atRisk[j]],['Male at 60',pct(M[j])],['Female at 60',pct(F[j])])+
      foldTable(['Day','Risk set','Cumulative H₀','Male survival','Female survival'],d.days.map((v,i)=>[v,d.atRisk[i],d.H0[i],M[i],F[i]]),'Inspect full-data support');
  }
  if(page==='ph'){
    const key=c.choose('term','Predictor',[['female','Recorded sex'],['decade','Age per decade']],'female',true),idx=key==='female'?1:0;
    const rows=d.ph.trends;
    return plot({title:'Scaled Schoenfeld residuals plus fitted slope',unit:'Log hazard scale',axis:'Mean event day in bin',x:rows.map(v=>v.day),series:[series('Binned estimate',rows.map(v=>v[key]),{dots:true}),series('Constant coefficient',rows.map(()=>d.estimates[idx].beta))]})+
      metrics(['Term p',num(d.ph.p[idx],3)],['Global p',num(d.ph.p[2],3)],['Max |DFBETAS|',num(d.maxDFBETAS[idx],3)])+
      '<p>Ten event-order bins summarize the plotted values. The score test uses the original events and a Kaplan–Meier time transformation. A large p-value cannot establish constant hazards or a constant ratio. Inspect the effect over time, sparse late events and influential observations.</p>'+
      note('A separate shape check','Adding a quadratic age term changes twice the log likelihood by '+num(d.ageCurveLR,3)+' for one extra coefficient. This checks age functional form. It asks a different question from a time interaction. DFBETAS approximates the standardized coefficient change on deleting a row.');
  }
  if(page==='vary'){
    const s=d.simulation, xs=seq(49).map(i=>i/2);
    return metrics(['People',s.n],['Events',s.events],['Single fitted HR',num(s.commonHR,3)])+
      plot({title:'True survival with a changing contrast',unit:'Probability',axis:'Months',x:xs,cursor:4,ylim:[0,1],series:[series('Reference',xs.map(x=>Math.exp(-.1*x))),series('Changing effect',xs.map(x=>Math.exp(-.3*Math.min(x,4)-.035*Math.max(x-4,0))))]})+
      grid(['Period','True HR','Fitted HR','Deaths'],s.fitted.map(([hr,count],i)=>[i?'After month 4':'Through month 4',s.trueHR[i],num(hr,3),count]),'Piecewise contrast')+
      plot({title:'Time trend the single coefficient misses',unit:'Log hazard scale',axis:'Mean event month in bin',x:s.ph.trends.map(v=>v.day),series:[series('Binned diagnostic',s.ph.trends.map(v=>v.x),{dots:true}),series('One coefficient',s.ph.trends.map(()=>Math.log(s.commonHR)))]})+
      note('A fixed feature with a changing effect','The reference hazard is 0.10 per month. Censoring is uniform from 8 to 24 months. The proportional hazards score test gives p = '+s.ph.p[0].toExponential(2)+'. The four-month split comes from the generator. An updated exposure would require a different data structure.');
  }
  const t=c.choose('horizon','Horizon in days',[180,365],180,true), m=d.summary.find(v=>v.day===t);
  const more=d.evaluations.filter(v=>v.day===t);
  return metrics(['Concordance',num(d.concordance,3)],['Comparable pairs',d.pairs],['Day '+t+' AUC',num(m.area,3)],['Brier',num(m.brier,3)])+
    grid(['Days','Deaths by day','Known beyond','Mean risk','Weighted events','Min G'],d.summary.map(v=>[v.day,v.cases,v.controls,pct(v.predicted),pct(v.observed),num(v.minG,3)]),'Horizon calibration in the large')+
    '<p>The five assessment folds use their own training estimates of coefficients, baseline survival and censoring. Similar mean risk and observed event fractions can hide errors in subgroups.</p>'+
    grid(['Fold','Assessed','Cases','Controls','Censored by h','G(h)','AUC','Brier'],more.map(r=>[r.fold,r.n,r.deaths,r.controls,r.omitted,num(r.G,3),num(r.area,3),num(r.brier,3)]),'Follow-up support')+
    note('Comparable pairs','Within folds, the strictly earlier time must be a death. Omit tied times, including death and censor ties. Give half credit for equal scores. This unadjusted concordance can depend on censoring.')+
    '<details><summary>Censoring weights and horizon support</summary><p>Estimate the probability G of still being uncensored with training reverse Kaplan–Meier, removing deaths before censoring at ties. Deaths by h receive weight 1/G(T−), controls beyond h receive 1/G(h), others zero. Divide weighted squared errors by the full assessment count. Cumulative/dynamic AUC pools within-fold case–control pairs weighted by the case weight, with half credit for tied scores.</p><p>This requires censoring independent of outcome times and predictors. Stop if a fold lacks follow-up, positive G, cases or controls. A score beyond the observed support is unavailable.</p></details>';
}

function splitPlan(c){
  const scenario=c.choose('task','Prediction target',[
    ['person','An unseen participant'],['time','A future day · labels delayed'],['row','An independent row · hypothetical']],'person');
  const schemes={holdout:'One chronological holdout',five:'Shuffled five-fold',ten:'Shuffled ten-fold',repeat:'Five-fold · another seed',strata:'Stratified five-fold',
    person:'Grouped by person',balanced:'Stratified group folds',leavePerson:'Leave one person out',loo:'Leave one row out',forward:'Expanding window',gap:'Rolling window · gap of two'};
  const key=c.choose('design','Resampling design',Object.entries(schemes),'five');
  const design=D.evaluation.design, folds=design.maps.find(z=>z.key===key).folds;
  const f=c.range('fold','Inspect fold',1,folds.length,1,1);
  const {train,test}=folds[f-1];
  const id=i=>design.group[i-1], groups=rows=>new Set(rows.map(id));
  const count=rows=>sum(rows.map(v=>design.y[v-1]));
  const overlap=[...groups(test)].filter(i=>groups(train).has(i));
  const gap=Math.min(...test)-Math.max(...train)-1;
  const positive=count(test),ok=scenario==='person'?!overlap.length:scenario==='time'?gap>=2:true;
  const purpose={
    person:'Estimate error on visits from entirely unseen people using other participants only. The unit of transfer is a person. Evaluate probability error with equal weight per person.',
    time:'At the first assessment date use only earlier labels, leaving two complete rows for delayed reporting. The target is the next block of days. Average probability error over days.',
    row:'For comparison, suppose each row were independent. Score a new row from the same population with mean squared probability error. Actual repeated visits make this premise doubtful.'
  };
  const role=i=>train.includes(i)?'train':test.includes(i)?'test':'unused';
  const matrix=seq(30).map(j=>`<span class="fold-cell ${role(j+1)}" title="Day ${j+1} · person ${id(j+1)} · ${role(j+1)}"><b>${j+1}</b>${{train:'T',test:'A',unused:'–'}[role(j+1)]}</span>`).join('');
  return note('Prediction task',purpose[scenario])+
    `<div class="split-key"><span>◼ T · Train</span><span>◆ A · Assess</span><span>– Unused</span></div><div class="fold-grid" aria-hidden="true">${matrix}</div>`+
    metrics(['Training rows',train.length],['Assessment',test.length],['People shared',overlap.length],['Test positives',positive])+
    note(ok?'Split meets the stated boundary':'The claim and split disagree',
      (scenario==='person'?'Shared people are '+(overlap.length?labelList(overlap):'absent')+'.':
      scenario==='time'?'Last training day '+Math.max(...train)+', first assessment day '+Math.min(...test)+'. Two complete unused days must lie between them.':
      'A row-level split cannot establish performance for a new person.')+
      (positive===0||positive===test.length?' Only one class is present in this assessment. Its ROC area is undefined.':' Both outcome classes are present in the assessment.'),ok?'':'warn')+
    grid(['Role','Day IDs','Positives','People'],[['Train',labelList(train),count(train),groups(train).size],['Assess',labelList(test),positive,groups(test).size]],'Selected day assignments')+
    '<p>Fit imputers, encoders and scaling on T rows only. Apply the fitted objects to A. If tuning, use a further split inside T with the same restrictions. The alternate five-fold seed is a second partition of exactly the same cases.</p>'+
    foldTable(['Day','Person','Outcome','Role'],seq(30).map(j=>[j+1,id(j+1),design.y[j],role(j+1)]),'Inspect day, person and outcome')+
    foldTable(['Fold','Training days','Assessment days'],folds.map((s,i)=>[i+1,labelList(s.train),labelList(s.test)]),'All partitions for this design');
}
function validationSearch(c){
  const mode=c.choose('mode','View',[['search','Repeated search'],['nested','Nested splits']],'search',true);
  if(mode==='search'){
    const all=D.evaluation.tuning;
    const idx=c.range('tries','Candidates',0,4,1,4,i=>all[i].k);
    const cur=all[idx];
    return metrics(['Candidates',cur.k],['Validation MSE',num(cur.val,3)],['New sample MSE',num(cur.test,3)])+
      plot({title:'A competition among noise predictors',labels:all.map(v=>String(v.k)),axis:'Number of candidates tried',unit:'Mean squared error',cursor:idx,series:[
        series('Best validation',all.map(v=>v.val)),series('New sample',all.map(v=>v.test)),series('Expected on new data',all.map(()=>2))]})+
      note('First search of 320','Candidate '+cur.first[0]+' won with MSE '+num(cur.first[1],3)+' on 20 outcomes. Its MSE on 80 fresh outcomes was '+num(cur.first[2],3)+'. Reusing the same validation rows rewards luck.')+
      '<p>The response and each candidate prediction are independent standard normal draws. No predictor has signal. Expected new squared error is 1 + 1 = 2. The sample mean would generally do better. This isolates selection without model fitting.</p>'+
      grid(['Tried','Mean winner loss','Mean fresh loss','Fresh SE'],all.map(r=>[r.k,r.val,r.test,r.se]),'Repeated validation experiment')+
      link('lab/18?mode=nested','Trace nested tuning →','under');
  }
  const kind=c.choose('kind','Outcome',[['signal','Signal'],['permutation','Permutation']],'signal',true);
  const outer=c.choose('outer','Outer fold',[1,2,3,4,5],1,true),inner=c.choose('inner','Inner fold',[1,2,3,4],1,true);
  const portions=D.inner.filter(x=>x.outer===outer), get=f=>portions.filter(f).map(r=>r.row).sort((a,b)=>a-b);
  const train=get(r=>r.inner>0&&r.inner!==inner), valid=get(r=>r.inner===inner), test=get(r=>!r.inner);
  const g=D.features.genes, selected=g.folds.find(r=>r.kind===kind&&r.fold===outer);
  const score=g.scores.find(r=>r.kind===kind&&r.method==='nested').mse;
  return metrics(['Inner train',train.length],['Inner validation',valid.length],['Outer assessment',test.length],['Selected k',selected.k])+
    '<div class="split-key"><span>T · Training</span><span>V · Validation</span><span>A · Assessment</span></div>'+
    '<div class="fold-grid nested" aria-hidden="true">'+seq(120).map(i=>`<span class="fold-cell ${train.includes(i+1)?'train':valid.includes(i+1)?'valid':'test'}"><b>${i+1}</b>${train.includes(i+1)?'T':valid.includes(i+1)?'V':'A'}</span>`).join('')+'</div>'+
    grid(['Partition','Row IDs'],[['Fit screen, scale and ridge',labelList(train)],['Score candidates',labelList(valid)],['Assess only after refit',labelList(test)]],'Disjoint rows within one outer fold')+
    plot({kind:'bar',title:'Mean inner validation error across four splits',labels:g.candidates.map(String),axis:'Number of screened features',unit:'MSE',series:[series('Inner validation',selected.validation)]})+
    note('Refit on '+(train.length+valid.length)+' rows','Relearn the chosen screen and scaler on all outer training rows. Fit ridge with alpha 20. Score the 24 outer assessment rows once. Pooled over all five outer folds, the nested MSE is '+num(score,3)+'. The displayed inner error serves selection only.')+
    link('lab/12?kind='+kind+'&fold='+outer,'Compare the leaked screen →','under');
}
function classification(c){
  const scale=c.choose('scale','Log-odds multiplier',[[.5,'½ · soften'],[1,'1'],[2,'2 · stretch']],1,true);
  const threshold=c.range('cut','Predict positive at or above',0,1,.05,.5,x=>pct(x,0));
  const cost=c.range('cost','Cost of one missed event',1,12,1,4);
  const view=c.choose('curve','Chart',[['calibration','Reliability'],['pr','Precision and recall'],['roc','ROC curve']],'calibration');
  const q=D.links.calibration.find(v=>v.scale===scale), y=[1,3,7,9];
  function confusion(cut){
    const yes=q.prob.map(p=>p+1e-14>=cut);
    const tp=sum(y.map((v,i)=>yes[i]?v:0)),fp=sum(y.map((v,i)=>yes[i]?10-v:0));
    const fn=20-tp,tn=20-fp;
    return {tp,fp,fn,tn,sens:tp/20,spec:tn/20,precision:tp+fp?tp/(tp+fp):null};
  }
  const b=confusion(threshold);
  const sites=['East','West'].map(site=>{
    const people=D.probability.filter(z=>z.site===site);
    const errors=people.map(r=>(q.prob[[.1,.3,.7,.9].indexOf(r.p)]-r.y)**2);
    return [site,people.length,mean(people.map(r=>r.y)),mean(errors)];
  });
  const steps=q.prob.slice().reverse().map(confusion);
  const reference=[0,1];
  const plots={
    calibration:{title:'Observed versus predicted probability',unit:'Observed fraction',axis:'Predicted probability',series:[series('Observed',y.map(v=>v/10),{x:q.prob,dots:true}),series('Ideal',reference,{x:reference})]},
    pr:{title:'Operating points at the four unique scores',unit:'Precision',axis:'Recall',series:[series('Precision',steps.map(u=>u.precision),{x:steps.map(u=>u.sens),kind:'dot'}),series('Prevalence',[.5,.5],{x:reference})]},
    roc:{title:'Receiver operating characteristic',unit:'Sensitivity',axis:'False-positive rate',series:[series('ROC',[0,...steps.map(u=>u.sens)],{x:[0,...steps.map(u=>1-u.spec)],dots:true}),series('Chance',reference,{x:reference})]}
  };
  const ratio=(a,d)=>d?a+' / '+d+' = '+pct(a/d):'Undefined (0 / 0)';
  return metrics(['ROC AUC',num(q.auc,3)],['Brier',num(q.brier,3)],['Log loss',num(q.logloss,3)],['Total cost',b.fp+cost*b.fn])+
    plot({...plots[view],xlim:[0,1],ylim:[0,1],caption:'Four groups of ten outcomes, with 1, 3, 7 and 9 events. Prevalence is 20/40. A positive means the event occurred.'})+
    grid(['Actual','Predicted positive','Predicted negative'],[['Event',b.tp,b.fn],['No event',b.fp,b.tn]],'Decision matrix')+
    metrics(['Sensitivity / recall',ratio(b.tp,20)],['Specificity',ratio(b.tn,20)],['Precision',ratio(b.tp,b.tp+b.fp)])+
    note('Calibration intercept '+num(q.cal[0])+' · slope '+num(q.cal[1]),'Regress the outcome on the predicted log odds using a logistic model. The ideal line has intercept 0 and slope 1. Here each false positive costs one unit and each false negative costs '+cost+'. A threshold of '+pct(1/(1+cost),1)+' minimizes expected cost under these costs if probabilities are calibrated and there are no other consequences.')+
    grid(['Score','Events / 10','Positive decision'],q.prob.map((p,i)=>[num(p,5),y[i],p+1e-14>=threshold?'Yes':'No']),'Decisions by score')+
    '<details><summary>Look inside the average</summary><p>The same 40 cases split into two hypothetical sites. Overall calibration can hide differences within sites. With just 20 rows each, uncertainty is substantial. This describes a difference and cannot establish its cause.</p>'+
    grid(['Site','Cases','Event fraction','Brier score'],sites,'Site-specific scores')+'</details>';
}

let reportText='';
function forecastCase(c){
  const guess=c.range('guess','Alternative forecast · rentals',0,10000,25,6000);
  markAssessment();
  const final=D.bike.filter(r=>r.split==='final'),z=final[0],v=D.forecast.scores.final,ci=D.forecast.intervals.ridge;
  const part=c.choose('group','Final-period errors by',[['month','Month'],['day','Weekday or weekend'],['holiday','Holiday status']],'month');
  const reuse=c.check('reuse','Revised model after reviewing final results')||state.get('revised')==='1';
  const memo=`<div class="case-paper"><span class="eyebrow">Capital Bikeshare · 1 July 2012</span>
    <h2>Forecasting before opening</h2>
    <p>Yesterday’s count was 5,687. The previous Sunday had 6,891 rentals. The analysis assumes both were available by opening. The source gives dates without publication times. The same-day casual and registered counts sum to the target and arrive too late to guide staffing.</p></div>`;
  const design=[
    ['Input timing','The same-day counts reconstruct recorded rentals. Lagged counts can support a forecast.'],
    ['Data split','Shuffling dates allows future observations to inform earlier predictions. Training on earlier dates preserves chronology.'],
    ['Model selection','Choosing among 22 settings on the final period would use those outcomes for tuning. The archived comparison selected settings on development dates.'],
    ['Linear model','An intercept provides a baseline level. Including one and comparing linear fits under a shared split are both valid.'],
    ['Error scale','Correlation can be perfect despite a systematic error in rental units. Mean absolute error measures the size of a staffing miss.'],
    ['Transfer','The data cover one system. A new city requires a separate evaluation, and a new-user analysis would need individual identifiers.']
  ];
  const groupOf=r=>part==='holiday'?(r.holiday?'Holiday':'Other days'):part==='day'?([0,6].includes(r.weekday)?'Weekend':'Weekday'):r.date.slice(0,7);
  const labels=[...new Set(final.map(groupOf))].sort();
  const groups=labels.map(g=>{
    const a=final.filter(r=>groupOf(r)===g),y=a.map(r=>r.actual),s=score(y,a.map(r=>r.ridge));
    return [g,a.length,s.mae,score(y,a.map(r=>r.seasonal)).mae,s.bias];
  });
  const message=reuse?'Exploratory. A revision informed by these results needs assessment on new future dates.':'The archived model choice preceded final scoring. Alternative forecasts made after seeing these results are exploratory.';
  const conclusion='The same-day model cannot support a staffing decision. Ridge outperformed the weekly baseline here. Its 0.76-rental advantage over least squares gives little evidence of a lasting difference. It does not establish performance in a different city.';
  const locked='Use the calendar, lag 7 and lag 1 with training-only standardization. Development selected ridge with alpha 1 by MAE in three expanding 90-day windows. Freeze through 30 June 2012 and update the available lags each morning.';
  const evidence='Across '+final.length+' days from 1 July through 31 December 2012 the ridge MAE was '+num(v.ridge.mae)+' versus '+num(v.seasonal.mae)+' for the previous week. Change '+num(ci.change)+' rentals. A descriptive 95% moving-block interval runs from '+num(ci.bounds[0])+' to '+num(ci.bounds[1])+'. It conditions on these fitted models and 2,000 paired seven-day resamples.';
  const scoreTable=modelKeys.map(k=>[familyNames[k],...measures(v[k])]);
  reportText=[
    '# One-day demand forecast · model review',
    'Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)',
    'Selected methods review · Evidence through 29 December 2026',
    'Estimate total daily rentals at opening for the same Capital Bikeshare system. One day is the scoring unit. Assume yesterday’s final counts are available.',
    '## Design and interpretation',
    ...design.map(([name,why])=>'**'+name+'**. '+why),
    'Alternative forecast for 1 July, '+guess+' rentals against '+z.actual+' observed. Absolute error '+Math.abs(guess-z.actual)+'.',
    '## Locked analysis',locked,evidence,message,
    'Errors are in rentals. Signed error means average forecast minus observed. R² uses the final sample mean.',
    [scoreHead,scoreHead.map(()=>'---'),...scoreTable].map(r=>r.join(' | ')).join('\n'),
    '## Descriptive subgroups · '+part,
    ['Group | Days | Ridge MAE | Baseline MAE | Signed ridge error','--- | --- | --- | --- | ---',...groups.map(r=>r.map((v,i)=>i>1?num(v):v).join(' | '))].join('\n'),
    '## Decision',conclusion,
    'Evaluate by date on the same future block. Check staffing costs, reporting delays and drift before deployment. A different city or new-user claim needs separate data. Small time groups can give unstable estimates.',
    'Original analysis in analysis/forecast.py, design, select, assess and block_interval. Daily paired errors from data/predictions/bike.csv. Source variables in day.csv include casual, registered and cnt. Only earlier counts and calendar terms enter the prospective comparison.',
    'Data adapted from H. Fanaee-T (2013), Bike Sharing, UCI. https://doi.org/10.24432/C5W894 · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'
  ].join('\n\n')+'\n';
  return memo+metrics(['Alternative forecast',guess],['Observed',z.actual],['Absolute error',Math.abs(guess-z.actual)])+
    '<h3>Design and interpretation</h3>'+grid(['Issue','Consequence'],design,'The forecast design')+
    '<h3>Evaluation on future dates</h3><p>'+e(locked)+'</p>'+
    grid(scoreHead,scoreTable,'Final-period performance')+'<p>'+e(evidence)+'</p>'+
    plot({title:'Errors by '+part,unit:'MAE · rentals',labels:part==='month'?['Jul','Aug','Sep','Oct','Nov','Dec']:labels,kind:'bar',series:[series('Ridge',groups.map(r=>r[2])),series('Seasonal',groups.map(r=>r[3]))]})+
    grid(['Group','Days','Ridge MAE','Baseline MAE','Ridge signed error'],groups,'Subgroup support and performance')+
    '<p>These groups are descriptive. The period covers one system for half a year. Small groups are sensitive to single dates. Investigate reporting delays, staffing costs and changing demand before acting.</p>'+
    note(reuse?'Fresh assessment needed':'What was locked',message,reuse?'warn':'')+
    note('Scope of the evidence',conclusion)+
    '<button class="primary" data-report>Save report · Markdown ↓</button>';
}
const experiments=[firstForecast,forecast,fitLine,diagnose,relevel,encoding,inverseLink,exposure,biasVariance,penalty,
  components,screenFeatures,pooling,groups,riskSets,hazard,splitPlan,validationSearch,classification,forecastCase];
