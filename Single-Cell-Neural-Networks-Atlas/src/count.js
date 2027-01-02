// NB recurrence uses the same mean and inverse dispersion as the scalar Python calculation.
function mass(mu,theta,gate){
  const p=[(theta/(theta+mu))**theta];
  for(let x=1;x<=10;x++)p.push(p[x-1]*(x-1+theta)/x*mu/(theta+mu));
  const mixed=p.map((v,i)=>(i===0?gate:0)+(1-gate)*v);
  return [...mixed,Math.max(0,1-mixed.reduce((a,b)=>a+b,0))];
}
function massFigure(rows,selected){
  const labels=["NB","ZINB · fixed μ","ZINB · fixed mean"];
  const colors=["#455f87","#b44d27","#007161"];
  const top=Math.ceil(Math.max(...rows.flat())*10)/10;
  const height=p=>p/top*207;
  let body="";
  for(let j=0;j<=4;j++){
    const v=top*j/4,y=248-height(v);
    body+=txt(61,y+5,pct(v,1),"ticks","end")+line(68,y,553,y);
  }
  for(let j=0;j<12;j++){
    const x=88+j*40.5;
    if(selected===j)body+=rect(x-20,31,40,222,"#dae5dc",3);
    rows.forEach((r,k)=>{const h=height(r[j]); body+=rect(x-16+k*11,248-h,9.6,h,colors[k],1)});
    body+=txt(x,270,j<11?j:"11+","ticks");
  }
  const graphic=svg(568,312,"Conditional count probabilities. Bars follow legend order. Numerical values are in the table.",body+txt(68,19,"Probability","caption","start")+txt(300,302,"Observed molecules","caption"));
  return `<div class="legend">${labels.map((s,i)=>`<span><i style="background:${colors[i]}"></i>${s}</span>`).join("")}</div>${graphic}`;
}
function likelihood(){
  const selectNumber=(k,opts,fallback)=>+choice(k,opts.map(String),String(fallback));
  const means=[1,2,4,8,12],thetas=[.5,1,2,5,10],pis=[0,.1,.25,.5,.75],counts=[0,1,2,3,4,5,6,7,8,9,10];
  const mu=selectNumber("mu",means,4),theta=selectNumber("theta",thetas,2),p=selectNumber("pi",pis,.25),x=selectNumber("x",counts,0);
  const adj=mu/(1-p);
  const rows=[mass(mu,theta,0),mass(mu,theta,p),mass(adj,theta,p)];
  const result=rows.map(r=>r[x]),loss=result.map(v=>-Math.log(v));
  const labels=["NB","ZINB · fixed μ","ZINB · fixed mean"];
  const show=v=>v<.00001?v.toExponential(3):fmt(v,5);
  return head("Inside scVI","The cost of a zero",
    "At a negative binomial mean of four and inverse dispersion of two, a zero has probability 1/9. A 25% extra-zero gate raises it to 1/3. Holding the overall mean at four instead gives 37/121.")+insideNav()+
    `<section class="experiment">
    <div class="eyebrow">Illustrative calculation · one gene at fixed state and depth</div>
    <div class="filters">
    ${pick("mu","Baseline mean μ",means.map(String),String(mu))}
    ${pick("theta","Inverse dispersion θ",thetas.map(String),String(theta))}
    ${pick("pi","Extra-zero gate π",pis.map(v=>[String(v),pct(v,0)]),String(p))}
    ${pick("x","Observed count x",counts.map(String),String(x))}
    <a href="#likelihood" data-reset="likelihood">Reset</a></div>
    <div class="pair">
     <div><h2>One count, three likelihoods</h2>
     ${gridTable("Conditional on the same latent state",["Law","NB μ","E[X]","P(X = "+x+")","Cost¹"],labels.map((k,i)=>[k,fmt(i===2?adj:mu,2),fmt(i===1?mu*(1-p):mu,2),show(result[i]),fmt(loss[i],4)]))}
     <p class="small">¹ Negative natural log probability, in nats. The gate adds a point mass at zero. In the middle row this lowers the mean. In the final row the NB rate rises to offset the gate.</p>
     <p>${p===0?"With the gate closed, all three laws coincide.":x===0?`On the fixed-component scale, the gate reduces this zero’s loss by ${fmt(loss[0]-loss[1],4)} nats. An individual zero still cannot reveal its origin.`:`At fixed μ, each positive count incurs an additional −log(1 − π) = ${fmt(-Math.log1p(-p),4)} nats. When the NB rate changes too, this increment depends on the count.`}</p></div>
     <figure class="plot">${massFigure(rows,x)}<figcaption>The shaded column is x = ${x}. Each of the three distributions sums to one including its right tail. The last group collects all counts above ten.</figcaption>
     ${detail("Values for each count",gridTable("Probability mass",["x",...labels],rows[0].map((v,i)=>[i===11?"11+":i,...rows.map(r=>show(r[i]))])))}</figure>
    </div>
    ${detail("Work through the three probabilities",`<p>For NB(μ, θ), the variance is μ + μ²/θ = ${fmt(mu+mu**2/theta,3)}. Begin at zero and use the adjacent-count ratio for each positive count.</p>
      <div class="equation">P₀ = [θ/(θ + μ)]<sup>θ</sup> = (${theta}/${theta+mu})<sup>${theta}</sup> = ${show(rows[0][0])}<br>
       Pₖ = Pₖ₋₁ × (k − 1 + θ)/k × μ/(θ + μ)</div>
      ${x>0?`<p>At k = ${x}, Pₖ = ${show(rows[0][x-1])} × ${fmt((x-1+theta)/x,4)} × ${fmt(mu/(theta+mu),4)} ≈ ${show(result[0])}.</p>`:""}
      <p>Under zero inflation, P(X = x) = π I(x = 0) + (1 − π) Pₓ. The gate probability is the sigmoid of the zero logit. ${p>0?`For π = ${p}, that logit is log[π/(1 − π)] = ${fmt(Math.log(p/(1-p)),4)}.`:"At π = 0 the gate logit approaches negative infinity."}</p>
      <div class="equation">Fixed μ · ${x===0?p:0} + ${1-p} × ${show(result[0])} ≈ ${show(result[1])}<br>
      Fixed E[X] · μ′ = ${mu}/${1-p} ≈ ${fmt(adj,5)}<br>
      ${x===0?p:0} + ${1-p} × ${show(mass(adj,theta,0)[x])} ≈ ${show(result[2])}</div>
      <p>With the starting settings, μ′ = 16/3, θ/(θ + μ′) = 3/11 and P(X = 0) = 1/4 + (3/4)(3/11)² = 37/121. The two gate comparisons answer different questions about the mean.</p>`)}
    ${detail("Minimize the negative evidence lower bound",`<p>Cell i has count vector x, observed depth ℓ and covariates c. The decoder supplies a probability law for every gene conditional on z. Minimize the following per-cell objective over encoder parameters φ and decoder parameters ψ.</p>
      <div class="equation">ℒᵢ = E<sub>qφ(z | x)</sub> [−Σ<sub>g</sub> log p<sub>ψ</sub>(x<sub>g</sub> | z, ℓ, c)]<br>
      + β KL[q<sub>φ</sub>(z | x) ‖ p(z)]</div>
      <p>The reconstruction term sums over genes at each sampled state. For a diagonal Gaussian posterior and a standard normal prior, KL = ½ Σⱼ (mⱼ² + σⱼ² − 1 − log σⱼ²). In one dimension, q = N(1, 1) gives ½(1 + 1 − 1 − 0) = 0.5 nats.</p>
      ${gridTable("One sampled z · one displayed gene · β = 1",["Observation law","−log p(x)","KL","Subtotal"],loss.map((v,i)=>[labels[i],fmt(v,4),"0.5000",fmt(v+.5,4)]))}
      <p>The subtotal isolates one gene and the entire cell-level penalty. Add the other genes’ losses before averaging draws. The penalty enters once per cell. A single z estimates the reconstruction expectation. It cannot determine the optimum of the network.</p>
      <p>At β = 1 this is the negative ELBO. During warm-up a smaller β downweights latent regularization. A latent library size would enter the expectation and add a library-size KL term. The observed-depth calculation has no such term.</p>${sources(["vae","loss","model","decoder"])}`)}
    </section>
    <section class="ruled pair"><div>${note("sampling")}</div><div><h3>Coverage changes the likelihood</h3>
    <p>Consider a methylation count with a fixed binomial probability of 0.2. A zero numerator at zero coverage contributes no information about this probability.</p>
    ${gridTable("Zero is conditional on measurement",["Status","Numerator","Likelihood"],[["Unassayed panel","Absent","Term masked"],["0 reads cover site","0 of 0","0.8⁰ = 1"],["20 reads cover site","0 of 20","0.8²⁰ ≈ 0.01153"]],"words")}
    <p class="small">The binomial illustration treats reads as conditionally independent. Beta-binomial variation changes the positive-coverage probability. <a href="#model/methylvi">MethylVI details →</a></p></div></section>
    <div class="boundary">The starting cases at x = 0, 1 and 4 were checked against scvi-tools 1.5.3 to absolute tolerance 10⁻⁷. Other settings use the recurrence above. ${ref("loss","Training loss")} · ${ref("decoder","Decoder")}</div>
    <div class="actions">${jump("#python?file=likelihood.py","Python calculation","solid")}${jump("#model/autozi?vs=scvi","AUTOZI and scVI")}${jump("#study?variation=law","Marrow likelihood comparison")}</div>`;
}
