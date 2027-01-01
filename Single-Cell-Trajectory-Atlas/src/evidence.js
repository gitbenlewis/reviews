function marrow(){
 const i=index('sample',M.xy.length,M.roots[0],true),start=index('start',2),kind=index('color',4);
 const data=start?M.alternate:M.main, p=data[i].slice(1,4),alt=(start?M.main:M.alternate)[i].slice(1,4);
 const mPal=['#007b77','#4160a1','#b95334'], names=['Dendritic','Monocyte','Erythroid'];
 const branch=index('branch',3,2),gene=index('marker',M.genes.length,1),markers=column(M.markers,gene);
 const maxMarker=Math.max(1,...markers);
 const value=[column(data,0),data.map(r=>r[branch+1]),column(M.sling,branch),markers.map(v=>v/maxMarker)][kind];
 const supported=range(data.length).filter(j=>M.sling[j][branch]!==null);
 const rank=rankCor(supported.map(j=>data[j][0]),supported.map(j=>M.sling[j][branch]));
 const bins=range(12).map(()=>[[],[]]);
 data.forEach(([t],j)=>{const g=bins[Math.min(11,Math.floor(t*12))];g[0].push(markers[j]);if(M.sling[j][branch]!==null)g[1].push(markers[j]);});
 const help=['Palantir pseudotime',names[branch]+' probability','Rescaled curve time · gray means no assignment',M.genes[gene]+' expression relative to the maximum'];
 const tr=D.trends,genes=Object.keys(tr.curves),tg=param('test',genes,'Apoe'),estimate=tr.table.find(g=>g.gene===tg);
 const pv=q=>q==null?'Unavailable':q===0?'Reported 0':q<.001?q.toExponential(2):num(q,5);
 const which=[['position','Association'],['endpoints','Endpoint difference'],['pattern','Whole pattern']];
 const algrow=names.map((name,j)=>[name,pct(p[j],3),pct(alt[j],3),p[j]<.01?'0%':pct(p[j],3)]);
 const loss=sum(p.filter(v=>v<.01));
 return frame(caseBy('marrow'),`<div class="controls toolbar">${inputNumber('sample','Cell',i,M.xy.length)}${choose('start','Palantir start',['Tutorial cell','CD34-high center'],start)}
 ${choose('branch','Compare lineage',names,branch)}${choose('marker','Expression',M.genes,gene)}</div>
 <div class="split"><section class="box stack tight"><h2>Human marrow</h2>${tabs('color','Map color',['Order','Fate','Slingshot','Gene'],kind)}
 ${chart('marrow','Human marrow UMAP with the chosen Palantir start marked by a square',{values:value,selected:i,origin:M.roots[start],key:'sample'},'map')}
 ${ramp('Lower','Higher')}<p class="small">${help[kind]}. The square marks the requested start. Cell numbers are local to this study.</p></section>
 <section class="box stack"><div class="row spread"><h2>${cellName(i)}</h2><span class="badge">Cluster c${M.clusters[i]}</span></div>
 ${stat([[num(data[i][0],3),'Pseudotime'],[num(data[i][4],3),'Entropy · nats'],[num(Math.exp(data[i][4]),2),'Effective choices']])}
 ${bars(names,p,mPal)}<p class="small">These are probabilities for the three chosen Palantir terminal representatives. The calculation used 500 requested waypoints and a 30-neighbor graph.</p>
 ${table(['Fate','Active start','Other start','After cutoff'],algrow,'Palantir probabilities before and after thresholding',branch)}
 <p class="small">Palantir 1.4.6 suppresses values below 1% after computing entropy. The last column hides ${pct(loss,4)} here. The bars use complete values captured before that step. ${refHTML([56])}</p></section></div>
 <div class="split balanced"><section class="box stack"><h2>Where curves agree</h2>
 <p>Slingshot fitted four paths to 12 clusters in ten principal components. Three end in clusters containing the specified Palantir representatives.</p>
 ${table(['Curve','This cell’s time','Weight','Anchor'],names.map((s,k)=>[s,M.sling[i][k]==null?'Unassigned':num(M.sling[i][k],3),num(M.sling[i][k+3],3),jumpTo(M.anchor[k],'sample')]),'Slingshot times, curve weights and anchors',branch)}
 <div class="formula">${M.curves.paths[M.curves.selected[branch]-1].join(' → ')}</div>
 ${stat([[count(supported.length),'Assigned cells'],[num(rank,3),'Within-curve Spearman ρ']])}
 <p class="small">Ranks compare the active Palantir order with scaled curve time in assigned cells only. Shared inputs make this a consistency check. A curve weight and a fate probability have different meanings.</p>
 ${detail('All recovered paths',M.curves.paths.map((r,k)=>`<p class="small">${k+1}. ${r.join(' → ')} · ${names[M.curves.selected.indexOf(k+1)]||'No tutorial endpoint'}</p>`).join(''))}</section>
 <section class="box stack"><h2>Expression of ${M.genes[gene]}</h2>
 ${lines([bins.map(v=>mean(v[0])),bins.map(v=>mean(v[1]))],['All cells',names[branch]+' support'],'Palantir pseudotime · earlier to later','Mean log₂ expression',['#728387',mPal[branch]])}
 <p>Bin the active order into 12 intervals, then compare pooled and within-curve means. The selected cell has expression ${num(markers[i],3)} after depth normalization and log transformation.</p>
 ${detail('Inspect bin support',table(['Interval','All n','Assigned n','Assigned mean'],bins.map(([a,b],k)=>[k+1,a.length,b.length,num(mean(b),3)]),'Support by bin'))}
 </section></div>
 <section class="box stack"><div class="row spread"><div class="stack tight">${eyebrow('Separate mouse study · Paul et al.')}<h2>Gene trends and contrasts in tradeSeq</h2></div>${choose('test','Mouse gene',genes.map(x=>[x,x]),tg)}</div>
 <div class="split balanced"><div class="stack tight">
 ${lines(tr.curves[tg],['Curve 1','Curve 2'],'Within-curve position · earlier to later',tg+' · fitted mean',['#016f69','#bc522d'])}
 ${detail('Fitted values at 40 positions',table(['Grid point','Curve 1','Curve 2'],tr.curves[tg][0].map((v,k)=>[k+1,num(v,4),num(tr.curves[tg][1][k],4)]),'Fitted means for '+tg,-1,'limited'))}</div>
 <div class="stack tight"><p>A negative-binomial model used two fitted curves, six knots and the package’s count matrix of ${count(tr.tested)} genes in ${count(tr.n)} cells. Read the curves alongside the contrasts.</p>
 ${table(['Contrast','Raw P','Adjusted P'],which.map(([k,name])=>[name,pv(estimate[k+'P']),pv(estimate[k+'Q'])]),'Conditional tradeSeq tests')}
 <p class="small">Benjamini–Hochberg correction within each family of ${tr.tested} tests. A reported zero reflects numerical precision. Unavailable tests remain missing. The results condition on the fitted ordering and selected genes.</p>
 ${textRef('All '+tr.converged+' fits converged. '+tr.table.filter(g=>g.positionP==null).length+' association tests returned no finite P value. No donor-level comparison is implied.',[23,24,55])}</div></div></section>`,['P05','P06','G02','G03']);
}

function erythroid(){
 const mode=index('stage',3);
 const title=['Velocity against the direction of maturation','A shift in RNA kinetics','Direction after gene exclusion'][mode];
 const desc=[
 'Successive erythroid stages provide an expected order. In the mouse yolk sac example, the authors found a velocity field pointing against maturation. A convincing arrow field can still violate the developmental context.',
 'The authors identified 89 genes with a marked change in the relation between unspliced and spliced RNA. Smim1 and Hba-x illustrate the shift. Pooling different regimes can give a misleading direction even with substantial coverage.',
 'After excluding these multiple-rate genes, the reported erythroid field better followed maturation. Stage information helped choose those genes. A new study or an independent kinetic measurement would test whether the revised model generalizes.'
 ][mode];
 const curve=mode?[[48,218],[130,186],[214,150],[277,112],[322,48],[349,19]]:[[48,218],[130,186],[214,150],[277,125],[349,95]];
 let graph=pathline([[44,20],[44,224],[400,224]],'#95a8a1',1.5)+pathline([[48,218],[376,69]],'#879998',2);
 if(mode)graph+=pathline(curve.slice(2),'#b74c30',4);
 graph+=curve.map((p,k)=>disc(...p,6,k>2&&mode?'#b74c30':'#176f68')).join('');
 graph+=`<g font-family="Arial" font-size="13" fill="#2e4e55"><text x="54" y="26">Unspliced</text><text x="340" y="247">Spliced</text><text x="57" y="160">Earlier</text><text x="222" y="49">${mode?'Steeper late slope':'One regime'}</text></g>`;
 return frame(caseBy('erythroid'),`<div class="controls">${tabs('stage','Erythroid evidence',['Maturation','Kinetics','Gene exclusion'],mode)}</div>
 <div class="split balanced"><section class="box stack"><h2>${title}</h2><p>${desc}</p>
 <p class="small">Published interpretation · Barile and colleagues, Figure 3B–E. ${refHTML([8,47])}</p>
 <div>${link(D.labs.find(e=>e.id==='E11').title,'lab/E11','go compact')}</div></section>
 <figure class="box stack">${svg(422,255,graph,'Schematic relationship between spliced and unspliced RNA')}<figcaption>The points are hypothetical. The paper reports the observed values.</figcaption></figure></div>
 <div class="box stack"><h2>Limits of the kinetic interpretation</h2>${table(['Evidence','Comparison'],[['Sampling stage','Direction relative to maturation'],['Gene phase portraits','Plausibility of one rate regime'],['Gene exclusion','Influence of a gene subset'],['Independent series','Generalization of the revised model']],'Checks on directional claims')}
 ${notice('Selection and independent validation','When expected maturation informs gene selection, agreement after exclusion can arise by construction. The original field provides the comparison, while an independent series can test generalization.',true)}</div>`,['V03','V05','V08']);
}
function transport(){
 const selected=param('transport',['balanced','diffuse','growth'],'balanced');
 const models=['mixture','balanced','diffuse','growth'], labels=['Flanking mixture','Balanced','Diffuse','Growth weighted'];
 const run=T.runs[selected],total=T.counts.map(sum),freq=T.counts.map((r,i)=>r.map(x=>x/total[i]));
 const k=index('cluster',T.labels.length,maxIndex(freq[0])),src=run.mass[k],amt=sum(src),n=src.length;
 const best=maxIndex(src),destination=T.bins[k*n+best];
 const massRows=range(n).sort((a,b)=>src[b]-src[a]).slice(0,6).map(j=>['S'+(j+1)+' · '+T.labels[j],pct(src[j],3),amt?pct(src[j]/amt,2):'—']);
 const list=range(n).map(j=>[`<button data-key="cluster" data-val="${j}">S${j+1}</button>`,T.labels[j],...T.counts.map(row=>row[j]),pct(run.distribution[j])]);
 return frame(caseBy('transport'),`<div class="controls toolbar">${choose('transport','Transport scenario',models.slice(1).map((m,i)=>[m,labels[i+1]]),selected)}
 ${choose('cluster','Source state',T.labels.map((name,i)=>'S'+(i+1)+' · '+name),k)}</div>
 <div class="split balanced"><section class="box stack"><h2>Cell states on day 17.5</h2>
 ${stat(total.map((v,i)=>[count(v),['Day 17 · fit','Day 17.5 · test','Day 18 · fit'][i]]))}
 <p>The model groups serum-arm cells from days 17 and 18 into 32 expression states. Cells collected on day 17.5 are held out to assess how well each method recovers their distribution.</p>
 ${lines([freq[1],run.distribution,T.runs.mixture.distribution],['Observed','Transport','Mixture'],'State index S1 to S32 · arbitrary order','Fraction of cells',['#132f35','#cf6638','#0c8d84'])}
 <p class="small">The line connects state indices for comparison only. The horizontal axis has no time direction. See the state table for exact support.</p></section>
 <section class="box stack"><h2>Distance from the held-out collection</h2><p>Total variation is half the sum of absolute differences in state proportions. Zero means the same distribution. These scores come from this local calculation.</p>
 ${table(['Estimate','All','Batch 1','Batch 2'],models.map((m,j)=>[labels[j],num(T.runs[m].tv,4),...T.runs[m].batch.map(b=>num(b,4))]),'Total variation in the held-out sample',models.indexOf(selected))}
 ${notice('The baseline wins here','A simple average of the flanking distributions has the smallest overall discrepancy. This is a coarse, local interpolation test. It cannot establish which cells were ancestors.')}
 ${textRef('The original Waddington-OT study uses a richer model. The atlas follows the notebook’s time interval and reports a separate calculation.',[10,52,53])}</section></div>
 <div class="split balanced"><section class="box stack"><h2>Transport from S${k+1}</h2><p>Row mass <b>${pct(amt,3)}</b>. Divide each joint entry by this row total to get the conditional chance of each destination.</p>
 ${amt?table(['Day 18 state','Joint','Conditional'],massRows,'Largest transport entries for the selected source'):'<p>This source has no initial mass. Its conditional distribution is undefined.</p>'}
 ${amt?`<p class="small">The strongest pair is S${k+1} to S${best+1}. Halfway between those centers, the closest fitted state${destination.length>1?'s are':' is'} ${destination.map(j=>'S'+(j+1)).join(' and ')}. Equal ties split the weight.</p>`:''}
 </section><section class="box stack"><h2>What the fit used</h2>
 <p>We selected variable features and fitted 20 principal components on the two flanking collections. The transport cost is squared distance between cluster centers. Regularization is ${run.eps} times the median positive cost.</p>
 <p>${selected==='growth'?'This sensitivity weights day-17 cells by the supplied growth scores. Their upstream construction may use wider study information. Treat it as exploratory.':'Each source cell contributes equally. More regularization spreads the mass over additional destinations.'}</p>
 <p class="small">The middle sample only enters at scoring. Descriptive names are the most frequent deposited labels among flanking members, independent of the centroid numbers.</p></section></div>
 <section class="box">${detail('All states · observed counts and estimated middle share',table(['State','Label','Day 17','Day 17.5','Day 18','Estimate'],list,'Centroid support by collection',k,'limited'))}</section>`,['L01','L02','L03']);
}
function observed(r){const y=r.slice(4,8),n=sum(y);return y.map(x=>x/n);}
function cloneLoss(r,offset){return sum(observed(r).map((y,k)=>(r[offset+k]-y)**2));}
function clones(){
 const n=L.rows.length,i=index('clone',n,0,true), outcome=index('outcome',4), policy=index('recover',5);
 const r=L.rows[i],y=observed(r),a=L.audit, size=r=>sum(r.slice(4,8));
 const selected=L.rows.filter(r=>[true,!r[3],size(r)>=3,r[4]+r[5]>0,size(r)>r[7]][policy]);
 const score=(pos,bySize=false)=>sum(selected.map(row=>cloneLoss(row,pos)*(bySize?size(row):1)))/sum(selected.map(row=>bySize?size(row):1));
 const cal=range(5).map(b=>selected.filter(r=>Math.min(4,Math.floor(5*r[8+outcome]))===b));
 const mapping=['Monocyte','Neutrophil','Other','Undifferentiated'];
 return frame(caseBy('clones'),`<section class="box stack"><h2>Recovered families</h2>
 <div class="split balanced"><div class="stack tight">${table(['Collection','All cells','Assigned','Clones'],a.days.map(d=>['Day '+d[0],...d.slice(1).map(count)]),'LARRY in vitro experiment 1')}
 <p class="small">The <a class="evidence-link" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM4185642">in vitro study</a> recovered ${count(a.cells)} cells. Only ${pct(a.days[0][2]/a.days[0][1],2)} of early cells had an assignment. A missing barcode gives no fate label.</p></div>
 <div class="stack tight">${table(['Required evidence','Clones','Of early'],[['Day 2',a.earlyClones],['Day 2 and day 6',a.both],['Any differentiated relative¹',a.mature],['Any monocyte or neutrophil¹',a.myeloid]].map(([s,v])=>[s,count(v),pct(v/a.earlyClones,2)]),'Changing clone eligibility')}
 <p class="small">¹ Among clones observed on days 2 and 6. A later member is a relative. The sequenced early cell itself was consumed by the assay.</p></div></div>
 ${detail('Recovery by early population and library',table(['Stratum','Cells','Assigned','Early clones','Recovered'],a.recovery.map(r=>[esc(r[1]),...r.slice(2).map(count)]),'Early clone recovery by acquisition stratum')+'<p class="small">Clones can span strata, so these rows are not additive. Retain the clone as the splitting unit.</p>')}</section>
 <div class="controls toolbar">${inputNumber('clone','Family',i,n)}${choose('outcome','Calibration outcome',mapping,outcome)}
 ${choose('recover','Scoring subset',['All recovered','Exclude mixed populations','At least 3 late relatives','Any mono or neutrophil','Any differentiated relative'],policy)}</div>
 <div class="split balanced"><section class="box stack"><h2>Family ${i+1} · held out in fold ${r[0]}</h2>
 <p>${r[1]} starting group · ${r[2]} early and ${size(r)} later cells. ${selected.includes(r)?'Included in the current score.':'Outside the current score, shown for comparison.'}</p>
 ${table(['Outcome','Predicted','Observed','Baseline'],mapping.map((name,k)=>[name,pct(r[8+k],2),pct(y[k],2),pct(r[12+k],2)]),'Day-6 fractions for the selected family',outcome)}
 ${stat([[num(cloneLoss(r,8),4),'Family error'],[num(cloneLoss(r,12),4),'Baseline error']])}
 <p class="small">Add the four squared differences between predicted and recovered fractions. Lower is closer. A family with very few recovered members can have an extreme target.</p></section>
 <section class="box stack"><h2>Expression model and baseline errors</h2>
 ${table(['Predictor','Equal families','By late cells'],['30 neighbors','Starting group','Training mean'].map((name,k)=>[name,num(score(8+4*k),4),num(score(8+4*k,true),4)]),'Held-out mean composition errors')}
 ${notice(count(selected.length)+' families scored',`The expression model uses day-2 profiles to retrieve 30 training families. The baseline uses the training average for the starting group. Changing this subset changes scoring only. All four outcomes remain in the target.`)}
 <p class="small">For all recovered families, the mean difference in loss was ${num(L.scores[0]-L.scores[1],4)}. The middle 95% of 2,000 paired family resamples was ${num(L.interval[0],4)} to ${num(L.interval[1],4)}. This omits retraining and missing-family uncertainty.</p></section></div>
 <div class="split balanced"><section class="box stack"><h2>Calibration · ${mapping[outcome]}</h2>
 ${table(['Prediction bin','Families','Predicted','Observed'],cal.map((items,k)=>[k*20+'–'+(k+1)*20+'%',items.length,pct(mean(items.map(r=>r[8+outcome]))),pct(mean(items.map(r=>observed(r)[outcome])))]),'Equal-family calibration in the selected subset')}
 <p class="small">Bins include the lower boundary. The last includes 100%. Empty bins provide no evidence. Compare mean predictions to mean recovered fractions.</p></section>
 <section class="box stack"><h2>Protect the holdout</h2>
 <p>Group all relatives before fitting. Each of five folds uses early expression from its training clones to select 1,500 variable features and fit 30 principal components. Predict each held-out family using the training neighbors’ later compositions.</p>
 <p>The target is composition among recovered day-6 relatives. Eventual fate probability in a model has a different time horizon.</p>
 ${detail('Label eligibility',`<p>Other combines all remaining differentiated labels. Undifferentiated is an observed annotation. LSK and LK refer to the Sca1-positive and Sca1-negative starting populations. A stratum with fewer than ten training clones uses the pooled baseline. ${a.mixed} clone columns in the full file spanned both population labels. The sensitivity excludes those families at scoring.</p>`)}
 ${textRef('This local prediction is separate from performance reported by the study authors.',[5,54])}</section></div>`,['L04','L05','L06','Q03']);
}
function cycle(){
 const i=index('pair',Y.pairs.length,0,true),row=Y.pairs[i],cut=index('cut',101)/100;
 const shifted=row.map(a=>(a-cut+1)%1),gap=Math.abs(shifted[0]-shifted[1]),circular=Math.min(gap,1-gap);
 return frame(caseBy('cycle'),`<div class="controls toolbar">${inputNumber('pair','Pair',i,Y.pairs.length)}
 <div class="control" style="flex:1;min-width:180px"><label for="cut">Display cut · <output id="cutshow">${num(cut,2)}</output> turns</label><input type="range" min="0" max="100" id="cut" data-set="cut" value="${Math.round(cut*100)}"></div></div>
 <div class="split balanced"><figure class="box stack tight"><h2>One turn, two measurements</h2>
 ${chart('circle','Outer ring shows fluorescence-derived phase, inner ring shows predicted phase. A spoke marks the cut.',{cut,selected:i,key:'pair'})}
 <figcaption>The spoke marks the display cut. Select an outer point or use the pair number. Each connection compares imaging and RNA for one cell.</figcaption></figure>
 <section class="box stack"><h2>Phase at the display boundary</h2>
 ${table(['Phase','Original','From cut'],['Imaging reference','RNA prediction','Training mean'].map((n,j)=>[n,num(row[j],4),num(shifted[j],4)]),'Matched phase coordinates in turns')}
 ${stat([[num(gap,3),'Linear gap'],[num(circular,3),'Shorter arc'],[num(360*circular,1)+'°','Angular error']])}
 <div class="formula">d = min(|a − b|, 1 − |a − b|)</div>
 <p>A different cut can put the two points on opposite ends of a line. The shorter arc on the circle stays the same.</p>
 <button class="outline compact" data-key="cut" data-val="${Math.round(row[0]*100)}">Move cut near this cell</button></section></div>
 <div class="split balanced"><section class="box stack"><h2>Leave one cell line out</h2>
 ${table(['Mean angular error','Turns','Degrees'],[['RNA model',Y.error],['Training circular mean',Y.baseline]].map(([s,v])=>[s,num(v,4),num(360*v,1)]),'Held-out imaging phase errors')}
 <p>In each of six folds, a ridge regression on twelve RNA markers predicts sine and cosine of the imaging phase. The comparison is a training-only circular mean. We average errors over ${Y.pairs.length} held-out predictions.</p>
 ${detail('RNA features','<p>'+Y.panel.join(', ')+'. Depth normalization precedes log transformation. Centering and scaling use training cells only. The penalty is 10 with an unpenalized intercept.</p>')}</section>
 <section class="box stack"><h2>Where the angles came from</h2><p>The public annotation table describes ${count(Y.wells)} wells, of which ${count(Y.flagged)} have the filter flag set. The final processed expression set contains ${Y.pairs.length} cells with matched fluorescence-derived phase.</p><p>The local ridge calculation uses those measured angles as a reference. It is separate from the published peco model. Predicted line identities define the holdout groups.</p>${textRef('The time coordinate is turns around a cycle. No conversion to absolute duration is assumed.',[12,13,14])}</section></div>`,['F05','Q01','Q03']);
}
