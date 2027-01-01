function comparePage() {
  const d=D.chat, n=D.nichenet, e=D.context;
  const gene=pick("gene",["TGFB2","CXCL12","INHBA","BMP8A","TGFB3","TGFB1"]);
  const model=pick("model",Object.keys(runNames));
  const current=d.runs["tumor-"+model], i=current.groups.indexOf("CAF"),j=current.groups.indexOf("Malignant");
  const ids=Object.keys(d.links).filter(k=>d.links[k].ligand===gene&&d.links[k].category==="Secreted Signaling");
  const row=n.matched.find(t=>t.ligand===gene);
  const calc=k=>scoreInfo(current,k,i,j);
  const good=ids.filter(k=>calc(k).value>0&&calc(k).p<.05);
  const active=ids.filter(k=>current.tested.includes(k));
  const focus=pick("complex",ids,good[0]||active[0]||ids[0]);
  const sub=d.links[focus];
  const shared=uniq(current.tested.map(k=>d.links[k].ligand)).filter(l=>n.matched.some(t=>t.ligand===l));
  const available=e.matched[gene]||[];
  const answer=({
    TGFB2:"Only TGFBR1 passes NicheNet’s receptor screen. CellChat’s trimean gives four zeros. The 10% trimmed mean retains only ACVR1 + TGFBR1 + TGFBR2. The shorter database label TGFB2_ACVR1_TGFBR1 omits the last required subunit. TGFBR1 + TGFBR2 alone scores 0.000230 with p = 0.26.",
    CXCL12:"ACKR3 links the two views. The results share cells and prior knowledge, so they are complementary analyses rather than independent confirmations.",
    TGFB3:"This ligand has higher mean CAF RNA than TGFB2 but a lower program rank. The SCC9 experiment used TGF-β3. Neither comparison identifies a unique source in vivo.",
    TGFB1:"The CAF mean falls below the ligand cutoff. Removing the sender requirement makes TGFB1 eligible in the separate sender-agnostic analysis. The focused score should stay unavailable.",
    INHBA:"A receptor passing the NicheNet screen can be only one member of an activin receptor assembly. Inspect the individual CellChat rows before interpreting the program rank.",
    BMP8A:"One ligand connects to several alternative receptor assemblies. Its activity is evaluated once for this receiver program."
  })[gene];
  return `${note("Exactly the same cells","404 cancer-associated fibroblasts (CAFs) → 1,388 malignant cells across ten tumor labels. The <a class=\"evidence-link\" href=\"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE103322\">GEO matrix</a> matched the <a class=\"evidence-link\" href=\"https://zenodo.org/records/3260758\">NicheNet release</a> on 5,902 cell keys, 23,686 gene rows and all expression values. Both models exclude 111 rows with ambiguous symbol mappings.")}
    ${controls(select("gene","Ligand",["TGFB2","CXCL12","INHBA","BMP8A","TGFB3","TGFB1"],gene),select("model","CellChat summary",runNames,model))}
    <div class="two comparison">
    ${panel("CellChat · route evidence",`<div class="big-value">${good.length} <em>of ${active.length} tested</em></div><p>Positive CAF → malignant scores with unadjusted p &lt; 0.05 per assembly.</p>
      ${table("CellChat assembly scores",["Required receptor genes","Score","Shuffle","Status"],ids.map(id=>{const z=calc(id);return [setButton("complex",id,esc(d.links[id].receive.join(" + ")),id===focus),z.value==null?"—":small(z.value),z.p==null?"—":fmt(z.p,2),z.state]}))}
      <p class="muted">Input · ln(1 + TPM / 10). Secreted signaling. ${runNames[model]} with 100 permutations of cell labels. CellChat assigns p = 1 to zero scores. A shuffle value of 0.00 means no shuffled score strictly exceeded the observed one. It cannot establish certainty or replication across tumors.</p>`)}
    ${panel("NicheNet · response evidence",`<div class="big-value plum-text">${row?row.rank+' <em>of '+n.matched.length+' ligands</em>':"Ineligible"}</div><p>One ${gene} score for the malignant partial epithelial-to-mesenchymal transition (p-EMT) program. The corrected area under the precision–recall curve (AUPR) measures target enrichment above the background rate.</p>
      <div class="key-value"><span>Corrected AUPR</span><b>${row?fmt(row.corrected,5):"Unavailable"}</b></div>
      <div class="key-value"><span>Ligand mean in CAFs</span><b>${fmt(n.evidence[gene].caf,2)} TPM</b></div>
      <h4>Eligible receptor links</h4><p>${available.length?available.map(k=>flag(k,"violet")).join(" "):"Sender outside the expression screen"}</p>
      <p class="muted">Input · mean TPM ≥ 15. ${fmt(n.info.matchedBackground)} background genes and ${fmt(n.info.matchedUniverse)} evaluation rows. The external signature retains ${e.outside.join(", ")} as a program gene.</p>
      ${gotoCase("D","Compare with the original tutorial →","?gene="+gene)}`,"violet-card")}
    </div>
    ${note("Receptors and target genes",answer+" "+refs(["ccdb","nncase","nnsets","cccode"]),"warn")}
    ${gene==="TGFB2"?`<p><b>Evidence that could separate the alternatives.</b> <a class="evidence-link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5878932/#F4">Puram et al., Figure 4G–I</a> report a response to TGF-β3 in SCC9 cells. A response specific to TGF-β2 that depended on ACVR1 would help distinguish the three-subunit prediction from the two-subunit alternative. Neither RNA score shows protein release or receptor assembly in a tumor.</p>`:""}
    <section>${blockTitle("Sensitivity","Sensitivity to the model","Select a receptor row in the left panel to compare that specific route. NicheNet’s matched score stays fixed.")}
    ${sub?`<h3>${gene} → ${sub.receive.join(" + ")}</h3>
    ${table("One-at-a-time CellChat sensitivity",["Setting","Ligand in CAFs",...sub.receive.map(k=>k+" in receiver"),"Score","Shuffle","Status"],Object.entries(runNames).map(([k,l])=>{
      const run=d.runs["tumor-"+k], z=scoreInfo(run,focus,i,j);
      return [l,small(run.expression[gene]?.[i]),...sub.receive.map(a=>small(run.expression[a]?.[j])),small(z.value),z.p==null?"—":fmt(z.p,2),z.state];
    }))}
    <p class="muted">Gene summaries use the package’s maximum-rescaled signaling matrix. Dashes mark unavailable or unexported summaries. Cofactors enter after the gene summaries. The weighted run multiplies by group fractions.</p>`:"<p>No secreted row is available in this database view.</p>"}
    ${details("Audit both candidate universes",`<p>The CellChat tumor model screened ${current.tested.length} interaction definitions in both directions and within groups. The matched NicheNet model ranks ${n.matched.length} ligand columns. ${shared.length} exact ligand names appear in both tested sets. Complex ligands keep their native names. A name match does not establish a common receptor definition.</p><p>${shared.map(esc).join(", ")}</p>`)}
    ${details("Check tumor coverage before pooling",sampleTable(gene))}
    ${details("Interpret four possible patterns",table("Conceptual interpretation",["Route","Program","Interpretation"],[
      ["Retained","High rank","Independent protein or perturbation measurements can test the proposed route."],
      ["Retained","Low rank","The response could be delayed, outside the chosen program or absent from the prior."],
      ["Weak","High rank","A required subunit may be sparse. Another ligand could produce the same program."],
      ["Weak","Low rank","Low sensitivity can leave the route unresolved."]
    ])+"<p>These are conceptual combinations. An unavailable score has no high or low category.</p>")}
    </section>`;
}
