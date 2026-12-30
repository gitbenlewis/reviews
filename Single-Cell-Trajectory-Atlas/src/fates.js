function fates(){
 const i=cell(),kernel=param('kernel',['velocity','order','mixed'],'velocity'),delta=!!index('delta',2,1);
 const n=delta?4:3, run=A.runs[kernel+n], ps=run.p[i], best=maxIndex(ps), endsNow=A.ends.slice(0,n);
 const focus=index('focus',n+1,0);
 const group=A.group[i], support=range(A.xy.length).filter(j=>A.group[j]===group);
 const label=A.boundary[i],stops=label>=0&&label<n;
 const changed=A.runs[kernel+3].p[i],four=A.runs[kernel+4].p[i];
 const explain={velocity:'The deposited forward kernel uses the correlation between candidate changes and velocity. Kinetics were estimated with the dynamical model.',order:'CellRank applies a soft bias toward increasing diffusion pseudotime on the reconstructed graph. The Ngn3-low reference is fixed for this model.',mixed:'Each row averages the deposited velocity kernel and the rebuilt DPT kernel with equal weights. They also differ in neighborhood construction.'};
 const macro=maxIndex(A.macro[i]), membership=A.macro[i][macro];
 const mapOpt=focus?{values:column(run.p,focus-1)}:{categories:run.p.map(p=>ends[maxIndex(p)])};
 const selGroup=A.groups[group];
 let deltaIx=A.names.indexOf('Delta');
 return frame(caseBy('fates'),`${cellControls(i,`<div class="control"><span>Transition rule</span>${tabs('kernel','Transition rule',kernelNames,kernel)}</div>${check('delta','Include Delta',delta)}`)}
 <div class="split"><section class="box stack tight"><div class="row spread"><h2>Modeled destinations</h2>${choose('focus','Color by',['Leading fate',...endsNow.map(e=>e+' probability')],focus)}</div>
 ${caseMap(i,mapOpt)}${focus?ramp('0','1'):legend(endsNow,ends)}
 <p class="small">${focus?'Darker cells have a higher modeled probability of reaching '+endsNow[focus-1]+'.':'The strongest fate can still have low probability. Select any point to see the full distribution.'}</p>
 <p class="small">${explain[kernel]}</p></section>
 <section class="box stack">${selectSummary(i)}<div><span class="tag">First arrival · ${n} endpoints</span>${stat([[pct(ps[best],1),A.ends[best]+' probability'],[num(Math.exp(H(ps)),2),'Effective choices']])}</div>
 ${bars(endsNow,ps)}
 <p class="small">Total ${pct(sum(ps),3)} · Entropy ${num(H(ps),3)} nats · ${num(run.steps[i],1)} expected steps.</p>
 ${notice(stops?'A stopping cell':'An inferred outcome',stops?'This representative is itself in the '+A.ends[label]+' boundary. Its first arrival is immediate by definition.':`The model follows possible transitions until reaching a representative. We have no later observation of this pancreatic cell.${label===3&&!delta?' This Delta representative can now move onward.':''}`)}
 ${link('Check what clones can tell us','case/clones')}</section></div>
 <div class="split balanced"><section class="box stack"><h2>Removing Delta as an endpoint</h2><p>The same transition matrix supports both calculations. A path that reaches a former stopping cell now continues.</p>
 ${table(['Fate','With Delta','Without','Change¹'],A.ends.map((e,k)=>[dot(ends[k])+e,pct(four[k],2),k<3?pct(changed[k],2):'Omitted',k<3?num((changed[k]-four[k])*100,2):'—']),'Endpoint sensitivity')}
 <p class="small">¹ Percentage points, without minus with. The three-endpoint result is a fresh solution. The omitted mass is redistributed along paths.</p>
 ${link('Work through the small example','lab/E08')}</section>
 <section class="box stack"><h2>Comparison with other cells</h2>
 <p>Compare ${cellName(i).toLowerCase()} with all ${support.length} cells annotated ${selGroup} under this choice.</p>
 ${table(['Fate','This cell','Group mean','Middle 50%'],endsNow.map((e,k)=>{const v=support.map(j=>run.p[j][k]);return [e,pct(ps[k]),pct(mean(v)),pct(quant(v,.25),0)+' – '+pct(quant(v,.75),0)];}),'Probability range for the selected annotation')}
 <p class="small">The middle half of fitted probabilities describes cell-to-cell variation. A confidence interval for the prediction would need additional analysis.</p></section></div>
 <div class="split balanced"><section class="box stack"><h2>Before the first step</h2>
 <p>The strongest GPCCA membership is <b>${A.names[macro]}</b> (${pct(membership)}). This soft grouping describes the current state, independently of which cells we later choose as endpoints.</p>
 ${table(['Macrostate','Persistence','Automated','Stops'],A.ends.map((e,k)=>{const j=A.names.indexOf(e);return [e,num(A.coarse[j][j],3),A.automatic.includes(e)?'Yes':'No',k<n?A.boundary.filter(v=>v===k).length:'—'];}),'Candidate macrostates and chosen boundaries')}
 <p>The Delta diagonal is ${num(A.coarse[deltaIx][deltaIx],3)}, below the 0.96 stability threshold. The manual choice adds 30 representatives to a model with three automatic endpoints. The 70 Delta annotations describe a wider population.</p>
 ${detail('All 11 memberships and diagonal scores',table(['Macrostate','Membership','Diagonal'],A.names.map((s,k)=>[s,pct(A.macro[i][k],3),num(A.coarse[k][k],4)]),'GPCCA memberships',macro)+'<p class="small">Some off-diagonal coarse coefficients are negative in this approximation. We use the full nonnegative cell matrix for absorption.</p>')}</section>
 <section class="box stack">${kernel!=='velocity'?notice('Reference row only','The immediate moves below come from the original velocity kernel. Your current fate display uses a different transition rule.',true):''}${moves(i)}</section></div>
 <section class="box stack"><h2>From one step to eventual arrival</h2><div class="formula">B = QB + R &nbsp; → &nbsp; (I − Q)B = R<br>(I − Q)t = 1</div>
 <p>Q connects transient cells. R sends mass directly into the specified stopping sets. B gives eventual arrival probabilities and t is expected steps. All cells can reach the chosen boundary. The largest absolute equation residual for B in this run is ${run.error.toExponential(2)} before rounding.</p>
 ${textRef('The four-endpoint velocity calculation agreed with CellRank within 5 × 10⁻¹⁴. This checks the algebra. It cannot establish that a progenitor later adopted a particular fate.',[36,39,51])}</section>`,['C02','C04','C05','C07']);
}
