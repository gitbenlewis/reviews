function caseCards(){
  return `<div class="cards">
    <a class="card case-card" href="#wine">${mark('Machine learning')}<h2>Wine classification after compression</h2>
    <p>Three principal components and all 13 measurements make the same two errors in 36 held-out wines.</p><strong>Explore UCI Wine →</strong></a>
    <a class="card case-card" href="#airway">${mark('Bioinformatics')}<h2>Paired airway expression</h2>
    <p>Two runs from N061011 change position if the cell line contributes to the axes. Four paired shifts answer a separate question.</p><strong>Explore airway →</strong></a></div>`;
}
function casesPage(){
  return `${lead('Case studies','Prediction and paired comparisons','Public measurements support different analyses depending on the split, the design and the quantity being estimated.')}${caseCards()}
    ${block('Methods by objective',table('What to calculate and what to check',['Objective','Method','Audit'],[
      ['Recover a point','Direct solve','Shape, rank and residual'],
      ['Fit a response','QR or SVD','Aᵀe and stability of the fit'],
      ['Compress variation','Centered PCA','Discarded energy and tied directions'],
      ['Make a prediction','Training transforms and a classifier','Validation, baseline and an untouched test set'],
      ['Compare paired responses','Additive line design','Within-pair differences and estimability'],
      ['Inspect a neighborhood','Union graph and a walk','Components, edge sensitivity and probability mass']
    ],'words')+`<div class="row">${jump('exercise',10,'Reproduce both comparisons')}${go('sources','Read methods and sources')}</div>` )}`;
}
const wcase=result.wine, bio=result.airway;
function confusion(key){
  const r=wcase.results[key];
  return table(({pca:'Selected PCA',full:'All features',majority:'Majority'})[key]+' · rows are true cultivars',
    ['True','Predict 1','Predict 2','Predict 3','Recall'],r.confusion.map((row,i)=>[i+1,...row,pct(r.recall[i])]));
}
function wineValidation(){
  const w=wcase;
  return table('Pooled out-of-fold results · training rows only',['Method','Balanced accuracy','Selection role'],w.scores.map((score,k)=>[
    k===0?'Majority':k===w.names.length?'Full features':'Rank '+k,pct(score),
    k===w.chosen?'Selected':k===0||k===w.names.length?'Baseline':Math.abs(score-w.scores[w.chosen])<1e-12?'Tied at best':'Candidate']));
}
function wineAudit(){
  const w=wcase;
  return `<p>The selected projection and full-feature baseline make the same two mistakes on this split. Both misclassify two cultivar 2 wines as cultivar 3. A tie on one modest test set cannot establish equal performance on new samples.</p>
  <p>Balanced accuracy gives each class the same weight. For the selected rank it is (12/12 + 12/14 + 10/10)/3, or ${pct(w.results.pca.balanced)}. Ordinary accuracy gives each wine the same weight, so it is 34/36. The metrics answer different questions. ${cites([17])}</p>`;
}
function wineTest(){
  const w=wcase;
  return `<h2>Fixed test comparison</h2>${metrics([['Majority',pct(w.results.majority.balanced)],['Rank '+w.chosen,pct(w.results.pca.balanced)],['Full features',pct(w.results.full.balanced)]])}
    <p>Each percentage is balanced accuracy on the same ${w.test.length} rows. The full baseline works directly in standardized feature space.</p>
    ${confusion('pca')}${confusion('full')}${confusion('majority')}${wineAudit()}
    <label for="wine-id">Inspect a held-out row</label>
    <select id="wine-id">${w.test.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select><div id="wine-row" aria-live="polite">${wineRow(0)}</div>
    ${details('All test IDs and decisions',table('Test set only',['ID','True','Majority','PCA','Full'],w.test.map((s,i)=>[s,w.truth[i],w.results.majority.prediction[i],w.results.pca.prediction[i],w.results.full.prediction[i]])))}`;
}
function wineRow(i) {
  const w=wcase, m=w.model, z=w.standardized[i],v=m.axes.map(row=>row.slice(0,w.chosen));
  const axes=tr(v), scores=mv(axes,z);
  const d=m.centers.map(c=>norm(sub(scores,mv(axes,c))));
  const pred=d.indexOf(Math.min(...d))+1;
  return `${metrics([['Truth',w.truth[i]],['Nearest centroid',pred],['Scores',vector(scores,3)]])}
    ${table('Distance in the selected subspace',['Cultivar','Euclidean distance'],d.map((v,c)=>[c+1,fmt(v)]))}
    ${details('Training scaler and the held-out row',table('Original units and standardized coordinates',['Feature','Raw','Fit μ','Fit SD','z'],
      w.names.map((name,j)=>[name,fmt(z[j]*m.sd[j]+m.mean[j]),fmt(m.mean[j]),fmt(m.sd[j]),fmt(z[j])])) )}`;
}
function winePage(){
  const w=wcase;
  return `<div class="case">${crumb('Cases','cases')}${lead('UCI Wine','Three components preserve the same two errors','On 36 held-out wines, rank three and all 13 features misclassify W062 and W119. Both are cultivar 2 wines assigned to cultivar 3. Mean recall across classes is 95.24% for either model.')}
    ${metrics([['Observations',w.train.length+w.test.length],['Training',w.train.length],['Held out',w.test.length]])}
    <p>Aeberhard and Forina’s Wine data supply observed chemical measurements from Italy. The split and the nearest-centroid analysis are original calculations. The ID, cultivar and fold are excluded from the feature matrix. ${sourceLink(15,'UCI Wine data')} ${cites([15,17])}</p>
    ${block('Training and held-out wines',`<p>Shuffle within each class with seed 1701. Reserve the nearest whole number to one fifth of each class. Deal the other IDs cyclically into five validation folds within class. The resulting IDs are saved in <code>wine.csv</code>.</p>
    <p>Within each fold, subtract the fit mean and divide by the fit sample SD. Learn PCA on these fit rows. Project class centroids and held-out rows with the same axes. Predict the nearest centroid in Euclidean distance, breaking exact ties by lower class number. ${cites([8,14,16])}</p>
    ${details('Check the fitting partitions',table('One example of fold-specific scaling',['Fold','Fit n','Held n','Alcohol μ','Alcohol SD'],w.validation.map(f=>[f.fold,f.fit,f.held,fmt(f.mean[0]),fmt(f.sd[0])])) )}`)}
    ${block('Rank selection by validation',`<p>Pool out-of-fold predictions. Score ranks 1–12 by mean class recall and choose the smallest tied maximum. Baselines are shown for context and excluded from rank selection. ${cites([17])}</p>
      <label for="wine-rank">Rank for the validation comparison</label><select id="wine-rank">${seq(12,i=>`<option ${i+1===w.chosen?'selected':''}>${i+1}</option>`).join('')}</select>
      <div id="validation-result" role="status">${validationSummary(w.chosen)}</div>
      ${wineValidation()}<p>The selected training subspace explains ${pct(sum(w.model.shares.slice(0,w.chosen)))} of the standardized training energy after refitting. This percentage was not used for selection.</p>`)}
    ${block('Held-out performance',`<p>After rank selection, refit the scaler, axes and centroids on all training rows. The test table is one saved evaluation. Revisiting it never changes the model or the split.</p>
      <div id="test-result">${wineTest()}</div>`)}
    ${note('Scope of the comparison','The two classifiers tie on balanced accuracy for this fixed test split. That tie does not establish which would generalize better to other samples.')}
    <div class="row">${jump('lab',19,'Low-variance predictive signal')}${jump('exercise',10,'Reproduce the audit')}${downloadLink('examples','Code and data')}</div></div>`;
}
function validationSummary(k){
  return `<p>Rank ${k} has validation balanced accuracy ${pct(wcase.scores[k])}. The fixed rule selects <strong>rank ${wcase.chosen}</strong> using unrounded values.</p>`;
}

function airwayTable(){
  return table('Joined run IDs in assay order · all exclude albuterol',['Run','GEO','Line','dex','Assigned','Transfer'],
    bio.samples.map(r=>[r.run,r.gsm,r.cell,r.dex,r.assigned,r.split]));
}
function pairTable(j){
  return table(`${bio.genes[j]} · log₂(1 + CPM)`,['Line','Untreated','Dex','Dex − untreated'],
    bio.pairs.map(([u,t],i)=>[bio.lines[i],fmt(bio.values[u][j]),fmt(bio.values[t][j]),fmt(bio.differences[i][j])]));
}
function pairView(j){
  const vals=bio.values.map(r=>r[j]), lo=Math.min(...vals), hi=Math.max(...vals);
  const y=v=>hi===lo?90:156-124*(v-lo)/(hi-lo);
  const plot=bio.pairs.map(([u,t],i)=>{
    const x=58+i*98;
    return line(x-20,y(vals[u]),x+20,y(vals[t]),'#536f75','',2.3)+circle(x-20,y(vals[u]),5,'var(--teal)')+
      `<rect x="${x+15}" y="${y(vals[t])-5}" width="10" height="10" fill="var(--rust)"/>`+
      label(x,185,bio.lines[i],'middle',13)+label(x,207,fmt(bio.differences[i][j],3),'middle',13);
  }).join('');
  const avg=mean(bio.differences.map(d=>d[j]));
  return `${fig('Within-line differences from untreated circles to treated squares. Values and signed differences follow.',plot,414,220)}
    <p class="caption">Circle = untreated. Square = dexamethasone. Each segment joins the same cell line. Values below the line names are signed differences. The vertical display spans ${fmt(lo)} to ${fmt(hi)} log₂(1 + CPM).</p>
    ${pairTable(j)}${metrics([['Average difference',fmt(avg,6)],['Fitted dex',fmt(bio.contrast[j],6)],['Rank',bio.rank]])}
    <p>${hi===lo?'All values coincide. This feature offers no separating direction.':'The equal-weight ordinary least-squares coefficient equals the average of the within-line differences for this balanced additive design.'}</p>
    ${details('Trace the count transformation',table('Before and after log₂(1 + 10⁶ × count / assigned)',['Run','Count','Assigned','Transformed'],bio.samples.map((s,i)=>[s.run,D.airway_counts[j][s.run],s.assigned,fmt(vals[i])])) )}`;
}
function airwayScores(set,mirror=false){
  const r=bio[set], ext=set==='transfer';
  // The sign convention must be applied to the matching score and loading.
  const reflect=([a,b])=>[mirror?-a:a,b];
  const x=r.scores.map(reflect), axes=r.axes.map(reflect);
  const i=bio.samples.findIndex(s=>s.run==='SRR1039521');
  const fitted=add(r.mean,mv(axes,x[i]));
  const error=norm(sub(bio.values[i],fitted));
  const scale=157/Math.max(...x.flat().map(Math.abs));
  const px=i=>205+x[i][0]*scale,py=i=>155-x[i][1]*scale;
  let chart=line(32,155,385,155,'#96aab0')+line(205,16,205,294,'#96aab0')+label(378,145,'PC1')+label(227,24,'PC2');
  chart+=bio.pairs.map(([a,b])=>line(px(a),py(a),px(b),py(b),'#728487','4 3')).join('');
  chart+=bio.samples.map((s,i)=>{
    const held=!r.train.includes(i),color=held?'var(--rust)':'var(--teal)';
    const tx=px(i),ty=py(i);
    // Label each run away from its paired point to avoid hiding near-coincident pairs.
    const twin=i%2?i-1:i+1;
    const dir=unit([tx-px(twin),ty-py(twin)]);
    const dx=dir[0]*20,dy=dir[1]*20;
    return (held?circle(tx,ty,9,'none','stroke="var(--rust)" stroke-width="1.6"'):'')+
      (s.dex==='untrt'?circle(tx,ty,4.7,color):`<rect x="${tx-4.5}" y="${ty-4.5}" width="9" height="9" fill="${color}"/>`)+
      label(tx+dx,ty+dy+5,i+1,'middle',16,color);
  }).join('');
  const caption=ext?'Training axes with N061011 projected after fitting':'Exploratory axes fitted on all four lines';
  return `<h3>${caption}</h3>
    <p class="map-summary"><strong>SRR1039521 · N061011 after dexamethasone</strong><br>
      Coordinates ${vector(x[i],4)}. Distance from the fitted center in this plane ${fmt(norm(x[i]),4)}.
      Reconstruction error ${fmt(error,4)} in log₂(1 + CPM) units.
      ${ext?'This pair had no part in the fit.':'The pair now helps define the axes. Its error is an in-sample measure.'}</p>
    ${metrics([['Fitting rows',r.train.length],['PC1',pct(r.shares[0])],['PC2',pct(r.shares[1])]])}
    ${duo(fig(caption+'. Equal scale on both axes. Run numbers match the coordinate table.',chart,410,310),
    `<p>${ext?'Only the six runs from the first three lines set the mean and directions. Outlined markers show both unseen observations. Their own full assigned totals are measured per run. No transformation is refit.':'All eight runs influence the origin and directions. Here the goal is to describe the complete panel. The plot is not a test of transfer.'}</p>
     <p>Lines join untreated circles to dexamethasone squares. Percentages refer to the fitting rows. The error is the length of the 32 residuals after restoring the means. A sign reversal preserves that length.</p>`)}
    ${table(caption,['Point','Run','Line','Dex','PC1','PC2','Role'],bio.samples.map((s,i)=>[i+1,s.run,s.cell,s.dex,...x[i].map(t=>fmt(t)),r.train.includes(i)?'Fit':'Project']))}
    ${details('Inspect the learned directions',table('Panel order · no division by feature SD',['Gene','Mean','Loading 1','Loading 2'],bio.genes.map((name,i)=>[name,fmt(r.mean[i]),...axes[i].map(x=>fmt(x))])))}`;
}
function airwayPage(){
  return `<div class="case">${crumb('Cases','cases')}${lead('GSE52778 · Paired airway expression','Reversing an axis preserves the fit. Adding the pair changes it.','The first component accounts for 79.21% of variation in six training runs. When both N061011 runs enter the fit, the share becomes 72.57% of variation in all eight. These percentages use different denominators.')}
    <div class="provenance">Original analysis of human airway smooth muscle · ${sourceLink(20,'Himes et al., Methods')} ${sourceLink(21,'GSE52778')} ${cites([18,19,20,21])}</div>
    ${block('One cell line outside the fit',`<p>Each row represents a run. Each column contains log₂(1 + counts per million assigned) for one of the first 32 genes in Bioconductor’s <code>airway</code> object. Subtract each training mean, leave the columns unscaled and project onto the first two right singular vectors. ${cites([6,8,14,19])}</p>
      <div class="projection-controls">
      <div><label for="fit-set">Rows used to fit the map</label>
      <select id="fit-set"><option value="transfer">Three training lines</option><option value="exploratory">All lines for exploration</option></select></div>
      <label class="box"><input type="checkbox" id="mirror-axis">Reverse PC1 scores and loadings</label></div>
      <div id="map" aria-live="polite">${airwayScores('transfer')}</div>`)}
    ${block('Assay and metadata alignment',`<p>The original <code>airway</code> 1.34.0 counts pair untreated and dexamethasone runs without albuterol. This analysis excludes the separate <code>gse</code> object and Salmon estimates. Each GSM maps to one run. Matching SRR identifiers recovers the pairs even though the metadata file reverses their order. ${sourceLink(33,'GEO series matrix (GZIP)')} ${sourceLink(32,'ENA runs (TSV)')} ${cites([32,33])}</p>${airwayTable()}
    ${details('See the paired design',matrix('~ cell + dex · N61311 and untrt as reference',bio.design,bio.samples.map(r=>r.run),['Intercept',...bio.lines.slice(1),'trt'],'Run'))}`)}
    ${block('The paired contrast uses all four lines',`<p>For ENSG00000000003 the mean shift is −0.4489 log₂(1 + CPM) units across four pairs. Here N061011 contributes to the estimate regardless of the map setting. Each run uses its own assigned total across all 63,677 genes. Multiplying the fraction by one million gives CPM. The first 32 genes retain their package order, including recorded zeros. The model fits one baseline per line and a common treatment shift. ${cites([19,22])}</p>
      <label for="gene">Gene ID</label><select id="gene">${bio.genes.map((g,j)=>`<option value="${j}">${g}</option>`).join('')}</select><div id="pairs" aria-live="polite">${pairView(0)}</div>`)}
    ${note('Limits of the comparison','Four lines, library composition and an arbitrary panel constrain interpretation. The calculation supplies no differential-expression test or estimate of patient benefit.','warning')}
    <div class="row">${jump('lab',20,'Audit a simulated expression plot')}${jump('exercise',8,'Project the pair in Python or R')}${downloadLink('examples','Code and data')}</div></div>`;
}
