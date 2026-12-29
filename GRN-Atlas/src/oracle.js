const coSteps=[['map','Cell map'],['network','Fitted links'],['shift','Paper'],['projection','Local fit'],['score','Scores'],['python','Python guide']];
function coControls(metric=false){
 return `<div class="controls">${field('cluster','Cell group',D.oracle.groups.map(g=>[g.cluster,g.cluster+' · '+g.n+' cells']))}
  ${field('factor','Transcription factor',D.oracle.factors)}
  ${metric?field('metric','Color the map by',[['lineage','Cell group'],['detected','RNA detection'],['out','Outgoing links'],['time','Pseudotime']]):field('compareCluster','Compare group',D.oracle.groups.map(g=>g.cluster))}
  </div>`;
}
function coSummary(g){
 const f=g.factors[ui.factor];
 return `<p class="small">${html(lineage(g)[1])} · ${g.cluster} · mouse</p>${stats([[g.n,'cells'],[pct(f.detected,g.n),'detect '+ui.factor+' RNA'],[f.outgoing,'retained targets']])}
 <p>${f.detected} of ${g.n} cells have a positive count for <em>${ui.factor}</em>. The fitted network retains ${f.positive} positive and ${f.outgoing-f.positive} negative outgoing coefficients for this factor.</p>
 <p>${f.outgoing?'Expression, model connectivity and the predicted response to changing a factor are three different quantities.':'Zero retained targets can reflect limited data, the prior or filtering. It cannot establish that this factor has no role.'}</p>${refs([21,23])}`;
}
function coMap(g){
 const desc={lineage:'Colors mark tutorial annotations. The dashed ring locates the selected group.',detected:'Color shows the percentage of cells with a positive raw count in each group.',time:'Color shows median diffusion pseudotime in the expression file, not elapsed hours.',out:'Color shows the number of outgoing links retained for this factor in each group.'};
 const gr=D.oracle.groups;
 return coControls(true)+`<div class="workspace">
  <figure class="panel"><div class="between">${tag('Expression · Force-directed layout')}<span class="num">${fmt(D.oracle.n)} cells</span></div>
   ${mapArt()}
   <div class="legend">${ui.metric==='lineage'?lineages.map(l=>dot(l[2],l[0])).join(''):'<span>Lower</span><span style="display:inline-block;width:145px;height:9px;border-radius:5px;background:linear-gradient(to right,hsl(171,35%,80%),hsl(86,55%,56%),hsl(10,79%,34%))"></span><span>Higher</span>'}</div>
   <figcaption>${desc[ui.metric]} Select a group on the map or use the menu. Nearby coordinates are binned, with larger dots for more cells. The branches show expression similarity. ${cites([19,21,23])}</figcaption>
  </figure>
  <div class="stack">${panel(ui.factor+' in '+g.cluster,coSummary(g)+`<div class="tools">${link('case/celloracle/network','Inspect fitted links','button')}${link('lesson/O01','Start lesson O01')}</div>`)}
   ${info('Which cells are these?',`Paul and colleagues profiled mouse bone marrow. Kamimoto and colleagues report ${fmt(2730)} cells in Extended Data Fig. 1a. This tutorial object contains ${fmt(D.oracle.n)} cells, ${fmt(D.oracle.genes)} features and ${gr.length} groups. The two totals alone cannot explain which cells differ. ${cites([18,19,21,23])}`)}
   ${info('Follow the modeling steps','The annotated expression matrix supplies RNA. A separate mouse accessibility atlas and a target dictionary restrict which edges can enter the regression. Projected shifts require a further model. '+cites([20,21,22,83]),true)}
  </div></div>
  ${details('Browse all groups as a table',table(['Group','Cells','RNA detected','Median pseudotime','Outgoing','Incoming'],gr.map(o=>{
  const f=o.factors[ui.factor];return [`<button class="link" data-key="cluster" data-val="${o.cluster}">${o.cluster}</button>`,o.n,f.detected,fmt(o.time,3),f.outgoing,f.incoming];}),'Group summaries for '+ui.factor,gr.indexOf(g))+'<p>MEP marks megakaryocyte–erythroid progenitors. GMP marks granulocyte–monocyte progenitors. GMPl is a separate later progenitor label in the tutorial. Cluster suffixes are labels, not a measured time scale.</p>')}
  <div class="tools">${link('case/celloracle/network','Next · Fitted links')}</div>`;
}
function coFan(f,pick){
 const list=f.targets.slice(0,8);
 if(pick&&!list.includes(pick))list.splice(7,1,pick);
 if(!list.length)return info('No retained link','Change group or factor to inspect the model. Retained edges depend on the filter.',true);
 const h=Math.max(174,list.length*38+14);
 let body='';
 list.forEach((t,i)=>{
   const y=h/2+38*(i-(list.length-1)/2),selected=pick===t,col=colorWeight(t.weight);
   body+=`<g class="selectable" data-key="chosen" data-val="${t.gene}" style="cursor:pointer"><path d="M115 ${h/2} C180 ${h/2} 185 ${y} 254 ${y}" fill="none" stroke="${col}" stroke-width="${selected?3.5:1.8}" ${t.weight<0?'stroke-dasharray="6 4"':''}/>
    <path d="M246 ${y-5}l8 5-8 5" stroke="${col}" fill="none" stroke-width="2"/>
    <rect x="263" y="${y-15}" width="164" height="30" rx="7" fill="${selected?col:'#eef1e9'}"/>${labelSVG(273,y+5,t.gene,selected?'white':'#17383a',14,'start')+labelSVG(417,y+5,sign(t.weight,3),selected?'white':col,14,'end')}</g>`;
 });
 body+=`<rect x="9" y="${h/2-23}" width="112" height="46" rx="23" fill="#0a4543"/>`+labelSVG(65,h/2+6,ui.factor,'white',20);
 return SVG(438,h,'Directed model coefficients. Positive links are solid, negative links dashed. Values appear in the table below.',body);
}
function coNetwork(g){
 const f=g.factors[ui.factor], b=coGroup(ui.compareCluster),other=b.factors[ui.factor];
 const list=f.targets.slice(0,ui.edgeLimit==='all'?f.targets.length:+ui.edgeLimit);
 const pick=f.targets.find(t=>t.gene===ui.chosen)||f.targets[0];
 const match=other.targets.find(t=>t.gene===pick?.gene);
 const refit=ui.factor==='Gata1'&&D.simulation.networks['2000'].find(x=>x.cluster===g.cluster).targets.find(t=>t.gene===pick?.gene);
 const shared=f.targets.filter(t=>other.targets.some(s=>s.gene===t.gene)).length;
 const signed=f.targets.filter(t=>other.targets.some(s=>s.gene===t.gene&&Math.sign(s.weight)!==Math.sign(t.weight))).length;
 const eligible=D.oracle.possible[ui.factor];
 return coControls()+`<div class="workspace"><div class="stack">
  ${panel(ui.factor+' → candidate targets',`<p>${g.cluster} · ${f.outgoing} outgoing links among ${fmt(g.retained)} retained edges. Select a target or use the table.</p>${coFan(f,pick)}
  <p class="small">Up to eight links by absolute coefficient, including the selected target. A dashed line has a negative fitted coefficient. These signs describe a regression. ${cites([18,21,23])}</p>`)}
  ${panel('Change the cell group',`<p>Pairs shared by the two retained lists. Compare the same factor in two contexts.</p>
  ${track(g.cluster,f.outgoing/Math.max(f.outgoing,other.outgoing,1),f.outgoing)}
  ${track(b.cluster,other.outgoing/Math.max(f.outgoing,other.outgoing,1),other.outgoing,inks[3])}
  ${stats([[shared,'shared targets'],[signed,'opposite signs'],[pct(shared,f.outgoing+other.outgoing-shared),'overlap / union']])}
  <p>${g===b?'Choose another group to compare cell states.':'Differences in sample count, RNA detection, smoothing and selection can all change the list. This is a descriptive comparison.'}</p>${refs([21,23])}`)}
  </div><div class="stack" id="co-inspect">
  ${pick?panel(ui.factor+' → '+pick.gene,`${tag('Fitted · '+g.cluster)}${stats([[sign(pick.weight,4),'mean coefficient'],[fmt(pick.rank),'row in cluster list']])}
   <p><b>Where the link came from.</b> The mm9 prior associates ${pick.regions} distinct motif-positive region${pick.regions===1?'':'s'} with this target. The additional Paul dictionary ${pick.extra?'also contains this pair.':'does not list this pair.'}</p>
   <p>In ${b.cluster}, ${match?'the retained coefficient is '+sign(match.weight,4)+'.':'this pair is absent from the retained list. Its coefficient is unknown here.'}</p>
   ${ui.factor==='Gata1'?`<p><b>Independent refit.</b> With the 2,000-link cap, ${refit?'the same pair ranks '+refit.rank+' with coefficient '+sign(refit.weight,4)+'.':'the local model did not retain this pair.'} ${link('case/celloracle/projection','Compare the models')}</p>`:''}
   <p class="small">The region count describes prior assignments. It does not count binding events in these cells. The row is ordered by absolute coefficient among all factors in this group. ${cites([20,21,23,83])}</p>`):info('Evidence unavailable','No outgoing link survived in this selection. The rest of the graph can still be inspected.')}
  ${info('Two routes into the prior',`${fmt(eligible)} possible ${ui.factor} targets match the mm9 prior and the expression feature list, excluding the factor itself. The tutorial adds a dictionary of prior targets. Among five selected factors, 46 retained links across groups occur only in that extra list, covering 15 distinct pairs. ${cites([21,23,83])}`)}
  <div><button class="chip" data-action="example">Inspect Cebpa → Hp in GMP_0 ${arrow}</button></div></div></div>
  <div class="panel mt"><div class="between"><h3>Retained targets · ${g.cluster}</h3>${field('edgeLimit','Show rows',[['8','First 8'],['25','First 25'],['all','All targets']])}</div>
  ${list.length?table(['Target','Coefficient','Rank in group','mm9 regions','Extra prior','In '+b.cluster],list.map(t=>[`<button class="link" data-key="chosen" data-val="${t.gene}">${t.gene}</button>`,sign(t.weight,5),t.rank,t.regions,t.extra?'Yes':'No',other.targets.some(s=>s.gene===t.gene)?'Retained':'Absent']),'CellOracle target links',list.indexOf(pick)):'<p>No targets retained.</p>'}
  <p class="small">${list.length} of ${f.outgoing} targets shown. The source model uses bagged ridge regression. In the tutorial, filtering uses p ≤ 0.001 and a 2,000-link cap per group. The filter is a modeling choice and provides no causal guarantee. ${cites([21,23])}</p></div>
  <div class="tools">${link('case/celloracle/shift','Next · Read a simulation','button')}${link('lab/E11','Check the arithmetic')}</div>`;
}

function coSimulation(){
 const outcomes={
  intact:['Fitted network','The authors report a predicted block in erythroid development and a milder effect in early granulocyte differentiation. The visible response depends on which progenitor states are represented.'],
  shuffled:['Randomized network','After randomizing the regulatory model, the study found only small shifts and lost much of the expected pattern. This control probes how much information the fitted network contributes.'],
  direct:['No propagation','A change in Gata1 expression alone produced small shifts in the authors’ comparison. This control removes downstream propagation. It does not estimate the biological effect of a real deletion.']
 };
 const t=outcomes[ui.sim||'intact'];
 return `<div class="pair"><div class="stack">${panel('A virtual loss of Gata1',`<p>Use the published mouse example here, independent of the factor selected on the map. Kamimoto and colleagues compared the model with two controls in Supplementary Fig. 3.</p>
 ${tabs('sim',[['intact','Fitted'],['shuffled','Randomized'],['direct','No propagation']],'Simulation control')}
 ${info(t[0],t[1])}${refs([18,22])}
 <p class="small mt">This panel summarizes the paper. The map in the first tab shows expression coordinates only. No simulated field has been superimposed on it.</p>`)}
 ${panel('Three different observations',table(['Study context','Reported Gata1 simulation'],[['Paul · mouse','Erythroid and granulocyte effects'],['Dahlin · mouse','Both lineage effects also described'],['Setty · human','Erythroid effect. Granulocyte phenotype absent.']],'Reported simulation contrasts')+`<p>One explanation offered by the authors is limited granulocyte representation in the human dataset. These are predictions in different data, not three independent intervention experiments. ${cites([18])}</p>`)}
 </div>
 ${panel('How the model gets there',`<ol><li><b>Choose candidate regulators.</b> Motifs and linked regions restrict the candidate predictors. The expression model estimates their weights within a cell group.</li>
 <li><b>Refit the selected network.</b> The simulation fits ridge models to filtered predictors. The displayed discovery coefficients are not themselves the simulation matrix.</li>
 <li><b>Propagate a modeled change.</b> The tutorial sets the modeled Gata1 input to zero and propagates expression changes for three iterations. These steps have no duration in hours.</li>
 <li><b>Find comparable neighbors.</b> Compare the predicted expression change with observed differences between nearby cells. Weight those neighbors and project the displacement into the existing layout.</li>
 <li><b>Check the reference direction.</b> Compare the projected shift with a pseudotime gradient in sufficiently populated regions. A missing state cannot be recovered by moving toward its nearest observed neighbor.</li></ol>
 ${refs([18,21,22,81])}${details('Would more rounds always help?','<p>The paper reports that the total magnitude of simulated changes often approached a plateau after a few iterations. Cebpa in one mouse dataset was an exception. Inspect convergence and the projected direction separately. See Supplementary Figs. 4–6.</p>')}`)}</div>
 <div class="tools">${link('case/celloracle/projection','Next · Explore the local fit','button')}${link('lesson/O04','Learn about virtual changes')}</div>`;
}
function scoreView(){
 const k=ui.score;
 const [dx,dy,score,meaning]={along:[118,0,'+1','The modeled shift aligns with increasing pseudotime.'],against:[-118,0,'−1','The modeled shift opposes increasing pseudotime.'],across:[0,-118,'0','A perpendicular change has zero alignment despite nonzero length.'],empty:[0,0,'N/A','A masked area lacks a reliable comparison. Keep it out of the score denominator.']}[k];
 const x=180+dx,y=148+dy;
 const arrowLine=(ax,ay,bx,by,col)=>{
   const a=Math.atan2(by-ay,bx-ax);
   return `<path d="M${ax} ${ay} L${bx} ${by} M${bx-13*Math.cos(a-.49)} ${by-13*Math.sin(a-.49)} L${bx} ${by} L${bx-13*Math.cos(a+.49)} ${by-13*Math.sin(a+.49)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`;
 };
 const diagram=SVG(360,238,meaning,`<circle cx="180" cy="148" r="49" stroke="#bfd3c8" stroke-dasharray="4 4" fill="none"/>
 <path d="M25 148H335M180 12V211" stroke="#c3d6cc" stroke-width="1.1"/>${arrowLine(180,167,298,167,inks[0])}${k==='empty'?labelSVG(180,116,'Masked',inks[1],16):arrowLine(180,148,x,y,inks[1])}
 ${labelSVG(240,199,'Increasing pseudotime',inks[0],14)}${labelSVG(k==='against'?99:244,k==='across'?60:126,k==='empty'?'':'Predicted shift',inks[1],15)}`);
 return `<div class="pair">${panel('Which way does the arrow point?',`<p>Change the relation between two unit vectors. This is a geometry exercise using exact directions.</p>
 ${tabs('score',[['against','Opposite'],['along','Aligned'],['across','Perpendicular'],['empty','Masked']],'Choose vector orientation')}
 ${diagram}${info('Unit-vector dot product  ·  '+score,meaning)}
 <p class="small mt">Mathematical illustration only. The numbers are not observed scores from any cell.</p>`)}
 <div class="stack">${panel('What CellOracle compares',`<p>The perturbation score is an inner product. Multiply each component of the projected shift by the corresponding component of the developmental direction, then add.</p>
 <pre>score = Δx × gx + Δy × gy
      = ‖Δ‖ × ‖g‖ × cos(θ)</pre>
 <p>Positive and negative scores describe alignment or opposition to the chosen direction. Magnitudes also matter unless both vectors are normalized. A score of zero can mean orthogonality or a zero vector. It does not rule out a biological effect.</p>
 ${refs([18,22,81])}`)}
 ${info('Check the map before the score','Vary the root, branch, smoothing, embedding and density mask. A reversed root can reverse the reference direction. The local fit derives the gradient from the diffusion ordering in the count file. The lab’s simulation notebook uses a different input object.',true)}
 ${quiz('score','Would a negative score prove that the TF represses its target?',['Yes, both quantities have a sign.','No, this sign compares two directions.'],1,'A fitted link and a two-dimensional alignment measure different things.',[18,22])}</div></div>
 <div class="tools">${link('case/celloracle/python','Next · Python walkthrough','button')}${link('case/benchmark','Check K562 link recovery')}</div>`;
}
function pythonView(){
 return `<div class="pair"><div class="stack">${panel('Two ways to follow the analysis',`<p><b>Replay the results.</b> The example archive includes summaries of fitted links from the lab. Run E11 in Python, R, Rust or Python + Rust to check the numbers without installing CellOracle.</p><p><b>Study the package.</b> The Python walkthrough fits networks from the expression and prior files in a separate environment. The Local fit tab shows the resulting projection. The code and public inputs are linked below. The reader never executes Python.</p>${refs([18,21,22,23])}<div class="tools">${link('downloads','Get the examples','button')}${link('lesson/O01','Six lessons')}</div>`)}
 ${info('Version and use conditions',`The online documentation labels itself 0.18.0. The linked Python distribution is 0.20.0. The archived data come from revision 7948870. Check versions before loading saved objects. The repository specifies noncommercial academic use and directs other users to the lab. ${cites([23,27,28,82])}`,true)}</div>
 ${panel('Choose the right output',table(['Question','Method','Readout'],[['Are these targets jointly enriched?','SCENIC','AUCell enrichment'],['Which region could connect TF and gene?','SCENIC+ or Pando','Candidate regulatory triplet'],['What cell-state shift does the model predict?','CellOracle','Projected change and alignment'],['Did a response follow a measured intervention?','Perturb-seq','Observed expression contrast']],'Comparison of approaches')+refs([18,29,30,31,57])+`<div class="tools">${link('tools','Compare all methods')}</div>`)}
 </div>
 <div class="homeblock"><h2>Walk through the Python objects</h2>
 <p class="lead mt">Read these API excerpts in order. The complete example includes assumptions, version notes and input checks. The original paper and the packaged tutorial describe different processing snapshots.</p>
 <div class="grid mt">${D.walkthrough.map((step,i)=>panel((i+1)+' · '+step.title,`<p>${html(step.explain)}</p><pre><code>${html(step.code)}</code></pre><p><b>Check.</b> ${html(step.check)} ${cites(step.refs)}</p>${details('Inspect the exported results · '+step.id,`<p>Rust checks values exported from this step. Use the separate Python environment to fit or simulate a network.</p><example-code exercise="${step.id}"></example-code>`)}`)).join('')}</div></div>
 <div class="tools">${link('downloads','Download examples','button')}${link('lab/E11','Check a network')}${link('lab/E12','Interpret an arrow')}</div>`;
}
function oraclePage(part){
 const mode=findKey(coSteps,part,'map'),g=coGroup(ui.cluster);
 return crumb(['cases','Cases'],['','CellOracle'])+`<div class="head"><div class="eyebrow">Featured chapter · Case F</div><h1>CellOracle</h1>
 <p class="lead">How could losing one regulator shift a developing blood cell? Follow the Python package from Kenji Kamimoto, Samantha Morris and colleagues through a mouse example. ${cites([18,19,21,22])}</p>
 <div class="row">${link('case/celloracle/projection','See the fitted projection')}${link('lessons/O','Read the six lessons')}${link('case/benchmark','Compare K562 predictions')}</div></div>`+
 steps('case/celloracle',coSteps,mode)+({map:coMap,network:coNetwork,shift:coSimulation,projection:projectionView,score:scoreView,python:pythonView}[mode])(g)+
 `<div class="homeblock"><h2>Inside CellOracle</h2><div class="pair mt">${lessonLinks('O')}</div></div>`;
}

function plotProjection(sim,run,picked,randomized,scale){
 const offset=randomized?2:0, name=randomized?'Randomized changes':'Modeled Gata1 loss';
 const pitch=11.5;
 const position=id=>[18+(id%sim.size)*pitch,18+(sim.size-1-Math.floor(id/sim.size))*pitch];
 const art=sim.grid.map(([id],i)=>{
   const [x,y]=position(id), v=run.vectors[i],dx=v[offset],dy=v[offset+1],score=v[randomized?5:4];
   const angle=-Math.atan2(dy,dx)*180/Math.PI;
   const color=score<0?'#b04422':score>0?'#006b60':'#485659';
   const checked=picked===i;
   return `<g data-key="gridPoint" data-val="${id}" style="cursor:pointer" transform="translate(${x} ${y})">
   <title>Grid ${id} · ${sign(score,6)}</title>
   <rect x="-5.7" y="-5.7" width="11.4" height="11.4" rx="2" fill="${color}" fill-opacity="${.045+.72*Math.sqrt(Math.abs(score)/scale)}"/>
   ${dx||dy?`<path d="M-4 0H4L1 -2M4 0L1 2" stroke="${color}" stroke-width="1.25" fill="none" transform="rotate(${angle})"/>`:'<circle r="1.3"/>'}</g>`;
 }).join('');
 const [x,y]=position(sim.grid[picked][0]);
 return SVG(485,485,name+' on a 40 by 40 grid. Use the position menu or the table to inspect the vectors.',art+`<circle pointer-events="none" cx="${x}" cy="${y}" r="10" fill="none" stroke="white" stroke-width="5"/><circle cx="${x}" cy="${y}" r="10" stroke="#142f2d" stroke-width="2.5" fill="none" pointer-events="none"/>`,'projectionPlot');
}
function directionDetail(g,v){
 const arrows=[[g[4],g[5],inks[3]],[v[0],v[1],inks[1]],[v[2],v[3],inks[0]]];
 const shapes=arrows.map(([dx,dy,c],i)=>dx||dy?`<path transform="translate(120 107) rotate(${-Math.atan2(dy,dx)*180/Math.PI})" d="M0 0H${83-11*i}l-9 -5m9 5l-9 5" stroke="${c}" stroke-width="3.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`:'').join('');
 return SVG(240,213,'Local vector directions, normalized for legibility. Components follow in the table.',
   `<circle cx="120" cy="107" r="86" fill="#f3f5eb" stroke="#d1dcd5"/><path d="M20 107h200M120 7v200" stroke="#afc1b9" stroke-dasharray="4 4"/>${shapes}<circle cx="120" cy="107" r="4" fill="#123b3b"/>`,'compass')+
   `<div class="legend">${dot(inks[3],'Gradient')+dot(inks[1],'Model')+dot(inks[0],'Randomized')}</div>`;
}
function refitComparison(){
 const sim=D.simulation,group=ui.fitCluster,published=coGroup(group).factors.Gata1.targets;
 const base=new Set(published.map(t=>t.gene));
 const results=['2000','10000'].map(cap=>{
   const g=sim.networks[cap].find(x=>x.cluster===group), shared=g.targets.filter(t=>base.has(t.gene));
   return [fmt(+cap),fmt(g.retained),g.targets.length,shared.length,g.targets.length||base.size?pct(shared.length,base.size+g.targets.length-shared.length):'Undefined'];
 });
 return panel('How closely does the refit agree?',`<div class="controls">${field('fitCluster','Group for Gata1 comparison',D.oracle.groups.map(g=>g.cluster))}</div>
 <p>The lab’s released list contains ${published.length} outgoing Gata1 targets in ${group}. Compare target membership after fitting again with the two different caps. Only the 2,000-link setting uses the same nominal cap as the release.</p>
 ${table(['Cap','All links','Gata1','Shared','Jaccard'],results,'Released versus locally fitted Gata1 sets')}
 <p class="small">Jaccard is the intersection divided by the union. A difference may arise from software versions, numerical choices, candidate ordering or filtering. This comparison reuses the same underlying cells. ${cites([21,23,28,83])}</p>`);
}
function projectionView(){
 const sim=D.simulation,run=sim.runs[+ui.projection];
 const minimum=sim.runs[0].vectors.reduce((best,v,i,a)=>v[4]<a[best][4]?i:best,0);
 const index=ui.gridPoint===''?minimum:sim.grid.findIndex(g=>String(g[0])===ui.gridPoint);
 const g=sim.grid[index],v=run.vectors[index];
 const scale=Math.max(...sim.runs.flatMap(r=>r.vectors.flatMap(a=>[Math.abs(a[4]),Math.abs(a[5])])));
 const medianAbs=j=>{
   const a=run.vectors.map(v=>Math.abs(v[j])).sort((x,y)=>x-y);
   return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
 };
 const negative=(r,j)=>r.vectors.filter(a=>a[j]<0).length;
 const parameter=r=>fmt(r.cap)+' cap · '+r.steps+(r.steps===1?' step':' steps');
 const options=sim.runs.map((r,i)=>[String(i),parameter(r)]);
 const scoreNote=v[4]<0?'The modeled shift opposes the reference here.':v[4]>0?'The modeled shift aligns with the reference here.':'This projection has a zero inner product.';
 return `<div class="between"><h2>Gata1 loss on the mouse blood map</h2>${tag('Independent run  /  CellOracle '+sim.version)}</div>
 <p class="lead mt">The model starts from ${fmt(D.oracle.n)} observed cells and projects changes onto their existing layout. Compare the predicted direction with a shuffled control at the same location. ${cites([18,21,22,23,28])}</p>
 <div class="controls mt">${field('projection','Link cap per group and propagation',options)}
 ${field('gridPoint','Inspect a grid position',[['','Lowest score in the first run'],...sim.grid.map(([id])=>[id,'Grid '+id])])}</div>
 <div class="pair">
 ${[false,true].map((rnd,i)=>panel(rnd?'Randomized changes':'Modeled Gata1 loss',`<p>${negative(run,4+i)} of ${sim.grid.length} retained positions oppose the gradient. Median absolute score <b>${fmt(medianAbs(4+i),6)}</b>.</p>
 ${plotProjection(sim,run,index,rnd,scale)}<div class="legend">${dot('#b04422','Opposes')+dot('#006b60','Aligns')}<span>Grid ${g[0]} · ${sign(v[4+i],6)}</span></div>`)).join('')}
 </div>
 <p class="small mt">Select an arrow or choose a grid position above. Arrows have equal length to show direction. Darker tiles indicate greater absolute alignment on the same square-root scale in every view. Small changes can oppose the gradient too. Compare magnitudes as well as directions. Blank areas failed the density mask. The default point is an extreme in the first run, chosen for inspection.</p>
 <div class="pair mt"><div class="stack">${panel('Grid '+g[0]+' · inspect the vectors',directionDetail(g,v)+`<p class="small">Arrow lengths in this detail separate the directions. The calculation below uses the original components.</p>
 ${table(['Vector','x','y','Inner product'],[['Gradient',sign(g[4],6),sign(g[5],6),'Reference'],['Model',sign(v[0],6),sign(v[1],6),sign(v[4],6)],['Control',sign(v[2],6),sign(v[3],6),sign(v[5],6)]],'Components for grid point '+g[0])}
 <pre>Δx × gx + Δy × gy = ${sign(v[4],6)}</pre><p>${scoreNote} A local sign cannot establish movement, repression or a particular future fate. ${cites([18,22,81])}</p>`)}
 ${info('Which control?','CellOracle 0.20.0 shuffles entries of the predicted change matrix within rows and flips signs. This comparison differs from the paper’s randomized-network and no-propagation experiments. '+cites([18,22,28]),true)}</div>
 <div class="stack">
 ${panel('Hold the position fixed',`<p>Change only the propagation count or the link cap. The same grid location is highlighted across runs.</p>
 ${table(['Run','Model','Randomized'],sim.runs.map(r=>[parameter(r),sign(r.vectors[index][4],6),sign(r.vectors[index][5],6)]),'Sensitivity at selected position',+ui.projection)}
 <p>${sim.pcs} components · ${sim.k} smoothing neighbors · 200 transition neighbors. The gradient uses a cubic fit to the supplied diffusion pseudotime. Retain points passing both mass filters at 0.01 on a 40 × 40 grid. ${cites([21,22,23])}</p>
 <p class="small">A common mask permits spatial comparison. Grid points share cells and do not provide independent replication. Reversing a root could reverse a sign.</p>`)}
 ${refitComparison()}</div></div>
 ${details('All retained grid positions · '+parameter(run),table(['Grid','Projected x','Projected y','Gradient x','Gradient y','Model','Randomized'],sim.grid.map(([idx,x,y,t,gx,gy],i)=>[`<button data-key="gridPoint" data-val="${idx}" class="link">${idx}</button>`,sign(run.vectors[i][0],6),sign(run.vectors[i][1],6),sign(gx,6),sign(gy,6),sign(run.vectors[i][4],6),sign(run.vectors[i][5],6)]),'Grid values',index))}
 <div class="tools">${link('case/celloracle/score','Next · Interpret a score','button')+link('case/celloracle/python','Python walkthrough')+link('lab/E12','Check a calculation')}</div>`;
}
