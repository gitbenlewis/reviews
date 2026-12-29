/* All probabilities use the unrounded settings. The same module runs in Node and the reader. */
const Bayes = (() => {
  'use strict';
  const range = n => Array.from({length:n}, (_, i) => i);
  const sum = xs => xs.reduce((a,b) => a+b,0);
  const dot = (xs,ys) => sum(xs.map((x,i) => x*ys[i]));
  const mean = xs => sum(xs)/xs.length;
  const normalize = xs => { const z = sum(xs); return xs.map(x => x/z); };
  const clamp = p => Math.max(0,Math.min(1,p));
  const variance = (xs,m) => sum(xs.map(x => (x-m)**2))/(xs.length-1);
  function stream(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) + .5) / 4294967296;
    };
  }
  function gammaInt(shape, rand) {
    let g = 0;
    for (let j=0; j<shape; ++j) g -= Math.log(rand());
    return g;
  }
  function betaDraw(a,b,rand) {
    const x = gammaInt(a,rand);
    return x/(x+gammaInt(b,rand));
  }
  function bernoulliCount(n,p,rand) {
    let y = 0;
    for (let i=0; i<n; ++i) y += +(rand()<p);
    return y;
  }
  function logGamma(x) {
    if (!(x>0)) throw new RangeError("Shapes must be positive");
    let adjust = 0;
    while (x<16) { adjust -= Math.log(x); x++; }
    const s = 1/(x*x);
    return adjust + (x-.5)*Math.log(x) - x + .5*Math.log(2*Math.PI)
      + (1/12+s*(-1/360+s*(1/1260+s*(-1/1680+s/1188))))/x;
  }
  const lb = (a,b) => logGamma(a)+logGamma(b)-logGamma(a+b);
  function pdf(a,b) {
    const c = lb(a,b);
    return x => x<0 || x>1 ? 0 : Math.exp((a===1?0:(a-1)*Math.log(x))
      +(b===1?0:(b-1)*Math.log1p(-x))-c);
  }
  function choose(n,k) {
    let v=1;
    for(let i=1; i<=Math.min(k,n-k); i++) v=v*(n-i+1)/i;
    return v;
  }
  const bin = (n,p) => range(n+1).map(k => choose(n,k)*p**k*(1-p)**(n-k));
  const logMass = (a,b,n,k) => Math.log(choose(n,k))+lb(a+k,b+n-k)-lb(a,b);
  const predict = (a,b,n) => normalize(range(n+1).map(k => Math.exp(logMass(a,b,n,k))));
  // For positive integral shapes, the CDF is a binomial survival function.
  function cdf(a,b) {
    if (![a,b].every(x=>Number.isInteger(x)&&x>0)) throw new RangeError("Expected positive integer shapes");
    const n = a+b-1;
    const coeff = range(n+1).map(i => choose(n,i));
    return x => {
      if (x<=0 || x>=1) return clamp(x);
      let s=0;
      if(x<a/(a+b)) {
        for(let i=a; i<=n; ++i) s += coeff[i]*x**i*(1-x)**(n-i);
        return clamp(s);
      }
      for(let i=0; i<a; ++i) s += coeff[i]*x**i*(1-x)**(n-i);
      return clamp(1-s);
    };
  }
  function quantile(F,p,lo=0,hi=1) {
    for(let i=0; i<48; ++i) {
      const m=(lo+hi)/2;
      if(F(m)<p) lo=m; else hi=m;
    }
    return (lo+hi)/2;
  }
  function interval(a,b,mass=.9) {
    const F=cdf(a,b);
    return [quantile(F,(1-mass)/2),quantile(F,(1+mass)/2)];
  }
  function update({bits='10110', n=5, concentration=4, simulate=0}={}) {
    const h=concentration/2, seen=bits.slice(0,n).split('').map(Number);
    const y=sum(seen), a=h+y, b=h+n-y;
    const mass=predict(a,b,10);
    const path=range(n+1).map(i => (h+sum(seen.slice(0,i)))/(2*h+i));
    const result={bits,n,y,h,a,b,rate:n?y/n:null,weight:concentration/(concentration+n),
      m:a/(a+b),reference:(2+y)/(4+n),strong:(20+y)/(40+n),
      tail:1-cdf(a,b)(.5),band:interval(a,b),mass,majority:sum(mass.slice(6)),path};
    if(simulate) {
      const r=stream(48101);
      const draws=range(4096).map(()=>betaDraw(a,b,r));
      result.mc=mean(draws);
      result.se=Math.sqrt(variance(draws,result.mc)/draws.length);
    }
    return result;
  }
  function flags({base=1, hit=90, falseFlag=5, reports='one'}={}) {
    const affected=100*base, unaffected=10000-affected;
    const power=reports==='independent'?2:1;
    const t=(hit/100)**power, f=(falseFlag/100)**power;
    const tp=affected*t, fp=unaffected*f;
    return {affected,unaffected,tp,fp,fn:affected-tp,tn:unaffected-fp,
      prior:affected/unaffected,lr:f?t/f:null,posterior:tp+fp?tp/(tp+fp):null};
  }
  function conflict({prior=0,y=8,level=90}={}) {
    const options=[[2,8],[1,1],[8,2]].map(([a,b])=>{
      const mass=predict(a,b,10);
      return {a,b,mass,priorTail:sum(mass.slice(8)),observedTail:sum(mass.slice(y)),
        post:[a+y,b+10-y],m:(a+y)/(a+b+10),band:interval(a+y,b+10-y,level/100)};
    });
    return {options,...options[prior]};
  }
  function capacity({size=10,loss='4:1'}={}) {
    const [shortage,surplus]=loss.split(':').map(Number);
    const mass=predict(5,4,size), plug=bin(size,5/9);
    const risk=mass.map((_,d)=>sum(mass.map((p,k)=>p*(k>d?(k-d)*shortage:(d-k)*surplus))));
    const optimal=risk.findIndex(v=>v<=Math.min(...risk)+1e-12);
    const cutoff=Math.floor(size/2)+1;
    const fixed=bin(5,.5)[3], flexible=predict(2,2,5)[3];
    return {size,shortage,surplus,mass,plug,risk,optimal,cutoff,
      fractile:shortage/(shortage+surplus),maj:sum(mass.slice(cutoff)),majPlug:sum(plug.slice(cutoff)),
      expected:size*5/9,v:size*20/81*(9+size)/10,vPlug:size*20/81,
      fixed,flexible,factor:fixed/flexible,model:fixed/(fixed+flexible)};
  }
  function exposure({events=9,hours=3,future=2,unit='hours'}={}) {
    if(!hours && events) return {invalid:true};
    const scale=unit==='hours'?1:60;
    const shape=2+events, rate=(1+hours)*scale, time=future*scale;
    const m=shape*time/rate, v=m*(1+time/rate), p=rate/(rate+time);
    const mass=[p**shape];
    for(let k=1; k<256 && (k<=m || sum(mass)<1-1e-11); k++) {
      mass.push(mass[k-1]*(k-1+shape)/k*(1-p));
    }
    return {shape,rate,time,scale,hours,events,lambda:shape/rate,m,v,mass,extra:v-m};
  }
  function slope({sd=.5,x=2}={}) {
    const xs=[-2,-1,0,1,2], ys=[-1,0,0,1,2], xx=dot(xs,xs), xy=dot(xs,ys);
    const prec=1/sd**2, v=1/(xx+prec), m=xy*v, mv=x*x*v;
    const at=t => [t,t*m,Math.abs(t)*Math.sqrt(v),Math.sqrt(1+t*t*v)];
    return {xs,ys,xx,xy,prec,v,m,mv,pv:1+mv,ols:xy/xx,x,point:at(x),
      band:range(61).map(i=>at(i/10-3)),logit:1/(1+Math.exp(-Math.log(2)*x)),log:2**x};
  }
const sites=[[2,2],[8,10],[15,25],[31,50],[3,10],[6,8]];
  const grid=[.25,.5,.75].flatMap(q=>[4,12,40].map(k=>[q*k,(1-q)*k]));
  function weights(observations) {
    const logs=grid.map(([a,b])=>sum(observations.map(([y,n])=>logMass(a,b,n,y))));
    const peak=Math.max(...logs);
    return normalize(logs.map(x=>Math.exp(x-peak)));
  }
  function mixedSite(w,y,n) {
    const shapes=grid.map(([a,b])=>[a+y,b+n-y]);
    const fs=shapes.map(([a,b])=>cdf(a,b));
    const F=x=>dot(w,fs.map(f=>f(x)));
    return {m:dot(w,shapes.map(([a,b])=>a/(a+b))),band:[quantile(F,.05),quantile(F,.95)]};
  }
  function pooling({hold=0,count=null}={}) {
    const train=sites.filter((_,i)=>i!==hold);
    const ty=sum(train.map(s=>s[0])), tn=sum(train.map(s=>s[1]));
    const full=weights(sites), reduced=weights(train);
    const pooled=(ty+sites[hold][0]+1)/(tn+sites[hold][1]+2);
    const estimates=sites.map(([y,n])=>({y,n,raw:y/n,separate:(1+y)/(n+2),
      fixed:(4+y)/(8+n),pooled,...mixedSite(full,y,n)}));
    const [original,n]=sites[hold], y=count??original;
    const partial=range(n+1).map(k=>dot(reduced,grid.map(([a,b])=>Math.exp(logMass(a,b,n,k)))));
    const models=[partial,predict(1+ty,1+tn-ty,n),predict(1,1,n)];
    const scores=models.map(mass=>({p:mass[y],log:Math.log(mass[y])}));
    const rand=stream(48107);
    const replicated=range(n+1).fill(0);
    for (let j=0;j<4096;++j) {
      let pick=rand(), index=0;
      while(index<grid.length-1 && pick>reduced[index]) pick-=reduced[index++];
      const [a,b]=grid[index];
      replicated[bernoulliCount(n,betaDraw(a,b,rand),rand)]++;
    }
    return {n,y,original,grid,full,reduced,pooled,estimates,models,scores,replicated,
      newSite:mixedSite(full,0,0),unseen:mixedSite(reduced,0,0)};
  }
  function switches({order='blocks',conditional=0}={}) {
    const bits=order==='blocks'?'111111000000':'101010101010';
    const observed=order==='blocks'?1:11;
    const total=range(12).fill(0), exact=range(12).fill(0);
    const probs=range(13).map(k=>Math.exp(lb(8+k,20-k)-lb(8,8)));
    for(let j=0;j<4096;++j) {
      let s=0, k=0;
      for(let t=0;t<12;++t) {
        const v=(j>>t)&1;
        k+=v;
        if(t && v!==((j>>(t-1))&1)) s++;
      }
      total[s]+=probs[k];
      if(k===6) exact[s]++;
    }
    const rand=stream(48108);
    const sample=range(12).fill(0);
    let retained=0;
    for(let j=0;j<16384;j++) {
      const p=betaDraw(8,8,rand);
      let last, count=0, s=0;
      for(let i=0;i<12;i++){
        const x=+(rand()<p);
        count+=x;
        if(i && x!==last) s++;
        last=x;
      }
      if(!conditional || count===6){sample[s]++; retained++;}
    }
    const mass=conditional?normalize(exact):normalize(total);
    const slice=xs=>order==='blocks'?sum(xs.slice(0,2)):xs[11];
    return {bits,observed,exact,mass,total,tail:slice(mass),sample,retained,mc:slice(sample)/retained};
  }
  function borrow({current=3,delta=.5}={}) {
    const a=1+current+14*delta, b=11-current+6*delta;
    const weak=[1+current,11-current], informed=[15+current,17-current];
    const evidence=[predict(15,7,10)[current],predict(1,1,10)[current]];
    const w=normalize(evidence);
    const rates=[informed,weak].map(([u,v])=>u/(u+v));
    const path=range(5).map(i=>(1+current+14*i/4)/(12+20*i/4));
    return {a,b,weak,informed,evidence,w,rates,path,m:a/(a+b),mixture:dot(w,rates)};
  }
  function boundary(n,threshold) {
    // Return n+1 if even n successes cannot cross this posterior threshold.
    for (let k=0;k<=n;k++) if(1-cdf(k+1,n-k+1)(.5)>=threshold) return k;
    return n+1;
  }
  function operating(p,early,final) {
    const inc=bin(10,p);
    let fixed=0, first=0, later=0;
    for(let i=0;i<=10;i++){
      if(i>=early) first+=inc[i];
      for(let j=0;j<=10;j++) {
        if(i+j<final) continue;
        fixed+=inc[i]*inc[j];
        if(i<early) later+=inc[i]*inc[j];
      }
    }
    return {p,fixed,first,later,both:first+later,expected:20-10*first};
  }
  function trial({threshold=.95,truth=.7,schedule='both'}={}) {
    const early=boundary(10,threshold), final=boundary(20,threshold);
    const curve=range(101).map(i=>operating(i/100,early,final));
    const chosen=operating(truth,early,final);
    const nullCase=operating(.5,early,final);
    const rand=stream(48111);
    const runs=20000;
    let success=0, stopped=0;
    for(let i=0;i<runs;i++) {
      const x=bernoulliCount(10,truth,rand);
      const y=bernoulliCount(10,truth,rand);
      if(schedule==='both' && x>=early) { success++; stopped++; }
      else if(x+y>=final) success++;
    }
    const pr=chosen[schedule];
    return {early,final,curve,chosen,nullCase,runs,pr,mc:success/runs,meanN:20-10*stopped/runs,
      expected:schedule==='both'?chosen.expected:20, se:Math.sqrt(pr*(1-pr)/runs)};
  }
// Gauss–Legendre on [0,1]. With these integer arm shapes the integrand on
  // the overlap is a polynomial of degree at most 125 for the supplied data.
  function nodes(n) {
    return range(n).map(i=>{
      let z=Math.cos(Math.PI*(i+.75)/(n+.5)), derivative;
      for(let j=0;j<12;j++){
        let p=1,prev=0;
        for(let k=1;k<=n;k++) [p,prev]=[((2*k-1)*z*p-(k-1)*prev)/k,p];
        derivative=n*(z*p-prev)/(z*z-1);
        const step=p/derivative;
        z-=step;
        if(Math.abs(step)<1e-15) break;
      }
      return [(1+z)/2,1/((1-z*z)*derivative**2)];
    });
  }
  const quadrature=nodes(80);
  function integrate(f,lo=0,hi=1,rule=quadrature) {
    return (hi-lo)*sum(rule.map(([t,w])=>w*f(lo+(hi-lo)*t)));
  }
  function difference(exp,ctrl,rule=quadrature) {
    const e=pdf(...exp),c=pdf(...ctrl), E=cdf(...exp),C=cdf(...ctrl);
    function tail(d){
      if(d<=-1) return 1;
      if(d>=1) return 0;
      if(d<0) return clamp(1-integrate(t=>c(t)*E(t+d),-d,1,rule));
      return clamp(integrate(t=>e(t)*C(t-d),d,1,rule));
    }
    const density=d => Math.abs(d)>=1?0:integrate(t=>e(t)*c(t-d),Math.max(d,0),Math.min(1,1+d),rule);
    const F=d=>1-tail(d);
    return {tail,density,band:[quantile(F,.05,-1,1),quantile(F,.95,-1,1)]};
  }
  function contrast({endpoint='RESP',prior=1,margin=5}={},arms) {
    const [exp,ctrl]=[arms.Experimental,arms.Control].map(s=>[s[endpoint]+prior,s.n-s[endpoint]+prior]);
    const {tail,density,band}=difference(exp,ctrl);
    const m=exp[0]/sum(exp)-ctrl[0]/sum(ctrl);
    const curve=range(201).map(i=>[(i-100)/100,density((i-100)/100)]);
    const pr=tail(margin/100);
    const rand=stream(48112);
    const runs=16384;
    let positive=0;
    for(let i=0;i<runs;i++) {
      const d=betaDraw(...exp,rand)-betaDraw(...ctrl,rand);
      if(d>margin/100) positive++;
    }
    return {exp,ctrl,band,m,curve,pr,zero:tail(0),mc:positive/runs,runs,se:Math.sqrt(pr*(1-pr)/runs)};
  }
  return {range,sum,mean,stream,normalize,pdf,cdf,lb,bin,choose,interval,quantile,predict,update,flags,
    conflict,capacity,exposure,slope,sites,weights,pooling,switches,borrow,boundary,operating,trial,
    nodes,integrate,difference,contrast};
})();
if(typeof module!=='undefined') module.exports=Bayes;
