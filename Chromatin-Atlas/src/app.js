'use strict';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const D = JSON.parse($('#evidence').textContent);
const assets = JSON.parse($('#assets').textContent);
const calc = atlasMetrics(D);
const scores = calc.exercises();
const main = $('#main');
const groups = D.guide.groups;
const assays = D.assays.concat(D.structure);
const by = (arr, key = 'id') => Object.assign(Object.create(null), Object.fromEntries(arr.map(v => [v[key], v])));
const sourceIndex = by(D.sources), lessonIndex = by(D.lessons), assayIndex = by(assays);
const groupIndex = by(groups), labIndex = by(D.exercises);
const q = x => String(x ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const fmt = (v, decimals=0) => v === null || !Number.isFinite(v) ? '—' :
  v.toLocaleString('en-US',{minimumFractionDigits:decimals, maximumFractionDigits:decimals});
const norm = s => s.toLowerCase().replaceAll('β','beta').replaceAll('γ','gamma').replace(/[^a-z0-9]/g,'');
const displaySpan = (a,b) => `${fmt(a+1)}–${fmt(b)}`;
const bedSpan = (a,b) => `[${fmt(a)}, ${fmt(b)})`;
const arrow = '<span class="arrow" aria-hidden="true">→</span>';
const link = (path, title, cls='') => `<a class="${cls}" href="#${q(path)}">${q(title)}</a>`;
const cta = (path, title, cls='primary') => `<a class="btn ${cls}" href="#${q(path)}">${q(title)} ${arrow}</a>`;
const option = (key, title, active) => `<option value="${q(key)}" ${key===active?'selected':''}>${q(title)}</option>`;
const choices = (arr, active) => arr.map(([key,title]) => option(key,title,active)).join('');
const uniq = xs => [...new Set(xs)];
const pick = (entries, active, label) => `<nav class="tabs" aria-label="${q(label)}">${entries.map(([route,name]) =>
  `<a href="#${q(route)}" ${active===route?'aria-current="page"':''}>${q(name)}</a>`).join('')}</nav>`;
const lineList = entries => `<div class="linklist">${entries.map(([route,title,description='']) =>
  `<a href="#${q(route)}"><span>${q(title)}${description?`<small>${q(description)}</small>`:''}</span>${arrow}</a>`).join('')}</div>`;
const table = (header,rows,label,cls='') => `<div class="scroll ${cls}" role="region" aria-label="${q(label)}" tabindex="0">
  <table><caption class="sr">${q(label)}</caption><thead><tr>${header.map(h=>`<th scope="col">${q(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i===0?`<th scope="row">${v}</th>`:`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const stats = values => `<dl class="stats">${values.map(([key,value])=>`<div><dt>${q(key)}</dt><dd>${q(value)}</dd></div>`).join('')}</dl>`;
const details = (title, body, open=false) => `<details ${open?'open':''}><summary>${q(title)}</summary><div>${body}</div></details>`;
const callout = (title, body) => `<aside class="note"><h3>${q(title)}</h3><p>${body}</p></aside>`;
const action = (title, name, key='', attrs='') =>
  `<button type="button" data-act="${name}" data-key="${q(key)}" ${attrs}>${q(title)}</button>`;
const heading = (label,title,intro='',side='') =>
  `<div class="pagehead"><div><span class="eyebrow">${q(label)}</span><h1>${q(title)}</h1>${intro?`<p>${q(intro)}</p>`:''}</div>${side}</div>`;
const refs = keys => `<span class="refs">${uniq(keys).map(k=>{
  const s=sourceIndex[k];
  return `<a href="#source-${s.number}" data-source="${q(k)}" aria-label="Source ${s.number}, ${q(s.title)}" title="${q(s.title)}">[${s.number}]</a>`;
}).join(' ')}</span>`;
const cite = (...keys) => refs(keys);
const part = (label,body) => `<section class="panel"><h2>${q(label)}</h2>${body}</section>`;
const methodRoute = id => (D.structure.some(v=>v.id===id) ? 'structure/' : 'assays/')+id;
const labLine = id => ['lab/'+id, id+' · '+labIndex[id].title,labIndex[id].question];
const caseLine = c => ['cases/'+c.slug,c.id+' · '+c.title,c.steps.length+' decisions · '+c.labs.join(' & ')];
const lessonLine = id => ['lesson/'+id,id+' · '+lessonIndex[id].title,lessonIndex[id].question];
const allResults = id => labIndex[id].fields.map((f,i)=>[f.label,fmt(scores[id][i],f.decimals)+f.unit]);
const readings = (keys) => `<div class="readings"><h3>Sources</h3>${keys.map(k=>{
  const s=sourceIndex[k];
  return `<p>${cite(k)} ${q(s.title)} <small>${q([s.by,s.year].filter(Boolean).join(' · '))}</small></p>`;
}).join('')}</div>`;
const nextPrev = (prev, next) => `<nav class="prevnext" aria-label="Previous and next">
  <span>${prev?link(prev[0],'← '+prev[1]):''}</span>${next?link(next[0],next[1]+' →'):''}</nav>`;
const cardTitle = (name,note,route) => `<a class="cardlink" href="#${q(route)}"><div><h3>${q(name)}</h3><p>${q(note)}</p></div>${arrow}</a>`;
const svg = (w,h,body,label,cls='') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${q(label)}"><title>${q(label)}</title>${body}</svg>`;

function sourceCard(s) {
  const related = s.related && sourceIndex[s.related];
  const f = D.files.files[s.id], e = D.files.experiments[f?.experiment || s.id];
  return `<article class="source-card" id="source-${s.number}">
    <div class="eyebrow">${q(s.type)} · ${s.number}</div><h3>${q(s.title)}</h3>
    <p>${q([s.by,s.venue,s.year].filter(Boolean).join(' · '))}</p>
    <p class="locator">${q(s.locator)}</p>
    ${e?`<p>${q(e.biosample_summary)} · experiment released ${q(e.date_released)}
      ${f?cite(f.experiment):''}</p>`:''}
    ${f?`<p>Biological replicates ${q(f.biological.join(', '))} · Technical ${q(f.technical.join(', '))}</p>
      <p>Analysis ${q(f.analyses.map(([id,v])=>id+(v?' v'+v:'')).join(', '))}. ${q(f.processor)}.</p>
      <p>Parents · ${f.parents.map(x=>q(x)+(sourceIndex[x]?cite(x):'')).join(', ')}</p>
      <p>Source MD5 · <code>${q(f.md5)}</code> · ${fmt(f.bytes)} bytes</p>
      ${Object.keys(f.qc).length?table(['Published field','Value'],Object.entries(f.qc).map(([k,v])=>[q(k),q(v)]),'Reported QC values'):''}`:''}
    ${related?`<p class="correction">${related.type==='Correction'?'Read with the correction':'Related paper'} ${cite(related.id)} ${q(related.title)}</p>`:''}
    <small>${q(s.license)} · Reviewed ${q(s.reviewed)}</small>
    <div class="actions"><a class="btn primary" target="_blank" rel="noopener noreferrer" href="${q(s.url)}">Open public record ↗</a>
    ${s.doi?`<a target="_blank" rel="noopener noreferrer" href="https://doi.org/${q(s.doi)}">DOI ${q(s.doi)} ↗</a>`:''}
    ${link('source-'+s.number,'Link to this source')}</div></article>`;
}

function showSource(id) {
  const dialog=$('#source');
  $('#sourcebody').innerHTML=sourceCard(sourceIndex[id]).replace('id="source-','id="detail-');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  $('.dialogbar button', dialog).focus();
}

function save(name, blob) {
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function download(key) {
  const a=assets[key];
  const bytes=Uint8Array.from(atob(a.content), c=>c.charCodeAt(0));
  save(a.name,new Blob([bytes],{type:a.type}));
}
function downloadCsv(name,header,rows) {
  const csv=[header,...rows].map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  save(name,new Blob([csv+'\r\n'],{type:'text/csv;charset=utf-8'}));
}
function wireFilter(root, inputs, update) {
  for (const el of $$(inputs,root)) el.addEventListener(el.matches('[type="search"],[type="range"]')?'input':'change',update);
  update();
}
