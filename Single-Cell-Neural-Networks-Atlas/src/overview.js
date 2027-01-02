function overview(){
  const a=score("scvi"),b=score("pca"),c=score("scanvi"),ab=delta("scvi","pca");
  const leads=[
    ["#models","Model index","32 methods","Count and topic models, partial labels, spatial mixtures, velocity and multi-omics."],
    ["#architecture","Computation","Inside the encoder","An actual two-cell tensor trace links the likelihood, latent distribution and decoder output."],
    ["#proteins","Paired measurements","A hidden antibody panel","Compare 134 markers after withholding all antibody counts from the test donor."],
    ["#comparison/rna-tokens","Transformers","From counts to tokens","Geneformer, scGPT and scFoundation represent the same four genes differently."],
    ["#comparison/linear-controls","Prediction","When the metric changes","Reconcile contrasting conclusions about linear baselines on overlapping datasets."],
    ["#packages","Software","Python environments","Match import names to release metadata, local execution and spatial migrations."]
  ];
  return `<section class="hero">
    <div><div class="eyebrow">Computational biology <span> / </span> Python</div>
    <h1>Neural networks for single-cell analysis</h1>
    <p class="deck">Across nine marrow donors, scANVI had higher mean macro-F1 for cell labels than PCA with logistic regression. With a matched classifier, scVI trailed PCA at one training seed and led at another.</p>
    ${byline()}
    <div class="actions">${jump("#study","Donor comparison","solid")}${jump("#models","Browse models")}</div></div>
    <figure class="leadfigure">${flowFigure()}<figcaption><b>From molecules to a distribution.</b> Pale bars show the negative binomial mean. Dark bars include the zero gate. The values come from an untrained scVI forward pass. <a href="#architecture">Inspect the tensors →</a></figcaption></figure>
  </section>
  <section class="spotlight"><div><div class="eyebrow">Original analysis · Bone marrow</div>
    <h2>Label transfer to an unseen donor</h2>
    <p>With a logistic classifier, scVI exceeded PCA in <strong>${ab.wins} of ${ab.n}</strong> rotations. The average difference was ${sign(a-b)} macro-F1. With a <a href="#study?variation=seed">second scVI seed</a> it was ${sign(score("scvi2")-b)} against the same PCA. Adapting scVI with supervision, scANVI scored ${sign(c-b)} relative to PCA.</p>
    <p class="small">These are comparisons with deposited annotations on ${count(C.draw)} sampled cells. Probe regularization used a separate calibration donor. Scores depend on the eligible labels, feature set and training budget.</p>
    ${jump("#study","View each donor")}</div>
    <figure class="plot"><div class="figtitle">Mean macro-F1 across donors</div>
    ${barPlot([...baseMethods.map(k=>[k,score(k)]),["majority",score("majority")]])}
    <div class="axis"><span>0</span><span>1</span></div>
    <figcaption>Each donor contributes equally. Each supported label has equal weight within a donor. ${ref("geo","GSE194122")} · <a href="#design">Design and denominators</a></figcaption></figure>
  </section>
  <section class="directory"><div class="section-title"><h2>Methods and evidence</h2>${jump("#downloads","Guide, data and code")}</div>
    <div class="routes">${leads.map(([u,label,h,t])=>`<a href="${u}" class="route"><span class="eyebrow">${label}</span><h3>${h} <span aria-hidden="true">↗</span></h3><p>${t}</p></a>`).join("")}</div></section>
  <div class="boundary"><b>Scope.</b> Critical methods review and original analysis. The inventory follows scvi-tools 1.5.3. The marrow comparison fits scVI, scANVI and totalVI. The other methods are examined through their publications and implementations. <a href="#sources">Evidence and access limits →</a></div>`;
}

function architecture(){
  const tr=D.runtime.trace;
  const i=+choice("cell",["0","1"],"0"), j=+choice("gene",["0","1","2","3","4"],"2");
  const L=tr.counts[i].reduce((a,b)=>a+b,0),mu=tr.mu[i][j],p=tr.pi[i][j];
  const letter=String.fromCharCode(65+j);
  const theta=tr.theta[i][j],prob=p+(1-p)*(theta/(theta+mu))**theta;
  const body=`<div class="pair trace"><div>
      <div class="eyebrow">Untrained scVI · seeded forward pass</div>
      <h2>A zero count can have a positive decoder mean</h2>
      <p>The two artificial cells each contain five genes. A randomly initialized encoder maps each row to two locations and two variances. Decoding the locations gives a distribution over counts for each gene.</p>
      <div class="filters">${switcher("cell",[["0","Cell 1"],["1","Cell 2"]],String(i),"Input cell")}
      ${pick("gene","Gene",["A","B","C","D","E"].map((v,k)=>[String(k),v]),String(j))}</div>
      <div class="equation"><div>Gene ${letter} · observed x = ${tr.counts[i][j]}</div>
      <p>μ = ${L} × ${fmt(tr.fractions[i][j],6)} ≈ <b>${fmt(mu,4)}</b></p>
      <p>E[X | z, L] ≈ (1 − ${fmt(p,6)}) × ${fmt(mu,6)} ≈ <b>${fmt(tr.marginal[i][j],4)}</b></p>
      <p>P(X = 0 | z, L) ≈ <b>${fmt(prob,4)}</b></p></div>
      <p class="small">The highlighted strands indicate the selected gene. The diagram shows connectivity schematically. Line widths carry no weight information.</p></div>
      <figure class="leadfigure">${flowFigure(i,j)}<figcaption>Pale bars mark μ, dark bars the gated mean. The expected count is conditional on the posterior location. These values illustrate shapes and units, with no biological fit.</figcaption></figure></div>`;
  return head("Inside scVI","From counts to a posterior","The encoder conditions on a measurement. The decoder specifies which measurements a latent state could have produced. The two directions share a training objective.")+insideNav()+body+
    gridTable("RNA decoder at the posterior location",["Gene","Counts","Fraction ρ","NB mean μ","Gate π","Inv. dispersion θ","Mean after gate"],tr.counts[i].map((x,k)=>[String.fromCharCode(65+k),x,fmt(tr.fractions[i][k],4),fmt(tr.mu[i][k],4),fmt(tr.pi[i][k],4),fmt(tr.theta[i][k],4),fmt(tr.marginal[i][k],4)]))+
    detail("A zero at the selected gene",`<p>At the selected cell’s posterior location and library size L = ${L}, the NB component mean is ${fmt(mu,5)}, inverse dispersion θ = ${fmt(theta,5)} and gate π = ${fmt(p,5)}.</p><div class="equation">P(X = 0 | z, L) = π + (1 − π) [θ/(θ + μ)]<sup>θ</sup><br>≈ ${fmt(p,5)} + ${fmt(1-p,5)} × ${fmt((theta/(theta+mu))**theta,5)} ≈ ${fmt(prob,5)}</div><p>This probability conditions on a single latent value. Integrating over the cell’s posterior would require an average over latent draws.</p>`)+
    detail("Posterior parameters and reparameterization",`<p>For cell ${i+1}, the encoder returns m = (${tr.location[i].map(v=>fmt(v,4)).join(", ")}) and σ² = (${tr.variance[i].map(v=>fmt(v,4)).join(", ")}). The network uses 8 hidden units, two latent dimensions and seed 912. The first cell has counts (5, 1, 0, 0, 2). The second has (0, 3, 1, 2, 0).</p>
      <p class="math">q(z | x) = N(m, diag σ²) · z = m + σ ⊙ ε</p><p>Each ε coordinate comes from N(0, 1). Setting ε to zero gives the displayed location. Decoder fractions sum to one. Multiplying by the library size produces the component means. The sum after gating can be smaller than the observed depth.</p>${jump("#python?file=likelihood.py","Python calculations")}`)+
    plateView()+
    `<div class="two-notes">${["measurement","encoder","decoder","training","report","mapping"].map(note).join("")}</div>
      <div class="actions">${jump("#outputs","Python outputs","solid")}${jump("#likelihood","Work through the loss")}${jump("#model/scvi?vs=linearscvi","Compare with a linear decoder")}</div>`;
}

function interpretation(){
  return head("Inside scVI","What survives integration","An embedding can remove a technical shift and erase a rare state at the same time. The biological unit and the metric determine which loss is visible.")+insideNav()+
    `<div class="pair"><div>${note("geometry")}</div><div class="plot"><h3>Four batch distances for one cell</h3><p class="small">Illustrative mean distances from the same cell. The two closest batch distances coincide.</p>
    ${gridTable("Local silhouette",["Distance","First map","Second map"],[["Own batch a",1,1],["Nearest other b",1,1],["Other site, batch A",4,40],["Other site, batch B",6,60],["Silhouette",0,0]])}
    <p class="small">A score near zero is compatible with a remote site in both maps. This calculation concerns one cell. It does not establish the global score.</p></div></div>
    <div class="two-notes">${note("replication")}${note("mapping")}</div>
    <h2>Different sources of variation</h2>
    ${gridTable("Different targets for the same RNA matrix",["Method","Contrast","Unresolved dependence"],[
      ["scVI","Batch-conditioned expression","Perfect batch–condition confounding"],
      ["contrastiveVI","Target-enriched latent variation","Choice of background population"],
      ["MrVI","State-specific sample differences","Donor composition and incomplete overlap"],
      ["VI-VS","Feature dependence conditional on other genes","Reliability of the conditional sampler"]
    ],"words")}
    <div class="actions">${jump("#model/mrvi?vs=contrastivevi","Compare sample models")}${jump("#model/vivs","Inspect the conditional test")}</div>`;
}
