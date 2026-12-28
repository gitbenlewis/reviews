window.RccLabs=(()=>{
'use strict';

const evidence={
  sampling:D.sampling,diagnostics:D.specimens,oxygen:D.oxygen,structures:D.structures,
  cohorts:[...D.cohorts,...D.inputs],expression:D.programs,risk:[...D.scenarios,...D.contexts],
  course:D.visits,trials:D.trialReads
};
const unique=list=>[...new Set(list)];
const items=D.labs.map(row=>{
  const id=row.id.slice('e-lab-'.length);
  return {...row,id,refs:unique([...row.refs,...evidence[id].flatMap(r=>r.refs)])};
});
const byId=(rows,key)=>rows.find(r=>r.id===key);
const pick=(rows,key)=>byId(rows,key)||rows[0];
const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const integer=(value,min,max,initial)=>/^\d+$/.test(value)?limit(Number(value),min,max):initial;
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
const pct=(part,total)=>(100*part/total).toFixed(1)+'%';
const word=(n,name)=>n+' '+name+(n===1?'':'s');

function render(id,host,{esc,cite,replace}){
  const lab=byId(items,id);
  const args=location.hash.slice(1).split('/').slice(2).map(value=>{
    try{return decodeURIComponent(value);}catch{return '';}
  });
  const $=selector=>host.querySelector(selector);
  const all=selector=>Array.from(host.querySelectorAll(selector));
  const address=(...parts)=>replace(['labs',id,...parts].map(encodeURIComponent).join('/'));
  const refs=keys=>`<div class="source-line">Sources ${cite(unique(keys))}</div>`;
  const links=(...rows)=>`<div class="more-links">${rows.map(([route,label])=>`<a class="arrow" href="#${esc(route)}">${esc(label)}</a>`).join('')}</div>`;
  const opt=(value,name,active)=>`<option value="${esc(value)}"${String(value)===String(active)?' selected':''}>${esc(name)}</option>`;
  const select=(key,label,options)=>`<label class="control">${esc(label)}<select id="lr-${key}" data-key="${key}">${options}</select></label>`;
  const choose=(key,label,rows,active,text=r=>r.name)=>select(key,label,rows.map(r=>opt(r.id,text(r),active)).join(''));
  const btn=(key,value,label,pressed,disabled=false)=>`<button type="button" id="lr-${key}-${esc(value)}" data-key="${key}" value="${esc(value)}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}${disabled?' disabled':''}>${esc(label)}</button>`;
  const buttons=(key,title,rows,active)=>`<div class="lr-picks" role="group" aria-label="${esc(title)}">${rows.map(([v,n])=>btn(key,v,n,v===active)).join('')}</div>`;
  const heading=(label,title)=>`<div class="smallcap">${esc(label)}</div><h2>${esc(title)}</h2>`;
  const metric=(value,label)=>`<div><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  const facts=rows=>`<dl class="lr-facts">${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  const note=(label,text)=>`<section class="lr-observation"><h3>${esc(label)}</h3><p>${esc(text)}</p></section>`;
  const edge=(title,content)=>`<details class="lr-detail"><summary>${esc(title)}</summary>${content}</details>`;
  const panels=(a,b,cls='')=>`<div class="lr-duo ${cls}"><div>${a}</div><div>${b}</div></div>`;
  host.innerHTML='<div id="lr-work"></div><div class="lr-sr" role="status" id="lr-status"></div>'+
    `<aside class="constraint"><b>How to read this lab</b><p>${esc(lab.limitation)}</p>${refs(lab.refs)}</aside>`;
  const work=$('#lr-work');
  let onPick;
  const announce=text=>{$('#lr-status').textContent=text;};
  function show(html,summary,focusId){
    const last=document.activeElement;
    const oldId=focusId||(work.contains(last)&&last.id);
    const core=last?.dataset.core;
    work.innerHTML=html;
    const next=oldId?document.getElementById(oldId):core?$('button[data-core="'+core+'"]'):null;
    if(next&&!next.disabled)next.focus({preventScroll:!focusId});
    if(summary)announce(summary);
  }
  work.onclick=event=>{
    const control=event.target.closest('button[data-key],button[data-core]');
    if(control?.dataset.core)onPick('core',control.dataset.core);
    else if(control)onPick(control.dataset.key,control.value);
  };
  work.onchange=event=>{
    const input=event.target;
    if(input.dataset.key)onPick(input.dataset.key,input.value);
  };

  function sampling(){
    const regions=['A','B','C'],views=[['map','Kidney map'],['matrix','Test matrix'],['tree','Lineage tree']];
    let selected=args[0]==='none'?[]:regions.filter(s=>(/^[ABC]{1,3}$/.test(args[0])?args[0]:'A').includes(s));
    let view=views.some(r=>r[0]===args[1])?args[1]:'map';
    let answer=integer(args[2],0,2,null);
    let revealed=answer!==null&&args[3]==='reveal';
    const features=unique(D.sampling.map(r=>r.feature));
    const cells=(name,keys)=>D.sampling.filter(r=>r.feature===name&&keys.includes(r.region));
    function matrix(truth=false){
      const labels=truth?['Absent in simulation','Present in simulation']:['Assessed absent','Detected'];
      const columns=truth?regions:selected;
      if(!columns.length)return '<p class="lr-empty">Choose a region to see its test results.</p>';
      return `<table class="lr-matrix"><caption>${truth?'Simulated truth in all three regions':'Test results from selected cores'}</caption>
        <thead><tr><th scope="col">Event</th>${columns.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
        <tbody>${features.map(name=>`<tr><th scope="row">${esc(name==='Chromosome 3p'?'3p loss':name)}</th>${cells(name,columns).map(row=>{
          const x=truth?row.truth:row.call;
          return `<td data-call="${x}"><span aria-hidden="true">${x===null?'?':x?'●':'○'}</span><span class="lr-sr">${labels[x]||'Unknown, test failed'}</span></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>
        <div class="lr-legend"><span>● ${labels[1]}</span><span>○ ${labels[0]}</span>${truth?'':'<span>? Test failed</span>'}</div>`;
    }
    function lineage(){
      const branches=['Trunk','B and C','B only','C only'];
      const text=branches.map(branch=>unique(D.sampling.filter(r=>r.branch===branch).map(r=>r.feature==='Chromosome 3p'?'3p loss':r.feature)).join(' · '));
      return `<figure class="lr-tree"><svg viewBox="0 0 360 263" role="img" aria-label="Simulated tree. ${esc(text[0])} on the trunk, ${esc(text[1])} in B and C, ${esc(text[2])} in B only, ${esc(text[3])} in C only.">
        <g fill="none" stroke="#075f5d" stroke-width="3" stroke-linejoin="round">
          <path d="M180 42V70H50V203M180 70H233V143H158V203M233 143H307V203"/></g>
        <g text-anchor="middle" fill="#212c36" font-size="15" font-weight="600">
          <text x="180" y="29">${esc(text[0])}</text>
          <text x="233" y="114" stroke="#fcfaf6" stroke-width="10" paint-order="stroke">${esc(text[1])}</text>
          <text x="158" y="180" stroke="#fcfaf6" stroke-width="9" paint-order="stroke">${esc(text[2])}</text>
          <text x="307" y="180" stroke="#fcfaf6" stroke-width="9" paint-order="stroke">${esc(text[3])}</text>
          ${regions.map((name,i)=>`<g transform="translate(${[50,158,307][i]},224)"><circle r="20" fill="${selected.includes(name)?'#80283e':'white'}" stroke="#80283e" stroke-width="2"/>
            <text y="5" fill="${selected.includes(name)?'white':'#80283e'}">${name}</text></g>`).join('')}
        </g></svg><figcaption>Simulated ancestry. Filled circles mark sampled cores. Lines show descent, with no time scale.</figcaption></figure>`;
    }
    function draw(focusId){
      const n=selected.length;
      const sampled=D.sampling.filter(r=>selected.includes(r.region));
      const shared=features.filter(name=>n&&cells(name,selected).every(r=>r.call===1));
      const varied=features.filter(name=>{
        const v=cells(name,selected).map(r=>r.call);
        return v.includes(0)&&v.includes(1);
      });
      const gaps=sampled.filter(r=>r.call===null).length;
      const counts=`<div class="lr-numbers">${metric(1,'Fictional tumor')}${metric(n,'Cores selected')}${metric(gaps,'Failed tests')}</div>`;
      const summary=`<p>${n?`${n===1?'This core shows':'All selected cores show'} <b>${esc(new Intl.ListFormat('en').format(shared.map(k=>k==='Chromosome 3p'?'3p loss':'a change in '+k)))}</b>.`:'No samples selected.'}
       ${n===1?'One core cannot distinguish a founding event from a local one.':n?'Different valid calls for '+esc(varied.join(', '))+'.':''}</p>
       ${gaps?'<p>The PBRM1 assay in C failed. Leave it unknown even if another region tested positive.</p>':''}`;
      const feedback=answer===null?'':(answer===1?'Yes.':'Consider the sampled area.')+' A second core can uncover a regional difference within one tumor. Shared tests still cover only those regions.';
      const question=`<div class="lr-box"><div class="smallcap">Predict before looking</div>
        <h3>If you started with A alone, what could a second core add?</h3>
        <div class="lr-answers">${['It would prove all of A’s findings are universal.','It could reveal a change absent from A.','It would count as a second tumor.'].map((s,i)=>btn('guess',i,s,answer===i)).join('')}</div>
        ${answer===null?'<p class="quiet">Choose an answer to unlock the simulated tree.</p>':
          `<p>${esc(feedback)}</p>
           ${revealed?'':btn('reveal',1,'Reveal simulated ancestry')}`}</div>`;
      const coreBtns=`<div class="lr-picks" role="group" aria-label="Sampled regions">${regions.map(k=>btn('core',k,'Core '+k,selected.includes(k))).join('')}</div>`;
      const toolbar=`<div class="lr-tools">${buttons('view','Sampling display',views,view)}${btn('restart',1,'Start over')}</div>`;
      let fig=view==='map'?window.RccKidney.sampleMap(selected):view==='matrix'?matrix():revealed?lineage():question;
      let detail=view==='map'?matrix():view==='matrix'?question:revealed?matrix(true):matrix();
      show(toolbar+panels(
        `<div class="lr-plate">${view!=='map'?coreBtns:'<p class="lr-caption">Select A, B or C to add or remove a core.</p>'}${fig}</div>`,
        counts+summary+detail,'lr-core')+
        (view==='map'?question:'')+
        (revealed?`<div class="lr-compare" id="lr-truth" tabindex="-1">${heading('Simulated truth','The missing result matters')}
          <p>The PBRM1 change arose in the common ancestor of B and C. In the test matrix it can look unique to B. The failed assay in C keeps that claim unresolved.</p>
          ${view==='tree'?matrix():panels(lineage(),matrix(true))}</div>`:'')+
        links(['chapter/18','Read the sampling study'],['labs/cohorts/g-tracerx','Explore TRACERx'],['downloads/e-branches','Reproduce the calls']),
        'One tumor. '+word(n,'core')+'. '+word(gaps,'failed test')+'. '+(revealed?'Simulation revealed.':feedback),focusId);
    }
    onPick=(key,value)=>{
      if(key==='core')selected=regions.filter(r=>selected.includes(r)!==(r===value));
      if(key==='view')view=value;
      if(key==='guess')answer=+value;
      if(key==='reveal'){revealed=true;view='tree';}
      if(key==='restart'){selected=['A'];view='map';answer=null;revealed=false;}
      address(selected.join('')||'none',view,...(answer===null?[]:[answer,...(revealed?['reveal']:[])]));
      draw(key==='reveal'?'lr-view-tree':null);
    };
    draw();
  }

  function diagnostics(){
    let specimen=pick(D.specimens,args[0]),step=integer(args[1],1,4,1);
    let answer=step===4?integer(args[2],0,specimen.choices.length-1,null):null;
    function draw(focusId){
      const detail=D.diagnosticSteps.find(r=>r.specimenId===specimen.id);
      const clues=[['Presentation',specimen.presentation],['Morphology',detail.morphology],
        ['Clinical and family history',detail.history],['Specimen and test findings',specimen.findings]];
      const task=step===4?
        `<h3>${esc(specimen.question)}</h3><div class="lr-answers">${specimen.choices.map((s,i)=>btn('answer',i,s,i===answer)).join('')}</div>
          ${answer===null?'':note(answer===specimen.correct?'Supported by the findings':'Reconsider the findings',specimen.explanation)+
            `<p><b>Best interpretation</b><br>${esc(specimen.choices[specimen.correct])}</p>`+refs(specimen.refs)+
            btn('nextfile',1,'Next specimen')}`:
        `<h3>What remains uncertain?</h3><p>${[
          'Which diagnoses might fit the location? Decide what tissue you would need before reading the next observation.',
          'What else can have this appearance? Consider how much of the mass is represented.',
          'Which result could clarify the diagnosis? Decide what a negative or failed assay could exclude.'
        ][step-1]}</p>${btn('next',1,'Reveal '+clues[step][0].toLowerCase())}`;
      show(`<div class="lr-tools">${choose('file','Fictional specimen',D.specimens,specimen.id,
          r=>'File '+String(D.specimens.indexOf(r)+1).padStart(2,'0')+' · '+r.presentation.replace(/^Fictional /,''))}
          ${btn('start',1,'Read from the start')}</div>`+
        panels(`<ol class="lr-notes">${clues.slice(0,step).map(([name,text],i)=>`<li ${i===step-1?'id="lr-new" tabindex="-1"':''}>
          <div class="smallcap">${i+1} · ${esc(name)}</div><p>${esc(text)}</p></li>`).join('')}</ol>`,
          `<div class="lr-box"><div class="smallcap">Evidence ${step} of ${clues.length}</div>${task}</div>`)+
          links(['specimens/'+specimen.id,'Review this specimen'],['assays','Browse the tests'],['chapter/5','Read about classification']),
          answer===null?clues[step-1].join('. '):specimen.explanation,focusId);
    }
    onPick=(key,value)=>{
      if(key==='nextfile')specimen=D.specimens[(D.specimens.indexOf(specimen)+1)%D.specimens.length];
      if(key==='file')specimen=byId(D.specimens,value);
      step=key==='next'?step+1:key==='answer'?4:1;
      answer=key==='answer'?+value:null;
      address(specimen.id,step,...(answer===null?[]:[answer]));
      draw(['next','nextfile'].includes(key)?'lr-new':null);
    };
    draw();
  }

  function oxygen(){
    let mask=/^[01]{3}$/.test(args[0])?args[0]:'110';
    const controls=[['Oxygen','Low','Available'],['VHL protein','Absent','Functional'],['HIF-2 blockade','Off','On']];
    function draw(){
      const row=byId(D.oxygen,'m-oxygen-'+mask);
      const event=(number,label,action,enabled)=>`<li class="${enabled?'lr-open':''}"><span>${number}</span><div><b>${label}</b><p>${action}</p></div></li>`;
      const output=(name,active)=>`<div class="lr-output ${active?'lr-open':''}"><strong>${name}</strong><b>${active?'Pairing possible':'Pairing suppressed'}</b>
        <p>${active?'Stabilized α can pair with ARNT.':!row.stabilized?'Little α remains.':'The selected block prevents this complex from forming.'}</p></div>`;
      show(`<div class="lr-three">${controls.map(([label,no,yes],i)=>`<div class="lr-switch"><b>${label}</b>
        ${buttons('bit'+i,label,[['0',no],['1',yes]],mask[i])}</div>`).join('')}</div>`+
        panels(`<ol class="lr-events">
          ${event(1,'Mark HIF-α',row.hydroxylation?'Oxygen permits prolyl hydroxylation.':'Low oxygen limits the hydroxylation mark.',row.hydroxylation)}
          ${event(2,'Recognize the mark',row.turnover?'VHL binds the marked substrate.':row.vhl==='Absent'?'No functional VHL protein is present.':'VHL is present, but HIF-α lacks the hydroxylation mark needed for recognition.',row.turnover)}
          ${event(3,'Determine protein abundance',row.stabilized?'HIF-1α and HIF-2α are stabilized.':'Ubiquitination directs both α subunits toward degradation.',row.stabilized)}
        </ol>`,`<div class="lr-plate"><p class="lr-caption">Can the remaining α subunit pair with ARNT?</p>
          ${output('HIF-1',row.hif1Active)}${output('HIF-2',row.hif2Active)}</div>`)+
        note(row.stabilized?'Protein persists':'Protein turns over',row.explanation)+refs(row.refs)+
        `<div class="lr-tools">${btn('preset','100','Try VHL loss in oxygen') }${btn('preset','101','Then block HIF-2')}${btn('preset','110','Reset')}</div>`+
        links(['labs/structures/1LM8/111','Inspect the oxygen mark'],['labs/structures/7W80','See the inhibitor pocket'],['chapter/7','Read about ARNT']),
        row.explanation);
    }
    onPick=(key,value)=>{
      const index=+key.slice(-1);
      mask=key==='preset'?value:mask.slice(0,index)+value+mask.slice(index+1);
      address(mask);
      draw();
    };
    draw();
  }

  function risk(){
    let scenario=pick(D.scenarios,'e-extent-'+(args[0]||'mid'));
    let nodal=args[1]==='N1'?'N1':'N0';
    let context=pick(D.contexts,'e-context-'+args[2]);
    const contextKey=()=>context.id.slice('e-context-'.length);
    function draw(){
      const t=scenario.category,m=context.metastasis;
      const group=m==='M1'||t==='T4'?'IV':nodal==='N1'||t.startsWith('T3')?'III':t.startsWith('T2')?'II':'I';
      const why=m==='M1'?'Distant spread establishes stage IV, including a history of resected metastasis in this example.':
        t==='T4'?'Local extension beyond the fascial boundary places this primary in stage IV even without a distant site.':
        nodal==='N1'?'Regional node involvement with T1–T3 disease and M0 places the tumor in stage III.':
        t.startsWith('T3')?'T3 disease with N0 M0 belongs to stage III. Venous growth alone need not imply distant spread.':
        'With N0 M0 and a confined primary, the T category determines the group.';
      const settings=D.contexts.filter(r=>r.metastasis===m);
      const controls=`<div class="lr-stack">
        ${choose('extent','Primary tumor · diameter and extent',D.scenarios,scenario.id,r=>r.sizeCm+' cm · '+r.extent)}
        <section class="lr-switch"><b>Regional nodes</b>${buttons('nodes','Regional nodes',[['N0','N0 · Negative'],['N1','N1 · Involved']],nodal)}</section>
        <section class="lr-switch"><b>Distant spread at staging</b>${buttons('spread','Distant spread',[['M0','M0 · None'],['M1','M1 · Present']],m)}</section>
        ${choose('setting','Clinical setting after staging',settings,context.id)}
      </div>`;
      const label=t+' '+nodal+' '+m;
      show(panels(controls,`<div class="lr-box">${heading('Fictional staging example','Stage '+group)}
          <div class="lr-tnm">${[t,nodal,m].map((s,i)=>metric(s,['Primary','Nodes','Distant'][i])).join('')}</div>
          <p>${esc(scenario.explanation)} ${esc(why)}</p>${refs(scenario.refs)}</div>`)+
        `<div class="lr-compare">${heading('Which question fits the setting?',context.model)}
          <p>${esc(context.features)}</p><p>${esc(context.caution)}</p>${refs(context.refs)}</div>`+
        links(['chapter/21','Review TNM'],['chapter/24','Read recurrence models'],['chapter/26','Interpret metastatic risk'],['cases/e-m1','After metastasectomy']),
        label+' · Stage '+group+'. '+context.model);
    }
    onPick=(key,value)=>{
      if(key==='extent')scenario=byId(D.scenarios,value);
      if(key==='nodes')nodal=value;
      if(key==='spread'&&context.metastasis!==value)context=D.contexts.find(r=>r.metastasis===value);
      if(key==='setting')context=byId(D.contexts,value);
      address(scenario.id.slice('e-extent-'.length),nodal,contextKey());
      draw();
    };
    draw();
  }

  function course(){
    const histories=D.visits.filter(v=>v.month===0);
    let series=histories.find(v=>v.series===args[0])||histories[0];
    const visits=()=>D.visits.filter(r=>r.series===series.series);
    let index=integer(args[1],0,visits().length-1,0);
    function chart(key,label,unit,ceiling){
      const rows=visits(),max=rows.at(-1).month;
      const x=r=>26+296*r.month/max,y=r=>135-114*r[key]/ceiling;
      const describe=r=>'Month '+r.month+' · '+(r[key]===null?'Missed':r[key].toFixed(key==='egfr'?0:1));
      const shown=rows.slice(0,index+1),summary=shown.map(describe).join('. ');
      const points=shown.map((r,i)=>{
        const prev=rows[i-1],next=shown[i+1];
        const shift=prev&&x(r)-x(prev)<30?5:next&&x(next)-x(r)<30?-5:0;
        if(r[key]===null)return `<line x1="${x(r)}" x2="${x(r)}" y1="46" y2="135" stroke="#99451c" stroke-dasharray="4 3"/><text x="${x(r)}" y="35" fill="#99451c">?</text>`;
        const line=prev&&prev[key]!==null?`<line x1="${x(prev)}" y1="${y(prev)}" x2="${x(r)}" y2="${y(r)}" stroke="#075f5d" stroke-width="2.4"/>`:'';
        return line+`<circle cx="${x(r)}" cy="${y(r)}" r="${i===index?6:4}" fill="${i===index?'#80283e':'#075f5d'}"/><text x="${x(r)+shift}" y="${y(r)-11}">${r[key].toFixed(key==='egfr'?0:1)}</text>`;
      }).join('');
      return `<figure class="lr-chart"><figcaption><b>${label}</b> · ${unit}</figcaption>
        <svg viewBox="0 0 350 181" role="img" aria-label="${esc(label+'. '+unit+'. '+summary)}"><g text-anchor="middle" font-size="13" fill="#212c36">
          <path d="M10 135H339" stroke="#b9b8b0"/>
          ${points}
          ${rows.map(r=>`<text x="${x(r)}" y="152">${r.month}</text>`).join('')}<text x="175" y="174">Months from baseline</text>
        </g></svg></figure>`;
    }
    function draw(){
      const rows=visits(),r=rows[index],missing=r.egfr===null;
      show(`<div class="lr-tools">${buttons('series','Fictional timeline',histories.map(h=>[h.series,h.name]),series.series)}</div>
        <div class="lr-months" role="group" aria-label="Choose visit">${rows.map((s,i)=>btn('visit',i,i?'Month '+s.month:'Baseline',index===i)).join('')}</div>
        ${panels(`<div class="lr-box">${heading('Fictional visit '+(index+1)+' of '+rows.length,r.time)}
          ${facts([['Imaging',r.imaging],['Symptoms',r.symptom],['Estimated filtration',missing?'Missing':r.egfr+' mL/min/1.73 m²'],['Hemoglobin',missing?'Missing':r.hemoglobin.toFixed(1)+' g/dL']])}
          <div class="lr-tools">${btn('back',1,'Earlier visit',undefined,!index)}${btn('forward',1,'Next visit',undefined,index===rows.length-1)}</div></div>`,
        note(missing?'This visit is missing':'Interpret the visit',r.interpretation)+refs(r.refs)+
          '<p class="lr-caption">eGFR estimates how quickly the kidneys filter blood, adjusted for body surface area. Hemoglobin carries oxygen in red blood cells.</p>')}
        ${panels(chart('egfr','Estimated filtration (eGFR)','mL/min/1.73 m²',100),chart('hemoglobin','Hemoglobin','g/dL',17))}
        <p class="lr-caption">Dots are observations. Lines only connect adjacent recorded visits. A question mark marks a missed visit. Later values appear as you advance.</p>`+
        links(['chapter/23','Kidney function'],['chapter/30','Interpreting side effects'],['cases/e-renal','Explore a separate renal case']),
        r.time+'. '+r.imaging+'. '+r.interpretation);
    }
    onPick=(key,value)=>{
      if(key==='series'){series=histories.find(r=>r.series===value);index=0;}
      if(key==='visit')index=+value;
      if(key==='back')index--;
      if(key==='forward')index++;
      address(series.series,index);
      draw();
      if((key==='back'&&!index)||(key==='forward'&&index===visits().length-1))$('#lr-visit-'+index).focus();
    };
    draw();
  }

  function trials(){
    const prompts=D.trialReads;
    const first=byId(D.trials,args[0])||byId(D.trials,prompts[0].first);
    const related=prompts.find(r=>[r.first,r.second].includes(first.id));
    const partner=(related&&byId(D.trials,related.first===first.id?related.second:related.first))||
      D.trials.find(r=>r.id!==first.id&&r.registry===first.registry&&/^NCT/.test(r.registry))||
      D.trials.find(r=>r.id!==first.id&&r.setting===first.setting)||D.trials.find(r=>r.id!==first.id);
    let pair=[first,byId(D.trials,args[1])||partner];
    if(pair[0]===pair[1])pair[1]=partner;
    let open=args[2]==='open';
    function draw(){
      const [a,b]=pair;
      const guided=prompts.find(r=>[r.first,r.second].every(v=>pair.some(t=>t.id===v)));
      const same=a.registry===b.registry&&/^NCT\d{8}$/.test(a.registry);
      const key=same?'Shared registration · '+a.registry:'Check the study populations';
      const msg=same?'These reports share a trial. Look for repeated follow-up, a nested subgroup, a different arm or a different endpoint before counting participants.':
        a.registry===b.registry?'These records share a cohort description. Check for overlapping participants.':
        'These reports have different study records. Their individual percentages do not measure a head-to-head treatment effect.';
      const compare=`<div class="lr-tools">${select('prompt','Worked comparisons',opt('','Select a comparison',!guided?'':null)+prompts.map((r,i)=>opt(r.id,(i+1)+' · '+r.question,guided?.id)).join(''))}
         ${btn('swap',1,'Swap reports')}</div>
        <div class="lr-duo lr-select-pair">${pair.map((row,i)=>choose('trial'+i,'Report '+(i?'B':'A'),D.trials,row.id,r=>r.study+' · '+r.endpoint)).join('')}</div>`;
      const guide=guided?`<section class="lr-comparison">${heading('Read the comparison',guided.question)}
        ${btn('why',1,open?'Hide explanation':'Show explanation',open)}
        ${open?`<p>${esc(guided.answer)}</p>${refs(guided.refs)}`:''}</section>`:'';
      const tag=i=>`<span class="lr-tag">${i?'B':'A'}</span>`;
      const labels=pair.map((r,i)=>`<div>${tag(i)} <b>${esc(r.study)}</b></div>`).join('');
      const identity=`<div class="lr-pair-head">${labels}</div>`;
      const fields=[
        ['Study and design',r=>r.registry+' · '+(/^\d/.test(r.phase)?'Phase ':'')+r.phase+' · '+r.design],
        ['Setting and histology',r=>r.setting+' · '+r.biomarker],['Eligibility and prior therapy',r=>r.population],
        ['Regimen',r=>r.regimen],['Comparator',r=>r.comparator],['Endpoint',r=>r.endpoint],
        ['Assessment',r=>r.assessment],['Timing',r=>r.cutoff],['Result or protocol status',r=>r.estimate],
        ['Uncertainty',r=>r.uncertainty],['Safety',r=>r.safety],['Limits',r=>r.limitation]
      ];
      const table=fields.map(([label,get])=>`<section class="lr-pair-row"><h3>${label}</h3><div>
        ${pair.map((r,i)=>`<p>${tag(i)} ${esc(get(r))}</p>`).join('')}</div></section>`).join('');
      const details=pair.map((r,i)=>`<div>${tag(i)} <a href="#trials/${r.id}">${esc(r.study)}</a>${refs(r.refs)}</div>`);
      show(compare+note(key,msg)+guide+identity+table+panels(...details)+
        links(['chapter/30','Assess study evidence'],['downloads/e-endpoints','Reproduce a label comparison']),a.study+'. '+b.study+'. '+key+(open&&guided?'. '+guided.answer:''));
    }
    onPick=(key,value)=>{
      if(key==='prompt'){
        const read=byId(prompts,value);
        if(read)pair=[byId(D.trials,read.first),byId(D.trials,read.second)];
      }
      if(key==='swap')pair.reverse();
      if(key.startsWith('trial')){
        const index=+key.slice(-1);
        if(pair[1-index].id===value)pair.reverse();
        else pair[index]=byId(D.trials,value);
      }
      open=key==='why'&&!open;
      address(...pair.map(r=>r.id),...(open?['open']:[]));
      draw();
    };
    draw();
  }

  function cohorts(){
    const projects={'g-kirc':'g-hist-clear','g-kirp':'g-hist-pap','g-kich':'g-hist-chromo'};
    const genes=unique(D.mutations.map(r=>r.gene));
    let study=byId(D.cohorts,args[0])||byId(D.cohorts,'g-integrated');
    let left,right,group,selection,gene,observation;
    const avail=()=>D.availability.filter(a=>a.cohortId===study.id);
    const measurements=()=>D.observations.filter(r=>r.cohortId===study.id);
    function init([one,two,three]=[]){
      const files=avail();
      if(files.length){
        left=files.some(r=>r.assay===one)?one:'copy';
        right=files.some(r=>r.assay===two&&two!==left)?two:left==='rna'?'rppa':'rna';
      }else if(study.id==='g-integrated'){
        group=byId(D.histology,one)||byId(D.histology,'g-hist-clear');
        selection=two==='joint'?'joint':'maf';
        gene=genes.includes(three)?three:'VHL';
      }else observation=pick(measurements(),one);
    }
    init(args.slice(1));
    const bar=(label,a,b,unit)=>`<div class="lr-bar"><span>${esc(label)}</span>
       <b>${fmt(a)} / ${fmt(b)} ${esc(unit)} · ${pct(a,b)}</b>
       <div aria-hidden="true"><i style="width:${100*a/b}%"></i></div></div>`;
    function project(){
      const files=avail();
      const match=D.overlaps.find(o=>o.cohortId===study.id&&[o.left,o.right].includes(left)&&[o.left,o.right].includes(right));
      const control=(k,label,val,exclude)=>select(k,label,files.filter(r=>r.assay!==exclude).map(r=>opt(r.assay,r.label,val)).join(''));
      const a=files.find(r=>r.assay===left),b=files.find(r=>r.assay===right);
      const meta=byId(D.inputs,'g-files'),hist=byId(D.histology,projects[study.id]);
      const summary=fmt(match.both)+' of '+fmt(match.eligible)+' cases have files in both sets.';
      const html=panels(control('left','First file set',left),control('right','Second file set',right,left))+
        panels(`<div class="lr-box">${heading('Cases with matching files',summary)}
            ${[a,b].map(r=>bar(r.label,r.available,r.eligible,'cases')+`<p class="lr-caption">${r.missing} without this file type</p>`).join('')}
            ${bar('Both file sets',match.both,match.eligible,'cases')}</div>`,
          `<div class="lr-plate"><div class="smallcap">Count each case once</div>
          <div class="lr-partition">${metric(a.available-match.both,a.label+' only') }${metric(match.both,'Both sets')}
          ${metric(match.neither,'Neither set') }${metric(b.available-match.both,b.label+' only')}</div>
          <p><b>${a.available} + ${b.available} − ${match.either} = ${match.both}</b></p>
          <p>The union includes ${match.either} cases with either file type. Subtract it from the sum of the file sets to recover the overlap.</p></div>`)+
        `<p class="lr-caption">${esc(meta.release)} · Retrieved ${esc(meta.retrieved)}. Gene frequencies are unavailable from file counts.</p>`+
        edge('Inspect the two GDC filters', [a,b].map(r=>`<p>${esc(r.label)}</p><code>${esc(r.filter)}</code>`).join(''))+
        note('A separate population in the paper',`This project lists ${study.people} cases. The publication classifies ${hist.eligible} tumors in its ${hist.histology.toLowerCase()} group after review. A submission can change groups or be excluded. These are different selections.`)+
        refs([...a.refs,...b.refs,...hist.refs])+links(['labs/cohorts/g-integrated/'+hist.id+'/maf/VHL','Use the publication’s selection rules']);
      return {html,summary,path:[left,right]};
    }
    function publication(){
      const counts=D.mutations.filter(r=>r.groupId===group.id&&r.gene===gene);
      const current=counts.find(r=>r.selection===selection);
      const other=counts.find(r=>r.selection!==selection);
      const projectId=Object.keys(projects).find(k=>projects[k]===group.id)||'g-kirp';
      const portal=byId(D.cohorts,projectId);
      const label=selection==='maf'?'Mutation file':'Mutation file, copy number and RNA';
      const summary=`${current.annotated} of ${current.included} included tumors list a ${gene} event (${pct(current.annotated,current.included)}).`;
      const html=`<div class="lr-three">${choose('histology','Published group',D.histology,group.id,r=>r.histology)}
         ${select('selection','Required data',opt('maf','Mutation file (MAF)',selection)+opt('joint','MAF + copy number + RNA',selection))}
         ${select('gene','Gene in Table S1',genes.map(k=>opt(k,k,gene)).join(''))}</div>`+
        panels(`<div class="lr-box">${heading(group.histology+' · '+group.eligible+' eligible',summary)}
          <div class="lr-numbers">${metric(current.annotated,'Listed')}${metric(current.unlisted,'Unlisted')}${metric(current.excluded,'Excluded')}</div>
          <p>${esc(label)} includes ${current.included} tumors. The other rule includes ${other.included}, with ${other.annotated} entries for ${esc(gene)}.</p>
          <p>A blank gene field among MAF inclusions means no listed event. It does not prove adequate coverage at that gene.</p></div>`,
          `<div class="lr-plate"><div class="smallcap">Within this histology</div>
            ${[['maf','Mutation annotation file'],['copy','Copy number'],['rna','Messenger RNA'],['mirna','MicroRNA'],['joint','MAF, copy number and messenger RNA']].map(([k,l])=>bar(l,group[k],group.eligible,'tumors')).join('')}
          </div>`)+
        note('Project versus publication',`${portal.name} lists ${portal.people} project cases. The reviewed ${group.histology.toLowerCase()} group has ${group.eligible} tumors. Fifteen clear cell submissions moved into the chromophobe group. The study’s historical papillary categories are nested within papillary combined.`)+
        refs([...current.refs,...group.refs,...portal.refs])+
        links(['labs/cohorts/'+portal.id,'Explore this project’s files'],['downloads/e-eligibility','Reproduce the VHL example']);
      return {html,summary,path:[group.id,selection,gene]};
    }
    function published(){
      const rows=measurements(),r=observation;
      const number=x=>fmt(x.count)+(x.eligible===null?'':' / '+fmt(x.eligible))+' '+x.unit;
      const summary=r.measurement+' · '+number(r);
      const html=choose('observation','Published measurement',rows,r.id,x=>x.measurement)+
        panels(`<div class="lr-box">${heading(r.population,number(r))}
          ${r.eligible===null?'<p>This row reports a count. No percentage is calculated here.</p>':bar(r.measurement,r.count,r.eligible,r.unit)}
          <p>${esc(r.interpretation)}</p>${refs(r.refs)}</div>`,
          `<div class="lr-plate"><div class="smallcap">Other counting units in the study</div><div class="lr-list">${rows.map(x=>
          btn('measure',x.id,x.measurement+' · '+number(x),x===r)).join('')}</div></div>`);
      const routes={'g-cptac':['labs/expression','Inspect gene-level summaries'],'g-tracerx':['labs/sampling','Try regional sampling'],
        'g-metastasis':['chapter/19','Trace metastatic spread'],'g-spatial':['chapter/20','Read the spatial study']};
      return {html:html+links(routes[study.id]),summary,path:[r.id]};
    }
    function draw(save){
      const {html,summary,path}=avail().length?project():study.id==='g-integrated'?publication():published();
      show(`<div class="lr-cohort">${choose('cohort','Study or project',D.cohorts,study.id)}
        <div>${heading(study.study,fmt(study.people)+' '+study.unit)}<p>${esc(study.scope)}</p></div></div>`+html+
        `<section class="lr-compare"><h3>How this group was counted</h3><p>${esc(study.basis)}</p>
        <p>${esc(study.limitation)}</p>${refs(study.refs)}</section>`,study.name+'. '+summary);
      if(save)address(study.id,...path);
    }
    onPick=(key,value)=>{
      if(key==='cohort'){study=byId(D.cohorts,value);init();}
      if(key==='left'){if(value===right)right=left;left=value;}
      if(key==='right')right=value;
      if(key==='histology')group=byId(D.histology,value);
      if(key==='gene')gene=value;
      if(key==='selection')selection=value;
      if(key==='observation'||key==='measure')observation=byId(measurements(),value);
      draw(true);
    };
    draw(false);
  }

  function expression(){
    let mode=args[0]==='mixture'?'mixture':'data';
    let program=pick(D.programs,args[1]);
    const genes=()=>program===D.programs[0]?D.pairs:D.pairs.filter(r=>r.programs.includes(program.name));
    let subset=genes(),gene=subset.find(r=>r.symbol===(args[2]||'HK2'))||subset[0];
    let tumor=mode==='mixture'?integer(args[1],0,100,60):60;
    let vascular=mode==='mixture'?integer(args[2],0,100-tumor,Math.min(25,100-tumor)):25;
    const modes=[['data','Published measurements'],['mixture','Fictional mixture']];
    const save=()=>mode==='mixture'?address(mode,tumor,vascular):address(mode,program.id,gene.symbol);
    const toggle=()=>buttons('mode','Expression data source',modes,mode);
    const matching=text=>subset.filter(r=>r.symbol.toUpperCase().includes(text.toUpperCase().trim()));
    function plot(){
      const canvas=$('#lr-rho'),size=420,ctx=canvas.getContext('2d');
      const scale=canvas.width/size;
      const x=r=>57+168*(1+r.normalRho),y=r=>358-168*(1+r.tumorRho);
      ctx.scale(scale,scale);
      ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
      ctx.font='16px system-ui';ctx.textAlign='center';
      for(const val of [-1,-.5,0,.5,1]){
        const u=x({normalRho:val}),v=y({tumorRho:val});
        ctx.strokeStyle=val===0?'#a7b2b0':'#e4e4df';
        ctx.beginPath();ctx.moveTo(57,v);ctx.lineTo(393,v);ctx.moveTo(u,22);ctx.lineTo(u,358);ctx.stroke();
        ctx.fillStyle='#384951';ctx.fillText(String(val),u,381);ctx.fillText(String(val),34,v+5);
      }
      ctx.fillText('Adjacent kidney · correlation',225,410);
      ctx.save();ctx.translate(13,190);ctx.rotate(-Math.PI/2);ctx.fillText('Tumor · correlation',0,0);ctx.restore();
      ctx.beginPath();ctx.setLineDash([5,5]);ctx.moveTo(57,358);ctx.lineTo(393,22);ctx.strokeStyle='#928474';ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle=subset.length>500?'rgba(7,95,93,.16)':'rgba(7,95,93,.73)';
      for(const p of subset){
        ctx.beginPath();ctx.arc(x(p),y(p),subset.length>500?2.1:3.6,0,2*Math.PI);ctx.fill();
      }
      ctx.beginPath();ctx.arc(x(gene),y(gene),7,0,2*Math.PI);ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle='#80283e';ctx.fill();ctx.beginPath();ctx.arc(x(gene),y(gene),10,0,2*Math.PI);ctx.strokeStyle='#80283e';ctx.lineWidth=1.5;ctx.stroke();
      canvas.onclick=e=>{
        const r=canvas.getBoundingClientRect(),mx=(e.clientX-r.left)*size/r.width,my=(e.clientY-r.top)*size/r.height;
        let d=16,candidate;
        for(const p of subset){
          const dist=Math.hypot(x(p)-mx,y(p)-my);
          if(dist<d){d=dist;candidate=p;}
        }
        if(candidate){gene=candidate;save();draw();}
      };
    }
    function read(){
      const summary=`${gene.symbol} · Tumor correlation ${gene.tumorRho}, adjacent kidney ${gene.normalRho}.`;
      const options=rows=>rows.map(r=>opt(r.symbol,r.symbol,gene.symbol)).join('');
      const groups=gene.programs.length?gene.programs.join(', '):'No membership marked in these 15 lists';
      const source=byId(D.cohorts,'g-cptac');
      show(toggle()+`<div class="lr-three">
        ${choose('program','Gene set from Table S4',D.programs,program.id,r=>r.name+' ('+fmt(r.genes)+')')}
        <label class="control">Find a symbol in this set<input id="lr-symbol" type="search" placeholder="Try HK2 or VEGFA" autocomplete="off" spellcheck="false" aria-describedby="lr-matches"></label>
        ${select('symbol-pick','Select a gene',options(subset))}
      </div><p id="lr-matches" class="lr-caption" role="status">${fmt(subset.length)} genes in this set. Missing symbols have no entry here.</p>`+
        panels(`<figure class="lr-scatter"><canvas width="840" height="840" id="lr-rho" role="img" aria-label="${esc(summary)} Each point is one gene. The diagonal marks equal correlations."></canvas>
          <figcaption>Each point represents one gene. The ring marks ${esc(gene.symbol)}. Above the diagonal, Spearman ρ is higher in tumor. Select a nearby point or use the gene selector.</figcaption></figure>`,
        `<div class="lr-box">${heading('CPTAC · Clear cell RCC',gene.symbol)}
          <table class="lr-matrix lr-values"><caption>RNA and protein ranks across specimens</caption>
            <thead><tr><th>Spearman ρ</th><th>Tumor</th><th>Adjacent</th></tr></thead>
            <tbody><tr><th scope="row">${esc(gene.symbol)}</th><td>${gene.tumorRho}</td><td>${gene.normalRho}</td></tr>
            <tr><th scope="row">Set median</th><td>${program.tumorMedian}</td><td>${program.normalMedian}</td></tr></tbody>
          </table>
          <p class="lr-caption">These correlations rank 103 tumors or 72 adjacent tissues within each gene. Values near 1 mean similar ranks and values near −1 mean reverse ordering. Values near zero indicate little rank agreement.</p>
          <div class="lr-numbers lr-changes">${metric(gene.rnaLog2FC,'RNA log₂ change') }${metric(gene.proteinLog2FC,'Protein log₂ change')}</div>
          <p>Tumor relative to adjacent tissue. One log₂ unit is a twofold change within an assay. These contrasts measure a different property from correlation.</p>
          <p><b>Table S4 lists</b><br>${esc(groups)}</p>${refs(gene.refs)}</div>`)+
        note('Which pairs were included?',source.basis+' '+source.limitation)+
        links(['labs/cohorts/g-cptac','Review tissue selection'],['downloads/e-pairs','Reproduce medians'],['chapter/17','Read about paired assays']),summary);
      const input=$('#lr-symbol'),menu=$('#lr-symbol-pick');
      input.oninput=()=>{
        const rows=matching(input.value),one=rows.find(r=>r.symbol.toUpperCase()===input.value.toUpperCase().trim());
        const first=one||rows[0];
        menu.innerHTML=(rows.length&&!rows.includes(gene)?'<option value="">Choose a matching gene</option>':'')+options(rows);
        menu.disabled=!rows.length;
        $('#lr-matches').textContent=first?(rows.length===1?'One match':fmt(rows.length)+' matches')+'. Enter selects '+first.symbol+'. Displaying '+gene.symbol+'.':'No match in this set. Still displaying '+gene.symbol+'.';
        input.onkeydown=e=>{
          if(e.key==='Enter'&&first){e.preventDefault();gene=first;save();draw();}
        };
      };
      plot();
    }
    function updateMix(){
      const immune=100-tumor-vascular;
      const value=r=>(r.tumor*tumor+r.vascular*vascular+r.immune*immune)/100;
      $('#lr-tumor').value=tumor;
      $('#lr-vascular').value=vascular;
      $('#lr-tumor-value').textContent=tumor+'%';
      $('#lr-vascular-value').textContent=vascular+'%';
      $('#lr-immune-value').textContent=immune+'%';
      $('#lr-stack').innerHTML=[tumor,vascular,immune].map(p=>`<span style="width:${p}%"></span>`).join('');
      for(const r of D.mixture){
        const meter=document.getElementById(r.id);
        const v=value(r);
        meter.querySelector('b').textContent=v.toFixed(2);
        meter.querySelector('i').style.width=v+'%';
      }
    }
    function mix(){
      const slider=(key,label,value)=>`<label class="lr-range">${label} <output id="lr-${key}-value" for="lr-${key}">${value}%</output>
        <input type="range" id="lr-${key}" data-key="${key}" min="0" max="100" value="${value}"></label>`;
      const assay=name=>`<div class="lr-box"><h3>${name} · arbitrary units</h3>
        ${D.mixture.filter(r=>r.assay===name).map(r=>`<div class="lr-bar" id="${r.id}"><span>${esc(r.marker)}</span>
          <b></b><div aria-hidden="true"><i></i></div></div>`).join('')}</div>`;
      show(toggle()+note('Fictional cell profiles','Hold the signal per cell constant. Vary the proportions of three cell types. Immune cells make up the remainder. At a total above 100%, the slider you move takes priority.')+
        `<div class="lr-three">${slider('tumor','Tumor',tumor)}${slider('vascular','Vascular',vascular)}
          <div class="lr-range">Immune <output id="lr-immune-value"></output>${btn('mixreset',1,'Reset fractions')}</div>
        </div>
        <div id="lr-stack" aria-hidden="true"></div>`+
        panels(assay('RNA'),assay('Protein'))+
        edge('Inspect the assumed cell profiles',`<p>Multiply each cell type’s signal by its fraction, then add the three contributions. Compare changes within one assay only. Each profile and its arbitrary units are fictional.</p>
           ${D.mixture.map(r=>`<p><b>${esc(r.assay)} · ${esc(r.marker)}</b><br>Tumor ${r.tumor} · Vascular ${r.vascular} · Immune ${r.immune}</p>`).join('')}`)+
        links(['chapter/20','Read about tissue neighborhoods'],['labs/cohorts/g-spatial','Inspect the spatial study']),'Fictional mixture');
      updateMix();
      for(const el of all('input[type=range]'))el.oninput=()=>onPick(el.dataset.key,el.value,false);
    }
    function draw(){if(mode==='mixture')mix();else read();}
    onPick=(key,value,commit=true)=>{
      if(key==='mode')mode=value;
      if(key==='program'){
        program=byId(D.programs,value);
        subset=genes();
        if(!subset.includes(gene))gene=subset[0];
      }
      if(key==='symbol-pick'&&value)gene=subset.find(r=>r.symbol===value);
      if(key==='tumor'){tumor=+value;vascular=Math.min(vascular,100-tumor);}
      if(key==='vascular'){vascular=+value;tumor=Math.min(tumor,100-vascular);}
      if(key==='mixreset'){tumor=60;vascular=25;}
      if(commit)save();
      if(['tumor','vascular','mixreset'].includes(key))updateMix();
      else draw();
    };
    draw();
  }

  function structures(){
    let model=D.structures.find(m=>m.pdb===args[0])||D.structures[0];
    const positions=()=>D.measurements.filter(r=>r.pdb===model.pdb);
    let current=positions().find(r=>String(r.position)===args[1])||positions().find(r=>r.position===model.defaultPosition);
    const positionName=r=>r.residue+r.position;
    const swatches=['#71ded5','#f1a678','#b1b9ff','#ef99b2'];
    const colors={N:'#759bff',O:'#ff6e67',S:'#ffdc63',F:'#7ee99b'};
    let view=args[2]==='whole'?'whole':'site';
    let yaw=integer(args[3],0,359,25),pitch=integer(args[4],0,359,335),zoom=integer(args[5],45,240,100);
    const turn=n=>(Math.round(n)%360+360)%360;
    const save=()=>address(model.pdb,current.position,view,turn(yaw),turn(pitch),zoom);
    const measured=r=>r.distance===null?'No coordinates':r.distance.toFixed(3)+' Å';
    const active=()=>positions().find(r=>r.position===model.defaultPosition);
    function draw(focusId){
      const coord=D.coordinates[model.pdb],chains=D.chains.filter(r=>r.pdb===model.pdb);
      const rows=positions(),shortlist=model.highlights.map(n=>rows.find(r=>r.position===n));
      const protein=coord.protein[current.position]||[];
      const label=positionName(current);
      const reading=`${model.gene} ${model.chain} · ${label} · ${measured(current)}`;
      const key=`<div class="lr-chains">${chains.map((r,i)=>`<span><i style="background:${swatches[i]}"></i>${r.chain} · ${esc(r.name)}</span>`).join('')}</div>`;
      const detail=`<div class="lr-box">${heading(model.gene+' · chain '+model.chain,label+' · '+measured(current))}
        <p>${current.distance===null?'No atoms were modeled at this position. The viewer keeps the target visible and leaves the measurement missing.':
        `Nearest modeled pair from <b>${esc(label)} ${esc(current.proteinAtom)}</b> to <b>${model.component} ${model.componentNumber} ${esc(current.targetAtom)}</b>. The dashed line connects these atoms in projection.`}</p>
        ${current.state==='Partial'?note('Incomplete side chain','Missing atoms at this position include '+current.missingAtoms.join(', ')+'. An omitted atom could be closer.'):''}
        <p class="lr-caption">Target · ${esc(model.target)} · chain ${model.componentChain} · ${model.componentAtoms} non-hydrogen atoms</p>
        ${select('position','Protein position · PDB numbering',rows.map(r=>opt(r.position,positionName(r)+' · '+r.state+(r.distance===null?'':' · '+measured(r)),current.position)).join(''))}
        <div class="lr-picks" role="group" aria-label="Positions to inspect">${shortlist.map(r=>btn('residue',r.position,positionName(r),r===current)).join('')}</div>
        <p>${esc(model.overview)}</p>${refs(current.refs)}</div>`;
      const viewport=`<div class="lr-structure">
          <canvas width="1040" height="900" tabindex="0" role="img" aria-label="${esc(model.name+'. '+reading)}. Arrow keys rotate. Plus or minus changes zoom. Home resets the view." id="lr-3d"></canvas>
          ${key}<p>Gold · ${esc(model.target)}${protein.length?' &nbsp; Light gray · selected residue':''}</p>
        </div>
        <div class="lr-picks lr-cameras" role="group" aria-label="Adjust molecular view">
          ${btn('turn','left','Left') }${btn('turn','right','Right') }${btn('turn','up','Up') }${btn('turn','down','Down')}
          ${btn('turn','minus','Zoom −') }${btn('turn','plus','Zoom +') }${btn('turn','reset','Reset view')}</div>
        <p class="lr-caption" id="lr-angle"></p>
        <p class="lr-caption">Drag to rotate, or focus the figure and use the arrow keys. Use + and − to zoom. Home resets the view. Distances are measured in three dimensions, independent of viewing angle.</p>`;
      const summary=`<div class="lr-metadata">${esc(model.species)} · ${esc(model.method)} · Crystal resolution ${model.resolution} Å · ${esc(model.assembly)}</div>`;
      const chainInfo=chains.map(r=>`<section><h3>${esc(r.name)} · chain ${r.chain}</h3>
        ${facts([['Sequence',r.accession+' · PDB '+r.start+'–'+r.end],['Modeled',r.modeled+' positions · '+r.segments],['Unmodeled',r.missing||'None in this construct'],['Missing atoms',r.incomplete.join(' · ')||'None reported']])}
        ${refs(r.refs)}</section>`).join('');
      show(`<div class="lr-tools">${buttons('pdb','Structure',D.structures.map(m=>[m.pdb,m.pdb+' · '+m.gene]),model.pdb)}
          ${buttons('camera','Framing',[['site','Binding site'],['whole','Whole complex']],view)}</div>
          <div>${heading('Protein Data Bank · '+model.pdb,model.name)}${summary}</div>`+
        panels(viewport,detail,'lr-molecule')+note('What the structure captures',model.limitation)+
        edge('Check all chains, breaks and missing atoms',`<div class="lr-duo">${chainInfo}</div>`)+
        edge('How the picture and distances were made',`<p>Colored traces connect consecutive modeled α carbons with breaks at omitted residues. Spheres show available heavy atoms in both views. When both positions are modeled, white rings and a dashed line mark the nearest pair over the traces. The target’s lines show deposited connectivity, without bond order. Gold and light gray distinguish carbon atoms. Red represents oxygen, blue nitrogen, green fluorine and yellow sulfur.</p>
          <p>For every position on chain ${model.chain}, the nearest recorded protein and target atoms are compared in the original Cartesian coordinates. Å means ångström. The three decimals record the calculation and exceed the certainty of the coordinates. Crystal resolution describes the diffraction experiment, a different quantity.</p>
          <p>Coordinates from the wwPDB archive, available under CC0. Download the original <a href="${esc(model.url)}" target="_blank" rel="noopener noreferrer">${model.pdb} PDB file online</a>.</p>${refs(model.refs)}`)+
        links(['labs/oxygen','Change the oxygen state'],['chapter/7','Read about the HIF proteins'],['chapter/28','Review treatment evidence']),reading,focusId);
      const canvas=$('#lr-3d'),ctx=canvas.getContext('2d');
      const w=520,h=450;
      const traces=chains.flatMap((chain,i)=>coord.traces[chain.chain].map(points=>({points,color:swatches[i]})));
      // Center and scale in 3D so a camera rotation never changes the measured pair.
      const points=view==='whole'?[...traces.flatMap(t=>t.points),...coord.target]:[...protein,...coord.target];
      const center=[2,3,4].map(k=>(Math.min(...points.map(p=>p[k]))+Math.max(...points.map(p=>p[k])))/2);
      const radius=Math.max(7,...points.map(p=>Math.hypot(...center.map((v,i)=>p[i+2]-v))));
      const targetNames=new Map(coord.target.map(r=>[r[0],r]));
      const pair=protein.length?[protein.find(p=>p[0]===current.proteinAtom),targetNames.get(current.targetAtom)]:null;
      ctx.scale(2,2);
      function paint(){
        const angle=yaw*Math.PI/180,tilt=pitch*Math.PI/180;
        const ca=Math.cos(angle),sa=Math.sin(angle),cb=Math.cos(tilt),sb=Math.sin(tilt);
        const scale=zoom*1.95/radius;
        const project=p=>{
          const x=p[2]-center[0],y=p[3]-center[1],z=p[4]-center[2];
          const u=ca*x+sa*z,v=ca*z-sa*x;
          return [w/2+scale*u,h/2-scale*(cb*y-sb*v),sb*y+cb*v];
        };
        const line=(a,b,width,color)=>{
          ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
        };
        const ring=(point,r)=>{
          ctx.beginPath();ctx.arc(point[0],point[1],r,0,2*Math.PI);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
        };
        const ball=([x,y],r,c)=>{
          const g=ctx.createRadialGradient(x-r*.33,y-r*.39,r*.07,x,y,r);
          g.addColorStop(0,'#fff');g.addColorStop(.25,c);g.addColorStop(.74,c);g.addColorStop(1,'#22313f');
          ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=g;ctx.fill();
        };
        const bg=ctx.createRadialGradient(w*.52,h*.5,10,w*.5,h*.5,365);
        bg.addColorStop(0,'#263f51');bg.addColorStop(1,'#102130');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
        ctx.lineCap='round';
        const segments=[];
        for(const t of traces){
          const path=t.points.map(project);
          for(let i=1;i<path.length;i++){
            const a=path[i-1],b=path[i];
            if([0,1].some(j=>Math.max(a[j],b[j])< -16||Math.min(a[j],b[j])>(j?h:w)+16))continue;
            segments.push({a,b,z:(a[2]+b[2])/2,color:t.color});
          }
        }
        const wide=limit(scale*.85,3,15);
        for(const {a,b,z,color} of segments.sort((a,b)=>a.z-b.z)){
          ctx.globalAlpha=view==='whole'?limit(.76+.48*z/radius,.2,1):limit(.66-.38*Math.abs(z)/radius,.055,.65);
          line(a,b,wide+2,'#122932');line(a,b,wide,color);
          ctx.globalAlpha*=.23;line(a,b,wide*.36,'#fff');
        }
        ctx.globalAlpha=1;
        for(const [a,b] of coord.bonds){
          const from=project(targetNames.get(a)),to=project(targetNames.get(b));
          line(from,to,limit(scale*.24,2.4,9),'#f4bc60');
        }
        const atoms=[...protein.map(p=>[p,'#dee6f2']),...coord.target.map(p=>[p,'#ffbf52'])];
        const r=limit(scale*.34,2.6,15);
        for(const [atom,col] of atoms.sort((a,b)=>project(a[0])[2]-project(b[0])[2]))
          ball(project(atom),r,colors[atom[1]]||col);
        if(pair){
          const [a,b]=pair.map(project);
          ctx.setLineDash([4,5]);line(a,b,4,'#192e40');line(a,b,2,'#fff');ctx.setLineDash([]);
          ring(a,r+2);ring(b,r+2);
        }
        ctx.fillStyle='rgba(16,33,48,.88)';ctx.fillRect(0,0,w,39);
        ctx.fillStyle='#f2f7fb';ctx.font='600 18px system-ui';ctx.textAlign='left';
        ctx.fillText(model.pdb+'  ·  '+model.gene,15,27);
        ctx.textAlign='right';ctx.fillText(label+'  ·  '+measured(current),505,27);
        $('#lr-angle').textContent='Rotation '+turn(yaw)+'° · Tilt '+turn(pitch)+'° · Zoom '+zoom+'%';
      }
      function move(action){
        if(action==='left')yaw-=15;
        if(action==='right')yaw+=15;
        if(action==='up')pitch+=15;
        if(action==='down')pitch-=15;
        if(action==='minus')zoom=Math.max(45,zoom-15);
        if(action==='plus')zoom=Math.min(240,zoom+15);
        if(action==='reset'){yaw=25;pitch=335;zoom=100;}
        yaw=turn(yaw);pitch=turn(pitch);
        paint();save();announce($('#lr-angle').textContent);
      }
      let drag;
      canvas.onpointerdown=e=>{
        if(!e.isPrimary)return;
        canvas.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,yaw,pitch};
      };
      canvas.onpointermove=e=>{
        if(!drag||!e.isPrimary)return;
        yaw=turn(drag.yaw+(e.clientX-drag.x)*.6);
        pitch=turn(drag.pitch+(e.clientY-drag.y)*.6);
        paint();
      };
      canvas.onlostpointercapture=()=>{drag=null;save();};
      canvas.onkeydown=e=>{
        const action=new Map([['ArrowLeft','left'],['ArrowRight','right'],['ArrowUp','up'],['ArrowDown','down'],['+','plus'],['=','plus'],['-','minus'],['Home','reset']]).get(e.key);
        if(action&&!e.ctrlKey&&!e.metaKey){e.preventDefault();move(action);}
      };
      onPick=(key,value)=>{
        if(key==='turn'){move(value);return;}
        if(key==='pdb'){
          model=D.structures.find(m=>m.pdb===value);
          current=active();yaw=25;pitch=335;
        }
        if(key==='position'||key==='residue')current=rows.find(r=>r.position===+value);
        if(key==='camera')view=value;
        zoom=100;
        save();
        draw();
      };
      paint();
    }
    draw();
  }
  const labs={sampling,diagnostics,oxygen,structures,cohorts,expression,risk,course,trials};
  labs[id]();
}
return {items,render};
})();
