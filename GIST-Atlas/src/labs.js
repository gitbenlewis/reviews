(() => {
'use strict';

const records = {
  structures: D.structures,
  cohorts: [...D.cohorts, ...D.sharedKeys],
  risk: D.risk,
  evolution: D.evolution,
  imaging: D.imaging,
  plasma: D.plasma,
  exercises: D.exercises
};
const items = [
  ['structures','Inside the kinase pocket','Turn eight experimental KIT and PDGFRA models. Read the residue that is actually present, then compare the nearest atoms of a bound inhibitor.'],
  ['cohorts','Tumors and people','Explore two Memorial Sloan Kettering (MSK) cohorts in cBioPortal. Compare gene findings by tumor specimen and by person. Some tissue records appear in both studies, so keep the groups separate.'],
  ['risk','Risk after surgery','Compare six fictional resections. Follow the same size and mitotic count across different sites, then read the operative note.'],
  ['evolution','One tumor, several branches','Follow two lesions over time in a fictional case. Compare what individual biopsies and a blood draw can reveal about KIT.'],
  ['imaging','Reading a CT scan','Six fictional examples compare the change in diameter with the change in attenuation at the first follow-up.'],
  ['plasma','A plasma result in context','Reconstruct the INTRIGUE biomarker population and see how the same 213 participants yield three different percentages.'],
  ['exercises','Compare code and results','Use the offline scripts to reproduce counts, resolve duplicate events and check a published denominator.']
].map(([id,name,summary])=>({id,name,summary,refs:[...new Set(records[id].flatMap(r=>r.refs))]}));

const fraction=(n,d)=>d?((n*100/d).toFixed(1)+'%'):'Unavailable';
const bar=(v,total,cls='')=>`<span class="lab-track ${cls}" aria-hidden="true"><i style="width:${total?100*v/total:0}%"></i></span>`;
const note=(title,body)=>`<aside class="constraint"><b>${title}</b><p>${body}</p></aside>`;
const metric=(title,value,sub)=>`<div class="lab-metric"><span>${title}</span><b>${value}</b><small>${sub}</small></div>`;
const panel=(head,label,body)=>`<section class="lab-panel"><span class="smallcap">${head}</span><h2>${label}</h2>${body}</section>`;
const nav=(href,title)=>`<a href="#${href}" class="lab-link">${title} <span aria-hidden="true">→</span></a>`;
function select(id,label,entries,value,esc) {
  return `<label class="control">${label}<select id="${id}">${entries.map(([key,text])=>
    `<option value="${esc(key)}"${key===value?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
}
function choices(id,host,rows,label,{esc,replace},display) {
  const key=location.hash.split('/')[2];
  host.innerHTML=`<div class="lab-choices" role="group" aria-label="${label}">${rows.map((r,i)=>
    `<button type="button" data-lab-choice="${r.id}"><span>${String(i+1).padStart(2,'0')}</span>${esc(r.name)}</button>`).join('')}</div>
    <div class="lab-body" aria-live="polite"></div>`;
  const controls=[...host.querySelectorAll('[data-lab-choice]')];
  function draw(r){
    controls.forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.labChoice===r.id)));
    display(r,host.querySelector('.lab-body'));
  }
  controls.forEach((node,i)=>node.onclick=()=>{draw(rows[i]);replace('labs/'+id+'/'+rows[i].id);});
  draw(rows.find(r=>r.id===key)||rows[0]);
}

function risk(host,api){
  const {cite,esc}=api;
  choices('risk',host,D.risk,'Choose a fictional resection',api,(r,out)=>{
    const rate=r.rate===null?'No percentage shown':`${r.rate}% in this historical group`;
    out.innerHTML=`<div class="lab-metrics">
      ${metric('Primary site',esc(r.site),esc(r.setting))}
      ${metric('Diameter',r.diameter+' cm','Greatest dimension')}
      ${metric('Mitoses',r.mitoses+' per 5 mm²','Counted area specified')}
      ${metric('Rupture',esc(r.rupture),'From the clinical history')}
      </div><div class="lab-columns lab-three">
      ${panel('AFIP · historical table',esc(r.afip),`<p>${rate}</p><p class="lab-fine">The historical outcome was metastasis or tumor-related death.</p>`)}
      ${panel('Modified NIH',esc(r.modifiedNih),'<p>Size, mitotic count, site and tumor rupture inform this risk category.</p>')}
      ${panel('Genomic research model',esc(r.genomic),`<p>${esc(r.marker)}</p>`)}
      </div>
      <div class="lab-answer"><h3>Basis for each risk estimate</h3><p>${esc(r.explanation)} ${cite(r.refs)}</p></div>
      ${note('Limits of comparison','AFIP refers to the Armed Forces Institute of Pathology, and NIH to the National Institutes of Health. The genomic study developed separate models for localized gastric and small bowel disease. Its tiers require further validation. These examples cannot provide personal recurrence probabilities.')}
      ${nav('cases/e-operative','Read the operative case')}`;
  });
}

function cohorts(host,{cite,esc,replace}){
  const labels={'g-msk23-all':'MSK 2023 · all tumors','g-msk23-primary':'MSK 2023 · primary','g-msk23-metastasis':'MSK 2023 · metastasis','g-msk25-all':'MSK 2025 · all tumors'};
  const sets=D.subsets.map(s=>[s.id,labels[s.id]+' ('+s.tumors+')']);
  const genes=[...new Set(D.counts.map(r=>r.gene))];
  const types=[['detected','Sequence calls'],['deepLoss','Exact −2 in source'],['portalLoss','Portal −2'],['amplification','Amplification (+2)']];
  const [, ,sid,symbol,field]=location.hash.split('/');
  const context={
    'g-msk23':'Dermawan and colleagues studied recurrence risk in a subset of primary gastric and small bowel tumors.',
    'g-msk25':'Kelly and colleagues studied circulating tumor DNA during a trial of imatinib plus binimetinib.'
  };
  host.innerHTML=`<div class="lab-populations">${D.cohorts.map(c=>`<section data-study="${c.id}">
      <h2>MSK ${c.study.slice(-4)} · ${c.tumors} tumor specimens from ${c.tumorPeople} people</h2>
      <p>${context[c.id]} ${cite([c.id,c.id+'-paper'])}</p>
    </section>`).join('')}</div>
    <div class="lab-controls">
    ${select('lab-subset','Specimen group',sets,sid,esc)}
    ${select('lab-gene','Gene',genes.map(g=>[g,g]),genes.includes(symbol)?symbol:'KIT',esc)}
    ${select('lab-measure','Comparison',types,field,esc)}</div>
    <div id="lab-summary" aria-live="polite"></div><div id="lab-counts"></div>`;
  const subset=host.querySelector('#lab-subset'),gene=host.querySelector('#lab-gene'),measure=host.querySelector('#lab-measure');
  function draw(save){
    const group=D.subsets.find(r=>r.id===subset.value);
    const co=D.cohorts.find(r=>r.id===group.cohortId);
    host.querySelectorAll('[data-study]').forEach(el=>el.classList.toggle('chosen',el.dataset.study===co.id));
    const rows=D.counts.filter(r=>r.subsetId===group.id);
    const r=rows.find(t=>t.gene===gene.value);
    const overlap=D.sharedKeys[0];
    const joint=group.kitOnly+group.pdgfraOnly+group.both;
    const key=measure.value,den=key==='detected'?'tested':'paired';
    if(save)replace('labs/cohorts/'+group.id+'/'+r.gene+'/'+key);
    const compare=(label,n,d)=>`<div class="lab-bar-row"><b>${label}</b>${bar(n,d)}<span>${n} / ${d} · ${fraction(n,d)}</span></div>`;
    const called=r.pairedDetected+r.deepLoss+r.amplification-r.overlap;
    host.querySelector('#lab-summary').innerHTML=`<div class="lab-columns">
      <section class="lab-panel"><span class="smallcap">Selected gene · ${esc(r.gene)}</span>
        <h2>${r[key]} of ${r[den]} tumors</h2>
        <p class="lab-fine">${esc(measure.selectedOptions[0].text)} · ${fraction(r[key],r[den])}</p>
        <div class="lab-readings">
        ${compare('Sequence',r.detected,r.tested)}
        ${compare('Source −2',r.deepLoss,r.paired)}
        ${compare('Portal −2',r.portalLoss,r.paired)}
        ${compare('Source +2',r.amplification,r.paired)}
        </div>
        <p>${r.peopleDetected} of ${r.peopleTested} represented people had at least one tumor with a qualifying sequence call in this gene.</p>
        <p class="lab-fine">${group.tumors-r.tested} off the gene panel or outside sequencing · ${r.tested-r.paired} without a paired copy result.</p>
      </section>
      <section class="lab-panel"><span class="smallcap">cBioPortal · ${esc(co.study)}</span>
        <h2>${co.tumors} tumor specimens from ${co.tumorPeople} people</h2>
        <p>The full collection contains ${co.specimens} records for ${co.people} people.${co.cellFree?` Its ${co.cellFree} cell-free DNA specimens stay outside this chart. The published circulating DNA analysis included 31 people under separate eligibility rules.`:' Five local recurrences appear only in the all-tumor group.'}</p>
        <p><strong>Selected subset</strong> · ${group.tumors} tumors from ${group.people} people. The gene must be on the specimen’s panel. A person can contribute several specimens.</p>
        <p class="lab-fine">Panel versions · ${co.panels.map(esc).join(', ')}. Source import ${co.imported}. ${cite(co.refs)}</p>
      </section></div>
      <div class="lab-answer"><h3>Sequence and copy-number findings</h3>
        <p>${r.pairedDetected} of ${r.paired} paired tumors had a qualifying sequence call and ${r.deepLoss+r.amplification} had an exact source code of −2 or +2. With ${r.overlap} in both groups, ${called} had either event in ${r.gene}.</p>
        <p>The source matrix contains ${r.fractional} values of −1.5 here. The portal includes these with −2, a putative deep loss. The strict calculation above keeps them separate. A +2 code denotes putative high-level amplification.</p>
      </div>`;
    const sorted=[...rows].sort((a,b)=>(b[den]?b[key]/b[den]:-1)-(a[den]?a[key]/a[den]:-1)||a.gene.localeCompare(b.gene));
    host.querySelector('#lab-counts').innerHTML=`<div class="lab-columns lab-landscape">
      <section class="lab-panel"><span class="smallcap">Gene comparison · ${labels[group.id]}</span>
        <h2>${esc(measure.selectedOptions[0].text)}</h2>
        <p class="lab-fine">Select a gene to inspect it above. Bars share a 0–100% scale.</p>
        <div class="lab-gene-list">${sorted.map(row=>`<button type="button" data-count-gene="${row.gene}" aria-pressed="${row===r}"><b>${row.gene}</b>
          ${bar(row[key],row[den])}<span>${row[key]}/${row[den]} · ${fraction(row[key],row[den])}</span></button>`).join('')}</div>
      </section>
      <div>
        <section class="lab-panel"><span class="smallcap">Two genes · all eligible tumors</span>
          <h2>Specimens with a call in either gene</h2>
          <p>Both genes were on panel for ${group.jointlyTested} specimens in this subset.</p>
          <div class="lab-partition">${[[group.kitOnly,'KIT only'],[group.pdgfraOnly,'PDGFRA only'],[group.both,'Both'],[group.neither,'Neither']].map(([n,k])=>`<div><b>${n}</b>${k}</div>`).join('')}</div>
          <p><b>${joint} of ${group.jointlyTested}</b> have at least one qualifying KIT or PDGFRA sequence call. A finding in both genes leaves their functional roles open. Other mechanisms remain possible in the group with neither call.</p>
        </section>
        ${note('Overlapping collections',`There are ${overlap.specimenKeys} shared tissue specimen keys and ${overlap.patientKeys} shared patient keys between the two tissue collections. Keep their totals separate. ${cite(overlap.refs)}`)}
        <details><summary>Eligibility and counting rules</summary><p>Each gene counts once per eligible specimen. Include missense, nonsense, nonstop, splice-site, frameshift, in-frame and translation start site calls. Exclude records marked germline. In MSK 2025, all 107 qualifying tumor mutation records across the 22 selected genes had unspecified origin in the 31 December 2026 portal check. A qualifying call can be a passenger.</p>
        <p>Copy measures require both sequencing panel membership and a copy result. These selected studies have different sampling frames, and their percentages need not represent all people with GIST.</p></details>
        ${nav('labs/exercises','Reproduce the summaries')}
      </div></div>`;
    host.querySelectorAll('[data-count-gene]').forEach(button=>button.onclick=()=>{
      gene.value=button.dataset.countGene;draw(true);gene.focus({preventScroll:true});
      gene.scrollIntoView({block:'center'});
    });
  }
  for(const node of [subset,gene,measure])node.onchange=()=>draw(true);
  draw(false);
}

function evolution(host,api){
  const {cite,esc}=api;
  choices('evolution',host,D.evolution,'Choose a time point',api,(r,out)=>{
    const i=D.evolution.indexOf(r);
    const leaf=(x,y,color,on)=>`<circle cx="${x}" cy="${y}" r="10" fill="${on?color:'#fff'}" stroke="${color}" stroke-width="3"/>`;
    const path=(d,color,shown)=>`<path d="${d}" fill="none" stroke="${shown?color:'#c8c6c3'}" stroke-width="5" stroke-linecap="round" ${shown?'':'stroke-dasharray="5 8"'}/>`;
    const plate=`<figure class="lab-tree"><svg viewBox="0 0 360 212" role="img" aria-label="Two sampled sites share the original KIT exon 11 deletion. Colored branches mark additional variants detected by this time.">
      <text x="24" y="30" font-size="14" font-weight="650">Shared finding</text>
      <text x="24" y="52" font-size="15">KIT exon 11</text>
      ${path('M35 107H83C118 107 110 50 145 50H171','#733652',true)}
      ${path('M83 107C118 107 110 160 145 160H171','#733652',true)}
      ${path('M171 50H206','#08675e',i>=2)}
      ${path('M171 160H206','#38578b',i>=3)}
      ${leaf(35,107,'#733652',true)}${leaf(169,50,'#733652',true)}${leaf(169,160,'#733652',true)}
      ${leaf(208,50,'#08675e',i>=2)}${leaf(208,160,'#38578b',i>=3)}
      <g font-size="16" font-weight="650"><text x="232" y="45">Liver</text><text x="232" y="155">Peritoneum</text></g>
      <g font-size="14"><text x="232" y="67">${i>=2?'V654A':'No new call'}</text><text x="232" y="177">${i>=3?'N822K':'No new call'}</text></g>
      </svg><figcaption>Illustrative lineage. Filled green and blue circles mark additional findings. Open circles and dashed lines show unresolved branches. Branch length has no time scale.</figcaption></figure>`;
    out.innerHTML=`<div class="lab-columns">
      <section class="lab-panel"><span class="smallcap">Fictional case · ${esc(r.time)}</span><h2>${esc(r.name)}</h2><p>${esc(r.context)}</p>${plate}</section>
      <section class="lab-panel"><span class="smallcap">Samples at this time</span><h2>Findings by sample</h2>
      <dl class="lab-results">${[['Liver tissue',r.liver],['Peritoneal tissue',r.peritoneum],['Plasma',r.plasma]].map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      <p>V654A is a change in the KIT ATP-binding pocket. N822K lies in the activation loop. The order of detection in this case is illustrative.</p></section></div>
      <div class="lab-answer"><p>${esc(r.explanation)} ${cite(r.refs)}</p></div>
      ${nav('labs/plasma','Participants with plasma results')}`;
  });
}

function imaging(host,api){
  const {cite,esc}=api;
  choices('imaging',host,D.imaging,'Choose a scan pair',api,(r,out)=>{
    const pct=(v,b)=>100*(v-b)/b;
    const change=n=>(n>0?'+':'')+n.toFixed(1).replace('-','−')+'%';
    const size=change(pct(r.followMm,r.baselineMm)),density=change(pct(r.followHu,r.baselineHu));
    const scan=(label,mm,hu,after)=>{
      const radius=mm*.93,grey=Math.round(85+hu*1.2);
      return `<figure><figcaption>${label} <span>${mm} mm · ${hu} HU</span></figcaption>
        <svg viewBox="0 0 266 190" role="img" aria-label="${label}, target diameter ${mm} millimeters, attenuation ${hu} Hounsfield units${r.nodule&&after?', new internal nodule':''}${r.newLesion&&after?', new distant lesion':''}">
        <rect width="266" height="190" rx="5" fill="#20283a"/>
        <ellipse cx="133" cy="95" rx="118" ry="85" fill="#32394a"/>
        <circle cx="132" cy="94" r="${radius}" fill="rgb(${grey},${grey},${grey})"/>
        ${r.nodule&&after?'<circle cx="156" cy="68" r="12" fill="#faf2dc"/><path d="M168 58L183 32H223" fill="none" stroke="#ffdf92" stroke-width="2"/><text x="188" y="28" fill="#fff" font-size="13">Nodule</text>':''}
        ${r.newLesion&&after?'<circle cx="218" cy="70" r="13" fill="#c4c6c8" stroke="#ffdf92" stroke-width="2"/><text x="218" y="49" fill="#fff" text-anchor="middle" font-size="13">New</text>':''}
        <path d="M${132-radius} 94h${radius*2}M${132-radius} 87v14M${132+radius} 87v14" stroke="#233956" stroke-width="2.4"/>
        <text x="132" y="182" fill="#fff" text-anchor="middle" font-size="14">${mm} mm</text></svg></figure>`;
    };
    out.innerHTML=`<div class="lab-columns">
      <section class="lab-panel"><span class="smallcap">Matched scale · single target</span><h2>${esc(r.name)}</h2>
        <div class="lab-scans">${scan('Baseline',r.baselineMm,r.baselineHu,false)}${scan('Follow-up',r.followMm,r.followHu,true)}</div>
        <p class="lab-fine">Geometric teaching diagrams with illustrative gray levels. HU denotes Hounsfield units, the CT attenuation scale. These are fictional measurements.</p>
      </section>
      <section class="lab-panel"><span class="smallcap">First follow-up</span><h2>Read the same scan twice</h2>
        <div class="lab-metrics lab-pair">${metric('Diameter',size,'Compared with baseline')+metric('Attenuation',r.matched?density:'Withheld',r.matched?'Matched contrast phase':'Different contrast phase')}</div>
        <dl class="lab-results">
          <div><dt>RECIST 1.1</dt><dd>${esc(r.recist)}</dd></div>
          <div><dt>Choi criteria</dt><dd>${esc(r.choi)}</dd></div>
        </dl>
        <p class="lab-fine">${r.newLesion?'A separate new metastasis is present.':r.nodule?'There is a new enhancing nodule inside the target.':'No new lesions or nodules in this example.'}</p>
      </section></div>
      <div class="lab-answer"><h3>Why the readings differ or agree</h3><p>${esc(r.explanation)} ${cite(r.refs)}</p></div>
      <details><summary>Imaging assumptions</summary>
        <p>This first follow-up has one measurable non-nodal target and no other non-target progression. Baseline is also the smallest prior sum. Changes use 100 × (follow-up − baseline) / baseline.</p>
        <p>RECIST 1.1 uses a 30% decrease in the sum of target diameters for partial response. Target progression needs at least 20% growth from the smallest sum and an absolute increase of at least 5 mm. A new, unequivocal metastasis indicates progression.</p>
        <p>The Choi criteria in Table 1 of the European Society of Radiology recommendations use at least a 10% drop in size or a 15% drop in attenuation with no progression feature for partial response. At least 10% growth without a density response, new lesions and new or enlarging internal nodules are progression features. Each trial defines its own endpoint.</p>
      </details>${nav('cases/e-bowel','Follow the exon 9 case')}`;
  });
}

function plasma(host,api){
  const {cite,esc}=api;
  const [all,analyzed,detectable,kit]=D.plasma;
  const denominator=[analyzed,detectable,all].map(r=>({...r,name:r.stage}));
  choices('plasma',host,denominator,'Choose the denominator',api,(r,out)=>{
    const scope=r.id===analyzed.id?'The published fraction among participants with an analyzed sample.':
      r.id===detectable.id?'A conditional fraction among those with a detectable tumor DNA signal.':
      'The fraction of all randomized participants with a documented KIT finding in this analysis. The untested group remains unknown.';
    out.innerHTML=`<div class="lab-columns">
      <section class="lab-panel"><span class="smallcap">INTRIGUE · baseline</span><h2>Follow the samples</h2>
        <ol class="lab-flow">${D.plasma.map((item,i)=>`<li class="${item.id===r.id?'chosen':''}">
          <div><b>${esc(item.stage)}</b><strong>${item.people}</strong></div>
          ${bar(item.people,all.people,item===kit?'lab-rose':'')}
          <small>${esc(item.interpretation)}</small></li>`).join('')}</ol>
      </section>
      <section class="lab-panel"><span class="smallcap">One numerator</span><h2>${esc(r.stage)}</h2>
        <p class="lab-number">${fraction(kit.people,r.people)}</p>
        <p><b>${kit.people} / ${r.people}</b> · ${scope}</p>
        <dl class="lab-results">
          <div><dt>Plasma missing from analysis</dt><dd>${all.people-analyzed.people}</dd></div>
          <div><dt>Analyzed, no detectable ctDNA</dt><dd>${analyzed.people-detectable.people}</dd></div>
          <div><dt>Detectable ctDNA, no KIT call</dt><dd>${detectable.people-kit.people}</dd></div>
        </dl>
        <p class="lab-fine">Each row describes a different group. The last two groups have an assay result. A negative plasma finding alone cannot exclude a tissue alteration. ${cite(r.refs)}</p>
      </section></div>
      ${note('About the exploratory comparison','The mutually exclusive exon groups included only some people with detectable KIT mutations. People with a mixture of ATP-pocket and activation-loop variants fall outside that particular analysis.')}
      ${nav('chapter/22','Read the biomarker comparison')}`;
  });
}

function exercises(host,api){
  const {cite,esc}=api;
  const pkg=D.downloads.find(r=>r.name==='GIST-examples.zip');
  const subset=D.subsets.find(s=>s.id==='g-msk23-all');
  const kit=D.counts.find(r=>r.id==='g-msk25-all-kit');
  const rb=D.counts.find(r=>r.id==='g-msk23-all-rb1');
  const [random,analyzed,,positive]=D.plasma;
  const questionSet=[
    [`${kit.detected}/${kit.tested} tumors and ${kit.peopleDetected}/${kit.peopleTested} people`, 'unit · g-msk25-all · KIT'],
    [`${rb.deepLoss} at −2 and ${rb.fractional} at −1.5 yield ${rb.portalLoss} at −2 in the portal.`, 'copy · g-msk23-all · RB1'],
    [`${subset.kitOnly} + ${subset.pdgfraOnly} + ${subset.both} = ${subset.jointlyTested-subset.neither} of ${subset.jointlyTested} tumors`, 'joint · g-msk23-all'],
    [`${positive.people}/${analyzed.people} = ${fraction(positive.people,analyzed.people)} versus ${positive.people}/${random.people} = ${fraction(positive.people,random.people)}`, 'plasma · INTRIGUE · KIT']
  ];
  choices('exercises',host,D.exercises,'Choose an exercise',api,(r,out)=>{
    const [result,row]=questionSet[D.exercises.indexOf(r)];
    out.innerHTML=`<div class="lab-columns">
      <section class="lab-panel"><span class="smallcap">Reproduce a result</span><h2>${esc(r.question)}</h2>
        <p>${esc(r.method)}</p><p class="lab-fine">Find the output rows for <b>${esc(row)}</b>. ${cite(r.refs)}</p>
        <h3>${esc(result)}</h3><p>${esc(r.interpretation)}</p>
      </section>
      <section class="lab-panel"><span class="smallcap">Offline · four ways to run</span><h2>Explore the code</h2>
      <p>Extract the full archive. Run the reference scripts below or choose Rust or Python + Rust for the selected exercise.</p>
      <div class="lab-code"><b>Python 3.10 or newer</b><code>python3 -B gist_lab.py</code><b>Base R</b><code>Rscript --vanilla gist_lab.R</code></div>
      <p>${pkg?`<a class="lab-link" href="${esc(pkg.uri)}" download="${esc(pkg.name)}">Download scripts and tables (ZIP) ↓</a>`:nav('downloads','Find the exercise bundle')}</p>
      </section></div>
      <details><summary>Compare the code and results</summary><example-code exercise="${esc(r.id)}"></example-code></details>`;
  });
}

const xyz=atom=>atom.slice(3);
const difference=(a,b)=>a.map((n,i)=>n-b[i]);
const unit=a=>a.map(n=>n/Math.hypot(...a));
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const colors={N:'#82aaff',O:'#ff787d',S:'#ffe278',F:'#7de6ca',Cl:'#88dd93'};
let resize;
function drawModel(canvas,model,record,reading,state){
  const ctx=canvas.getContext('2d');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const pixel=Math.min(window.devicePixelRatio||1,2.5);
  canvas.width=Math.round(w*pixel);
  canvas.height=Math.round(h*pixel);
  ctx.setTransform(pixel,0,0,pixel,0,0);
  const selectedSite=model.sites[reading.position],lig=model.ligand;
  const site=reading.useB?selectedSite.alternate:selectedSite;
  const trace=model.segments.flat();
  const selected=site?site.atoms:[],inhibitor=lig?lig.atoms:[];
  const pair=reading.distance==null?null:[
    selected.find(a=>a[1]===reading.proteinAtom),inhibitor.find(a=>a[1]===reading.ligandAtom)];
  const focusAtoms=[...selected,...inhibitor].map(xyz);
  const fit=state.close&&focusAtoms.length?focusAtoms:trace.map(r=>r.slice(2));
  const middle=[0,1,2].map(i=>(Math.min(...fit.map(a=>a[i]))+Math.max(...fit.map(a=>a[i])))/2);
  const radius=Math.max(6,...fit.map(a=>Math.hypot(...difference(a,middle))));
  const scale=.45*Math.min(w,h)/radius*state.zoom;
  // Orient each model from the gatekeeper and conserved kinase landmarks.
  const ca=n=>trace.find(a=>a[0]===n).slice(2);
  const kit=record.gene==='KIT';
  const gate=ca(kit?670:674),lys=ca(kit?623:627),dfg=ca(kit?810:836);
  const horizontal=unit(pair&&state.close?difference(xyz(pair[1]),xyz(pair[0])):difference(lys,gate));
  const spread=state.close&&inhibitor.length?inhibitor.map(a=>difference(xyz(a),gate)):[difference(dfg,gate)];
  const direction=spread.sort((a,b)=>Math.hypot(...cross(horizontal,b))-Math.hypot(...cross(horizontal,a)))[0];
  const normal=unit(cross(horizontal,direction));
  const vertical=cross(normal,horizontal);
  const [cy,sy,cx,sx]=[Math.cos(state.y),Math.sin(state.y),Math.cos(state.x),Math.sin(state.x)];
  function project(a){
    const v=difference(a,middle),x=dot(v,horizontal),y=dot(v,vertical),z=dot(v,normal);
    const rx=x*cy+z*sy,rz=-x*sy+z*cy;
    return [w/2+scale*rx,h/2+scale*(y*cx-rz*sx),y*sx+rz*cx];
  }
  function line(a,b,color,width){
    ctx.beginPath();
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function sphere(p,color,size){
    const [x,y]=p;
    const grad=ctx.createRadialGradient(x-size*.33,y-size*.4,.05*size,x,y,size);
    grad.addColorStop(0,'#ffffffe0');grad.addColorStop(.34,color);grad.addColorStop(.82,color);grad.addColorStop(1,'#1a2539');
    ctx.beginPath();ctx.arc(x,y,size,0,2*Math.PI);ctx.fillStyle=grad;ctx.fill();
  }
  ctx.lineCap='round';
  const segments=[];
  const isLoop=pos=>kit?pos>=810&&pos<=835:pos>=836&&pos<=861;
  const isJM=pos=>kit?pos<583:pos<593;
  for(const segment of model.segments){
    const points=segment.map(a=>project(a.slice(2)));
    for(let i=1;i<segment.length;i++){
      const a=points[i-1],b=points[i],n=segment[i][0];
      const color=isLoop(n)?'#eb95be':isJM(n)?'#94c9ff':'#7acbc9';
      segments.push({a,b,color,depth:(a[2]+b[2])/2});
    }
  }
  segments.sort((a,b)=>a.depth-b.depth);
  for(const {a,b,color,depth} of segments){
    const alpha=Math.max(.2,Math.min(1,.68+.35*depth/radius));
    ctx.globalAlpha=alpha*(state.close ? .2 : .98);
    const width=state.close?5:Math.min(8,Math.max(2.1,scale*.92));
    line(a,b,'#121c31',width+1.6);line(a,b,color,width);
    line([a[0],a[1]-width*.23],[b[0],b[1]-width*.23],'#ffffff53',width*.26);
  }
  ctx.globalAlpha=1;
  const objects=[];
  for(const [bundle,base] of [[site,'#fb9a63'],[lig,'#ffe294']]){
    if(!bundle)continue;
    const points=bundle.atoms.map(a=>project(xyz(a)));
    const size=Math.min(11,Math.max(2.2,scale*.29));
    for(const [i,j] of bundle.bonds){
      const a=points[i],b=points[j];
      objects.push({z:(a[2]+b[2])/2,paint:()=>{line(a,b,'#151b2e',size*.92+1.4);line(a,b,base,size*.87);}});
    }
    points.forEach((a,i)=>objects.push({z:a[2]+.45,paint:()=>sphere(a,colors[bundle.atoms[i][2]]||base,size)}));
  }
  objects.sort((a,b)=>a.z-b.z).forEach(o=>o.paint());
  if(pair){
    const [a,b]=pair.map(q=>project(xyz(q)));
    ctx.setLineDash([4,4]);line(a,b,'#fff',1.6);ctx.setLineDash([]);
    for(const p of [a,b]){
      ctx.beginPath();ctx.arc(p[0],p[1],Math.min(14,Math.max(5,scale*.34)),0,2*Math.PI);
      ctx.strokeStyle='#fff';ctx.lineWidth=1.3;ctx.stroke();
    }
  }
}

function samePosition(m,esc,cite){
  const peers=D.measurements.filter(r=>r.gene===m.gene&&r.position===m.position);
  return `<section class="lab-peers"><h3>Position ${m.position} across ${m.gene} structures</h3>
    <p class="lab-fine">Select a structure to see the same position. Construct sequence, missing atoms and protein shape can change a distance. A shorter separation does not establish stronger binding.</p>
    <ul>${peers.map(r=>{
      const s=D.structures.find(t=>t.pdb===r.pdb);
      const site=r.observed?r.observed+r.position:'Unobserved';
      const notes=[
        r.reference!==r.observed&&r.observed?'Engineered '+r.reference+r.position+r.observed:'',
        r.missingAtoms.length?'Partial side chain':'',
        s.missingLigandAtoms.length?'Partial drug model':''
      ].filter(Boolean);
      const distance=r.distance===null?(r.observed?'No inhibitor':'No coordinate'):
        r.selection?`A ${r.distance.toFixed(3)} Å · B ${r.alternateDistance.toFixed(3)} Å`:r.distance.toFixed(3)+' Å';
      return `<li${m.pdb===r.pdb?' class="chosen"':''}>
        <a href="#labs/structures/${r.pdb}/${r.position}"${m.pdb===r.pdb&&!m.useB?' aria-current="location"':''}>${r.pdb} · ${esc(s.drug)}</a>
        <span>${site}${notes.length?' · '+notes.join(' · '):''}</span>
        <b>${distance}</b><span>${cite(r.refs)}</span>
      </li>`;
    }).join('')}</ul></section>`;
}

function structures(host,{cite,esc,replace}){
  const [, ,code,position]=location.hash.split('/');
  const structures=D.structures;
  const options=structures.map(s=>[s.pdb,`${s.pdb} · ${s.gene} · ${s.drug}`]);
  host.innerHTML=`<div class="lab-controls">
    ${select('lab-pdb','X-ray structure',options,structures.some(s=>s.pdb===code)?code:'1T46',esc)}
    <label class="control">Residue <select id="lab-site"></select></label>
    <button type="button" class="lab-action" id="lab-compare">Compare structure →</button>
    </div><div class="lab-columns lab-structure">
      <div>
        <figure class="lab-canvas">
          <div class="lab-view-title"><span id="lab-id"></span><span id="lab-distance"></span></div>
          <canvas id="lab-3d" tabindex="0" role="img" aria-describedby="lab-controls-help">Selected X-ray coordinates are listed in the measurement table below.</canvas>
          <div class="lab-legend"><span>Kinase</span><span>Regulatory segment</span><span>Activation loop</span><span>Site</span><span>Drug</span></div>
        </figure>
        <div class="lab-manipulate">
          <button type="button" class="lab-action" id="lab-focus" aria-pressed="false">Close view</button>
          <button type="button" class="lab-action" id="lab-left" aria-label="Rotate left">↶</button>
          <button type="button" class="lab-action" id="lab-right" aria-label="Rotate right">↷</button>
          <label>Zoom <input type="range" min="60" max="220" step="10" value="100" id="lab-zoom"></label>
          <button type="button" class="lab-action" id="lab-reset">Reset</button>
        </div>
        <p id="lab-controls-help" class="lab-fine">Drag the model or focus it and use arrow keys to rotate. Use + and − to zoom. Reset restores the full view. Backbone lines follow observed alpha carbons. Breaks mark gaps in the trace.</p>
      </div>
      <section class="lab-panel" aria-live="polite" id="lab-site-info"></section>
    </div>
    <div class="lab-answer" id="lab-measurements"></div>
    ${note('Reading the model','These are selected chain A coordinates. The trace omits tags and artificial linkers. Selected heavy atoms are drawn in front of the backbone for visibility. The colors identify the modeled regions schematically. White rings mark the nearest modeled atom pair in the site and inhibitor. The inhibitor has a gold framework and the selected residue an orange one. A distance describes this structure and cannot predict sensitivity.')}
    ${nav('chapter/9','Protein structures')}`;
  const $=s=>host.querySelector(s);
  const id=$('#lab-pdb'),site=$('#lab-site'),canvas=$('#lab-3d'),zoom=$('#lab-zoom'),focus=$('#lab-focus');
  let state,record,model,reading;
  const draw=()=>drawModel(canvas,model,record,reading,state);
  function reset(){
    state={x:0,y:0,zoom:1,close:false};
    zoom.value='100';
    focus.setAttribute('aria-pressed','false');
    draw();
  }
  function optionsForSite(prefer){
    record=structures.find(r=>r.pdb===id.value);
    model=D.coordinates[record.pdb];
    const rows=D.measurements.filter(r=>r.pdb===id.value);
    site.innerHTML=rows.map(m=>`<option value="${m.position}">${m.observed||m.reference}${m.position} · ${esc(m.region)}${m.observed?'':' (absent)'}</option>`).join('');
    const index=rows.findIndex(r=>r.position===Number(prefer));
    site.selectedIndex=index>=0?index:rows.findIndex(r=>r.region==='Gatekeeper');
  }
  function update(save,keepClose=false,alternate=false){
    const rows=D.measurements.filter(r=>r.pdb===id.value);
    const primary=rows[site.selectedIndex];
    reading=alternate&&primary.selection?{...primary,useB:true,proteinAtom:primary.alternateProteinAtom,ligandAtom:primary.alternateLigandAtom,distance:primary.alternateDistance}:primary;
    const m=reading,s=record;
    const title=`${s.pdb} · ${s.gene} · ${s.drug}`;
    if(save)replace('labs/structures/'+s.pdb+'/'+m.position+(m.useB?'/B':''));
    const suffix=m.missingAtoms.length?' (partial side chain)':'';
    const unit=model.sites[m.position]?.unit;
    const label=unit?unit[0]+unit.slice(1).toLowerCase()+m.position:'Position '+m.position;
    const value=m.distance==null?'':m.distance.toFixed(3)+' Å';
    const message=!m.observed?'This position is absent from the selected trace.':!model.ligand?'No inhibitor is modeled in this selection.':
      `Nearest modeled pair · ${m.proteinAtom} in ${label} and ${m.ligandAtom} in ${s.component}.`;
    $('#lab-id').textContent=s.pdb+' · '+label;
    $('#lab-distance').textContent=value||(!m.observed?'No coordinate':'No inhibitor');
    canvas.setAttribute('aria-label',title+'. '+label+'. '+message+' '+value);
    const omission=[
      m.missingAtoms.length?`This residue lacks coordinates for ${m.missingAtoms.join(', ')}.`:'',
      s.missingLigandAtoms.length?`Seven atoms in the sunitinib tail are missing from the deposit (${s.missingLigandAtoms.join(', ')}).`:''
    ].filter(Boolean).join(' ');
    $('#lab-site-info').innerHTML=`<span class="smallcap">${s.gene} · ${esc(m.region)}</span>
      <h2>${label}${suffix}</h2>
      <p>${esc(s.drug)} · ${s.resolution} Å resolution</p>
      <p><b>${value||'No distance available'}</b></p><p>${esc(message)}</p>
      ${m.selection?`<p class="lab-fine">Val654 has two modeled side-chain positions. A (occupancy 0.65) gives 3.899 Å. B (0.35) gives 2.902 Å. Occupancy reflects this crystal model.</p>
      <button id="lab-conformer" class="lab-action" type="button">Showing ${m.useB?'B':'A'} · switch to ${m.useB?'A':'B'}</button>`:''}
      ${omission?`<p class="lab-alert">${esc(omission)}</p>`:''}
      <dl class="lab-results"><div><dt>Reference</dt><dd>${m.reference}${m.position} · ${s.accession}</dd></div>
      <div><dt>Modeled residue</dt><dd>${m.observed?m.observed+m.position:'Unobserved'}</dd></div>
      <div><dt>Gatekeeper</dt><dd>${s.gatekeeper}</dd></div></dl>
      <p class="lab-fine">Chain A · ${s.traceLength} alpha carbons shown. The reference position uses the full human sequence. ${cite(m.refs)}</p>
      <details><summary>Construct and coordinates</summary><p>${s.changes.length?'Deposited substitutions in this construct include '+esc(s.changes.join(', '))+'.':'No mapped protein substitutions were annotated in this selection.'} The fragment excludes parts of the receptor. The default uses atoms with positive occupancy and an alternate code of A or blank.</p>
      <a href="https://files.rcsb.org/download/${s.pdb}.cif" target="_blank" rel="noopener noreferrer">Original mmCIF · ${s.pdb} ↗</a></details>`;
    if(m.selection)$('#lab-conformer').onclick=()=>{
      update(true,state.close,!m.useB);$('#lab-conformer').focus({preventScroll:true});
    };
    $('#lab-measurements').innerHTML=`<h3>Compare positions in ${s.pdb}</h3>
      <p class="lab-fine">The shortest separation uses available non-hydrogen atoms. Three decimal places allow reproduction of the calculation. The precision of the experiment is lower.</p>
      <div class="lab-position-grid">${rows.map(r=>`<button type="button" data-position="${r.position}" aria-pressed="${primary===r}">
      <b>${r.observed||r.reference}${r.position}</b><span>${r.distance!==null?(r===primary?m:r).distance.toFixed(3)+' Å':r.observed?'No drug':'Absent'}</span></button>`).join('')}</div>
      ${samePosition(m,esc,cite)}`;
    host.querySelectorAll('[data-position]').forEach(button=>button.onclick=()=>{
      site.value=button.dataset.position;update(true,state.close);site.focus({preventScroll:true});site.scrollIntoView({block:'center'});
    });
    focus.disabled=!m.observed&&!model.ligand;
    if(keepClose&&!focus.disabled){
      state={x:0,y:0,zoom:1,close:true};zoom.value='100';focus.setAttribute('aria-pressed','true');draw();
    }else reset();
  }
  optionsForSite(position);update(false,false,location.hash.split('/')[4]==='B');
  resize=new ResizeObserver((entries,observer)=>{if(canvas.isConnected)draw();else observer.disconnect();});
  resize.observe(canvas);
  function swap(){
    const selected=site.selectedIndex,close=state.close;
    optionsForSite();site.selectedIndex=selected;update(true,close);
  }
  id.onchange=swap;
  site.onchange=()=>update(true,state.close);
  const pairs={'1T45':'1T46','1T46':'3G0E','3G0E':'1T46','8PQ9':'8PQG','8PQG':'8PQ9','5K5X':'8PQH','8PQH':'8PQK','8PQK':'8PQH'};
  $('#lab-compare').onclick=()=>{id.value=pairs[id.value];swap();};
  focus.onclick=()=>{state.close=!state.close;state.zoom=1;zoom.value='100';state.x=state.y=0;focus.setAttribute('aria-pressed',String(state.close));draw();};
  $('#lab-left').onclick=()=>{state.y-=.3;draw();};
  $('#lab-right').onclick=()=>{state.y+=.3;draw();};
  $('#lab-reset').onclick=reset;
  zoom.oninput=()=>{state.zoom=Number(zoom.value)/100;draw();};
  canvas.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const move={ArrowUp:[-.16,0],ArrowDown:[.16,0],ArrowLeft:[0,-.16],ArrowRight:[0,.16]}[e.key];
    if(move){e.preventDefault();state.x+=move[0];state.y+=move[1];draw();}
    if(['+','=','-','_'].includes(e.key)){
      e.preventDefault();zoom.value=String(Number(zoom.value)+('+='.includes(e.key)?10:-10));zoom.oninput();
    }
    if(e.key==='Home'){e.preventDefault();reset();}
  };
  let grab;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);grab={id:e.pointerId,x:e.clientX,y:e.clientY};};
  canvas.onpointermove=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    state.x+=(grab.y-e.clientY)/120;state.y+=(e.clientX-grab.x)/120;
    grab.x=e.clientX;grab.y=e.clientY;draw();
  };
  canvas.onlostpointercapture=()=>{grab=null;};
}
const views={structures,cohorts,risk,imaging,evolution,plasma,exercises};
window.GistLabs={items,render(id,host,api){
  resize?.disconnect();
  document.title=items.find(item=>item.id===id).name+' · GIST Atlas · Benjamin Lewis';
  views[id](host,api);
}};
})();
