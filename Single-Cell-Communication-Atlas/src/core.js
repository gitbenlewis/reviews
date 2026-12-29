const D = JSON.parse(document.getElementById("records").textContent);
const {cases, methods, glossary, paths} = D.library;
const root = document.querySelector("main");
const searchbox = document.getElementById("searchbox");
const casesByKey = Object.fromEntries(cases.map(c => [c.key, c]));
const bySource = Object.fromEntries(D.sources.map(s => [s.key, s]));
const activeAnswers = new Map();
let route, param, view, part;
const esc = a => String(a).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt = (v, n=0) => v == null || !Number.isFinite(+v) ? "—" : Number(v).toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n});
const pct = (n,d) => d ? fmt(100*n/d,1)+"%" : "Unavailable";
const small = v => v == null ? "Unavailable" : v === 0 ? "0" : Math.abs(v)<.001 ? Number(v).toExponential(2) : fmt(v,4);
const sum = a => a.reduce((s,v) => s+v,0);
const uniq = a => Array.from(new Set(a));
const pad = n => String(n).padStart(2,"0");
const letter = i => String.fromCharCode(65+i);
const number = (key,lo,hi,initial) => {
  const raw = param.get(key);
  return raw && /^\d+$/.test(raw) && +raw>=lo && +raw<=hi ? +raw : initial;
};
const pick = (key, set, initial=set[0]) => set.includes(param.get(key)) ? param.get(key) : initial;
const entry = (h,copy,cl="") => `<a class="${cl}" href="#${esc(h)}">${copy}</a>`;
const gotoCase = (key, text, query="") => entry("case/"+casesByKey[key].slug+query,text || casesByKey[key].label+" →","inline-link");
const link = (s,title) => `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${title || esc(s.title)} ↗</a>`;
const refs = keys => `<span class="refs">${uniq(keys).map(k=>{
  const s=bySource[k];
  return entry("source/"+s.key,`<span title="${esc(s.title)}" aria-label="Source ${s.id}, ${esc(s.title)}">[${s.id}]</span>`);
}).join(" ")}</span>`;
const eyebrow = s => `<div class="kicker">${s}</div>`;
const intro = (k,h,d) => `<div class="intro">${eyebrow(k)}<h1>${h}</h1><p class="lead">${d}</p></div>`;
const blockTitle = (n,h,d="") => `<div class="block-title">${eyebrow(n)}<h2>${h}</h2>${d?`<p>${d}</p>`:""}</div>`;
const note = (title,body,cl="") => `<aside class="note ${cl}"><h3>${title}</h3><div>${body}</div></aside>`;
const metric = (label,value,detail="",cl="") => `<div class="metric ${cl}"><span>${label}</span><strong>${value}</strong>${detail?`<small>${detail}</small>`:""}</div>`;
const metrics = (...items) => `<div class="metrics" style="--n:${items.length}">${items.join("")}</div>`;
const flag = (s,cl="") => `<span class="flag ${cl}">${s}</span>`;
const panel = (title,body,cl="") => `<div class="panel ${cl}">${title?`<h3>${title}</h3>`:""}${body}</div>`;
const details = (title,body,open=false) => `<details${open?" open":""}><summary>${title}</summary><div>${body}</div></details>`;
const sourceDetails = keys => details("Sources and methods · "+keys.length, keys.map(k=>sourceCard(bySource[k])).join(""));
const table = (label,head,rows,cl="") => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="${cl}"><caption class="sr">${esc(label)}</caption><thead><tr>${head.map(x=>`<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const choices = a => Array.isArray(a)?a.map(s=>[s,s]):Object.entries(a);
function select(key,label,items,value) {
  return `<label class="field"><span>${label}</span><select id="f-${key}" data-key="${key}">${choices(items).map(([k,l])=>`<option value="${esc(k)}"${String(k)===String(value)?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
}
function toggle(key,label,items,value) {
  return `<div class="switch" role="group" aria-label="${esc(label)}">${choices(items).map(([k,l])=>
    `<button type="button" data-set="${key}" data-value="${esc(k)}" aria-pressed="${String(k)===String(value)}">${esc(l)}</button>`).join("")}</div>`;
}
const controls = (...args)=>`<div class="controls">${args.join("")}</div>`;
const action = (name,title,cl="outline")=>`<button type="button" class="${cl}" data-action="${name}">${title}</button>`;
const setButton = (k,val,title,active=false,cl="text-link")=>`<button type="button" class="${cl}" data-set="${k}" data-value="${esc(val)}" aria-pressed="${active}">${title}</button>`;
const checkpoint = (q,a) => details("Check your reasoning · "+q,`<p>${a}</p>`);
const code = (s,language="R")=>`<div class="code"><div class="split"><small>${language}</small>${action("copy-code","Copy","text-link")}</div><pre tabindex="0"><code>${esc(s)}</code></pre></div>`;
function bar(label,width,value,cl="") {
  return `<div class="bar ${cl}"><span>${label}</span><div aria-hidden="true"><i style="width:${Math.max(0, Math.min(width,100))}%"></i></div><b>${value}</b></div>`;
}
function sourceCard(s) {
  return `<article class="source" id="source-${s.id}"><span>[${s.id}]</span><div><small>${esc(s.kind)} · ${esc(s.author)}</small><h3>${link(s)}</h3><p>${esc(s.note)}</p></div></article>`;
}
function caseFrame(c, body) {
  const i=cases.indexOf(c), next=cases[i+1];
  const lessons=D.lessons.filter(x=>x.case===c.key), tasks=D.exercises.filter(x=>x.case===c.key);
  const ex=D.exercises.find(x=>x.id===param.get("exercise"));
  return `<div class="breadcrumbs">${ex?entry("exercise/"+ex.id,"← "+ex.id):entry("cases","Investigations")}<span>/</span>${pad(i+1)} of ${cases.length} ${action("share","Copy link","text-link push")}</div>
    <nav class="trail" aria-label="Switch investigation">${cases.map((x,j)=>`<a href="#case/${x.slug}" ${c===x?'aria-current="page"':""}><span>${pad(j+1)}</span>${x.label}</a>`).join("")}</nav>
    <select class="jump" aria-label="Switch investigation">${cases.map((x,j)=>`<option value="${x.slug}" ${c===x?"selected":""}>${pad(j+1)} · ${x.label}</option>`).join("")}</select>
    <div class="case-head">${eyebrow(c.label)}<h1>${c.title}</h1><p class="lead">${c.desc}</p></div>
    <div class="study">${[c.study,c.cohort,c.kind].map(t=>`<span>${t}</span>`).join("")}${refs(c.sources.slice(0,3))}</div>
    <div class="investigation">${body}</div>
    <section class="after">
    ${details("Continue learning · "+lessons.length+" lessons",lessons.map(l=>entry("lesson/"+l.id,l.id+" · "+l.title,"row-link")).join(""))}
    ${details("Practice · "+tasks.length+(tasks.length===1?" exercise":" exercises"),tasks.map(l=>entry("exercise/"+l.id,l.id+" · "+l.q,"row-link")).join(""))}
    ${sourceDetails(c.sources)}
    <div class="split end"><div>${entry("downloads","Download the evidence ↓")} · ${entry("glossary","Glossary")}</div>
    ${next?entry("case/"+next.slug,"Next · "+next.label+" →","btn"):entry("exercises","Try the exercises →","btn")}</div></section>`;
}
