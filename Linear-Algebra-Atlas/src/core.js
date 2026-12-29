const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const D = JSON.parse($('#atlas-data').textContent);
const result = D.results;
const lessons = D.lessons.flatMap(part => part.lessons);
const allChecks = lessons.flatMap(l => l.checks);
const reader = $('#reader');
const num = n => String(n).padStart(2, '0');
const safe = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt = (x, n = 4) => x == null || !Number.isFinite(x) ? 'Undefined' :
  String(Number(Number(x).toFixed(n))).replace('-', '−');
const pct = x => `${fmt(x * 100, 2)}%`;
const sci = x => x === 0 ? '0' : x.toExponential(2).replaceAll('-', '−');
const vector = (x, n=4) => `(${x.map(v=>fmt(v,n)).join(', ')})`;
const sum = x => x.reduce((s,t)=>s+t,0);
const mean = x => sum(x)/x.length;
const dot = (a,b) => sum(a.map((v,i)=>v*b[i]));
const norm2 = v => dot(v,v);
const norm = v => Math.sqrt(norm2(v));
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const add = (a,b) => a.map((v,i)=>v+b[i]);
const mul = (a,t) => a.map(v=>v*t);
const tr = a => a[0].map((_,j)=>a.map(row=>row[j]));
const mv = (a,v) => a.map(row=>dot(row,v));
const mm = (a,b) => {
  if (a[0].length !== b.length) throw Error('Inner dimensions must agree.');
  const cols = tr(b);
  return a.map(row=>mv(cols,row));
};
const center = x => sub(x,x.map(()=>mean(x)));
const gram = x => mm(tr(x),x);
const delta = (x,y) => x.map((r,i)=>sub(r,y[i]));
const fro2 = a => sum(a.map(norm2));
const unit = x => mul(x,1/norm(x));
const X = D.teaching.map(r=>[r.A,r.B,r.C]);
const sampleIDs = D.teaching.map(r=>r.id);
const genes = ['A','B','C'];
const partFor = l => D.lessons.find(p=>p.lessons.includes(l));
const cites = refs => refs.map(r=>{
  const [id, loc] = Array.isArray(r) ? r : [r,''];
  const src = D.sources.find(s=>s.id===id);
  return `<a class="cite" href="#source-${id}" title="${safe(src.author+' · '+src.title)}">[${id}]${loc ? ' '+safe(loc):''}</a>`;
}).join(' ');
const go = (hash,label,cls='link') => `<a href="#${hash}" class="${cls}">${safe(label)}</a>`;
const jump = (kind,id,label,cls) => go(`${kind}/${num(id)}`, label, cls);
const mark = (text, cls='eyebrow') => `<p class="${cls}">${safe(text)}</p>`;
const lead = (tag,title,intro) => `<div class="lead">${mark(tag)}<h1>${safe(title)}</h1>${intro?`<p>${safe(intro)}</p>`:''}</div>`;
const details = (title,body,open=false) => `<details${open?' open':''}><summary>${safe(title)}</summary><div class="inside">${body}</div></details>`;
const formula = lines => `<div class="formula">${lines.map(line=>`<div>${safe(line)}</div>`).join('')}</div>`;
const note = (title,text,cls='tip') => `<div class="${cls}"><strong>${safe(title)}</strong><p>${safe(text)}</p></div>`;
const metrics = items => `<dl class="metrics">${items.map(([label,value])=>`<div><dt>${safe(label)}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>`;
const code = s => `<pre tabindex="0"><code>${safe(s)}</code></pre>`;
const block = (title,body,cls='') => `<section class="block ${cls}"><h2>${safe(title)}</h2>${body}</section>`;
const seq = (n,f=i=>i+1) => Array.from({length:n},(_,i)=>f(i));
function table(caption,cols,rows,cls='',rowIDs=[]) {
  const cell = v => typeof v==='object' && v?.html != null ? v.html : safe(v);
  const body=rows.map((row,i)=>`<tr${rowIDs.length?` data-id="${rowIDs[i]}"`:''}>${row.map((v,j)=>j===0?
    `<th scope="row">${cell(v)}</th>`:`<td>${cell(v)}</td>`).join('')}</tr>`).join('');
  return `<div class="scroll" tabindex="0" role="region" aria-label="${safe(caption)}"><table class="${cls}"><caption>${safe(caption)}</caption><thead><tr>${cols.map(c=>`<th scope="col">${safe(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function matrix(title,a,rowNames=seq(a.length),cols=seq(a[0].length),corner='Row',digits=4){
  return table(title,[corner,...cols],a.map((r,i)=>[rowNames[i],...r.map(x=>fmt(x,digits))]));
}
function fig(label,content,w=430,h=220,cls=''){
  return `<svg class="diagram ${cls}" role="img" aria-label="${safe(label)}" viewBox="0 0 ${w} ${h}"><title>${safe(label)}</title>${content}</svg>`;
}
const line=(x,y,u,v,stroke='var(--rule)',dash='',width=1.4)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${stroke}" stroke-width="${width}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
const label=(x,y,t,anchor='middle',size=14,color='var(--ink)')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${safe(t)}</text>`;
const circle=(x,y,r,color,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;
function arrow(x,y,u,v,color='var(--teal)') {
  const angle=Math.atan2(v-y,u-x)*180/Math.PI;
  return line(x,y,u,v,color,'',3)+`<path transform="translate(${u},${v}) rotate(${angle})" d="M 0,0 -10,-5 -10,5 Z" fill="${color}"/>`;
}
const duo=(l,r)=>`<div class="duo"><div>${l}</div><div>${r}</div></div>`;
const crumb=(section,url)=>`<div class="crumb">${go(url,'← '+section)}</div>`;
const storeKey='linear-algebra-v1';
let memoryOnly=false;
function saved() {
  try {return JSON.parse(localStorage.getItem(storeKey)||'{}')||{};}
  catch {memoryOnly=true;return {};}
}
let progress=saved();
function sync(){
  try {localStorage.setItem(storeKey,JSON.stringify(progress));} catch {memoryOnly=true;}
  updateCount();
}
function countChecks(ls=lessons){
  let attempted=0,correct=0;
  for(const l of ls) l.checks.forEach((q,i)=>{
    const value=progress[`${l.id}_${i}`];
    if(Number.isInteger(value)&&q.options[value]!==undefined){attempted++;correct+=Number(value===q.answer);}
  });
  return {attempted,correct};
}
function updateCount(){
  const el=$('#check-count');
  const {attempted}=countChecks();
  el.textContent=`${attempted}/${allChecks.length}`;
  el.setAttribute('aria-label',`Progress, ${attempted} of ${allChecks.length} checks attempted`);
}
const paths={
  all:['All lessons',D.lessons.map(p=>p.part)],
  core:['First visit',[1,2,3,4,5,6]],
  ml:['Machine learning',[1,2,3,4,5,6,7,10]],
  bio:['Bioinformatics',[1,2,3,4,5,6,8,9,10]]
};
const filters={lessons:'',labs:'',reference:'',search:'',sources:''};
let pathName='all';
let current='start';
const answerKey = (l,i)=>`${l.id}_${i}`;
