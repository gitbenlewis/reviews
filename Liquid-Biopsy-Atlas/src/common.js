'use strict';
const $ = query => document.querySelector(query);
const D = JSON.parse($('#atlas-data').textContent);
const blobs = JSON.parse($('#downloads-data').textContent);
const E = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt = n => Number(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2,'0');
const pct = n => n === 0 || n === 1 ? (n*100)+'%' : n<.00005?'≤0.01%':n>.99995?'≥99.99%':(n*100).toFixed(2)+'%';
const uniq = arr => [...new Set(arr)];
const byID = (rows,id) => rows.find(r=>String(r.id)===String(id));
const source = id => byID(D.sources,id);
const study = id => D.studies.find(r=>r.study_id===id);
const design = {strategy:'Strategy trial',selected:'Biomarker-selected trial',cohort:'Observational cohort'};
const routes = [['home','Overview'],['lessons','Topics'],['labs','Analyses'],['studies','Studies'],['cases','Cases'],['library','Library']];
const arrow = '<span aria-hidden="true" class="arrow">→</span>';
const back = '<span aria-hidden="true">←</span>';
const refIDs = ids => Array.isArray(ids) ? ids : (ids || '').split('|').filter(Boolean);
function refs(ids){
  return uniq(refIDs(ids)).map(id=>{
    const s=source(id);
    return `<a class="ref" aria-label="Source ${D.sources.indexOf(s)+1}, ${E(s.authors)}" title="${E(s.title)}" href="#source/${s.id}">[${D.sources.indexOf(s)+1}]</a>`;
  }).join(' ');
}
const refline = ids=>`<div class="citeline">Sources ${refs(ids)}</div>`;
const eyeline = text=>`<div class="eyeline">${E(text)}</div>`;
const intro = (category,title,text)=>`<div class="intro">${eyeline(category)}<h1>${E(title)}</h1>${text?`<p class="lede">${E(text)}</p>`:''}</div>`;
const linkButton=(to,label,kind='primary')=>`<a class="btn ${kind}" href="#${E(to)}">${E(label)} ${arrow}</a>`;
const weakLink=(to,label)=>`<a class="textlink" href="#${E(to)}">${E(label)} ${arrow}</a>`;
const unitOf = lesson => D.units[lesson.unit-1];
const typeLabel = (value,kind='')=>`<span class="label ${kind}">${E(value)}</span>`;
const sepHead=(opening,title,suffix='')=>`<div class="section-head"><div>${opening?eyeline(opening):''}<h2>${E(title)}</h2></div>${suffix}</div>`;
const crumb=(url,label,tail)=>`<div class="crumb"><a href="#${url}">${back} ${E(label)}</a> <span> / </span> ${E(tail)}</div>`;
const callout=(title,body,kind='')=>`<aside class="callout ${kind}"><h3>${E(title)}</h3><p>${E(body)}</p></aside>`;
const note = (label,body)=>`<div class="note"><strong>${E(label)}</strong> ${E(body)}</div>`;
const dl = entries=>`<dl class="facts">${entries.map(([k,v])=>`<div><dt>${E(k)}</dt><dd>${E(v||'Unavailable')}</dd></div>`).join('')}</dl>`;
function table(title,headers,rows,extra=''){
  return `<div class="table-wrap ${headers.length>2?'multi':''} ${extra}" role="region" aria-label="${E(title)}" tabindex="0"><table><caption>${E(title)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${E(row[0])}</th>${row.slice(1).map((v,i)=>`<td><span class="mobile-key" aria-hidden="true">${E(headers[i+1])}</span>${E(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function pager(before,after){
  return `<nav class="pager" aria-label="Continue">${before?`<a href="#${before[0]}">${back} ${E(before[1])}</a>`:'<span></span>'}${after?weakLink(...after):''}</nav>`;
}
function selectField(key,label,pairs,value){
  return `<label class="ctrl"><span>${E(label)}</span><select data-key="${key}">${pairs.map(([v,l])=>`<option value="${E(v)}" ${String(v)===String(value)?'selected':''}>${E(l)}</option>`).join('')}</select></label>`;
}
function pills(key,label,pairs,value){
  return `<fieldset class="ctrl"><legend>${E(label)}</legend><div class="pills">${pairs.map(([v,l])=>`<button type="button" data-key="${key}" data-value="${E(v)}" aria-pressed="${String(v)===String(value)}">${E(l)}</button>`).join('')}</div></fieldset>`;
}
function nextTo(heading,text,href,action){
  return `<aside class="adjacent">${eyeline(heading)}<p>${E(text)}</p>${weakLink(href,action)}</aside>`;
}
function infoSource(s){
  const n=D.sources.indexOf(s)+1;
  return `<article class="citation" id="source-${E(s.id)}"><div class="cite-id">[${n}]</div><div><h3>${E(s.title)}</h3><p>${E(s.authors)} · ${E(s.venue)} · ${E(s.year)}</p><p>${E(s.locator)}</p><p><b>${E(s.access)}.</b> ${E(s.note)}</p><div class="out-links"><a href="${E(s.url)}" target="_blank" rel="noopener noreferrer">Original source ↗</a>${s.doi?`<a href="https://doi.org/${E(s.doi)}" rel="noopener noreferrer" target="_blank">DOI ${E(s.doi)}</a>`:''}</div></div></article>`;
}
