const stages = {
  send:["Sender","218 / 1,112","Primary fibroblasts with detectable TGFB2 RNA","Almost one in five primary fibroblasts has detectable TGFB2 RNA. The matrix cannot tell us which cells released protein.","A","Inspect the sender","hnfile"],
  bind:["Receptor","213 / 1,427","Malignant cells with both receptor transcripts","TGFBR1 and TGFBR2 RNA occur together in about 15% of malignant cells. Surface assembly and binding remain open questions.","B","Open the complex","ccdb"],
  read:["Response","1 of 212","TGFB2 rank for a partial EMT gene program","NicheNet connects a more specific fibroblast subset to a receiver gene program. Its ranking depends on which ligands are allowed to compete.","D","Inspect the ranking","nncase"],
  test:["Experiment","TGF-β3","The ligand tested in the SCC9 experiment","The SCC9 cell line responded to TGF-β3. A specific effect of TGF-β2 in human tumors remains unresolved.","H","Check the evidence","puramfig"]
};
function caseList() {
  return `<div class="case-list">${cases.map(c=>`<a href="#case/${c.slug}">
    <div><small>${c.label}</small><h3>${c.title}</h3><p>${c.desc}</p></div><span aria-hidden="true">↗</span></a>`).join("")}</div>`;
}
function homePage() {
  const tab=pick("step",Object.keys(stages));
  const [_,num,cap,detail,dest,label,src]=stages[tab];
  return `<section class="hero">
    <div>${eyebrow("Single-cell communication atlas")}
      <h1>Signals <br><em>between cells</em></h1>
      <p>For 404 fibroblasts and 1,388 malignant cells from head and neck tumors, <b>NicheNet</b> ranked TGFB2 first among 212 ligands. <b>CellChat</b> retained none of four candidate receptor assemblies with a trimean and one with a 10% trimmed mean.</p>
      <div class="actions">${entry("case/compare","Compare the models →","btn")}${entry("case/signal","RNA detection","inline-link")}</div>
    </div>
    <figure>${signalPlate(tab)}<figcaption>Two-subunit hypothesis · TGFBR1 + TGFBR2 alone did not pass the matched CellChat cutoff.</figcaption></figure>
  </section>
  <section>
    <h2>One ligand, four possible receptors</h2>
    <p>The matched analysis used 404 cancer-associated fibroblasts (CAFs) and 1,388 malignant cells from ten shared tumor labels. NicheNet scored how well a ligand’s predicted targets matched a partial epithelial-to-mesenchymal transition program. That ranking cannot identify the receptor.</p>
    <p>CellChat’s trimean gave zero for all four routes. With a 10% trimmed mean only the assembly requiring <b>ACVR1, TGFBR1 and TGFBR2</b> passed the unadjusted cutoff. Both results come from a local analysis of <a class="evidence-link" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE103322">GSE103322</a> and the ${link(bySource.nnexpr,"matched expression release")}. ${refs(["ccdb","cccode","nnv2"])}</p>
  </section>
  <section class="walk" aria-label="Follow the evidence">
    <h2>RNA detection and experimental evidence</h2>
    <p>The sender and receptor counts below use the broader primary tumor groups. The response estimate uses the matched CAF subset. The experiment used a different ligand.</p>
    <div class="steps">${Object.entries(stages).map(([key,row],i)=>setButton("step",key,`<span>${pad(i+1)}</span> ${row[0]}`,tab===key,"step")).join("")}</div>
    <div class="walk-body"><div class="fact"><strong>${num}</strong><span>${cap}</span></div><p>${detail} ${refs([src])}</p>${gotoCase(dest,label+" →")}</div>
  </section>
  <section class="section"><div class="split">${blockTitle("Explore the atlas","Eight investigations")}${entry("lessons","Browse topics →","inline-link")}</div>
    ${caseList()}</section>
  <section class="band"><div>${eyebrow("Worked examples")}<h2>From cell counts to network scores</h2><p>Joint detection, filtering and population weighting can change the evidence for a candidate signal. Each example links the result to its study or model.</p></div>${entry("exercises","Browse examples →","btn")}</section>
  <div class="split closing"><p>Built from public studies and reproducible calculations. No uploads or sign-in.</p>${entry("downloads","Get the offline materials ↓")}</div>`;
}
function casesPage() {
  return intro("Study collection","Eight investigations","Expression, receptor assemblies, tissue geometry and experimental responses provide distinct evidence about a candidate signal.")+
    caseList()+note("One hypothesis, several studies","The matched analysis uses a single head and neck cancer dataset. Atopic dermatitis, paired skin carcinoma and mouse cortex each answer a different question. Their cells are never pooled.");
}
function overview(label, obj) {
  return `<div class="stat-label"><span>${label}</span><b>${fmt(obj.n)} cells</b></div>`;
}
function signalPage() {
  const d=D.expression, sites=Object.keys(d.sites), site=pick("site",sites), rec=d.sites[site];
  const groups=Object.keys(rec.groups), group=pick("sender",groups), sender=rec.groups[group], receiver=rec.groups.Malignant;
  const ligand=pick("ligand",["TGFB2","TGFB3","TGFB1","CXCL12","INHBA"]), chem=ligand==="CXCL12", activin=ligand==="INHBA";
  const summaries={positive:"Detection",mean:"Mean",tri:"Trimean",trim:"10% trimmed mean"};
  const mode=pick("summary",Object.keys(summaries)), layout=pick("joint",["bars","table"]);
  const g=sender.stats[ligand], a=receiver.stats.TGFBR1.positive, b=receiver.stats.TGFBR2.positive, n=receiver.n;
  const [neither,onlyA,onlyB,both]=receiver.joint;
  const score=(s,m)=>mode==="positive"?pct(s.positive,m):fmt(s[mode],4);
  const labels=["0","≤1","≤2","≤3","≤4","≤5","≤6","≤7",">7"];
  const selected=chem?["CXCR4","CXCR7"]:activin?["ACVR1B"]:["TGFBR1","TGFBR2"];
  const measures=[
    ["Positive fraction","Count RNA values above zero, then divide by all cells in the chosen group. A zero reflects non-detection in this assay."],
    ["Arithmetic mean","Sum the transformed RNA measurements and divide by the number of cells. For the separate NicheNet screen, first invert each value to TPM."],
    ["Trimean","Add the first and third quartiles to twice the median, then divide by four. A zero third quartile here forces a zero trimean."],
    ["10% trimmed mean","Order the transformed measurements. Remove floor(0.1 × n) observations from each tail, then average the rest."]
  ][Object.keys(summaries).indexOf(mode)];
  return `${controls(select("site","Tissue",sites,site),select("sender","Sender label",groups,group),select("ligand","Ligand RNA",["TGFB2","TGFB3","TGFB1","CXCL12","INHBA"],ligand),select("summary","Expression summary",summaries,mode))}
  <div class="direction"><span>${group}</span> <b>${ligand}</b> <span>Malignant receiver</span></div>
  ${metrics(metric(ligand+" in sender",score(g,sender.n),fmt(g.positive)+" / "+fmt(sender.n)+" positive"),
    ...selected.map(k=>metric((k==="CXCR7"?"ACKR3 · CXCR7":k)+" in receiver",score(receiver.stats[k],n),fmt(receiver.stats[k].positive)+" / "+fmt(n)+" positive","violet")),
    ...(!chem&&!activin?[metric("Both in receiver",pct(both,n),fmt(both)+" / "+fmt(n)+" positive","rust")]:[]))}
  <div class="two">
    ${panel("Sender distribution",`${overview(ligand+" · "+group,sender)}
      <figure class="hist"><div>${g.bins.map((v,i)=>`<div><span>${fmt(v)}</span><i style="height:${v?Math.max(1.1,128*v/Math.max(...g.bins)):0}px"></i><small>${labels[i]}</small></div>`).join("")}</div>
      <figcaption>Cells per bin · x = log₂(TPM / 10 + 1). Bins after zero exclude their lower limit.</figcaption></figure>
      <p>Q1 <b>${fmt(g.quartiles[0],2)}</b> · Median <b>${fmt(g.quartiles[1],2)}</b> · Q3 <b>${fmt(g.quartiles[2],2)}</b></p>
      <p><b>${measures[0]}</b>. ${measures[1]}</p>`)}
    ${panel(chem?"Alternative receptors":activin?"One receptor component":"Joint receptor detection",`
      ${chem||activin?`<p>${chem?"CXCR4 and ACKR3 are separate candidate receptors for CXCL12. The raw label for ACKR3 is CXCR7.":"ACVR1B is one measured subunit. A complete activin receptor assessment requires the partners in the selected record."}</p>
        ${selected.map(k=>bar(k,100*receiver.stats[k].positive/n,pct(receiver.stats[k].positive,n),"plum")).join("")}<p>${gotoCase("B","Inspect receptor definitions →")}</p>`:
      `${toggle("joint","View joint detections",{bars:"Frequencies",table:"Two-by-two table"},layout)}
      ${layout==="bars"?`<div class="bars">${[["TGFBR1",a],["TGFBR2",b],["Both",both],["Neither",neither]].map(([k,v])=>bar(k,v/n*100,fmt(v)+" · "+pct(v,n),k==="Both"?"orange":"plum")).join("")}</div>`:
      table("Joint detection in malignant cells",["","R2 +","R2 −","Total"],[["R1 +",both,onlyA,a],["R1 −",onlyB,neither,n-a],["Total",b,n-b,n]])}
      <p>Under independence, the expected overlap is ${fmt(a)} × ${fmt(b)} / ${fmt(n)} ≈ <b>${fmt(a*b/n,1)}</b> cells. The observed overlap is <b>${fmt(both)}</b>.</p>
      <p class="muted">R1 and R2 denote TGFBR1 and TGFBR2. RNA co-detection cannot establish a protein complex.</p>`}`)}
  </div>
  ${note("Compare possible sources",`${groups.map(k=>{const s=rec.groups[k], v=s.stats[ligand].positive;return bar(k,v/s.n*100,fmt(v)+" / "+fmt(s.n)+" · "+pct(v,s.n))}).join("")}<p>Multiple populations can express ${ligand}. A group-level signal does not identify which cells released the ligand. ${refs(["hnfile"])}</p>`)}
  ${details("Cell counts by sampling site",table("Site denominators",["Site","All cells","Cancer flag","Non-cancer flag","Neither","Fibroblast","-Fibroblast"],sites.map(k=>{let t=d.sites[k];return [k,...[t.n,t.groups.Malignant.n,t.noncancer,t.ambiguous,t.groups.Fibroblast.n,t.otherLabel].map(v=>fmt(v))]}))+`<p>GSE103322 has ${fmt(d.genes)} genes and ${fmt(d.cells)} cells. The cancer flag defines malignant cells independently of the annotation column. The prefixed fibroblast label stays separate. Inverting the transformation across all genes yields ${fmt(d.tpmRange[0],1)} to ${fmt(d.tpmRange[1],1)} TPM per cell. ${refs(["hnfile","puram"])}</p>`)}
  ${details("Follow the tumor labels into the CAF subset",`<p>All gene measurements match the second release exactly, but that release refines cell labels. After the tutorial exclusions the primary cohort has 404 cancer-associated fibroblasts (CAFs) and 1,388 malignant cells. The sample breakdown belongs to this narrower cohort.</p>${sampleTable(ligand)}${gotoCase("E","See the matched cells →")} ${refs(["nnexpr","nncase"]) }`)}
  ${note("Positive expression with a zero trimean","A few positive measurements affect the detection fraction. When three quartiles are all zero, their weighted average is zero.")}`;
}
function sampleTable(g) {
  return table("Tutorial tumor support for "+g,["Tumor","CAF cells",g+" + CAFs","Mean TPM in CAFs","Malignant cells","R1 and R2 +"],D.context.samples.map((s,i)=>["T"+pad(i+1),s.CAF.n,s.CAF.positive[g],fmt(s.CAF.tpm[g],2),s.Malignant.n,s.Malignant.joint]))+
    '<p class="muted">T labels index tumors only within this table. R1 and R2 denote TGFBR1 and TGFBR2 in malignant cells.</p>';
}
