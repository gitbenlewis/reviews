/* Single-origin right-censored data. No weights, strata or delayed entry. */
const Stats=(()=>{
  const Z=1.959963984540054;
  function groupTimes(rows){
    const t=new Map();
    for(const r of rows) {
      if(!t.has(r.AVAL)) t.set(r.AVAL,{time:r.AVAL,events:[],censors:[]});
      t.get(r.AVAL)[r.CNSR===0?'events':'censors'].push(r);
    }
    return [...t.values()].sort((a,b)=>a.time-b.time);
  }
  function km(rows) {
    const steps=groupTimes(rows);
    let n=rows.length,S=1,G=0,median=null,deaths=0,relapse=0,deathCif=0,naive=1;
    for(const x of steps) {
      const d=x.events.length,c=x.censors.length,previous=S;
      const nr=x.events.filter(r=>r.EVNTDESC==='Hematologic relapse').length;
      const nd=x.events.filter(r=>r.EVNTDESC==='Death').length;
      relapse+=S*nr/n;
      deathCif+=S*nd/n;
      naive*=1-nr/n;
      S*=(n-d)/n;
      if(d && n>d) G+=d/(n*(n-d));
      let lower=S,upper=S;
      if(S>0 && S<1) {
        const eta=Math.log(-Math.log(S)), margin=Z*Math.sqrt(G)/Math.abs(Math.log(S));
        lower=Math.exp(-Math.exp(eta+margin)); upper=Math.exp(-Math.exp(eta-margin));
      }
      if(median==null && S<=0.5+1e-14) median=x.time;
      Object.assign(x,{n,d,c,previous,S,greenwood:S>0?G:null,lower,upper,relapse,deathCif,naive:1-naive,nr});
      n-=d+c; deaths+=d;
    }
    return {N:rows.length,events:deaths,rows,steps,median,last:steps.at(-1)?.time??0};
  }
  const atRisk=(fit,t)=>fit.rows.filter(r=>r.AVAL>=t);
  const at=(fit,t)=>fit.steps.filter(x=>x.time<=t).at(-1);
  // Upper tail of chi-square with 1 degree of freedom, Q(1/2, x/2).
  function pChi(x) {
    const t=x/2;
    if(t<=0) return 1;
    const f=Math.exp(-t+0.5*Math.log(t)-0.5*Math.log(Math.PI));
    if(t<1.5) {
      let term=2,sum=2;
      for(let k=1;k<200;k++){term*=t/(0.5+k);sum+=term;if(term<1e-16*sum)break;}
      return Math.max(0,1-f*sum);
    }
    let b=t+0.5,c=1e100,d=1/b,h=d;
    for(let i=1;i<=200;i++){
      const a=-i*(i-0.5); b+=2;d=1/(a*d+b);c=b+a/c;
      const step=d*c;h*=step;
      if(Math.abs(step-1)<2e-15)break;
    }
    return f*h;
  }
  function compare(rows,arm) {
    const experimental=r=>arm(r)==='Experimental';
    const test=km(rows.filter(experimental)),control=km(rows.filter(r=>!experimental(r)));
    let n1=test.N,n0=control.N,u=0,v=0;
    const ledger=[];
    for(const x of groupTimes(rows)) {
      const d=x.events.length,d1=x.events.filter(experimental).length,n=n0+n1;
      const c1=x.censors.filter(experimental).length;
      if(d) {
        const e=d*n1/n, variance=n>1?d*n1*n0*(n-d)/(n*n*(n-1)):0;
        u+=d1-e; v+=variance;
        ledger.push({t:x.time,n1,n0,d1,d0:d-d1,d,e,variance});
      }
      n1-=d1+c1; n0-=d-d1+x.censors.length-c1;
    }
    const chisq=v>0?u*u/v:null;
    let beta=0,cox=null;
    if (ledger.some(x=>x.n0&&x.d1)&&ledger.some(x=>x.n1&&x.d0)) {
      for(let i=0;i<80;i++) {
        let score=0,info=0;
        for(const x of ledger) {
          const weighted=x.n1*Math.exp(beta), q=weighted/(x.n0+weighted);
          score+=x.d1-x.d*q; info+=x.d*q*(1-q);
        }
        if(info<=1e-12) break;
        const delta=score/info;
        if(Math.abs(delta)<1e-11) {
          const se=1/Math.sqrt(info);
          cox={beta,se,hr:Math.exp(beta),lower:Math.exp(beta-Z*se),upper:Math.exp(beta+Z*se),score,info};
          break;
        }
        beta+=Math.max(-3,Math.min(3,delta));
      }
    }
    return {test,control,ledger,u,v,chisq,p:chisq==null?null:pChi(chisq),cox};
  }
  function solid({baseline=50,nadir=35,current=42,newLesion=false,nonTarget=false}) {
    const delta=current-nadir,vsBase=100*(current-baseline)/baseline,vsNadir=nadir?100*delta/nadir:null;
    const pd=newLesion||nonTarget||(delta>=5 && current*100>=nadir*120);
    return {delta,vsBase,vsNadir,label:pd?'PD':current===0?'CR':current*100<=baseline*70?'PR':'SD'};
  }
  return {km,atRisk,at,compare,pChi,solid};
})();
