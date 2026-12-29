function multiPanel() {
  const m=D.multi, audit=D.assay, labels=m.support.map(k=>k.label);
  const direction=pick("contrast",Object.keys(m.runs));
  const run=m.runs[direction], other=m.runs[direction==="Tumor-Normal"?"Normal-Tumor":"Tumor-Normal"];
  const source=pick("origin",["Any",...labels]), dest=pick("destination",["Any",...labels]);
  const matches=run.rows.filter(t=>(source==="Any"||t.sender===source)&&(dest==="Any"||t.receiver===dest));
  const key=t=>[t.sender,t.ligand,t.receptor,t.receiver].join("|");
  const focus=matches.find(t=>key(t)===param.get("route"))||matches[0];
  const opposite=focus&&other.rows.find(t=>key(t)===key(focus));
  const label=t=>t.sender+" · "+t.ligand+" → "+t.receptor+" · "+t.receiver;
  const support=k=>m.support.find(s=>s.label===k);
  const outside=run.programs.filter(p=>p.up/p.tested<.005||p.up/p.tested>.1);
  const components={ligandDE:"Ligand change",receptorDE:"Receptor change",response:"Receiver response",ligandRNA:"Ligand expression",receptorRNA:"Receptor expression",fraction:"Expression fractions"};
  return `${blockTitle("MultiNicheNet · custom refit","Which routes rise to the top?","The Ji tutorial labels four cell groups in ten participants. This analysis keeps the labels and starts from the original GEO counts. It includes every usable library for each cell type.")}
    ${note("An assay check changed the input",`The example’s count totals match the SCT metadata in ${fmt(audit.sameSCT)} of ${fmt(audit.cells)} cells. Only ${fmt(audit.sameRNA)} match the original RNA library totals. SCT refers to a transformation that can produce corrected counts. Matching each labeled cell to GEO recovers the original RNA totals and detection counts for all cells. This is a separate fit, so its ranks can differ from the tutorial. ${refs(["multicase","multidata","scccounts","sccmeta"])}`)}
    ${table("MultiNicheNet sample support by cell type",["Tutorial label","Cells","Usable samples","Both tissues","Exactly 5 cells","Design rank","Residual df"],m.support.map(s=>[s.label,fmt(s.cells),s.libraries,s.pairs+" pairs",s.equal,s.rank,s.residual]))}
    <p class="muted">At least five cells make a specimen usable in this analysis. The implementation includes those with exactly five. Rank counts independent design columns. Residual degrees of freedom equal usable samples minus rank. ${refs(["multide","multiexp"])}</p>
    ${toggle("contrast","MultiNicheNet contrast",{"Tumor-Normal":"Tumor − normal","Normal-Tumor":"Normal − tumor"},direction)}
    ${outside.length?note("Check receiver program size",outside.map(p=>esc(p.receiver)+" has "+fmt(p.up)+" upregulated genes among "+fmt(p.tested)+" tested ("+pct(p.up,p.tested)+").").join(" ")+" This falls outside the tutorial’s suggested 0.5% to 10% range before matching the prior. A large program can be less specific. Both contrast directions keep the same thresholds. "+refs(["multicase","multiact"]),"warn"):""}
    ${controls(select("origin","Sending group",["Any",...labels],source),select("destination","Receiving group",["Any",...labels],dest))}
    ${focus?`${controls(select("route","Ranked route · within this contrast",Object.fromEntries(matches.map(t=>[key(t),fmt(t.rank)+" · "+label(t)])),key(focus)))}
      <div class="direction"><span>${esc(focus.sender)}</span><b>${esc(focus.ligand)} → ${esc(focus.receptor)}</b><span>${esc(focus.receiver)}</span></div>
      ${metrics(metric("Overall rank",fmt(focus.rank),"Among "+fmt(run.finite)+" scored routes"),
        metric("Priority",fmt(focus.score,4),"Mean of six components","violet"),
        metric("Upward activity",small(focus.activity),"Corrected AUPR","rust"),
        metric("Shared pairs",focus.pairs,"Both labels in both tissues"))}
      <div class="two">
        ${panel("What sets this priority?",Object.entries(components).map(([k,name])=>bar(name,100*focus[k]/1.001,fmt(focus[k],3))).join("")+`<p>Each row contributes one sixth. The package adds 0.001 after quantile scaling, so the bar scale ends at 1.001. The two change terms each average scaled fold change and signed p-value evidence. Activity uses the receiver’s upregulated genes. The other terms capture expression and how often the genes are detected. ${refs(["multiscore"])}</p>`)}
        ${panel("Underlying RNA estimates",table("Underlying RNA estimates",["Gene","log₂ FC","Raw p","Adjusted p"],
          ["ligand","receptor"].map(f=>[focus[f],fmt(focus[f+"FC"],3),small(focus[f+"P"]),small(focus[f+"Adj"])]))+
          `<p>Each RNA model includes a participant term. The sender has ${support(focus.sender).pairs} complete pairs and the receiver has ${support(focus.receiver).pairs}. Their overlap is descriptive. The models retain their own usable samples. Adjusted p values come from the corresponding gene tests in that cell type.</p>
          <h4>Opposite contrast</h4><p>${opposite?`The same route ranks ${fmt(opposite.rank)} of ${fmt(other.finite)} with priority ${fmt(opposite.score,4)}. The change in direction also changes the receiver program.`:"No finite result for the same route in the opposite contrast."}</p>`)}
      </div>
      ${note("A ranking to investigate","A route names a pair in the prior. A shared cell-type label can still mean two different cells, and a receptor gene can be only one component of an assembly. The composite score has no calibrated p value. The gene tests address expression. A high rank does not establish a difference in signaling between conditions.","warn")}
      ${table("Leading stored routes",["Rank","Sender","Ligand → receptor","Receiver","Priority","Pairs"],matches.slice(0,10).map(t=>[
        fmt(t.rank),esc(t.sender),setButton("route",key(t),esc(t.ligand)+" → "+esc(t.receptor),focus===t),esc(t.receiver),fmt(t.score,4),t.pairs]))}`:
      note("No ranked route in this selection","Choose another group. The filters apply to the exported shortlist.","warn")}
    <p>Filters narrow the stored results. Ranks always refer to the complete contrast. The shortlist covers the top 20 and the first two for each ordered pair of groups, plus their available opposite-direction estimates. ${fmt(run.total-run.finite)} candidate rows lacked a finite score.</p>
    ${details("Expression, receiver programs and prioritization",`<p>The raw matrix begins with ${fmt(audit.rawGenes)} genes. Harmonize symbols and use a 5% cell detection threshold with min_sample_prop = 0.5 for the sample screen. ${fmt(m.filtered)} genes pass in at least one cell type. Aggregate by sample and label. Use muscat with edgeR and a participant term. Missing groups contribute no usable library.</p>
      ${table("Gene tests before matching targets to the prior",["Receiver","Tested","Up","Up fraction","Down","Down fraction"],run.programs.map(t=>[esc(t.receiver),fmt(t.tested),fmt(t.up),pct(t.up,t.tested),fmt(t.down),pct(t.down,t.tested)]))}
      <p>These gene sets use an absolute log₂ fold change of at least 0.75 and an unadjusted p value at most 0.05 before intersecting the target prior. They define exploratory response sets. Check adjusted gene-level results separately. The ligand activity step uses the v2 prior with top_n_target = 250 for target links. The package drops incomplete activity rows, including cases where identical predictions for every target make it impossible to calculate a correlation. The regular scenario uses the upward response when combining the criteria.</p>
      ${code('get_DE_info(..., covariates = "patient", min_cells = 5)\nget_ligand_activities_targets_DEgenes(..., logFC_threshold = 0.75,\n    p_val_threshold = 0.05, p_val_adj = FALSE, top_n_target = 250)\ngenerate_prioritization_tables(..., scenario = "regular",\n    fraction_cutoff = 0.05, ligand_activity_down = FALSE)',"R · key options only")}
      ${refs(["multi","multicase","multide","multiexp","multiact","multiscore"])}`)}`;
}
