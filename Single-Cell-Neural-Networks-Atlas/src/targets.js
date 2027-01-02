function plate(name,kind){
  const inferred=kind==="estimate";
  const flow={
    scvi:{
      estimate:[["x","RNA counts"],["qφ","log1p dense"],["m, σ²","state posterior"]],
      sample:[["z","latent state"],["ρ, θ, π","given L,c"],["x","gene counts"]]},
    scanvi:{
      estimate:[["x","RNA counts"],["q(z | x)","state posterior"],["q(y | z)","class vector"]],
      sample:[["y, u","type + state"],["z","given y,u"],["x","gene counts"]]},
    totalvi:{
      estimate:[["x, y","RNA + ADT"],["qφ","shared encoder"],["z","joint state"]],
      sample:[["z, c","state + batch"],["ρ, b, a, π","two decoders"],["x, y","RNA + ADT"]]}
  };
  const cells=flow[name][kind];
  let body=rect(4,4,484,179,"#edf3ee",6);
  body+=txt(18,30,"Cell i","minor","start")+txt(472,30,inferred?"Inference":"Generation","minor","end");
  cells.forEach(([k,label],j)=>{
    const x=[80,244,408][j];
    const words=label.split(" ");
    const split=words.length===2?1:words.length-1;
    const gene=(j===(inferred?0:2));
    const col=gene?"#e1ede9":j===1?"#ffe9d6":"#e3eaf3";
    body+=`<rect x="${x-66}" y="45" width="132" height="118" rx="6" stroke="${gene?"#589883":"#b8bdb7"}" stroke-dasharray="${gene?"4 3":"none"}" fill="${col}"/>`+
      txt(x,82,k,"mathvar")+txt(x,116,words.slice(0,split).join(" "),"module-label")+txt(x,141,words.slice(split).join(" "),"module-label");
    if(j===2)return;
    body+=line(x+66,104,x+94,104,"#284a4b",1.6)+`<path d="M${x+89} 99l6 5-6 5" stroke="#284a4b" fill="none" stroke-width="1.6"/>`;
  });
  return svg(492,187,(inferred?"Inference, ":"Generation, ")+cells.map(r=>r.join(" · ")).join(" to ")+".",body,"plate");
}
function plateView(){
  const k=choice("graph",["scvi","scanvi","totalvi"],"scvi");
  const m=find(models,k);
  const text={
    scvi:["The state is local to a cell","The encoder observes the count vector x. In the observed-depth version L is the row sum on the registered genes. A Gaussian prior governs z. Batch c can enter the decoder. The count law repeats across genes with a gene-specific inverse dispersion θ.","At each gene the decoder supplies a fraction ρ, a component rate Lρ and, for ZINB, a gate π. Changing batch in a prediction requires a batch the model knows."],
    scanvi:["A type variable changes the prior on state","A discrete class y and a continuous within-class variable u generate z. RNA is still generated from z conditional on depth and batch. For classification the encoder estimates z from x and the classifier maps it to a vector over y.","The drawing follows the prediction path. Training also estimates q(u | z, y) for each candidate class. The labeled minibatch adds cross-entropy and can repeat while the larger all-cell loader runs."],
    totalvi:["Two assays share a state","RNA x and antibody counts y enter a shared encoder when both are measured. In the marrow study c denotes panel availability. A missing panel is excluded from protein reconstruction. The diagram follows the shared state and omits auxiliary latent variables.","RNA uses gene-specific fractions. Each antibody has its own background rate b, foreground multiplier a and mixing probability π. Here π is the probability of the background component. Neither component is an extra-zero atom."]}
  return `<section class="ruled"><div class="eyebrow">Inference and generation</div>
    ${switcher("graph",["scvi","scanvi","totalvi"].map(id=>[id,find(models,id).name]),k,"Architecture")}
    <div class="pair"><div><h2>${text[k][0]}</h2>
      <p>${text[k][1]}</p><p>${text[k][2]}</p>
      ${jump("#model/"+k,m.name+" model and sources")}</div>
     <figure class="plot">${plate(k,"estimate")}${plate(k,"sample")}
       <figcaption>Selected dependencies for one cell. Dashed boxes contain a repeated set of measured features. Each stage also uses model parameters shared across cells. The two rows show different conditional distributions.</figcaption></figure></div>
    ${sources(m.sources,m.name+" · code and evidence")}</section>`;
}
const methodRows=[
  ["get_latent_representation","N × d","Gaussian location with give_mean=True. Coordinates can change across fits."],
  ["get_normalized_expression","N × G","Unit-library fractions for standard scVI. Default n_samples = 1. Retaining S > 1 draws gives S × N × G."],
  ["posterior_predictive_sample","N × G × S","Counts with observation noise. The last axis drops for one draw."],
  ["predict(soft=True)","N × K","scANVI probabilities over the fitted vocabulary. No inherent probability for an unknown type."],
  ["differential_expression","Gene × contrast rows","Posterior summaries for the specified groups, effect event and batch treatment."]
];
function worked(m){
  const calc=find(D.calculations,m.id);
  if(!calc)return "";
  return detail(m.name+" · "+calc.title,`<p class="eyebrow">${esc(calc.status)}</p><p>${esc(calc.body)}</p><p>${esc(calc.detail)}</p>`);
}
function outputs(){
  const opts=D.calculations.map(r=>[r.id,find(models,r.id).name]);
  const key=choice("case",opts.map(o=>o[0]),"multivi");
  const m=find(models,key),calc=find(D.calculations,key);
  return head("Inside scVI","From Python call to estimate","A sampled latent state, a decoder fraction and a sampled count have different units. Even the sampling axis changes position between two scVI calls.")+insideNav()+
    `<div class="two-notes">${note("register")}${note("settings")}</div>
    <section class="ruled">
    <div class="eyebrow">Data path · 1.5.3</div>
    <h2>Two outputs can have the same shape</h2>
    <p class="body-text">N cells, G registered genes, d state coordinates, K known classes and S posterior draws. Shapes assume all features and cells are retained. In the marrow study a standard fitting minibatch contains up to 256 cells × 768 genes. Encoder locations and variances each have 16 columns.</p>
    ${gridTable("Selected calls on fitted models",["Python method","Typical shape","Quantity and qualification"],methodRows,"words calls")}
    ${detail("A minibatch through the PyTorch module",`<p>These are the calls used in the untrained two-cell trace. The measured count row is passed unchanged. The inference routine computes its natural log depth before transforming the encoder input.</p>
    ${codeBlock('q = m.inference(x, b)\np = m.generative(z=q["qz"].loc, library=q["library"], batch_index=b)\npx = p["px"]')}
    ${gridTable("Synthetic trace, two cells and five genes",["Object","Shape","Units"],[
     ["x","2 × 5","Counts"],["b","2 × 1","Batch code 0"],['q["library"]',"2 × 1","Natural log of 8 or 6"],['q["qz"].loc',"2 × 2","State coordinates"],["px.scale","2 × 5","Component fractions"],["px.mu","2 × 5","Component means"],["px.mean","2 × 5","Gated expected counts"]
    ],"words")}<p>The trace evaluates the decoder at the posterior location to make every displayed operation reproducible. The fit uses stochastic draws for reconstruction. A mean after a nonlinear transformation generally differs from the transformation of the mean.</p>${jump("#architecture","Tensor diagram")}`)}
    ${sources(["registration","latent","encoder","decoder","normalize","posterior","predict","de","diff"])}
    </section>
    <div class="two-notes">${note("loop")}${note("diff")}</div>
    <section class="ruled" id="terms">
       <div class="eyebrow">Worked calculations · version 1.5.3</div><h2>Loss terms across models</h2>
       ${switcher("case",opts,key,"Worked model")}
       <div class="pair"><div><h3>${esc(calc.title)}</h3><p>${esc(calc.body)}</p>
       ${jump("#model/"+key,m.name+" model")}</div>
       ${callout(calc.status,`<p>${esc(calc.detail)}</p>`)}</div>
       <div class="body-text">${sources(m.sources,m.name+" · evidence for the calculation")}</div>
    </section>
    <div class="actions">${jump("#likelihood","Count likelihoods","solid")}${jump("#downloads","Python and recorded checks")}</div>`;
}
