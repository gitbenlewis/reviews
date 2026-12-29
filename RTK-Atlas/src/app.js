(() => {
'use strict';

const $ = (selector, node=document) => node.querySelector(selector);
const $$ = (selector, node=document) => Array.from(node.querySelectorAll(selector));
const view = $('#view');
const overlay = $('#overlay');
const sourceIndex = new Map(D.sources.map((s,i) => [s.id, {...s, number:i+1}]));
const byId = (rows,id) => rows.find(r => r.id===id);
const protein = gene => D.receptors.find(r => r.gene===gene);
const uniq = values => [...new Set(values)];
const pad = n => String(n).padStart(2,'0');
const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const norm = text => String(text).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'');
const includes = (text,q) => q.trim().split(/\s+/).every(token => text.includes(norm(token)));
const values = row => Object.entries(row).filter(([k]) => k!=='sequence').map(([,v]) => v).join(' ');
const href = (path,label,cls='') => `<a href="#${esc(path)}" class="${cls}">${esc(label)}</a>`;
const link = (path,label) => href(path,label,'arrow');
const opts = (rows,key,label,selected) => rows.map((r,i) => `<option value="${esc(key(r,i))}"${key(r,i)===selected?' selected':''}>${esc(label(r))}</option>`).join('');
const choices = (items,selected) => opts(items,x=>x,x=>x,selected);
const select = (id,label,options) => `<label class="field">${esc(label)}<select id="${id}">${options}</select></label>`;
const search = (id,label,placeholder) => `<label class="field">${esc(label)}<input type="search" autocomplete="off" placeholder="${esc(placeholder)}" id="${id}"></label>`;
const geneLinks = genes => genes.map(g => href('receptors/'+g,g,'symbol')).join(' ');
const dates = '22 December 2026, with a focused update on 29 December 2026';
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : 'Undefined';
const number = x => x.toLocaleString('en-US');
const range = r => r.start===r.end ? r.start : r.start+'–'+r.end;
const pos = (n,length,defaultValue) => Number.isInteger(+n) && +n>0 && +n<=length ? +n : defaultValue;
const textFields = (row,fields) => `<dl class="fields">${Object.entries(fields).filter(([key])=>row[key]).map(([key,name])=>`<div><dt>${esc(name)}</dt><dd>${esc(row[key])}</dd></div>`).join('')}</dl>`;
const focus = (el) => el.focus({preventScroll:true});
const replace = path => history.replaceState(null,'','#'+path);
const sortedGenes = D.receptors.map(r=>r.gene).sort();
let resizeView;

const titles = {
  home:'Home', paths:'Learning paths', chapters:'Chapters', kit:'KIT example', families:'Families', receptors:'Receptors', pathways:'Pathways',
  experiments:'Experiments', alterations:'Alterations', assays:'Molecular tests', pairs:'Tumor counts',
  structures:'Structures', drugs:'Drugs', resistance:'Resistance',
  trials:'Studies', cases:'Cases', authorizations:'US regulatory actions', sources:'Sources', downloads:'Downloads'
};
const sections = [
  ['Start here',['home','paths','chapters','kit']],
  ['Receptor biology',['families','receptors','pathways','experiments']],
  ['Molecular evidence',['alterations','assays','pairs']],
  ['Interventions',['structures','drugs','resistance']],
  ['Clinical evidence',['trials','cases','authorizations']],
  ['Reference',['sources','downloads']]
];
const mainLinks = ['paths','chapters','receptors','structures','drugs','trials','sources'];
const chaptersFor = {
  kit:[2,19,21,26,30,36],families:[1,2,5,21,22,23,24],receptors:[2,5,11,25,26],pathways:[3,4,5,27,28],experiments:[1,2,3,4,5,6,23,24,27,28],
  alterations:[6,7,29,30,32],assays:[7,30,31],pairs:[8,31],structures:[11,9,10,25,26,34],drugs:[9,10,33,34,35],resistance:[12,32],
  trials:[13,14,15,16,17,18,19,20,36], cases:[13,14,15,16,17,18,19,20], authorizations:[13,14,15,16,17,18,19,20]
};

function heading(category,title,subtitle='') {
  return `<header class="title-block"><div class="kicker">${esc(category)}</div><h1>${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</header>`;
}
function context(page) {
  const [label,group] = sections.find(([,group])=>group.includes(page));
  const related = chaptersFor[page];
  return `<div class="subnav"><nav aria-label="${label}">${group.map(k=>k===page?`<span aria-current="page">${titles[k]}</span>`:href(k,titles[k])).join('')}</nav>
    ${related?`<div>Read ${related.map(n=>href('chapter/'+n,'Ch. '+n)).join(' ')}</div>`:''}</div>`;
}
function cite(ids) {
  return `<span class="cites">${uniq(ids).map(id=>{
    const s = sourceIndex.get(id);
    return `<button type="button" data-cite="${esc(id)}" aria-label="Source ${s.number}, ${esc(s.id)}. ${esc(s.author)}, ${esc(s.year)}" title="${esc(s.title)}" aria-haspopup="dialog">${s.number}</button>`;
  }).join('')}</span>`;
}
const evidence = row => `<div class="evidence">Sources ${cite(row.refs)}</div>`;
const caution = row => `<aside class="limit"><strong>Interpret with care</strong><p>${esc(row.limitation)}</p></aside>`;
function openDialog(kind,title,body,opener) {
  if(!overlay.open)focus(opener);
  overlay.className=kind;
  $('#overlay-title').textContent=title;
  $('#dialog-body').innerHTML=body;
  if(!overlay.open)overlay.showModal();
  overlay.scrollTop=0;
  focus(kind==='finder'?$('#find-q'):$('#close'));
}
$('#close').onclick=()=>overlay.close();
overlay.addEventListener('click',e=>{
  if(e.target===overlay){
    const box=overlay.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)overlay.close();
  }
});
$('#menu').onclick=e=>openDialog('menu','Explore RTK Atlas',`<nav aria-label="Atlas tools">${sections.map(([name,group])=>`<div><h3>${name}</h3>${group.map(k=>link(k,titles[k])).join('')}</div>`).join('')}</nav>`,e.currentTarget);
function sourceInfo(s) {
  return `<div class="source-info">
    <div class="meta">Source ${s.number} · <code>${esc(s.id)}</code> · ${esc(s.kind)}</div>
    <h2>${esc(s.title)}</h2><p>${esc(s.author)} · ${esc(s.year)}</p>
    <p class="muted">${esc(s.locator)}</p>
    <a class="external" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a>
  </div>`;
}
function showSource(button) {
  const s=sourceIndex.get(button.dataset.cite);
  openDialog('reference','Evidence record',sourceInfo(s)+`<div class="links">${link('sources/'+s.id,'Where this source is used')}</div>`,button);
}
function toolsFor(number) {
  return Object.keys(chaptersFor).filter(k=>chaptersFor[k].includes(number));
}
function cardLinks(links) {
  return `<div class="links">${links.filter(Boolean).map(([path,label])=>link(path,label)).join('')}</div>`;
}
const answers = new Map();
function chapters() {
  view.innerHTML=heading('The reading guide',`${D.chapters.length} chapters`,'Follow the evidence from a growth factor binding a cell to the interpretation of a clinical study. Each chapter ends with two questions.')+
    `<div class="lesson-directory">${link('paths','Choose a learning path or open an investigation')}</div><div class="library"><div>${search('chapters-q','Search chapters','Find a topic')}<p class="quiet" id="chapter-count" role="status"></p></div><div id="reading-list"></div></div>`;
  const input=$('#chapters-q');
  function filter(){
    const matches=D.chapters.filter(c=>includes(norm([c.title,c.question,c.takeaway,...c.sections.flatMap(s=>[s.title,s.text])].join(' ')),input.value));
    $('#chapter-count').textContent=matches.length+' of '+D.chapters.length+' chapters';
    $('#reading-list').innerHTML=matches.length?matches.map(c=>`<a class="chapter-row" href="#chapter/${c.number}"><span>${pad(c.number)}</span><div><h2>${esc(c.title)}</h2><p>${esc(c.question)}</p></div><b aria-hidden="true">→</b></a>`).join(''):'<p>No matching chapters. Try a shorter term.</p>';
  }
  input.oninput=filter;
  filter();
}
function chapter(number,anchor) {
  const c=D.chapters.find(c=>c.number===+number);
  if(!c)return chapters();
  const index=D.chapters.indexOf(c),prev=D.chapters[index-1],next=D.chapters[index+1];
  const tools=toolsFor(c.number);
  const path='chapter/'+c.number;
  document.title=c.title+' · RTK Atlas';
  view.innerHTML=`<div class="subnav"><nav aria-label="Reading guide">${href('chapters','All chapters')}<span>Chapter ${pad(c.number)} of ${D.chapters.length}</span></nav>${select('chapter-select','Go to',opts(D.chapters,r=>r.number,r=>r.number+' · '+r.title,c.number))}</div>
    <div class="reader">
      <aside><div><h2>In this chapter</h2><nav aria-label="Sections">${c.sections.map((s,i)=>href(path+'/'+(i+1),s.title)).join('')}${href(path+'/check','Check your understanding')}</nav>
      ${tools.length?`<h2>Explore the evidence</h2>${cardLinks(tools.map(k=>[k,titles[k]]))}`:''}</div></aside>
      <article>${heading('Chapter '+pad(c.number),c.title,c.question)}
      ${c.sections.map((s,i)=>`<section tabindex="-1" data-section="${i+1}"><h2>${esc(s.title)}</h2><p>${esc(s.text)} ${cite(s.refs)}</p>${relatedTool(s,tools)}</section>`).join('')}
      <div class="takeaway">${esc(c.takeaway)}</div>
      ${learning.chapterLinks(c.number)}
      <section tabindex="-1" data-section="check"><h2>Check your understanding</h2>
        ${c.quizzes.map((q,i)=>`<fieldset class="quiz"><legend>${i+1}. ${esc(q.question)}</legend>
          ${q.choices.map((answer,j)=>`<button type="button" data-choice="${j}" aria-pressed="false"><b>${String.fromCharCode(65+j)}</b>${esc(answer)}</button>`).join('')}
          <div class="feedback" role="status"></div></fieldset>`).join('')}
      </section>
      <nav class="steps" aria-label="Chapter navigation">${prev?href('chapter/'+prev.number,'← '+prev.title):href('chapters','All chapters')}${next?href('chapter/'+next.number,next.title+' →'):href('chapters','All chapters →')}</nav>
      </article>
    </div>`;
  $('#chapter-select').onchange=e=>{location.hash='chapter/'+e.target.value;};
  $$('.quiz').forEach((box,i)=>{
    const q=c.quizzes[i],key=c.number+'-'+i;
    function choose(j){
      answers.set(key,j);
      $$('[data-choice]',box).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.choice===j)));
      const correct=j===q.correct;
      const note=$('.feedback',box);
      note.classList.toggle('correct',correct);
      note.innerHTML=`<b>${correct?'Correct.':'Review option '+String.fromCharCode(65+q.correct)+'.'}</b> ${esc(q.explanation)} ${cite(q.refs)}`;
    }
    $$('[data-choice]',box).forEach(b=>b.onclick=()=>choose(+b.dataset.choice));
    if(answers.has(key))choose(answers.get(key));
  });
  return $$('[data-section]').find(el=>el.dataset.section===anchor);
}

const rowName={
  families:r=>r.family, receptors:r=>r.gene+' · '+r.name,
  pathways:r=>r.gene+' · '+r.branch, experiments:r=>r.gene+' · '+r.design,
  alterations:r=>r.gene+' · '+r.alteration, assays:r=>r.label,
  structures:r=>r.pdb+' · '+r.label, drugs:r=>r.name, resistance:r=>r.gene+' · '+r.name,
  trials:r=>r.study, cases:r=>r.name, authorizations:r=>r.regimen+' · '+r.action,
  sources:r=>r.author+' · '+r.year+' · '+r.title
};
const rowDetail={
  families:r=>r.cue,receptors:r=>r.aliases||r.family,pathways:r=>r.stimulus,
  experiments:r=>r.context,alterations:r=>r.disease,assays:r=>r.disease,
  drugs:r=>r.modality, resistance:r=>r.disease, trials:r=>r.disease, cases:r=>r.disease,
  authorizations:r=>r.date+' · '+r.disease, sources:r=>r.id
};
const rowsFor=route=>route==='structures'?D.complexes:D[route];
const keyFor=(route,r)=>route==='receptors'?r.gene:route==='structures'?r.pdb:r.id;
const routeFor=(route,r)=>route+'/'+keyFor(route,r);
const genesFor=r=>r.genes||[r.gene];
function relatedTool(section,tools){
  const candidates=[];
  for(const route of tools){
    if(route==='pairs'||route==='kit')continue;
    for(const row of rowsFor(route)){
      const overlap=row.refs.filter(id=>section.refs.includes(id) && id!=='p20602996');
      if(overlap.length)candidates.push({route,row,score:overlap.length});
    }
  }
  const best=candidates.sort((a,b)=>b.score-a.score)[0];
  if(best)return `<div class="section-link">${link(routeFor(best.route,best.row),titles[best.route]+' · '+rowName[best.route](best.row))}</div>`;
  if(tools.includes('pairs')){
    const study=D.cohorts.find(c=>section.refs.includes(c.refs[0]));
    if(study)return `<div class="section-link">${link('pairs/'+(study.id==='r-tcga-gbm'?'EGFR':'ERBB2')+'/'+study.id,'Count specimens · '+study.disease)}</div>`;
  }
  return '';
}

// One selected record drives the URL, the keyboard selector and the desktop list.
function browse({route,id,title,intro,filters=[],initial,article,setup,after=''}){
  const rows=rowsFor(route);
  const key=r=>keyFor(route,r);
  const label=rowName[route];
  const get=k=>rows.find(r=>key(r)===k);
  const filterValues=(r,k)=>k==='gene'?genesFor(r):[r[k]];
  const text=new Map(rows.map(r=>[r,norm(values(r))]));
  const qid=route+'-q';
  view.innerHTML=context(route)+heading(titles[route],title,intro)+
    `<div class="filters" id="${route}-filters">
      ${search(qid,'Search','Find a record')}
      ${filters.map(([k,name])=>select(route+'-'+k,name,'<option value="">All</option>'+choices(uniq(rows.flatMap(r=>filterValues(r,k))).sort()))).join('')}
      <button class="plain" type="button" data-clear>Clear</button>
    </div>
    <div class="browser">
      <div class="records"><p role="status" class="quiet" id="match-count"></p>
        ${select(route+'-select','Selected record','')}
        <div id="record-list" aria-label="Results"></div>
      </div>
      <article id="record"></article>
    </div>${after}`;
  const input=$('#'+qid),picker=$('#'+route+'-select'),list=$('#record-list'),body=$('#record');
  let current=get(id)||get(initial)||rows[0];
  function show(r,update){
    current=r;
    picker.value=r?key(r):'';
    for(const b of $$('[data-row]',list))b.setAttribute('aria-current',String(b.dataset.row===picker.value));
    const active=$('[aria-current=true]',list);
    if(active)list.scrollTop=active.offsetTop;
    if(update)replace(r?routeFor(route,r):route);
    body.dataset.record=r?r.id:'';
    if(!r){
      body.innerHTML='<p class="empty">No matching records. Try fewer filters or a different term.</p>';
      return;
    }
    document.title=label(r)+' · RTK Atlas';
    body.innerHTML=article(r);
    if(setup)setup(r,update);
  }
  function filter(update){
    const selected=filters.map(([k])=>[k,$('#'+route+'-'+k).value]).filter(([,v])=>v);
    const found=rows.filter(r=>selected.every(([k,v])=>filterValues(r,k).includes(v)) && includes(text.get(r),input.value));
    $('#match-count').textContent=found.length+' of '+rows.length+' records';
    picker.disabled=!found.length;
    picker.innerHTML=opts(found,key,label);
    list.innerHTML=found.map(r=>`<button type="button" tabindex="-1" data-row="${esc(key(r))}"><b>${esc(label(r))}</b><span>${esc(rowDetail[route]?.(r)||'')}</span></button>`).join('');
    show(found.includes(current)?current:found[0],update);
  }
  list.onclick=e=>{
    const b=e.target.closest('[data-row]');
    if(b)show(get(b.dataset.row),true);
  };
  picker.onchange=()=>show(get(picker.value),true);
  input.oninput=()=>filter(true);
  $$('.filters select').forEach(el=>el.onchange=()=>filter(true));
  $('[data-clear]').onclick=()=>{
    $$('.filters input,.filters select').forEach(el=>el.value='');
    filter(true);
    input.focus();
  };
  filter(false);
}

let catalog;
function indexRecords(){
  if(catalog)return catalog;
  catalog=[];
  function add(path,category,title,extra='',refs=[]){
    catalog.push({path,category,title,refs,heading:norm(title),body:norm([category,title,path,extra].join(' '))});
  }
  for(const [key,name] of Object.entries(titles))add(key,'Atlas',name,key==='downloads'?'ERBB2 comparison Python Rust PyO3 Cargo Python + Rust':'',key==='kit'?kitSources():[]);
  for(const r of learning.routes)add('paths/'+r.id,'Learning path',r.id+' · '+r.name,r.text+' '+r.question+' '+r.gap,r.refs);
  for(const l of D.investigations)add('lab/'+l.id,'Investigation',l.id+' · '+l.title,values(l),l.refs);
  for(const t of D.tissues)add('families/'+D.families.find(f=>f.family===protein(t.gene).family).id,'Tissue context',t.gene+' · '+t.tissue,values(t),t.refs);
  for(const m of D.measurements)add('drugs/'+m.drugId,'Measurement',m.system+' · '+m.metric,values(m),m.refs);
  for(const [mode,label] of [
    ['scf','Stem cell factor and CD117'],
    ['juxtamembrane','Juxtamembrane regulation in gastrointestinal stromal tumor'],
    ['pocket','Imatinib and the kinase pocket'],
    ['loop','D816V and systemic mastocytosis']
  ])add('kit/'+mode,'KIT example','KIT · '+label,'',kitSources(mode));
  for(const c of D.chapters){
    add('chapter/'+c.number,'Chapter '+c.number,c.title,c.question+' '+c.takeaway);
    c.sections.forEach((s,i)=>add('chapter/'+c.number+'/'+(i+1),'Chapter '+c.number,s.title,s.text,s.refs));
    add('chapter/'+c.number+'/check','Chapter '+c.number,c.title+' · Knowledge check',c.quizzes.map(q=>q.question).join(' '),c.quizzes.flatMap(q=>q.refs));
  }
  for(const key of Object.keys(rowName)){
    for(const r of rowsFor(key))add(routeFor(key,r),titles[key],rowName[key](r),values(r),r.refs);
  }
  for(const r of D.features)add('receptors/'+r.gene+'/'+r.start,'Protein feature',r.gene+' · '+r.label+' '+range(r),values(r),r.refs);
  for(const c of D.cohorts)add('pairs/ERBB2/'+c.id,'Tumor counts',c.disease,c.study,c.refs);
  return catalog;
}
function results(rows){
  return rows.map(r=>`<a href="#${esc(r.path)}"><span>${esc(r.category)}</span>${esc(r.title)}</a>`).join('');
}
function finder(){
  openDialog('finder','Find in atlas',search('find-q','Search all chapters and tables','Gene, drug, study or source')+
    '<p id="find-count" role="status" class="quiet"></p><div id="find-results" class="results"></div><button type="button" class="plain" id="find-more">More results</button>',$('#find'));
  const input=$('#find-q'),list=$('#find-results'),more=$('#find-more');
  let rows,count;
  function show(){
    const slice=rows.slice(count,count+24);
    list.insertAdjacentHTML('beforeend',results(slice));
    count+=slice.length;
    more.hidden=count>=rows.length;
  }
  function filter(){
    const q=input.value.trim();
    rows=q?indexRecords().filter(r=>includes(r.body,q)).sort((a,b)=>Number(includes(b.heading,q))-Number(includes(a.heading,q))):indexRecords().filter(r=>r.category==='Atlas');
    count=0;
    list.innerHTML='';
    $('#find-count').textContent=q?rows.length+' matches':'All tools';
    show();
  }
  more.onclick=()=>{
    const first=count;
    show();
    list.children[first]?.focus();
  };
  input.oninput=filter;
  input.onkeydown=e=>{if(e.key==='Enter')$('a',list)?.click();};
  filter();
}
function sources(id){
  browse({route:'sources',id,title:'Follow the evidence',intro:'Search by title, author or stable source ID. The links to original records require a connection.',
    filters:[['kind','Source type'],['year','Year']],
    article:r=>{
      const related=indexRecords().filter(item=>item.refs?.includes(r.id));
      return sourceInfo(sourceIndex.get(r.id))+`<h3>Used in the atlas</h3><div class="results">${results(related)}</div>`;
    }
  });
}
function downloads(){
  const buttons=files=>files.map(f=>`<a download="${esc(f.name)}" href="${f.uri}"><span>${esc(f.label)}<small>${esc(f.name)}</small></span><b aria-hidden="true">↓</b></a>`).join('');
  view.innerHTML=context('downloads')+heading('RTK Atlas','Downloads and scope','Save the guide or the underlying evidence. Source IDs connect the tables, reader and figures.')+
    `<div class="files">${buttons(D.downloads.filter(f=>!f.name.endsWith('.csv')))}</div>
    <article class="scope"><h2>Which specimens belong in the denominator?</h2>
    <p>Open the ERBB2 example ZIP. For the two overlapping breast cancer groups, compare the fraction of variant-positive specimens with amplification to the fraction of amplified specimens with a variant. Start with the same six specimens with both alterations.</p>
    <example-code exercise="ERBB2"></example-code></article>
    <article class="scope"><h2>How to read this review</h2>
    <p>This educational narrative review covers selected receptor biology, laboratory models, tumor cohorts and clinical studies available through ${dates}. The citations identify what was measured and where to check it. The collection is selective. It cannot establish an individual diagnosis or recommend treatment.</p>
    <p>Keep sampling dates, analysis cutoffs, publication dates and regulatory decisions separate. Patient populations, molecular tests and endpoints vary. Comparisons across these studies cannot establish a treatment ranking.</p>
    <p>Protein sequences and annotations are credited to the UniProt Consortium under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. The sequence viewer maps selected annotations to the canonical human entry. Coordinate excerpts use wwPDB data under CC0 1.0. Compound drawings come from NCBI PubChem. Each record links to its own accession and source.</p>
    <p>All figures and downloads work offline. Links to external publications and databases open online.</p></article>
    <h2>Individual tables</h2><div class="files">${buttons(D.downloads.filter(f=>f.name.endsWith('.csv')))}</div>`;
}

const letters={A:'Ala',C:'Cys',D:'Asp',E:'Glu',F:'Phe',G:'Gly',H:'His',I:'Ile',K:'Lys',L:'Leu',M:'Met',N:'Asn',P:'Pro',Q:'Gln',R:'Arg',S:'Ser',T:'Thr',V:'Val',W:'Trp',Y:'Tyr'};
const locus=(p,n)=>letters[p.sequence[n-1]]+n;
const familyOf=r=>D.families.find(f=>f.family===r.family);
const featuresOf=r=>D.features.filter(f=>f.gene===r.gene);
const modelResidue=(c,n)=>D.structures[c.pdb].residues[c.chain].find(r=>r[2]===n);
const classes={
  'Signal':'signal','Topological domain':'side','Transmembrane':'membrane','Domain':'domain',
  'Active site':'active-site','Binding site':'binding','Modified residue':'modified'
};
const kind=f=>f.kind==='Domain'&&f.label.includes('kinase')?'kinase':classes[f.kind];
const spanStyle=(r,f)=>`left:${100*(f.start-1)/r.length}%;width:${100*(f.end-f.start+1)/r.length}%`;
function track(r,features){
  return features.map(f=>`<i class="${kind(f)}" style="${spanStyle(r,f)}"></i>`).join('');
}
function families(id){
  const group=D.families.find(f=>f.id===id||f.family===id);
  browse({route:'families',id:group?.id,title:'Twenty human receptor families',
    intro:'Explore shared signals, receptor functions and some exceptions. Each protein diagram spans its own full sequence.',
    article:f=>{
      const members=D.receptors.filter(p=>p.family===f.family);
      return `<div class="meta">${members.length} human ${members.length===1?'protein':'proteins'}</div><h2>${esc(f.family)} family</h2>
      <p class="lead">${esc(f.biology)}</p>${textFields(f,{cue:'Biological cue',contrast:'What to distinguish'})}
      <h3>Find the membrane and kinase</h3><p class="key"><span class="membrane">Transmembrane</span><span class="kinase">Kinase domain</span></p>
      <div class="members">${members.map(p=>`<a href="#receptors/${p.gene}">
        <b>${p.gene}</b><span class="stripe" aria-hidden="true">${track(p,featuresOf(p).filter(x=>['membrane','kinase'].includes(kind(x))))}</span>
        <span>${p.length} aa →</span><small>${esc(p.name)} · Membrane ${p.membrane.join(', ')} · Kinase ${p.kinaseStart}–${p.kinaseEnd}</small>
      </a>`).join('')}</div><p class="quiet">aa = amino acids. A kinase annotation alone does not establish catalytic activity.</p>
      ${evidence({refs:[...f.refs,...members.map(p=>'r-uni-'+p.accession)]})}${learning.tissueDetails(f)}`;
    }
  });
}
function geneRoutes(g,keys){
  return keys.map(k=>{
    const related=rowsFor(k).filter(r=>genesFor(r).includes(g));
    return related.length?`<details class="related"><summary>${titles[k]} <span>${related.length}</span></summary>
      <div class="results">${results(related.map(r=>({path:routeFor(k,r),category:rowDetail[k]?.(r)||'',title:rowName[k](r)})))}</div></details>`:'';
  }).join('');
}
function featureMap(p,fs){
  const lines=[
    ['Topology',['signal','side','membrane']],['Domains',['domain','kinase']],['Sites',['binding','active-site']],['Modified',['modified']]
  ];
  return `<figure class="feature-map">
    <figcaption><b>Canonical sequence</b><span>${p.length} amino acids</span></figcaption>
    <div class="track-wrap">${lines.map(([name,kinds])=>`<div class="lane"><span>${name}</span><div class="stripe" aria-hidden="true">${track(p,fs.filter(f=>kinds.includes(kind(f))))}</div></div>`).join('')}
      <div class="ruler"><span>1</span><span>${Math.round(p.length/2)}</span><span>${p.length}</span></div>
      <div class="track-cursor" aria-hidden="true"></div>
    </div>
    <input type="range" id="residue" aria-label="Canonical amino acid position" min="1" max="${p.length}">
    <div class="key">${uniq(fs.map(kind)).map(k=>`<span class="${k}">${({signal:'Signal peptide',side:'Topology',membrane:'Membrane',domain:'Other domain',kinase:'Kinase',binding:'Binding',modified:'Phosphotyrosine','active-site':'Active site'})[k]}</span>`).join('')}</div>
  </figure>`;
}
function receptorArticle(p){
  const fs=featuresOf(p),family=familyOf(p);
  return `<div class="meta">${href('families/'+family.id,p.family+' family')} · ${p.accession} · Human</div>
    <h2>${p.gene} <span>${esc(p.name)}</span></h2>
    ${p.aliases?`<p class="quiet">Also called ${esc(p.aliases)}</p>`:''}<p>${esc(p.note)} ${cite(p.refs)}</p>
    ${p.gene==='KIT'?cardLinks([['kit','Explore the KIT example']]):''}
    ${featureMap(p,fs)}
    <form class="residue-form" id="position-form"><label class="field">Position
      <input type="number" min="1" max="${p.length}" inputmode="numeric" id="position" required></label>
      <button type="submit" class="solid">Go</button>
      ${select('feature','Jump to an annotation','<option value="">Choose a site</option>'+opts(fs,f=>f.id,f=>range(f)+' · '+f.label))}</form>
    <div id="letter-window"></div>
    <div id="position-details" aria-live="polite"></div>
    <details class="annotations"><summary>All ${fs.length} annotations and their evidence</summary>
      ${fs.map(f=>`<div><button type="button" data-feature="${f.id}"><span class="tag ${kind(f)}">${range(f)}</span> ${esc(f.label)}</button>
        <div><span>${esc(f.kind)} · ${esc(f.evidence)}</span> ${cite(f.refs)}</div></div>`).join('')}
    </details>
    <details class="sequence"><summary>Full sequence · ${p.accession}</summary><code>${p.sequence}</code></details>
    <p class="quiet">The UniProt Consortium · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · UniProtKB ${p.release} · Entry ${p.entryVersion} · Sequence ${p.sequenceVersion} · Entrez Gene ${p.entrez} ${cite(['r-uni-'+p.accession])}</p>
    <h3>Explore ${p.gene}</h3>
    ${cardLinks([['pairs/'+p.gene+'/r-tcga-brca','Tumor counts across eight studies']])}
    ${geneRoutes(p.gene,['pathways','experiments','alterations','assays','structures','drugs','resistance','trials','cases','authorizations'])}`;
}
function receptors(id,requested){
  browse({route:'receptors',id,initial:'ERBB2',title:'The human receptor map',
    intro:'Find a gene, alias or UniProt accession. Select a domain or residue to see its annotations and any available experimental structures.',
    filters:[['family','Family']],article:receptorArticle,
    setup(p,changed){
      const fs=featuresOf(p),models=D.complexes.filter(c=>c.gene===p.gene);
      const rangeInput=$('#residue'),input=$('#position'),feature=$('#feature'),lettersBox=$('#letter-window');
      const path='receptors/'+p.gene+'/';
      function update(n,save=true,chosen=''){
        input.value=rangeInput.value=n;
        rangeInput.setAttribute('aria-valuetext',locus(p,n));
        $('.track-cursor').style.left=100*(n-.5)/p.length+'%';
        const annotations=fs.filter(f=>f.start<=n&&n<=f.end).sort((a,b)=>(a.end-a.start)-(b.end-b.start));
        feature.value=chosen||annotations.find(f=>f.start===n)?.id||'';
        const first=Math.min(Math.max(1,n-5),p.length-10);
        lettersBox.innerHTML=`<span>${first}</span><code>${[...p.sequence.slice(first-1,first+10)].map((a,i)=>n===first+i?`<mark>${a}</mark>`:a).join('')}</code><span>${first+10}</span>`;
        $('#position-details').innerHTML=`<h3>${locus(p,n)} · ${annotations.length} overlapping ${annotations.length===1?'annotation':'annotations'}</h3>
          ${annotations.map(f=>`<p><b>${esc(f.label)} · ${range(f)}</b> <span>${esc(f.evidence)}</span> ${cite(f.refs)}</p>`).join('')}
          ${annotations.length?'':'<p>No annotation in this selection covers the residue.</p>'}
          ${models.length?`<div class="links">${models.map(c=>link('structures/'+c.pdb+'/'+n,c.pdb+' · '+(modelResidue(c,n)?'modeled':'unmodeled'))).join('')}</div>`:''}`;
        $$('.annotations [data-feature]').forEach(b=>b.setAttribute('aria-pressed',String(annotations.some(f=>f.id===b.dataset.feature))));
        if(save)replace(path+n);
      }
      rangeInput.oninput=()=>update(+rangeInput.value);
      $('#position-form').onsubmit=e=>{e.preventDefault();update(+input.value);};
      input.onchange=()=>{if(input.validity.valid)update(+input.value);};
      feature.onchange=()=>{
        const f=byId(fs,feature.value);
        if(f)update(f.start,true,f.id);
      };
      $$('.annotations [data-feature]').forEach(b=>b.onclick=()=>{
        const f=byId(fs,b.dataset.feature);
        update(f.start,true,f.id);
        rangeInput.focus();
      });
      $('.track-wrap').onclick=e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        update(Math.max(1,Math.min(p.length,Math.floor((e.clientX-rect.left)*p.length/rect.width)+1)));
      };
      const active=fs.find(f=>f.kind==='Active site');
      update(pos(changed?'':requested,p.length,active?.start||p.kinaseStart),false);
    }
  });
}

function pathwayFigure(p){
  const node=(x,y,w,text,role='output')=>`<g class="${role}"><rect x="${x-w/2}" y="${y-14}" width="${w}" height="28" rx="11"/><text x="${x}" y="${y+4.5}">${text}</text></g>`;
  const arrow=(d,stop=false)=>`<path d="${d}" fill="none" stroke="${stop?'#b2432c':'#447786'}" stroke-width="1.7" marker-end="url(#${stop?'stop':'jump'})"/>`;
  const label=(x,y,text)=>`<text x="${x}" y="${y}" fill="#425867">${text}</text>`;
  const membrane=`<path d="M0 53H92 M0 61H92" stroke="#a0c9c5" stroke-width="3" stroke-dasharray="3 1"/>`;
  let art,caption='Arrows show the route through the model.';
  switch(p.id){
    case 'b-path-insr-glut4':
      art=node(79,25,89,'Insulin','input')+arrow('M79 40V61')+node(79,82,145,'AS160 phosphate')+
        `<g stroke-dasharray="3 3">${arrow('M79 98V146')}</g>
        <text x="39" y="125" fill="#963820" font-size="13">Inferred</text>
        ${node(87,167,163,'Less Rab restraint','brake')}
        <path d="M178 55H313 M178 66H313" stroke="#79b4a7" stroke-width="4" stroke-dasharray="4 1"/>
        <g fill="#3157a0"><rect x="212" y="42" width="15" height="37" rx="6"/><rect x="236" y="42" width="15" height="37" rx="6"/><rect x="260" y="42" width="15" height="37" rx="6"/></g>
        ${label(245,24,'Surface GLUT4')+arrow('M170 167Q244 167 244 91')+label(240,191,'More at surface')}`;
      caption='The Rab step is inferred. The measured output was GLUT4 movement to the surface.';
      break;
    case 'b-path-kdr-plc':
      art=label(160,20,'VEGF-A stimulation')+node(160,49,244,'VEGFR2 Y1175F vs reference','input')+
        `<path d="M160 64V75H10V180H24 M10 93H24 M10 136H24" fill="none" stroke="#447786" stroke-width="1.6"/>
        ${label(112,91,'Phospholipase Cγ')+label(112,106,'phosphorylation')+node(261,96,113,'Undetected','brake')}
        ${label(112,134,'MAP kinase')+label(112,149,'phosphorylation')+node(261,139,113,'Reduced')}
        ${label(112,185,'DNA synthesis')+node(261,180,113,'Reduced')}`;
      caption='One site substitution affected three readouts. Their causal order remains open.';
      break;
    case 'b-path-flt3-location':
      art=`${label(160,21,'Mutant FLT3 during transport')}
        <g fill="none" stroke-width="5" stroke-linecap="round">
          <path stroke="#459b91" d="M16 49q18-14 39 1t45 0T129 45 M17 65q18-14 39 1t45 0T129 61 M18 81q18-14 39 1t45 0T129 77"/>
          <path stroke="#7392c1" d="M197 44q47 22 97 0 M205 59q40 20 80 0 M213 74q32 16 64 0"/>
        </g>
        ${arrow('M141 64H181')+label(75,107,'Endoplasmic')+label(75,123,'reticulum')+label(246,115,'Golgi')}
        ${arrow('M76 132V159')+arrow('M246 132V159')+node(76,180,82,'STAT5')+node(246,180,125,'AKT and ERK')}`;
      break;
    case 'b-path-ntrk3-fusion':
      art=node(160,28,216,'ETV6–NTRK3 fusion','input')+arrow('M160 43V55H70V86')+arrow('M160 55H250V86')+
        node(70,108,75,'ERK')+node(250,108,75,'AKT')+arrow('M70 123V141H151V159')+arrow('M250 123V141H169V159')+
        node(160,180,246,'Cyclin D1 and colony growth','input');
      break;
    case 'b-path-pdgfr-akt':
      art=membrane+node(68,57,99,'PDGFRβ','input')+arrow('M120 57H188')+node(232,57,72,'PI3K')+
        arrow('M232 73V123')+label(129,94,'Lipids and PDK1')+node(232,145,70,'AKT')+
        arrow('M194 145H114',true)+node(70,145,73,'TSC2','brake')+arrow('M70 161V184H179',true)+node(229,184,80,'mTOR')+label(160,21,'Inhibition of TSC2');
      break;
    case 'b-path-egfr-sos':
      art=membrane+node(54,57,78,'pEGFR','input')+arrow('M95 57H116')+node(160,57,75,'GRB2')+
        arrow('M200 57H229')+node(267,57,62,'SOS')+arrow('M267 73V112')+node(259,133,99,'RAS–GTP')+
        arrow('M259 148V183H221')+node(184,183,60,'RAF')+arrow('M151 183H136')+node(101,183,56,'MEK')+
        arrow('M71 183H60')+node(30,183,48,'ERK')+label(160,22,'Recruitment at the membrane')+label(147,102,'Nucleotide exchange');
      break;
    case 'b-path-flt3-stat5':
      art=node(160,28,136,'Mutant FLT3','input')+arrow('M160 44V92')+label(78,73,'Tyr589 / Tyr591')+node(160,112,81,'STAT5')+
        arrow('M160 128V158')+node(160,180,237,'Myeloproliferation in model','input');
      break;
    case 'b-path-trka-endosome':
      art=`<path d="M4 73Q32 80 41 103L200 103C231 103 214 34 276 39Q316 44 315 102T272 167C215 175 232 127 200 127H44Q31 146 4 154" fill="#d1ebe2" stroke="#42978d" stroke-width="2"/>
        <circle cx="268" cy="103" r="23" fill="#aed1ed" stroke="#5378b1"/>${node(63,39,103,'NGF–TRKA','input')+arrow('M63 55V97')+arrow('M69 115H221')+label(83,184,'Distal axon')+label(257,189,'Cell body')+label(140,94,'Transport')}`;
      break;
    default:return '';
  }
  return `<figure class="signal"><svg viewBox="0 0 320 210" role="img" aria-label="${esc(p.steps)}"><defs>
    <marker id="jump" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3 0 6Z" fill="#447786"/></marker>
    <marker id="stop" markerWidth="10" markerHeight="12" refX="4" refY="6" orient="auto"><path d="M4 1V11" stroke="#b2432c" stroke-width="2"/></marker>
    </defs>${art}</svg><figcaption>${caption}${p.id==='b-path-pdgfr-akt'?' Red bars indicate inhibition.':''}</figcaption></figure>`;
}
function pathways(id){
  browse({route:'pathways',id,initial:'b-path-flt3-location',title:'Follow a signal',intro:'Trace the sequence of observations in one experimental setting. Select a different branch to see which conclusion survives the change of model.',
    filters:[['gene','Receptor'],['branch','Branch']],
    article:p=>{
      const x=byId(D.experiments,p.experimentId),art=pathwayFigure(p);
      const parallel=D.pathways.filter(q=>q.id!==p.id&&(q.gene===p.gene||q.branch===p.branch));
      return `<div class="meta">${geneLinks([p.gene])} · ${esc(p.branch)}</div><h2>${esc(p.stimulus)}</h2><p class="quiet">${esc(p.context)}</p>
      <div class="signal-route ${art?'illustrated':''}">${art}
        <ol>${p.steps.split(' → ').map((text,i)=>`<li><b>${i+1}</b><span>${esc(text)}</span></li>`).join('')}</ol>
      </div>
      <p class="lead">${esc(p.interpretation)} ${cite(p.refs)}</p>
      ${caution(p)}
      <h3>Test the interpretation</h3>
      <p>${esc(x.design)}. ${esc(x.result)} ${cite(x.refs)}</p>${link('experiments/'+x.id,'Inspect the comparison')}
      ${parallel.length?`<h3>Same receptor or branch</h3>${cardLinks(parallel.map(q=>['pathways/'+q.id,q.gene+' · '+q.stimulus]))}`:''}`;
    }
  });
}
function experiments(id){
  browse({route:'experiments',id,title:'What did the experiment show?',intro:'Look at the comparison and the readout before interpreting the result.',filters:[['gene','Receptor']],
    article:x=>{
      const p=D.pathways.find(r=>r.experimentId===x.id);
      return `<div class="meta">${geneLinks([x.gene])} · ${esc(x.context)}</div><h2>${esc(x.design)}</h2>
        ${textFields(x,{comparison:'Comparison',readout:'Measurement'})}
        <div class="finding"><b>Observed result</b><p>${esc(x.result)} ${cite(x.refs)}</p></div>
        ${textFields(x,{interpretation:'Interpretation'})}${caution(x)}
        ${p?cardLinks([['pathways/'+p.id,'Follow the signal · '+p.branch]]):''}`;
    }
  });
}
function alterations(id){
  browse({route:'alterations',id,title:'What changes in the receptor?',intro:'Distinguish altered sequence, abundance, localization and partner choice.',filters:[['gene','Receptor'],['kind','Alteration type']],
    article:r=>`<div class="meta">${geneLinks([r.gene])} · ${esc(r.kind)}</div><h2>${esc(r.alteration)}</h2>
      <p class="lead">${esc(r.direction)}</p>
      ${textFields(r,{region:'Affected region',disease:'Disease',model:'Model or sample',evidence:'Evidence'})}
      ${evidence(r)}${caution(r)}${geneRoutes(r.gene,['assays','trials'])}`
  });
}
function fraction(n,d,label){
  return `<div class="fraction"><div><b>${number(n)} / ${number(d)}</b><strong>${pct(n,d)}</strong></div><div class="bar" aria-hidden="true"><i style="width:${d?100*n/d:0}%"></i></div><p>${esc(label)}</p></div>`;
}
function assays(id){
  browse({route:'assays',id,title:'Read the molecular test',intro:'Check the material, test method and denominator. Different readouts can give different answers about the same receptor.',filters:[['gene','Receptor']],
    article:r=>`<div class="meta">${geneLinks([r.gene])} · ${esc(r.disease)}</div><h2>${esc(r.label)}</h2>
      <p class="lead">${esc(r.question)}</p>${textFields(r,{method:'Method'})}
      ${r.total===null?'':fraction(r.positive,r.total,r.label+' · '+r.disease)}
      <div class="finding"><b>Observation</b><p>${esc(r.observation)} ${cite(r.refs)}</p></div>
      ${textFields(r,{interpretation:'Interpretation'})}${caution(r)}
      ${r.id.startsWith('r-test-her2-')?cardLinks(D.assays.filter(a=>a.id!==r.id&&a.gene===r.gene).map(a=>['assays/'+a.id,a.label])):''}
      ${geneRoutes(r.gene,['alterations','trials'])}`
  });
}

const measures={
  either:['Either event among eligible specimens',r=>[r.mutationOnly+r.both+r.amplificationOnly,r.eligible]],
  both:['Both events among eligible specimens',r=>[r.both,r.eligible]],
  mutation:['Sequence event among eligible specimens',r=>[r.mutationOnly+r.both,r.eligible]],
  copy:['Amplification among eligible specimens',r=>[r.amplificationOnly+r.both,r.eligible]],
  givenSequence:['Amplification among sequence-positive specimens',r=>[r.both,r.mutationOnly+r.both]],
  givenCopy:['Sequence event among amplified specimens',r=>[r.both,r.amplificationOnly+r.both]]
};
function matrix(r){
  const {mutationOnly:m,amplificationOnly:a,both:b,neither:n,eligible:t}=r;
  return `<table class="matrix"><caption>${r.gene} · Eligible specimens</caption>
    <thead><tr><th scope="col">Sequence event</th><th scope="col">GISTIC +2</th><th scope="col">Other copy call</th><th scope="col">All</th></tr></thead>
    <tbody>
      <tr><th scope="row">Yes</th><td class="overlap" data-cell="both">${b}</td><td data-cell="mutationOnly">${m}</td><td>${m+b}</td></tr>
      <tr><th scope="row">No</th><td data-cell="amplificationOnly">${a}</td><td data-cell="neither">${n}</td><td>${a+n}</td></tr>
      <tr><th scope="row">All</th><td>${a+b}</td><td>${m+n}</td><td data-cell="eligible">${number(t)}</td></tr>
    </tbody></table>
    <p class="quiet">GISTIC +2 is high-level amplification. Other numeric copy calls include lower gains. ${cite(['r-cbio'])}</p>
    <p class="quiet"><strong>${m+b} + ${a+b} − ${b} = ${m+b+a}</strong> specimens with either event. Subtract the shared count once.</p>
    <div class="split-counts">
      ${fraction(b,m+b,'Amplified among sequence-positive specimens')}
      ${fraction(b,a+b,'Sequence-positive among amplified specimens')}
    </div>`;
}
function pairs(gene,cohortId,membership,measure){
  const method={intersection:'Sample-list intersection',combined:'Portal combined list'};
  const start=byId(D.cohorts,cohortId)||D.cohorts[0];
  view.innerHTML=context('pairs')+heading('Tumor counts','Two events in the same specimen','Compare a qualifying sequence call with high-level copy-number amplification. Count a specimen once, even when several variants are present.')+
    `<div class="filters">
      ${select('pair-gene','Receptor',choices(sortedGenes,protein(gene)?gene:'ERBB2'))}
      ${select('pair-cohort','The Cancer Genome Atlas study',opts(D.cohorts,c=>c.id,c=>c.disease,start.id))}
      ${select('pair-membership','Sample definition',opts(Object.keys(method),k=>k,k=>method[k],membership))}
    </div>
    <div class="pair-grid"><section class="plate" id="pair-summary" aria-live="polite"></section>
      <section class="plate"><h2>Compare eight studies</h2>
        ${select('pair-measure','Event and denominator',opts(Object.keys(measures),k=>k,k=>measures[k][0],measure))}
        <p class="quiet" id="measure-note"></p>
        <div id="cohort-plot"></div><p class="quiet">Undefined means there are no specimens in the denominator. Each bar uses that study’s numerator and denominator.</p>
        <div id="study-refs"></div>
      </section>
    </div>
    <section class="pair-notes"><div id="sample-sets"></div>
      <div><h2>What counts as an event?</h2>
        <p>${esc(D.chapters.find(c=>c.number===8).sections[1].text)} ${cite(['r-cbio','p21527027'])}</p>
        <p>Co-occurrence in a specimen cannot establish that the same cells carry both events. The panels and sampling frames vary across studies.</p>
        ${link('chapter/8','Read the worked examples')}</div></section>`;
  const g=$('#pair-gene'),c=$('#pair-cohort'),m=$('#pair-membership'),q=$('#pair-measure');
  function update(save=true){
    const study=byId(D.cohorts,c.value);
    const all=D.pairs.filter(r=>r.gene===g.value);
    const rows=all.filter(r=>r.membership===m.value);
    const r=rows.find(r=>r.cohortId===study.id);
    const [name,measureRow]=measures[q.value];
    const max=Math.max(0,...rows.map(row=>{const [x,y]=measureRow(row);return y?100*x/y:0;}));
    const ceiling=Math.max(1,Math.ceil(max/5)*5);
    $('#pair-summary').innerHTML=`<div class="meta">${geneLinks([r.gene])} · ${method[m.value]}</div>
      <h2>${esc(study.disease)}</h2>${matrix(r)}
      <p class="quiet">${esc(study.study)} · Imported ${study.imported}</p>${evidence(r)}`;
    $('#measure-note').textContent=`${r.gene} · ${method[m.value]} · Scale 0–${ceiling}%`;
    $('#cohort-plot').innerHTML=D.cohorts.map(s=>{
      const [x,y]=measureRow(rows.find(row=>row.cohortId===s.id));
      return `<button type="button" data-study="${s.id}" aria-pressed="${s===study}">
        <span>${esc(s.disease)}</span><span>${x}/${number(y)} <b>${pct(x,y)}</b></span>
        ${y?`<span class="bar" aria-hidden="true"><i style="width:${10000*x/y/ceiling}%"></i></span>`:'<span class="absent"></span>'}
      </button>`;
    }).join('');
    $('#study-refs').innerHTML=evidence({refs:rows.flatMap(r=>r.refs)});
    $('#sample-sets').innerHTML=`<h2>One study, overlapping sets</h2>
      <p>${esc(study.disease)} has ${number(study.sequenced)} sequenced specimens and ${number(study.copyProfile)} with a copy-number profile. Both definitions require a numeric copy call for ${g.value}.</p>
      <div class="membership"><b>List intersection · ${number(study.shared)}</b>
        <div><b>Combined list · ${number(study.listed)}</b></div>
      </div><p class="quiet">Nested membership, drawn schematically. The two sets ${study.shared===study.listed?'coincide for this study':'overlap'}. Do not pool them.</p>
      ${all.filter(t=>t.cohortId===c.value).map(t=>`<button type="button" class="set-row" data-member="${t.membership}" aria-pressed="${m.value===t.membership}"><span>${method[t.membership]}</span>
        <b>${t.both} both / ${number(t.eligible)} eligible</b></button>`).join('')}
      <p class="quiet">The intersection uses the portal lists <code>_sequenced</code> and <code>_cna</code>. The combined list uses <code>_cnaseq</code>. ${cite(study.refs)}</p>`;
    if(save)replace(['pairs',g.value,c.value,m.value,q.value].join('/'));
  }
  [g,c,m,q].forEach(el=>el.onchange=()=>update());
  for(const [selector,id,control] of [['#cohort-plot','study',c],['#sample-sets','member',m]]){
    $(selector).onclick=e=>{
      const b=e.target.closest('[data-'+id+']');
      if(!b)return;
      control.value=b.dataset[id];
      update();
      focus($('[data-'+id+'="'+control.value+'"]'));
    };
  }
  update(false);
}

function drawingCredit(d){
  return `<div class="quiet">NCBI PubChem · CID ${d.cid} ${cite(['t-cid-'+d.cid])}</div>`;
}
function enlarge(b){
  const d=byId(D.drugs,b.dataset.enlarge);
  openDialog('drawing',d.name,`<div class="drawing-controls">${drawingCredit(d)}<button type="button" class="plain" id="drawing-scale" aria-pressed="false">Actual size</button></div>
    <div class="drawing-scroll" tabindex="0" aria-label="Molecular drawing"><img src="${D.images[d.structure]}" alt="${esc(d.name)} · ${esc(d.form)}"></div>
    <p>${esc(d.form)}</p><code>${esc(d.inchikey)}</code>`,b);
  const scale=$('#drawing-scale');
  scale.onclick=()=>{
    const large=$('.drawing-scroll').classList.toggle('actual');
    scale.setAttribute('aria-pressed',String(large));
    scale.textContent=large?'Fit drawing':'Actual size';
  };
}
function drugFigure(d){
  return `<div class="drug-figure" data-drug="${d.id}"><h2>${esc(d.name)}</h2>
    <p class="quiet">${esc(d.aliases)}</p>${geneLinks(d.genes)}
    ${d.structure?`<figure><img src="${D.images[d.structure]}" alt="2-D structure of ${esc(d.name)}, ${d.formula}">
      <figcaption><button type="button" data-enlarge="${d.id}" class="plain" aria-haspopup="dialog">Enlarge drawing</button>${drawingCredit(d)}</figcaption>
      <p>${d.formula} · <code>${d.inchikey}</code></p></figure>`:`<div class="biologic"><b>${esc(d.modality)}</b><p>Protein-based agent. No small-molecule drawing applies.</p></div>`}
  </div>`;
}
// A conjugate and the unconjugated antibody share a name stem but have separate profiles.
function mentions(regimen,d){
  const text=regimen.toLowerCase();
  return d.id==='t-drug-trastuzumab'?/\btrastuzumab\b(?! (?:deruxtecan|emtansine))/.test(text):text.includes(d.name.toLowerCase());
}
function drugLinks(d){
  const models=D.complexes.filter(c=>c.drugId===d.id);
  const escape=D.resistance.filter(r=>r.drugId===d.id);
  const reports=D.trials.filter(r=>mentions(r.regimen,d));
  return cardLinks([
    ...models.map(c=>['structures/'+c.pdb,'Inspect '+c.pdb]),
    ...escape.map(r=>['resistance/'+r.id,r.name]),
    ...reports.map(r=>['trials/'+r.id,r.study])
  ]);
}
function drugs(id,other){
  let compare=byId(D.drugs,other);
  browse({route:'drugs',id,initial:'t-drug-osimertinib',title:'Compare interventions',
    intro:'Identify what each agent binds and how that interaction was tested. Assays with different endpoints cannot establish a potency ranking.',
    filters:[['gene','Receptor link'],['modality','Modality']],
    article:d=>`${select('drug-compare','Compare with','<option value="">One profile</option>'+opts(D.drugs.filter(r=>r!==d),r=>r.id,r=>r.name,compare?.id))}<div id="profiles"></div>`,
    setup(d,update){
      const control=$('#drug-compare');
      function render(save){
        compare=byId(D.drugs,control.value);
        const selected=compare?[d,compare]:[d];
        const fields={modality:'Modality',target:'Direct target',mechanism:'Mechanism',state:'Binding or delivery',form:'Molecular form',assay:'Experimental readout',selectivity:'Selectivity and comparison',context:'Evidence context',limitation:'Limitations'};
        $('#profiles').innerHTML=`<div class="compare ${compare?'dual':''}">
          <div class="drug-line">${selected.map(drugFigure).join('')}</div>
          ${Object.entries(fields).map(([key,label])=>`<section><h3>${label}</h3><div class="drug-line">${selected.map(r=>`<div><b>${esc(r.name)}</b>${esc(r[key])}</div>`).join('')}</div></section>`).join('')}
          <div class="drug-line">${selected.map(r=>`<div><b>${esc(r.name)}</b>${evidence(r)}${learning.measured(r)}${drugLinks(r)}</div>`).join('')}</div>
        </div>`;
        if(save)replace('drugs/'+d.id+(compare?'/'+compare.id:''));
      }
      control.onchange=()=>render(true);
      render(update);
    }
  });
}
function resistance(id){
  browse({route:'resistance',id,initial:'t-res-met',title:'Why does a response change?',
    intro:'Follow the treatment exposure, timing and samples behind a proposed mechanism of resistance. Model systems and clinical comparisons answer different questions.',
    filters:[['gene','Receptor'],['disease','Disease'],['route','Mechanism or design']],
    article:r=>{
      const d=byId(D.drugs,r.drugId);
      return `<div class="meta">${geneLinks([r.gene])} · ${esc(r.route)}</div><h2>${esc(r.name)}</h2>
        <p class="lead">${esc(r.disease)}</p>
        ${textFields(r,{model:'Evidence source',timing:'Exposure and timing'})}
        <div class="finding"><b>Observation</b><p>${esc(r.observation)} ${cite(r.refs)}</p></div>
        ${textFields(r,{comparison:'Comparison'})}${caution(r)}
        ${cardLinks([['drugs/'+d.id,d.name+' profile'],...D.complexes.filter(c=>r.refs.includes('pdb'+c.pdb)).map(c=>['structures/'+c.pdb,c.pdb+' · '+c.label])])}
        ${geneRoutes(r.gene,['alterations','trials'])}`;
    }
  });
}

const clinicalHeader=r=>`<div class="meta">${geneLinks(r.genes)} · ${esc(r.disease)}</div>`;
const regimenLinks=r=>cardLinks(D.drugs.filter(d=>mentions(r.regimen,d)).map(d=>['drugs/'+d.id,d.name+' profile']));
function trials(id){
  browse({route:'trials',id,title:'Read a clinical analysis',intro:'Start with the population, comparison and endpoint. A trial can contribute more than one analysis. Repeated reports can include the same participants.',
    filters:[['gene','Receptor link'],['disease','Disease'],['phase','Phase'],['endpoint','Endpoint']],
    article:r=>{
      const cases=D.cases.filter(c=>c.trialIds.includes(r.id));
      const reports=D.trials.filter(t=>t.id!==r.id&&t.registry===r.registry);
      return `${clinicalHeader(r)}<h2>${esc(r.study)}</h2>
        <p class="quiet">Phase ${esc(r.phase)} · ${esc(r.registry)} · ${esc(r.design)}</p>
        ${textFields(r,{setting:'Setting',biomarker:'Biomarker',population:'Analysis population'})}
        <div class="arms"><div><h3>Regimen</h3>${esc(r.regimen)}</div><div><h3>Comparator</h3>${esc(r.comparator)}</div></div>
        <h3>${esc(r.endpoint)}</h3>
        <p>${esc(r.assessment)}</p>
        ${r.total===null?'':fraction(r.positive,r.total,'Reported response count · '+r.endpoint)}
        <div class="finding"><b>Reported estimate</b><p>${esc(r.estimate)} ${cite(r.refs)}</p><p>${esc(r.uncertainty)}</p></div>
        ${textFields(r,{cutoff:'Cutoff or report date',safety:'Safety'})}
        ${caution(r)}${regimenLinks(r)}
        ${cardLinks([...reports.map(t=>['trials/'+t.id,'Same registry · '+t.study]),...cases.map(c=>['cases/'+c.id,'Case · '+c.name])])}
        ${geneRoutes(r.gene,['authorizations'])}`;
    }
  });
}
function cases(id){
  browse({route:'cases',id,title:'Work through a case',intro:'Read the question and open the relevant analyses before comparing your interpretation with the evidence.',filters:[['gene','Receptor link'],['disease','Disease']],
    article:r=>`${clinicalHeader(r)}<h2>${esc(r.name)}</h2><p class="lead">${esc(r.question)}</p>
      <div class="case-reports">${r.trialIds.map(k=>{
        const t=byId(D.trials,k);
        return `<a href="#trials/${t.id}"><b>${esc(t.study)} →</b><span>${esc(t.endpoint)}</span><p>${esc(t.setting)}</p></a>`;
      }).join('')}</div>
      <div class="finding"><b>Observations</b><p>${esc(r.observations)} ${cite(r.refs)}</p></div>
      <details class="case-answer"><summary>Review the interpretation</summary><p>${esc(r.interpretation)}</p>${caution(r)}</details>`
  });
}
function authorizations(id){
  browse({route:'authorizations',id,title:'Selected US regulatory actions',intro:'Each date refers to one action by the US Food and Drug Administration. Check the precise indication and subsequent history. A receptor link can describe a drug target without serving as an eligibility criterion.',
    filters:[['gene','Receptor link'],['disease','Disease'],['action','Action']],
    article:r=>{
      const history=D.authorizations.filter(x=>x!==r&&x.regimen===r.regimen);
      return `${clinicalHeader(r)}<h2>${esc(r.regimen)}</h2>
        <div class="finding"><b>${esc(r.action)}</b><p>${esc(r.jurisdiction)} · <time datetime="${r.date}">${r.date}</time> ${cite(r.refs)}</p></div>
        ${textFields(r,{scope:'Scope of this action',biomarker:'Biomarker requirement'})}${caution(r)}
        ${cardLinks(history.map(x=>['authorizations/'+x.id,x.date+' · '+x.action+' · '+x.disease]))}
        ${regimenLinks(r)}${geneRoutes(r.gene,['trials'])}`;
    }
  });
}

const atomLabel=a=>`${a.residue} ${a.chain}${a.number} ${a.atom}`;
const layerColor={
  ligand:'#ffd16a',nucleotide:'#e4acff',metal:'#e9e1ac',protein:'#90e3d3',
  partner:'#96bdff',receptorTrace:'#6ed4ba',partnerTrace:'#8fb6ff',scfTrace:'#ffbe5a',scf:'#ffbe5a'
};
function structures(id,requested){
  const first=D.complexes.find(c=>c.pdb===id?.toUpperCase()||c.id===id)||D.complexes.find(c=>c.pdb==='6JXT');
  view.innerHTML=context('structures')+heading('Structures','Inspect an experimental model','Choose a Protein Data Bank entry and rotate the fitted coordinates. The dashed segment measures a distance in three dimensions.')+
    `<div class="model-choice">${select('structures-select','Structure',opts(D.complexes,r=>r.pdb,rowName.structures,first.pdb))}<p id="model-info"></p></div>
    <div id="model"></div>`;
  function load(c,position){
    const p=protein(c.gene),m=D.structures[c.pdb],d=byId(D.drugs,c.drugId);
    const kitAssembly=c.pdb==='2E9W';
    const chainLabels=Object.entries(m.chainNames).map(([ch,name])=>ch+' · '+name);
    const layers={receptorTrace:c.gene+' backbone',partnerTrace:'Partner backbone',protein:c.gene+' atoms',partner:'Partner atoms',ligand:'Ligand '+m.ligand,nucleotide:'Nucleotide '+m.nucleotide,metal:'Magnesium'};
    const groups=uniq(m.atoms.map(a=>a.group)).concat(chainLabels.length>1?['receptorTrace','partnerTrace']:['receptorTrace']);
    if(kitAssembly){
      Object.assign(layers,{receptorTrace:'KIT A backbone',partnerTrace:'KIT B backbone',protein:'KIT A atoms',
        partner:'KIT B atoms',scfTrace:'SCF C/D backbone',scf:'SCF C/D atoms'});
      groups.push('scfTrace','scf');
    }
    const describe=t=>atomLabel(m.atoms[t.a])+' ↔ '+atomLabel(m.atoms[t.b]);
    const referenceByAuthor=new Map(m.residues[m.chain].map(([author,,n])=>[author,n]));
    const positions=m.contacts.map(t=>[m.atoms[t.a],m.atoms[t.b]]
      .filter(a=>a.chain===m.chain&&a.group==='protein').map(a=>referenceByAuthor.get(a.number)));
    // Prefer the deposited insertion code called out in the HER2 teaching example.
    const opening=c.pdb==='1S78'?m.contacts.findIndex(t=>m.atoms[t.b].number==='99B'):0;
    const chosen=positions[opening][0]||m.residues[m.chain][0][2];
    $('#model-info').textContent=`${m.species} · ${m.method} · ${m.resolution} Å · ${c.state}`;
    document.title=c.pdb+' · '+c.label+' · RTK Atlas';
    $('#model').dataset.record=c.id;
    $('#model').innerHTML=`<div class="model-layout"><section>
      <div class="stage"><div><b>${c.pdb}</b> ${kitAssembly?`<span style="color:${layerColor.receptorTrace}">KIT A</span> / <span style="color:${layerColor.partnerTrace}">KIT partner B</span> / <span style="color:${layerColor.scfTrace}">Stem cell factor (SCF) C and D</span>`:esc(chainLabels.join(' / '))}</div>
        <canvas id="molecule" tabindex="0" role="img" aria-label="Rotatable ${esc(c.label)} structure, ${c.pdb}" aria-describedby="rotate-help contact-info site-info"></canvas>
        <div id="atom-name" role="status"></div></div>
      <div class="scene-buttons"><button class="plain" id="whole">Whole complex</button><button class="plain" id="focus">Contact</button>
        <label>Zoom<input id="zoom" type="range" min="25" max="300" value="100" step="5"></label>
        <button class="plain" id="reset-view">Reset</button></div>
      <p class="quiet" id="rotate-help">Drag or use arrow keys to rotate. Use + and − to zoom and Home to reset. Select an atom to identify it. The two contact atoms stay visible when their layers are hidden.</p>
      <fieldset class="layers"><legend>Model layers</legend>${Object.entries(layers).filter(([key])=>groups.includes(key)).map(([key,label])=>
        `<label><input type="checkbox" value="${key}" checked><i style="background:${layerColor[key]}"></i>${esc(label)}</label>`).join('')}</fieldset>
    </section>
    <aside class="plate inspector"><div class="meta">${geneLinks([c.gene])} · ${esc(c.variant)}</div>
      <h2>${esc(c.label)}</h2><p>${esc(c.teaching)}</p>
      ${select('contact','Contact · author numbering',opts(m.contacts,(_,i)=>i,describe,opening))}
      <div id="contact-info" role="status"></div>
      <form class="residue-form" id="site-form"><label class="field">${c.gene} reference position
        <input type="number" id="site-position" min="1" max="${p.length}" required value="${pos(position,p.length,chosen)}"></label>
        <button class="solid" id="site-focus">Locate</button></form>
      <div id="site-info" aria-live="polite"></div>
      ${evidence(c)}
      ${cardLinks([d&&['drugs/'+d.id,d.name+' profile'],['chapter/11','How to read a structure']])}
    </aside></div>
    <section class="model-notes"><h2>Construct and coverage</h2><div>
      ${textFields(c,{construct:'Construct',mapping:'Numbering',gaps:'Missing coordinates'})}
      <div>${caution(c)}<p class="quiet">${esc(m.notes)}</p>
        <p class="quiet"><a href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">Source mmCIF ↗</a> · <code>${c.pdb}</code><br>SHA-256 <code>${m.sha256}</code></p>
      </div></div></section>
    <details class="contact-table"><summary>Inspect all ${m.contacts.length} measured distances</summary>
      <div class="scrollbox" tabindex="0" role="region" aria-label="Selected atom distances">
        <table><thead><tr><th>First atom</th><th>Second atom</th><th>Å</th><th>Description</th></tr></thead>
        <tbody>${m.contacts.map((t,i)=>`<tr><td>${atomLabel(m.atoms[t.a])}</td><td>${atomLabel(m.atoms[t.b])}</td><td><button type="button" data-contact="${i}">${t.distance.toFixed(3)}</button></td><td>${esc(t.type)}</td></tr>`).join('')}</tbody></table>
      </div></details>`;
    const input=$('#site-position');
    const controller=drawCrystal(m);
    function locate(move,save){
      if(!input.validity.valid)return;
      const n=+input.value,res=modelResidue(c,n);
      const contact=$('#contact');
      if(move&&!positions[+contact.value].includes(n)){
        const match=positions.findIndex(set=>set.includes(n));
        if(match>=0)contact.value=match;
      }
      const separate=positions[+contact.value].includes(n)?'':' The displayed contact is separate from this reference position.';
      const message=res?`Modeled Cα · Author chain ${c.chain}, ${res[1]} ${res[0]}. The orange ring marks this position when visible.`:
        'No modeled Cα at this position. It is unresolved, omitted or outside this construct.';
      $('#site-info').innerHTML=`<b>${c.accession} · ${locus(p,n)}</b><p>${message}${separate}</p>
        ${link('receptors/'+c.gene+'/'+n,'View sequence and annotations')}`;
      controller.locate(res,move);
      if(save)replace('structures/'+c.pdb+'/'+n);
    }
    input.onchange=()=>locate(true,true);
    $('#site-form').onsubmit=e=>{e.preventDefault();locate(true,true);};
    $('#contact').addEventListener('change',()=>{
      const n=positions[+$('#contact').value][0];
      if(n)input.value=n;
      locate(false,true);
    });
    $$('.contact-table button').forEach(b=>b.onclick=()=>{
      $('#contact').value=b.dataset.contact;
      $('#contact').dispatchEvent(new Event('change'));
      $('#molecule').focus();
    });
    locate(Boolean(position),false);
    $('#structures-select').onchange=e=>{
      const next=D.complexes.find(x=>x.pdb===e.target.value);
      const n=next.gene===c.gene&&input.validity.valid?+input.value:null;
      replace('structures/'+next.pdb+(n?'/'+n:''));
      load(next,n);
    };
  }
  load(first,requested);
}
// Orthographic projection. All distances use the original three-dimensional coordinates.
function drawCrystal(model) {
  const canvas=$('#molecule'),ctx=canvas.getContext('2d');
  const {atoms,bonds,contacts,trace}=model;
  const kitAssembly=model.id==='2E9W';
  const scfChain=ch=>kitAssembly&&(ch==='C'||ch==='D');
  const atomLayers=atoms.map(a=>scfChain(a.chain)?'scf':a.group);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mean=points=>points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
  const atomsForPair=t=>[atoms[t.a].xyz,atoms[t.b].xyz];
  const context=Object.values(trace).flat().map(r=>r.slice(1));
  const small=atoms.filter(a=>['nucleotide','ligand','metal'].includes(a.group)).map(a=>a.xyz);
  // Face a broad plane of the ligand toward the reader. The two farthest
  // directions and their cross product determine the starting view only.
  function orientation(points){
    const middle=mean(points),vectors=points.map(pt=>sub(pt,middle));
    const longest=rows=>rows.reduce((a,b)=>Math.hypot(...a)>Math.hypot(...b)?a:b);
    const [a,b,c]=longest(vectors);
    const [x,y,z]=longest(vectors.map(([u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u]));
    return [Math.atan2(y,Math.hypot(x,z)),Math.atan2(-x,z)];
  }
  const contact=$('#contact'),zoom=$('#zoom');
  let origin,radius,alpha,beta,pair,marker,positions,start,visible,mode;
  function measure() {
    pair=contacts[+contact.value];
    $('#contact-info').innerHTML=`<strong>${pair.distance.toFixed(3)} Å</strong><b>${esc(pair.type)}</b>
      <small>${atomLabel(atoms[pair.a])} ↔ ${atomLabel(atoms[pair.b])}</small>`;
  }
  function frame(points,minimum) {
    origin=mean(points);
    radius=Math.max(minimum,...points.map(p=>Math.hypot(...sub(p,origin))*1.15));
    zoom.value=100;
  }
  function draw() {
    const w=canvas.clientWidth,ht=canvas.clientHeight,ratio=Math.min(window.devicePixelRatio||1,2);
    if(!w||!ht)return;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(ht*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(ht*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,ht);
    const scale=Math.min(w-24,ht-25)*Number(zoom.value)/(200*radius);
    const cosX=Math.cos(alpha),sinX=Math.sin(alpha),cosY=Math.cos(beta),sinY=Math.sin(beta);
    function point(v) {
      const [x,y,z]=sub(v,origin),depth=cosY*z-sinY*x;
      return {x:w/2+(cosY*x+sinY*z)*scale,y:ht/2+(cosX*y-sinX*depth)*scale,z:sinX*y+cosX*depth};
    }
    function line(a,b,color,width,opacity=1) {
      ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    const layers=new Set($$('.layers input:checked').map(el=>el.value));
    const selected=[pair.a,pair.b];
    positions=atoms.map(a=>point(a.xyz));
    visible=atomLayers.map((key,i)=>layers.has(key)||selected.includes(i));
    const shapes=[],unit=Math.min(20,Math.max(6,scale));
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [chain,coords] of Object.entries(trace)) {
      const key=chain===model.chain?'receptorTrace':scfChain(chain)?'scfTrace':'partnerTrace';
      if(!layers.has(key))continue;
      for(let i=1;i<coords.length;i++){
        const before=coords[i-1],after=coords[i];
        if((parseInt(after[0],10)-parseInt(before[0],10)>1)||Math.hypot(...sub(before.slice(1),after.slice(1)))>4.55) continue;
        const a=point(before.slice(1)),b=point(after.slice(1)),depth=(a.z+b.z)/2;
        const opacity=(mode==='whole'?.86:.21)*Math.max(.28,Math.min(1,.7+depth/55));
        shapes.push({depth,paint:()=>line(a,b,layerColor[key],mode==='whole'?3.6:3,opacity)});
      }
    }
    const pocket=a=>a.group==='protein'||a.group==='partner';
    for(const [i,j] of bonds) {
      if(!visible[i]||!visible[j])continue;
      const a=atoms[i],p=positions[i],q=positions[j],protein=pocket(a),width=unit*(protein?.125:.24);
      shapes.push({depth:(p.z+q.z)/2,paint(){
        line(p,q,'#0a221e',width+1.5,protein?.25:.8);
        line(p,q,layerColor[atomLayers[i]],width,protein?.7:1);
      }});
    }
    function dot(i,emphasized=false) {
      const a=atoms[i],p=positions[i];
      const r=Math.max(emphasized?4:1,unit*(a.group==='metal'?.49:pocket(a)?.18:.27));
      const color=({O:'#fa827c',N:'#92baff',S:'#fbe890',CL:'#ace367',F:'#bde487',BR:'#fa9665',P:'#ffac62'})[a.element.toUpperCase()]||layerColor[atomLayers[i]];
      const shade=ctx.createRadialGradient(p.x-.35*r,p.y-.4*r,0,p.x,p.y,r);
      shade.addColorStop(0,'#fffbea');shade.addColorStop(.42,color);shade.addColorStop(1,'#1c433c');
      ctx.globalAlpha=pocket(a)&&!emphasized?.78:1;
      ctx.fillStyle=shade;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
      if(emphasized)ring(p,r+2,'#fff6d2');
    }
    function ring(pt,r,color){
      ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=1.7;
      ctx.beginPath();ctx.arc(pt.x,pt.y,r,0,Math.PI*2);ctx.stroke();
    }
    atoms.forEach((a,i)=>{if(visible[i])shapes.push({depth:positions[i].z,paint:()=>dot(i)});});
    shapes.sort((a,b)=>a.depth-b.depth).forEach(o=>o.paint());
    const [a,b]=selected.map(i=>positions[i]);
    ctx.setLineDash([4,4]);line(a,b,'#fff5ca',2);ctx.setLineDash([]);
    ctx.font='600 12px system-ui,sans-serif';
    const inside=p=>p.x>0&&p.x<w&&p.y>0&&p.y<ht;
    function label(pt,text,left,y,bg) {
      const size=ctx.measureText(text).width+14,x=left?9:w-size-9;
      line(pt,{x:left?x+size:x,y},bg,1,.8);
      ctx.globalAlpha=1;ctx.fillStyle=bg;ctx.fillRect(x,y-11,size,22);
      ctx.fillStyle='#12362f';ctx.fillText(text,x+7,y+4);
    }
    selected.forEach((i,k)=>{
      const p=positions[i];
      if(!inside(p))return;
      const left=k===0?a.x<b.x:a.x>=b.x;
      label(p,atomLabel(atoms[i]),left,k===0 ? 26 : ht-26,'#fff3d2');
      dot(i,true);
    });
    if(marker){
      const p=point(marker.xyz);
      if(inside(p)){
        ring(p,7,'#ff9a73');
        if(mode==='residue')label(p,marker.text,false,Math.round(ht*.73),'#ffc3a3');
      }
    }
  }
  function reset() {
    [alpha,beta]=small.length?orientation(small):[-.36,-.82];mode='site';
    $$('.layers input').forEach(el=>el.checked=true);
    $('#atom-name').textContent='Select an atom to identify it';
    measure();
    if(small.length)frame(small.concat(atomsForPair(pair)),9);
    else frame(atomsForPair(pair),8);
    draw();
  }
  function rotate(dx,dy){beta+=dx*.009;alpha-=dy*.009;draw();}
  function adjust(amount){zoom.value=+zoom.value+amount;draw();}
  function centerPair(){
    measure();mode='pair';origin=mean(atomsForPair(pair));radius=Math.max(5,pair.distance+1);zoom.value=100;draw();
  }
  $('#whole').onclick=()=>{
    mode='whole';
    // Look from the side at the ligand dimer and both membrane-proximal arms.
    if(kitAssembly){beta=-2.3135;alpha=-1.5805;}
    frame(context,20);
    $$('.layers input').filter(el=>el.value.endsWith('Trace')).forEach(el=>el.checked=true);
    draw();
  };
  $('#focus').onclick=contact.onchange=centerPair;
  zoom.oninput=draw;
  $('#reset-view').onclick=reset;
  $$('.layers input').forEach(el=>el.onchange=draw);
  canvas.onkeydown=e=>{
    const actions={ArrowUp:()=>rotate(0,-20),ArrowDown:()=>rotate(0,20),ArrowLeft:()=>rotate(-20,0),ArrowRight:()=>rotate(20,0),'+':()=>adjust(10),'=':()=>adjust(10),'-':()=>adjust(-10),Home:reset};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,dist:0};
  };
  canvas.onpointermove=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    rotate(dx,dy);
    start={x:e.clientX,y:e.clientY,dist:start.dist+Math.hypot(dx,dy)};
  };
  canvas.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    if(start.dist<5){
      const bounds=canvas.getBoundingClientRect();
      const distances=positions.map((p,i)=>visible[i]?Math.hypot(e.clientX-bounds.left-p.x,e.clientY-bounds.top-p.y):Infinity);
      const min=Math.min(...distances);
      $('#atom-name').textContent=min>18?'Select an atom to identify it':atomLabel(atoms[distances.indexOf(min)]);
    }
    start=null;
  };
  canvas.onlostpointercapture=()=>{start=null;};
  resizeView=draw;
  reset();
  return {locate(residue,focus){
    measure();
    const row=residue&&trace[model.chain].find(r=>r[0]===residue[0]);
    marker=row?{xyz:row.slice(1),text:`${residue[1]} ${model.chain}${residue[0]} Cα`}:null;
    if(focus&&marker){
      mode='residue';origin=marker.xyz;radius=10;zoom.value=100;
      $('.layers [value="receptorTrace"]').checked=true;
      $('#atom-name').textContent=marker.text;
    }else if(focus||!marker)$('#atom-name').textContent=marker?'Select an atom to identify it':'No modeled Cα at the selected position';
    draw();
  }};
}

const learning=learningTools({D,view,heading,cite,esc,link,opts,select,href,replace});
const routes={
  home:state=>renderOpening(view,cite,state,learning.home()),kit:state=>renderKIT(view,cite,state),
  paths:learning.paths,lab:learning.lab,
  chapters,chapter,families,receptors,pathways,experiments,alterations,
  assays,pairs,structures,drugs,resistance,trials,cases,authorizations,sources,downloads
};
function render(move=true){
  if(overlay.open)overlay.close();
  const [key,...params]=location.hash.slice(1).split('/');
  const page=Object.hasOwn(routes,key)?key:'home';
  resizeView=null;
  document.title=(titles[page]||'Receptor tyrosine kinases')+' · RTK Atlas';
  $('#primary').innerHTML=mainLinks.map(k=>href(k,titles[k])).join('');
  const active=$('#primary a[href="#'+(page==='chapter'?'chapters':page==='lab'?'paths':page)+'"]');
  if(active)active.setAttribute('aria-current','page');
  const anchor=routes[page](...params);
  if(anchor)anchor.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
  if(move)focus(anchor||view);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.cite)showSource(b);
  if(b?.dataset.enlarge)enlarge(b);
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(overlay.open)overlay.close();
  if(a.hash==='#view'){
    e.preventDefault();
    view.focus();
  }else if(a.hash===location.hash){
    e.preventDefault();
    render();
  }
});
$('#find').onclick=finder;
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||overlay.open||e.target.matches('input,textarea,select'))return;
  e.preventDefault();
  finder();
});
window.addEventListener('hashchange',()=>render());
window.addEventListener('resize',()=>resizeView?.());
render(false);
})();
