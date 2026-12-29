const D = JSON.parse(document.getElementById('atlas').textContent);
const main = document.getElementById('reading'), drawer = document.getElementById('drawer');
const byId = (list, id) => list.find(r => r.id === id);
const caseOf = slug => D.cases.find(r => r.slug === slug);
const html = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (x, places = 0) => Number(x).toLocaleString('en-US', {maximumFractionDigits:places,minimumFractionDigits:places});
const pct = (x, n, places = 1) => n ? fmt(x*100/n, places)+'%' : 'Undefined';
const sign = (x,n=2) => (x>0?'+':'')+fmt(x,n);
const uniq = items => [...new Set(items)];
const tag = s => `<span class="tag">${html(s)}</span>`;
const arrow = '<svg class="arrow" aria-hidden="true" viewBox="0 0 22 22"><path d="M3 11h15m-6-6 6 6-6 6"/></svg>';
const link = (hash, name, style='link', icon=true) => `<a class="${style}" href="#${hash}">${html(name)}${icon?arrow:''}</a>`;
const dot = (color, name) => `<span><i class="dot" style="--dot:${color}"></i>${html(name)}</span>`;
const cites = refs => uniq(refs).map(n=>`<a class="cite" href="#source-${n}" aria-label="Source ${n}, ${html(D.sources[n-1].title)}">[${n}]</a>`).join(' ');
const refs = ns => `<div class="citations"><span>Sources</span>${cites(ns)}</div>`;
const head = (type,title,subtitle,ns=[]) => `<div class="head"><div class="eyebrow">${html(type)}</div><h1>${html(title)}</h1><p class="lead">${html(subtitle)}</p>${ns.length?refs(ns):''}</div>`;
const crumb = (...links) => `<div class="crumb"><a href="#home">Overview</a>${links.map(([href,name])=>`<span aria-hidden="true">/</span>${href?`<a href="#${href}">${html(name)}</a>`:html(name)}`).join('')}</div>`;
const panel = (title,content,extra='') => `<section class="panel ${extra}">${title?`<h3>${html(title)}</h3>`:''}${content}</section>`;
const info = (title,content,warm=false) => `<aside class="info${warm?' warm':''}">${tag(title)}<p>${content}</p></aside>`;
const details = (title,body,open=false) => `<details${open?' open':''}><summary>${html(title)}</summary>${body}</details>`;
const stats = rows => `<div class="statgrid">${rows.map(([n,t])=>`<div><b>${html(n)}</b><small>${html(t)}</small></div>`).join('')}</div>`;
const table = (headers,rows,caption,active=-1) => `<div class="scroll" tabindex="0" role="region" aria-label="${html(caption)}"><table aria-label="${html(caption)}"><thead><tr>${headers.map(h=>`<th scope="col">${html(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr${i===active?' data-current="true"':''}>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const field = (key,label,items) => `<label class="field">${html(label)}<select id="${key}" data-key="${key}">${items.map(o=>{const [v,name]=Array.isArray(o)?o:[o,o];return `<option value="${html(v)}" ${String(ui[key])===String(v)?'selected':''}>${html(name)}</option>`}).join('')}</select></label>`;
const tabs = (key,options,label) => `<div class="tabs" role="group" aria-label="${html(label)}">${options.map(([id,name])=>`<button data-key="${key}" data-val="${html(id)}" aria-pressed="${String(ui[key])===String(id)}">${html(name)}</button>`).join('')}</div>`;
const sublinks = (prefix,options,selected,label) => `<div class="tabs" role="group" aria-label="${html(label)}">${options.map(([id,name])=>`<a href="#${prefix}/${id}"${selected===id?' aria-current="page"':''}>${html(name)}</a>`).join('')}</div>`;
const track = (title,ratio,value,color='#007668') => `<div class="meter"><span>${html(title)}</span><span class="barTrack" aria-hidden="true"><i style="--bar:${color};width:${Math.min(100,Math.max(0,ratio*100))}%"></i></span><span class="num">${html(value)}</span></div>`;
const SVG = (w,h,label,content,classes='flow') => `<svg class="${classes}" role="img" aria-label="${html(label)}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
const labelSVG = (x,y,text,color='#123b3b',size=14,anchor='middle',more='')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}" ${more}>${html(text)}</text>`;
const anchors = (what,lab) => `<div class="tools">${link('lesson/'+what,'Read '+what, 'button ghost')}${link('lab/'+lab,'Try '+lab,'button')}</div>`;
const ui = {
  projection:'0', gridPoint:'', fitCluster:'Ery_4', hero:'Ery_4', cluster:'Ery_4', factor:'Gata1', metric:'lineage', edgeLimit:'8', score:'against', sim:'intact', compareCluster:'MEP_0',
  motifs:'all',periods:'2', lossTime:'3',bclEdge:'R1',pEdge:'P1', stageGene:'BCL11A', graphMode:'graph',
  peak:'3205', sampleTime:'2.5', p53Scale:'population', viewGene:'CDKN1A', viewGene2:'MDM2', time:'3', gate:'and', gateA:'1', gateB:'0',
  core:'ISG15', partner:'IFIT1', network:'signed', power:'4',group:'CD14+ Monocytes', gene:'ISG15', unit:'paired',
  method:'CellOracle', pool:'shared', reference:'0', top:'25',
  prior:'all', budget:'all', comparison:'scenic', pruning:'pruned', layer:'both', program:'STAT1',
  task:'all', modality:'all', language:'all', design:'all', library:'all', chosen:'', other:'', filter:'', glossary:'', libraryFilter:''
};
const answers = new Map(), read = new Set();
const inks=['#006e63','#cb542e','#8262a7','#3568a0','#a2770c','#096889','#9c435b'];
function quiz(id, prompt, options, correct, feedback, ns=[]) {
  const chosen=answers.get(id);
  return `<div class="question" data-quiz="${id}" data-correct="${correct}">${tag('Check your reasoning')}<h3>${html(prompt)}</h3>
    ${options.map((o,i)=>`<button class="option" data-choice="${i}" aria-pressed="${chosen===i}" ${chosen===i&&chosen!==correct?'data-incorrect':''}>${String.fromCharCode(65+i)}. ${html(o)}</button>`).join('')}
    <div class="answer" aria-live="polite" data-feedback="${html(feedback)}">${chosen==null?'':chosen===correct?'Correct. '+html(feedback):'Try again. '+html(feedback)}</div>${ns.length?refs(ns):''}</div>`;
}
function caseHead(slug) {
  const c=caseOf(slug);
  return crumb(['cases','Cases'],['',c.title])+head(`Case ${c.id} · ${c.title}`,c.question,c.detail,c.refs);
}
function steps(prefix,items,value) {
  return `<div class="strip">${items.map(([key,name],i)=>`<a href="#${prefix}/${key}"${value===key?' aria-current="step"':''}><span class="num">${String(i+1).padStart(2,'0')}</span>${html(name)}</a>`).join('')}</div>`;
}
function findKey(list, key, fallback) {return list.some(x=>x[0]===key)?key:fallback;}
function card(c) {
  return `<a class="tile" href="#case/${c.slug}">${stamp(c.icon)}${tag('Case '+c.id+' · '+c.title)}<h3>${html(c.question)}</h3><p>${html(c.detail)}</p><span class="link">Open case ${arrow}</span></a>`;
}
function sectionItem(s) {
  return `<a href="#lessons/${s.id}" class="item" style="--tone:${s.color}"><span class="badge">${s.id}</span><h3>${html(s.title)}</h3><p>${html(s.question)}</p>${arrow}</a>`;
}
function lessonsIn(id){return D.lessons.filter(x=>x.id.startsWith(id));}
function lessonLinks(id) {
  return lessonsIn(id).map(l=>`<a class="step" href="#lesson/${l.id}"><span class="num">${l.id}</span><span>${html(l.title)}</span></a>`).join('');
}
