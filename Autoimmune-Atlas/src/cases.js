'use strict';
function choose(options,selected,prefix,label='Choose a view'){
  return `<div class="pills" role="group" aria-label="${label}">${options.map(([key,text])=>`<a href="#${prefix}/${key}" ${String(key)===String(selected)?'aria-current="true"':''}>${escapeHTML(text)}</a>`).join('')}</div>`;
}
function check(prompt,options,correct,answer){
  return `<div class="check"><strong>${escapeHTML(prompt)}</strong><div class="choices">${options.map((x,i)=>`<button type="button" data-answer="${i===correct}">${escapeHTML(x)}</button>`).join('')}</div><div class="feedback" aria-live="polite" hidden><strong></strong> ${escapeHTML(answer)}</div></div>`;
}
function profileLinks(ids){
  return `<div class="links">${ids.map(n=>profile(n)).filter(Boolean).map(p=>go('profile/'+p.id,p.name)).join('')}</div>`;
}
function studyHead(i,title,deck){
  return `<div class="crumb">${go('labs','Investigations')} <span>/</span> ${pad(i)}</div><h1>${title}</h1><p class="deck">${deck}</p>`;
}
function antibodyCase(key){
  const group=D.antibody.find(x=>x.key===key||x.contrast?.key===key)||D.antibody[0],i=D.antibody.indexOf(group);
  const item=group.contrast&&key===group.contrast.key?group.contrast:group;
  return studyHead(1,'What happens when an antibody binds?','Begin with the target. Predict a consequence, then check what the measurement can establish.')+
    choose(D.antibody.map(v=>[v.key,v.label]),group.key,'case/antibody','Antibody setting')+
    (group.contrast?choose([[group.key,i?'AChR antibodies':group.name],[group.contrast.key,group.contrast.label]],item.key,'case/antibody','Compare mechanisms'):'')+
    `<div class="spread"><figure>${plate(item.key)}<figcaption>Figure 1${'abc'[i]}${group.contrast?(item===group?'i':'ii'):''} · Schematic, not to scale ${cite(item.refs)}</figcaption></figure>
    <section><h2>${item.name}</h2>${check(item.question,item.options,item.correct,item.answer)}
    <details><summary>What else should we ask?</summary><p>${item.limit} ${cite(item.refs)}</p></details>${profileLinks(item.profiles)}${group.contrast?go(i?'compare/21/22':'compare/10/11',i?'Compare muscle and nerve targets →':'Compare both thyroid diseases →'):''}</section></div>`+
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
    <details><summary>Why can the numbers differ?</summary><p>${t.adjustedActive!=null?`The label reports adjusted arm estimates of ${t.adjustedActive.toFixed(1)}% and ${t.adjustedControl.toFixed(1)}%. `:''}The bars use simple division. Stratified analyses account for the groups used at randomization, including baseline activity, steroid use and interferon signature. Arm totals alone cannot recreate that adjustment. ${cite(['saph'])}</p></details>
    </section></div>`+
    check('Would a different analysis of the same people count as independent replication?',['Yes, if the percentage changes','No, the participants are reused'],1,'Switching medication rules can change who counts as a responder. It adds no new participants.');
}
