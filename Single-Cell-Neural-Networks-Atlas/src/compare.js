const compGroups=[
  ["Representation and transfer",["rna-tokens","pretraining-evidence","input-coverage","reference-mapping","label-capacity"]],
  ["Assays and structure",["count-denoising","background-correction","graph-edges","spot-abundance","contact-bands"]],
  ["Response and dynamics",["linear-controls","response-distributions","generated-paths"]]
];
const connections={
  "input-coverage":["scanvi","scvi"],"rna-tokens":["scvi","jointembeddingscvi"],"pretraining-evidence":["scvi","scanvi"],
  "reference-mapping":["scanvi","sysvi"],"label-capacity":["scanvi","cellassign"],
  "count-denoising":["scvi","autozi"],"background-correction":["scar","solo"],
  "graph-edges":["diagvi","scbasset"],"spot-abundance":["destvi","stereoscope"],
  "contact-bands":["peakvi","poissonvi"],"linear-controls":["contrastivevi","mrvi"],
  "response-distributions":["contrastivevi","mrvi"],"generated-paths":["velovi","decipher"]
};
function comparisons(){
  return head("Comparisons","Architectures beyond scVI","A shared dataset can yield different rankings when the prediction target, training exposure or baseline changes. These comparisons trace the differences to the original analyses.")+
  `<div class="boundary">Published evidence and illustrative calculations. None of the external models below was fitted in the marrow comparison. ${jump("#packages","Software records")}</div>`+
  compGroups.map(([title,keys])=>`<section class="comp-section"><h2>${title}</h2>${keys.map(k=>{
    const r=find(D.comparisons,k);
    return `<a class="comp-row" href="#comparison/${k}"><span class="eyebrow">${esc(r.family)}</span><span>${esc(r.title)}</span>
    <span class="small">${r.packages.map(esc).join(" · ")}</span><span class="chev" aria-hidden="true">↗</span></a>`;
  }).join("")}</section>`).join("");
}
function tokenization(){
  const given=choice("median",["6","1","3"],"6");
  const medians=[+given,1,2],normalized=[6000,3000,1000];
  const ranks=normalized.map((v,i)=>({id:["A","B","C"][i],value:v/medians[i]})).sort((a,b)=>b.value-a.value);
  return `<section class="plot">
    <h3>Rank sensitivity to the reference</h3>
    <p class="small">Illustrative corpus medians. Only A’s reference value changes. Each expression count stays fixed.</p>
    ${switcher("median",[["6","A = 6"],["3","A = 3"],["1","A = 1"]],given,"Corpus median of A")}
    ${gridTable("Scaling before a Geneformer V1 rank list",["Gene","Count","Per 10k","Median","Scaled"],normalized.map((n,i)=>[["A","B","C"][i],[6,3,1][i],count(n),medians[i],count(n/medians[i])]).concat([["D",0,0,"—","Omitted"]]))}
    <div class="token-order" aria-label="Gene rank order">${ranks.map(r=>`<div><b>${r.id}</b><span>${count(r.value)}</span></div>`).join("<span>→</span>")}</div>
    <p>${given==="1"?"A regains first place because its reference scale now matches B’s.":"B outranks A despite having half as many counts."} With a two-token limit, ${ranks[2].id} drops out. D is absent even without truncation.</p></section>`;
}
function referenceCase(){
  const r=D.reference;
  const options=[["symbol","Feature names"],["ensembl","Ensembl IDs"]];
  const how=choice("match",options.map(a=>a[0]),"ensembl");
  const hits=how==="symbol"?r.symbol_matches:r.ensembl_matches;
  return `<section class="ruled"><div class="eyebrow">Reference file · original identifier comparison</div>
   <h2>Matching features before transfer</h2>
   <div class="pair"><div>
     <p>Compare the ${count(r.features)} variables of a human lung scANVI reference with the ${count(r.marrow_rna)} RNA columns in ${ref("geo","the marrow deposit")}. The lung file uses Ensembl IDs. The marrow file has both gene names and an identifier field.</p>
     <p>The software check uses a single artificial row of ones with the marrow identifiers. No cells were mapped between tissues and no model weights were loaded.</p>
     <p class="small">${ref("lungcard","Model card")} · ${ref("lungfile","Reference file")} · ${ref("pad","Query code")}</p></div>
   <div class="plot">${switcher("match",options,how,"Marrow feature identifier")}
     <h3 id="match-count">${count(hits)} of ${count(r.features)} matched</h3>
     ${barPlot([["Coverage",hits/r.features]],1,true)}
     <p>${hits?`At this overlap scvi-tools warns below its ${pct(r.query.warning_threshold,0)} threshold, reorders the columns and fills ${count(r.query.padded)} missing features with zeros. These placeholders carry no evidence of absent expression.`:"A direct join on the two name indexes has no matches. The query routine stops before it can reorder or pad the matrix."}</p>
     <p class="small">Exact strings after restricting the deposited matrix to RNA. No alias conversion, duplicate collapse or gene selection.</p></div></div>
   ${detail("Reference provenance and the missing count matrix",`<p>The ${ref("hlca","original paper")} reports 584,444 cells from 107 people across 14 datasets. Revision <code>${r.revision.slice(0,8)}</code> of the scvi-tools card and the attached H5AD have ${count(r.cells)} rows. The 500-cell discrepancy is unresolved.</p>
     <p>The card records scvi-tools 1.4.2, gene-level dispersion and an NB likelihood. The card’s “Data is Minified” field says False, although its setup lists <code>use_minified = true</code>. The ${r.label_categories} stored label categories include an unlabeled category. The file records <code>${r.minify_type}</code>, has zero stored entries in sparse X and contains no layers. Two matrices in obsm hold the posterior mean and variance, each ${count(r.cells)} × ${r.latent}. These arrays cannot reconstruct the original measured counts. ${ref("minify","Storage modes")}</p>
     <p>Reproduce the check with <code>analysis/audit_reference.py</code> and the two specified files. The evidence archive records both ordered feature hashes. The model card lists CC BY 4.0. The underlying data have their own terms.</p>`)}
   </section>`;
}
function comparison(){
  const r=find(D.comparisons,id);
  if(!r)return notFound();
  const [a,b]=connections[id],siblings=compGroups.find(g=>g[1].includes(id))[1].filter(k=>k!==id);
  const token=id==="rna-tokens";
  return `<div class="crumb"><a href="#comparisons">← Comparisons</a><span>${esc(r.family)}</span></div>
    <div class="intro"><h1>${esc(r.title)}</h1><p class="deck">${r.packages.map(esc).join(" · ")}</p>${byline()}</div>
    <div class="pair"><div><div class="eyebrow">${token?"Illustrative encoding · starting values":"Comparison"}</div>
    <p class="lead">${esc(r.contrast)}</p><h2>Published evidence</h2><p>${esc(r.evidence)}</p>
    </div>${token?tokenization():`<div class="plot"><h3>What changes the conclusion</h3><p>${esc(r.test)}</p><hr><h3>Inference limit</h3><p>${esc(r.limit)}</p></div>`}</div>
    ${token?`<div class="two-notes"><section class="note"><h3>Vocabulary and rank</h3><p>${esc(r.test)}</p></section><section class="note"><h3>Omitted measurements</h3><p>${esc(r.limit)}</p></section></div>`:""}
    ${id==="reference-mapping"?referenceCase():""}
    <div class="body-text">
    ${callout("Python implementation",`<p>${esc(r.python)}</p>`)}
    ${sources(r.sources,"Evidence, code and qualifications",true)}</div>
    <section class="related"><h2>Related comparisons</h2>
      ${siblings.map(k=>jump("#comparison/"+k,find(D.comparisons,k).title)).join("")}
      ${jump("#model/"+a+"?vs="+b,"Model index · "+find(models,a).name+" and "+find(models,b).name)}</section>`;
}
