// Runs in the isolated print renderer after the offline edition is loaded.
function makeGuide() {
  const pages=[];
  const split=(list,n)=>Array.from({length:Math.ceil(list.length/n)},(_,i)=>list.slice(i*n,i*n+n));
  const add=(id,section,body,cls='')=>pages.push({id,section,body,cls});
  const cross=(id,text)=>`<a href="#${id}">${esc(text)}</a>`;
  const numberLink=(id)=>`<a href="#${id}" data-page="${id}"></a>`;
  const title=(k,t)=>tag(k)+`<h1>${esc(t)}</h1>`;
  const cite=ids=>`<span class="citations">${[...new Set(ids)].map(key=>{
    const n=sourceFor(key).number;
    return cross('ref-'+n,'['+n+']');
  }).join(' ')}</span>`;
  const chAnchor=id=>'ch-'+id;
  const related=ids=>ids.map(id=>cross(chAnchor(id),'Ch. '+id)).join('  ·  ');
  const card=(a,b)=>`<div class="take"><b>${esc(a)}</b> ${esc(b)}</div>`;
  const picture=(f)=>`<figure class="threePanel"><h3>${esc(f.title)}</h3><div class="steps">${f.steps.map(t=>`<section>${icon(t.icon)}<div><b>${esc(t.label)}</b>${esc(t.detail)}</div></section>`).join('')}</div><figcaption>${esc(f.caption)}</figcaption></figure>`;
  add('cover','Human immunology',`<div class="coverTop">${tag('Benjamin Lewis    /    Illustrated field guide')}<h1>The immune system</h1><p>Innate and adaptive immunity</p></div>
    <img src="${D.cover}" width="533" height="533" alt="A branching dendritic cell meets a T cell.">
    <div class="coverEnd"><span>48 chapters · 12 cases · 12 labs</span><span>28 December 2026</span></div>`,'front');
  const sections=[['intro','Three encounters, one airway'],['parts-1','Chapter directory'],['ch-1','The illustrated course'],['case-1','Twelve case discussions'],['cells-1','Meet the cells'],['reference-1','Antibodies and complement'],['lab-1','Lab companion'],['study-tissue','The people behind the data'],['work-1','Six paired exercises'],['quiz-1','Knowledge checks and answers'],['glossary-1','Glossary'],['ref-1','Evidence index']];
  add('contents','Navigation',title('Using this guide','Contents')+`<p class="stand">Start with three encounters in the same airway or go straight to a chapter. The page numbers, chapter links and numbered references are clickable.</p>
   <div class="contents">${sections.map(([id,t])=>`<div>${cross(id,t)}${numberLink(id)}</div>`).join('')}</div>
   <div class="double"><div><h3>Scope</h3><p>This selective review covers human immunology through 28 December 2026. It draws on reviews, human studies and experimental models. Each chapter includes further reading. The companion reader adds interactive practice and molecular views.</p></div>
   <div><h3>Reading the evidence</h3><p>Fictional cases and simulated calculations are marked separately from study findings. Figures are schematic. The cover is an AI-generated illustration. This guide is for learning and cannot give personal advice about diagnosis or care.</p></div></div>`,'indexPage');
  add('intro','Guided introduction',title('A fictional comparison','Three encounters, one airway')+
    `<p class="stand">Ask what is present before each exposure. Then ask what changes after it begins.</p>`+
    D.cases.slice(0,3).map(c=>`<div class="air"><div>${airwayScene(c.id)}</div><div>${tag('Encounter '+c.id)}<h2>${esc(c.title)}</h2><p>${esc(c.id===3?'Two walkers have pollen-specific IgE. Do both have symptoms?':c.prompt)}</p><p>${esc(c.id===3?'Only one sneezes during the season. The test shows sensitization. Linking that result to symptoms takes an exposure history.':c.observe)} ${cite(c.refs)}</p>${cross('case-'+c.id,'Read the case →')}</div></div>`).join('')+
    card('Transfer the idea.', 'In a paper cut without infection, what might start an immune response? Turn to case 4 after making a prediction.'),'airways');
  split(D.parts,4).forEach((parts,n)=>add('parts-'+(n+1),'Chapter directory',title('The illustrated course','Parts '+(4*n+1)+'–'+(4*n+4))+
    parts.map(p=>`<div class="directory"><h2>${pad(p.id)}  ·  ${esc(p.name)}</h2>${D.chapters.filter(c=>partOf(c.id)===p).map(c=>`<div><b>${pad(c.id)}</b>${cross(chAnchor(c.id),c.title)}${numberLink(chAnchor(c.id))}</div>`).join('')}</div>`).join(''),'directoryPage'));
  for(const c of D.chapters) {
    const part=partOf(c.id);
    add(chAnchor(c.id),'Part '+pad(part.id)+'   /   Chapter '+pad(c.id),
      title(part.name,c.title)+`<p class="stand">${esc(c.question)}</p>
      <p class="lead">${esc(c.lead)}</p>
      ${c.sections.map((s,i)=>`<h3>${esc(s.title)}</h3><p>${esc(s.text)} ${cite(s.refs)}</p>${i===0?picture(c.figure):''}`).join('')}
      <div class="zoom">${tag('Look closer')}<h3>${esc(c.zoom.title)}</h3><p>${esc(c.zoom.text)} ${cite(c.zoom.refs)}</p></div>
      ${card('Remember.',c.takeaway)}<div class="trail">${cross('lab-'+c.lab,'Lab '+pad(c.lab)+' · '+lab(c.lab).title)}${cross('quiz-'+c.id,'Try the questions →')}</div>`,'lesson');
  }
  split(D.cases,2).forEach((list,n)=>add('case-page-'+n,'Fictional cases',title('Case discussions','Cases '+pad(list[0].id)+' & '+pad(list[1].id))+
    list.map(c=>`<section id="case-${c.id}" class="caseNote"><div class="lineArt">${icon(c.icon)}<div>${tag('Case '+pad(c.id))}<h2>${esc(c.title)}</h2></div></div>
      <p>${esc(c.setup)}</p><p class="ask">${esc(c.prompt)}</p>
      <p><strong>${esc(c.choices[c.answer])}.</strong> ${esc(c.observe)}</p>
      <p>${esc(c.reason)} ${cite(c.refs)}</p><p class="limit">${esc(c.limit)}</p>
      ${card('Think further.',c.transfer)}
      <div class="trail"><span>${related(c.chapters)}</span>${cross('lab-'+c.lab,'Lab '+pad(c.lab)+' →')}</div></section>`).join(''),'cases'));
  split(D.cells,3).forEach((list,n)=>add('cells-'+(n+1),'Cell portraits',title('Meet the cells   /   '+(n+1),'Recognition and response')+
    list.map(c=>`<div class="portrait"><aside>${icon(c.icon)}${tag(c.family)}</aside><article><h2>${esc(c.name)}</h2>
    <p>${esc(c.origin)} ${esc(c.signal)}</p><p>${esc(c.action)} ${esc(c.partners)}</p><p>${esc(c.fate)} ${cite(c.refs)}</p><div class="trail"><span>${related(c.chapters)}</span></div></article></div>`).join(''),'cellPage'));
  D.reference.forEach((t,n)=>add('reference-'+(n+1),'Reference sheets',
    title('Quick reference   /   '+(n+1),t.title)+`<p class="stand">${esc(t.subtitle)}</p>`+
    plate(n?['antibody','complement','macrophage']:['plasma','antibody','mast'])+
    `<p class="small">${n?'One possible connection · Antibody can initiate complement activation, and tagged surfaces can be taken up by phagocytes.':'An example · Antibody made by a plasma cell can give a mast cell a new route to recognition.'} ${cite(t.refs)}</p>`+
    table(t.headers,t.rows)+card('Key idea.',t.takeaway)+`<p class="ask">${esc(t.prompt)}</p><div class="trail"><span>${related(t.chapters)}</span>${cross('lab-'+t.lab,'Lab '+t.lab+' →')}</div>`,'sheetRef'));
  const tasks=[
    'Trace material from the intestine to a draining node. Now move the same starting point into the blood. Which organ enters the route?',
    'Draw three columns for a first encounter, repeat encounter and passive protection. Place existing antibody, local memory and later production in the appropriate columns.',
    'Compare a plasma cell and a resting memory B cell. Which one contributes to a blood antibody result before a new exposure?',
    'Start with a lectin and trace C3 to a tagged particle. Which later steps could be unnecessary for uptake?',
    'Compare deposits 1FDL and 1AO7. The former contains a mouse antibody fragment and hen lysozyme. The latter contains a human receptor and displayed peptide. Find the molecule that presents the peptide.',
    'Take away co-stimulation while keeping peptide recognition. Explain which conclusion about this naive T cell becomes uncertain.',
    'Hold the binding site fixed and change the antibody class. Explain how a mast cell and a mucosal surface offer distinct destinations.',
    'Imagine a cut without microbes. Which signs of a local injury could still occur? What does the recovery stage require?',
    'Reveal a positive IgE result before the symptom history. Write what the result establishes, then read the history.',
    'Use the fictional blood counts of 90/100 and 1/10. Pool the cells, then give each donor equal weight. State the unit behind each answer.',
    'Compare the seven RNA age groups with the four chromatin groups in the human study. Identify the biological material and the people included in each.',
    'Ask who has a baseline and a later antibody measure, then add the requirement for a day 1 RNA measurement. Does either analysis count infections?'
  ];
  split(D.labs,2).forEach((list,n)=>add('labs-'+n,'Lab companion',title('Practice and interpretation','Labs '+pad(list[0].id)+' & '+pad(list[1].id))+
    list.map(l=>`<section class="labNote" id="lab-${l.id}"><div class="lineArt">${icon(labArt[l.id-1])}<div>${tag('Lab '+pad(l.id))}<h2>${esc(l.title)}</h2></div></div>
      <p class="ask">${esc(l.question)}</p>${card('Try it.',tasks[l.id-1])}<h3>Interpretation</h3><p>${esc(l.lesson)} ${cite(l.refs)}</p><p class="limit">${esc(l.limit)}</p>
      <div class="trail"><span>${related(l.chapters)}</span>${l.id>=10?cross('study-'+D.studies.find(s=>s.lab===l.id).id,'Read the study →'):''}</div></section>`).join(''),'labPage'));
  D.studies.forEach(s=>add('study-'+s.id,'Human evidence',title('Published findings   /   Lab '+pad(s.lab),s.title)+
    `<p>${esc(s.summary)} ${cite(s.refs)}</p>`+
    table(['Measure','Value','Unit','Denominator','Source location'],s.rows.map(r=>[r.label,r.value,r.unit,r.denominator,'['+sourceFor(r.ref).number+'] '+r.locator]))+
    card('Limits.',s.limit)+`<p class="small">${esc(s.uncertainty)}</p><div class="trail">${cross('lab-'+s.lab,'Return to lab '+pad(s.lab))}${s.id==='vaccine'?cross('study-resource','Larger resource →'):''}</div>`,'human'));
  split(D.exercises,2).forEach((list,n)=>add('work-'+(n+1),'Python, R, Rust and Python + Rust',title('Simulated data   /   Exercises '+list[0].id+' & '+list[1].id,'Working with the numbers')+
    `<p class="small">These six exercises use invented data. See the ZIP README for Rust setup and expected.tsv for intermediate results.</p>`+
    list.map(e=>`<section class="labNote">${tag('Exercise '+e.id+'  /  '+e.input)}<h2>${esc(e.title)}</h2><p class="ask">${esc(e.question)}</p><p>${esc(e.method)}</p>${card('Answer.',e.answer)}<p class="limit">${esc(e.limit)}</p><pre>python3 immune_lab.py ${e.id}       Rscript immune_lab.R ${e.id}
cargo run --locked --manifest-path rust/Cargo.toml -- ${e.id}
python3 -B python_rust.py ${e.id}</pre>${cross('lab-'+e.lab,'Compare with lab '+pad(e.lab)+' →')}</section>`).join(''),'work'));
  split(D.chapters,4).forEach(list=>add('questions-'+list[0].id,'Review questions',title('Answer key   /   Self-checks','Chapters '+pad(list[0].id)+'–'+pad(list.at(-1).id))+
    list.map(c=>`<article class="answer" id="quiz-${c.id}"><h3>${cross(chAnchor(c.id),pad(c.id)+' · '+c.title)}</h3>
    ${c.quiz.map((q,j)=>`<div><strong>${j+1}. ${esc(q.prompt)}</strong><p><b>${esc(q.choices[q.answer]).replace(/[.]$/,'')}.</b> ${esc(q.explain)}</p></div>`).join('')}</article>`).join(''),'answers'));
  const equalChunks=(array,max)=>split(array,Math.ceil(array.length/Math.ceil(array.length/max)));
  equalChunks(D.terms,17).forEach((list,n)=>add('glossary-'+(n+1),'Glossary',title('Definitions   /   '+pad(n+1),list[0].term+'  –  '+list.at(-1).term)+list.map(t=>`<div class="term"><strong>${esc(t.term)}</strong><span>${esc(t.definition)}</span>${cross(chAnchor(t.chapter),'Ch. '+t.chapter)}</div>`).join(''),'gloss'));
  equalChunks(D.sources,10).forEach(list=>add('refs-'+list[0].number,'Evidence index',title('Sources and locations','References '+list[0].number+'–'+list.at(-1).number)+`<p class="small">Select a title to open the original online. A work may appear again for a different passage.</p>`+
    list.map(s=>`<article class="reference" id="ref-${s.number}"><b>${s.number}</b><div><a target="_blank" href="${esc(s.url)}">${esc(s.title)}</a><p>${esc(s.author)} · ${esc(s.venue)} · ${esc(s.year)} · ${esc(s.kind)}</p><p>${esc(s.locator)}</p></div></article>`).join(''),'refsPage'));
  document.title='The immune system | Innate and adaptive immunity | Benjamin Lewis';
  document.body.innerHTML=pages.map(({id,section,body,cls},i)=>`<section class="paper ${cls}" id="${id}"><div class="head"><span>Immune System Atlas</span><span>${esc(section)}</span></div><div class="area"><div class="copy">${body}</div></div><div class="foot">${cross('contents','Contents')}<span>Human immunology   /   28 December 2026</span><b>${pad(i+1)}</b></div></section>`).join('');
  const papers=[...document.querySelectorAll('.paper')];
  for(const a of document.querySelectorAll('[data-page]')){
    a.textContent=pad(1+papers.indexOf(document.getElementById(a.dataset.page).closest('.paper')));
  }
  for(const a of document.querySelectorAll('a[href^="#"]')){
    if(!document.getElementById(a.getAttribute('href').slice(1)))throw Error('Broken print link '+a.getAttribute('href'));
  }
  return papers.length;
}
async function fitGuide(){
  await Promise.all([...document.images].map(i=>i.decode()));
  await document.fonts.ready;
  const stats=[];
  for(const p of document.querySelectorAll('.paper')){
    const frame=p.querySelector('.area'),block=p.querySelector('.copy');
    const allowed=frame.clientHeight-3;
    let size=parseFloat(getComputedStyle(block).fontSize);
    const height=()=>block.getBoundingClientRect().height;
    while(height()>allowed&&size>12){size-=.2;block.style.fontSize=size.toFixed(2)+'px';}
    stats.push({page:p.id,section:p.className.slice(6),px:+size.toFixed(1),used:+(height()/allowed).toFixed(2)});
    if(height()>allowed||block.scrollWidth>frame.clientWidth+1)throw Error('Overflow on '+p.id+' at '+size+'px '+height()+'/'+allowed+' widths '+block.scrollWidth+'/'+frame.clientWidth);
  }
  return stats;
}
