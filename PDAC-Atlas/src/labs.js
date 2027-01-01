(() => {
'use strict';

const items=[
  ['evolution','A branching history','Reconstruct a fictional lineage from six samples. Follow a shared marker, two separate branches and a later blood draw.'],
  ['structures','KRAS in three dimensions','Rotate nine experimental structures. Compare the same residue across variants and inspect how a nucleotide or a drug sits against the protein.'],
  ['cohorts','Cohorts and assay coverage','Choose a study before counting. Explore Memorial Sloan Kettering sequence calls or revisit the published populations in TCGA, PASS-01 and a spatial study.'],
  ['purity','Tumor content and variant fraction','Mix cancer cells and background cells. Change local copy number and clonal composition to see why different biopsies can have the same variant fraction.'],
  ['expression','Reading a mixed RNA signal','Vary the contribution of two tumor programs and surrounding cells. Compare a bulk expression profile with the malignant component alone.'],
  ['spatial','Neighbors in a tissue section','Explore three illustrated tissue neighborhoods. Select a cell class to see what regional measurements can and cannot resolve.'],
  ['liquid','Markers over time','Place CA19-9 and plasma DNA on three fictional clinical timelines. Explore obstruction, recurrence and disagreement between lesions.'],
  ['trials','Trial designs and endpoints','Side-by-side study records show how the populations, time origins and endpoints differ.']
].map(([id,name,summary])=>{
  const keys={structures:['structures'],cohorts:['cohorts'],trials:['trialReads']}[id]||[id];
  const refs=[...new Set(keys.flatMap(k=>D[k].flatMap(r=>r.refs)))];
  return {id,name,summary,refs};
});
const active=()=>location.hash.slice(1).split('/').slice(2);
const num=n=>n.toLocaleString('en-US');
const pct=(n,d)=>d?(n*100/d).toFixed(1)+'%':'Unavailable';
const frac=(n,d)=>`${num(n)} / ${num(d)}`;
const pick=(rows,key)=>rows.find(r=>r.id===key)||rows[0];
const panel=(k,title,body)=>`<section class="l-panel"><span class="smallcap">${k}</span><h2>${title}</h2>${body}</section>`;
const insight=(title,body)=>`<aside class="l-insight"><h3>${title}</h3><p>${body}</p></aside>`;
const note=(body)=>`<p class="l-help">${body}</p>`;
const link=(path,title)=>`<a class="arrow l-link" href="#${path}">${title}</a>`;
const bar=(v,d)=>`<span class="l-bar" aria-hidden="true"><i style="width:${d?v*100/d:0}%"></i></span>`;
const ratio=(label,n,d)=>`<div class="l-rate"><div><b>${label}</b><span>${frac(n,d)} · ${pct(n,d)}</span></div>${d?bar(n,d):''}</div>`;
const stat=(title,text,sub)=>`<div class="l-stat"><span>${title}</span><b>${text}</b><small>${sub}</small></div>`;
const options=(pairs,value,esc)=>pairs.map(([k,t])=>`<option value="${esc(k)}"${k===value?' selected':''}>${esc(t)}</option>`).join('');
const select=(id,title,pairs,k,esc)=>`<label class="control" for="${id}">${title}<select id="${id}">${options(pairs,k,esc)}</select></label>`;
const switcher=(label,rows)=>`<div class="l-choices" role="group" aria-label="${label}">${rows.map(([k,t])=>`<button type="button" data-option="${k}">${t}</button>`).join('')}</div>`;
function choose(group,key,change){
  for(const btn of group.querySelectorAll('[data-option]')){
    btn.setAttribute('aria-pressed', String(btn.dataset.option===key));
    btn.onclick=()=>change(btn.dataset.option);
  }
}

function cohorts(host,{esc,cite,replace}){
  const [first,val,measure]=active();
  const $=s=>host.querySelector(s);
  const bySubset=D.subsets.find(s=>s.id===first);
  let study=pick(D.cohorts,bySubset?'g-msk':first);
  const groups=D.subsets.map(s=>[s.id,s.axis+' · '+s.name]);
  const genes=[...new Set(D.counts.map(s=>s.gene))].map(k=>[k,k]);
  const alleles=[...new Set(D.alleles.map(s=>s.allele))].map(k=>[k,k]);
  const measures=[['sequence','Somatic sequence calls'],['paired','Two genes together'],['copy','Copy-number codes'],['allele','KRAS variant labels'],['dosage','KRAS allele dosage']];
  const genome=[['nonwgd','Without genome doubling'],['wgd','With genome doubling']];
  host.innerHTML=`<div class="l-cohort-list" role="group" aria-label="Study population">
    ${D.cohorts.map(s=>`<button type="button" data-option="${s.id}"><span>${esc(s.name)}</span><b>${num(s.people)} people</b><small>${esc(s.unit)}</small></button>`).join('')}
    </div><div id="l-description"></div>
    <div id="l-msk"><div class="l-controls">
      ${select('lab-group','Population',groups,first,esc)}
      ${select('lab-measure','Measure',measures,measure,esc)}
      <label class="control"><span id="lab-feature-label"></span><select id="lab-feature"></select></label>
    </div></div>
    <div id="lab-counts" aria-live="polite"></div>
    <div class="more-links">${link('downloads','Download tables and exercises')}${link('chapter/27','Check the denominators')}</div>`;
  const result=$('#lab-counts'),group=$('#lab-group'),mode=$('#lab-measure'),feature=$('#lab-feature');
  const previous={gene:val,allele:val,dosage:val};
  function features(){
    const type=['allele','dosage'].includes(mode.value)?mode.value:'gene';
    const list=type==='dosage'?genome:type==='allele'?alleles:genes;
    $('#lab-feature-label').textContent={gene:'Gene',allele:'Substitution',dosage:'Genome status'}[type];
    feature.innerHTML=options(list,previous[type],esc);
    feature.onchange=()=>{previous[type]=feature.value;show(true);};
  }
  function show(write){
    const sub=pick(D.subsets,group.value),k=feature.value;
    const sk=study.id;
    if(write)replace('labs/cohorts/'+(sk==='g-msk'?sub.id+'/'+k+'/'+mode.value:sk));
    choose($('.l-cohort-list'),sk,id=>{study=pick(D.cohorts,id);show(true);});
    $('#l-msk').hidden=sk!=='g-msk';
    $('#l-description').innerHTML=`<div class="l-study"><div><span class="smallcap">${esc(study.study)}</span><p>${esc(study.scope)} ${cite(study.refs)}</p></div><p>${esc(study.basis)}</p></div>`;
    if(sk!=='g-msk'){
      result.innerHTML=`<div class="l-grid">${D.contrasts.filter(r=>r.cohortId===sk).map(r=>
        panel('Published · '+esc(r.unit),esc(r.measure),`<div class="l-big">${r.numerator===null?r.reportedPercent+'%':frac(r.numerator,r.denominator)+' · '+pct(r.numerator,r.denominator)}</div>
        <p>${esc(r.interpretation)} ${cite(r.refs)}</p>`)).join('')}</div>
        ${insight('A limit of this comparison',esc(study.limitation))}
        ${link({ 'g-tcga':'labs/purity','g-pass':'labs/expression','g-hwang':'labs/spatial' }[sk],'Explore the linked measurement')}`;
      return;
    }
    const n=sub.specimens, title=esc(sub.name);
    let left,right,context,lesson;
    if(mode.value==='allele'){
      const a=D.alleles.find(r=>r.subsetId===sub.id&&r.allele===k);
      const labelOnly=a.labeled-a.shared,callOnly=a.calls-a.shared;
      const different=labelOnly+callOnly;
      left=panel('KRAS · '+k,'Two ways to count',ratio('Somatic calls',a.calls,a.tested)+ratio('Study label',a.labeled,a.withLabel)+
        note('Calls use all on-panel specimens. Labels use specimens with a nonblank KRAS_VARIANT value. Multiple calls can coexist in one sample.'));
      right=panel('Record overlap','Agreement between calls and labels',`<div class="l-trio">
        ${stat('Call only',num(callOnly),'No matching label')}
        ${stat('Both',num(a.shared),'Same change')}
        ${stat('Label only',num(labelOnly),'No matching call')}</div>
        <p>${different?`The two sources disagree on ${num(different)} ${different===1?'specimen':'specimens'}. Comparing totals alone can hide these differences.`:'The two sources agree on which specimens have this substitution. The percentage denominators still differ.'}</p>`);
      lesson=(labelOnly?`The study flagged manually reviewed evidence below the panel threshold in ${num(a.flaggedLabelOnly)} of ${num(labelOnly)} label-only ${labelOnly===1?'record':'records'}. `:'No label-only records in this group. ')+
        (callOnly?`A blank label and multiple qualifying KRAS protein changes occur together in ${num(a.unlabeledMultiCall)} of ${num(callOnly)} call-only ${callOnly===1?'record':'records'}. `:'No call-only records in this group. ')+
        'A missing label does not establish a reference allele.';
    }else if(mode.value==='dosage'){
      const d=pick(D.dosage,sub.id+'-'+k);
      const total=d.eligible-d.unavailable;
      left=panel('KRAS dosage · '+title,'Copy states in the analysis',ratio(d.baselineCopies+(d.baselineCopies==='1'?' mutant copy':' mutant copies'),d.baseline,total)+
        ratio(d.higherCopies+' mutant copies',d.higher,total)+note('Each bar uses only tumors with a reported category in the chosen genome group.'));
      right=panel(k==='wgd'?'Genome doubled':'No genome doubling','Follow the selections',
        `<ol class="l-steps"><li>Study KRAS group <b>${num(sub.krasGroup)}</b></li><li>Copy fit in selected group <b>${num(d.eligible)}</b></li><li>Missing dosage label <b>${num(d.unavailable)}</b></li><li>Usable for these bars <b>${num(total)}</b></li></ol>`);
      lesson=`Two mutant copies can be the baseline after whole-genome doubling. The bars use the study’s dosage field. For Figure 3d, start again with all ${num(d.eligible)} copy fits in this group. Exclude the ${num(d.wtSelected)} ${d.wtSelected===1?'tumor':'tumors'} marked for selection of the wild-type allele, then count positive values in the gain field. Here that gives <b>${frac(d.gained,d.gainTested)} · ${pct(d.gained,d.gainTested)}</b>.${sub.axis==='Study'?' The article reports about '+(k==='wgd'?'43%':'20%')+' in this group.':''} Survival analyses used further exclusions.`;
    }else{
      const r=D.counts.find(r=>r.subsetId===sub.id&&r.gene===k);
      if(mode.value==='paired'){
        const pair=(a,b,count)=>`<div><small>${a} · ${b}</small><b>${num(count)}</b></div>`;
        left=panel('Jointly tested · '+num(r.joint),k+' with '+r.partner,
          `<div class="l-matrix">${pair(k+' +',r.partner+' +',r.both)}${pair(k+' +',r.partner+' −',r.geneOnly)}${pair(k+' −',r.partner+' +',r.partnerOnly)}${pair(k+' −',r.partner+' −',r.neither)}</div>`+
          note('A plus denotes at least one qualifying sequence call. A minus denotes no qualifying call in this panel-defined set.'));
        right=panel('Keep the numerator','Now condition on '+k,
          ratio('Both among jointly tested',r.both,r.joint)+ratio(r.partner+' among '+k+' positive',r.both,r.geneOnly+r.both)+
          note(r.geneOnly+r.both?'The second fraction uses just one row of the four-cell table.':'No jointly tested sample is positive for this gene. A conditional percentage is undefined.'));
        lesson='Co-occurrence can reflect background frequency, selection and measurement. This table alone does not establish a pathway interaction.';
      }else if(mode.value==='copy'){
        left=panel('Source matrix · '+k,'Extreme copy codes',ratio('Exact −2',r.deepLoss,r.copyTested)+ratio('Fractional −1.5',r.fractional,r.copyTested)+ratio('Exact +2',r.amplified,r.copyTested));
        right=panel('Selection','Specimens with copy-number results',`<div class="l-big">${frac(r.copyTested,n)}</div>
          <p>Specimens on the gene’s copy panel with a nonmissing call. The source uses discrete codes. These are not absolute counts of DNA copies.</p>`);
        lesson='The May file separates −2 from −1.5. Across all 2,336 tumors, 98 SMAD4 values were −2 and four were −1.5. All 102 specimens appear as −2 in the portal. The other 2,234 are zero in both. A total copy code cannot assign a gain to a particular allele.';
      }else{
        left=panel('Somatic sequence · '+title,k+' calls',
          `<div class="l-big">${pct(r.detected,r.tested)}</div>${ratio('Positive tumors',r.detected,r.tested)}
          <p>${num(n-r.tested)} of ${num(n)} specimens fall outside this sequence comparison. Count each qualifying tumor once, including when it has multiple events.</p>`);
        right=panel('Same population · study labels','Three genomic groups',
          ratio('Oncogenic KRAS',sub.krasGroup,n)+ratio('Other MAPK driver',sub.otherMapk,n)+ratio('No assigned MAPK driver',sub.mapkWt,n));
        lesson=k==='KRAS'?`The KRAS study group and sequence calls overlap in ${num(sub.krasShared)} tumors. Study group only · ${num(sub.krasGroup-sub.krasShared)}, including ${num(sub.flaggedGroupOnly)} flagged for evidence below the assay threshold. Sequence calls only · ${num(r.detected-sub.krasShared)}. A single KRAS variant label is present for ${num(sub.alleleLabeled)} tumors. Select “KRAS variant labels” to inspect one substitution.`:
          'The genomic labels on the right characterize the whole selected population. They are independent of the gene chosen on the left. A somatic call can be a passenger.';
      }
    }
    context=`${num(n)} tumors from ${num(sub.people)} people. ${sub.axis==='Study'?'Specimen location and disease stage are two overlapping views.':sub.axis==='Specimen'?'Classified by where the sequenced tissue came from.':'Classified by stage at diagnosis, irrespective of which site supplied the sample.'}`;
    const releaseNote=k==='KMT2D'&&mode.value!=='copy'
      ? '<p class="l-meta">KMT2D depends on the gene identifier. Across all 2,336 tumors, the exact symbol selects 86, including 78 with a KRAS call. The <a href="https://www.cbioportal.org/study/summary?id=pdac_msk_2024" target="_blank" rel="noopener noreferrer">public study</a> groups 17 calls labeled MLL2 in 14 additional tumors under Entrez Gene 8085. All 14 also carry KRAS calls, giving 100 and 92 respectively. The panels use exact symbols.</p>'
      : '';
    result.innerHTML=`${releaseNote}<p class="l-meta">${context} ${cite(sub.refs)}</p><div class="l-grid">${left}${right}</div><aside class="l-insight"><p>${lesson}</p></aside>
      <details><summary>Data source and counting rules</summary><p>MSK-IMPACT panels 341, 410, 468 and 505. The tables preserve the 13 May 2026 Datahub snapshot as aggregate counts. The <a href="https://www.cbioportal.org/study/summary?id=pdac_msk_2024" target="_blank" rel="noopener noreferrer">current portal</a> groups calls by gene identifier and can combine copy categories. Sequence counts use on-panel somatic missense, nonsense, nonstop, splice-site, reading-frame, in-frame and translation-start calls. Eligibility does not guarantee sufficient depth at every base.</p>
      <p>Study labels use GENOMIC_GROUP and KRAS_VARIANT. The KRAS_MUTANT flag marks manual review below the usual calling threshold. A second protein change counts here only when it has a distinct nonblank protein annotation. For dosage, use KRAS_MUT_DOSAGE. For gains, remove records with ALLELE_SELECTION equal to “Selection for WT allele” and use nonblank KRAS_MUT_GAINED, including zero. Missing values in one field can have an observed value in another.</p>
      <p>${esc(study.limitation)} Adapted from cBioPortal Datahub under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">Open Database License 1.0 ↗</a>. ${cite(study.refs)}</p></details>`;
  }
  group.onchange=()=>show(true);
  mode.onchange=()=>{features();show(true);};
  features();show(false);
}

const slider=(id,label,max,value,step=1)=>`<label class="l-slider" for="${id}"><span>${label} <output for="${id}" id="${id}-value"></output></span><input id="${id}" type="range" min="0" max="${max}" step="${step}" value="${value}"></label>`;
const within=(s,max,fallback)=>/^\d+$/.test(s)&&Number(s)<=max?Number(s):fallback;
function purity(host,{esc,cite,replace}){
  const [id,p,c,m,q]=active();
  const scenario=pick(D.purity,id);
  const $=s=>host.querySelector(s);
  const counts=[1,2,3,4,5,6].map(n=>[String(n),String(n)]);
  host.innerHTML=`<div class="l-flag">Fictional model · Expected fractions</div>
    ${switcher('Example mixtures',D.purity.map(r=>[r.id,esc(r.name)]))}
    <div class="l-grid">
      ${panel('Inputs','Build a tissue mixture',slider('lab-tumor','Cancer cells',100,scenario.tumorPct)+slider('lab-carriers','Carriers among cancer cells',100,scenario.carrierPct)+
        `<div class="l-controls">${select('lab-total','Copies per cancer cell',counts,'2',esc)}
        ${select('lab-mutant','Mutant copies per carrier',counts,'1',esc)}</div>
        <button id="lab-reset" type="button" class="plain-button">Restore this example</button>`)}
      <section id="lab-mixture" class="l-panel" aria-live="polite"></section>
    </div><div id="lab-calculation"></div>
    <details><summary>Assumptions behind the arithmetic</summary><p>Every background cell contributes two reference copies at this locus. All malignant cells share one total copy number. Only the carrier fraction contributes mutant copies. Each DNA copy contributes equally in expectation. Read sampling, variable DNA recovery, mapping error and assay limits are outside the model. A pathologist’s estimate of tumor area can differ from the fraction of nucleated cells used here.</p></details>
    <div class="more-links">${link('cases/e-purity','Read the biopsy case')}${link('labs/cohorts/g-tcga','Compare TCGA purity groups')}${link('downloads','Reproduce the examples')}</div>`;
  const tumor=$('#lab-tumor'),total=$('#lab-total'),mutant=$('#lab-mutant'),carriers=$('#lab-carriers');
  let example=scenario;
  function render(write){
    const p=Number(tumor.value),c=Number(total.value),q=Number(carriers.value),m=Number(mutant.value);
    $('#lab-tumor-value').textContent=p+'%';
    $('#lab-carriers-value').textContent=q+'%';
    const computed=[p,c,m,q].join('/');
    const changed=computed!==[example.tumorPct,example.totalCopies,example.mutantCopies,example.carrierPct].join('/');
    if(write)replace('labs/purity/'+example.id+(changed?'/'+computed:''));
    const cells=p*100,withVariant=p*q,altered=withVariant*m,other=c*cells-altered,background=(10000-cells)*2;
    const copies=altered+other+background;
    const tone=['#b75126','#19786d','#b5cace'];
    const mixture=[altered,other,background],labels=['Mutant','Tumor reference','Background'];
    let start=0;
    const strips=mixture.map((x,i)=>{
      const width=x/copies*100;
      const mark=`<rect x="${start}" y="0" width="${width}" height="12" fill="${tone[i]}"/>`;
      start+=width;
      return mark;
    });
    $('#lab-mixture').innerHTML=`<span class="smallcap">Expected variant allele fraction</span>
      <strong class="l-major" id="lab-vaf">${(100*altered/copies).toFixed(2)}%</strong>
      <p>${num(altered)} mutant copies among ${num(copies)} local DNA copies</p>
      <svg viewBox="0 0 100 12" class="l-strip" aria-hidden="true">${strips.join('')}</svg>
      <div class="l-legend">${labels.map((s,i)=>`<span><i style="background:${tone[i]}"></i>${s} <b>${num(mixture[i])}</b></span>`).join('')}</div>
      <p class="l-help">Modeled per 10,000 cells. ${num(cells)} are cancer cells and ${num(withVariant)} carry the variant.</p>`;
    $('#lab-calculation').innerHTML=insight(changed?'Your mixture':esc(example.name),
      `${changed?'The sliders now differ from the starting example.':esc(example.explanation)} Mutant copies equal ${num(withVariant)} × ${m}. All copies equal (${num(cells)} × ${c}) + (${num(10000-cells)} × 2). ${cite(example.refs)}`);
  }
  function limits(m){
    mutant.innerHTML=options(counts.slice(0,Number(total.value)),String(Math.min(Number(total.value),m)),esc);
  }
  function load(r,initial=false){
    example=r;
    choose($('.l-choices'),r.id,key=>load(pick(D.purity,key)));
    const custom=initial&&Number(c)>0&&Number(m)>0&&Number(m)<=Number(c)&&Number(c)<=6&&[p,c,m,q].every(v=>/^\d+$/.test(v));
    total.value=String(custom?Number(c):r.totalCopies);
    limits(custom?Number(m):r.mutantCopies);
    tumor.value=custom?within(p,100,r.tumorPct):r.tumorPct;
    carriers.value=custom?within(q,100,r.carrierPct):r.carrierPct;
    render(!initial);
  }
  for(const input of [tumor,carriers])input.oninput=()=>render(true);
  total.onchange=()=>{limits(Number(mutant.value));render(true);};
  mutant.onchange=()=>render(true);
  $('#lab-reset').onclick=()=>load(example);
  load(scenario,true);
}

function expression(host,{esc,cite,replace}){
  const [f,b]=active();
  const $=s=>host.querySelector(s);
  const presets=[['classical','Classical-rich',80,15],['mixed','Mixed',80,50],['basal','Basal-rich',80,85],['dilute','Dilute',25,50]];
  host.innerHTML=`<div class="l-flag">Synthetic RNA values · Arbitrary linear units</div>
    <div class="l-grid l-asymmetric">
      <div>${panel('Composition','Mix two programs',switcher('Starting profiles',presets)+
        slider('lab-rna','Tumor share of all RNA',100,within(f,100,80))+
        slider('lab-basal','Basal-like share of tumor RNA',100,within(b,100,50))+
        `<div id="lab-rna-mix"></div>`+
        note('Here the background contributes zero for these four markers, to isolate dilution. Real background cells can express them. Shares represent RNA contributions, not cell counts.'))}</div>
      <div class="l-panel"><span class="smallcap">Expression per marker</span><h2>Tumor component and bulk</h2>
      <div class="l-legend"><span><i style="background:#23796c"></i>Tumor alone</span><span><i style="background:#b75126"></i>Whole specimen</span></div>
      <div id="lab-profiles" aria-live="polite"></div></div>
    </div><div id="lab-profile-note"></div>
    <details><summary>View the mixture formula and input profiles</summary>
    <p>For each marker, let b be the basal-like share and t the tumor share, both expressed as fractions. Tumor signal = (1 − b) × classical + b × basal-like. Bulk signal = t × tumor signal + (1 − t) × background. The linear scale runs from 0 to 10.</p>
    <div class="l-grid">${D.expression.map(r=>`<div class="l-method"><b>${r.gene}</b><br>Classical ${r.classical} · basal-like ${r.basal} · background ${r.background}<p>${esc(r.context)} ${cite(r.refs)}</p></div>`).join('')}</div></details>
    <div class="more-links">${link('labs/spatial','See the tissue context')}${link('labs/cohorts/g-pass','Inspect PASS-01')}${link('chapter/11','Read about cell states')}</div>`;
  const tumor=$('#lab-rna'),basal=$('#lab-basal');
  function draw(write){
    const t=Number(tumor.value)/100,b=Number(basal.value)/100;
    if(write)replace('labs/expression/'+tumor.value+'/'+basal.value);
    choose($('.l-choices'),presets.find(v=>v[2]===Number(tumor.value)&&v[3]===Number(basal.value))?.[0],key=>{
      const values=presets.find(v=>v[0]===key);
      tumor.value=values[2];basal.value=values[3];draw(true);
    });
    $('#lab-rna-value').textContent=tumor.value+'%';
    $('#lab-basal-value').textContent=basal.value+'%';
    $('#lab-rna-mix').innerHTML=`<div class="l-trio">${[['Classical',t*(1-b)],['Basal-like',t*b],['Other',1-t]].map(([name,val])=>stat(name,pct(val,1),'of all RNA')).join('')}</div>`;
    $('#lab-profiles').innerHTML=D.expression.map(r=>{
      const signal=(1-b)*r.classical+b*r.basal, bulk=t*signal+(1-t)*r.background;
      return `<div class="l-marker" data-marker-gene="${r.gene}"><b>${r.gene}</b> · ${esc(r.program)}
      <div>${bar(signal,10)}<span><span class="l-reader">Tumor </span>${signal.toFixed(2)}</span></div>
      <div>${bar(bulk,10)}<span><span class="l-reader">Bulk </span>${bulk.toFixed(2)}</span></div></div>`;
    }).join('');
    const read=t===0?'Only the assumed background is visible in bulk. The tumor profile is a hypothetical input.':b===0.5?
      'The two programs contribute equally here. The same average could also come from cells co-expressing both sets of markers.':
      'Hold the basal-like share fixed and change only tumor RNA. Every bulk signal moves, yet the assumed tumor program stays the same.';
    $('#lab-profile-note').innerHTML=insight('What the average hides',read+' This exercise does not assign a clinical subtype or predict chemotherapy response. '+cite(D.expression[0].refs));
  }
  tumor.oninput=basal.oninput=()=>draw(true);draw(false);
}

function neighborhood(r,focus){
  const total=r.malignant+r.fibroblast+r.immune;
  // A deterministic schematic. Position and icon count have no patient-level meaning.
  const centers=[[111,91],[257,167],[334,62]];
  const groups=['malignant','fibroblast','immune'];
  let cells='';
  const positions=[];
  for(let i=0;i<total;i++){
    const type=i<r.malignant?0:i<r.malignant+r.fibroblast?1:2;
    let x,y,angle;
    if(!type){
      const j=i%3, count=Math.ceil((r.malignant-j)/3),k=Math.floor(i/3);
      angle=360*k/count+j*21;
      const t=angle*Math.PI/180;
      x=centers[j][0]+Math.cos(t)*34;y=centers[j][1]+Math.sin(t)*26;
    }else{
      const radius=type===1?26:16;
      let score=-1;
      for(let j=0;j<120;j++){
        const px=25+(291*i+157*j+13*j*j)%370,py=22+(31*i*i+53*j+71*i*j)%211;
        const sep=Math.min(...positions.map(([a,b,l])=>Math.hypot(px-a,py-b)-l),
          ...centers.map(([a,b])=>Math.hypot(px-a,py-b)-37));
        if(sep>score){score=sep;x=px;y=py;}
      }
      angle=type===1?Math.sin(i*.69)*37:(i*37)%360;
      if(score<0)continue;
    }
    positions.push([x,y,[16,18,10][type]]);
    const shape=[
      '<path d="M-18 -9 Q-10 -19 5 -15 Q19 -14 18 2 L12 15 Q0 21 -13 11 Z" fill="#ebac77" stroke="#934d27" stroke-width="1.2"/><ellipse cx="4" cy="1" rx="6" ry="9" fill="#84425b"/><circle cx="4" cy="-2" r="2" fill="#df99a7"/>',
      '<path d="M-27 1 Q-1 -16 27 -2 Q-6 16 -27 1" fill="#6ba69d" stroke="#306a66"/><ellipse rx="10" ry="3.4" fill="#194e57"/>',
      '<circle r="10" fill="#bab3dc" stroke="#5e4a85"/><path d="M-4 -5 C-10 -3 -6 8 1 6 Q9 6 5 0 L2 1 L2 -4 Q1 -8 -4 -5" fill="#544079"/>'
    ][type];
    cells+=`<g data-kind="${groups[type]}" opacity="${focus==='all'||focus===groups[type]?1:.13}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle})">${shape}</g>`;
  }
  const fibers=Array.from({length:25},(_,i)=>{
    const y=i*11;
    return `<path d="M0 ${y} Q140 ${y-48} 210 ${y+1} T420 ${y+2}" stroke="#d6c7ac" stroke-opacity=".3" fill="none"/>`;
  }).join('');
  return `<svg viewBox="0 0 420 260" role="img" aria-label="Illustrative neighborhood with ${r.malignant} cancer cell icons, ${r.fibroblast} fibroblast icons and ${r.immune} immune cell icons.">
    <rect width="420" height="260" rx="6" fill="#faf3e9"/>${fibers}
    ${centers.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="47" ry="38" stroke="#d0a577" fill="#f9ebd7"/>`).join('')}
    ${cells}</svg>`;
}
function spatial(host,{esc,cite,replace}){
  const [initial,layer]=active();
  let row=pick(D.spatial,initial);
  const labels=[['all','All cells'],['malignant','Malignant'],['fibroblast','Fibroblasts'],['immune','Immune']];
  let focus=labels.some(l=>l[0]===layer)?layer:'all';
  host.innerHTML=`<div class="l-flag">Illustration · Constructed cell counts and locations</div>
    ${switcher('Select an observed community',D.spatial.map(r=>[r.id,esc(r.name)]))}
    <div class="l-grid"><figure class="l-panel"><div id="lab-field"></div>
      ${switcher('Highlight a cell class',labels)}
      <div id="lab-key" class="l-legend"></div>
      <figcaption class="l-help">Counts describe the icons in this drawing. No patient coordinates, microscopic field or measured cell densities are shown.</figcaption></figure>
    <div id="lab-community" aria-live="polite"></div></div>
    ${insight('Regional RNA and cell coordinates','Hwang and colleagues profiled 21 tumors spatially, including 18 with matching single-nucleus data. The controls change an illustration of regional expression patterns. Counts and positions are constructed. '+cite(row.refs))}
    ${insight('Measured proximity in a separate cohort','Väyrynen and colleagues estimated the probability of at least one M2-like macrophage within 20 µm of a tumor cell. Across 292 patients the adjusted disease-free survival hazard ratio was 1.72 (95% CI 1.14–2.60), highest versus lowest quartile. A denser population alone creates more neighbors. A spatial test could shuffle phenotype labels among macrophages within each tissue compartment, retaining cell positions and counts. Neither co-location nor that test establishes signaling. '+cite(['b-p33262135']))}
    <div class="more-links">${link('labs/cohorts/g-hwang','Assay coverage by participant')}${link('labs/expression','Mix RNA signals')}${link('chapter/12','Spatial evidence')}</div>`;
  function draw(write){
    if(write)replace('labs/spatial/'+row.id+'/'+focus);
    const [types,layers]=host.querySelectorAll('.l-choices');
    choose(types,row.id,id=>{row=pick(D.spatial,id);draw(true);});
    choose(layers,focus,id=>{focus=id;draw(true);});
    host.querySelector('#lab-field').innerHTML=neighborhood(row,focus);
    host.querySelector('#lab-key').innerHTML=labels.slice(1).map(([key,label],i)=>
      `<span><i style="background:${['#cc743f','#35796f','#735f9e'][i]}"></i>${label} · ${row[key]}</span>`).join('');
    const look={all:'Mixed field',malignant:'Malignant epithelial cells',fibroblast:'Cancer-associated fibroblasts',immune:'Immune cell populations'};
    const comment={all:row.limitation,malignant:'A cluster can contain cells with several programs. A regional average obscures whether the same cells co-express their markers.',
      fibroblast:'The elongated shapes represent several possible fibroblast states. Shape alone cannot identify an expression program.',
      immune:'The violet icons combine several immune populations. Their location alone cannot establish an effective anti-tumor response.'};
    host.querySelector('#lab-community').innerHTML=panel('Published association',esc(row.motif),
      `<p>${esc(row.description)} ${cite(row.refs)}</p><div class="l-method"><b>${look[focus]}</b><p>${esc(comment[focus])}</p></div>`);
  }
  draw(false);
}

function evolution(host,{esc,cite,replace}){
  const rows=D.evolution;
  const marks=[...new Set(rows.flatMap(r=>r.events))];
  const [initial,comparison]=active();
  let row=pick(rows,initial||'e-progression');
  const points=[[50,110],[166,110],[277,54],[277,166],[405,54],[405,166]];
  const $=s=>host.querySelector(s);
  host.innerHTML=`<div class="l-flag">Fictional · One possible history</div>
    <div class="l-grid">
      <section class="l-panel"><span class="smallcap">Lineage and sampling</span>
        <div id="lab-tree"></div>
        ${switcher('Sampling point',rows.map((r,i)=>[r.id,(i+1)+' · '+esc(r.name)]))}
        ${note('Lines represent possible ancestry. The unconnected blood sample can include DNA from multiple branches. Spacing does not measure elapsed time.')}
      </section>
      <div class="l-panel"><span class="smallcap">Compare observations</span>
        ${select('lab-previous','Compare selected sample with',rows.map(r=>[r.id,r.name]),comparison||'e-core',esc)}
        <div id="lab-events" aria-live="polite"></div>
      </div>
    </div><div id="lab-history"></div><div class="more-links">${link('cases/e-ras','Follow a case')}${link('chapter/25','Evolution and resistance')}</div>`;
  const prev=$('#lab-previous');
  function show(write){
    const before=pick(rows,prev.value);
    if(write)replace('labs/evolution/'+row.id+'/'+before.id);
    choose($('.l-choices'),row.id,id=>{row=pick(rows,id);show(true);});
    const branches=rows.map((r,i)=>{
      if(!r.parent)return '';
      const [x,y]=points[rows.findIndex(t=>t.id===r.parent)], [xx,yy]=points[i];
      return `<path d="M${x} ${y} C${x+60} ${y} ${xx-60} ${yy} ${xx} ${yy}" fill="none" stroke="#7daca8" stroke-width="4"/>`;
    }).join('');
    const nodes=rows.map((r,i)=>{
      const sel=row===r,base=before===r;
      return `<g transform="translate(${points[i].join(' ')})">
        <circle r="24" fill="${sel?'#095e59':'#e5efed'}" stroke="${base?'#a34a21':'#095e59'}" stroke-width="${base?5:1.2}"/>
        <text fill="${sel?'white':'#164844'}" y="6" font-weight="bold" font-size="20">${i+1}</text>
        <text y="44" font-size="17" fill="#153751">${esc(r.site)}</text></g>`;
    }).join('');
    $('#lab-tree').innerHTML=`<svg viewBox="0 0 466 226" role="img" aria-label="Illustrative tree. The duct lesion leads to the primary and two distant branches. A later liver sample is linked to the first liver lesion. Blood is a separate measurement." text-anchor="middle">${branches}${nodes}</svg>`;
    const abbrev=r=>`${rows.indexOf(r)+1} · ${esc(r.site)}`;
    $('#lab-events').innerHTML=`<table class="l-events"><thead><tr><th scope="col">Finding</th><th scope="col">${abbrev(before)}</th><th scope="col">${abbrev(row)}</th></tr></thead><tbody>
      ${marks.map(m=>`<tr><th scope="row">${esc(m)}</th>${[before,row].map(r=>r.events.includes(m)?'<td class="is-hit">Seen</td>':'<td>—</td>').join('')}</tr>`).join('')}
      </tbody></table>${note('A dash means unobserved here. A, B and C are invented lineage markers. A missing signal does not prove loss of a clone.')}`;
    $('#lab-history').innerHTML=insight(esc(row.time)+' · '+esc(row.question),esc(row.interpretation)+' '+cite(row.refs)+`</p><p><b>Still uncertain</b> · ${esc(row.uncertain)}. Selected sample compared with ${esc(before.name.toLowerCase())}.`);
  }
  prev.onchange=()=>show(true);show(false);
}

function liquid(host,{esc,cite,replace}){
  let row=pick(D.liquid,active()[0]);
  const stories=D.liquid.filter(r=>r.order===1);
  const $=s=>host.querySelector(s);
  host.innerHTML=`<div class="l-flag">Fictional · Three separate clinical histories</div>
    ${switcher('Choose a history',stories.map(r=>[r.id,esc(r.series)]))}
    <div class="l-grid l-timeline">
      <div class="l-panel">
        <span class="smallcap">Follow the visits</span><h2 id="lab-series"></h2>
        <div id="lab-visits"></div>
        ${note('Each row uses its own scale, from zero to the highest value in this history. Visits are equally spaced even when the time between them varies.')}
      </div>
      <div id="lab-visit" aria-live="polite"></div>
    </div>
    <details><summary>Factors that affect CA19-9</summary>
      <p>CA19-9 is a carbohydrate antigen. Some people make very little. Obstruction of bile flow can raise both CA19-9 and bilirubin. Plasma DNA represents a mixture of sources, and some tumors release little DNA into the blood.</p>
      <p><b>Not detected</b> means the assay found no signal above its limit. <b>No result</b> means the test did not yield an interpretable measurement. <b>Not tested</b> means no assay was performed. None supplies a numeric zero. ${cite([...new Set(D.liquid.flatMap(r=>r.refs))])}</p>
    </details>
    <div class="more-links">${link('cases/e-relapse','Recurrence after surgery')}${link('chapter/14','Specimens and biomarkers')}${link('labs/purity','Model DNA dilution')}</div>`;
  function timeline(){
    const points=D.liquid.filter(r=>r.series===row.series).sort((a,b)=>a.order-b.order);
    $('#lab-series').textContent=row.series;
    const series=[['ca19','CA19-9','U/mL'],['bilirubin','Total bilirubin','mg/dL'],['variantPct','Tracked variant in plasma','% of allele copies']];
    $('#lab-visits').innerHTML=`<div class="l-visits" style="--visits:${points.length}">
      <div role="group" aria-label="Visit" class="l-days">${points.map(r=>`<button type="button" data-option="${r.id}" aria-label="${esc(r.time==='Presentation'?'Initial visit · Presentation':r.time)}">${esc(r.time==='Presentation'?'Initial':r.time)}</button>`).join('')}</div>
      ${series.map(([key,title,units])=>{
        const max=Math.max(...points.map(p=>p[key]??0));
        return `<section class="l-signal"><h3>${title} <small>· ${units}</small></h3>
          <div class="l-columns">${points.map(r=>{
            const value=r[key],height=value===null?0:100*value/max;
            return `<div data-visit="${r.id}"><span class="l-post" aria-hidden="true"><i style="height:${height}%"></i></span>
              <span class="l-sr">${esc(r.time)} · </span><b>${value===null?esc(r.plasma):num(value)}</b></div>`;
          }).join('')}</div></section>`;
      }).join('')}</div>`;
  }
  function display(write){
    if(write)replace('labs/liquid/'+row.id);
    choose($('.l-choices'),stories.find(r=>r.series===row.series).id,id=>{row=pick(D.liquid,id);timeline();display(true);});
    choose($('.l-days'),row.id,id=>{row=pick(D.liquid,id);display(true);});
    for(const item of host.querySelectorAll('[data-visit]'))item.classList.toggle('l-now',item.dataset.visit===row.id);
    const plasma=esc(row.plasma)+(row.variantPct===null?'':' · '+num(row.variantPct)+'%');
    $('#lab-visit').innerHTML=panel('Visit '+row.order,esc(row.time),
      `<p>${esc(row.context)}</p><div class="l-method">CA19-9 <b>${num(row.ca19)} U/mL</b><br>Bilirubin <b>${num(row.bilirubin)} mg/dL</b><br>Plasma DNA <b>${plasma}</b></div>`)+
      insight('Read the three signals together',esc(row.interpretation)+' '+cite(row.refs));
  }
  timeline();display(false);
}

function trials(host,{esc,cite,replace}){
  const [a,b]=active(),worked=D.trialReads;
  const valid=id=>D.trials.some(r=>r.id===id);
  const first=valid(a)?a:worked[0].first;
  const second=valid(b)?b:(worked.find(r=>r.first===first)?.second||worked[0].first);
  const trialOptions=D.trials.map(r=>[r.id,r.study]);
  const $=s=>host.querySelector(s);
  host.innerHTML=`<div class="l-compare">
    ${select('lab-worked','Worked comparison',[['','Choose your own pair'],...worked.map(r=>[r.id,r.question])],'',esc)}
    <div class="l-grid">${select('lab-first','Report A',trialOptions,first,esc)}${select('lab-second','Report B',trialOptions,second,esc)}</div>
    <div id="lab-comparison"></div></div>
    <div class="more-links">${link('chapter/28','Trial design and endpoints')}${link('trials','Trial records')}${link('actions','Read regulatory decisions')}</div>`;
  const left=$('#lab-first'),right=$('#lab-second'),lesson=$('#lab-worked');
  function show(write){
    const rows=[pick(D.trials,left.value),pick(D.trials,right.value)];
    const card=worked.find(t=>t.first===left.value&&t.second===right.value);
    lesson.value=card?.id||'';
    if(write)replace('labs/trials/'+left.value+'/'+right.value);
    const question=card?esc(card.question):left.value===right.value?'Single study record':'Eligibility and overlap';
    const reading=card?esc(card.answer)+' '+cite(card.refs):left.value===right.value?
      'Both columns show the same record. Look at who was included, how the endpoint was measured and what remains uncertain. Select another report to compare.':
      'Start with stage, prior treatment and required markers. Then check when follow-up began, which analysis population was included and whether the comparator was randomized. The numbers alone cannot establish which therapy is better.';
    const line=(name,body)=>`<div class="l-pair"><h3>${name}</h3><div>${rows.map((r,i)=>`<div><b class="l-pair-key">${i?'B':'A'} · </b>${body(r)}</div>`).join('')}</div></div>`;
    const combine=(r,...keys)=>keys.map(k=>esc(r[k])).join('<br>');
    $('#lab-comparison').innerHTML=`<section class="l-answer"><h2>${question}</h2><p>${reading}</p></section>
      ${note(left.value===right.value?'The columns repeat the same record. Select a different study or population to compare.':
        rows[0].registry===rows[1].registry&&/^NCT\d{8}$/.test(rows[0].registry)?'Both records use the same trial registration. Check for repeated participants before interpreting any numerical difference.':
        'Check for overlapping participants, different eligibility rules and different starting points.')}
      ${line('Study and registration',r=>`<a href="#trials/${r.id}">${esc(r.study)}</a><br>${esc(r.registry)} ${cite(r.refs)}`)}
      ${line('Clinical setting and biomarker',r=>combine(r,'setting','biomarker'))}
      ${line('Phase and design',r=>(/^\d/.test(r.phase)?'Phase ':'')+combine(r,'phase','design'))}
      ${line('Analysis population',r=>esc(r.population))}
      ${line('Intervention',r=>esc(r.regimen))}
      ${line('Comparator',r=>esc(r.comparator))}
      ${line('Endpoint and assessment',r=>combine(r,'endpoint','assessment'))}
      ${line('Estimate and uncertainty',r=>(r.total?`<b>${frac(r.positive,r.total)} reported responses</b><br>`:'')+combine(r,'estimate','uncertainty'))}
      ${line('Data cutoff or report date',r=>esc(r.cutoff))}
      ${line('Safety',r=>esc(r.safety))}
      ${line('Limits on interpretation',r=>esc(r.limitation)+' '+cite(r.refs))}`;
  }
  lesson.onchange=()=>{
    const r=worked.find(t=>t.id===lesson.value);
    if(r){left.value=r.first;right.value=r.second;show(true);}
    else left.focus();
  };
  left.onchange=right.onchange=()=>show(true);
  show(false);
}

const xyz=atom=>atom.slice(3);
const difference=(a,b)=>a.map((n,i)=>n-b[i]);
const unit=a=>a.map(n=>n/Math.hypot(...a));
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const colors={N:'#82aaff',P:'#f1a844',O:'#ff787d',S:'#ffe278',F:'#7de6ca',Cl:'#88dd93'};
let resize;
function drawModel(canvas,model,reading,state){
  const ctx=canvas.getContext('2d');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const pixel=Math.min(window.devicePixelRatio||1,2.5);
  canvas.width=Math.round(w*pixel);
  canvas.height=Math.round(h*pixel);
  ctx.setTransform(pixel,0,0,pixel,0,0);
  const site=model.sites[reading.position];
  const target=state.nucleotide?model.nucleotide:model.ligand;
  const trace=model.segments.flat();
  const pa=state.nucleotide?reading.nucleotideProteinAtom:reading.proteinAtom;
  const la=state.nucleotide?reading.nucleotideAtom:reading.ligandAtom;
  const pair=site?[site.atoms.find(a=>a[1]===pa),target.atoms.find(a=>a[1]===la)]:null;
  const focusAtoms=[...(site?.atoms||[]),...target.atoms].map(xyz);
  const fit=state.close?focusAtoms:trace.concat(model.partner.flat()).map(r=>r.slice(2));
  const middle=[0,1,2].map(i=>(Math.min(...fit.map(a=>a[i]))+Math.max(...fit.map(a=>a[i])))/2);
  // Keep the frame stable across residues, including long side chains outside the trace.
  const visible=state.close?fit:fit.concat(...[...Object.values(model.sites),model.nucleotide,model.ligand]
    .filter(Boolean).map(bundle=>bundle.atoms.map(xyz)));
  const radius=Math.max(5,...visible.map(a=>Math.hypot(...difference(a,middle))));
  const scale=.45*Math.min(w,h)/radius*state.zoom;
  // Use conserved landmarks for a common starting view. In close-up, align the selected pair.
  const ca=n=>trace.find(a=>a[0]===n).slice(2);
  const origin=ca(12);
  const horizontal=unit(pair&&state.close?difference(xyz(pair[1]),xyz(pair[0])):difference(ca(117),origin));
  const spread=[35,16,117].map(n=>difference(ca(n),origin));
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
  for(const [source,other] of [[model.segments,false],[model.partner,true]]){
    for(const segment of source){
      const points=segment.map(a=>project(a.slice(2)));
      for(let i=1;i<segment.length;i++){
        const a=points[i-1],b=points[i],n=segment[i][0];
        const color=other?'#c4acef':n>=30&&n<=38?'#9ac8ff':n>=60&&n<=76?'#ff9dae':'#67d7ca';
        segments.push({a,b,color,depth:(a[2]+b[2])/2});
      }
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
  for(const [bundle,base] of [[site,'#ff9151'],[model.ligand,'#ffe274'],[model.nucleotide,'#91eea6']]){
    if(!bundle||state.close&&bundle!==site&&bundle!==target)continue;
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

function structures(host,{esc,cite,replace}){
  const $=s=>host.querySelector(s);
  const [accession,pos,target]=active();
  const names=D.structures.map(s=>[s.pdb,s.pdb+' · '+(s.allele==='WT'?'Gly12':s.allele)+' · '+(s.drug||s.nucleotide)]);
  const positions=D.measurements.filter(r=>r.pdb===names[0][0]).map(r=>[String(r.position),r.position+' · '+r.region]);
  const pdb=names.some(([k])=>k===accession)?accession:'7RPZ';
  host.innerHTML=`<div class="l-controls">
      ${select('lab-pdb','X-ray structure',names,pdb,esc)}
      ${select('lab-site','KRAS position',positions,pos,esc)}
      <label class="control" for="lab-target">Measure to<select id="lab-target"></select></label>
    </div>
    <div class="l-grid l-model">
      <div>
        <div class="l-stage">
          <div id="lab-model-label"></div>
          <canvas tabindex="0" id="lab-model" role="img" aria-describedby="lab-rotate lab-pair"></canvas>
          <div class="l-legend" id="lab-legend"></div>
        </div>
        <div class="l-tools">
          <button type="button" class="plain-button" id="lab-focus" aria-pressed="false">Close-up</button>
          <button type="button" class="plain-button" id="lab-left" aria-label="Rotate left">↶ Left</button>
          <button type="button" class="plain-button" id="lab-right" aria-label="Rotate right">Right ↷</button>
          <button type="button" class="plain-button" id="lab-reset">Reset view</button>
          <label class="control" for="lab-zoom">Zoom<input id="lab-zoom" type="range" min="50" max="320" step="10" value="100"></label>
        </div>
        <p class="l-help" id="lab-rotate">Drag the structure or use the arrow keys to rotate it. Use + or − to zoom and Home to reset. Close-up isolates the selected residue and target. A dashed line joins the nearest observed heavy atoms.</p>
      </div>
      <div class="l-panel" id="lab-reading" aria-live="polite"></div>
    </div>
    <div id="lab-peers"></div>
    <details><summary>Measurements, sequence and display</summary>
      <p>The trace connects observed alpha carbons within continuous segments. Switch I and II are flexible regions involved in recognition. The carbon atoms of the selected site are orange, the drug gold and the nucleotide green. Other colors mark nitrogen (blue), oxygen (red), phosphorus (amber) and sulfur (yellow).</p>
      <p>Distances are straight lines in the deposited model, measured in ångströms (Å). Only non-hydrogen atoms of the selected groups enter the calculation. Protein atoms include the backbone. The view omits water, metals and most side chains. A gap in the coordinates stays a gap.</p>
      <p>Positions use human KRAS4B numbering. G12D, for example, replaces glycine with aspartate at position 12. Construct differences below refer to aligned substitutions in the modeled protein, excluding terminal tags. GDP is guanosine diphosphate. GNP is a GTP analog used in the crystal.</p>
      <p>PDB entries represent individual experimental constructs and nucleotide states. A distance alone cannot measure affinity, selectivity, response or resistance. No pose was predicted. Coordinates are archived with the reader. The structures and measurements tables include accession codes and source links.</p>
    </details>
    <div class="more-links">${link('downloads','Download measurements')}${link('chapter/5','KRAS in pancreatic cancer')}${link('chapter/22','Clinical evidence')}</div>`;
  const id=$('#lab-pdb'),site=$('#lab-site'),to=$('#lab-target'),canvas=$('#lab-model'),focus=$('#lab-focus'),zoom=$('#lab-zoom');
  const state={close:false,x:0,y:0,zoom:1,nucleotide:target==='nucleotide'};
  let model,reading;
  function draw(){
    if(model)drawModel(canvas,model,reading,state);
  }
  function reset(){
    state.x=state.y=0;state.zoom=1;state.close=false;
    zoom.value='100';focus.setAttribute('aria-pressed','false');draw();
  }
  function update(write,keepFocus=false){
    const entry=D.structures.find(s=>s.pdb===id.value);
    model=D.coordinates[entry.pdb];
    reading=D.measurements.find(r=>r.pdb===entry.pdb&&r.position===Number(site.value));
    const r=reading;
    const choices=entry.drug?[['drug',entry.drug+' · '+entry.component]]:[];
    choices.push(['nucleotide',entry.nucleotide+(entry.nucleotide==='GNP'?' · GTP analog':'')]);
    to.innerHTML=options(choices,state.nucleotide?'nucleotide':'drug',esc);
    to.disabled=!entry.drug;
    const nt=to.value==='nucleotide',name=nt?entry.nucleotide:entry.drug;
    state.nucleotide=nt;
    if(write)replace('labs/structures/'+entry.pdb+'/'+r.position+(nt&&entry.drug?'/nucleotide':''));
    const d=nt?r.nucleotideDistance:r.distance;
    const aa=nt?r.nucleotideProteinAtom:r.proteinAtom,lig=nt?r.nucleotideAtom:r.ligandAtom;
    const residue=r.observed?r.observed+r.position:r.position+' · missing';
    const caption=entry.pdb+' · KRAS '+residue+' / '+name;
    $('#lab-model-label').textContent=caption;
    canvas.setAttribute('aria-label',caption+(d===null?' · no pair to draw':' · '+d.toFixed(2)+' Å'));
    const marks=[['#67d7ca','KRAS'],['#9ac8ff','Switch I'],['#ff9dae','Switch II'],['#91eea6',entry.nucleotide]];
    if(entry.partnerLength)marks.push(['#c4acef','Cyclophilin A']);
    if(entry.drug)marks.push(['#ffe274',entry.drug]);
    if(r.observed)marks.push(['#ff9151',residue]);
    $('#lab-legend').innerHTML=marks.map(([color,label])=>`<span><i style="background:${color}"></i>${esc(label)}</span>`).join('');
    const explanation={
      '6OIM':'Sotorasib forms a covalent bond at Cys12. This model illustrates chemistry specific to that residue. A G12D substitution introduces a different side chain.',
      '7RPZ':'MRTX1133 is modeled with Asp12 and GDP. Compare with 5US4 to inspect the same KRAS allele in a different construct without the drug.',
      '9BG6':'Daraxonrasib is part of a complex with cyclophilin A and GNP-bound KRAS. Compare 9BG9 to see the same drug with glycine at position 12.',
      '9BG9':'Glycine is present at position 12. This construct also has three other substitutions. The ternary complex includes cyclophilin A and GNP-bound KRAS.'
    }[entry.pdb]||'This structure provides a GDP-bound comparison without a modeled inhibitor. The nearest atom can be part of the backbone even when the side chain differs.';
    const label=entry.changes.length?entry.changes.join(', '):'No aligned substitutions';
    $('#lab-reading').innerHTML=`<span class="smallcap">${esc(r.region)} · ${r.reference}${r.position} reference</span>
      <h2>${residue} to ${esc(name)}</h2>
      <div class="l-big">${d===null?'Unavailable':d.toFixed(2)+' Å'}</div>
      <p id="lab-pair">${d===null?'The selected residue has no modeled coordinates in this structure. Choose a different position or compare the structures below.':`Nearest pair · KRAS ${aa} to ${nt?r.nucleotide:r.target} ${lig}.`}</p>
      <p>${esc(explanation)}</p>
      <div class="l-method"><b>${entry.pdb} · ${entry.resolution.toFixed(2)} Å resolution</b>
        <br>KRAS chain ${entry.chain} · ${entry.traceLength} trace positions
        ${entry.partnerLength?`<br>Cyclophilin A chain D · ${entry.partnerLength} trace positions`:''}
        <br>${esc(label)} ${cite(entry.refs)}</div>`;
    const peers=D.measurements.filter(s=>s.position===r.position);
    $('#lab-peers').innerHTML=`<h2>Position ${r.position} across the structures</h2>
      ${note('Stay at this position and switch structures. The two distance columns refer to different molecules. A dash means there is no modeled drug.')}
      <div class="l-peers">
        <div class="l-peer" aria-hidden="true"><span>Protein and drug</span><span>Nucleotide</span><span>Drug</span></div>
        ${peers.map(s=>{
          const e=D.structures.find(t=>t.pdb===s.pdb);
          const ang=v=>v===null?'Missing':v.toFixed(2)+' Å';
          return `<a class="l-peer" href="#labs/structures/${s.pdb}/${s.position}${nt&&e.drug?'/nucleotide':''}" ${s.pdb===r.pdb?'aria-current="true"':''}>
            <span><b>${s.pdb}</b> · ${e.allele==='WT'?'Gly12':e.allele} ${esc(e.drug)}<small>${s.observed?s.observed+s.position:'Position unobserved'}</small></span>
            <span>${e.nucleotide}<br>${ang(s.nucleotideDistance)}</span>
            <span><span class="l-sr">Drug </span>${e.drug?ang(s.distance):'—'}</span></a>`;
        }).join('')}</div>`;
    const close=keepFocus&&state.close&&!!r.observed;
    focus.disabled=!r.observed;
    reset();
    if(close)focus.click();
  }
  id.onchange=()=>{state.nucleotide=false;update(true,true);};
  site.onchange=()=>update(true,true);
  to.onchange=()=>{state.nucleotide=to.value==='nucleotide';update(true,true);};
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
  update(false);
  resize=new ResizeObserver(draw);resize.observe(canvas);
}
const views={structures,evolution,cohorts,spatial,liquid,purity,expression,trials};
window.PdacLabs={items,neighborhood,render(id,host,api){
  resize?.disconnect();
  document.title=items.find(item=>item.id===id).name+' · PDAC Atlas · Benjamin Lewis';
  views[id](host,api);
}};
})();
