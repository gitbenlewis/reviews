function caseCards(){
  return `<div class="cards">
    <a class="card case-card" href="#wine">${mark('Case 01 · Machine learning')}<h2>What does compression cost?</h2>
    <p>Predict a cultivar from 13 chemical measurements. Hold out test wines and see whether compression costs accuracy.</p><strong>Explore UCI Wine →</strong></a>
    <a class="card case-card" href="#airway">${mark('Case 02 · Bioinformatics')}<h2>What changes within a line?</h2>
    <p>Trace counts through a paired design. Project a complete cell line into a map fitted on three others.</p><strong>Explore airway →</strong></a></div>`;
}
function casesPage(){
  return `${lead('Two capstones','What can the model support?','Each investigation starts from public measurements. Use the calculation to test a claim, then audit the limitations.')}${caseCards()}
    ${block('Choose a tool for the question',table('What to calculate and what to check',['Objective','Method','Audit'],[
      ['Recover a point','Direct solve','Shape, rank and residual'],
      ['Fit a response','QR or SVD','Aᵀe and stability of the fit'],
      ['Compress variation','Centered PCA','Discarded energy and tied directions'],
      ['Make a prediction','Training transforms and a classifier','Validation, baseline and an untouched test set'],
      ['Compare paired responses','Additive line design','Within-pair differences and estimability'],
      ['Inspect a neighborhood','Union graph and a walk','Components, edge sensitivity and probability mass']
    ],'words')+`<div class="row">${jump('exercise',10,'Write both audits in E10')}${go('sources','Read methods and sources')}</div>` )}`;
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
  return `<div class="case">${crumb('Cases','cases')}${lead('Case 01 · UCI Wine','Choose the rank before testing','Predict one of three cultivars from 13 measurements. Compare a compressed classifier to a majority guess and a full-feature classifier.')}
    ${metrics([['Observations',w.train.length+w.test.length],['Training',w.train.length],['Held out',w.test.length]])}
    <p>Aeberhard and Forina’s Wine data supply observed chemical measurements from Italy. The exercises add row IDs and partitions. The ID, cultivar and fold are excluded from the feature matrix. ${cites([15])}</p>
    ${block('1. Fix the comparison',`<p>Shuffle within each class with seed 1701. Reserve the nearest whole number to one fifth of each class. Deal the other IDs cyclically into five validation folds within class. The resulting IDs are saved in <code>wine.csv</code>.</p>
    <p>Within each fold, subtract the fit mean and divide by the fit sample SD. Learn PCA on these fit rows. Project class centroids and held-out rows with the same axes. Predict the nearest centroid in Euclidean distance, breaking exact ties by lower class number. ${cites([8,14,16])}</p>
    ${details('Check the fitting partitions',table('One example of fold-specific scaling',['Fold','Fit n','Held n','Alcohol μ','Alcohol SD'],w.validation.map(f=>[f.fold,f.fit,f.held,fmt(f.mean[0]),fmt(f.sd[0])])) )}`)}
    ${block('2. Select by validation',`<p>Pool out-of-fold predictions. Score ranks 1–12 by mean class recall and choose the smallest tied maximum. Baselines are shown for context and excluded from rank selection. ${cites([17])}</p>
      <label for="wine-guess">Your predicted rank</label><select id="wine-guess">${seq(12,i=>`<option>${i+1}</option>`).join('')}</select>
      <button data-validation class="primary">Inspect validation</button><section id="validation-result" tabindex="-1"></section>`)}
    ${block('3. Score the frozen comparison',`<p>After rank selection, refit the scaler, axes and centroids on all training rows. The test table is one saved evaluation. Revisiting it never changes the model or the split.</p>
      <button class="primary" data-test disabled>Reveal test results</button><p id="test-hint">Inspect validation first.</p><div id="test-result" tabindex="-1"></div>`)}
    ${note('Audit question','If two classifiers tie here, have we shown one generalizes better? Identify the split and the metric before answering.')}
    <div class="row">${jump('lab',19,'Try a low-variance counterexample')}${jump('exercise',10,'Reproduce the audit')}${downloadLink('examples','Code and data')}</div></div>`;
}
function showValidation(){
  const k=Number($('#wine-guess').value), w=wcase;
  $('#validation-result').innerHTML=`<p>Your rank ${k} scores ${pct(w.scores[k])} in validation. The declared rule selects <strong>rank ${w.chosen}</strong>. Selection uses unrounded values.</p>
    ${wineValidation()}<p>The selected training subspace explains ${pct(sum(w.model.shares.slice(0,w.chosen)))} of the standardized training energy after refitting. This percentage was not used for selection.</p>`;
  $('#validation-result').focus();
  $('#wine-guess').disabled=true;
  $('[data-validation]').disabled=true;
  $('[data-test]').disabled=false;
  $('#test-hint').textContent='The rank is fixed. You can now compare test predictions.';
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
function airwayScores(set){
  const r=bio[set], ext=set==='transfer', x=r.scores;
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
  return `<h3>${caption}</h3>${metrics([['Fitting rows',r.train.length],['PC1',pct(r.shares[0])],['PC2',pct(r.shares[1])]])}
    ${duo(fig(caption+'. Equal scale on both axes. Run numbers match the coordinate table.',chart,410,310),
    `<p>${ext?'Only the six runs from the first three lines set the mean and directions. Outlined markers show both unseen observations. Their own full assigned totals are measured per run. No transformation is refit.':'All eight runs influence the origin and directions. Here the goal is to describe the complete panel. The plot is not a test of transfer.'}</p>
     <p>Each dashed segment joins a pair. Circles indicate untreated runs and squares indicate dexamethasone. Percentages describe variation in the fitting rows. Axes may differ between fits.</p>`)}
    ${table(caption,['Point','Run','Line','Dex','PC1','PC2','Role'],bio.samples.map((s,i)=>[i+1,s.run,s.cell,s.dex,...x[i].map(t=>fmt(t)),r.train.includes(i)?'Fit':'Project']))}
    ${details('Inspect the learned directions',table('Panel order · no division by feature SD',['Gene','Mean','Loading 1','Loading 2'],bio.genes.map((name,i)=>[name,fmt(r.mean[i]),...r.axes[i].map(x=>fmt(x))])))}`;
}
function airwayPage(){
  return `<div class="case">${crumb('Cases','cases')}${lead('Case 02 · GSE52778','A change within each line','Follow a gene from an assigned fragment count to a paired difference. Then keep an entire cell line outside the fitted map.')}
    ${metrics([['Cell lines',bio.lines.length],['Selected runs',bio.samples.length],['Displayed genes',bio.genes.length]])}
    <p>Himes and colleagues studied primary airway smooth muscle cell lines. The Bioconductor <code>airway</code> object pairs untreated runs with dexamethasone runs, excluding albuterol. We use its original counts from version 1.34.0. The separately quantified <code>gse</code> object and Salmon examples are excluded. ${cites([18,19,20,21])}</p>
    ${block('1. Verify the join',`<p>Use the SRR run accession to align assay columns to the deliberately reversed metadata. Each GSM sample maps to one run here. Confirm one untreated and one treated value per line.</p>${airwayTable()}
    ${details('See the paired design',matrix('~ cell + dex · N61311 and untrt as reference',bio.design,bio.samples.map(r=>r.run),['Intercept',...bio.lines.slice(1),'trt'],'Run'))}`)}
    ${block('2. Compare the paired changes',`<p>Take the first 32 genes in package order, including recorded zeros. Divide each count by that run’s total across all 63,677 genes and multiply by one million to obtain CPM. Use log₂(1 + CPM) for this descriptive calculation. Fit one baseline per line plus a common shift for treatment on all pairs. ${cites([19,22])}</p>
      <label for="gene">Gene ID</label><select id="gene">${bio.genes.map((g,j)=>`<option value="${j}">${g}</option>`).join('')}</select><div id="pairs" aria-live="polite">${pairView(0)}</div>`)}
    ${block('3. Change the fitting population',`<p>Transpose to samples × genes, subtract the fitted mean of each feature and use two leading right singular vectors. Keep constant features unscaled. The transfer fit holds out N061011 as a pair. ${cites([6,14])}</p>
      <label for="fit-set">Which rows define the map?</label>
      <select id="fit-set"><option value="transfer">Three training lines</option><option value="exploratory">All lines for exploration</option></select>
      <div id="map" aria-live="polite">${airwayScores('transfer')}</div>`)}
    ${note('What this supports','The displayed differences describe this panel under this transformation. Four lines, library composition and the arbitrary panel limit generalization. This is neither a differential-expression test nor evidence about treatment response in people.','warning')}
    <div class="row">${jump('lab',20,'Audit a simulated expression plot')}${jump('exercise',8,'Project the pair in Python or R')}${downloadLink('examples','Code and data')}</div></div>`;
}
