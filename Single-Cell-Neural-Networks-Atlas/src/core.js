const D = JSON.parse(document.getElementById("records").textContent);
const R = D.results, C = D.cohort;
const $ = q => document.querySelector(q);
const main = $("#main");
const esc = v => String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const count = v => v.toLocaleString("en-US");
const fmt = (v,n=3) => v==null || !Number.isFinite(v) ? "—" : v.toFixed(n);
const pct = (v,n=1) => fmt(100*v,n)+"%";
const sign = (v,n=3) => (v>0?"+":"")+fmt(v,n).replace("-","−");
const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
const unique = xs => [...new Set(xs)];
const match = (text,q) => q.trim().toLowerCase().split(/\s+/).every(w=>text.toLowerCase().includes(w));
const find = (rows,id) => rows.find(r=>r.id===id);
const names = {majority:"Majority",pca:"PCA",scvi:"scVI",scanvi:"scANVI",pca25:"PCA · ¼",scvi25:"scVI · ¼",scanvi25:"scANVI · ¼",scvi2:"scVI · seed 2",scanvi2:"scANVI · seed 2",scviz:"scVI · ZINB",ridge:"Ridge",total:"totalVI",mean:"Mean"};
const palette = {pca:"#466188",scvi:"#087764",scanvi:"#b34b24",majority:"#685d6e",scviz:"#825393",scvi2:"#4a6287",scanvi2:"#805596",mean:"#657184",ridge:"#466188",total:"#007261"};
const ink = key=>palette[key]||palette[key.replace(/\d+$/,"")]||"#405962";
const metrics = (k,kind="donor") => R.metrics.filter(r=>r.method===k && r.kind===kind);
const score = (k,m="f1",kind="donor") => mean(metrics(k,kind).map(r=>r[m]));
const delta = (a,b) => R.contrasts.find(c=>c.first===a&&c.second===b);
const baseMethods = ["pca","scvi","scanvi"];
const models = D.models;
const notes = D.notes;
const pages = [
 ["home","Neural networks for single-cell analysis","Overview"],
 ["study","RNA label transfer between donors","Predictions, accuracy, calibration, macro-F1, model selection, generalization"],
 ["proteins","Predicting a hidden antibody panel","totalVI, ridge regression, CITE-seq, protein efficiency and background, ADT"],
 ["design","Samples, splits and estimands","GSE194122, evidence, methods, protocol, site, weights, class coverage"],
 ["architecture","From RNA counts to a posterior","scVI neural network, reparameterization, encoder, decoder, tensor shapes, Python"],
 ["outputs","From Python call to estimate","Tensors, return shapes, training plan, differential expression, module loss, data registry"],
 ["likelihood","Zero inflation and the loss function","NB, ZINB, negative binomial, KL, ELBO, missing data, methylation, coverage"],
 ["interpret","Integration and replication","Batch silhouette, contrast, markers, pseudobulk, donor effects, scArches"],
 ["models","The scvi-tools model index","32 entries, methods, assays, objectives and class names"],
 ["comparisons","Architecture comparisons","Packages beyond scVI, foundation models and pretraining"],
 ["packages","Python package versions and imports","Versions, dependencies, PyTorch, compatible releases, spatial migration, scvi-hub"],
 ["python","Reproducible calculations","Python code and score definitions"],
 ["sources","Evidence and source locations","Methods papers, benchmarks, tagged code, DOIs, corrections and versions"],
 ["downloads","Guide, data and Python files","PDF, ZIP, HTML, offline reading"]
];
const navGroups = {study:["study","design","proteins"],architecture:["architecture","outputs","likelihood","interpret"],models:["models","model","packages"],comparisons:["comparisons","comparison"],sources:["sources","downloads","python"]};
const sectionNames = {study:"Marrow study",architecture:"Inside scVI",models:"Models",comparisons:"Comparisons",sources:"Sources"};
let route = "home", id = "", params = new URLSearchParams();
function link(key,values={}) {
  const p = new URLSearchParams();
  for (const [k,v] of Object.entries(values)) if(v!=="" && v!=null)p.set(k,v);
  return "#"+key+(p.size?"?"+p:"");
}
function choice(key,options,fallback){
  return options.includes(params.get(key))?params.get(key):fallback;
}
function pick(key,label,options,value) {
  return `<label class="field"><span>${esc(label)}</span><select data-key="${key}" id="sel-${key}">${options.map(v=>{
    const [k,s] = Array.isArray(v)?v:[v,v];
    return `<option value="${esc(k)}"${k===value?" selected":""}>${esc(s)}</option>`;
  }).join("")}</select></label>`;
}
function switcher(key,options,selected,label){
  return `<div class="toggle" role="group" aria-label="${esc(label)}">${options.map(([keyname,name])=>`<button type="button" id="${key}-${esc(keyname)}" data-key="${key}" value="${esc(keyname)}" aria-pressed="${selected===keyname}">${esc(name)}</button>`).join("")}</div>`;
}
function jump(url,text,cls=""){
  return `<a class="go ${cls}" href="${esc(url)}">${esc(text)} <span aria-hidden="true">→</span></a>`;
}
function byline() {
  return `<div class="byline">Benjamin Lewis <span>·</span> Methods review <span>·</span> <time datetime="2026-12-31">Evidence through 31 Dec 2026</time></div>`;
}
function head(category,h,dek){
  return `<div class="intro"><div class="eyebrow"><a href="#home">Overview</a> <span>/</span> ${esc(category)}</div>
    <h1>${esc(h)}</h1><p class="deck">${esc(dek)}</p>${byline()}</div>`;
}
function subnav(items){
  return `<nav class="sub" aria-label="Related views">${items.map(([k,label])=>`<a href="#${k}"${route===k?' aria-current="page"':""}>${label}</a>`).join("")}</nav>`;
}
const studyNav = ()=>subnav([["study","RNA labels"],["proteins","Antibody counts"],["design","Analysis design"]]);
const insideNav = ()=>subnav([["architecture","Encoder and decoder"],["outputs","Python outputs"],["likelihood","Count likelihoods"],["interpret","Inference limits"]]);
const moreNav = ()=>subnav([["downloads","Downloads"],["python","Python examples"],["sources","Sources"]]);
function sourceTag(s){
  return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a><div class="locator">${esc(s.locator)}</div><p>${esc(s.support)}</p><small>${esc(s.status)}</small></li>`;
}
function sources(items,title="Sources and locations",open=false){
  const rows = items.map(t=>typeof t==="string"?find(D.sources,t):t);
  return `<details class="sources"${open?" open":""}><summary>${esc(title)} <span>${rows.length}</span></summary><ol class="source-list">${rows.map(sourceTag).join("")}</ol></details>`;
}
function ref(key,label){
  const s = find(D.sources,key);
  return `<a class="ref" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.locator)}">${esc(label)} ↗</a>`;
}
function note(key){
  const n=find(notes,key);
  return `<section class="note"><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><p>${esc(n.detail)}</p>${sources(n.refs)}</section>`;
}
function gridTable(caption,headers,rows,opts=""){
  return `<div class="scroll ${opts}" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption>${esc(caption)}</caption>
    <thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row=>`<tr><th scope="row">${esc(row[0])}</th>${row.slice(1).map(s=>`<td>${esc(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function detail(label,html,opened=false){
  return `<details class="explain"${opened?" open":""}><summary>${esc(label)}</summary><div class="body-text">${html}</div></details>`;
}
function codeBlock(code){
  return `<pre tabindex="0"><code>${esc(code)}</code></pre>`;
}
function callout(title,html){
  return `<aside class="callout"><strong>${esc(title)}</strong>${html}</aside>`;
}
function legend(keys){
  return `<div class="legend">${keys.map((k,i)=>`<span><i class="symbol s${i}" style="background:${ink(k)}"></i>${esc(names[k])}</span>`).join("")}</div>`;
}
