// Chapters keep their original numbers. A learning path supplies an alternative reading order.
function learningTools({D,view,heading,cite,esc,link,opts,select,href,replace}) {
  const routes = [
    {id:'A', name:'Biology', question:'Which cell sends the signal?', order:[1,21,5,22,23,24],
      kit:'scf', focus:'Start in a normal tissue',
      text:'A mast cell, a marrow stem cell and an interstitial cell of Cajal can all express KIT. Start with the tissue. In mouse marrow, cells around blood vessels supply the stem cell factor (SCF) that supports blood-forming stem cells.',
      gap:'The stain alone cannot identify the source of SCF or show that signaling is required.',
      refs:['p22281595','p7530333','p27619074'], action:['lab/A1','Find the neighboring cell']},
    {id:'B', name:'Molecular biology', question:'How does binding change a kinase?', order:[2,25,26,3,27,4,28,11],
      kit:'juxtamembrane', focus:'Follow the receptor across the membrane',
      text:'SCF brings together two KIT ectodomains. Just inside the membrane, a regulatory segment can restrain the kinase. The binding site, receptor contacts and phosphorylation of Tyr703 come from complementary structural and cellular evidence.',
      gap:'A crystal structure cannot supply the time course between binding and phosphorylation.',
      refs:['p17662946','p15123710','p36943885'], action:['lab/B1','Locate a residue in the structure']},
    {id:'C', name:'Cancer biology', question:'Does the tumor depend on it?', order:[6,29,30,7,8,31,32,12],
      kit:'loop', focus:'Identify the cell and the alteration',
      text:'Compare a juxtamembrane change in a gastrointestinal stromal tumor (GIST) with KIT D816V in a mast cell disorder. One alters a regulatory segment. The other lies in the activation loop. A KIT stain cannot distinguish them.',
      gap:'Expression, an activating variant and a requirement for tumor survival need different tests.',
      refs:['p14606094','p9438854','p16741248'], action:['lab/C2','Examine the stain and the genotype']},
    {id:'D', name:'Pharmacology', question:'What does the intervention change?', order:[9,33,34,10,35,12,13,36,14,15,16,17,18,19,20],
      kit:'pocket', focus:'Follow drug binding to an outcome',
      text:'An inhibitor can occupy the KIT kinase pocket. To ask about benefit, identify who received the drug, what the other group received and what was measured. Compare a genotype analysis, a progression endpoint and a symptom score.',
      gap:'A binding contact cannot establish an improvement in survival, symptoms or tolerability.',
      refs:['pdb1T46','p18955451','c-fda-bezuclastinib','p38320129'], action:['lab/D4','Decide what the trials establish']}
  ];
  const byNumber = n=>D.chapters.find(ch=>ch.number===n);
  const forChapter = n=>D.investigations.find(l=>l.chapter===n);
  const pathLink = r=>'paths/'+r.id;
  const action = (path,text)=>href(path,text,'lesson-action');
  const evidence = refs=>`<div class="evidence">Sources ${cite(refs)}</div>`;
  function icon(id) {
    const mark = {
      A:'<path d="M0 4C26 4 26 38 0 38M62 4C36 4 36 38 62 38" fill="currentColor" fill-opacity=".1"/><g fill="currentColor"><circle cx="21" cy="21" r="2.6"/><circle cx="30" cy="15" r="2.6"/><circle cx="30" cy="27" r="2.6"/></g><path d="M35 17l4 4-4 4m4-4h11"/>',
      B:'<path d="M4 23h54M4 28h54" opacity=".5"/><path d="M12 5v6l10 6v19m29-31v6L41 17v19" stroke-width="3"/><rect x="18" y="3" width="26" height="10" fill="currentColor" fill-opacity=".2" rx="5"/><path d="M18 39h8m11 0h8" stroke-width="5"/>',
      C:'<path d="M30 12v6L13 27v3m17-12 17 9v3"/><circle cx="30" cy="7" r="5"/><circle cx="13" cy="34" r="7" fill="currentColor" fill-opacity=".2"/><circle cx="47" cy="34" r="7"/><path d="M44 34h6m-3-3v6M10 34h6"/>',
      D:'<path d="M5 3v36h53M8 6c9 26 22 28 49 28" /><path d="M8 6c15 4 24 10 49 11" stroke-dasharray="4 4"/><circle cx="34" cy="31" r="3" fill="currentColor"/>'
    }[id];
    return `<svg width="62" height="43" viewBox="0 0 62 43" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none">${mark}</svg>`;
  }
  function menu(active) {
    return `<nav class="learning-menu" aria-label="Learning paths">${routes.map(r=>`<a href="#${pathLink(r)}" data-route="${r.id}" ${active===r?'aria-current="page"':''}>
      <span>${icon(r.id)}<b>Path ${r.id}</b></span><strong>${r.name}</strong><p>${r.question}</p></a>`).join('')}</nav>`;
  }
  function home(){
    return `<section class="learning-overview"><div class="lesson-head"><h2>Four paths through the atlas</h2>${link('chapters','Browse all '+D.chapters.length+' chapters')}</div>${menu()}</section>`;
  }
  function unknown() {
    document.title='Choose a learning path · RTK Atlas';
    view.innerHTML=heading('Learning paths','This activity could not be found','Use a path below to select an investigation.')+menu();
  }
  function paths(id,...extra){
    const r=routes.find(t=>t.id===(id??'A'));
    if(!r||extra.length)return unknown();
    document.title=r.name+' · RTK Atlas';
    const detail=kitRegions[r.kit];
    view.innerHTML=heading('Learning paths · KIT','A cell stains for KIT. What does that tell us?',
      'A stain detects the protein. Pick a question to see what additional evidence would let you go further.')+menu(r)+
      `<section class="kit-lesson" data-path="${r.id}"><figure><div role="img" aria-label="${esc(detail.description)}">${kitMap(r.kit)}</div><figcaption>Human KIT · schematic · ${esc(detail.site)} ${cite(['r-uni-P10721'])}</figcaption></figure>
        <div><div class="kicker">Path ${r.id} · ${r.name}</div><h2>${r.focus}</h2><p>${r.text} ${cite(r.refs)}</p>
        <p class="lesson-limit"><strong>What is still unknown?</strong> ${r.gap}</p><div class="lesson-actions">${action(...r.action)}${link('kit/'+r.kit,'Explore the KIT diagram')}</div></div></section>
      <section class="path-guide"><div><div class="kicker">Suggested order</div><h2>${r.name}</h2>
      <p>Read in order or open any investigation. Chapter numbers stay the same across paths.</p>
      ${link('downloads','Guide and evidence tables')}</div>
      <ol>${r.order.map(n=>{
        const lab=forChapter(n), ch=byNumber(n);
        return `<li>${href('chapter/'+n,'Ch. '+n+' · '+ch.title)}${lab?link('lab/'+lab.id,lab.id+' · '+lab.title):''}</li>`;
      }).join('')}</ol></section>
      <div class="lesson-end">${link('chapters','All chapters')}${link('paths/'+routes[(routes.indexOf(r)+1)%routes.length].id,'Explore the next path')}</div>`;
  }
  function chapterLinks(n){
    const lab=forChapter(n);
    return `<nav class="chapter-trail" aria-label="Continue on a learning path">${lab?action('lab/'+lab.id,'Try '+lab.id+' · '+lab.title):''}
       ${routes.filter(r=>r.order.includes(n)).map(r=>{
         const next=r.order[r.order.indexOf(n)+1];
         return `<div>${href(pathLink(r),'Path '+r.id+' · '+r.name)}${next?link('chapter/'+next,'Next on this path · '+byNumber(next).title):'<span>End of path</span>'}</div>`;
       }).join('')}</nav>`;
  }
  function lab(id,...params){
    const entry=D.investigations.find(l=>l.id===id);
    if(!entry)return unknown();
    const r=routes.find(route=>route.id===id[0]);
    const next=D.investigations[D.investigations.indexOf(entry)+1];
    document.title=id+' · '+entry.title+' · RTK Atlas';
    view.innerHTML=`<nav class="lesson-crumb" aria-label="Investigation navigation">${href(pathLink(r),'← '+r.name)}
      ${select('lesson-select','Investigation',opts(D.investigations,l=>l.id,l=>l.id+' · '+l.title,id))}</nav>
      <section class="lesson" data-lesson="${id}">
        <header><div><div class="kicker">Investigation ${id} · Chapter ${entry.chapter}</div><h1>${esc(entry.title)}</h1></div>
        <button type="button" id="lesson-reset" class="plain">Reset</button></header>
        <p class="lesson-question">${esc(entry.question)}</p><p class="lesson-task">${esc(entry.action)}</p>
        <div class="lab-body"></div>
        <details class="lesson-answer"><summary>Worked example and interpretation</summary>
          <p>${esc(entry.example)}</p><p>${esc(entry.answer)}</p><p class="lesson-limit">${esc(entry.limitation)}</p>
          ${evidence(entry.refs)}</details>
        <nav class="lesson-end" aria-label="Continue learning">${link('chapter/'+entry.chapter,'Read chapter '+entry.chapter+' · '+byNumber(entry.chapter).title)}
        ${next?link('lab/'+next.id,'Next · '+next.id+' '+next.title):link('paths','Return to the learning paths')}</nav>
      </section>`;
    const root=view.querySelector('.lab-body');
    const renderer=id[0]==='D'?renderPharmacologyLab:id[0]==='C'?renderCancerLab:renderBiologyLab;
    function load(state){renderer(root,id,state,{D,cite,esc,link,opts,select,replace});}
    load(params);
    view.querySelector('#lesson-select').onchange=e=>{location.hash='lab/'+e.target.value;};
    view.querySelector('#lesson-reset').onclick=()=>{
      replace('lab/'+id);
      view.querySelector('.lesson-answer').open=false;
      load([]);
      root.querySelector('select,input,button')?.focus();
    };
  }
  function tissueDetails(f){
    const genes=D.receptors.filter(r=>r.family===f.family).map(r=>r.gene);
    const rows=D.tissues.filter(t=>genes.includes(t.gene));
    const more=['pathways','alterations','drugs'].map((k,i)=>{
      const found=D[k].find(r=>(r.genes||[r.gene]).some(g=>genes.includes(g)));
      const label=['Mechanism','Alteration','Intervention'][i];
      return found?link(k+'/'+found.id,label+' · '+(found.branch||found.alteration||found.name)):'<span>'+label+' · no curated example</span>';
    });
    return `<div class="tissue-read"><h3>Signals in context</h3>${rows.map(t=>`<section>
      <div class="kicker">${esc(t.gene)} · ${esc(t.tissue)}</div>
      ${['LMR','STYK1'].includes(f.family)?`<p><strong>Open question</strong> · ${esc(t.signal)}. ${esc(t.receiver)}.</p>`:`<p><b>${esc(t.sender)}</b> → ${esc(t.signal)} → <b>${esc(t.receiver)}</b></p>`}
      <p><strong>Readout</strong> · ${esc(t.readout)}. ${esc(t.interpretation)}</p>
      <p class="muted">${esc(t.limitation)} ${cite(t.refs)}</p></section>`).join('')}
      <div class="links">${more.join('')}</div></div>`;
  }
  function measured(d){
    const rows=D.measurements.filter(m=>m.drugId===d.id);
    if(!rows.length)return '';
    return `<section class="measured"><h3>Measured in context</h3>${rows.map(m=>`<div>
       <strong>${esc(m.system)} · ${esc(m.metric)}</strong>
       <p><b>${m.value}${m.unit==='ratio'?'':' '+esc(m.unit)}</b> ${esc(m.conditions)}</p>
       <p>${esc(m.interpretation)} ${esc(m.limitation)} ${cite(m.refs)}</p></div>`).join('')}</section>`;
  }
  return {home,paths,chapterLinks,lab,tissueDetails,measured,routes};
}

// The cancer exercises keep case selection, observation level and denominator in the URL.
function renderCancerLab(root,id,params,{D,cite,esc,link,opts,select,replace}){
  const byId=(rows,key)=>rows.find(r=>r.id===key);
  const field=(key,label,options)=>({key,label,options});
  const ref=ids=>`<div class="evidence">Sources ${cite(ids)}</div>`;
  const format=value=>value.toLocaleString('en-US');
  function run(fields,read) {
    let invalid=params.length>fields.length;
    root.innerHTML=`<div class="cancer-controls">${fields.map(({key,label,options},i)=>{
      const known=options.some(([x])=>x===params[i]);
      if(!known&&params[i]!=null)invalid=true;
      return select('cancer-'+key,label,opts(options,r=>r[0],r=>r[1],known?params[i]:options[0][0]));
    }).join('')}</div><p class="cancer-warning" ${invalid?'':'hidden'}>Unrecognized setting. The menus show which values were used.</p>
    <section class="cancer-scene" aria-live="polite"></section>`;
    const inputs=Array.from(root.querySelectorAll('select'));
    function show(save){
      const state=inputs.map(s=>s.value);
      root.querySelector('.cancer-scene').innerHTML=read(...state);
      if(save){
        root.querySelector('.cancer-warning').hidden=true;
        replace('lab/'+id+'/'+state.join('/'));
      }
    }
    inputs.forEach(s=>s.onchange=()=>show(true));
    show(false);
  }
  if(id==='C1'){
    const cases={
      MET:{record:'b-alt-met-ex14',name:'Exon 14 skipping',model:['External','TM','Exon 14','Kinase'],altered:['External','TM','Kinase'],
        dna:'A change near a splice junction raises a hypothesis. A DNA panel can miss variants beyond the captured regions.',
        rna:'A junction from exon 13 to exon 15 shows exon skipping in the assayed RNA. The kinase coding region is retained but the CBL recruitment site is lost.'},
      EGFR:{record:'b-alt-egfr-kdd',name:'Kinase-domain duplication',model:['External','TM','Kinase','Tail'],altered:['External','TM','Kinase','Kinase','Tail'],
        dna:'Higher DNA coverage over exons 18–25 might signal a repeat. Coverage alone cannot establish its orientation or the reading frame.',
        rna:'Look for a junction from exon 25 back to exon 18 in the same in-frame transcript. This model retains the first kinase and adds a second.'},
      ALK:{record:'b-alt-alk-eml4',name:'EML4–ALK fusion',model:['External','TM','Kinase','Tail'],altered:['EML4','Kinase','Tail'],
        dna:'A breakpoint in ALK could rearrange its kinase region. The DNA finding alone leaves expression, orientation and frame open.',
        rna:'Test the EML4-to-ALK junction for an in-frame product preserving the ALK kinase. This model lacks the original ALK extracellular and transmembrane regions.'}
    };
    const strip=parts=>`<div class="product-strip">${parts.map(p=>`<span class="${p==='Kinase'?'product-kinase':p==='TM'?'product-membrane':p==='EML4'||p==='Exon 14'?'product-change':''}">${p}</span>`).join('')}</div>`;
    run([field('gene','Altered receptor',Object.entries(cases).map(([g,x])=>[g,g+' · '+x.name])),
      field('level','Evidence available',[['dna','1 · DNA call'],['rna','2 · RNA junction'],['function','3 · Functional model']])],(gene,level)=>{
      const model=cases[gene],row=byId(D.alterations,model.record);
      const reference=[...row.refs,'p38877018'];
      if(gene==='MET')reference.push('p30639620');
      return `<div class="cancer-panel"><figure><div class="kicker">${gene} · Reference protein</div>${strip(model.model)}
        <div class="kicker">${level==='dna'?'Hypothesis':'Altered product model'}</div>${strip(model.altered)}
        <figcaption>Selected regions from N to C terminus · TM marks the membrane helix. Blocks are schematic and omit other regions.</figcaption></figure>
        <div><div class="kicker">${level==='dna'?'Possible product':level==='rna'?'Transcript evidence':'Functional evidence'}</div><h2>${model.name}</h2>
        <p>${model.dna}</p>${level!=='dna'?`<p>${model.rna}</p>`:''}
        ${level==='function'?`<p><b>${esc(row.model)}</b> · ${esc(row.evidence)}</p>`:''}
        <p class="lesson-limit">${level==='dna'?'The bottom diagram is one candidate. The RNA product is still unknown.':level==='rna'?'An RNA junction cannot establish protein stability or growth dependence.':esc(row.limitation)}</p>
        ${ref(reference)}${link('alterations/'+row.id,'Inspect the alteration')}</div></div>`;
    });
  }else if(id==='C2'){
    const stain=byId(D.assays,'r-test-kit-protein'),seq=byId(D.assays,'r-test-kit-exon11');
    const lower=Math.max(0,stain.positive+seq.positive-stain.total),upper=Math.min(stain.positive,seq.positive);
    const series={
      gist:{name:'GIST · KIT',cell:'Mesenchymal tumor cell',map:'Regulatory region',
        assay:`${stain.positive}/${stain.total} tumors stained for KIT and ${seq.positive}/${seq.total} had a detected exon 11 change. From these two totals alone, between ${lower} and ${upper} could have both findings.`,
        evidence:'b-alt-kit-jm',trial:'c-s0033',refs:[...stain.refs,...seq.refs],gap:'A stain cannot assign a genotype. Stain intensity also failed to separate outcomes clearly in another treated series.'},
      mast:{name:'Mastocytosis · KIT',cell:'Mast cell',map:'Activation loop',
        assay:'KIT helps identify a mast cell. A sequence test on the relevant compartment can look for D816V. Presence of the protein does not assign the variant.',
        evidence:'b-alt-kit-d816v',trial:'c-pioneer',refs:['p35469840','p16741248'],gap:'Factor-independent growth in a model cannot establish how a person will feel.'},
      vessel:{name:'Angiogenesis · VEGFR2',cell:'Vessel endothelium',map:'Tumor-associated vessel',
        assay:'Suppose VEGFR2 is localized to the vascular lining next to malignant cells. A signal in the tissue can come from this nonmalignant compartment.',
        evidence:'b-exp-kdr-plc',trial:'c-reach2',refs:['p11387210','p12177445'],gap:'A vascular response is plausible. The stain does not demonstrate a VEGFR2 driver in the cancer cell.'}
    };
    run([field('context','Tissue',Object.entries(series).map(([k,v])=>[k,v.name])),
      field('stage','Reveal evidence',[['assay','1 · Assay'],['model','2 · Functional model'],['study','3 · Clinical observation']])],(type,stage)=>{
      const s=series[type],t=byId(D.trials,s.trial),experiment=byId(type==='vessel'?D.experiments:D.alterations,s.evidence);
      const lines=[['Assay',s.assay,s.refs]];
      if(stage!=='assay')lines.push(['Model',experiment.evidence||experiment.result,experiment.refs]);
      if(stage==='study')lines.push([t.study,`${t.biomarker} ${t.endpoint} · ${t.estimate} ${t.uncertainty} ${t.limitation}`,t.refs]);
      return `<div class="cancer-panel">
        <figure class="cell-portrait">
          <svg viewBox="0 0 316 190" aria-hidden="true">
            ${type==='vessel'?`<path d="M16 54h284M16 126h284" stroke="#9dd5cc" stroke-width="29" stroke-linecap="round"/>
              ${[54,126].map(y=>[48,120,192,264].map(x=>`<ellipse cx="${x}" cy="${y}" rx="17" ry="7" fill="#126c68"/>`).join('')).join('')}
              ${[58,154,243].map(x=>`<ellipse cx="${x}" cy="90" rx="19" ry="9" fill="#c4644e"/>`).join('')}`:
              [0,1,2].map(i=>`<g transform="translate(158 ${46+i*49}) rotate(${type==='gist'?-12:0})">
              <ellipse rx="${type==='gist'?119:45}" ry="${type==='gist'?20:22}" fill="#aedbd3" stroke="#167f74" stroke-width="2"/>
              <ellipse rx="${type==='gist'?31:14}" ry="10" fill="#4368a1"/>
              ${(type==='gist'?[-44,-60,54,79]:[-25,19,29,-17]).map((x,j)=>`<circle cx="${x}" cy="${j%2?8:-7}" r="4" fill="#a9422e"/>`).join('')}</g>`).join('')}
          </svg>
          <div class="kicker">${s.cell}</div><figcaption>${s.map} · schematic, not a specimen image</figcaption>
        </figure>
        <div>${lines.map(([name,txt,ids])=>`<section class="case-line"><h3>${esc(name)}</h3><p>${esc(txt)} ${cite(ids)}</p></section>`).join('')}
          <p class="lesson-limit">${s.gap} ${type==='gist'?cite(['p16998931']):''}</p>
          ${stage==='study'?link('trials/'+t.id,'Read the comparison'):link(type==='vessel'?'experiments/'+s.evidence:'alterations/'+s.evidence,'Inspect the model')}</div></div>`;
    });
  }else if(id==='C3'){
    const cohort=byId(D.cohorts,'r-tcga-brca');
    const genes=D.pairs.filter(p=>p.cohortId===cohort.id&&p.membership==='intersection').map(p=>p.gene).sort();
    const order=['ERBB2','EPHA8','MST1R'];
    run([field('gene','Gene',[...order,...genes.filter(g=>!order.includes(g))].map(g=>[g,g])),
      field('list','Eligible specimens',[['intersection','Mutation ∩ copy lists'],['combined','Combined list']]),
      field('given','Start from',[['sequence','Sequence-positive'],['amplification','Amplification-positive']])],(gene,list,given)=>{
      const p=D.pairs.find(p=>p.cohortId===cohort.id&&p.gene===gene&&p.membership===list);
      const seq=given==='sequence';
      const d=p.both+(seq?p.mutationOnly:p.amplificationOnly);
      const start=seq?'with a qualifying sequence call':'with a high-level amplification';
      const outcome=seq?'high-level amplification':'a qualifying sequence call';
      const cell=(n,inside)=>`<td class="${inside?'included':''}">${format(n)}</td>`;
      return `<div class="cancer-panel"><figure>
        <div class="kicker">${esc(gene)} · ${format(p.eligible)} specimens</div>
        <table class="overlap-table"><caption>Invasive breast carcinoma · TCGA</caption>
          <thead><tr><td></td><th scope="col">Amplified</th><th scope="col">No high amplification</th></tr></thead>
          <tbody><tr><th scope="row">Sequence call</th>${cell(p.both,true)}${cell(p.mutationOnly,seq)}</tr>
          <tr><th scope="row">No qualifying call</th>${cell(p.amplificationOnly,!seq)}${cell(p.neither,false)}</tr></tbody></table>
        <figcaption>Outlined cells form the denominator. Amplified means GISTIC +2. Numeric copy calls are required.</figcaption></figure>
        <div><div class="kicker">Conditional fraction</div><h2>Of those ${start}, how many also have ${outcome}?</h2>
          <p id="overlap-answer"><b>${format(p.both)} / ${format(d)}</b> · ${d?(100*p.both/d).toFixed(1)+'%':'Undefined'}</p>
          <p>${d?`The shared count is ${p.both}. Start with that cell and add the ${seq?'sequence':'amplification'}-only count of ${seq?p.mutationOnly:p.amplificationOnly} to get ${format(d)}.`:'No specimen meets the starting condition. With an empty denominator, a percentage cannot be calculated.'}</p>
          <p class="lesson-limit">These are specimens, not individual cells. The lists overlap and must not be pooled.</p>${ref(p.refs)}
          ${link('pairs/'+gene+'/'+cohort.id+'/'+list+'/'+(seq?'givenSequence':'givenCopy'),'Explore the full study table')}</div></div>`;
    });
  }else{
    const times=[['start','Before treatment'],['control','During control'],['progression','At progression']];
    const notes={
      A:[
        ['Tested · negative','KIT exon 11 alteration detected. The assayed secondary sites had no call above the reporting threshold.'],
        ['No sample','Imaging showed control. This visit supplied no molecular specimen.'],
        ['Detected','The initial exon 11 alteration and a secondary KIT ATP-pocket change were detected.']],
      B:[
        ['No sample','There was no baseline specimen from this site. Its earlier genotype is unknown.'],
        ['No sample','The lesion was observed but not biopsied. A scan does not assign a genotype.'],
        ['Detected','The first biopsy from lesion B showed the exon 11 alteration and a KIT activation-segment change.']]
    };
    run([field('lesion','Biopsy site',[['A','Lesion A'],['B','Lesion B']]),field('time','Visit',times)],(lesion,time)=>{
      const step=times.findIndex(([k])=>k===time);
      const [result,detail]=notes[lesion][step];
      return `<div class="cancer-panel"><figure>
        <div class="kicker">Fictional GIST · secondary KIT calls</div>
        <table class="lesion-table"><thead><tr><th scope="col">Site</th>${times.map(([,name])=>`<th scope="col">${name}</th>`).join('')}</tr></thead>
        <tbody>${Object.entries(notes).map(([key,row])=>`<tr><th scope="row">${key}</th>
        ${row.map(([label],idx)=>`<td class="${key===lesion&&idx===step?'included':''}"><b aria-hidden="true">${label==='No sample'?'–':idx===0?'○':'●'}</b>${label}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <figcaption>The outline marks the selected observation. A measured negative is limited by assay coverage and sensitivity.</figcaption></figure>
        <div><div class="kicker">Lesion ${lesion} · ${times[step][1]}</div><h2>${result}</h2><p>${detail}</p>
        <p>${step===2?'Separate branches could have evolved during treatment. A rare population could also have been present earlier. Both explanations fit these observations.':'This visit alone cannot locate the origin of a later resistance change.'}</p>
        <p class="lesson-limit">A matched earlier biopsy with known coverage would help. Two changes in the same specimen may belong to different cells.</p>
        ${ref(['p18623623','p30792533'])}${link('resistance/t-res-kit','Compare with observed KIT resistance')}</div></div>`;
    });
  }
}
