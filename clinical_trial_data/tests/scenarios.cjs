'use strict';
const {compute,Study:S,Stats:T}=require('../src/export.cjs');
const scenarios=[
  ['primary',{}],
  ['early cutoff',{cutoff:'2025-07-01'}],
  ['full follow-up',{cutoff:'2026-09-30'}],
  ['actual safety',{population:'SAF',cutoff:'2026-01-23'}],
  ['FLT3 ITD detected',{marker:'POSITIVE'}],
  ['stop before transplant',{transplant:'censor',censor:'contact'}],
  ['stop before subsequent therapy',{therapy:'censor',censor:'assessment'}],
  ['strict CR and gaps',{gap:'stop',response:'strict',failure:'landmark'}],
  ['two intercurrent events',{therapy:'censor',transplant:'censor',gap:'stop',population:'SAF'}]
];
function snapshot(k) {
  return {median:k.median,steps:k.steps.map(({time,n,d,c,S,lower,upper,relapse,deathCif})=>({time,n,d,c,S,lower,upper,relapse,deathCif}))};
}
const out=[];
for(const [scenario,p] of scenarios){
  const m=compute(p);
  for(const endpoint of Object.keys(S.endpoints)){
    const rows=m.adam.ADTTE.filter(r=>r.PARAMCD===endpoint&&S.eligible(m.patients[r.USUBJID].a,m.p));
    const arm=r=>S.arm(r,m.p);
    const fit=T.compare(rows,arm);
    const data=rows.map(r=>({t:r.AVAL,status:1-r.CNSR,arm:+(arm(r)==='Experimental'),cause:r.CNSR?0:r.EVNTDESC==='Hematologic relapse'?1:2}));
    out.push({scenario,endpoint,data,control:snapshot(fit.control),test:snapshot(fit.test),chi:fit.chisq,p:fit.p,cox:fit.cox});
  }
}
process.stdout.write(JSON.stringify(out));
