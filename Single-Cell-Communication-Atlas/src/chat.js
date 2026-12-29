const skinLabels={
 "APOE+ FIB":"APOE-positive fibroblast","FBN1+ FIB":"FBN1-positive fibroblast","COL11A1+ FIB":"COL11A1-positive fibroblast",
 "Inflam. FIB":"Inflammatory fibroblast","cDC1":"Conventional dendritic cell type 1","cDC2":"Conventional dendritic cell type 2",
 "LC":"Langerhans cell","Inflam. DC":"Inflammatory dendritic cell","TC":"T cell","Inflam. TC":"Inflammatory T cell","CD40LG+ TC":"CD40LG-positive T cell","NKT":"Natural killer T cell"
};
const runNames={tri:"Trimean",trim:"10% trimmed mean",weighted:"Trimean × abundance"};
function scoreInfo(r,id,i,j) {
  const row=r.positives.find(x=>x.i===i&&x.j===j&&x.id===id);
  const filtered=sum(r.samples[i])<=10||sum(r.samples[j])<=10;
  if(!r.tested.includes(id))return {state:"Not tested",tone:"gray",value:null,p:null};
  if(filtered)return {state:"Group filtered",tone:"orange",value:0,p:null};
  if(!row)return {state:"Scored zero",tone:"gray",value:0,p:1};
  return {...row,state:row.p<.05?"Retained":row.p===.05?"Pathway only":"Above cutoff",tone:row.p<.05?"":"orange"};
}
function skinMatrix(run,i,j,what) {
  const labels=run.groups;
  const max=Math.max(...Object.entries(D.chat.runs).filter(([id])=>!id.startsWith("tumor")).map(([,r])=>Math.max(...r[what].flat())));
  const value=x=>fmt(x,what==="count"?0:3);
  const filtered=t=>sum(run.samples[t])<=10;
  return `<div class="matrix-scroll" role="region" tabindex="0" aria-label="Network matrix, sender by receiver">
  <table class="network"><caption class="sr">Rows send to columns. Values show ${what}.</caption>
  <thead><tr><th scope="col">To →</th>${labels.map((l,t)=>`<th scope="col" title="${l}" class="${t===j?"marked":""}"><span>${l}</span></th>`).join("")}</tr></thead>
  <tbody>${labels.map((a,s)=>`<tr><th scope="row" class="${i===s?"marked":""}">${a}</th>${labels.map((b,t)=>{
    const v=run[what][s][t], f=filtered(s)||filtered(t), alpha=v?0.10+.9*Math.sqrt(v/max):0;
    const alt=`${a} to ${b} · ${f?"filtered":value(v)}`;
    return `<td><button class="tile${f?" filtered":""}" data-pair="${s},${t}" title="${alt}" aria-label="${alt}" aria-pressed="${s===i&&t===j}" style="background-color:rgba(6,105,95,${alpha});color:${alpha>.61?"white":"#193d3a"}">${f?"×":v?value(v):"·"}</button></td>`;
  }).join("")}</tr>`).join("")}</tbody></table></div>
  <div class="scale"><span>0</span><i></i><span>${value(max)}</span> · ${what==="count"?"count":"weight"} · × filtered</div>
  <p class="muted">Select a cell to change direction. Rows send, columns receive. A dot means zero retained. The diagonal includes same-group edges. Square-root shading uses a fixed maximum across all skin runs.</p>`;
}
function roles(r) {
  const matrix=r.weight;
  return table("Network roles",["Group","Outgoing","Incoming","Self","Recipients","Sources"],r.groups.map((name,i)=>{
    const incoming=matrix.map(row=>row[i]);
    return [name,fmt(sum(matrix[i]),4),fmt(sum(incoming),4),fmt(matrix[i][i],4),matrix[i].filter(v=>v>0).length,incoming.filter(v=>v>0).length];
  }));
}
function interactionTable(r,i,j,id,links) {
  const arr=r.positives.filter(a=>a.i===i&&a.j===j).sort((a,b)=>b.value-a.value);
  if(!arr.length)return note("No positive scores for this direction","Check sample support. Try reversing direction or choose the CXCL12 example above.","warn");
  return table("Positive scores for the selected direction",["Interaction","Pathway","Score","Shuffle","Status"],arr.map(x=>[
    setButton("interaction",x.id,esc(x.id),id===x.id),esc(links[x.id].pathway),fmt(x.value,6),fmt(x.p,2),x.p<.05?"Retained":x.p===.05?"Pathway only":"Above cutoff"
  ]),"links-table");
}
function skinPage() {
  const d=D.chat, allRuns=d.runs;
  const condition=pick("skin",["LS","NL"]), setting=pick("model",["saved",...Object.keys(runNames)]);
  const suffix=setting==="saved"?"":"-"+setting, r=allRuns[condition+suffix], labels=r.groups;
  const src=pick("from",labels,"APOE+ FIB"), dst=pick("to",labels,"LC"), i=labels.indexOf(src), j=labels.indexOf(dst);
  const links=r.links||d.links;
  const candidates=uniq(Object.entries(allRuns).filter(([k])=>!k.startsWith("tumor")).flatMap(([,z])=>z.positives.map(x=>x.id))).sort();
  const id=pick("interaction",candidates,"CXCL12_CXCR4"), ann=links[id]||d.links[id]||allRuns.LS.links[id]||allRuns.NL.links[id];
  const measure=pick("edge",["count","weight"]), y=scoreInfo(r,id,i,j);
  const pathway=(fit,anno)=>fit.positives.filter(x=>x.i===i&&x.j===j&&x.p<=.05&&(fit.links||d.links)[x.id].pathway===anno.pathway);
  const within=pathway(r,ann), pathWeight=sum(within.map(x=>x.value));
  const sentinel=id==="CCL19_CCR7"&&src==="Inflam. FIB"&&dst==="Inflam. DC";
  const support=[i,j].map((k,a)=>[a?"Receiver":"Sender",labels[k],...r.samples[k],sum(r.samples[k])]);
  const correction=d.comparison[condition];
  const chosen=allRuns[condition+"-tri"];
  return `<div class="split">${toggle("skin","Skin condition",{LS:"Lesional",NL:"Non-lesional"},condition)}
    ${toggle("model","Network model",{saved:"Deposited",tri:"Local trimean",trim:"Local 10% trim",weighted:"Local weighted"},setting)}</div>
    <p class="explain">${setting==="saved"?"Author-supplied CellChat object · trimean · exact build unspecified":"Local refit · CellChat 2.2.0.9001 · "+runNames[setting]} · ${fmt(sum(r.samples.flat()))} cells · ${r.samples[0].length} sample labels · secreted signaling · ${fmt(r.tested.length)} tested records.</p>
    ${controls(select("from","Sender",labels,src),action("reverse","⇄ Reverse"),select("to","Receiver",labels,dst),select("interaction","Interaction",candidates,id))}
    <div class="presets"><span>Try</span> ${action("example-cxcl","CXCL12 route","text-link")} ${action("example-mask","CCL19 filter","text-link")}</div>
    <div class="direction"><span>${skinLabels[src]||src}</span><b>${esc(ann.ligand)} → ${esc(ann.receive.join(" + "))}</b><span>${skinLabels[dst]||dst}</span></div>
    ${metrics(metric("Interaction score",y.value==null?"—":fmt(y.value,5),y.state),metric(esc(ann.pathway)+" pathway",fmt(pathWeight,5),within.length+" contributing records","violet"),metric("Retained count",r.count[i][j],"All pathways · p < 0.05"),metric("Retained weight",fmt(r.weight[i][j],5),"Sum of retained scores","rust"))}
    ${note(y.state+(y.p==null?"":" · shuffle fraction "+fmt(y.p,2)),
      y.state==="Group filtered"?`At least one group has ten or fewer cells. The stored score is masked. ${sentinel?`The non-lesional inflammatory dendritic group has one cell. A separate local trimean replay yielded ${fmt(d.sentinel[0],6)} before the filter and zero after it. The deposited permutation field is ${fmt(allRuns.NL.filteredP,2)}. The deposited prefilter history is unknown.`:""}`:
      y.state==="Not tested"?"This native interaction ID is outside the selected tensor. Pick a row in the positive-score table or return to the default example.":
      y.value===0?"The screened interaction has a zero estimate in this direction. The model assigns 1 to the permutation field of an unfiltered zero. This does not establish biological absence.":
      `${Math.round(100*y.p)} of 100 shuffled scores were strictly larger. ${y.p===0?"A zero here means no exceedance in this finite run. ":""}This is a within-run label shuffle, with no multiple-testing correction or direct comparison between conditions.`,y.tone==="orange"?"warn":"")}
    <div class="two network-grid">
      ${panel("Directed network",toggle("edge","Matrix measure",{count:"Count",weight:"Weight"},measure)+skinMatrix(r,i,j,measure))}
      ${panel("Interaction breakdown",`<p>${src} → ${dst}. The table includes every positive stored score for this direction. Select a row to change the focal interaction.</p>${interactionTable(r,i,j,id,links)}
        <h4>${esc(ann.pathway)} · within this direction</h4>
        ${pathWeight?within.map(x=>bar(esc(x.id),100*x.value/pathWeight,pct(x.value,pathWeight),"plum")).join(""):"<p>No contributing records at p ≤ 0.05. A zero total leaves no share to calculate.</p>"}
        <p class="muted">The pathway calculation includes equality at 0.05. The count and weight calculations exclude it. ${refs(["cccode"])}</p>`)}
    </div>
    ${details("Sample support and receptor definition",table("Cells per sample",["Role","Group",...r.samples[0].map((_,q)=>condition+" "+(q+1)),"All"],support)+`<p>The interaction selector covers records with a positive score somewhere in the skin runs. A retained selection may be untested in a different run. These sample numbers apply only within this condition. The two objects have no shared sample labels. The local filter keeps groups with more than ten cells in the condition as a whole.</p>${components(ann)}`,y.state==="Group filtered")}
    ${details("Compare both skin conditions on this route",table("Skin contrast",["Skin","Screened IDs","Interaction","Pathway","Count","Weight"],["LS","NL"].map(k=>{
      const z=allRuns[k+suffix],a=scoreInfo(z,id,i,j);
      return [k==="LS"?"Lesional":"Non-lesional",z.tested.length,a.value==null||a.state==="Group filtered"?a.state:fmt(a.value,7),fmt(sum(pathway(z,ann).map(w=>w.value)),7),z.count[i][j],fmt(z.weight[i][j],7)];
    }))+`<p>Group proportions, screens and the number of sampled cells differ. This comparison describes two networks. It cannot test a participant-level difference. ${gotoCase("F","Inspect a paired design →")}</p>`,true)}
    ${details("Signaling roles and weighted degree",`<p>Outgoing strength is the sum across a sender’s row. Incoming strength is the sum down a receiver’s column. Both include self-edges. Recipient and source counts tally distinct groups with a positive retained weight.</p>${roles(r)}<p>These weighted degrees describe this aggregated network. For pathway-specific centralities, use netAnalysis_computeCentrality on netP. For shared patterns, examine several factor counts with identifyCommunicationPatterns before labeling groups.</p>`)}
    ${details("Audit screening, thresholds and the replay",`
      ${table("Run totals",["Run","DB rows","Screened","Positive","p &lt; .05","p = .05","Pathways"],["","-tri","-trim","-weighted"].map((s,k)=>{const z=allRuns[condition+s];return [["Deposited","Trimean","10% trim","Weighted"][k],z.database,z.tested.length,z.positives.length,z.total,z.boundary,z.pathways.length]}))}
      <p>The deposited object and local trimean fit share ${correction.common} native IDs. Among these, ${correction.changed} individual scores differ by more than 10⁻⁸. The largest absolute difference is ${correction.maxAbsDiff.toExponential(2)}. Compare the definitions before treating similar names as equivalent.</p>
      <p><b>Saved only</b> · ${correction.savedOnly.map(esc).join(", ")||"None"}<br><b>Local only</b> · ${correction.refitOnly.map(esc).join(", ")||"None"}</p>
      <p>All three local fits reuse the same ${chosen.tested.length} screened rows. Only the expression summary or abundance term changes. The computed score is relative to a model, with no calibration to a physical encounter.</p>
      ${gotoCase("B","See the IL2 record audit →")} ${refs(["cccode","ccfilter","skinfit"])}`)}
    ${hillPanel()}
    ${details("Reproduce the CellChat analysis in R",`<p>Match normalized genes × cells to the metadata, select a database class, then keep prefilter estimates before applying the size rule. Here x and meta describe one condition.</p>${code(`stopifnot(identical(colnames(x), rownames(meta)))
cc <- createCellChat(x, meta = meta, group.by = "labels")
cc@DB <- subsetDB(CellChatDB.human, search = "Secreted Signaling")
cc <- subsetData(cc)
cc <- identifyOverExpressedGenes(cc, do.fast = FALSE)
cc <- identifyOverExpressedInteractions(cc)
cc <- computeCommunProb(cc, type = "triMean", nboot = 100, seed.use = 1)
before <- cc@net
cc <- filterCommunication(cc, min.cells = 10)
cc <- computeCommunProbPathway(cc)
cc <- aggregateNet(cc)
cc@net$count
cc@netP$prob`)}<p>The package’s raw.use option selects unsmoothed normalized signaling input. It does not request raw sequencing counts. The local scripts retain all parameters and full checks. ${refs(["cctutorial","cccode"])}</p>`)}`;
}
function hillPanel(){
  const L=number("L",0,10,5)/10,R=number("R",0,10,5)/10,p=L*R;
  return details("Try the Hill term on illustrative inputs",`<p>This isolates saturation before cofactors, composition or distance. Set Kh = 0.5 and exponent n = 1.</p>
    ${[["L",L,"Ligand"],["R",R,"Effective receptor"]].map(([k,v,l])=>`<label class="range">${l} · ${v}<input id="f-${k}" data-key="${k}" type="range" min="0" max="10" value="${10*v}"></label>`).join("")}
    <p class="formula">LR / (0.5 + LR) = ${fmt(p,2)} / ${fmt(p+.5,2)} = <b>${fmt(p/(p+.5),4)}</b></p>${refs(["cccode"]) }`);
}
