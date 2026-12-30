function components(info) {
  const proteins=arr=>arr.map(s=>`<b class="subunit">${esc(s)}</b>`).join(" + ");
  const modifiers=Object.entries(info.modifiers);
  return `<div class="complex"><div><small>Ligand</small>${proteins(info.send)}</div><span aria-hidden="true">→</span><div><small>${esc(info.receptor)} · required members</small>${proteins(info.receive)}</div></div>
    <p class="muted">${esc(info.category)} · ${esc(info.pathway)} · Record evidence ${esc(info.evidence||"not specified")}</p>
    ${modifiers.length?table("Modifiers",["Assigned role","Record","Members"],modifiers.map(([k,v])=>[({agonist:"Agonist",antagonist:"Antagonist",activating:"Activating coreceptor",inhibitory:"Inhibitory coreceptor"})[k],esc(v.name),v.genes.map(esc).join(", ")]),"wrap-text"):"<p>No modifier recorded for this interaction.</p>"}`;
}
function receptorPage() {
  const d=D.chat, lig=pick("ligand",["TGFB2","TGFB3","CXCL12","INHBA","BMP8A","CCL19"]);
  const records=Object.keys(d.links).filter(k=>d.links[k].ligand===lig);
  const id=pick("complex",records,lig==="TGFB2"?"TGFB2_TGFBR1_TGFBR2":records[0]);
  const b=pick("sub",["9","0","unknown"]), mod=pick("mod",["1","0.5"]), score=b==="unknown"?null:Math.sqrt(4*Number(b));
  const aliases=pick("names",["raw","map","collision"]);
  return `${controls(select("ligand","Database ligand",["TGFB2","TGFB3","CXCL12","INHBA","BMP8A","CCL19"],lig))}
    <div class="two wide-last">
    ${panel(records.length+" receptor "+(records.length===1?"record":"records"),`<div class="record-list">${records.map(k=>setButton("complex",k,esc(d.links[k].receive.join(" + "))+`<small>${esc(k)}</small>`,k===id,"choice")).join("")}</div><p class="muted">One ligand can participate in multiple assemblies. Only the selected human ligand records are shown.</p>`)}
    ${id?panel(esc(d.links[id].ligand)+" · "+esc(id),components(d.links[id])):panel("No entry","Select a ligand with a curated record.")}
    </div>
    ${note("Read the subunit table",`The human resource contains ${fmt(d.counts[0])} interaction definitions, ${fmt(d.counts[1])} complexes and ${fmt(d.counts[2])} cofactor records. The interaction name can abbreviate the assembly. Modifier roles reproduce this database’s annotation and can depend on context. ${refs(["ccdb","tgfb"])}`)}
    <section>${blockTitle("Illustrative arithmetic","If one component drops out","The two-member assembly uses illustrative group summaries. The modifier below is a simple multiplier for teaching.")}
    ${controls(select("sub","Second required member",{"9":"Measured · 9","0":"Measured · 0",unknown:"Unmeasured"},b),select("mod","Example modifier",{"1":"None · × 1","0.5":"Reduction · × 0.5"},mod))}
    ${metrics(metric("First member","4"),metric("Second member",b==="unknown"?"Unknown":b),metric("Geometric mean",score==null?"Unavailable":score,score==null?"Required input missing":"√(4 × "+b+")","violet"),metric("After modifier",score==null?"Unavailable":score*Number(mod),"Example only","rust"))}
    <p>Two cells with profiles (8, 0) and (0, 18) have group means 4 and 9. Both genes have positive group means. Neither cell contains both transcripts. ${gotoCase("A","Check the measured intersection →","?joint=table")}</p></section>
    <section>${blockTitle("Identifier check","One gene with two names")}
    ${toggle("names","Alias example",{raw:"Source name",map:"Harmonized",collision:"Both names in input"},aliases)}
    ${note(aliases==="collision"?"Stop · duplicate symbol":aliases==="map"?"CXCR7 → ACKR3":"ACKR3 · no exact row",aliases==="collision"?"In this example two source names map to ACKR3. Inspect the feature identifiers before merging. Counting both rows could duplicate evidence.":aliases==="raw"?"An exact lookup for ACKR3 misses the measured row named CXCR7 in the GEO release.":"The original CXCR7 row has 909 positive observations in 1,427 primary malignant cells. ACKR3 and CXCR4 are separate receptor possibilities for CXCL12. Two rows do not imply a required complex.",aliases==="collision"?"warn":"")}
    ${refs(["ackr3","hnfile","ccdb"])} ${gotoCase("E","Compare CXCL12 in matched cells →","?gene=CXCL12")}</section>
    ${details("Audit a change between database releases",`<p>The saved IL2 interaction and the current entry differ in both name and annotated receptor membership. These entries stay separate in the native-ID audit. The saved annotation is a record of the supplied object and should be checked independently before biological interpretation.</p><h3>Saved skin object</h3>${components(d.runs.LS.links.IL2_IL2RA_IL2RB_IL2RG)}<h3>Pinned human database</h3>${components(d.links.IL2_IL2RA_IL2RB)}${refs(["lsfile","ccdb"])}`)}`;
}
