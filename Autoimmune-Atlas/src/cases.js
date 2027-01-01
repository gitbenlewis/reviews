'use strict';
function choose(options,selected,prefix,label='Choose a view'){
  return `<div class="pills" role="group" aria-label="${label}">${options.map(([key,text])=>`<a href="#${prefix}/${key}" ${String(key)===String(selected)?'aria-current="true"':''}>${escapeHTML(text)}</a>`).join('')}</div>`;
}
function profileLinks(ids){
  return `<div class="links">${ids.map(n=>profile(n)).filter(Boolean).map(p=>go('profile/'+p.id,p.name)).join('')}</div>`;
}
const caseTitle=id=>id==='ana'?'ANA positivity in a population survey':D.labs.find(s=>s.id===id).title;
function studyHead(i,title,deck){
  return `<div class="crumb">${go('labs','Investigations')} <span>/</span> ${pad(i)}</div><h1>${title}</h1><p class="deck">${deck}</p>`;
}
function antibodyCase(key){
  const group=D.antibody.find(x=>x.key===key||x.contrast?.key===key)||D.antibody[0],i=D.antibody.indexOf(group);
  const item=group.contrast&&key===group.contrast.key?group.contrast:group;
  const first=item.measurements[0];
  const lead=item.lead||item.interpretation;
  return studyHead(1,'Antibody binding and tissue function',`${lead} <a class="primary-link" href="${D.sources[first.source].url}">${first.label}</a>`)+
    choose(D.antibody.map(v=>[v.key,v.label]),group.key,'case/antibody','Antibody setting')+
    (group.contrast?choose([[group.key,i?'AChR antibodies':group.name],[group.contrast.key,group.contrast.label]],item.key,'case/antibody','Compare mechanisms'):'')+
    `<div class="spread"><figure>${plate(item.key)}<figcaption>Figure 1${'abc'[i]}${group.contrast?(item===group?'i':'ii'):''} · Not to scale ${cite(item.refs)}</figcaption></figure>
    <section><h2>${item.name}</h2>${item.lead?`<p class="interpretation">${item.interpretation} ${cite(item.refs)}</p>`:''}
    ${observationLinks(item)}<p class="note">${item.limit} ${cite(item.refs)}</p>${profileLinks(item.profiles)}${group.contrast?go(i?'compare/21/22':'compare/10/11',i?'Compare muscle and nerve targets →':'Compare both thyroid diseases →'):''}</section></div>`+
    (i===2?anaStudy():'')+onward(i===2?'organ/kidney':'case/antibody/'+D.antibody[i+1].key,i===2?'Explore the kidney':D.antibody[i+1].name);
}
function signed(n){return (n>0?'+':'')+n.toFixed(1)}
function trialFigure(t){
  const rate=[100*t.active/t.total,100*t.control/t.placebo];
  return `<div class="plot"><div class="eyebrow">${t.trial} · ${t.measure} · Week 52</div><h3>Observed responders</h3>${['Anifrolumab','Placebo'].map((arm,i)=>{
    const n=i?t.control:t.active,total=i?t.placebo:t.total;
    return `<div class="pair"><span>${arm}</span><span>${n}/${total} &nbsp; <b>${rate[i].toFixed(1)}%</b></span></div><div class="track"><span style="width:${rate[i]}%;background:${i?'#b85532':'#13756d'}"></span></div>`;
  }).join('')}
  <div class="axis"><span>0%</span><span>50%</span><span>100%</span></div>
  <div class="values"><div><small>Crude difference</small><strong>${signed(rate[0]-rate[1])} pp</strong></div><div><small>Reported difference</small><strong>${signed(t.difference)} pp</strong></div></div>
  <p>Reported 95% confidence interval ${t.low} to ${t.high} percentage points (pp). ${cite(t.refs)}</p></div>`;
}
function tulipCase(key){
  const t=D.tulip[+key]||D.tulip[0],i=D.tulip.indexOf(t);
  return studyHead(3,'Two trials, two definitions of response','Adults with active systemic lupus erythematosus continued background therapy. Compare intravenous anifrolumab 300 mg with placebo within each study.')+
    choose(D.tulip.map((t,j)=>[j,`${t.trial} · ${t.measure} · ${t.role}`]),i,'case/tulip','Analysis')+
    `<div class="spread">${trialFigure(t)}<section><div class="eyebrow">${t.role} endpoint · ${t.measure}</div><h2>${t.analysis}</h2>
    <p>${t.detail} ${cite(t.refs)}</p><p>${t.measure==='BICLA'?'The BILAG-based Composite Lupus Assessment (BICLA) asks whether active organ systems improve without important worsening elsewhere.':'The SLE Responder Index-4 (SRI-4) requires a fall of at least four points on a disease activity scale and checks for worsening elsewhere.'} Both composites include other conditions, such as restrictions on additional medication. ${cite(['saph','tulip'])}</p>
    <details><summary>Observed and adjusted estimates</summary><p>${t.adjustedActive!=null?`The label reports adjusted arm estimates of ${t.adjustedActive.toFixed(1)}% and ${t.adjustedControl.toFixed(1)}%. `:''}The bars use simple division. Stratified analyses account for the groups used at randomization, including baseline activity, steroid use and interferon signature. Arm totals alone cannot recreate that adjustment. ${cite(['saph'])}</p></details>
    </section></div>`+
    `<p class="note">Changing the medication rules can change who counts as a responder. Reanalysis of the same participants does not supply independent replication. ${cite(t.refs)}</p>`;
}
