function mapSVG(mode,i,j,marker,radius) {
  const spots=D.spatial.spots,col=mode==="fine"?3:2,L=1<<marker,R=1<<(marker+1);
  const xy=spots.map(s=>[s[1]*5,s[0]*Math.sqrt(3)*5]);
  const range=k=>[Math.min(...xy.map(a=>a[k])),Math.max(...xy.map(a=>a[k]))];
  const [x1,x2]=range(0),[y1,y2]=range(1);
  const linked=new Set(), lines=[];
  spots.forEach((s,a)=>{
    if(s[col]!==i||!(s[4]&L))return;
    spots.forEach((t,b)=>{
      if(a===b||t[col]!==j||!(t[4]&R))return;
      if(3*(s[0]-t[0])**2+(s[1]-t[1])**2<=4*radius**2){
        linked.add(a);linked.add(b);
        lines.push(`<line x1="${xy[a][0]}" y1="${xy[a][1]}" x2="${xy[b][0]}" y2="${xy[b][1]}"/>`);
      }
    });
  });
  const graphics=spots.map((s,q)=>{
    const a=s[col]===i,b=s[col]===j,[x,y]=xy[q];
    const color=a&&b?"#85573b":a?"#147c71":b?"#724e94":"#d5dcd7";
    const on=a&&(s[4]&L)||b&&(s[4]&R);
    return `<circle cx="${x}" cy="${y}" r="${a||b?3.6:2.7}" fill="${a||b?on?color:"#fff":color}" stroke="${linked.has(q)?"#8e340c":color}" stroke-width="${linked.has(q)?1.5:1}"/>`;
  }).join("");
  return `<figure class="map"><svg viewBox="${x1-9} ${y1-9} ${x2-x1+18} ${y2-y1+18}" role="img" aria-label="One anterior cortex array. ${lines.length} directed pairs have positive measurements at both ends."><g stroke="#e0773b" stroke-width="1.8" stroke-opacity=".64">${lines.join("")}</g>${graphics}</svg>
    <figcaption>${i===j?"Brown · shared label":"Teal · source label. Violet · receiver label."} Filled spots have the relevant RNA. Orange links show paired detections. Gray spots are outside the selected groups. The array row increases downward.</figcaption></figure>`;
}
function spatialPage() {
  const d=D.spatial,mode=pick("resolution",["broad","fine"]),groups=d[mode],a=pick("a",groups,"Astro"+(mode==="fine"?"-1":""));
  const b=pick("b",groups,"L2/3 IT"+(mode==="fine"?"-1":"")),i=groups.indexOf(a),j=groups.indexOf(b),key=i*groups.length+j;
  const names={Ptn:"Ptn → Ptprz1",Cx3cl1:"Cx3cl1 → Cx3cr1",Dll1:"Dll1 → Notch1"};
  const ligand=pick("marker",Object.keys(names)),m=d.genes.indexOf(ligand),receptor=d.genes[m+1];
  const radius=number("radius",1,2,1),s=d.support[mode+radius],[v,mean,low,high]=s[ligand][key],n=s.adjacent[key];
  const stats=(z,k)=>{const spots=d.spots.filter(r=>r[mode==="fine"?3:2]===z);return [groups[z],spots.length,d.genes[k],spots.filter(t=>t[4]&(1<<k)).length]};
  const chosen=[stats(i,m),stats(j,m+1)];
  return `${controls(select("resolution","Spot annotation",{broad:"8 broad labels",fine:"14 finer labels"},mode),select("a","Source region",groups,a),action("swap-map","⇄ Reverse"),select("b","Receiving region",groups,b),select("marker","Candidate RNA pair",names,ligand))}
    <div class="split">${toggle("radius","Maximum array distance",{"1":"Nearest neighbors","2":"Within two pitches"},String(radius))}
    <small>Anterior section · ${fmt(d.spots.length)} spots · relative array distances</small></div>
    ${metrics(metric("Eligible neighbors",fmt(n),"Directed spot pairs"),metric("Both ends positive",fmt(v),n?pct(v,n)+" of eligible":"No eligible neighbors","rust"),metric("Local shuffle mean",fmt(mean,1),fmt(d.permutations)+" layouts","violet"),metric("Central 95% range",fmt(low)+"–"+fmt(high),"Shuffled counts"))}
    <div class="two map-grid">
      ${mapSVG(mode,i,j,m,radius)}
      <div>${panel("From "+a+" to "+b,`${table("Spot support",["Label","Spots","RNA","Positive"],chosen)}
        <p>A candidate pair needs ${ligand} RNA in the source spot and ${receptor} RNA in a different receiving spot within the chosen radius.</p>
        <p>${!n?"The two groups have no eligible neighbors here. Try a wider radius or change the labels.":!v?"There are neighbors but no pairs with both measurements positive.":"The observed count is "+(v<low?"below":v>high?"above":"inside")+" this local shuffle range. This is a descriptive comparison within one section."}</p>`)}
        ${note(ligand==="Dll1"?"Contact requires finer resolution":ligand==="Ptn"?"A diffusible candidate":"Two forms of a signal",({Dll1:"A Notch interaction requires membrane proximity. Adjacent spots cannot establish direct contact.",Ptn:"PTN can interact with receptor phosphatase Z. A second ring explores a longer reach without claiming a transport mechanism.",Cx3cl1:"Fractalkine can be membrane-associated or soluble. The RNA measurement cannot distinguish the active form."})[ligand]+" "+refs([{Ptn:"ptn",Cx3cl1:"fractalkine",Dll1:"dll"}[ligand]]),"warn")}
      </div>
    </div>
    ${details("Read the same evidence as a table",table("Supported directions from the selected source",["Receiver","Adjacent","Positive pair","Shuffle mean","Central 95%"],groups.map((k,t)=>{
      const offset=i*groups.length+t,[o,e,l,h]=s[ligand][offset];return [setButton("b",k,k,t===j),s.adjacent[offset],o,fmt(e,1),l+"–"+h];
    })))}
    ${details("Geometry, shuffling and limitations",`<p>Spatial RNA comes from the counts layer of the public tutorial’s Spatial assay. A detection is a count above zero. Active spot identities supply the broad labels and cellchat_clusters the finer labels. The map uses actual row and column indices, with no cell segmentation or tissue image.</p>
      <p>Two spots are neighbors when 0 &lt; 3 × Δrow² + Δcolumn² ≤ 4 × radius². At most six neighbors occur at one pitch and eighteen at two. The complete array has 6,112 and 17,812 directed pairs respectively. Multiple neighbors may share a spot.</p>
      <p>Within this single anterior section we group spots into ${d.tiles} occupied tiles using floor(row/12) and floor(column/20). We move each label together with its detection profile within a tile for 199 layouts using seed 29. This preserves local composition while breaking exact placement. The range uses nearest 2.5th and 97.5th percentiles. We recompute the number of neighbors in each layout, so it can differ from the observed denominator.</p>
      <p>No matched scale file was used. Distances stay in pitches. These summaries are independent of the CellChat spatial model and the separate SpatialCellChat package. No inference crosses tissue sections. ${refs(["brainfile","spaceranger","ccsp","spatialchat"])}</p>`)}`;
}
function validationPage() {
  const r=pick("claim",["none","source","response","isoform"]);
  const claims=[
    ["source","Fibroblasts supplied the active TGF-β2 in these tumors.","The site and sender remain unresolved. Seek spatially resolved source evidence and source-specific dependence, while considering other cells and ligands."],
    ["response","SCC9 cells showed a p-EMT response to TGF-β3 in the reported experiment.","This keeps the ligand, outcome and model aligned with Figure 4G–I. Tumor data and the ligand ranking motivate a separate hypothesis."],
    ["isoform","The study independently validates TGFB2 as the specific driver.","The illustrated exposure used TGF-β3. A pathway inhibitor cannot distinguish the ligand isoforms, and a predictive rank cannot supply that missing comparison."]
  ];
  const chosen=claims.find(([k])=>k===r);
  return `<div class="two">
    ${panel("The tumor observation",`<p>The original study found p-EMT features near the invasive edge and described proximity to cancer-associated fibroblasts. Its malignant cells retained epithelial features. The atlas RNA example uses dissociated cells, so it cannot locate a particular pair.</p>${refs(["puram","hnfile"]) }`)}
    ${panel("The cell-line experiment",`<p>In SCC9, TGF-β3 exposure increased the p-EMT score and pathway inhibition reduced it relative to vehicle. The investigators also examined invasion. The ligand in the illustrated experiment was <b>TGF-β3</b>.</p>${link(bySource.puramfig,"Read Figure 4G–I")} ${refs(["puramfig"]) }`,"violet-card")}
  </div>
  <section class="challenge">${blockTitle("Your interpretation","Which claim is justified?")}
  ${claims.map(([k,value],i)=>setButton("claim",k,letter(i)+" · "+value,k===r,"choice")).join("")}
  ${chosen?note(r==="response"?"Supported by the experiment":"This goes beyond the evidence",chosen[2],r==="response"?"":"warn"):""}</section>
  <section>${blockTitle("Evidence review","Keep each claim with its measurement")}
    ${table("Strength and limits of evidence",["Evidence","What it supports","What is missing"],[
      [gotoCase("A","RNA in primary tumors"),"218 of 1,112 fibroblasts have TGFB2 RNA. "+refs(["hnfile"]),"Active ligand, secretion and location"],
      [gotoCase("B","Curated interaction"),"TGFBR1 and TGFBR2 define a candidate assembly. "+refs(["ccdb"]),"Receptor assembly and engagement on a specific cell"],
      [gotoCase("D","Program ranking"),"TGFB2 ranks first in the CAF-focused screen. "+refs(["nncase"]),"Ligand specificity and independent evidence"],
      [link(bySource.puram,"Tissue localization"),"Anatomical opportunity near the invasive edge. "+refs(["puram"]),"Actual transport, binding and direction"],
      [link(bySource.puramfig,"SCC9 experiment"),"Pathway responsiveness in one cell-line context. "+refs(["puramfig"]),"Endogenous source and TGF-β2 dependence in human tissue"]
    ],"wrap-text")}
    ${note("TGFBI is a different gene","TGFBI is part of the response signature. Its measured expression and prior links help describe the receiver program. They cannot identify which TGF-β isoform or sender supplied a signal. "+refs(["nnexpr","nnv2","puram"]))}
    ${details("A defensible results paragraph",`<p>In primary head and neck tumors, 213 of 1,427 malignant cells had detectable TGFBR1 and TGFBR2 transcripts. In the more specific ten-tumor tutorial cohort, NicheNet ranked TGFB2 first among 212 CAF-compatible ligands for the partial EMT signature. A matched CellChat trimean analysis assigned zero to the CAF-to-malignant TGFB2–TGFBR1/TGFBR2 route. These findings support investigating TGF-β signaling. Other ligands, alternative sources and a shared tissue environment remain plausible. Distinguishing these explanations requires evidence resolving the active isoform and its endogenous source. ${refs(["hnfile","nnexpr","nncase","cccode","puramfig"])}</p>`,true)}
  </section>`;
}
