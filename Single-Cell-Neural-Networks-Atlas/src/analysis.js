const trialKeys={full:baseMethods,quarter:["pca25","scvi25","scanvi25"],law:["scvi","scviz"],seed:["scvi","scvi2","scanvi","scanvi2"]};
const studyMetrics={f1:"Macro-F1",accuracy:"Accuracy",common_f1:"Common labels",reject_f1:"With rejection",ece:"Calibration error"};
function experiment(){
  const kinds=[["donor","Held-out donor"],["site","Held-out site"],["cell","Random cells"]];
  const kind=choice("kind",["donor","cell","site"],"donor");
  const variant=kind==="donor"?choice("variation",Object.keys(trialKeys),"full"):"full";
  const metric=choice("metric",Object.keys(studyMetrics),"f1");
  const keys=trialKeys[variant], records=metrics(keys[0],kind);
  const descriptions={
    f1:"Each class contributes equally within a split. Only truths supported by a fitting label enter the score.",
    accuracy:"Fraction of all test cells correctly classified, including unsupported truths in the denominator.",
    common_f1:`Average F1 for the subset of ${R.common.length} shared donor labels present in each test split. False positives from other supported labels still count.`,
    reject_f1:"Scores below a threshold chosen on calibration cells count as misses on the supported test set.",
    ece:"Ten-bin expected calibration error on supported test cells. Smaller is better."
  };
  const sensitivity={
    full:"PCA and scVI use the same logistic probe. scANVI adapts a pretrained scVI model with labels.",
    quarter:"Each fold exposes labels on 2,686–2,692 fitting cells, at least one annotated cell per class. The smaller labeled loader cycles during scANVI training. Some categories have fewer than three labeled fitting cells, which can destabilize their estimates. Calibration labels remain available and the design presupposes the taxonomy.",
    law:"Only the observation law changes in scVI. Both versions use the same genes, latent dimension, classifier and calibration design.",
    seed:`The second fit uses seed 194123 in place of 194122 on the same partitions and genes. Against the original PCA score of ${fmt(score("pca",metric),4)}, the two scVI differences are ${sign(score("scvi",metric)-score("pca",metric),4)} and ${sign(score("scvi2",metric)-score("pca",metric),4)}. Two runs give little information about the full distribution.`
  };
  const target={
    donor:"Each row is a new donor. All samples from that donor stay together.",
    cell:"Cells from a donor can appear on both sides. This is a within-collection interpolation check.",
    site:"Every donor at the withheld site is removed from the reference. Only five fitting donors remain. Site composition and training size also change. Donor G contributes different cells to all four site tests."
  };
  const label={donor:"Donor",site:"Site",cell:"Block"}[kind];
  const refOnly=records.reduce((s,r)=>s+r.unknown,0);
  const c=delta("scanvi","pca");
  return head("Marrow study","Cell-type transfer across donors",
    `scANVI scored higher than PCA with logistic regression in ${c.wins} of ${c.n} donor rotations by supported macro-F1. The target is agreement with deposited annotations. Their recovery cannot validate cell identity independently.`)+studyNav()+
    `<section class="experiment"><div class="filters">${switcher("kind",kinds,kind,"Holdout unit")}
    ${pick("metric","Score",Object.entries(studyMetrics),metric)}
    ${kind==="donor"?pick("variation","Comparison",[["full","All fitting labels"],["quarter","¼ fitting labels"],["law","NB and ZINB"],["seed","Two seeds"]],variant):""}</div>
    <div class="pair results-view">
      <div><div class="eyebrow">${label} average · ${records.length} splits</div><h2>${studyMetrics[metric]}</h2>
      ${barPlot(keys.map(k=>[k,score(k,metric,kind)]),1)}
      <p>${descriptions[metric]} ${target[kind]}</p><p class="small">${sensitivity[variant]}</p>
      <p class="small"><strong>${refOnly} of ${count(records.reduce((s,r)=>s+r.n,0))}</strong> test cells have no matching fitting label. ${records.reduce((s,r)=>s+r.cal_only,0)} of them have a match in calibration.</p></div>
      <figure class="plot">${legend(keys)}${foldPlot(keys,metric,kind)}
       <figcaption>Paired positions within each ${label.toLowerCase()}. The horizontal axis is expanded to show differences. Vertical offsets separate overlapping marks.</figcaption></figure>
    </div>
    ${detail("Values, supported classes and test denominators",gridTable("Per-split "+studyMetrics[metric],[label,"Test","Supported","Classes",...keys.map(k=>names[k])],records.map((r,i)=>[r.fold,r.n,r.known,metric==="common_f1"?r.common_n:r.classes,...keys.map(k=>fmt(metrics(k,kind)[i][metric],4))])))}
    </section>
    <section class="ruled"><div class="pair"><div><div class="eyebrow">Primary analysis · all fitting labels</div>
      <h2>The effect of changing the representation</h2>
      <p>Replacing PCA with the scVI posterior mean changes mean macro-F1 by ${sign(delta("scvi","pca").mean)}. Replacing that frozen probe with scANVI changes both the classifier and the representation. This comparison cannot isolate the classifier alone.</p>
      <p>Two checks reverse the scVI–PCA difference. Averaging F1 over the ${R.common.length} labels found in every donor gives <a href="#study?metric=common_f1">${sign(score("scvi","common_f1")-score("pca","common_f1"))}</a>. Rerunning scVI at seed 194123 against the original PCA gives <a href="#study?variation=seed">${sign(score("scvi2")-score("pca"))}</a> across all eligible labels. The first check changes the target. The second varies training randomness and refits the probe.</p>
      <p class="small">The interval resamples paired test-donor differences without refitting. The nine training sets overlap. Treat the interval as a sensitivity to donor weighting, with limited precision.</p></div><div>
      ${gridTable("Paired donor differences",["First minus second","Mean Δ","2.5%","97.5%","Wins"],R.contrasts.slice(0,3).map(r=>[names[r.first]+" − "+names[r.second],sign(r.mean),sign(r.low),sign(r.high),r.wins+"/"+r.n]))}
      <p class="small">The majority-class baseline scored ${fmt(score("majority"))} macro-F1 and ${pct(score("majority","accuracy"))} accuracy.</p></div></div></section>
    ${labelWeights()}${classDrill()}${calibrationView()}${zeroCheck()}
    <div class="body-text">${sources(["design","geo","samples","scanvi","predict","posterior",...find(models,"scanvi").sources.slice(-2)])}</div>
    <div class="actions">${jump("#proteins","Hidden antibody panel","solid")}${jump("#design","Sampling and protocol")}${jump("#python?file=compare.py","Recalculate scores")}</div>`;
}
function labelWeights(){
  const rows=metrics("pca").map((a,i)=>{
    const b=metrics("scvi")[i],c=metrics("scanvi")[i];
    const parts=m=>{
      const shared=(m.common_f1-a.common_f1)*a.common_n/a.classes;
      return [shared,m.f1-a.f1-shared];
    };
    return [a.fold,a.classes,...parts(b),...parts(c)];
  });
  const [shared,rest,sa,sb]=[2,3,4,5].map(i=>mean(rows.map(r=>r[i])));
  const e=rows.find(r=>r[0]==="E");
  return `<section class="ruled"><div class="eyebrow">Annotation coverage · original seed</div>
    <h2>Where the reversal comes from</h2>
    <div class="pair"><div><p>The ${R.common.length} labels present in all nine sampled donors contribute <b>${sign(shared,4)}</b> to scVI’s mean difference from PCA. The remaining eligible labels contribute <b>${sign(rest,4)}</b>. The second term outweighs the first.</p>
    <p class="small">Shared status describes this sample. A label can be common in one donor and absent in another. The comparison cannot establish which biological populations are intrinsically difficult to classify.</p></div>
    <div>${gridTable("Contributions to mean macro-F1 difference",["Δ vs PCA","Shared","Other","Sum"],[["scVI",shared,rest],["scANVI",sa,sb]].map(([k,a,b])=>[k,sign(a,4),sign(b,4),sign(a+b,4)]))}</div></div>
    ${detail("Derivation and all donor contributions",`<p>For donor d with K eligible labels, add the class F1 differences within each group and divide both sums by K. For E, the ${R.common.length} shared labels carry ${R.common.length}/${e[1]} of the original weight. scVI contributes ${sign(e[2],5)} from this set and ${sign(e[3],5)} from the others, giving ${sign(e[2]+e[3],5)} over all ${e[1]}. Round after summation.</p>
    <p>The shared-label sensitivity instead divides the first sum by ${R.common.length} and omits the second. Both analyses retain false positives from all supported truths. Each donor receives equal weight.</p>
    ${gridTable("Donor contributions · difference from PCA",["Donor","K","scVI shared","scVI other","scANVI shared","scANVI other"],rows.map(([d,k,...v])=>[d,k,...v.map(t=>sign(t,5))]))}`)}
    </section>`;
}
function classDrill(){
  const folds=metrics("pca").map(r=>r.fold), fold=choice("fold",folds,folds[0]);
  const rows=R.label_counts.filter(r=>r.fold===fold);
  const labs=rows.filter(r=>r.method==="pca").sort((a,b)=>a.n-b.n||a.label.localeCompare(b.label));
  const label=choice("label",labs.map(r=>r.label),labs[0].label);
  const samples=baseMethods.map(m=>rows.find(r=>r.method===m&&r.label===label)),a=samples[0];
  const f1=r=>r.supported?2*r.tp/(r.n+r.predicted):null;
  return `<section class="ruled">
    <div class="eyebrow">Class-level evidence · primary analysis</div><h2>Rare labels change the denominator</h2>
    <div class="filters">${pick("fold","Donor",folds,fold)}${pick("label","Reference label",labs.map(r=>[r.label,r.label+" · n = "+r.n]),label)}</div>
    <div class="pair"><div>
    <p><b>${esc(label)}</b> occurs in ${a.n} sampled test cells and ${a.n_train} fitting cells. ${a.supported?"Within a donor each eligible class has the same weight, even if only one cell carries its label.":"This class cannot be predicted from the fitting vocabulary. Its cells count against all-cell accuracy and are excluded from supported macro-F1."}</p>
    <p class="small">Predicted counts refer to supported test truths. The reference labels may reflect antibody signals unavailable to an RNA-only classifier.</p></div>
    <div>${gridTable("Selected label · donor "+fold,["Model","Observed","Predicted","Correct","F1"],samples.map(r=>[names[r.method],r.n,r.predicted,r.tp,fmt(f1(r))]))}
    ${a.supported?detail("Calculation for PCA",`<p>F1 = 2TP / (observed + predicted) = 2 × ${a.tp} / (${a.n} + ${a.predicted}) = ${fmt(f1(a),4)}. The sum in the denominator equals 2TP + FP + FN.</p>`):""}</div></div></section>`;
}
function calibrationView(){
  const method=choice("cal",baseMethods,"scanvi"),rows=metrics(method),sum=k=>rows.reduce((s,r)=>s+r[k],0);
  return `<section class="ruled pair">
    <div><div class="eyebrow">Confidence · primary analysis</div><h2>Rejection has a cost</h2>
    ${switcher("cal",baseMethods.map(k=>[k,names[k]]),method,"Confidence model")}
    <p>At a cutoff set by the lowest tenth of supported calibration confidence, ${names[method]} rejected <b>${sum("unknown_rejected")} of ${sum("unknown")}</b> test cells without a fitted label and ${count(sum("missed"))} of ${count(sum("known"))} with one.</p>
    <p>Counting rejected supported cells as misses changes macro-F1 from ${fmt(score(method))} to ${fmt(score(method,"reject_f1"))}. A low maximum probability is an imperfect flag for an unseen type. Donor E contributes 45 of the 55 unsupported cells, so this check depends heavily on one person.</p>
    ${detail("Calibration and the ten bins",`<p>Choose a temperature on a separate donor by minimizing supported log loss. The mean donor expected calibration error is ${fmt(score(method,"ece"))}. Within a donor it is Σᵦ (nᵦ / n) |accuracyᵦ − confidenceᵦ|. The figure pools cells within each bin for display, so its pooled discrepancy can differ from that donor average.</p>`)}
    </div>
    <figure class="plot">${reliability(method)}<figcaption>${names[method]} · supported donor-test cells pooled in 0.1-wide bins. Circle area increases with bin size. Below the diagonal, confidence exceeds accuracy.</figcaption></figure></section>`;
}
function zeroCheck(){
  const available=["depth","label","site"],axis=choice("stratum",available,"depth");
  const rows=R.checks.filter(r=>r.stratum===axis);
  const levels=unique(rows.map(r=>r.level)).sort();
  const level=choice("level",levels,axis==="label"&&levels.includes("CD14+ Mono")?"CD14+ Mono":levels[0]);
  const get=k=>rows.filter(r=>r.level===level&&r.likelihood===k),nb=get("nb"),zi=get("zinb");
  return `<section class="ruled pair"><div><div class="eyebrow">Posterior predictive check</div><h2>Reconstructing the zero fraction</h2>
    <p>Both models see the observed RNA and selected-gene depth of each test cell. A single replicate from each posterior predictive distribution tests the plausibility of sparsity conditional on those measurements. It cannot establish held-out gene prediction.</p>
    <p class="small">Depth quartiles are within donor. Q1 has the lowest selected-gene depth. Site and label strata require 20 cells per donor to display. Means give contributing donors equal weight.</p></div>
    <div><div class="filters">${pick("stratum","Group by",[["depth","RNA depth"],["label","Cell label"],["site","Collection site"]],axis)}
    ${pick("level","Stratum",levels,level)}</div>
    ${gridTable("Fraction of entries equal to zero",["Quantity","Donors","Mean"],[["Observed",nb.length,pct(mean(nb.map(r=>r.observed)))],["NB draw",nb.length,pct(mean(nb.map(r=>r.predicted)))],["ZINB draw",zi.length,pct(mean(zi.map(r=>r.predicted)))]])}
    ${jump("#likelihood","Compare the likelihoods")}</div></section>`;
}

const panelMethods=["mean","ridge","total"];
const panelScore=(key,rows=R.markers)=>mean(rows.map(r=>r[key]));
function proteins(){
  const markers=unique(R.markers.map(r=>r.marker)).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
  const marker=choice("marker",markers,"CD14");
  const rows=R.markers.filter(r=>r.marker===marker);
  const units=choice("units",["scaled","counts","mean"],"scaled");
  const suffix={scaled:"",counts:"_rmse",mean:"_expected"}[units];
  const label={scaled:"RMSE / fitting SD",counts:"RMSE in counts",mean:"Predicted mean count"}[units];
  const folded=rows.map(r=>r.fold),fold=choice("fold",folded,folded[0]),a=rows.find(r=>r.fold===fold);
  const wins=R.markers.filter(r=>r.total<r.ridge).length;
  const exceptions=markers.filter(m=>{const subset=R.markers.filter(r=>r.marker===m);return panelScore("total",subset)>=panelScore("ridge",subset)});
  const across=markers.length-exceptions.length;
  const values=panelMethods.map(k=>[k,panelScore(k+suffix,rows)]);
  const best=rows.filter(r=>r.total<r.ridge).length;
  return head("Marrow study","Predicting a hidden antibody panel",
    `With all test antibodies hidden, totalVI had lower standardized error than ridge for ${across} of ${markers.length} markers after averaging over donors. Across individual donor–marker pairs, it had lower error in ${count(wins)} of ${count(R.markers.length)}.`)+studyNav()+
    `<div class="pair">
    <div><div class="eyebrow">Original analysis · CITE-seq</div><h2>Predict the measured count</h2>
    <p>Antibody-derived tag (ADT) counts contain specific and background signal. The scoring target is the deposited count, including both components. A prediction of foreground protein alone would be on a different scale.</p>
    <p>Ridge had a smaller average error for ${exceptions.map(m=>`<a href="${link("proteins",{marker:m})}">${esc(m)}</a>`).join(", ")}. These are descriptive comparisons across correlated markers.</p>
    <p>The constant comparator predicts each marker’s paired fitting mean. Ridge regression uses RNA principal components. All three approaches have access to exactly the same paired cells.</p></div>
    <figure class="plot"><div class="figtitle">Mean standardized error · all markers</div>
    ${barPlot(panelMethods.map(k=>[k,panelScore(k)]),Math.max(...panelMethods.map(k=>panelScore(k)))*1.06)}
    <figcaption>Root mean square error (RMSE) divided by that marker’s paired fitting standard deviation, then averaged across equally weighted donors and markers. Shorter bars indicate less error.</figcaption>
    </figure></div>
    ${panelWeighting()}
    <section class="ruled" id="marker-comparison">
    <div class="eyebrow">Across donors</div><h2>Marker-specific error and bias</h2>
    <div class="filters">${pick("marker","Antibody",markers,marker)}${switcher("units",[["scaled","Scaled error"],["counts","Count error"],["mean","Mean counts"]],units,"Measurement scale")}</div>
    <div class="pair">
    <div><h3>${esc(marker)}</h3><p>For ${esc(marker)}, totalVI has lower RMSE than ridge in ${best} of ${rows.length} donors. Across donors the observed mean ranges from ${fmt(Math.min(...rows.map(r=>r.observed)),2)} to ${fmt(Math.max(...rows.map(r=>r.observed)),2)} counts.</p>
    <p class="small">${units==="mean"?"A good mean can conceal large errors for individual cells. The observed target here averages "+fmt(panelScore("observed",rows))+" counts.":"The fitting SD is the same for all methods within a row. The scale changes between donors because the paired reference changes."}</p></div>
    <figure class="plot"><div class="figtitle">${esc(marker)} · ${label}</div>${barPlot(values,Math.max(...values.map(r=>r[1]))*1.06)}
    <figcaption>Means across donors. The bars share a scale within this panel, which adjusts to the chosen marker and unit.</figcaption></figure></div>
    ${gridTable(marker+" · "+label,["Donor","Cells","Observed mean","Fitting SD","Mean model","Ridge","totalVI"],rows.map(r=>[r.fold,count(r.n),fmt(r.observed),fmt(r.ref_sd),...panelMethods.map(k=>fmt(r[k+suffix]))]))}
    ${detail("From residuals to a standardized error",`${pick("fold","Donor",folded,fold)}
    <p>For ${esc(marker)} in ${fold}, let yᵢ be the measured count and ŷᵢ the totalVI prediction for cell i. The sum of squared errors is approximately ${fmt(a.total_rmse**2*a.n,2)} counts² over ${count(a.n)} cells.</p>
    <div class="equation">RMSE = √[Σᵢ (yᵢ − ŷᵢ)² / ${a.n}] = ${fmt(a.total_rmse,4)}<br>Scaled error = ${fmt(a.total_rmse,4)} / ${fmt(a.ref_sd,4)} ≈ ${fmt(a.total,4)}</div>
    <p>The fitted mean and SD come from paired training cells alone. The observed test mean is ${fmt(a.observed,3)} and the predicted mean is ${fmt(a.total_expected,3)}. Their signed difference, prediction minus observation, is ${sign(a.total_expected-a.observed)} counts.</p>`)}
    </section>
    <section class="ruled pair"><div>
    <h2>What the encoder could see</h2>
    ${gridTable("Panel availability",["Subset","Cells","RNA","ADT input"],[["Paired fit","8,064","Measured","Measured"],["Masked fit","2,688","Measured","Absent"],["Test","1,536","Measured","Absent"]],"words")}
    <p>The calibration donor is excluded from the panel comparison. In each fitting set a random quarter of rows is assigned to a separate RNA-only batch. Complete panels are masked with zeros, and the model excludes their protein likelihood. This is different from observing one zero in an assayed panel.</p></div>
    <div><h2>Decoding on the paired scale</h2>
    <p>totalVI encodes the test RNA under the missing-panel batch and decodes into the paired batch. Sixteen posterior draws are averaged with background and learned antibody efficiency included. No test ADT library size enters the encoder or the scaling.</p>
    <p>Ridge uses 16 standardized RNA components, α = 1 and predictions clipped at zero. The error includes depth shifts, differences in background and RNA–protein discordance. Masking within a shared assay cannot establish transport to another laboratory or panel.</p>
    ${sources(["protein","mask","design","matrix"])}</div></section>
    <div class="actions">${jump("#model/totalvi?vs=multivi","Compare paired models","solid")}${jump("#python?file=marker.py","Recalculate marker errors")}${jump("#downloads","All marker estimates")}</div>`;
}
function design(){
  const splits=metrics("pca");
  const unsupported=splits.reduce((s,r)=>s+r.unknown,0),cal=splits.reduce((s,r)=>s+r.cal_only,0);
  const costs=unique(R.costs.map(r=>r.method)).map(k=>{
    const rows=R.costs.filter(r=>r.method===k);
    const range=q=>{const v=rows.map(r=>r[q]);return unique([Math.min(...v),Math.max(...v)]).map(count).join("–")};
    return [names[k]||k,rows.length,range("parameters"),fmt(mean(rows.map(r=>r.seconds)),1),range("process_peak_mib")];
  });
  return head("Marrow study","Samples, splits and estimands",
    "The 12 CITE-seq samples represent nine people. One contributed cells at all four sites. Splitting by library would let cells from that person enter both fitting and test sets.")+studyNav()+
    `<div class="pair"><div><div class="eyebrow">GSE194122 · Bone marrow mononuclear cells</div><h2>Donors across assays</h2>
    <p>The ${ref("geo","series summary")} describes 12 donors. Counting distinct identifiers in the ${ref("samples","38 GEO sample records")} yields ten across assays, in agreement with the ${ref("design","study report")}. The processed CITE-seq file contains nine. Donor letters are arbitrary.</p>
    ${gridTable("Recount by modality",["Sample records","Records","People"],[["CITE-seq RNA + ADT",12,9],["Multiome RNA",13,10],["Multiome ATAC",13,10]])}
    <p class="small">Eleven site–donor pairs appear in both assays. This overlap establishes shared people and sites. It does not pair individual cells across the two assays.</p></div>
    <div>${gridTable("Processed CITE-seq and sampled test cells",["Donor","Available","Sites","Draw","Labels"],C.flow.map(r=>[r.fold,count(r.cells),r.sites,count(r.sampled),r.labels]).concat([["Total",count(C.cells),C.sites,count(C.draw),C.labels_in_draw]]))}
    <p class="small">Site and label totals count distinct values. Sampling was uniform within each donor without replacement, before splitting, at seed 194122. No additional biological filtering or relabeling.</p></div></div>
    ${detail("Count integrity and original partitions",`<p>Each processed row carries RNA and ADT measurements. The count layer has ${count(C.genes)} RNA features and ${C.proteins} proteins. The ${C.shared_names} shared names stay distinct by modality. Median total counts were ${count(C.median_counts[0])} for RNA and ${count(C.median_counts[1])} for ADT. Row keys were unique. Site and donor fields agreed with the submitted sample records.</p>
    <p>The deposited train, IID holdout and test groups contain ${count(C.original_split.train)}, ${count(C.original_split.iid_holdout)} and ${count(C.original_split.test)} cells. The present analysis pools them for new donor rotations. It does not reproduce a competition score.</p>
    <p><a href="${esc(C.source)}">Processed archive ↗</a> · SHA-256</p><code>${C.compressed_sha256}</code>${sources(["geo","matrix","terms","samples","design"]) }`)}
    <div class="two-notes">
    <section class="note"><h3>One donor, one vote</h3><p>Fit on seven people (10,752 cells), calibrate on the next after the test donor in cyclic order and hold out the remaining person. All sites from one person move together. The training set supports ${count(C.draw-unsupported)} of ${count(C.draw)} test labels. Of ${unsupported} unsupported cells, ${cal} have a label seen only in calibration for that split and ${unsupported-cal} have one seen in neither reference nor calibration.</p>
    <p>Macro-F1 averages eligible classes within each test donor and then people equally. The ${R.common.length} common classes supply a sensitivity to changes in label composition. The reference annotations can include information from markers and clustering beyond what is available at prediction.</p>${sources(["design","geo"])}</section>
    <section class="note"><h3>Exposure and transformations</h3><p>Rank fitting genes by variance of log(1 + counts per 10,000) using the full RNA depth. Keep 768 per split. Recompute depth within those genes. Fit randomized PCA on their log-normalized values and the neural models on their integer counts. Both representations have 16 coordinates.</p>
    <p>Neither donor, site nor query labels enter the models. There is no query adaptation. Only the antibody analysis has a batch indicator, for panel availability. Calibration tunes probe regularization, temperature and rejection separately from training.</p></section>
    <section class="note"><h3>Training and calibration</h3>
    <p>Train scVI for 40 epochs with 128 hidden units, batches of 256 and 10 epochs of KL warm-up. Adapt scANVI for 20 epochs with one warm-up epoch. Standardize the 16 PCA or scVI coordinates on fitting cells before applying a multinomial logistic probe. Select the first calibration macro-F1 maximum over C = 0.01, 0.1, 1.</p>
    <p>Use the lowest supported calibration log loss over temperatures 0.5, 0.75, 1, 1.5, 2 and 3. A secondary rule rejects confidence below the lower empirical tenth percentile on supported calibration cells. Minority-class prevalence can change both choices.</p>${sources(["loss","scanvi","predict"])}</section>
    <section class="note"><h3>Two stress tests</h3>
    <p>Nine equal random blocks allow donors on both sides. The interpolation score uses the original split sizes. In the four site tests, discard other-site cells of all donors appearing at the test site. Reserve one remaining donor for calibration. Training size, donor mix and measurement site change together. Donor G contributes different cells to each site test, inducing dependence even across test sites.</p>
    <p>Paired percentile intervals resample test donors with replacement 20,000 times at seed 194122. They condition on the fitted models. Their training sets overlap, and nine people provide little resolution in the tails.</p></section></div>
    ${detail("Fold-specific calibration and predictions outside the test vocabulary",gridTable("Supported calibration for the primary analysis",["Test","Probe","C","Temp.","Cutoff","Calls outside test labels"],baseMethods.flatMap(k=>metrics(k).map(r=>[r.fold,names[k],r.C??"—",r.temperature,fmt(r.threshold,4),r.reference_only_calls])))+"<p>A call to a fitting class absent from that donor’s supported truths contributes a false negative for the true class. It does not add another class to the average.</p>")}
    ${detail("CPU fits, parameter counts and memory",gridTable("Neural stages across comparisons",["Model","Fits","Module parameters","Mean s","Peak MiB"],costs)+`<p>Times are per training stage on CPU. The counts include trainable module parameters. They exclude the auxiliary discriminator in the totalVI training plan. Peak memory is cumulative for the process up to that stage, including data and earlier fits. These numbers cannot isolate model-specific memory use.</p>`)}
    <div class="actions">${jump("#study","Donor results","solid")}${jump("#proteins","Paired test")}${jump("#downloads","Protocol and data")}</div>`;
}

function pooledError(rows,k){
  const numerator=rows.reduce((s,r)=>s+r.n*r[k+"_rmse"]**2,0);
  return Math.sqrt(numerator/rows.reduce((s,r)=>s+r.n,0));
}
function panelWeighting(){
  const rows=R.markers,excluded=rows.filter(r=>r.marker!=="CD71");
  const type=choice("weight",["scaled","average","pooled","exclude"],"pooled");
  const aggregation={
    scaled:["Mean standardized RMSE",k=>panelScore(k),"Every donor–marker error is divided by its paired training SD before averaging. This was the prespecified panel score."],
    average:["Mean RMSE · counts",k=>panelScore(k+"_rmse"),"Each marker and donor contributes one count RMSE. The square root is taken before averaging."],
    pooled:["Pooled RMSE · counts",k=>pooledError(rows,k),"Pool squared residuals across all cells and markers, then take one square root. Large count errors dominate."],
    exclude:["Pooled RMSE without CD71 · counts",k=>pooledError(excluded,k),"Omitting CD71 isolates its influence. The omission was chosen after looking at the errors. It is a diagnostic, with no change to the primary analysis."]
  };
  const [title,calc,explain]=aggregation[type];
  const values=panelMethods.map(k=>[k,calc(k)]);
  const share=k=>rows.filter(r=>r.marker==="CD71").reduce((s,r)=>s+r.n*r[k+"_rmse"]**2,0)/rows.reduce((s,r)=>s+r.n*r[k+"_rmse"]**2,0);
  return `<section class="ruled"><div class="eyebrow">Post hoc sensitivity · error weighting</div><h2>One marker changes the pooled result</h2>
   <div class="pair"><div>
   <p>Ridge has lower pooled count RMSE even though totalVI has lower mean standardized error. <a href="#proteins?marker=CD71">CD71</a> accounts for ${pct(share("ridge"))} of all squared error for ridge and ${pct(share("total"))} for totalVI. It has the largest mean observed count in this panel.</p>
   <p>${explain}</p>
   ${detail("Recover a pooled error from the table",`<p>For donor d and marker m, let e be count RMSE and n the number of test cells. Then n × e² is the sum of squared residuals for that row. For method j, pooled RMSE = √[Σ n e² / Σ n]. All ${count(rows.length)} rows have n = ${count(rows[0].n)}.</p><p>For ridge this gives √${fmt(pooledError(rows,"ridge")**2,2)} ≈ ${fmt(pooledError(rows,"ridge"),3)} counts. For totalVI it gives √${fmt(pooledError(rows,"total")**2,2)} ≈ ${fmt(pooledError(rows,"total"),3)}. A different weighting defines a different target.</p>`)}</div>
   <figure class="plot">
   ${switcher("weight",[["scaled","Scaled"],["average","Mean raw"],["pooled","Pooled raw"],["exclude","Omit CD71"]],type,"Error weighting")}
   <div class="figtitle">${title}</div>${barPlot(values,Math.max(...values.map(r=>r[1]))*1.04)}
   <figcaption>Lower is better within the chosen comparison. Each bar begins at zero. The scaled quantity is dimensionless.</figcaption>
   </figure></div></section>`;
}
