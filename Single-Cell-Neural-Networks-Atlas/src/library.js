const reading=[
  ["Single-Cell-Trajectory-Atlas","Velocity, fate and time"],
  ["Single-Cell-Communication-Atlas","Spatial proximity and signaling"],
  ["Regression-Atlas","Penalties and validation"],
  ["Linear-Algebra-Atlas","PCA and matrix factorizations"],
  ["Bayesian-Statistics-Atlas","Posterior interpretation"],
  ["Chromatin-Atlas","Chromatin measurements"],
  ["GRN-Atlas","Regulatory network evidence"]
];
const documentation=[
  {id:"home",title:"Marrow study, scVI and inference",sources:D.sources},
  ...D.models.map(r=>({id:"model/"+r.id,title:r.name,sources:r.sources})),
  ...D.comparisons.map(r=>({id:"comparison/"+r.id,title:r.family,sources:r.sources}))
];
const sourceKinds=[
  ["All", /./],["Papers and proceedings",/peer-reviewed|conference|proceedings/i],
  ["Preprints",/preprint/i],["Software",/software|maintainer/i],["Corrections",/correction/i],
  ["Data and policy",/primary data|policy/i],["Abstract access",/abstract/i]
];
function sourceView(){
  const options=sourceKinds.map(k=>k[0]);
  return head("Evidence","Sources and locations","The evidence record links claims to methods papers, deposited observations, evaluations and tagged code. Each location identifies the part of the source used here.")+moreNav()+
    `<div class="body-text">${detail("Evidence window and access",`<p>This critical review covers literature available through 31 December 2026. The model inventory follows the scvi-tools 1.5.3 guide. Release metadata, imports and public input checks date to January 2027. The original fits use a new evaluation design.</p>
    <p>Searches on 1–2 January 2027 used model names, aliases, citations, version tags and benchmark, correction and evaluation terms in PubMed, Europe PMC, proceedings, preprint repositories and original project records. The related packages were selected for their contrasts in model design and data exposure. The search does not establish exhaustive coverage.</p>
    <p>A source can support more than one entry. A method paper, software implementation and independent evaluation answer distinct questions. A parent paper provides limited evidence for extensions. Records marked abstract restrict the claim to the available material.</p>`)}</div>
    <div class="filter-row"><label class="field grow"><span>Search source records</span><input id="source-search" type="search" placeholder="Author, model, accession, DOI or section…" value="${esc(params.get("q"))}"></label>
    ${pick("type","Evidence",options,choice("type",options,"All"))}${jump("#downloads","Evidence tables")}</div>
    <div id="source-results"></div>
    <section class="related"><h2>Related reviews</h2><div class="related-list">${reading.map(([path,title])=>`<a href="https://gitbenlewis.github.io/reviews/${path}/" target="_blank" rel="noopener">${title} ↗</a>`).join("")}</div></section>`;
}
function filterSources(){
  const q=$("#source-search").value, kind=sourceKinds.find(r=>r[0]===$("#sel-type").value)[1];
  const selected=documentation.map(group=>({...group,sources:group.sources.filter(
      r=>kind.test(r.status)&&match(group.title+" "+group.id+" "+Object.values(r).join(" "),q))})).filter(g=>g.sources.length);
  const rows=selected.flatMap(g=>g.sources);
  $("#source-results").innerHTML=`<p class="small" role="status">${rows.length} claim records · ${unique(rows.map(r=>r.url)).length} distinct links</p>`+
    (rows.length?selected.map(group=>`<section class="bib">
    <h2><a href="#${group.id}">${esc(group.title)} →</a></h2>
    <ol class="source-list">${group.sources.map(sourceTag).join("")}</ol></section>`).join(""):empty("sources"));
}
const scriptInfo={
  "likelihood.py":["Count likelihoods","Calculate probability mass under three observation laws, the cost of a positive count and a Gaussian divergence.","#likelihood"],
  "compare.py":["Donor scores","Reconstruct supported macro-F1 from the class counts in label_counts.csv. Each donor receives equal weight.","#study"],
  "marker.py":["Antibody errors","Recalculate standardized error per antibody and the paired comparison against ridge from markers.csv.","#proteins"]
};
function pythonView(){
  const file=choice("file",Object.keys(D.examples),"likelihood.py");
  const [title,description,where]=scriptInfo[file];
  return head("Python","Reproducible calculations","Three standard-library scripts reproduce the arithmetic and aggregate comparisons offline. The analysis directory in the same archive contains the separate code for fitting the models.")+moreNav()+
    `<div class="filters">${switcher("file",Object.entries(scriptInfo).map(([f,r])=>[f,r[0]]),file,"Example")}${downloadControl("examples","Get Python files")}</div>
    <div class="body-text"><h2>${esc(title)}</h2><p>${esc(description)}</p>
    <div class="command"><code>python3 -B examples/${file}</code>${jump(where,"Corresponding figure")}</div></div>
    ${codeBlock(D.examples[file])}
    <div class="body-text">${callout("Regenerating the fits",`<p>The small calculations need only Python and the supplied tables. Fitting requires the separate public deposit, the recorded software environment and local compute. The archive includes the analysis protocol and version pins. It contains no weights, individual cells or automatic downloads.</p>${jump("#design","Study protocol")}`)}</div>`;
}
function downloadControl(key,label="Save"){
  return `<button type="button" class="solid" data-save="${key}">${esc(label)} <span aria-hidden="true">↓</span></button>`;
}
function downloads(){
  const blurbs={
    guide:"Printable reference with the design, results, derivations, model index and linked studies.",
    evidence:"Claim locations, model and software inventories, counts, calibration bins, donor contrasts and per-marker errors.",
    examples:"Three offline calculations with expected outputs. Includes separate fitting scripts and their version record.",
    offline:"This complete reader with its figures, data, guide and Python files. Open locally in a browser. External source links need a connection."
  };
  const files=[...D.downloads,{key:"offline",name:"Standalone reader",file:"Single-cell-networks.html",size:new Blob([portableDocument]).size}];
  return head("Reference files","Guide, evidence and code","One set of records supplies the reader, printable guide and tables. The archive keeps the calculations separate from the software needed to refit the models.")+moreNav()+
    `<div class="saves">${files.map(f=>`<section><div><span class="eyebrow">${f.file.split(".").pop().toUpperCase()} · ${fmt(f.size/1048576,2)} MiB</span><h2>${esc(f.name)}</h2><p>${blurbs[f.key]}</p><code>${esc(f.file)}</code></div>${downloadControl(f.key,"Save "+f.file.split(".").pop().toUpperCase())}</section>`).join("")}</div>
    <div class="boundary">Materials by Benjamin Lewis. Source authors retain credit for their studies, software and datasets. GSE194122 is available from ${ref("geo","NCBI GEO")}. Only aggregate results accompany these files. ${ref("terms","Provider policy")}</div>`;
}
function saveFile(key){
  const file = D.downloads.find(r=>r.key===key);
  const data = file ? new Blob([Uint8Array.from(atob(file.data),ch=>ch.charCodeAt(0))],{type:file.mime}):
    new Blob([portableDocument],{type:"text/html;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(data);
  a.download=file?file.file:"Single-cell-networks.html";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
