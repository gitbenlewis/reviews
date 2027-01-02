const pairings = {
  scvi:"scanvi",scanvi:"scvi",linearscvi:"drvi",drvi:"linearscvi",autozi:"scvi",amortizedlda:"linearscvi",jointembeddingscvi:"scvi",sysvi:"scvi",decipher:"scvi",
  cellassign:"scanvi",solo:"scar",scar:"solo",contrastivevi:"mrvi",mrvi:"contrastivevi",vivs:"mrvi",velovi:"scvi",totalvi:"multivi",totalanvi:"totalvi",cytovi:"totalvi",multivi:"diagvi",diagvi:"multivi",
  peakvi:"poissonvi",poissonvi:"peakvi",scbasset:"peakvi",methylvi:"methylanvi",methylanvi:"methylvi",destvi:"stereoscope",gimvi:"destvi",resolvi:"scviva",scviva:"resolvi",stereoscope:"destvi",tangram:"stereoscope"
};
function modelIndex(){
  const groups=unique(models.map(r=>r.category));
  const cats=["All",...groups], active=choice("category",cats,"All");
  return head("Models","The scvi-tools model index","Select an assay or a target, then compare the quantities two models return. Each entry links the published method to the versioned Python implementation.")+
    `<div class="filter-row"><label class="field grow"><span>Find a model</span><input type="search" id="model-search" placeholder="Name, class, assay or objective…" value="${esc(params.get("q"))}"></label>
    ${pick("category","Group",cats,active)} ${jump("#packages","Package versions")}</div>
    <div id="model-list"></div>
    <div class="two-notes">${note("versions")}${note("companion")}</div>`;
}
function filterModels(){
  const category=$("#sel-category").value,q=$("#model-search").value;
  const selected=models.filter(r=>(category==="All"||category===r.category) && match([r.id,r.name,...r.classes,r.family,r.task,r.mechanism,r.inputs,r.objective,r.outputs,r.category].join(" "),q));
  const by=unique(selected.map(r=>r.category));
  $("#model-list").innerHTML=`<p class="small" role="status">${selected.length} of ${models.length} entries · scvi-tools 1.5.3</p>`+
    (selected.length?by.map(k=>`<section class="model-section"><h2>${esc(k)}</h2>
    ${selected.filter(r=>r.category===k).map(r=>`<a class="model-row" href="#model/${r.id}">
       <span><b>${esc(r.name)}</b>${["scvi","scanvi","totalvi"].includes(r.id)?'<small>Marrow fit</small>':""}</span>
       <span class="row-body"><strong>${esc(r.task.replace(/\.$/,""))}</strong><span>${esc(r.family)}</span></span>
       <code>${r.classes.map(esc).join("<br>")}</code><span class="chev" aria-hidden="true">↗</span></a>`).join("")}</section>`).join(""):empty("models"));
}
function empty(to){
  return `<p class="empty">No matches. <a href="#${to}" data-reset="${to}">Clear filters</a></p>`;
}
function modelSelect(which, label, selected, exclude=""){
  const opts=models.filter(r=>r.id!==exclude).map(r=>[r.id,r.name]);
  if(which==="vs")opts.unshift(["","Single model"]);
  return pick(which,label,opts,selected);
}
function modelPage(){
  const primary=find(models,id);
  if(!primary)return notFound();
  const secondary=find(models,params.get("vs"));
  const active=secondary&&secondary!==primary?[primary,secondary]:[primary];
  const related=pairings[id],both=active.length===2;
  const rows=[["inputs","Measurements"],["mechanism","Architecture"],["objective","Objective"],["outputs","Returned quantity"],["limitation","Interpretation limit"],["comparison","Discriminating comparison"],["implementation","Python · 1.5.3"]];
  const heading=both?primary.name+" and "+secondary.name:primary.name;
  const jumpTo=r=>r.id==="totalvi"?"#proteins":(["scvi","scanvi"].includes(r.id)?"#study":"");
  return `<div class="crumb"><a href="#models">← Model index</a><span>${both?"Paired comparison":esc(primary.category)}</span></div>
    <div class="model-head"><h1>${esc(heading)}</h1>
    <div class="filters">${modelSelect("model","Model",id)}${modelSelect("vs","Compare with",both?secondary.id:"",id)}</div></div>
    ${byline()}<div class="matrix ${both?"dual":"single"}">
       <div class="matrix-line mtop"><h2>Model</h2>${active.map(r=>`<div><h3>${esc(r.name)}</h3><p>${esc(r.family)}</p>
       <code>${r.classes.map(esc).join("<br>")}</code><div class="small">${jumpTo(r)?jump(jumpTo(r),"Marrow analysis"):"Class imported · no local fit"}</div></div>`).join("")}</div>
       ${rows.map(([k,h])=>`<div class="matrix-line"><h2>${h}</h2>${active.map(r=>`<div class="mcell">${both?`<span class="phone-label">${esc(r.name)}</span>`:""}<p>${esc(r[k])}</p></div>`).join("")}</div>`).join("")}
    </div>
    <div class="body-text">${active.map(worked).join("")}${active.map(r=>sources(r.sources,r.name+" · primary evidence and code",!both)).join("")}</div>
    <div class="actions">${both?jump("#model/"+secondary.id+"?vs="+primary.id,"Swap models"):jump("#model/"+id+"?vs="+related,"Compare with "+find(models,related).name,"solid")}${jump("#models","All models")}</div>`;
}
function packages(){
  const roles=["All",...unique(D.packages.map(r=>r.role))];
  const selected=choice("role",roles,"All");
  const filter=choice("check",["all","conflicts","runtime"],"all");
  const rows=D.packages.filter(r=>(selected==="All"||r.role===selected)&&(filter==="all"||(filter==="runtime"?r.environment:r.conflicts.length)));
  const countConflicts=D.packages.filter(r=>r.conflicts.length).length;
  return head("Models","Python packages and imports","Release metadata and the analysis environment answer different questions. For example, the listed AnnData release needs Python 3.13. The marrow fits used an earlier compatible version on Python 3.12.")+
    `<div class="pair requirements">
    <div><h2>Release constraints</h2><p>For ${countConflicts} of ${D.packages.length} listed releases, at least one declared requirement conflicts with a pinned version. scGPT 0.2.4 declares scvi-tools below 1.0. CellBender 0.5.0 requires PyTorch below 2.16.0.</p>
    <p class="small">The screen uses direct requirements on six pins, without extras. A release with no flagged conflict can still fail installation or execution. Project maturity reflects the PyPI classifier, which does not establish active maintenance.</p></div>
    <div>${gridTable("Measured analysis environment",["Component","Pinned version"],[["Python",D.runtime.python],...["scvi-tools","torch","anndata","scanpy","numpy"].map(k=>[k,D.runtime.packages[k]])])}</div></div>
    <div class="filter-row">${pick("role","Role",roles,selected)}
    ${switcher("check",[["all","All releases"],["conflicts","Known conflicts"],["runtime","In environment"]],filter,"Distribution screen")}
    <span class="small">${rows.length} distributions · PyPI snapshot 1 Jan 2027</span></div>
    <p class="small">Expand a distribution for its role, declared Python range, license field and version link. The release column records file upload dates. The environment column distinguishes execution from installation. Weight and dataset permissions remain separate.</p>
    <div class="pkg-list">${!rows.length?empty("packages"):rows.map(r=>`<details class="package" id="pkg-${esc(r.name)}"><summary><span><b>${esc(r.name)}</b><code>${esc(r.entry)}</code></span>
      <span>${esc(r.version)}<small>${esc(r.release)}</small></span><span>${esc(r.status)}<small>${r.environment?"Environment "+esc(r.environment):"Outside run environment"}</small></span></summary>
      <div><p>${esc(r.note)}</p>
        <p><b>${esc(r.backend)}</b> · <code>${esc(r.api)}</code></p><p>${esc(r.resource)}</p>
        ${r.conflicts.length?`<p class="conflict"><strong>Conflicting requirements</strong> · ${r.conflicts.map(esc).join(" · ")}</p>`:""}
        <p class="small">Python ${esc(r.requires)} · ${esc(r.maturity)} · License metadata ${esc(r.license)}<br>
        <a href="${esc(r.url)}" target="_blank" rel="noopener">Release ↗</a> · <a href="${esc(r.metadata)}" target="_blank" rel="noopener">Declared dependencies ↗</a>${r.related==="packages"?"":` · <a href="#${r.related}">Related analysis →</a>`}</p></div></details>`).join("")}</div>
    <div class="two-notes">${note("versions")}${note("companion")}</div>
    <div class="body-text">${note("mlx")}</div>
    ${callout("Pretrained references",`<p>Record the exact checkpoint, training atlas, vocabulary, reference annotation, license and query access. A new package version can load weights trained on substantially older data. No pretrained weights were downloaded for the marrow analysis. <a href="#comparison/reference-mapping">Inspect a lung reference file and its feature coverage →</a> ${ref("hub","Scvi-hub")}</p>`)}
    <div class="actions">${jump("#comparison/reference-mapping","Compare transfer designs")}${jump("#downloads","Python environment and code")}</div>`;
}
