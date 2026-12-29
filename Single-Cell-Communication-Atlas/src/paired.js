function supportGrid() {
  const d=D.paired, labels=d.labels, i=pick("sender",labels),j=pick("receiver",labels,"Epithelial"),cut=number("min",0,100,10);
  const genes=Object.keys(d.panel),gene=pick("readout",genes,"CXCL12"), p=d.panel[gene];
  const offset=(q,t,k)=>(2*q+t)*labels.length+labels.indexOf(k);
  const people=Array.from({length:d.participants},(_,q)=>{
    const at=[offset(q,0,i),offset(q,1,i),offset(q,0,j),offset(q,1,j)];
    const sizes=at.map(v=>d.sizes[v]);
    return {q,at,sizes,min:Math.min(...sizes)};
  });
  const ok=people.filter(s=>s.min>cut);
  const eligible=people.map(s=>s.sizes.map(v=>v>cut));
  const best=Math.max(...people.map(s=>s.min));
  return `<p class="lede">Ten participants contributed tumor and normal skin. A comparison between two cell types needs support for both groups in both tissues of the same person. ${refs(["ji","sccmeta"])}</p>
    ${controls(select("sender","Sender label",labels,i),select("receiver","Receiver label",labels,j),select("readout","Sender RNA",genes,gene))}
    <div class="two support">
      <div>${table("Participant support",["Pair",i+" N",i+" T",j+" N",j+" T","Smallest","Use"],people.map((s,q)=>[
          "J"+pad(q+1),...s.sizes.map((v,k)=>`<span class="count-tile ${eligible[q][k]?"yes":"no"}">${fmt(v)}${eligible[q][k]?"":" ×"}</span>`),s.min,s.min>cut?"Yes":"No"
        ]),"support-grid")}
        <p class="muted">N · normal. T · tumor. × marks a cell count at or below the threshold. J labels identify pairs only within this study.</p></div>
      ${panel("Complete participant pairs",`<div class="big-value">${ok.length} <em>of ${people.length} pairs</em></div>
        <label class="range">Require more than <b>${cut} cells</b> in each group<input type="range" id="f-min" min="0" max="100" value="${cut}" data-key="min"></label>
        ${toggle("min","Threshold presets",{"0":"> 0","5":"> 5","10":"> 10","20":"> 20"},String(cut))}
        <p>${!ok.length?"No complete pairs. The largest minimum is "+fmt(best)+". Lower the cutoff or change the labels.":ok.length===1?"Only one participant qualifies. Between-participant variability cannot be estimated.":"The smallest group in each row determines eligibility. This is a descriptive support check, separate from the fitted analyses below."}</p>
        ${i===j?"<p>The sender and receiver use the same label, so both columns repeat. This does not establish autocrine signaling.</p>":""}
        ${people.map(s=>bar("J"+pad(s.q+1),s.min/(best||1)*100,fmt(s.min),s.min>cut?"":"dim")).join("")}`)}
    </div>
    ${details("Sender RNA in complete pairs · "+gene,ok.length?table("Raw sender expression by specimen",["Pair","Normal + cells","Tumor + cells","Normal CPM","Tumor CPM"],ok.map(s=>{
      const ix=s.at.slice(0,2);
      return ["J"+pad(s.q+1),...ix.map(v=>fmt(p.detected[v])+" / "+fmt(d.sizes[v])),...ix.map(v=>fmt(p.counts[v]/d.libraries[v]*1e6,2))];
    }))+"<p>Counts per million (CPM) divide a gene’s total by the raw library total for that cell type and specimen. These descriptive ratios use the current selection.</p>":"<p>No complete pairs for the current cutoff. Reduce it to inspect the values.</p>")}
    ${details("Check the changing epithelial mixture",table("Epithelial cell composition",["Original secondary label","Normal","Tumor"],Object.entries(d.subgroups).map(([k,a])=>[esc(k),fmt(a[0]),fmt(a[1])]))+
    `<p>The broad epithelial label contains different mixtures across tissues. Several keratinocyte labels even encode tissue identity. A difference at the broad level can therefore reflect a shift in composition. ${refs(["sccmeta","ji"])}</p>`)}
    ${note("Independent input check",`All ${fmt(d.genes)} raw gene rows and ${fmt(sum(Object.values(d.cells)))} cells were checked. Cell totals and detected gene counts match the metadata for every column. There are ${fmt(d.cells.Normal)} normal and ${fmt(d.cells.Tumor)} tumor cells. ${refs(["scccounts","sccmeta"])}`)}
  `;
}
function pairPlot(pairs,values) {
  const lo=Math.floor(Math.min(...values)),hi=Math.ceil(Math.max(...values)),y=v=>190-(v-lo)/(hi-lo||1)*157;
  return `<figure><svg viewBox="0 0 392 235" class="curve" role="img" aria-label="Matched, normalized expression for each participant. The table gives all plotted values.">
    ${[lo,(lo+hi)/2,hi].map(v=>`<path d="M60 ${y(v)}H330" stroke="#cedbd4"/><text x="46" y="${y(v)+4}" text-anchor="end">${v}</text>`).join("")}
    <text x="55" y="16">log₂ CPM</text><text x="76" y="216">Normal</text><text x="276" y="216">Tumor</text>
    ${pairs.map((p,k)=>{
      const a=y(values[k*2]),b=y(values[k*2+1]);
      return `<line x1="100" y1="${a}" x2="289" y2="${b}" stroke="#737e85" stroke-width="1.8"><title>Pair J${pad(p)}</title></line><circle cx="100" cy="${a}" r="5" fill="#14796f"/><circle cx="289" cy="${b}" r="5" fill="#71468e"/>`;
    }).join("")}</svg><figcaption>Each line joins normal and tumor samples from one participant. Log CPM uses TMM normalization and prior count 2.</figcaption></figure>`;
}
function contrastPanel() {
  const d=D.contrast,labels=Object.keys(d.types),type=pick("cell",labels);
  const r=d.types[type],g=pick("gene",Object.keys(r.genes),"CXCL12"),z=r.genes[g];
  const loo=(z.loo||[]).filter(Number.isFinite);
  return `${blockTitle("Independent GEO analysis","A fixed paired contrast","Five participants have more than ten cells in both tissues for both fibroblasts and epithelial cells. This model always uses those same participants.")}
    ${controls(select("cell","Fitted cell type",labels,type),select("gene","Gene",Object.keys(r.genes),g))}
    ${z.status==="Tested"?`${metrics(metric("Tumor − normal",fmt(z.logFC,3),"Model log₂ fold change"),metric("Raw p",small(z.p),"Quasi-likelihood test"),metric("BH-adjusted p",small(z.fdr),fmt(r.tested)+" genes in this label","violet"),metric("Omit one pair",loo.length?fmt(Math.min(...loo),2)+" to "+fmt(Math.max(...loo),2):"Unavailable",loo.length+" available refits","rust"))}
      <div class="two">${panel(esc(g)+" · "+type,pairPlot(d.pairs,z.values))}
      <div>${table("Paired log CPM and omitted-pair coefficients",["Pair","Normal","Tumor","Effect without pair"],d.pairs.map((v,k)=>["J"+pad(v),fmt(z.values[k*2],3),fmt(z.values[k*2+1],3),fmt(z.loo[k],3)]))}
      <p>Expression in this group is estimated to be ${z.logFC>0?"higher":"lower"} in tumor. The omission range describes sensitivity to individual pairs. It is not a confidence interval. An unavailable refit failed that subset’s expression filter.</p></div></div>`:
    note("Below the expression filter",g+" did not pass edgeR’s filter in this cell type. No effect or test is estimated here. Try a different gene.","warn")}
    ${details("Model and uncertainty",`<p>Sum untransformed counts by label, person and tissue. For each cell type use edgeR filterByExpr with the design, trimmed mean of M-values (TMM) normalization, robust dispersion estimation and a robust quasi-likelihood fit. Test the tumor coefficient in a participant-blocked model. The design has rank ${r.rank} for ten sample libraries. The Benjamini–Hochberg (BH) adjustment covers every tested gene in that cell type.</p>
    ${code("design <- model.matrix(~ factor(person) + tissue, samples)\nfit <- glmQLFit(y, design, robust = TRUE)\ntest <- glmQLFTest(fit, coef = \"tissueTumor\")")}
    <p>The sensitivity check refits after omitting one participant, including gene filtering and normalization. Neither a ligand RNA difference nor a receptor RNA difference tests a communication edge. ${refs(["scccounts","replicate"])}</p>`)}`;
}
function pairedPage() {
  const tab=pick("analysis",["support","effect","multi"]);
  return toggle("analysis","Paired analysis",{support:"Pair availability",effect:"Fixed RNA contrast",multi:"MultiNicheNet"},tab)+`<section class="tab-page">${tab==="effect"?contrastPanel():tab==="multi"?multiPanel():supportGrid()}</section>`;
}
