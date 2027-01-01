'use strict';
const D=JSON.parse(document.getElementById('data').textContent);
const view=document.getElementById('view'), overlay=document.getElementById('overlay'), drawer=document.getElementById('drawer');
const get=(name,id)=>D[name].find(r=>r.id===id);
const count=id=>get('cohorts',id).value;
const num=n=>n.toLocaleString('en-US');
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'Undefined';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=x=>esc(x).replace(/\*([^*]+)\*/g,'<i>$1</i>');
const arrow='<span aria-hidden="true">→</span>';
const anchor=(href,label,cls='textlink')=>`<a class="${cls}" href="#${href}"><span class="linklabel">${fmt(label)}</span> ${arrow}</a>`;
const chip=(href,label,selected)=>`<a href="#${href}" class="chip" ${selected?'aria-current="true"':''}>${fmt(label)}</a>`;
const cite=refs=>refs.split(' ').filter(Boolean).map(id=>{
  const n=D.sources.findIndex(s=>s.id===id)+1;
  if(!n)throw Error('Unknown source '+id);
  return `<a href="#source-${n}" class="cite" data-cite="${id}" aria-label="Source ${n}, ${esc(D.sources[n-1].author)}">[${n}]</a>`;
}).join('');
const linkOut=r=>`<a class="textlink" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a>`;
function sourceCard(r,inDrawer=false){
  const n=D.sources.indexOf(r)+1;
  return `<article class="source" id="${inDrawer===true?'note':'source'}-${n}"><div class="tag">[${n}] &nbsp; ${esc(r.kind)}</div><h3>${esc(r.title)}</h3>
  <p>${esc(r.author)} · ${esc(r.venue)} · ${esc(r.year)}</p>
  <p class="loc">${esc(r.locator)}</p>
  ${r.pmid?`<div class="small">PMID ${r.pmid} ${r.doi?' · DOI '+esc(r.doi):''}</div>`:''}
  ${r.update?`<p><b>Published correction</b> ${cite(r.update)}</p>`:''}
  ${linkOut(r)}</article>`;
}
function openDrawer(content,label){
  drawer.innerHTML=`<div class="drawer-head"><span class="tag">${label}</span><button aria-label="Close" data-close>×</button></div>`+content;
  overlay.setAttribute('aria-label',label);
  if(!overlay.open)overlay.showModal();
  overlay.scrollTop=0;
  (drawer.querySelector('input')||drawer.querySelector('[data-close]')).focus({preventScroll:true});
}
function sourceDialog(id){
  openDrawer(sourceCard(get('sources',id),true)+`<button class="btn" data-close>Return to reading</button>`,'Evidence note');
}
function intro(label,title,desc='',back='home',parent='Overview'){
  return `<div class="pagehead"><div class="crumb"><a href="#${back}">← ${parent}</a><span>/</span>${fmt(label)}</div>
    <h1>${fmt(title)}</h1>${desc?`<p class="lead">${fmt(desc)}</p>`:''}</div>`;
}
const section=(label,title,route,cta)=>`<div class="sech"><div><div class="tag">${label}</div><h2>${fmt(title)}</h2></div>${route?anchor(route,cta):''}</div>`;
const note=(title,body,refs='')=>`<aside class="note"><b>${fmt(title)}</b><p>${fmt(body)} ${cite(refs)}</p></aside>`;
function rows(items){
  return `<dl class="facts">${items.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${fmt(b)}</dd></div>`).join('')}</dl>`;
}
function nest(title,links){
  return `<section class="block">${section('Reference',title)}<div class="cards">${links.map(([route,name,desc],i)=>`<a href="#${route}" class="card"><span class="tag">0${i+1}</span><h3>${fmt(name)} ${arrow}</h3><p>${fmt(desc)}</p></a>`).join('')}</div></section>`;
}
function home(state){
  return `<section class="cover">
   <div class="hero"><div class="tag line">Head &amp; neck oncology</div>
   <h1>Salivary gland<br><i>cancer atlas</i></h1>
   <p class="lead">Mucoepidermoid carcinoma in a 15-center pathology series, 2006–2019. ${cite('series')}</p>
   <dl class="case-mix">${['all','malignant'].map(key=>`<div>
     <dt>${key==='all'?'All tumors':'Malignancies'}</dt>
     <dd><strong>${pct(count('mec'),count(key))}</strong> ${num(count('mec'))} / ${num(count(key))}</dd>
   </div>`).join('')}</dl>
   <p>Excluding ${num(count('benign'))} benign tumors changes the denominator. Both estimates describe the cases submitted to these centers. Population incidence requires a defined catchment and time at risk.</p>
   <div class="actions">${anchor('glands/parotid','Explore the glands','btn')}${anchor('hras','*HRAS*-mutant SGC','ghost')}</div></div>
   <figure class="anatomy">${D.plate}<figcaption>The authors reported 285 of 508 in minor glands, including 172 in the palate. ${cite('series site image anat')}</figcaption></figure>
  </section>
  ${overviewCount(state)}
  ${nest('Pathology and clinical evidence',[
    ['chapters','Chapters','From tissue sampling to recurrence and late effects.'],
    ['cases','Case histories','Follow fictional reports from the clinic to the laboratory.'],
    ['studies','Compare the evidence','Read study populations, safety and outcomes side by side.']
  ])}
  <section class="feature">${ducts('emc')}<div><div class="tag">Molecular focus</div><h2>One <i>HRAS</i> variant.<br>Two different tumors.</h2>
    <p>Both reports say p.Q61R. The cell patterns help determine which studies address the diagnosis and which address treatment. ${cite('emc sdc')}</p>
    ${anchor('hras','Open the HRAS section','btn')}</div></section>`;
}
function download(name){
  const content=Uint8Array.from(atob(D.files[name]),v=>v.charCodeAt(0));
  const type=name.endsWith('.pdf')?'application/pdf':name.endsWith('.zip')?'application/zip':'text/csv';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
const fileLink=(name,label)=>`<button class="ghost" data-download="${name}" aria-label="${esc(label)} · ${esc(name)}">↓ &nbsp; ${esc(label)}</button>`;
