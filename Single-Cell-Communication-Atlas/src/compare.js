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
    TGFB2:"A TGFBR1 link passes NicheNet’s receptor screen. CellChat treats TGFBR1 and TGFBR2 as required members of one assembly. Changing the trimean to a trimmed mean yields a small score for that assembly but it remains outside the strict cutoff.",
    CXCL12:"ACKR3 links the two views. The results share cells and prior knowledge, so they are complementary analyses rather than independent confirmations.",
    TGFB3:"This ligand has higher mean CAF RNA than TGFB2 but a lower program rank. The SCC9 experiment used TGF-β3. Neither comparison identifies a unique source in vivo.",
    TGFB1:"The CAF mean falls below the ligand cutoff. Removing the sender requirement makes TGFB1 eligible in the separate sender-agnostic analysis. The focused score should stay unavailable.",
    INHBA:"A receptor passing the NicheNet screen can be only one member of an activin receptor assembly. Inspect the individual CellChat rows before interpreting the program rank.",
    BMP8A:"One ligand connects to several alternative receptor assemblies. Its activity is evaluated once for this receiver program."
  })[gene];
  return `${note("Exactly the same cells","404 CAFs → 1,388 malignant cells across ten tumor labels. All 5,902 cell keys, 23,686 gene rows and expression values agreed across releases before selection. Both methods exclude the 111 rows with ambiguous symbol mappings for this comparison.")}
    ${controls(select("gene","Ligand",["TGFB2","CXCL12","INHBA","BMP8A","TGFB3","TGFB1"],gene),select("model","CellChat summary",runNames,model))}
    <div class="two comparison">
    ${panel("CellChat · route evidence",`<div class="big-value">${good.length} <em>of ${active.length} tested</em></div><p>Positive CAF → malignant interactions with p &lt; 0.05. A separate row can exist for each assembly.</p>
      ${table("CellChat assembly scores",["Required receptor genes","Score","Shuffle","Status"],ids.map(id=>{const z=calc(id);return [setButton("complex",id,esc(d.links[id].receive.join(" + ")),id===focus),z.value==null?"—":small(z.value),z.p==null?"—":fmt(z.p,2),z.state]}))}
      <p class="muted">Input · ln(1 + TPM / 10). Secreted signaling. ${runNames[model]} with 100 label permutations.</p>`)}
    ${panel("NicheNet · response evidence",`<div class="big-value plum-text">${row?row.rank+' <em>of '+n.matched.length+' ligands</em>':"Ineligible"}</div><p>One ${gene} score for the malignant p-EMT program and this background.</p>
      <div class="key-value"><span>Corrected AUPR</span><b>${row?fmt(row.corrected,5):"Unavailable"}</b></div>
      <div class="key-value"><span>Ligand mean in CAFs</span><b>${fmt(n.evidence[gene].caf,2)} TPM</b></div>
      <h4>Eligible receptor links</h4><p>${available.length?available.map(k=>flag(k,"violet")).join(" "):"Sender outside the expression screen"}</p>
      <p class="muted">Input · mean TPM ≥ 15. ${fmt(n.info.matchedBackground)} background genes and ${fmt(n.info.matchedUniverse)} evaluation rows. The external signature retains ${e.outside.join(", ")} as a program gene.</p>
      ${gotoCase("D","Compare with the original tutorial →","?gene="+gene)}`,"violet-card")}
    </div>
    ${note("Read the difference",answer+" Never average these scores. "+refs(["ccdb","nncase","nnsets","cccode"]),"warn")}
    <section>${blockTitle("Sensitivity","What changes the result?","Select a receptor row in the left panel to compare that specific route. NicheNet’s matched score stays fixed.")}
    ${sub?`<h3>${gene} → ${sub.receive.join(" + ")}</h3>
    ${table("One-at-a-time CellChat sensitivity",["Setting","Ligand in CAFs",...sub.receive.map(k=>k+" in receiver"),"Score","Shuffle","Status"],Object.entries(runNames).map(([k,l])=>{
      const run=d.runs["tumor-"+k], z=scoreInfo(run,focus,i,j);
      return [l,small(run.expression[gene]?.[i]),...sub.receive.map(a=>small(run.expression[a]?.[j])),small(z.value),z.p==null?"—":fmt(z.p,2),z.state];
    }))}
    <p class="muted">Gene summaries use the package’s maximum-rescaled signaling matrix. Dashes mark unavailable or unexported summaries. Cofactors enter after the gene summaries. The weighted run multiplies by group fractions.</p>`:"<p>No secreted row is available in this database view.</p>"}
    ${details("Audit both candidate universes",`<p>The CellChat tumor model screened ${current.tested.length} interaction definitions in both directions and within groups. The matched NicheNet model ranks ${n.matched.length} ligand columns. ${shared.length} exact ligand names appear in both tested sets. Complex ligands keep their native names. A name match does not establish a common receptor definition.</p><p>${shared.map(esc).join(", ")}</p>`)}
    ${details("Check tumor coverage before pooling",sampleTable(gene))}
    ${details("Interpret four possible patterns",table("Conceptual interpretation",["Route","Program","A question to ask"],[
      ["Retained","High rank","Do independent protein or perturbation measurements support the same route?"],
      ["Retained","Low rank","Is the response delayed, different from the chosen program or missing from the prior?"],
      ["Weak","High rank","Is a required subunit sparse, or could another ligand generate the program?"],
      ["Weak","Low rank","Is the assay informative enough to exclude the route?"]
    ])+"<p>These are conceptual combinations. An unavailable score has no high or low category.</p>")}
    </section>`;
}
