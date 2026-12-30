function libraryPage() {
  return intro("Reference","Cell communication and its measurement","A candidate signal depends on the cells present, the molecular assembly, the response in the receiver and the opportunity for contact.")+
    Object.entries(paths).map(([k,name])=>`<section class="path-list"><h2>${name}</h2><div>${D.lessons.filter(l=>l.id[0]===k).map(l=>entry("lesson/"+l.id,`<b>${l.title}</b><i>→</i>`,"row-link")).join("")}</div></section>`).join("")+entry("glossary","Glossary →","btn");
}
function lessonPage(l) {
  const c=casesByKey[l.case];
  return `<div class="reading"><div class="breadcrumbs">${entry("lessons","Topics")} / ${paths[l.id[0]]} ${action("share","Copy link","text-link push")}</div>
    ${intro(c.label,l.title,l.body+" "+refs(l.sources))}
    <section><h2>${c.study}</h2><p>${l.note}</p>
    ${gotoCase(l.case,c.title+" →",({D04:"?analysis=effect",D05:"?analysis=multi",N08:"?analysis=multi",D02:"?min=5",N03:"?scope=agnostic"})[l.id]||"")}</section>
    ${sourceDetails(l.sources)}
    <div class="split end">${entry("glossary","Glossary") }${entry("exercises","Worked examples →","inline-link")}</div></div>`;
}
function chooser() {
  const goals={network:"Map group interactions",response:"Explain a gene program",multi:"Compare conditions",space:"Inspect proximity",resource:"Check a prior"};
  const scales={norm:"Normalized RNA",counts:"Raw counts",both:"Both counts and normalized RNA",none:"Embedding or marker list only"};
  const goal=pick("goal",Object.keys(goals)), layer=pick("assay",Object.keys(scales));
  const ready=[["annot","Aligned cell labels","yes"],["sample","Sample IDs","yes"],["repeat","Independent replicates","no"],["contrast","Defined contrast","no"],["program","Receiver gene set","no"],["space","Section coordinates","no"],["species","Species and prior agree","yes"]];
  const checks=Object.fromEntries(ready.map(([key,,init])=>[key,pick(key,["yes","no"],init)]));
  const method=methods[{network:0,response:1,multi:2,space:7,resource:5}[goal]];
  const requirements=[];
  if(checks.species==="no")requirements.push("Resolve species, aliases and prior coverage.");
  if(goal!=="resource"){
    if(layer==="none")requirements.push("Obtain the expression matrix and document its transformation.");
    if(checks.annot==="no")requirements.push("Align the cell keys and define the populations.");
    if(checks.sample==="no")requirements.push("Recover sample membership before linking cells across specimens.");
    if((goal==="network"||goal==="space")&&layer==="counts")requirements.push("Normalize the expression matrix before modeling communication.");
    if(goal==="response"&&checks.program==="no")requirements.push("Define a receiver response and its testable background independently of the rank.");
    if(goal==="multi"){
      if(layer==="norm")requirements.push("Recover untransformed counts for sample-level pseudobulks.");
      if(checks.repeat==="no")requirements.push("Establish independent biological replication for each condition.");
      if(checks.contrast==="no")requirements.push("Specify the condition contrast and matching variables.");
    }
    if(goal==="space"&&checks.space==="no")requirements.push("Align section-specific coordinates and verify their units.");
  }
  return `<div class="two"><div>${controls(select("goal","Analysis goal",goals,goal),select("assay","Available expression",scales,layer))}
    <div class="checklist">${ready.map(([key,label])=>`<label><input type="checkbox" id="f-${key}" data-key="${key}" ${checks[key]==="yes"?"checked":""}> ${label}</label>`).join("")}</div></div>
    ${panel(method.name,`${flag(requirements.length?"Resolve first":"Candidate workflow",requirements.length?"orange":"")}<h4>${method.goal}</h4>
    ${requirements.length?"<ol>"+requirements.map(s=>"<li>"+s+"</li>").join("")+"</ol>":"<p>"+method.input+"</p>"}
    <p>${method.stop}</p>${gotoCase(method.case,"Follow a worked investigation →",goal==="multi"?"?analysis=multi":"")} ${refs(method.sources)}`,"recommend")}</div>`;
}
function methodsPage(){
  return intro("Check the design","Choose a method","The analysis goal and available measurements determine which methods apply. The comparison runs locally. No files are uploaded.")+
  chooser()+`<section class="section">${blockTitle("Method directory","Inputs and outputs","CellChat, NicheNet and MultiNicheNet have local analyses in this atlas. The other entries are source-linked comparisons.")}
  ${methods.map(m=>details(m.name+" · "+m.goal,`<div class="method-grid">${[["Inputs",m.input],["Outputs",m.output],["Check first",m.stop]].map(([k,b])=>`<div><h4>${k}</h4><p>${b}</p></div>`).join("")}</div>${gotoCase(m.case,"Related investigation →",m.name==="MultiNicheNet"?"?analysis=multi":"")} ${refs(m.sources)}`)).join("")}</section>`;
}
function practicePage() {
  return intro("Public data and model examples","Worked examples","The denominator, filter and unit of observation determine how a reported score or percentage can be interpreted.")+
    `<div class="ex-list">${D.exercises.map(e=>entry("exercise/"+e.id,`<span>${casesByKey[e.case].label}</span><b>${e.title}</b><i>→</i>`,"row-link")).join("")}</div>`;
}
const exerciseViews={
  E01:["A","","Cell counts by sampling site"], E03:["A","joint=table"],
  E04:["B","ligand=CXCL12&names=map"], E05:["B","sub=9"],
  E06:["A","summary=tri"], E07:["C","L=5&R=5","The Hill term"],
  E08:["C","skin=LS&model=saved","Audit screening"],
  E09:["C","skin=NL&from=Inflam.+FIB&to=Inflam.+DC&interaction=CCL19_CCR7","Sample support"],
  E10:["C","skin=LS&interaction=CXCL12_CXCR4","Compare both skin"],
  E11:["D","scope=literal","Reconstruct the input"],
  E12:["D","","Prevalence and precision"], E13:["D","","Prevalence and precision"],
  E14:["E","gene=TGFB2"], E15:["F","min=5"], E16:["F","analysis=effect"]
};
function problem(e) {
  const [target,query]=exerciseViews[e.id]||[e.case,""];
  return `<article class="reading">
  <div class="breadcrumbs">${entry("exercises","Worked examples")} / ${casesByKey[e.case].label} ${action("share","Copy link","text-link push")}</div>
  <h1>${e.title}</h1>
  <p class="lead">${e.context}</p>
  <div class="result">${note("Result",e.result)}</div>
  <p>${e.interpretation} ${refs(e.sources)}</p>
  <div class="split end">${gotoCase(target,casesByKey[target].title+" →","?exercise="+e.id+(query?"&"+query:""))}</div>
  ${sourceDetails(e.sources)}
  </article>`;
}
function sourcesPage(s) {
  if(s)return `<div class="reading"><div class="breadcrumbs">${entry("sources","All sources")} / ${s.id} ${action("share","Copy link","text-link push")}</div>${intro(s.kind,esc(s.title),esc(s.author))}<p>${esc(s.note)}</p><p>${link(s,"Open original source")}</p><h3 class="end">In this atlas</h3>${[...cases.filter(x=>x.sources.includes(s.key)).map(c=>entry("case/"+c.slug,c.label+" →","row-link")),...D.lessons.filter(l=>l.sources.includes(s.key)).map(l=>entry("lesson/"+l.id,l.id+" · "+l.title,"row-link"))].join("")||entry("methods","Method directory →","row-link")}${action("back","← Return","outline end")}</div>`;
  const types=["All",...uniq(D.sources.map(s=>s.kind))], kind=pick("kind",types);
  return intro("Provenance","Sources and evidence","Study articles, data releases, package code and protocols. Reviewed 29 December 2026.")+
    `<div class="split">${select("kind","Evidence type",types,kind)}${entry("downloads","Get tables and input hashes ↓","inline-link")}</div>
    <section class="sources">${D.sources.filter(x=>kind==="All"||x.kind===kind).map(sourceCard).join("")}</section>`;
}
function downloadsPage() {
  return intro("Use the atlas offline","Guide, evidence and code","These three files are embedded in this page. The same downloads work without a network connection.")+
    `<div class="files">${D.downloads.map((x,i)=>`<article><span>${i?"ZIP":"PDF"}</span><div><h2>${x.name}</h2><p>${["Eight illustrated cases, calculation notes, a method chooser, glossary, worked examples and interpretations.","Machine-readable tables, complete ligand rankings, network scores, study notes, source links and SHA-256 input hashes.","Short Python and R examples with expected results and local tables. Use the scripts without installing a communication package."][i]}</p>
    <small>${esc(x.file)} · ${fmt(x.size/1024,1)} KiB</small></div><button class="outline" data-download="${i}">Download ${i?"ZIP":"PDF"} ↓</button></article>`).join("")}</div>
    <h2>Offline reader</h2><p>Download a self-contained HTML file. Open it in a browser with JavaScript enabled. The full refit scripts require a network connection.</p>
    <div class="actions">${action("offline","Save the reader ↓","btn")}<a href="https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Communication-Atlas/analysis" target="_blank" rel="noopener">Full analysis scripts ↗</a></div>
    ${details("Public inputs and reuse","<p>The archives contain derived summaries and examples. Original expression matrices, individual barcodes, fitted objects, package libraries and full third-party databases remain with their providers. See each source record for reuse terms. NicheNet and MultiNicheNet Zenodo inputs are attributed in the evidence archive under CC BY 4.0.</p>")}
    <p class="end">${entry("sources","Review the source register →")}</p>`;
}
function glossaryPage() {
  return intro("Field guide","Glossary","Definitions used in the examples and analysis notes.")+
   `<dl>${glossary.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
}
