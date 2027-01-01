function pairPlot(a){
 const changes=a.differences;
 const lo=Math.min(0,...changes)-.35,hi=Math.max(0,...changes)+.35;
 const Y=x=>209-171*(x-lo)/(hi-lo);
 const X=i=>70+340*i/Math.max(1,changes.length-1);
 let p='';
 for(let j=0;j<=4;j++){
  const n=lo+(hi-lo)*j/4;
  p+=`<path d="M50 ${Y(n)} H440" stroke="#d8ded7"/>`+labelSVG(41,Y(n)+4,fmt(n,1),'#355455',13,'end');
 }
 p+=`<path d="M50 ${Y(0)}H440" stroke="#2d4847"/>`;
 p+=`<path d="M50 ${Y(a.meanChange)}H440" stroke="#9a4922" stroke-dasharray="4 3" stroke-width="1.5"/>`;
 changes.forEach((x,i)=>{
  const color=x>=0?inks[0]:inks[1];
  p+=`<path d="M${X(i)} ${Y(0)} V${Y(x)}" stroke="${color}" stroke-width="3"/>
  <circle cx="${X(i)}" cy="${Y(x)}" r="6.5" fill="${color}"/>`+labelSVG(X(i),Y(x)-12,fmt(x,2),color,13,'middle','stroke="#fffefa" stroke-width="3.7" paint-order="stroke"');
 });
 return SVG(462,245,'Paired changes in ascending order, in log2 of one plus counts per million. '+changes.map(x=>fmt(x,2)).join(', '),p+labelSVG(240,236,'Complete donor pairs · sorted by change','#33595a',14),'chart');
}
function poolChange(a){
 const logLevel=v=>Math.log2(1+v.count*1e6/v.library);
 return logLevel(a.stimulated)-logLevel(a.control);
}
function pairedPage(part){
 const routes=[['explore','Cells and donors'],['programs','Regulator scores'],['workflow','Analysis walkthrough']];
 const route=findKey(routes,part,'explore');
 const intro=caseHead('paired')+sublinks('case/paired',routes,route,'Single-cell walkthrough');
 const d=D.interferon,flow=d.flow;
 const a=d.results.find(r=>r.group===ui.group&&r.gene===ui.gene);
 const groupNames=uniq(d.results.map(r=>r.group));
 if(route==='workflow')return intro+workflow('C');
 if(route==='programs')return intro+programPage(groupNames);
 const level=ui.unit;
 const values=[a.control,a.stimulated], pooled=values.map(v=>Math.log2(1+v.count*1e6/v.library));
 const detection=values.map(v=>v.detected/v.n);
 let body='';
 if(level==='paired'){
  body=panel(ui.gene+' · paired change',`<p>Stimulation minus control in log₂(1 + counts per million). The dashed line marks the mean. Sorting hides identity. Positions do not track the same people across views.</p>
   ${pairPlot(a)}
   ${stats([[sign(a.meanChange),'mean change'],[a.positive+' / '+a.pairs,'positive differences']])}
   <p>Leaving one donor out gives means from ${sign(a.low)} to ${sign(a.high)}. This is a sensitivity check, not a confidence interval. ${cites([13,14,15])}</p>
   ${details('Read the plotted changes',table(['Sorted pair','Change'],a.differences.map((x,i)=>[i+1,sign(x,5)]),'Paired differences'))}`);
 }else if(level==='cells'){
   body=panel('Cells with detectable '+ui.gene,`<p>Each cell contributes once. A detection means the cell has a count greater than zero for this gene.</p>
    ${values.map((v,i)=>track(i?'Stimulated':'Control',detection[i],pct(v.detected,v.n),inks[i])).join('')}
    ${stats(values.map((v,i)=>[fmt(v.detected),i?'positive after':'positive before']))}
    <p>Library depth and the mix of cell states affect detection. Cells from one donor share a biological history, so treating cells as independent donors would overstate the precision of the estimate. ${cites([14,59])}</p>`);
 }else{
   body=panel('Pooled '+ui.gene+' expression',`<p>Sum all included cells within a condition, then normalize by the combined library size. Larger libraries receive more weight.</p>
   ${pooled.map((v,i)=>track(i?'Stimulated':'Control',v/Math.max(1,...pooled),fmt(v,3),inks[i])).join('')}
   ${stats([[sign(poolChange(a)),'pooled change'],[sign(a.meanChange),'paired mean']])}
   <p>Both changes use log₂(1 + CPM). Pooling weights donors by library size within each condition. One combined value per condition cannot show the spread of responses across donors. ${cites([14,15,60])}</p>`);
 }
 return intro+`<div class="controls">${field('group','Cell population',groupNames.map(s=>[s,s==='Mixture'?'Captured mixture':s]))}${field('gene','Gene',uniq(d.results.map(r=>r.gene)))}</div>
 ${tabs('unit',[['cells','Individual cells'],['pool','Pooled library'],['paired','Paired donors']],'Comparison unit')}
 <p class="unit-result"><strong>${html(ui.gene)} · ${html(ui.group==='Mixture'?'Captured mixture':ui.group)}</strong> · ${a.pairs} complete donor pairs · ${fmt(a.control.n+a.stimulated.n)} cells<br>
 Mean paired change in log₂(1 + CPM) <strong>${sign(a.meanChange)}</strong> · ${level==='paired'?'Equal weight per donor':level==='cells'?'Cell detection uses a different denominator':'Pooling weights donors by total counts before taking logs'}</p>
 <div class="workspace"><div class="stack">${body}${info('RNA after interferon exposure',`The experiment split blood cells from the same people with lupus between interferon-β and control for six hours. Each condition had a separate pooled library. A change common to all donors can therefore include a technical effect. <a class="evidence-link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5784859/#F3">Kang et al. · Figure 3</a>. STAT1, STAT2 and IRF9 work together in a transcriptional complex. A response in ISG15 can implicate a program while leaving its direct cause open. ${cites([13,16])}`)}</div>
 <div class="stack">${panel('From cells to people',`<p>${fmt(flow.input)} batch 2 cells → ${fmt(flow.singlets)} labeled singlets → ${fmt(flow.labeled)} with a cell type and donor.</p>
 ${stats([[a.pairs,'complete donor pairs'],[fmt(a.control.n+a.stimulated.n),'cells in this view']])}
 ${table(['Condition','Cells','Detected','Gene counts','All counts'],values.map((v,i)=>[i?'Stimulated':'Control',fmt(v.n),fmt(v.detected),fmt(v.count),fmt(v.library)]),'Aggregate library sizes')}
 <p class="small"><a class="evidence-link" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM2560248">GSM2560248 · control</a> · <a class="evidence-link" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM2560249">GSM2560249 · stimulated</a></p>
 <p class="small">“Detected” counts cells with nonzero expression. Sum raw counts over the same donor, condition and cell type for cell-specific pseudobulk. Exclude incomplete pairs. ${cites([13,14,15])}</p>`)}
 ${donorPlot(a,pooled)}
 ${info('Check composition',ui.group==='Mixture'?'The captured mixture includes all retained cell types. Select one type and compare with this estimate. A mixture can change because cell frequencies change.':'The analysis restricts the comparison to '+html(ui.group)+'. It still averages over potentially different substates within this label.',true)}</div></div>
 ${details('Compare all populations for '+ui.gene,table(['Population','Pairs','Control cells','Stimulated cells','Mean change'],d.results.filter(r=>r.gene===ui.gene).map(r=>[r.group,r.pairs,fmt(r.control.n),fmt(r.stimulated.n),sign(r.meanChange,3)]),'Population comparison'))}
 ${details('Recalculate each pair from counts',table(['Sorted pair','Control cells','Gene','Library','Stim. cells','Gene','Library','Change'],a.rawPairs.map((v,i)=>[i+1,...v.map(x=>fmt(x)),sign(a.differences[i],5)]),'Paired observed counts')+'<p>Use each condition’s own library size. Sort order applies only within this gene and population.</p>')}
 ${anchors('C02','E07')}`;
}

function heatmap(core,partner){
 const d=D.bulk, panel=d.panel, ids=panel.map((_,i)=>i).sort((a,b)=>panel[a].module-panel[b].module||panel[b].within-panel[a].within);
 let out='';
 const pitch=13;
 ids.forEach((r,i)=>{
  ids.forEach((c,j)=>{
   const val=d.corr[r][c],pick=panel[r].symbol===core&&panel[c].symbol===partner;
   out+=`<rect x="${78+j*pitch}" y="${7+i*pitch}" width="12.6" height="12.6" fill="${val>=0?'#08695d':'#b44227'}" fill-opacity="${Math.abs(val)}" ${pick?'stroke="#0b2731" stroke-width="2.6"':''}><title>${panel[r].symbol} × ${panel[c].symbol} · r = ${fmt(val,3)}</title></rect>`;
  });
  const c=[core,partner].includes(panel[r].symbol)?'#a53d1d':'#244746';
  out+=labelSVG(73,17+i*pitch,panel[r].symbol,c,11.6,'end')+labelSVG(0,0,panel[r].symbol,c,11.4,'end',`transform="translate(${87+i*pitch} 379) rotate(-64)"`);
 });
 return SVG(458,438,'Correlation matrix for the selected genes. Outlined cell is the chosen pair. The table below lists its row.',out);
}
function bulkPage(part){
 const route=findKey([['explore'],['workflow']],part,'explore');
 const d=D.bulk, names=d.panel.map(p=>p.symbol),i=names.indexOf(ui.core),j=names.indexOf(ui.partner);
 const a=d.panel[i],b=d.panel[j],r=d.corr[i][j],p=+ui.power;
 const adjacency=v=>(ui.network==='signed'?(v+1)/2:Math.abs(v))**p;
 const score=Object.entries(d.scores[ui.core]).sort((a,b)=>b[1]-a[1]);
 const connections=d.panel.map((v,n)=>({...v,k:d.corr[n].reduce((s,x,l)=>s+(l===n?0:adjacency(x)),0)})).sort((a,b)=>b.k-a.k);
 const hub=connections[0],within=d.panel.filter(v=>v.module===a.module).sort((x,y)=>y.within-x.within);
 const intro=caseHead('bulk')+sublinks('case/bulk',[['explore','Explore the panel'],['workflow','Analysis walkthrough']],route,'Bulk walkthrough');
 if(route==='workflow')return intro+workflow('B');
 return intro+`<div class="controls">${field('core','Response gene',Object.keys(d.scores))}${field('partner','Compare gene',names.filter(n=>n!==ui.core))}
 ${field('network','Adjacency',['signed','unsigned'])}${field('power','Power',[1,2,4,6,8,12])}</div>
 <div class="workspace"><div class="stack">
 ${panel('GEUVADIS · 462 expression profiles',`<p>One column in the original data represents one manifest individual. The matrix shows Pearson correlations across the same people for every gene pair.</p>
 ${heatmap(ui.core,ui.partner)}
 <div class="legend">${dot('#08695d','Positive')+dot('#b44227','Negative')}<span>White near zero · diagonal = 1</span></div>
 <p class="small mt">The order uses the original signed module calculation. Changing power or network type updates connectivity only. ${cites([9,10,14,35])}</p>`)}
 ${panel('From correlation to a module',`<p>The fixed analysis uses signed adjacency at power 4. Topological overlap rewards shared neighbors. Average linkage on one minus overlap, cut into three groups, leaves one large group and two isolated genes.</p>
 ${stats([[fmt(d.overlap[i][j],3),'pair overlap'],[d.stability[i][j]+' / 100','resamples grouped together'],[fmt(a.kME,3),a.symbol+' membership']])}
 <p>${a.symbol} belongs to group ${a.module} (${within.length} ${within.length===1?'gene':'genes'}). ${within.length>1?'The highest within-group connectivity is '+within[0].symbol+'. Membership is correlation with the first component oriented toward the mean expression pattern.':'A singleton cannot define a co-expression module.'}</p>
 <p class="small">This panel illustrates a cut. It makes no claim of genome-wide module discovery. ${cites([35,36,37])}</p>`)}
 </div><div class="stack">
 ${panel(a.symbol+' × '+b.symbol,`${stats([[fmt(r,3),'Pearson r'],[fmt(adjacency(r),4),'edge weight']])}
 <pre>${ui.network==='signed'?'[(1 + r) / 2]':'abs(r)'} ^ ${p} = ${fmt(adjacency(r),5)}</pre>
 <p>${ui.network==='signed'?'A negative correlation receives less weight. Even zero correlation can give a positive adjacency.':'Equal positive and negative correlations receive the same weight.'} Sum the weights to every other panel gene for connectivity.</p>
 ${connections.slice(0,5).map(v=>track(v.symbol,v.k/hub.k,fmt(v.k,2),v.candidate?inks[0]:inks[1])).join('')}
 <p class="small">Top five of ${names.length}. Teal indicates candidate factors and orange indicates other genes. ${cites([35,36])}</p>`)}
 ${panel('Predictors of '+a.symbol+' expression',`<p>This is a separate Extra Trees regression with 14 candidate predictors. It uses the expression matrix directly. Moving the adjacency controls cannot change this model.</p>
 ${score.slice(0,6).map(([name,v])=>track(name,v/score[0][1],pct(v,1,2),inks[3])).join('')}
 <p><b>${hub.symbol}</b> has the greatest whole-panel connectivity. ${hub.candidate?'It is eligible as a predictor.':'It was outside the candidate TF list.'} <b>${score[0][0]}</b> ranks first for ${a.symbol}.</p>
 <p class="small">Importance is a share of impurity reduction. It has no biochemical sign. Correlated predictors can share importance. The fit uses all samples for illustration. ${cites([38,75])}</p>`)}
 ${info('Three different counts','The catalog title mentions 465 lines. All 462 GD462 columns match the study manifest. A separate processing retained 445. Use the denominator of the file being analyzed. '+cites([9,10,11,76]),true)}</div></div>
 ${details('Read all genes, the selected correlation row and predictor ranks',table(['Gene','Group','r with '+ui.core,'Connectivity','Within group¹','Predictor rank'],connections.map(v=>[v.symbol,v.module,fmt(d.corr[i][names.indexOf(v.symbol)],4),fmt(v.k,4),fmt(v.within,4),v.candidate?score.findIndex(([name])=>name===v.symbol)+1:'Ineligible']),'Bulk gene table')+'<p>¹ Within-group values use the fixed signed network at power 4. All other connectivity values use the live controls.</p>')}
 ${bulkPrograms()} ${anchors('B03','E06')}`;
}
function benchmarkPage(){
 const d=D.benchmark,r=d.methods[ui.method], view=r[ui.pool],k=Number(ui.top);
 const names=['Binding','Perturbation','Both references'],c=+ui.reference,n=view.hits[c],subset=view.head.slice(0,k),hits=subset.filter(v=>v[3+c]).length;
 return caseHead('benchmark')+
 `<div class="controls">${field('method','Ranking',Object.keys(d.methods))}${field('pool','Candidate pairs',[['shared','Ranked by both methods'],['full','All in this method']])}
 ${field('reference','Reference',names.map((s,i)=>[i,s]))}${field('top','First k',[10,25,50,100])}</div>
 <div class="pair">
 ${panel(ui.method+' · '+names[c],`${stats([[fmt(view.n),'ranked pairs'],[fmt(n),'matching pairs'],[view.ap[c]===null?'Undefined':fmt(view.ap[c],4),'average precision']])}
 <p>${hits} of the first ${k} pairs match this reference (${pct(hits,k)}). Across the selected list the fraction is ${pct(n,view.n,3)}.</p>
 ${names.map((name,z)=>track(name,subset.filter(v=>v[3+z]).length/k,subset.filter(v=>v[3+z]).length+' / '+k,inks[z])).join('')}
 <p class="small">Bars show label overlap in the same ranking. A binding match and a response match answer different biological questions. ${cites([24,25])}</p>`)}
 <div class="stack">${n===0?info('No positive labels','The denominator for recall is zero here. Average precision is undefined. This result describes reference coverage and cannot establish that the model is useless.',true):
 info('Read this number carefully','Average precision summarizes recovery of known positives at successive score thresholds. Here an unlisted pair counts as a non-match to a reference. That convention does not make it a verified biological negative. '+cites([24,77]))}
 ${info('Eligible pairs in this comparison',ui.pool==='shared'?'Both rankings now concern the same 2,207 pairs. Restricting them this way also discards every pair in the joint binding and perturbation reference. Each method originally returned some of those pairs.':'The complete lists differ in size and coverage. Their average precision values depend on which genes and pairs entered the list. Switch to the shared set for a matched comparison.',true)}
 </div></div>
 <section class="panel mt"><h3>Follow the ranked links</h3>
 <p class="small">Absolute scores within each method. “—” means the pair is absent from a positive list. It may be untested.</p>
 ${table(['Rank','Source','Target','Score','Binding','Perturbation','Both'],subset.map(([a,b,v,...flags],i)=>[i+1,a,b,fmt(v,6),...flags.map(x=>x?'Match':'—')]),'Top candidate pairs and reference overlap')}
 ${details('Scoring, ties and reference coverage',`<p>This atlas uses the supplied K562 folders. It removes self-pairs and keeps the largest absolute score per ordered pair. The ${ui.method} file has ${fmt(r.rows)} rows, ${fmt(r.loops)} self-pairs and ${fmt(r.duplicates)} additional duplicate rows, leaving ${fmt(r.unique)} pairs. Ties at k break alphabetically by source and target. Average precision groups ties and sums precision × recall increment.</p>
 ${table(['Reference','Listed pairs','In selected ranking','Reference covered'],names.map((x,i)=>[x,fmt(d.referenceSizes[i]),fmt(view.hits[i]),pct(view.hits[i],d.referenceSizes[i],3)]),'Reference coverage')}
 <p>These descriptive overlaps use only returned pairs. The paper also studied a design with ten sampled negatives per positive and zeros for missing predictions. Its areas under the curve use a different evaluation setting. This example does not reproduce the paper’s leaderboard. ${cites([24,25,26,77])}</p>`)}
 </section>
 <div class="mt">${info('A label to keep in view','The original file in the CellOracle K562 directory also contains “E7.5_rep1” in its name. The analysis script hard-codes this cluster tag. We follow the repository’s directory assignment and RN117 mapping. The underlying cell provenance was not independently reconstructed. Reference overlap is agreement, not independent validation. '+cites([25,26,70]),true)}</div>
 ${anchors('V02','E10')}`;
}

function bulkPrograms(){
 const d=D.bulk;
 return `<div class="pair mt">${panel('A fixed set of targets',`<p>For each profile, average the signed, standardized expression of mapped target genes in the response panel. Compare that score to the regulator’s own RNA across all profiles. ${cites([44,45,90])}</p>
 ${table(['Factor','In panel / eligible','Positive weights','r with TF RNA'],d.programs.map(p=>[p.factor,p.mapped+' / '+p.total,p.positive,fmt(p.correlation,3)]),'Bulk target-set comparisons')}
 <p class="small">Each mapped target here has a positive prior sign. The score for IRF7 uses one gene. Interpret such limited coverage cautiously.</p>`)}
 ${panel('Sensitivity to sample structure',`<p>Three leading principal components explain ${d.diagnostics.variance.map(x=>pct(x,1)).join(', ')} of standardized panel variance. Centering within groups changes the ISG15–IFIT1 comparison.</p>
 ${table(['Grouping','Levels','Pearson r'],[['Original',1,fmt(d.corr[d.panel.findIndex(x=>x.symbol==='ISG15')][d.panel.findIndex(x=>x.symbol==='IFIT1')],4)],...d.diagnostics.groups.map(g=>[g.name,g.levels,fmt(g.example,4)])],'Correlations after within-group centering')}
 <p class="small">Each row starts from the same GD462 release. Centering is a diagnostic. It leaves other possible sources of variation. ${cites([9,10])}</p>`)}</div>`;
}
function workflow(path){
 const bulk=path==='B';
 return `<div class="workspace"><div>
 ${D.workflows.filter(w=>w.id[0]===path).map(w=>`<div class="entry">${tag('Step '+w.id)}<h3>${html(w.title)}</h3><p>${html(w.step)}</p><p>${html(w.check)} ${cites(w.refs)}</p></div>`).join('')}
 </div><div class="stack">
 ${bulk?panel('One matrix, two layouts',`<p>Switching the axis changes the interface. It must preserve the pairs of observations underlying every correlation.</p>
 ${table(['Use','Rows','Columns','ISG15'],[['Network matrix','462 people','28 genes','Column 15'],['GENIE3 in R','28 genes','462 people','Row 15']],'Input matrix orientations')}
 <p class="small">The example uses the 14 specified regulators first. ${cites([10,35,78])}</p>`):panel('From raw counts to a paired contrast',`<p>Pool within each donor and condition before taking logarithms. For each gene, check the resulting totals against the two original libraries. ${cites([13,14,60])}</p>
 <pre>p = log₂(1 + 10⁶ × gene / library)
change = p(stimulated) − p(control)</pre>
 ${details('Cell retention by donor label',table(['Condition','Input','Singlets','Labeled'],D.interferon.attrition.map(([c,...ns])=>[c,...ns.map(n=>fmt(n))]),'Input and retained cells per public donor label')+'<p>Sorted by size within each condition. Rows are anonymous and cannot be used to recover pairing. Multiplets are excluded before analysis.</p>')}`)}
 ${info('Report the result',bulk?'IFI44L is the most connected panel gene at signed power 4. IRF7 leads the fitted ISG15 predictor ranking. These findings describe different properties of the selected panel. '+cites([9,10,35,75]):'The average paired ISG15 increase in CD14+ monocytes is 7.26 log₂(1 + CPM) units. All eight paired changes are positive. Condition and library effects cannot be fully separated in these two libraries. '+cites([13,14]),true)}
 <div class="tools">${bulk?link('case/bulk/explore','Inspect the panel','button')+link('lab/E06','ISG15 calculation'):link('case/paired/programs','Inspect target scores','button')+link('tool/scenic','Follow SCENIC')}</div>
 </div></div>`;
}
function programPage(groupNames){
 const d=D.interferon,p=d.programs.find(x=>x.group===ui.group&&x.factor===ui.program),f=d.folds.find(x=>x.group===ui.group);
 const avg=xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length;
 const a=d.results.find(x=>x.group===ui.group&&x.gene===ui.program);
 const summaries=p.quartiles.map((q,i)=>[i?'Stimulated':'Control',...q.map(x=>fmt(x,3)),fmt(p.means[i],3)]);
 const foldMean=avg(f.changes);
 return `<div class="controls">${field('group','Cell population',groupNames)}${field('program','Prior regulator',uniq(d.programs.map(x=>x.factor)))}</div>
 <div class="workspace"><div class="stack">${panel(ui.program+' · target program',`<p>Signed mean of log₂(1 + CPM) across a fixed set of ${p.mapped} mapped genes. Each point compares two summed libraries for the same donor. The dashed line marks the mean. ${cites(p.refs)}</p>
 ${pairPlot({differences:p.changes,meanChange:avg(p.changes)})}
 ${stats([[sign(avg(p.changes),3),'paired target-score change'],[a?sign(a.meanChange,3):'Outside panel','paired TF RNA change']])}
 <p>The two readouts use the same donor groups. The target score averages across genes, while TF RNA is a single transcript.</p>
 ${details('Read the sorted changes',table(['Sorted pair','Change'],p.changes.map((x,i)=>[i+1,sign(x,5)]),'Target-set differences'))}`)}
 ${panel('Cell scores and donor scores',`${table(['Condition','Cell Q1','Cell median','Cell Q3','Donor mean'],summaries,'Individual cell quartiles and mean pseudobulk scores')}<p>Q1 and Q3 are the 25th and 75th percentiles across cells. The last column averages the ${p.pairs} donor-level library scores. Summing counts before the logarithm changes the scale.</p>`)}
 </div><div class="stack">${panel('Coverage of the prior network',`${track('Eligible',1,fmt(p.total))}${track('Mapped',p.mapped/p.total,fmt(p.mapped))}${track('Detected',p.detected/p.total,fmt(p.detected),inks[1])}
 <p>${p.positive} mapped targets have positive and ${p.mapped-p.positive} have negative signs. Zero-count genes remain in the denominator. The score excludes self-links, conflicting or absent signs and ambiguous expression symbols. ${cites([45,80,90])}</p><p class="small">This atlas calculation uses a transparent signed mean. It does not measure protein activity directly.</p>`)}
 ${panel('Challenge the selection · STAT1',`<p>Hold out one donor at a time in ${html(f.group)}. Rank positive-prior targets by correlation with STAT1 across remaining control donors. Freeze ten genes and measure their mean change in the withheld pair.</p>
 ${stats([[f.used,'different genes selected'],[f.common,'common to all shortlists']])}
 <p>Across ${f.changes.length} folds the mean shift is ${sign(foldMean,3)}. A consistent change can coexist with unstable membership. This comparison always uses STAT1, whatever factor is selected above. ${cites([13,14,45,59,90])}</p>
 ${details('Held-out changes',table(['Sorted fold','Mean change'],f.changes.map((v,i)=>[i+1,sign(v,5)]),'Held-out comparison'))}`)}
 </div></div>
 <div class="tools">${link('case/paired/workflow','Review the analysis','button')+link('lab/E08',byId(D.exercises,'E08').title)+link('tool/scenic','Compare with SCENIC')}</div>`;
}

function donorPlot(a,pooled){
 const log=(g,l)=>Math.log2(1+g*1e6/l);
 const donors=a.rawPairs.map(r=>[log(r[1],r[2]),log(r[4],r[5])]);
 const limit=Math.max(1,Math.ceil(Math.max(...donors.flat(),...pooled)));
 const x=v=>80+230*v/limit, y=v=>273-230*v/limit;
 let marks='';
 for(let i=0;i<=4;i++){
   const n=limit*i/4, s=fmt(n,Number.isInteger(n)?0:2);
   marks+=`<path d="M80 ${y(n)}H310M${x(n)} 273V43" stroke="#d2ded6"/>`+
     labelSVG(x(n),293,s,'#435d5b',13)+labelSVG(70,y(n)+4,s,'#435d5b',13,'end');
 }
 marks+=`<path d="M80 273L310 43" stroke="#52716d" stroke-width="1.45" stroke-dasharray="5 4"/>`;
 for(const [before,after] of donors){
   marks+=`<circle cx="${x(before)}" cy="${y(after)}" r="6.2" stroke="#fff" stroke-width="1.2" fill="#006f60" fill-opacity=".78"><title>${fmt(before,3)} to ${fmt(after,3)}</title></circle>`;
 }
 marks+=`<path transform="translate(${x(pooled[0])} ${y(pooled[1])})" d="M-8 0H8M0 -8V8" stroke="#b6481c" stroke-width="4"/>`;
 return panel('Pooled and paired comparisons',SVG(385,334,ui.gene+' expression in paired donors. Coordinates follow in the table.',
   marks+labelSVG(195,321,'Control · log₂(1 + CPM)','#3f5755',14)+labelSVG(0,0,'Stimulated · log₂(1 + CPM)','#3f5755',14,'middle','transform="translate(22 155) rotate(-90)"'),'chart')+
   `<div class="legend">${dot(inks[0],'One point per donor')}<span><b style="color:#a9411b">+</b> Pooled counts</span></div>
   <p>The diagonal means equal expression. The pooled point weights counts by library depth. Points can overlap. ${cites([13,14,59])}</p>
   ${details('Read the paired coordinates',table(['Sorted pair','Control','Stimulated','Change'],[...donors,pooled].map(([c,s],i)=>[i===donors.length?'Pooled':i+1,fmt(c,3),fmt(s,3),sign(s-c,3)]),'Log expression and change'))}`);
}
