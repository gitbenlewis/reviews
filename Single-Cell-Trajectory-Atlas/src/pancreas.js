const orderNames=['Ngn3 low · reference','Ngn3 high · second origin','Beta · late challenge','Full cohort · matched root','Full cohort · ductal root','Supplied Palantir order'];
const kernelNames=[['velocity','Velocity'],['order','DPT'],['mixed','Equal mix']];
function cellControls(i,extra=''){
 const jumps=['Ngn3-low root','Ngn3-high example','Beta challenge','Delta representative','First matrix row'];
 const indices=[...A.audit.roots,A.boundary.indexOf(3),0];
 return `<div class="controls toolbar">${inputNumber('cell','Cell',i,A.xy.length)}
 <label class="control"><span>Jump to a cell</span><select data-set="cell" id="jump"><option value="${i+1}">${A.groups[A.group[i]]} · ${i+1}</option>${jumps.map((label,j)=>`<option value="${indices[j]+1}">${label}</option>`).join('')}</select></label>${extra}</div>`;
}
function rankCor(x,y){
 const ranks=xs=>{
   const ix=xs.map((_,i)=>i).sort((a,b)=>xs[a]-xs[b]),r=[];
   for(let i=0,j;i<xs.length;i=j){
     j=i+1;while(j<xs.length&&xs[ix[i]]===xs[ix[j]])j++;
     for(let k=i;k<j;k++)r[ix[k]]=(i+j-1)/2;
   }return r;
 };
 if(x.length<2)return null;
 const a=ranks(x),b=ranks(y),c=(x.length-1)/2;
 const dot=(v,w)=>sum(v.map((t,k)=>(t-c)*(w[k]-c)));
 return dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b));
}
function quant(values,p){
 let s=[...values].sort((a,b)=>a-b),t=p*(s.length-1),j=Math.floor(t);
 return s[j]+(s[Math.ceil(t)]-s[j])*(t-j);
}
const column=(rows,k)=>rows.map(r=>r[k]);
const firstMoves=i=>range(A.ptr[i+1]-A.ptr[i]).map(j=>[A.indices[A.ptr[i]+j],A.mass[A.ptr[i]+j]]).sort((a,b)=>b[1]-a[1]);
const jumpTo=(i,key='cell')=>`<button data-key="${key}" data-val="${i+1}" aria-label="Inspect ${cellName(i)}">${cellName(i)}</button>`;
const selectSummary=i=>`<div class="row spread"><h2>${cellName(i)}</h2><span class="badge">${dot(colors[A.group[i]])}${A.groups[A.group[i]]}</span></div>`;
const caseMap=(i,extra={})=>chart('tissue',cellName(i)+' in the 2,531-cell pancreas cohort. Use the cell number control or select a point.',{key:'cell',selected:i,...extra},'map');
function pancreas(){
 const i=cell(),root=index('root',6), t=A.times[i], audit=A.audit;
 const cells=range(A.xy.length).filter(j=>A.group[j]===A.group[i]);
 let values=column(A.times,root), ref=column(A.times,0);
 const cohort=A.groups[A.group[i]],local=cells.map(j=>values[j]);
 const origin=root<3?audit.roots[root]:root===3?audit.roots[0]:null;
 const desc=[
 'The reference cell lies nearest the Ngn3-low group center in the reconstructed PC space. This origin covers only the sampled endocrine interval.',
 'The origin moved to an Ngn3-high progenitor. Only the root changed. The branching graph and observations stayed fixed.',
 'This deliberately late origin tests how strongly the ordering depends on orientation. A reversal is a consequence of the reference choice.',
 'The same Ngn3-low cell is the origin. PCA and neighborhoods were recomputed on all 3,696 cells with the same gene set. Only shared cells appear on this map.',
 'Ductal cells occur only in the larger release. Both population and origin changed. The root lies outside this displayed subset.',
 'This field came with the smaller release. Its precise root was not recovered here. Treat agreement as a descriptive comparison.'
 ][root];
 const k=audit.groups.indexOf(cohort);
 const total=A.xy.length;
 const totals=audit.totals;
 const rows=orderNames.map((name,j)=>[name,num(t[j],4),num(audit.correlations[j],3),num(rankCor(cells.map(v=>ref[v]),cells.map(v=>A.times[v][j])),3)]);
 const comparison=`${cellName(i)} has diffusion pseudotime ${num(t[0],3)} from Ngn3-low cell ${audit.roots[0]+1} and ${num(t[1],3)} from Ngn3-high cell ${audit.roots[1]+1}. Both origins use the same graph of ${count(total)} cells.`;
 return frame({...caseBy('pancreas'),intro:comparison},`${cellControls(i,choose('root','Order and starting point',orderNames,root))}
 <div class="split"><section class="box stack tight"><div class="row spread"><h2>Relative position</h2><span class="unit">E15.5 · 2,531 cells</span></div>
 ${caseMap(i,{values,origin})}${ramp('Earlier','Later')}
 <p class="small">The ring follows your cell. ${origin==null?'The chosen origin is outside this display or unspecified.':'The square marks the chosen origin.'} This fixed UMAP is a display of the shared cells.</p></section>
 <section class="box stack">${selectSummary(i)}${stat([[num(t[root],3),root===5?'Palantir pseudotime':'Diffusion pseudotime'],[num(t[root]-t[0],3),'Change from reference']])}
 <p>${origin==null?'':'Origin · '+cellName(origin)+'. '}${desc}</p>
 ${table(['Within '+cohort,'Position'],[['Lower quartile',num(quant(local,.25),3)],['Median',num(quant(local,.5),3)],['Upper quartile',num(quant(local,.75),3)]],'Current group pseudotime')}
 <p class="small">${count(cells.length)} cells in this group. ${origin===i?'The distance from this cell to itself is zero. ':''}Distances on this scale have no units of hours.</p>
 ${link('Inspect this cell’s RNA',contextLink('velocity'),'go')}</section></div>
 <div class="box stack"><h2>Sensitivity to the root</h2>
 <p>The first three rows change only the origin. The next two refit the graph on 3,696 cells. The last comes from a supplied Palantir fit. The correlation columns compare ranks with the Ngn3-low reference across all shared cells and within this group.</p>
 ${table(['Ordering','This cell','All · ρ','Group · ρ'],rows,'Spearman rank agreement by run',root)}
 ${notice('Neighborhood retention',`When we rebuilt the graph on the larger cohort, ${cellName(i).toLowerCase()} retained ${pct(A.keep[i])} of its original neighbors. The mean across ${count(total)} cells was ${pct(mean(A.keep))}. A stable global order can hide local changes.`)}
 <p class="small">The <a class="evidence-link" href="https://pubmed.ncbi.nlm.nih.gov/31160421/">pancreas study</a> provides RNA observations. The local <a class="evidence-link" href="https://pubmed.ncbi.nlm.nih.gov/27571553/">diffusion pseudotime</a> calculation uses ten diffusion components and a 20-neighbor graph. Cell barcodes link the two releases even when row numbers differ. ${refHTML([3,4,16,17])}</p></div>
 <div class="split balanced"><section class="box stack"><h2>Cells in each release</h2>
 ${table(['Annotation','Full','Shared','Removed'],audit.cohort.map(([label,f,s])=>[label==='Pre-endocrine'?'Pre-endocrine / Fev+':label,count(f),count(s),count(f-s)]).concat([['Total','3,696','2,531','1,165']]),'Cell-set crosswalk')}
 <p>The 70 Delta annotations go from 1.89% to 2.77% of the sample. The apparent increase comes from the denominator.</p>
 ${detail('Compare the observed count layers',table(['Layer','Full','Shared'],[['Spliced',...totals.spliced.map(count)],['Unspliced',...totals.unspliced.map(count)],['Unspliced share',...totals.spliced.map((v,j)=>pct(totals.unspliced[j]/(v+totals.unspliced[j]),2))]],'Raw pooled molecules')+'<p class="small">The pooled fraction weights deeper cells more heavily. Both layers agreed exactly in matched cells.</p>')}</section>
 <section class="box stack"><h2>Connections to ${cohort}</h2>
 <p>These PAGA edge scores summarize connectivity on the shared graph. Choose a cell in another group to inspect its connections.</p>
 ${table(['Group','PAGA score'],audit.groups.map((g,j)=>[g,audit.paga[k][j]]).filter(r=>r[0]!==cohort).sort((a,b)=>b[1]-a[1]).map(([name,p])=>[name,num(p,4)]),'Group connectivity')}
 ${textRef('A group link carries no direction. Its score need not sum to one across neighbors.',[18])}</section></div>`,['P01','P02','P03','Q02']);
}
function moves(i){
 const list=firstMoves(i),total=sum(list.map(r=>r[1])),n=Math.min(5,list.length);
 const movesTable=rows=>table(['To','Annotation','Weight'],rows.map(([id,v])=>[jumpTo(id),A.groups[A.group[id]],pct(v,4)]),'Outgoing weights in the supplied matrix',-1,'limited');
 return `<div class="stack tight"><h3>One step from ${cellName(i).toLowerCase()}</h3>
 <p class="small">Released velocity kernel · ${list.length} positive destinations · sum ${num(total,8)}.</p>
 ${movesTable(list.slice(0,n))}
 ${list.length>n?detail('Other '+(list.length-n)+' destinations · '+pct(sum(list.slice(n).map(x=>x[1])),3),movesTable(list.slice(n))):''}</div>`;
}
const masks={included:'Included in model',excluded:'Fitted · masked out',unfitted:'No fit statistic',outside:'Outside feature set'};
function velocity(){
 const i=cell(),gene=param('gene',D.genes.map(g=>g.name),'Cpe'),g=D.genes.find(d=>d.name===gene);
 const raw=!g.ms||index('axes',2)===1, has=g.v!=null, active=g.status==='included';
 const x=raw?g.s:g.ms,y=raw?g.u:g.mu;
 const agree=other=>sum(g.v.map((v,j)=>+(Math.sign(v)===Math.sign(other[j]))))/g.v.length;
 const kin=has?`<div class="stack tight"><h3>Fitted change in spliced RNA</h3>
 ${table(['Estimate','Model units','Sign match'],[['Deposited dynamics',num(g.v[i],5),'Reference'],...(g.refit?[['Local dynamics',num(g.refit[i],5),pct(agree(g.refit),2)],['Local steady state',num(g.steady[i],5),pct(agree(g.steady),2)]]:[])],'Per-gene kinetic estimates')}
 <p class="small">${active?'Sign match uses all shared cells, including zeros. Compare signs across models. Rates use model-specific scales.':'This gene has a fitted statistic but its velocity mask is false. The displayed value did not make it an included gene.'}</p></div>`:notice('Unavailable kinetic estimate',g.ms?'The release has moments for this gene but no finite fit likelihood. A missing velocity remains unreported.':'Only the complete raw release contains this feature. The fitted object provides no moments or velocity for it.',true);
 return frame(caseBy('velocity'),`${cellControls(i,choose('gene','Gene',D.genes.map(r=>[r.name,r.name]),gene))}
 <div class="split"><section class="box stack"><div class="row spread"><h2>${gene} phase portrait</h2>
 ${g.ms?tabs('axes','Measurement scale',['Moments','Counts'],+raw):'<span class="badge">Counts</span>'}</div>
 ${chart('phase',gene+' precursor versus spliced abundance across cells',{gene:g,key:'cell',selected:i,raw})}
 ${legend(A.groups)}<p class="small">${raw?'Overlapping dots can represent many observations. Zeros are common in individual cells.':g.slope?'The dashed line is the zero-change line for the local two-pool residual on compatible moments. The fitted dynamical output also accounts for the inferred phase and smoothing.':'Each dot uses neighborhood-smoothed values. A phase curve was not supplied for this feature.'}</p>
 ${stat([[num(x[i],raw?0:3),raw?'Spliced counts':'Spliced moment'],[num(y[i],raw?0:3),raw?'Unspliced counts':'Unspliced moment']])}
 </section><section class="box stack">${selectSummary(i)}<div class="row"><span class="badge">${masks[g.status]}</span><span class="unit">Fit statistic ${num(g.fit,3)}</span></div>
 ${kin}
 ${notice('A zero can move after smoothing',`This cell has ${g.s[i]} spliced and ${g.u[i]} unspliced counts for ${gene}. ${g.ms?'Its corresponding local moments are '+num(g.ms[i],3)+' and '+num(g.mu[i],3)+'. Neighboring measurements contribute to the fit.':'Keep raw counts separate from the unavailable fit.'}`)}
 ${link('Follow this cell to its fates',contextLink('fates'),'go')}</section></div>
 <div class="split"><section class="box stack tight"><h2>From genes to direction</h2>
 ${caseMap(i,{arrows:true,highlight:firstMoves(i).slice(0,5).map(r=>r[0])})}
 <p class="small">Gold points mark the five strongest outgoing moves. Arrows average the supplied two-dimensional velocity-kernel projection in display bins with at least four cells. The field uses many genes and remains fixed when you switch genes.</p>${textRef('Projected displacement depends on the embedding. Arrow length has no unit of biological speed.',[33,59])}</section>
 <section class="box">${moves(i)}</section></div>
 <div class="split balanced"><section class="box stack"><h2>Two RNA pools</h2><div class="formula">du/dt = α(t) − βu<br>ds/dt = βu − γs</div>
 <p>Transcription adds precursor RNA <i>u</i>. Splicing at rate β feeds the processed pool <i>s</i>, which decays at rate γ. In this model, <i>s</i> rises above the line <i>u = (γ/β)s</i> in a plot with precursor on the vertical axis.</p>
 <p class="small">A point in a portrait represents one sampled cell. Following the shape through a cloud of points is an inference across cells.</p></section>
 <section class="box stack"><h2>Contributing genes</h2>${table(['Gene','Release status','Fit'],D.genes.map(g=>[`<button data-key="gene" data-val="${g.name}">${g.name}</button>`,masks[g.status],num(g.fit,3)]),'Velocity feature status',D.genes.indexOf(g))}
 <p class="small">The gene panel is a selection from two releases. A finite likelihood alone does not establish kinetic reliability.</p></section></div>`,['V02','V03','V05','V07']);
}
