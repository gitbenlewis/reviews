const scoring = {
  literal:"Tutorial replay",focused:"Unique symbols",agnostic:"Any sender",broad:"Wider background"
};
const studied = ["TGFB2","BMP8A","INHBA","CXCL12"];
function precisionFigure(points,baseline,k) {
  const x=v=>50+398*v, y=v=>220-v*198;
  const marker=points.find(t=>t[0]>=k/96-1e-7);
  const path=points.map(([a,b])=>x(a).toFixed(2)+","+y(b).toFixed(2)).join(" ");
  return `<figure><svg class="curve" viewBox="0 0 472 264" role="img" aria-label="Precision against recall. At ${k} program hits precision is ${pct(marker[1],1)}.">
    ${[0,.25,.5,.75,1].map(t=>`<path stroke="#d9ded7" d="M50 ${y(t)}H448"/><text x="40" y="${y(t)+4}" text-anchor="end">${t}</text><text x="${x(t)}" y="239" text-anchor="middle">${t}</text>`).join("")}
    <text x="50" y="13">Precision</text><text x="249" y="259" text-anchor="middle">Recall</text>
    <path d="M50 ${y(baseline)}H448" stroke="#b44822" stroke-width="2" stroke-dasharray="6 3"/>
    <polyline points="${path}" fill="none" stroke="#67478e" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M${x(marker[0])} 220V${y(marker[1])}" stroke="#67478e" stroke-dasharray="4 3"/>
    <circle cx="${x(marker[0])}" cy="${y(marker[1])}" r="5" fill="#fff" stroke="#664180" stroke-width="3"/>
    </svg><figcaption>Violet · Precision at each recall change. Dashed orange · Program prevalence ${pct(baseline,1)}. The area uses trapezoids, with precision 1 at the start.</figcaption></figure>
    <label class="range">Program hits <b>${k} of 96</b><input data-key="hits" type="range" min="1" max="96" step="1" value="${k}" id="f-hits"></label>
    <p>Recall <b>${pct(marker[0],1)}</b> · Precision <b>${pct(marker[1],1)}</b> at the first cutoff reaching this many hits.</p>`;
}
function rankTable(list, gene, max=12) {
  const visible=list.slice(0,max), chosen=list.find(r=>r.ligand===gene);
  if(chosen&&!visible.includes(chosen))visible.push(chosen);
  const best=list[0].corrected;
  return table("Ligands ranked by corrected AUPR",["Rank","Ligand","Corrected AUPR","AUROC"],visible.map(r=>[
    r.rank,setButton("gene",r.ligand,esc(r.ligand),r.ligand===gene),
    `<span class="rank-bar" style="--pct:${Math.max(0,r.corrected/best*100)}%">${fmt(r.corrected,4)}</span>`,fmt(r.auroc,3)
  ]),"ranks");
}
function targetMap(lig, mode, n) {
  const base=mode==="broad"?D.nichenet.wider:D.nichenet.traces;
  const pos=t=>mode==="literal"?D.vignette.curves[lig].position[t.gene]:t.position;
  const genes=base[lig].targets.slice(0,n), rows=studied.map(k=>Object.fromEntries(base[k].targets.map(r=>[r.gene,r.weight])));
  const m=Math.max(...rows.flatMap(r=>Object.values(r)));
  return `<div class="split"><h3>Receiver program · target weights</h3>${toggle("top","Genes shown",{"8":"8","16":"16","96":"All 96"},String(n))}</div>
    <p>Ordered by ${lig} regulatory potential. Rank includes other genes in the scoring universe. Mean TPM comes from malignant cells.</p>
    ${table("Prior weights and receiver RNA",["Target",...studied,"Rank","TPM"],genes.map(t=>[esc(t.gene),...rows.map(r=>`<span class="matrix-tile" style="background:rgba(87,48,127,${.05+.9*Math.sqrt(r[t.gene]/m)});color:${r[t.gene]/m>.34?"white":"var(--ink)"}">${small(r[t.gene])}</span>`),fmt(pos(t)),t.tpm===null?"Unmapped":fmt(t.tpm,1)]),"target-map")}
    <p class="muted">Darker violet means higher potential on a square-root color scale from 0 to ${fmt(m,3)}. All four columns use the same scale. If several assay rows map to a gene, TPM shows the maximum row mean.</p>`;
}
function nichePage() {
  const d=D.nichenet, v=D.vignette, info=d.info;
  const mode=pick("scope",Object.keys(scoring));
  const list=mode==="literal"?v.scores:d[mode], ligand=pick("gene",Object.keys(d.evidence),"TGFB2");
  const row=list.find(r=>r.ligand===ligand), ev=d.evidence[ligand];
  const universe={literal:v.universe,focused:info.universe,agnostic:info.universe,broad:info.broadUniverse}[mode];
  const outside=mode==="broad"?info.broadUniverse-info.broad:info.extra.length;
  const base=info.targetCount/universe, hit=number("hits",1,96,5), top=+pick("top",["8","16","96"]);
  const traces=mode==="literal"?v.curves:mode==="broad"?d.wider:d.traces;
  const control=D.context.controls[ligand];
  const explanation={
    literal:"The published sender filter and original background vector, including repeated aliases. Check the printed results below.",
    focused:"Keep the CAF screen and count each mapped background symbol once. Use this run as the baseline for the next two comparisons.",
    agnostic:"Relax the CAF expression requirement only. The same receiver program and unique background keep the score of each shared ligand fixed.",
    broad:"Keep the fibroblast screen and expand the unique background to every measured gene in the prior, including weakly expressed genes. This is a sensitivity check."
  }[mode];
  const sampleList=Object.fromEntries(list.map(r=>[r.ligand,`${r.rank} · ${r.ligand}`]));
  if(!row)sampleList[ligand]=ligand+" · ineligible";
  return `<p class="lede">Predicted ligand targets and the malignant-cell gene program The program here is <b>partial epithelial–mesenchymal transition</b> (p-EMT), an invasive state that retains epithelial features. ${refs(["puram","nncase"])}</p>
  ${toggle("scope","NicheNet run",scoring,mode)}
  <p class="explain">${explanation}</p>
  ${controls(select("gene","Ranked ligands",sampleList,ligand),toggle("gene","Detailed profiles",studied,ligand))}
  ${row?metrics(metric(ligand+" rank",row.rank+" / "+list.length,"One ligand column"),metric("Corrected AUPR",fmt(row.corrected,4),fmt(row.aupr,4)+" − "+fmt(base,4),"violet"),metric("AUROC",fmt(row.auroc,4),"Positive vs negative ordering"),metric("Pearson r",fmt(row.cor,4),"Binary response label")):
    note("Outside the CAF screen",`${esc(ligand)} does not pass the sender rule. Its score is unavailable for this run. ${setButton("scope","agnostic","Include any sender →")}`,"warn")}
  <div class="two">
    ${panel("Ligand ranking",rankTable(list,ligand,8)+`<p class="muted">Top eight by corrected area under the precision–recall curve (AUPR), plus the selection if lower. Choose any eligible rank above or download every row.</p>`)}
    ${panel(esc(ligand)+" · eligibility",`<p><b>${fmt(info.caf)} cancer-associated fibroblasts</b> and <b>${fmt(info.malignant)} malignant cells</b> from ${info.shared} tumor labels. The original rule is log₂(mean TPM + 1) ≥ 4, or mean TPM ≥ 15.</p>
    <div class="key-value"><span>CAF ligand RNA</span><b>${ev.caf==null?"Unmapped":fmt(ev.caf,2)+" TPM"}</b></div>
    <div class="key-value"><span>Sender screen</span><b>${mode==="agnostic"?"Not required":row?"Pass":"Outside"}</b></div>
    <h4>Receiver links above threshold</h4><p>${ev.supported.map(x=>flag(esc(x))).join(" ")||"None"}</p>
    <p class="muted">Below threshold · ${ev.below.map(esc).join(", ")||"None"}<br>Unmapped receptor names · ${ev.unknown}</p>
    <p>One passing link is enough to enter the screen. This rule does not require every subunit from another database. ${refs(["nncase","nnv2"])}</p>
    ${studied.includes(ligand)||["TGFB3","TGFB1"].includes(ligand)?gotoCase("E","Compare this ligand with CellChat →","?gene="+ligand):""}`)}
  </div>
  ${details("Reconstruct the input filters and scoring universe",`<p>Starting from ${fmt(info.sharedCells)} cells, keep primary tumors and apply the tutorial’s ${info.exclusions} tumor-label exclusions. Of ${info.originalCAF} primary CAFs, ${info.caf} remain. The broad GEO view includes other fibroblast subtypes.</p>
  ${table("Selection steps",["Step","Result"],[
    ["Alias mapping",fmt(info.renamed)+" renamed rows across "+fmt(info.sharedGenes)+" features. "+info.ambiguous+" rows have a many-to-one mapping."],
    ["Mean TPM ≥ 15",fmt(info.sources)+" sender and "+fmt(info.receivers)+" receiver rows"],
    ["Prior",fmt(info.lrPairs)+" ligand–receptor pairs. "+fmt(info.dimensions[0])+" targets × "+fmt(info.dimensions[1])+" ligands."],
    ["Passing symbols",info.eligibleL+" ligands and "+info.eligibleR+" receptors before linking"],
    ["Eligible ligands",list.length+" after the selected screen and prior intersection"],
    ["Response G",info.targetCount+" of "+info.mappedInput+" names in the prior. Original unmapped names are "+info.dropped.join(", ")+". The tutorial matches the signature as supplied."],
    ["Background B",fmt(mode==="literal"?v.background:mode==="broad"?info.broad:info.background)+" input entries"],
    ["G inside B / outside B",fmt(info.targetCount-outside)+" / "+outside],
    ["Evaluation",fmt(universe-info.targetCount)+" negative and "+info.targetCount+" positive rows. Prevalence "+pct(info.targetCount,universe)+"."]])}
    <p>Two aliases repeat in the tutorial background. ANXA8L1 appears in the program, so the function removes its background rows and appends one positive. RPS17 stays twice among negatives. The exact replay scores 6,287 rows. The unique-symbol run scores 6,286. ${refs(["nnsets","nnscores","nncase"])}</p>
    ${code("mean_tpm <- colMeans(10 * (2^expression[CAF_ids, ] - 1))\nexpressed <- names(mean_tpm)[mean_tpm >= 15]\nactivity <- nichenetr::predict_ligand_activities(\n  geneset = G, background_expressed_genes = B,\n  ligand_target_matrix = lt, potential_ligands = candidates\n)") }`)}
  <section>${blockTitle("Single-ligand evaluation","Precision, recall and target ranks","A positive is a program gene. Precision tracks the fraction of selected genes in the program. Recall tracks the fraction of the program recovered.")}
  ${studied.includes(ligand)?`<div class="two">
    ${panel(ligand+" · precision and recall",precisionFigure(traces[ligand].curve,base,hit))}
    ${panel("Change one assumption",table("Run sensitivity",["Run","Rank","Corrected AUPR"],Object.entries(scoring).map(([k,l])=>{const a=(k==="literal"?v.scores:d[k]).find(z=>z.ligand===ligand); return [l,a.rank,fmt(a.corrected,5)]}))+`<p>The program and its gene names stay fixed. Adding candidate ligands can change rank without changing the score of ${ligand}.</p>
      <h4>Expression-matched random sets</h4><p>In the unique-symbol run, the observed corrected AUPR is <b>${fmt(control.observed,4)}</b>. For 199 random sets the median is ${fmt(control.median,4)}, with a central 95% range of ${fmt(control.range[0],4)} to ${fmt(control.range[1],4)}.</p>
      <small>Set size in each receiver expression decile is fixed. Seed 29. This descriptive control does not adjust for selecting a leading ligand or for shared prior structure.</small>`)}
    </div>${panel("",targetMap(ligand,mode,top))}`:
    note("Full rank, limited target detail","The table includes every eligible ligand. The offline curve, random controls and individual target weights are available for "+studied.map(g=>setButton("gene",g,g)).join(" · ")+".")}
    ${details("Follow one possible route through the prior",`<p>The weighted signaling and regulatory networks contain these links. The illustration selects one path for interpretation. The model can use many paths.</p>
      ${table("Prior-network route",["From","To","Prior weight","Layer"],D.context.path.map((e,i)=>[e.from,e.to,fmt(e.weight,4),i===2?"Gene regulation":"Ligand or signaling"]))}
      <p>These weights can exceed one. Do not multiply them to recover a probability or infer the direction of a transcriptional effect. ${refs(["nnv2","nnmethod"])}</p>`)}
    ${details("Published values and local replay",`<p>All ten printed ranks and their four metrics agree after rounding to the published precision. Compare corrected AUPR below. ${refs(["nncase","nnapp"])}</p>${table("Published and recomputed",["Rank","Ligand","Reported","Local replay"],v.reported.map(r=>[r.rank,r.ligand,r.metrics[2],fmt(v.scores.find(s=>s.ligand===r.ligand).corrected,7)]))}`)}
    ${details("Prevalence and precision in a small example",`<p>For three response genes, nine background genes and two in common, the union contains ten. Prevalence is 3 ÷ 10. An illustrative area of 0.48 gives corrected AUPR 0.48 − 0.30 = 0.18. ${entry("exercise/E12","Check the denominator →")}</p>`)}
  </section>`;
}
