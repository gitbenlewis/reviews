(() => {
'use strict';
const $=(sel,node=document)=>node.querySelector(sel);
const $$=(sel,node=document)=>Array.from(node.querySelectorAll(sel));
const view=$('#view'),overlay=$('#overlay');
const byId=(rows,id)=>rows.find(r=>r.id===id);
const pad=n=>String(n).padStart(2,'0');
const unique=rows=>[...new Set(rows)];
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const go=(path,label,cls='')=>`<a href="#${esc(path)}" class="${cls}">${esc(label)}</a>`;
const arrow=(path,label)=>go(path,label,'arrow');
const links=rows=>`<div class="more-links">${rows.filter(Boolean).map(([path,label])=>arrow(path,label)).join('')}</div>`;
const fields=(row,labels)=>`<dl class="record-facts">${Object.entries(labels).filter(([k])=>row[k]).map(([k,name])=>
  `<div><dt>${esc(name)}</dt><dd>${esc(row[k])}</dd></div>`).join('')}</dl>`;
const limit=row=>`<aside class="constraint"><b>What remains uncertain</b><p>${esc(row.limitation)}</p></aside>`;
const norm=v=>String(v).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const match=(haystack,q)=>q.trim().split(/\s+/).every(term=>haystack.includes(norm(term)));
// WebKit can throttle history writes during rapid filtering. Keep the result
// interactive and retry only the latest address while still on that page.
let pendingAddress;
function replace(path,retry=true){
  clearTimeout(pendingAddress);
  const hash='#'+path;
  if(location.hash===hash)return;
  try{history.replaceState(null,'',hash);}
  catch(error){
    if(error.name!=='SecurityError')throw error;
    if(retry)pendingAddress=setTimeout(()=>replace(path,false),10100);
  }
}
const focus=node=>node.focus({preventScroll:true});
const options=(rows,key,label,selected)=>rows.map((r,i)=>`<option value="${esc(key(r,i))}"${key(r,i)===selected?' selected':''}>${esc(label(r,i))}</option>`).join('');
const picker=(id,label,choices)=>`<label class="control">${esc(label)}<select id="${id}">${choices}</select></label>`;
const choose=(rows,label,selected)=>options(rows,r=>r.id,label,selected);
const search=(id,label,text)=>`<label class="control">${esc(label)}<input type="search" id="${id}" placeholder="${esc(text)}" autocomplete="off"></label>`;
const sourcesById=new Map(D.sources.map((s,i)=>[s.id,{...s,number:i+1}]));
const sourceNumber=q=>q.trim().match(/^(?:source\s*|#)(\d+)$/i)?.[1];
const labs=window.CrcLabs.items;
const titles={
  home:'Home',chapters:'Chapters',sites:'Anatomy',specimens:'Pathology',assays:'Tests and stains',
  subtypes:'Tumor types',variants:'Variants',pathways:'Pathways',trials:'Trials',drugs:'Therapies',
  actions:'Regulatory actions',cases:'Cases',labs:'Labs',sources:'Sources',downloads:'Downloads'
};
const groups=[
  ['Start here',['home','chapters','cases','labs']],
  ['Tissue and diagnosis',['sites','specimens','assays']],
  ['Molecular biology',['subtypes','variants','pathways']],
  ['Clinical evidence',['trials','drugs','actions']],
  ['Reference',['sources','downloads']]
];
const main=['chapters','sites','cases','labs','trials','sources','downloads'];
const chapterKeys={
  sites:[1,4,5,6,19,25,31,33],specimens:[1,4,5,6,11,13],assays:[2,3,11,12,13,14,15,16,18,22,23,29,33,35],
  subtypes:[4,5,7,8,11,16],variants:[7,8,9,10,11,12,14,17,24,33,34,35],pathways:[4,7,8,9,10,11,12,16,17,33,34,35],
  trials:[18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36],drugs:[9,17,20,21,24,26,27,29,32,33,34,35,36],
  actions:[21,24,29,32,33,34,35,36],cases:[2,3,5,6,9,11,12,13,17,18,21,23,25,28,29,31,33,34],
  downloads:[2,15,16,18,29],
  'labs/screening':[2,3],'labs/diagnostics':[4,5,6,11,12,13,14],'labs/signaling':[7,9,10,17,33,34],
  'labs/structures':[7,9,17,33,34],'labs/cohorts':[8,14,15,16,17,33],'labs/mixture':[15,16],
  'labs/pelvis':[1,6,25,26,27,28],'labs/response':[18,28,29,30],'labs/blood':[17,18,22,23,33],
  'labs/trials':[18,19,20,21,22,23,24,26,27,28,29,31,32,33,34,35,36]
};
const toolName=key=>titles[key]||byId(labs,key.split('/')[1]).name;
const recordTitle={
  sites:r=>r.name,assays:r=>r.name,specimens:r=>r.name,subtypes:r=>r.name,
  variants:r=>r.gene+' · '+r.alteration,pathways:r=>r.name,drugs:r=>r.name,trials:r=>r.study,
  actions:r=>r.regimen+' · '+r.date,cases:r=>r.name,sources:r=>'Source '+sourcesById.get(r.id).number+' · '+r.author+' · '+r.year+' · '+r.title
};
const rowHint={
  assays:r=>r.material,subtypes:r=>r.gene,trials:r=>r.setting,drugs:r=>r.target,actions:r=>r.jurisdiction,sources:r=>r.id
};
const routeFor=(key,r)=>key+'/'+r.id;
const heading=(category,title,subtitle='')=>`<header class="page-heading"><div class="eyebrow">${esc(category)}</div>
  <h1>${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</header>`;
function sectionNav(page,lab){
  const [name,peers]=groups.find(([,items])=>items.includes(page));
  const chapters=chapterKeys[lab?'labs/'+lab:page]||[];
  const route=page==='labs'?['labs']:peers;
  const picked=lab?'labs/'+lab:page;
  const reading=chapters.length>4?
    picker('related-chapters','Read','<option value="">Related chapters</option>'+options(chapters,n=>n,n=>pad(n)+' · '+D.chapters[n-1].title)):
    chapters.map(n=>`<a href="#chapter/${n}" title="${esc(D.chapters[n-1].title)}">Ch. ${n}</a>`).join('');
  return `<div class="section-nav"><nav aria-label="${name}">${route.map(k=>k===picked?`<span aria-current="page">${esc(toolName(k))}</span>`:go(k,toolName(k))).join('')}${lab?picker('lab-select','Switch lab',choose(labs,r=>r.name,lab)):''}</nav>
    ${reading?`<div>${reading}</div>`:''}</div>`;
}
view.addEventListener('change',e=>{
  if(e.target.id==='related-chapters'&&e.target.value)location.hash='chapter/'+e.target.value;
});
function cite(ids){
  return `<span class="cites">${unique(ids).map(id=>{
    const s=sourcesById.get(id);
    return `<button type="button" data-cite="${esc(id)}" aria-label="Source ${s.number}, ${esc(id)}. ${esc(s.author)} ${s.year}" aria-haspopup="dialog" title="${esc(s.title)}">${s.number}</button>`;
  }).join('')}</span>`;
}
const refsLine=r=>`<div class="source-line">Sources ${cite(r.refs)}</div>`;
function dialog(kind,title,body,opener){
  focus(opener);
  overlay.className=kind;
  $('#overlay-title').textContent=title;
  $('#dialog-body').innerHTML=body;
  overlay.showModal();
  overlay.scrollTop=0;
  focus(kind==='finder'?$('#find-q'):$('#close'));
}
$('#close').onclick=()=>overlay.close();
overlay.addEventListener('click',e=>{
  if(e.target!==overlay)return;
  const rect=overlay.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)overlay.close();
});
$('#menu').onclick=e=>dialog('menu','Explore CRC Atlas',
  `<nav aria-label="Atlas tools">${groups.map(([name,keys])=>`<div><h3>${name}</h3>${keys.map(k=>arrow(k,titles[k])).join('')}</div>`).join('')}</nav>`,e.currentTarget);
function sourceDetails(s){
  return `<div class="source-record">
    <p class="source-no">Source ${s.number} · <code>${esc(s.id)}</code> · ${esc(s.kind)}</p>
    <h2>${esc(s.title)}</h2><p>${esc(s.author)} · ${esc(s.year)}</p><p>${esc(s.locator)}</p>
    <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a>
  </div>`;
}
function showSource(button){
  const s=sourcesById.get(button.dataset.cite);
  dialog('reference','Evidence record',sourceDetails(s)+links([['sources/'+s.id,'Find this source in the review']]),button);
}

const answers=new Map();
function questionMarkup(q,i=0){
  return `<fieldset class="quiz"><legend>${i+1}. ${esc(q.question)}</legend>
    ${q.choices.map((text,j)=>`<button type="button" data-choice="${j}" aria-pressed="false"><b>${String.fromCharCode(65+j)}</b>${esc(text)}</button>`).join('')}
    <div class="feedback" role="status"></div></fieldset>`;
}
function wireQuestions(key,quizzes){
  $$('.quiz',view).forEach((box,i)=>{
    const q=quizzes[i],id=key+'-'+i;
    function answer(choice){
      answers.set(id,choice);
      $$('[data-choice]',box).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.choice===choice)));
      const note=$('.feedback',box),correct=choice===q.correct;
      note.classList.toggle('correct',correct);
      note.innerHTML=`<b>${correct?'Correct.':'Review option '+String.fromCharCode(65+q.correct)+'.'}</b> ${esc(q.explanation)} ${cite(q.refs)}`;
    }
    $$('[data-choice]',box).forEach(b=>b.onclick=()=>answer(+b.dataset.choice));
    if(answers.has(id))answer(answers.get(id));
  });
}
const toolsFor=n=>Object.keys(chapterKeys).filter(k=>chapterKeys[k].includes(n));
const values=obj=>obj&&typeof obj==='object'?Object.values(obj).map(values).join(' '):String(obj??'');
const parts=[
  [1,6,'Anatomy and diagnosis'],[7,12,'How tumors arise'],[13,18,'Tests and study populations'],
  [19,24,'Localized colon cancer'],[25,30,'Rectal cancer'],[31,36,'Advanced disease']
];
function chapters(part){
  view.innerHTML=heading('Reading guide',D.chapters.length+' chapters','Follow the review in order or choose a question. Test your understanding at the end of each chapter.')+
    `<div class="library"><div>${search('chapters-q','Search chapters','Find a topic')}<p class="quiet" role="status" id="chapter-count"></p>
      <nav aria-label="Jump to chapter group" id="chapter-groups"></nav></div><div id="reading-list"></div></div>`;
  const input=$('#chapters-q'),text=D.chapters.map(c=>norm(values(c)));
  function filter(){
    const rows=D.chapters.filter((c,i)=>match(text[i],input.value));
    $('#chapter-count').textContent=rows.length+' of '+D.chapters.length+' chapters';
    const sections=parts.map(([lo,hi,title],i)=>({i,title,group:rows.filter(c=>c.number>=lo&&c.number<=hi)})).filter(s=>s.group.length);
    $('#chapter-groups').innerHTML=sections.map(s=>`<button type="button" data-part="${s.i}">${esc(s.title)}</button>`).join('');
    $('#reading-list').innerHTML=sections.map(({i,title,group})=>`<section data-group="${i}" tabindex="-1"><h2><span class="smallcap">Part ${i+1}</span>${esc(title)}</h2>
      ${group.map(c=>`<a class="chapter-row" href="#chapter/${c.number}"><span>${pad(c.number)}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.question)}</p></div><b aria-hidden="true">→</b></a>`).join('')}</section>`).join('')||'<p>No matching chapters. Try a shorter term.</p>';
  }
  $('#chapter-groups').onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const section=$('[data-group="'+button.dataset.part+'"]');
    replace('chapters/part-'+(+button.dataset.part+1));
    section.scrollIntoView();
    focus(section);
  };
  input.oninput=()=>{
    filter();
    if(location.hash.includes('/part-'))replace('chapters');
  };
  filter();
  return $$('[data-group]').find(el=>part==='part-'+(+el.dataset.group+1));
}
function chapter(number,anchor){
  const c=D.chapters.find(c=>c.number===+number);
  if(!c)return chapters();
  const prev=D.chapters[c.number-2],next=D.chapters[c.number],path='chapter/'+c.number,tools=toolsFor(c.number);
  const related=tools.map(key=>[key,toolName(key)]);
  const part=parts.find(([lo,hi])=>c.number>=lo&&c.number<=hi);
  const reviews=$$('.other-atlases [data-chapters~="'+c.number+'"]').map(a=>a.outerHTML).join('');
  const outline=c.sections.map((s,i)=>go(path+'/'+(i+1),s.title)).join('')+go(path+'/check','Check your understanding');
  document.title=c.title+' · CRC Atlas';
  view.innerHTML=`<div class="reader-nav">
    ${go('chapters','← All chapters')}
    ${picker('chapter-select','Go to chapter',options(D.chapters,r=>r.number,r=>pad(r.number)+' · '+r.title,c.number))}
    </div>
    <div class="reader">
      <aside><div><h2>In this chapter</h2>
        <nav aria-label="Chapter outline">${outline}</nav>
        <h2>Explore the evidence</h2>${links(related)}</div></aside>
      <article>${heading(part[2]+' · Chapter '+pad(c.number)+' / '+D.chapters.length,c.title,c.question)}
        <details class="mobile-outline"><summary>In this chapter</summary><nav aria-label="Chapter outline">${outline}</nav>${links(related)}</details>
        ${c.sections.map((s,i)=>`<section tabindex="-1" data-section="${i+1}">
          <h2>${esc(s.title)}</h2><p>${esc(s.text)} ${cite(s.refs)}</p></section>${i===1?window.CrcAnatomy.readingPlate(c.number):''}`).join('')}
        <div class="takeaway"><b class="smallcap">Takeaway</b><p>${esc(c.takeaway)}</p>${links(related)}</div>
        ${reviews?`<div class="more-links reviews"><span class="smallcap">Further reading · Online</span>${reviews}</div>`:''}
        <section tabindex="-1" data-section="check">
          <h2>Check your understanding</h2>${c.quizzes.map(questionMarkup).join('')}
        </section>
        <nav class="steps" aria-label="Chapter navigation">
          ${prev?go('chapter/'+prev.number,'← '+prev.title):go('chapters','All chapters')}
          ${next?arrow('chapter/'+next.number,next.title):arrow('cases','Walk through the cases')}
        </nav>
      </article>
    </div>`;
  $('#chapter-select').onchange=e=>{location.hash='chapter/'+e.target.value;};
  wireQuestions(path,c.quizzes);
  return $$('[data-section]').find(el=>el.dataset.section===anchor);
}

// The native selector and the pointer list share the same selection and filter.
// A changed selection is linkable without putting every key press in history.
function browse({route,id,title,intro,filters=[],article,hint}){
  const rows=D[route],label=recordTitle[route];
  const text=new Map(rows.map((r,i)=>[r,norm((route==='sources'?'Source '+(i+1)+' ':'')+values(r))]));
  view.innerHTML=sectionNav(route)+heading(titles[route],title,intro)+
    `<div class="filters" id="${route}-filters">
      ${search(route+'-q','Search',hint)}
      ${filters.map(([k,name])=>{
        const opts=unique(rows.map(r=>r[k]));
        if(k!=='setting')opts.sort((a,b)=>String(a).localeCompare(String(b),'en',{numeric:true}));
        return picker(route+'-'+k,name,'<option value="">All</option>'+options(opts,v=>v,v=>v));
      }).join('')}
      <button type="button" class="plain-button" data-clear>Clear</button>
    </div>
    <div class="browser">
      <div class="records"><p role="status" class="quiet" id="match-count"></p>
        ${picker(route+'-select','Selected record','')}
        <div id="record-list"></div>
      </div>
      <article id="record" aria-labelledby="record-title"></article>
    </div>`;
  const input=$('#'+route+'-q'),select=$('#'+route+'-select'),list=$('#record-list'),body=$('#record');
  let current=byId(rows,id)||rows[0];
  function show(r,save){
    current=r;
    select.value=r?r.id:'';
    for(const b of $$('[data-row]',list))b.setAttribute('aria-current',String(b.dataset.row===select.value));
    const active=$('[aria-current=true]',list);
    if(active&&(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight))list.scrollTop=active.offsetTop;
    if(save)replace(r?routeFor(route,r):route);
    body.dataset.record=r?r.id:'';
    if(!r){
      body.innerHTML='<p class="empty" id="record-title">No matching records. Try fewer filters or a different term.</p>';
      return;
    }
    document.title=label(r)+' · CRC Atlas';
    body.innerHTML=article(r);
    $('h2',body).id='record-title';
  }
  function filter(save){
    const selected=filters.map(([k])=>[k,$('#'+route+'-'+k).value]).filter(([,v])=>v);
    const number=route==='sources'&&sourceNumber(input.value);
    const found=rows.filter(r=>selected.every(([k,v])=>String(r[k])===v)&&
      (number?sourcesById.get(r.id).number===+number:match(text.get(r),input.value)));
    $('#match-count').textContent=found.length+' of '+rows.length+' records';
    select.disabled=!found.length;
    select.innerHTML=choose(found,label);
    list.innerHTML=found.map(r=>`<button type="button" tabindex="-1" data-row="${esc(r.id)}"><b>${esc(label(r))}</b><span>${esc(rowHint[route]?.(r)||'')}</span></button>`).join('');
    show(found.includes(current)?current:found[0],save);
  }
  list.onclick=e=>{
    const b=e.target.closest('[data-row]');
    if(b)show(byId(rows,b.dataset.row),true);
  };
  select.onchange=()=>show(byId(rows,select.value),true);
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
  for(const [key,title] of Object.entries(titles)){
    add(key,'Atlas',title,key==='home'?'colorectal cancer CRC adenocarcinoma':key==='sites'?'colon rectum bowel wall':'');
  }
  for(const [site,title,trial] of [['colon','Resected colon tumor','c-atomic'],['rectum','Rectal tumor in place','c-azur-icr']]){
    const record=byId(D.cases,'e-'+site);
    add('home/'+site,'Opening case',title,'dMMR '+record.name,['b-anatomy',...record.refs]);
    add('home/'+site+'/stains','Repair stains',title+' · MLH1 and PMS2','dMMR MSH2 MSH6 controls Lynch syndrome',byId(D.assays,'b-mmr-ihc').refs);
    add('home/'+site+'/endpoint','Outcome',title+' · '+byId(D.trials,trial).study,site==='colon'?'disease-free survival':'clinical complete response',byId(D.trials,trial).refs);
  }
  for(const c of D.chapters){
    const path='chapter/'+c.number,label='Chapter '+c.number;
    add(path,label,c.title,c.question+' '+c.takeaway);
    c.sections.forEach((s,i)=>add(path+'/'+(i+1),label,s.title,s.text,s.refs));
    add(path+'/check',label,c.title+' · Knowledge check',c.quizzes.map(q=>q.question).join(' '),c.quizzes.flatMap(q=>q.refs));
  }
  for(const [key,title] of Object.entries(recordTitle)){
    for(const r of D[key])add(routeFor(key,r),titles[key],title(r),values(r),r.refs);
  }
  for(const m of D.structures){
    add('labs/structures/'+m.pdb,'Structure',[m.pdb,m.gene,m.name].join(' · '),
      values(['PDB',m.partner,m.subject,m.chain,m.highlights,m.overview,m.limitation]),m.refs);
  }
  for(const r of D.cohorts)add('labs/cohorts/'+r.id,'Cohort',r.name,values(r),r.refs);
  for(const r of D.trialReads)add('labs/trials/'+r.first+'/'+r.second+'/open','Worked comparison',r.question,
    [byId(D.trials,r.first).study,byId(D.trials,r.second).study,r.answer].join(' '),r.refs);
  for(const r of D.exercises)add('downloads/'+r.id,'Exercise',r.name,values(r)+' Python R Rust PyO3 Cargo Python + Rust',r.refs);
  for(const item of labs)add('labs/'+item.id,'Lab',item.name,item.summary,item.refs);
  return catalog;
}
function results(rows){
  return rows.map(r=>`<a href="#${esc(r.path)}"><span>${esc(r.category)}</span>${esc(r.title)}</a>`).join('');
}
function finder(){
  dialog('finder','Find in atlas',search('find-q','Search chapters, records and sources','Gene, study, source ID or #number')+
    '<p id="find-count" role="status" class="quiet"></p><div id="find-results" class="results"></div><button type="button" class="plain-button" id="find-more">More results</button>',$('#find'));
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
    const term=norm(q);
    const score=r=>norm(r.path.split('/').at(-1))===term?4:r.heading===term?3:match(r.heading,q)?2:0;
    const number=sourceNumber(q);
    if(number)rows=indexRecords().filter(r=>r.path==='sources/'+D.sources[+number-1]?.id);
    else rows=q?indexRecords().filter(r=>match(r.body,q)).sort((a,b)=>score(b)-score(a)):indexRecords().filter(r=>r.category==='Atlas');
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
  browse({route:'sources',id,title:'Trace a finding to its source',
    intro:'Find the relevant figure, table or passage. The citations and links back into the review work offline. Opening an original source requires a connection.',
    filters:[['kind','Source type'],['year','Year']],hint:'Number, author, title or ID',
    article:r=>{
      const related=indexRecords().filter(item=>item.refs.includes(r.id));
      return sourceDetails(sourcesById.get(r.id))+
        `<h3>Used in the atlas</h3><div class="results">${results(related)||'<p>See the accompanying evidence files.</p>'}</div>`;
    }
  });
}
const exerciseLabs={
  'e-ex-screening':[['labs/screening','Change the screening assumptions']],
  'e-ex-overlap':[['labs/cohorts/g-tcga-coad/rna/maf','Inspect the assay overlap']],
  'e-ex-selection':[['labs/cohorts/g-msk/g-msk-all/TCF7L2/any','Check who entered the study']],
  'e-ex-mixture':[['labs/mixture','Change the cell mixture']],
  'e-ex-blood':[['labs/blood','Follow the serial blood tests']],
  'e-ex-response':[['labs/response','Examine the response assessments']]
};
function downloads(id){
  const files=D.downloads;
  function downloadLinks(rows){
    return rows.map(f=>`<a href="${esc(f.uri)}" download="${esc(f.name)}"><strong>${esc(f.label)}</strong><span>${esc(f.name)}</span></a>`).join('');
  }
  view.innerHTML=sectionNav('downloads')+heading('Reference','Downloads and scope','The files below are embedded in this atlas. Save a copy to read, print or check a calculation offline.')+
    `<div class="download-grid">
      <div><h2>Guide and archives</h2><p class="exercise-note">The exercise archive contains programs for Python, R, Rust and Python + Rust, the input tables and instructions for reproducing the examples.</p>
        <div class="files">${downloadLinks(files.filter(f=>!f.name.endsWith('.csv')))}</div>
        <h2>Data exercises</h2>
        <div class="exercises">${D.exercises.map((r,i)=>`<details data-exercise="${esc(r.id)}" ${r.id===id?'open':''}>
          <summary>${i+1}. ${esc(r.name)}</summary>
          <p>${esc(r.question)}</p>${fields(r,{method:'Method',interpretation:'Interpretation'})}
          ${refsLine(r)}${links(exerciseLabs[r.id]||[])}
          <example-code exercise="${esc(r.id)}"></example-code>
        </details>`).join('')}</div>
        <h2>Individual tables</h2><div class="files">${downloadLinks(files.filter(f=>f.name.endsWith('.csv')))}</div>
      </div>
      <aside>
        <b class="smallcap">Evidence through 28 December 2026</b>
        <h2>How to use this review</h2>
        <p>This educational review focuses on adenocarcinoma of the adult colon and rectum. The teaching cases and diagnostic specimens are fictional. The atlas cannot determine a diagnosis or recommend care for an individual.</p>
        <p>Check the date, setting and study population before interpreting a result. A planned endpoint, an exploratory analysis and a regulatory decision answer different questions. Regulatory scope is specific to the date and jurisdiction shown.</p>
        <p>Use a source ID to match a passage to the accompanying evidence table. The review date and a study’s data cutoff can differ.</p>
        <p>Screening and regulatory records use a United States context. Studies may include participants from other countries. Open an original reference online to check the full report.</p>
        ${links([['sources','Browse sources'],['labs/cohorts','Explore the study populations']])}
      </aside></div>`;
  // A queued toggle from the initial open attribute can outlive a hash change.
  // Reflect only a user action, immediately before its native toggle.
  for(const node of $$('[data-exercise]'))$('summary',node).onclick=()=>{
    const route='downloads/'+node.dataset.exercise;
    if(!node.open)replace(route);
    else if(location.hash==='#'+route)replace('downloads');
  };
  return $('.exercises [open] summary');
}
function labPage(id){
  const item=byId(labs,id);
  if(!item){
    view.innerHTML=sectionNav('labs')+heading('Interactive figures','Labs','Choose an experiment or a worked example. The chapter links give the background for each exercise.')+
      `<div class="lab-directory">${labs.map((lab,i)=>`<section><div class="smallcap">Lab ${pad(i+1)}</div>
        <h2>${arrow('labs/'+lab.id,lab.name)}</h2><p>${esc(lab.summary)}</p>
        ${links(chapterKeys['labs/'+lab.id].map(n=>['chapter/'+n,'Ch. '+n]))}</section>`).join('')}</div>`;
    return;
  }
  document.title=item.name+' · CRC Atlas';
  view.innerHTML=sectionNav('labs',item.id)+heading('Interactive lab',item.name,item.summary)+'<div id="lab"></div>';
  $('#lab-select').onchange=e=>{location.hash='labs/'+e.target.value;};
  window.CrcLabs.render(item.id,$('#lab'),{esc,cite,replace});
}
const caseLinks={
  'e-screen':[['chapter/2','Screening and symptoms'],['assays/b-colonoscopy','What can colonoscopy show?'],['labs/screening','Try a different screening population']],
  'e-young':[['chapter/3','Early onset and family history'],['chapter/2','Screening and symptoms']],
  'e-family':[['chapter/12','Inherited susceptibility'],['chapter/13','Read the repair stains'],['labs/diagnostics/b-specimen-mlh1','Examine the controls'],['assays/b-mlh1-methylation','Review methylation testing']],
  'e-polyp':[['chapter/5','Invasion and histology'],['chapter/6','Read the stage'],['labs/diagnostics','Interpret a specimen']],
  'e-colon':[['chapter/21','After colon surgery'],['labs/trials/c-atomic/c-azur-icr','Compare two study endpoints'],['cases/e-rectum','A rectal primary still in place']],
  'e-rectum':[['chapter/25','Pelvic MRI'],['chapter/29','Rectal response studies'],['labs/response','Compare independent and investigator review'],['cases/e-colon','A resected colon primary']],
  'e-blood':[['chapter/18','When does follow-up start?'],['assays/b-plasma','Read the plasma assay'],['labs/blood','Read serial blood tests']],
  'e-liver':[['chapter/31','Metastatic sites and surgery'],['trials','Review study populations']],
  'e-side':[['chapter/33','Tumor side and EGFR'],['assays/b-ras-panel','Check the RAS panel'],['labs/cohorts','Check the study population']],
  'e-braf':[['chapter/34','BRAF and KRAS'],['variants/b-braf-v600e','Locate BRAF V600E'],['labs/signaling','Trace the pathway']],
  'e-kras':[['variants/b-kras-g12c','Locate KRAS G12C'],['actions','Check regulatory scope'],['chapter/34','Targeted combinations']],
  'e-escape':[['chapter/17','Evolution during treatment'],['variants/b-egfr-s492r','Review EGFR numbering'],['labs/structures/5SX5/468','Locate Arg468 with panitumumab']]
};
function cases(id,step){
  const row=byId(D.cases,id);
  if(!row){
    view.innerHTML=sectionNav('cases')+heading('Fictional cases','Follow the evidence over time','Each case reveals one observation at a time. Consider what it supports, then compare your interpretation with the evidence.')+
      `<div class="case-directory">${D.cases.map((r,i)=>`<a href="#cases/${esc(r.id)}">
        <span class="smallcap">Case ${pad(i+1)} · ${r.stages.length} stages</span>
        <h2>${esc(r.name)} <span aria-hidden="true">→</span></h2><p>${esc(r.question)}</p></a>`).join('')}</div>`;
    return;
  }
  document.title=row.name+' · CRC Atlas';
  const n=D.cases.indexOf(row)+1,stages=row.stages,path='cases/'+row.id;
  const start=Number.isInteger(+step)&&+step>=1&&+step<=stages.length?+step-1:0;
  view.innerHTML=sectionNav('cases')+
    `<div class="reader-nav">${go('cases','← All cases')}${picker('case-select','Fictional case',choose(D.cases,r=>r.name,row.id))}</div>
      ${heading('Fictional case '+pad(n),row.name,row.question)}
      <div class="case-page"><div class="case-line" role="group" aria-label="Case stages">
        ${stages.map((s,i)=>`<button type="button" data-stage="${i+1}"><span>${i+1}</span>${esc(s.time)}</button>`).join('')}
      </div>
      <article id="case-stage" aria-live="polite" tabindex="-1"></article></div>`;
  $('#case-select').onchange=e=>{location.hash='cases/'+e.target.value;};
  const panel=$('#case-stage');
  function show(i,save){
    const stage=stages[i],last=i===stages.length-1;
    $$('[data-stage]').forEach(b=>b.setAttribute('aria-current',+b.dataset.stage===i+1?'step':'false'));
    panel.innerHTML=`<div class="smallcap">Fictional case · Stage ${i+1} of ${stages.length}</div><h2>${esc(stage.time)}</h2>
      <p>${esc(stage.observation)}</p>
      <details class="reveal"><summary>Reveal interpretation</summary><p>${esc(stage.interpretation)}</p>
        ${last?`<h3>Case conclusion</h3><p>${esc(row.conclusion)}</p>${limit(row)}${links(caseLinks[row.id]||[])}`:''}</details>
      ${refsLine(row)}
      <div class="steps">
        ${i?'<button type="button" data-back class="plain-button">← Previous stage</button>':''}
        ${last?'<button type="button" data-reset class="plain-button">Start again</button>':'<button type="button" data-next class="primary-button">Next stage →</button>'}
      </div>
      ${last?links([['cases','Case directory'],D.cases[n]&&['cases/'+D.cases[n].id,'Next case']]):''}`;
    if(save){
      replace(path+'/'+(i+1));
      if(panel.getBoundingClientRect().top<0||panel.getBoundingClientRect().top>innerHeight*.6)panel.scrollIntoView();
      focus(panel);
    }
  }
  $('.case-page').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const i=+$('[aria-current=step]').dataset.stage-1;
    if(b.hasAttribute('data-next'))show(i+1,true);
    else if(b.hasAttribute('data-back'))show(i-1,true);
    else if(b.hasAttribute('data-reset'))show(0,true);
    else if(b.dataset.stage)show(+b.dataset.stage-1,true);
  };
  show(start,false);
}

// Link components only where a specific regimen is named. Class labels stay broad.
const backbones={
  folfox:'fluorouracil leucovorin oxaliplatin',
  folfiri:'fluorouracil leucovorin irinotecan',
  folfoxiri:'fluorouracil leucovorin irinotecan oxaliplatin',
  folfirinox:'fluorouracil leucovorin irinotecan oxaliplatin',
  capox:'capecitabine oxaliplatin'
};
function regimenHas(text,d){
  const words=s=>' '+s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
  let regimen=words(text).replace(/\bm?(folfoxiri|folfirinox|folfox|folfiri|capox)(?:4|6)?\b/g,(_,key)=>backbones[key]);
  if(d.name==='Trastuzumab')regimen=regimen.replace(/\btrastuzumab deruxtecan\b/g,'');
  return [d.name,...d.aliases.split(' · ')].some(name=>name&&regimen.includes(words(name)));
}
function drugLinks(regimen){
  return D.drugs.filter(d=>regimenHas(regimen,d)).map(d=>[routeFor('drugs',d),d.name]);
}
function trials(id){
  browse({route:'trials',id,title:'What did the study test?',
    intro:'Choose a setting, then inspect the selected study’s population, comparison and endpoint. Results from different studies can reflect different eligibility or assessment methods.',
    filters:[['setting','Clinical setting'],['phase','Phase or design']],hint:'Study, drug or disease',
    article:r=>{
      const count=r.positive!==null&&r.total!==null;
      const phase=/^\d/.test(r.phase)?'Phase '+r.phase:r.phase;
      const related=D.trials.filter(t=>t.id!==r.id&&window.CrcLabs.sharedStudy(r,t));
      const protocol=/^(?:study |trial )?protocol\b/i.test(r.design),conference=/^conference report\b/i.test(r.design);
      return `<div class="smallcap">${esc(r.setting)}</div><h2>${esc(r.study)}</h2>
        <p class="quiet">${esc([protocol?'Study protocol':conference?'Conference analysis':'',phase,r.registry].filter(Boolean).join(' · '))}</p>
        <p class="record-lead">${esc(r.design)}</p>
        ${arrow('labs/trials/'+r.id,'Examine this study in the trial lab')}
        ${fields(r,{population:'Population',biomarker:'Biomarker',regimen:'Regimen',comparator:'Comparator',...(count?{}:{endpoint:'Endpoint'}),assessment:'Assessment'})}
        <section class="study-result ${protocol?'planned':''}">
          <h3>${protocol?'Planned comparison':'Evidence in this report'}</h3>
          ${count?`<div class="response-count"><span>${r.positive}<small> / ${r.total}</small></span>
            <div>${esc(r.endpoint)}</div></div>`:''}
          <p>${esc(r.estimate)}</p><p>${esc(r.uncertainty)}</p>
          ${fields(r,{cutoff:'Cutoff or report date'})}
        </section>
        ${fields(r,{safety:'Safety'})}${limit(r)}${refsLine(r)}
        ${related.length?`<h3>Related analyses with a study in common</h3>
          <p>People may contribute to more than one analysis. Compare this record with another report from the same trial.</p>
          ${links(related.map(t=>['labs/trials/'+r.id+'/'+t.id,t.study]))}`:''}
        ${links([...drugLinks(r.regimen+' '+r.comparator),['actions','Check regulatory scope'],['chapter/18','Read about endpoints']])}`;
    }
  });
}
function drugs(id){
  browse({route:'drugs',id,title:'Therapy profiles',
    intro:'Compare each mechanism with the evidence behind it. Check the study setting and regulatory scope separately.',hint:'Therapy or target',
    article:r=>{
      const studies=D.trials.filter(t=>regimenHas(t.regimen+' '+t.comparator,r));
      const acts=D.actions.filter(a=>regimenHas(a.regimen,r));
      return `<div class="smallcap">Therapy profile</div><h2>${esc(r.name)}</h2>
        <p class="quiet">${esc(r.aliases)}</p><p class="record-lead">${esc(r.mechanism)}</p>
        ${fields(r,{target:'Target',context:'Setting',evidence:'Evidence',safety:'Safety'})}${limit(r)}${refsLine(r)}
        ${studies.length?`<h3>Appears in these studies</h3>${links(studies.map(t=>[routeFor('trials',t),t.study]))}`:''}
        ${acts.length?`<h3>Dated decisions</h3>${links(acts.map(a=>[routeFor('actions',a),recordTitle.actions(a)]))}`:''}`;
    }
  });
}
function actions(id){
  browse({route:'actions',id,title:'Regulatory decisions and scope',
    intro:'Read each record with its date, indication and jurisdiction. These selected records cannot establish a product’s current status in other settings.',hint:'Drug, date or scope',
    filters:unique(D.actions.map(a=>a.jurisdiction)).length>1?[['jurisdiction','Jurisdiction']]:[],
    article:r=>`<div class="smallcap">${esc(r.date)} · ${esc(r.jurisdiction)}</div>
      <h2>${esc(r.regimen)}</h2><p class="record-lead">${esc(r.scope)}</p>
      ${fields(r,{evidence:'Basis of record'})}${limit(r)}${refsLine(r)}
      ${links([...drugLinks(r.regimen),['trials','Browse study reports']])}`
  });
}
const biology=window.CrcAnatomy.reader({view,esc,cite,go,arrow,heading,sectionNav,picker,choose,browse,fields,limit,links,questionMarkup,wireQuestions,replace,byId,parts});
const routes={...biology,chapters,chapter,trials,drugs,actions,cases,labs:labPage,sources,downloads};
function render(move=true){
  clearTimeout(pendingAddress);
  if(overlay.open)overlay.close();
  const [key,...args]=location.hash.slice(1).split('/');
  const page=Object.hasOwn(routes,key)?key:'home';
  document.title=page==='home'?'CRC Atlas · Colorectal cancer':(titles[page]||'Chapters')+' · CRC Atlas';
  $('#primary').innerHTML=main.map(k=>go(k,titles[k])).join('');
  const active=$('#primary a[href="#'+(page==='chapter'?'chapters':page)+'"]');
  if(active)active.setAttribute('aria-current','page');
  let anchor=routes[page](...args);
  // On small screens a direct record link would otherwise open above the
  // selected material. Keep the selector or the active stage in view.
  if(!anchor&&args[0]&&matchMedia('(max-width:885px)').matches){
    const target={home:'.opening-stage',sites:'.organ-plate',specimens:'.specimen-label',pathways:'#pathway',variants:'#variant',cases:args[1]?'#case-stage':null,labs:args[1]?'#lab':null};
    const panel=Object.hasOwn(target,page)?target[page]&&$(target[page]):$('#record');
    if(panel&&panel.getBoundingClientRect().top+window.scrollY>innerHeight*.52){
      anchor=panel;
      anchor.tabIndex=-1;
      anchor.classList.add('deep-target');
    }
  }
  if(anchor)anchor.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
  if(move)focus(anchor||view);
}
document.addEventListener('click',e=>{
  const citeButton=e.target.closest('button[data-cite]');
  if(citeButton)showSource(citeButton);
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
render(false);
})();
