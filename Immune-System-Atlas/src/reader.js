const $=s=>document.querySelector(s);
const view=$('#view'), modal=$('#dialog');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=v=>String(v).padStart(2,'0');
const partOf=id=>D.parts[Math.floor((id-1)/6)];
const chapter=id=>D.chapters.find(c=>c.id===Number(id));
const lab=id=>D.labs.find(c=>c.id===Number(id));
const go=(loc,txt,cls='')=>`<a class="${cls}" href="#${esc(loc)}">${esc(txt)}</a>`;
const link=(loc,txt,cls='more')=>go(loc,txt+' →',cls);
const tag=(txt)=>`<div class="tag">${esc(txt)}</div>`;
const cLink=id=>go('chapter/'+id, pad(id)+' · '+chapter(id).title,'chip');
const lLink=id=>link('labs/'+lab(id).slug,lab(id).title,'chip');
const reading=ids=>`<div class="flow">${ids.map(cLink).join('')}</div>`;
const pic=(k,txt)=>icon(k)+`<span>${esc(txt)}</span>`;
const sectionHead=(title,loc,txt)=>`<div class="between sectionHead"><h2>${esc(title)}</h2>${loc?link(loc,txt):''}</div>`;
const head=(sup,title,text,crumb='')=>`<div class="titleBlock">${crumb}${tag(sup)}<h1>${esc(title)}</h1>${text?`<p class="intro">${esc(text)}</p>`:''}</div>`;
const back=(route,txt)=>go(route,'← '+txt,'back');
const summary=(label,txt,cls='')=>`<section class="note ${cls}">${tag(label)}<p>${esc(txt)}</p></section>`;
const details=(label,html,open=false)=>`<details ${open?'open':''}><summary>${esc(label)}</summary><div>${html}</div></details>`;
const sourceFor=id=>D.sources.find(s=>s.id===id);
function refs(ids) {
  return `<span class="refs">${[...new Set(ids)].map(id=>{
    const s=sourceFor(id);
    return `<button class="ref" data-source="${esc(id)}" aria-label="Source ${s.number}, ${esc(s.title)}" title="${esc(s.title)}">[${s.number}]</button>`;
  }).join('')}</span>`;
}
const sourceItem=s=>`<article class="source">${tag('['+s.number+']  '+s.kind+' · '+s.year)}<h3>${esc(s.title)}</h3><p>${esc(s.author)} · ${esc(s.venue)}</p><p>${esc(s.locator)}</p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open original ↗</a></article>`;
const courseList=()=>D.parts.map(p=>`<section class="part" id="part-${p.id}"><div class="partHead">${tag('Part '+pad(p.id))}<h2>${esc(p.name)}</h2><p>${esc(p.goal)}</p></div>
<div>${D.chapters.filter(c=>partOf(c.id)===p).map(c=>`<a href="#chapter/${c.id}" class="line"><b>${pad(c.id)}</b><span>${esc(c.title)}</span><i aria-hidden="true">↗</i></a>`).join('')}</div></section>`).join('');
function observationCards(cite) {
  return D.observations.map(o=>`<article><h3>${esc(o.title)}</h3>
    <p>${esc(o.finding)} ${cite(o.refs)}</p>
    <p class="study-limit">${esc(o.limit)}</p>
    <a class="study-link" href="${esc(sourceFor(o.refs[0]).url)}">${esc(o.locator)}</a></article>`).join('');
}
function airwayComparison() {
  return `<div class="exposure" role="group" aria-label="Fictional comparison at the ciliated airway lining">
    <p><b>First contact.</b> As a virus reaches the ciliated airway lining, mucus can trap particles. Infected cells release warning signals. In this example, no useful antibody or memory T cells already recognize the virus.</p>
    <p><b>Over the next few days.</b> Matching T and B cells multiply in a nearby lymph node. This expansion takes time.</p>
    <p><b>Months later.</b> On re-exposure, antibody already present in the mucus can bind the virus at once. Resident memory T cells can respond if infection starts. Protection can be partial.</p>
  </div>`;
}
function home() {
  return `<section class="hero"><div>
    ${tag('Human immunology · Fictional comparison')}
    <h1>The immune <br>system</h1>
    ${airwayComparison()}
    <div class="flow">${link('case/1','A first encounter','btn primary')}${go('course','Browse 48 chapters','btn')}</div>
  </div>
  <figure class="cover"><img src="${D.cover}" width="560" height="560" alt="Illustration of a branching blue-green dendritic cell meeting a round amber T cell."><figcaption><span>01</span> A dendritic cell presents a fragment of antigen to a T cell. Schematic.</figcaption></figure></section>
  <section class="band">
   ${tag('Innate and adaptive immunity')}${sectionHead('Three encounters, one airway','cases','All 12 cases')}
   <div class="introGrid"><div>
    <p>Innate defenses use receptors that detect common signs of infection or damage. Adaptive responses expand cells that recognize a particular target, or antigen. Antibody and memory cells can persist into a later encounter. Tolerance helps limit responses to self and harmless exposures.</p>
    ${D.cases.slice(0,3).map(c=>`<button class="line" type="button" data-preview="${c.id}" aria-pressed="${c.id===1}"><b>${pad(c.id)}</b><span>${esc(c.title)}</span><i>→</i></button>`).join('')}
    <p class="evidence-note">These fictional phases overlap. The studies below measured different responses in specific tissues.</p><div id="previewLink">${link('case/1','Open the first encounter')}</div>
   </div><figure class="diagram" id="airPreview">${airwayScene(1)}<figcaption>${esc(D.cases[0].setup)}</figcaption></figure></div>
   <h2 class="observed">Evidence from tissue, blood and lymph nodes</h2>
   <div class="observations">${observationCards(refs)}</div>
  </section>
  <section class="band">${tag('Cell portraits')}${sectionHead('Follow a cell','labs/cells','Compare cells')}
  <div class="portraits">${['dendritic','neutrophil','nk','bcell','tcell'].map(key=>`<a href="#cell/${key}">${pic(key,D.cells.find(c=>c.icon===key).name)}</a>`).join('')}</div></section>
  <section class="band">${tag('Eight parts   /   48 illustrated chapters')}${sectionHead('Immunity across tissues and time','course','Full contents')}<div class="partLinks">${D.parts.map(p=>`<a href="#chapter/${(p.id-1)*6+1}" class="line"><b>${pad(p.id)}</b><span>${esc(p.name)}</span><i>↗</i></a>`).join('')}</div></section>
  <section class="callout">${icon('assay')}<div>${tag('Data and methods')}<h2>Cells in blood and tissue</h2><p>Compare tissues, interpret an age study and work through the difference between a vaccine response and protection.</p><div class="flow">${link('labs/tissue','Explore the data','btn primary')}${link('library','Guide and downloads')}</div></div></section>`;
}
function chFigure(f){
  return `<figure class="triptych"><h3>${esc(f.title)}</h3><div class="steps">${f.steps.map((s,i)=>`<div>${icon(s.icon)}<b>${esc(s.label)}</b><p>${esc(s.detail)}</p></div>`).join('')}</div><figcaption>${esc(f.caption)}</figcaption></figure>`;
}
function pager(prev,next){
  return `<div class="pager">${prev?go(prev[0],'← '+prev[1]):'<span></span>'}${next?link(next[0],next[1]):''}</div>`;
}
function chapterView(c){
  const p=partOf(c.id),cs=D.cases.filter(a=>a.chapters.includes(c.id)), more=D.labs.filter(l=>l.chapters.includes(c.id)&&l.id!==c.lab);
  const vocab=D.terms.filter(t=>t.chapter===c.id);
  const ch=(n)=>chapter(n)?['chapter/'+n,chapter(n).title]:['course','Contents'];
  return `${head(p.name,c.title,'',back('course','Chapter index'))}
   <div class="reading"><article class="chapter"><p class="lead">${esc(c.lead)}</p>
     ${c.sections.map((s,i)=>`<h2>${esc(s.title)}</h2><p>${esc(s.text)} ${refs(s.refs)}</p>${i===0?chFigure(c.figure):''}`).join('')}
     ${details(c.zoom.title,`<p>${esc(c.zoom.text)} ${refs(c.zoom.refs)}</p>`)}
     <p>${esc(c.summary)}</p>
    </article>
    <aside class="rail">
    ${tag('In the lab')}${link('labs/'+lab(c.lab).slug,lab(c.lab).title,'sideLink')}
    ${more.map(l=>link('labs/'+l.slug,l.title,'sideLink')).join('')}
    ${cs.length?tag('In a case')+cs.map(a=>link('case/'+a.id,a.title,'sideLink')).join(''):''}
    ${vocab.length?tag('Key terms')+vocab.map(t=>details(t.term,esc(t.definition))).join(''):''}
    ${link('glossary','Full glossary','sideLink')}${link('course','All chapters','sideLink')}
    </aside>
   </div>${pager(ch(c.id-1),ch(c.id+1))}`;
}
function cellDetails(c){
  return `<h3 class="cellTitle">${icon(c.icon)}<span>${esc(c.name)}${tag(c.family)}</span></h3>
    <dl>${[['Origin','origin'],['Recognition','signal'],['Where it acts','action'],['Partners','partners'],['Over time','fate']].map(([title,key])=>`<dt>${title}</dt><dd>${esc(c[key])}</dd>`).join('')}</dl>
    ${refs(c.refs)}${reading(c.chapters)}`;
}
function followCell(c){
  return `${head('Cell portraits',c.name,'Trace the path of one cell and see whom it meets along the way.',back('home','Atlas home'))}
  <div class="reading"><article>${cellDetails(c)}${link('labs/cells?first='+c.icon+'&second='+(c.icon==='tcell'?'nk':'tcell'),'Compare two cells','btn primary')}</article>
  <aside class="rail">${tag('Follow another cell')}${D.cells.filter(x=>x!==c).map(x=>go('cell/'+x.icon,x.name,'sideLink')).join('')}</aside></div>`;
}
const labArt=['airway','memory','neutrophil','complement','mhc','node','antibody','injury','pollen','lymph','blood','vaccine'];
function indexPage(cases) {
  return (cases?head('Twelve fictional stories','Cases','These fictional cases connect immune mechanisms to observations in tissues, laboratory tests and clinical studies.'):
    head('Twelve interactive investigations','Labs','Interactive diagrams and data tables compare immune cells, antibody structures and published human studies.'))+
    `<div class="indexGrid">${(cases?D.cases:D.labs).map((x,i)=>`<a class="tile" href="#${cases?'case/'+x.id:'labs/'+x.slug}">${icon(cases?x.icon:labArt[i])}<div>${tag((cases?'Case ':x.id>=10?'Data lab ':'Lab ')+pad(x.id))}<h2>${esc(x.title)}</h2><p>${esc(cases?x.setup:x.description)}</p></div><i>↗</i></a>`).join('')}</div>`;
}
function encounterTrack(n){
  const story=D.encounters.find(e=>e.id===n);
  const labels=Object.fromEntries(story.stages.map((v,i)=>[String(i+1),v[0]]));
  const k=Number(pick('stage',labels)), row=story.stages[k-1];
  const sites={marrow:'Bone marrow and tissues',airway:'Airway lining',lymph:'Lymphatic vessel',node:'Lymph node',blood:'Blood and airway',tissue:'Local tissue'};
  const next=D.cases[n].title;
  return `<section id="response" tabindex="-1" class="trackStory">
   ${tag('Fictional sequence · Phases can overlap')}
   <h2>${esc(story.title)}</h2>
   ${choices('stage','Choose a moment',labels)}
   <div class="trackBlock"><figure>${plate(row.slice(5),'',false)}<figcaption>Schematic · ${esc(sites[row[4]])} · ${esc(row[1])}</figcaption></figure>
    <div>${labeled(row[2],row[3])} ${refs(story.refs)}</div>
   </div>
   <div class="between">${hint('Timing varies with the exposure and tissue. The icons identify selected cells and molecules.')}${link('case/'+(n+1),next,'btn primary')}</div>
  </section>`;
}
function caseView(c){
  const n=c.id;
  return `${head('Fictional case',c.title,c.setup,back('cases','All cases'))}
  <div class="caseGrid"><figure class="diagram">${n<=3?airwayScene(n):icon(c.icon,'largeArt')}
  <figcaption>${esc(n<=3?['A first encounter at the airway lining','A new exposure after memory forms','An example of IgE-mediated sensitization'][n-1]:'Illustration · '+c.title)}</figcaption></figure>
  <div id="caseResult"><p>${esc(c.observe)}</p><p>${esc(c.reason)} ${refs(c.refs)}</p>
    ${summary('Limits of interpretation',c.limit)}
    ${n<=3?'<button type="button" class="btn primary" data-track>Follow the response ↓</button>':''}
  </div></div>
  ${n<=3?encounterTrack(n):''}
  ${n<=2?`<section class="band">${tag('Published observations')}<h2>Airway samples and immune memory</h2><div class="observations">${observationCards(refs)}</div></section>`:''}
  <section class="band">${tag('Explore the mechanisms')}<div class="flow">${lLink(c.lab)}${c.chapters.map(cLink).join('')}</div></section>
  ${pager(n>1?['case/'+(n-1),D.cases[n-2].title]:null,n<12?['case/'+(n+1),D.cases[n].title]:['cases','All cases'])}`;
}

const table=(headers,rows,caption='')=>`<div class="tableWrap"><table>${caption?`<caption>${esc(caption)}</caption>`:''}<thead><tr>${headers.map(v=>`<th scope="col">${esc(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((v,i)=>i?`<td>${esc(v)}</td>`:`<th scope="row">${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function studyBlock(s){
  return `<section class="study">${tag('Published study   /   Human data')}<h2>${esc(s.title)}</h2><p>${esc(s.summary)} ${refs(s.refs)}</p>
  ${table(['Reported measure','Value','Unit','Population or denominator','Location'],s.rows.map(r=>[r.label,r.value,r.unit,r.denominator,'['+sourceFor(r.ref).number+'] '+r.locator]),'Study population and reported observations')}
  ${summary('How far this goes',s.limit,'warm')}${details('Uncertainty and reuse',`<p>${esc(s.uncertainty)}</p><p>${esc(s.permissions)}</p>`) }
  <div class="flow">${s.refs.map(k=>`<button type="button" class="textBtn" data-source="${esc(k)}">Source [${sourceFor(k).number}]</button>`).join('')}${download('study-'+s.id+'.csv','Study CSV')}</div></section>`;
}
function download(name,title) {
  return `<a class="download" href="data:${name.endsWith('.csv')?'text/csv':'application/zip'};base64,${D.files[name]}" download="${esc(name)}">${esc(title)} ↓</a>`;
}
const filterBox=(what)=>`<label class="filter"><span>Filter ${esc(what)}</span><input type="search" id="filter" placeholder="Search ${esc(what)}…" autocomplete="off"></label><p id="tally" class="caption" role="status"></p>`;
function library() {
  return head('Reading room','Library','Use the printable field guide, inspect the original studies or compare calculations in Python, R, Rust and Python + Rust.')+
    `<div class="downloads">
     <section>${tag('01  /  Reference')}<h2>Illustrated guide</h2><p>Chapter maps, case discussions, study tables and molecular diagrams.</p><a class="download" href="output/pdf/Immune-System-reference-guide.pdf" download>PDF guide ↓</a></section>
     <section>${tag('02  /  Tables')}<h2>Evidence archive</h2><p>Study tables, cell and mechanism summaries, references, definitions and provenance.</p>${download('Immune-System-evidence.zip','Download CSV archive')}</section>
     <section>${tag('03  /  Code')}<h2>Worked analyses</h2><p>Six simulations with expected results, plus a separate check of public Human Cell Atlas counts.</p>${download('Immune-System-examples.zip','Download code and inputs')}</section>
    </div><p class="hint">The HTML contains the reader, labs and both ZIP archives. For offline reading, keep the PDF in its accompanying output/pdf folder or save a separate copy.</p>
    <nav class="flow books" aria-label="Reference">${link('glossary','Glossary','chip')}${link('sources','Source index','chip')}${link('about','Methods and limits','chip')}</nav>
    <section class="band">${tag('Reference sheets')}<h2>Two ways to recruit help</h2>${D.reference.map(r=>details(r.title,table(r.headers,r.rows,r.subtitle)+summary('Key idea',r.takeaway)+refs(r.refs)+lLink(r.lab))).join('')}</section>
    <section class="band">${tag('Evidence')}<h2>Study populations and measurements</h2><p>Read the study population, specimen and outcome before interpreting a plot. Each study opens with its own denominators.</p>
    ${D.studies.map(s=>`<a href="#study/${s.id}" class="line">${icon(labArt[s.lab-1])}<span>${esc(s.title)}</span><i>↗</i></a>`).join('')}</section>
    <section class="band">${tag('Evidence   /   Human Cell Atlas')}<h2>Specimen counts across snapshots</h2>
    <p>Compare the archived public totals against a second snapshot. The README explains how to query the live service.</p>
    ${details('Check the public counts',`<example-code exercise="hca">${download('Immune-System-examples.zip','Download code and inputs')}</example-code>`)}</section>
    <section class="band">${tag('Simulated data')}<h2>Six worked analyses</h2>
    <p>Extract the examples archive and open its folder. To run just the first analysis, use <code>python3 immune_lab.py 1</code> or <code>Rscript immune_lab.R 1</code>. Omit the number to run all six.</p>
    ${D.exercises.map(x=>details(pad(x.id)+'  ·  '+x.title,`<p>${esc(x.description)}</p><p>${esc(x.method)}</p><p>${esc(x.result)}</p><p>${esc(x.limit)}</p>${download(x.input,'Simulated input CSV')}<example-code exercise="${x.id}">${download('Immune-System-examples.zip','Download code and inputs')}</example-code>${lLink(x.lab)}`)).join('')}</section>`;
}
function references(glossary){
  const what=glossary?'terms':'sources';
  return head('Reference',glossary?'Glossary':'Source index',glossary?'Jump from a definition to a chapter that uses it.':'Filter by title, author or reference number to find the original work.',back('library','Library'))+filterBox(what)+
    `<div id="records" class="records">${glossary?D.terms.map(t=>`<article><h3>${esc(t.term)}</h3><p>${esc(t.definition)}</p>${link('chapter/'+t.chapter,'Chapter '+pad(t.chapter))}</article>`).join(''):D.sources.map(sourceItem).join('')}</div>`;
}
function about() {
  return head('Scope and methods','About this atlas','An illustrated introduction to the human immune system, with optional molecular detail and ways to examine evidence.',back('library','Library'))+
  `<article class="chapter narrow"><h2>Sources and scope</h2>
  <p>This selective educational review includes literature available through 28 December 2026. It combines textbook principles and specialist reviews with primary human studies, experimental models and selected structural records. It is not a systematic review. Generalizations are qualified when evidence comes from a particular tissue, organism or study design.</p>
  <p>In a case, references support the mechanism. The people and outcomes are invented. Cell diagrams are schematic and sizes do not indicate relative abundance. The cover is an AI-generated illustration.</p>
  <h2>Counts, units and dates</h2><p>Published observations have their own tables. The worked examples use simulated data. Counts of captured cells, specimens, visits and people answer different questions. A blank measurement is never assigned zero. The examples use stated eligibility and keep repeated samples together when summarizing donors.</p>
  <h2>How the models work</h2><p>Interactive diagrams explain a selected path through an immune response. They omit many feedback loops. The structure viewer projects observed protein backbone coordinates in angstroms, rounded to two decimals. Missing segments stay open. Colored shapes elsewhere are qualitative. No illustration estimates a personal risk or provides a clinical recommendation.</p>
  <h2>Reading offline</h2><p>The chapter, lab, source and case content is stored in this page. Search stays on this device. Use the address of a lab to return to the same settings. The PDF is a companion file.</p>
  <div class="flow">${link('sources','Inspect references')}${link('library','Get the tables')}</div></article>`;
}
let params=new URLSearchParams(),page='',slug='';
function render(keep=false) {
  const [route,query]=location.hash.slice(1).split('?');
  [page,slug]=route.split('/'); params=new URLSearchParams(query);
  const item=D.cases.find(x=>x.id===+slug), c=chapter(slug), liveLab=D.labs.find(x=>x.slug===slug),
        cell=D.cells.find(x=>x.icon===slug),study=D.studies.find(x=>x.id===slug);
  let html, tab=page;
  if(!page||page==='home') html=home();
  else if(page==='course') html=head('Illustrated review','Chapters','The review follows innate and adaptive immunity from tissue barriers to the clinical effects of altered immune responses.')+courseList();
  else if(page==='chapter'&&c) {tab='course';html=chapterView(c);}
  else if(page==='cell'&&cell) {tab='labs';html=followCell(cell);}
  else if(page==='cases') html=indexPage(true);
  else if(page==='case'&&item) {tab='cases';html=caseView(item);}
  else if(page==='labs'&&!slug) html=indexPage(false);
  else if(page==='labs'&&liveLab) html=labView(liveLab);
  else if(page==='library') html=library();
  else if(page==='study'&&study) {tab='library';html=back('library','Library')+studyBlock(study).replace('<h2>','<h1>').replace('</h2>','</h1>')+lLink(study.lab);}
  else if(['glossary','sources'].includes(page)){tab='library';html=references(page==='glossary');}
  else if(page==='about') {tab='library';html=about();}
  else html=head('Page not found','Choose another path','This address does not match a chapter, lab or case.')+go('home','Return home','btn');
  if(keep&&$('#labBody')&&liveLab) {
    const holder=document.createElement('template'); holder.innerHTML=html;
    $('#labBody').replaceWith(holder.content.querySelector('#labBody'));
  } else view.innerHTML=html;
  if(page==='labs'&&slug==='structure') drawTrace();
  document.title=(view.querySelector('h1')?.innerText||'The immune system').replace(/\s+/g,' ')+' · Immune System Atlas · Benjamin Lewis';
  document.querySelectorAll('.mast nav a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(!keep) {window.scrollTo(0,0);view.focus({preventScroll:true});}
}
function revise(key,value,trigger) {
  const top=trigger?.getBoundingClientRect().top;
  if(key)params.set(key,value);else params=new URLSearchParams();
  const route=location.hash.split('?')[0];
  history.replaceState(null,'',route+(params.size?'?'+params:''));
  render(true);
  const control=key?Array.from(view.querySelectorAll('[data-key]')).find(n=>n.dataset.key===key&&(n.tagName==='SELECT'||n.dataset.val===String(value))):view.querySelector('[data-reset]');
  if(control){
    control.focus({preventScroll:true});
    if(top!==undefined)window.scrollBy(0,control.getBoundingClientRect().top-top);
  }else view.focus({preventScroll:true});
  if(!key) view.querySelector('#labBody')?.scrollIntoView({block:'nearest'});
  $('#live').textContent=key?'Comparison updated. '+(control?.textContent||''):'The starting conditions are restored.';
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[‐–—-]/g,' ');
const matches=(s,q)=>q.trim().split(/\s+/).every(w=>normalize(s).includes(normalize(w)));
function search(q){
  const entries=[
    ...D.chapters.map(c=>['Chapter '+pad(c.id),c.title,'chapter/'+c.id,[c.summary,c.lead,...c.sections.map(s=>s.text),c.zoom.text].join(' ')]),
    ...D.terms.map(t=>['Term · Ch. '+pad(t.chapter),t.term,'chapter/'+t.chapter,t.definition]),
    ...D.labs.map(l=>['Lab',l.title,'labs/'+l.slug,l.description+' '+l.interpretation]),
    ...D.cases.map(c=>['Case',c.title,'case/'+c.id,[c.setup,c.observe,c.reason].join(' ')]),
    ...D.cells.map(c=>['Cell',c.name,'cell/'+c.icon,c.family]),
    ...D.studies.map(s=>['Human data',s.title,'study/'+s.id,s.summary]),
    ['Library','PDF, tables and analyses','library','guide downloads print data R Python Rust PyO3 Python + Rust'],
    ['Reference','Glossary','glossary','definitions'],['Reference','Source index','sources','citations sources papers']
  ];
  const hits=q.trim()?entries.filter(e=>matches(e.join(' '),q)).sort((a,b)=>Number(matches(b[1],q))-Number(matches(a[1],q))):entries.filter(e=>['chapter/1','chapter/9','chapter/15','labs/cells','labs/structure','labs/tissue','library'].includes(e[2]));
  $('#results').innerHTML=`<p role="status" class="hint">${q.trim()?hits.length+' matches'+(hits.length>40?' · first 40 shown':''):'Try a chapter, case, cell or lab'}</p>`+hits.slice(0,40).map(([type,title,loc])=>`<a href="#${esc(loc)}" class="hit">${tag(type)}${esc(title)}</a>`).join('');
}
function openModal(title,html){
  $('#dialogTitle').textContent=title;$('#dialogBody').innerHTML=html;
  modal.showModal();modal.scrollTop=0;
  if($('#search')){search('');$('#search').focus();}
}
function openSearch(){
  openModal('Search the atlas','<input type="search" id="search" autocomplete="off" aria-label="Search the atlas" placeholder="Try complement, T cells or vaccines…"><div id="results"></div>');
}
function copyAddress(el) {
  const url=location.href;
  const fallback=()=>openModal('Lab address',`<p>Use this address to restore the current settings on this copy of the atlas.</p><input type="text" readonly aria-label="Lab address" value="${esc(url)}">`);
  if(!navigator.clipboard) return fallback();
  navigator.clipboard.writeText(url).then(()=>{el.textContent='Copied';$('#live').textContent='Address copied';}).catch(fallback);
}
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='search')search(el.value);
  if(el.id==='filter'){
    let count=0;
    for(const record of $('#records').children){record.hidden=!matches(record.textContent,el.value);if(!record.hidden)count++;}
    $('#tally').textContent=count+' shown';
  }
  if(el.id==='angle'){
    params.set('angle',el.value);history.replaceState(null,'',location.hash.split('?')[0]+'?'+params);drawTrace();
  }
});
document.addEventListener('change',e=>{if(e.target.matches('select[data-key]'))revise(e.target.dataset.key,e.target.value,e.target);});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!modal.open&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();openSearch();}
});
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a');if(!el)return;
  const d=el.dataset;
  if(el.hasAttribute('data-track')){e.preventDefault();$('#response').focus({preventScroll:true});$('#response').scrollIntoView({block:'start'});return;}
  if(el.classList.contains('skip')){e.preventDefault();view.focus();return;}
  if(el.tagName==='A'&&modal.open)modal.close();
  if(d.dialog)openSearch();
  if(d.close!==undefined)modal.close();
  if(d.source)openModal('Source '+sourceFor(d.source).number,sourceItem(sourceFor(d.source)));
  if(d.key)revise(d.key,d.val,el);
  if(d.reset!==undefined)revise('',null,el);
  if(d.copy!==undefined)copyAddress(el);
  if(d.preview){
    for(const b of document.querySelectorAll('[data-preview]'))b.setAttribute('aria-pressed',b===el);
    const i=Number(d.preview);
    $('#airPreview').innerHTML=airwayScene(i)+`<figcaption>${esc(D.cases[i-1].setup)}</figcaption>`;
    $('#previewLink').innerHTML=link('case/'+i,'Open this encounter');
  }
});
window.addEventListener('hashchange',()=>{if(modal.open)modal.close();render();});
