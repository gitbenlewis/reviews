function specimen(id){
 let marks='', c=tones[exampleOf(id)];
 const dots=(pts,fill,stride,r=1.6)=>{
   const xy=scaleXY(pts,20,240,10,112);
   xy.forEach((p,i)=>{if(i%stride===0)marks+=disc(...p,r,fill(i));});
 };
 if(id==='pancreas')dots(A.xy,i=>shade(A.times[i][0]),4,1.8);
 if(id==='velocity')dots(D.genes[0].ms.map((v,i)=>[v,D.genes[0].mu[i]]),i=>colors[A.group[i]],5);
 if(id==='fates')range(42).forEach(k=>{let p=A.runs.velocity4.p[k*60],y=110;p.forEach((v,i)=>{y-=v*96;marks+=`<rect x="${21+k*5.3}" y="${y}" width="4.5" height="${v*96}" fill="${ends[i]}"/>`;});});
 if(id==='marrow')dots(M.xy,i=>[colors[0],colors[4],colors[3]][maxIndex(M.main[i].slice(1,4))],7,1.8);
 if(id==='erythroid'){
   for(let j=0;j<2;j++)marks+=pathline(range(30).map(i=>[28+6.9*i,102-((j?.85:2.1)*i+(i>13&&j?(i-13)*3.6:0))]),j?c:'#72838d',3.7);
 }
 if(id==='transport'){
   T.runs.balanced.mass.forEach((r,i)=>r.forEach((v,j)=>{if(v>.0025)marks+=`<path d="M32 ${12+i*3.15} C125 ${12+i*3.15} 140 ${12+j*3.15} 228 ${12+j*3.15}" stroke="${c}" stroke-width="${1+v*45}" stroke-opacity=".5" fill="none"/>`;}));
   for(const x of [32,228])for(let i=0;i<32;i++)marks+=disc(x,12+i*3.15,1.7,c);
 }
 if(id==='clones')dots(L.rows.map(r=>[r[8],r[9]]),i=>i%2?'#3662a3':'#a56a97',3,1.65);
 if(id==='cycle')Y.pairs.forEach((p,i)=>{if(i%4===0)for(let j=0;j<2;j++)marks+=disc(130+(49-13*j)*Math.sin(2*Math.PI*p[j]),61-(49-13*j)*Math.cos(2*Math.PI*p[j]),1.8,j?'#c06443':'#16756e');});
 return svg(260,122,marks,id==='erythroid'?'Schematic change of slope':caseBy(id).tag+' study preview');
}
function cards(){
 return `<div class="cardgrid">${D.cases.map((c,i)=>`<a class="casecard" href="#${esc(contextLink(c.id))}" style="--tone:${tones[i]};--faint:${tones[i]}0d"><div class="art">${specimen(c.id)}</div><div class="pad"><div class="row"><span class="tag">${two(i+1)} / ${c.tag}</span><span class="arrow">${arr}</span></div><h3>${c.name}</h3><p>${c.intro}</p><span class="unit">${c.study} · ${c.scale}</span></div></a>`).join('')}</div>`;
}
function estimatePlot(j,i){
 let body='';
 if(j===0){
   const xy=scaleXY(A.xy,8,304,5,68);
   xy.forEach((p,k)=>{if(k%7===0)body+=disc(...p,1.9,shade(A.times[k][0]));});
   body+=disc(...xy[i],5.5,'#172f36')+disc(...xy[i],2.8,'#fff');
 }else if(j===1){
   const g=D.genes[0],xy=scaleXY(g.ms.map((v,k)=>[v,g.mu[k]]),8,300,6,69);
   body+=pathline([[8,68],[304,68]],'#bdcfc6',1.1);
   xy.forEach((p,k)=>{if(k%6===0)body+=disc(...p,1.9,g.v[k]>0?'#d67849':'#347b8a');});
   body+=disc(...xy[i],5.5,'#172f36')+disc(...xy[i],2.8,'#fff');
 }else{
   A.runs.velocity4.p[i].forEach((p,k)=>{body+=`<rect x="2" y="${k*18+4}" rx="3" height="11" width="300" fill="#e8ece7"/><rect x="2" y="${k*18+4}" rx="3" height="11" width="${300*p}" fill="${ends[k]}"/>`;});
 }
 return svg(310,76,body,['Diffusion pseudotime on the matched cells','Cpe phase portrait','Four endpoint probabilities'][j]);
}
function home(){
 const i=cell(), selected=A.groups[A.group[i]],mode=index('view',4);
 const fates=A.runs.velocity4.p, m=maxIndex(fates[i]),val=D.genes[0].v[i];
 const opts={key:'cell',selected:i,labels:mode===0,arrows:mode===2,values:mode===1?A.times.map(t=>t[0]):null,categories:mode===3?fates.map(p=>ends[maxIndex(p)]):null};
 let explanation=['Cell annotation','DPT '+num(A.times[i][0],3),'Projected velocity',A.ends[m]+' '+pct(fates[i][m])][mode];
 const modes=['State','Pseudotime','Velocity','Fate'];
 const estimates=['Position along a trajectory','Local change in expression','Predicted endpoint'];
 const captions=[`<strong>${num(A.times[i][0],3)}</strong> on the DPT scale from an Ngn3-low origin.`,`Cpe has a ${val>0?'positive':val<0?'negative':'zero'} fitted derivative of <strong>${val>0?'+':''}${num(val,3)}</strong> in model units.`,`<strong>${A.ends[m]} · ${pct(fates[i][m])}</strong> has the most mass among four modeled endpoints.`];
 return `<section class="hero"><div>${eyebrow('Single-cell RNA sequencing')}<h1>Single-cell <i>trajectories</i></h1>
 <p class="lead">${cellName(i)} has diffusion pseudotime <b>${num(A.times[i][0],3)}</b> from Ngn3-low cell ${A.audit.roots[0]+1} and <b>${num(A.times[i][1],3)}</b> from Ngn3-high cell ${A.audit.roots[1]+1}. Only the starting cell changes. Both estimates use the same graph of ${count(A.xy.length)} pancreatic cells.</p>
 <div class="actions">${link('Compare starting cells',pcase('pancreas',i),'go')}${link('Choose a method','tools')}</div></div>
 <figure class="field"><div class="fighead"><div class="figtitle">Mouse pancreas <span class="unit">· E15.5</span></div>${tabs('view','Map layer',modes,mode,true)}</div>
 ${chart('hero','UMAP of 2,531 endocrine cells. Select a point to follow it across the three estimates.',opts,'map')}
 <figcaption class="figfoot"><span class="row">${dot(colors[A.group[i]])}<b>${cellName(i)} · ${selected}</b><span class="figureHidden">${mode?explanation:'2,531 cells'}</span></span><a href="#${pcase(D.cases[mode===3?2:mode===2?1:0].id,i)}" class="link">Inspect ${arr}</a></figcaption></figure></section>
 <section class="section">
 <h2>One time point, two origins</h2>
 <p>The <a class="evidence-link" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE132188">mouse pancreas study</a> sampled cells at several ages. This graph uses only embryonic day 15.5 from the <a class="evidence-link" href="https://cellrank.readthedocs.io/en/stable/api/_autosummary/datasets/cellrank.datasets.pancreas.html">processed CellRank release</a>. An origin has a distance of zero from itself. A value halfway along the scale need not mark the midpoint of development. ${refHTML([1,2,4,16])}</p>
 <p>RNA velocity estimates local change. A model that accumulates transitions predicts which endpoint a cell may reach first. The experiment did not follow this cell’s descendants.</p>
 <div class="sectionhead"><h2>Three estimates for one cell</h2><span class="unit">${cellName(i)} / ${selected}</span></div>
 <div class="qgrid">${estimates.map((q,j)=>`<a class="qcard" href="#${pcase(D.cases[j].id)}" style="--tone:${tones[j]}"><div class="row"><span class="tag">${D.cases[j].tag}</span><span class="arrow">${arr}</span></div><h3>${q}</h3><figure>${estimatePlot(j,i)}</figure><p class="small">${captions[j]}</p></a>`).join('')}</div>
 ${sourceLabel([1,4,6,50,51],['Select any mapped cell to update all three estimates.','Light to dark shows increasing diffusion pseudotime.','Arrows average projected displacements in local display bins.','Color shows the largest modeled fate. The cards give its probability.'][mode])}</section>
 <section class="section"><div class="sectionhead"><h2>Investigations</h2>${link('Browse all eight','cases')}</div>${cards()}</section>
 <section class="band"><div><h2>From an ordering to a claim</h2><p>Graph structure, RNA kinetics and lineage evidence each place limits on a prediction. The guide and worked examples include reproducible calculations in Python, R, Rust and Python + Rust.</p></div><div class="actions">${link('Browse topics','lessons','go')}${link('Get the guide','downloads')}</div></section>`;
}
function caseIndex(){
 return page('Study collection','Eight investigations','The pancreas studies share a selected cell. Marrow, erythroid, reprogramming and lineage data provide independent settings for examining the models.')+cards()+
 `<section class="section" style="margin-top:36px">${notice('Types of evidence','Each case separates measurements, deposited models, local calculations and published interpretations. The erythroid graphic is a schematic. A prediction becomes testable only when an appropriate outcome is available.')}</section>`;
}
