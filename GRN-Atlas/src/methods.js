const problems={
 simulate:'Model a cell-state change',modules:'Find co-expression modules',edges:'Rank possible regulators',
 activity:'Score a known target set',prepare:'Sum cells into pseudobulks',contrast:'Compare RNA levels',
 regulons:'Find motif-supported regulons',access:'Score motif accessibility',triplets:'Link TF, region and gene',dynamics:'Model a measured time series'
};
const measurements={bulk:'Bulk expression',pseudo:'Pseudobulk counts',single:'Single-cell RNA',joint:'Joint RNA + ATAC',access:'Accessibility only',matched:'Matched population assays',time:'Measured time series'};
const priorLabels={none:'No regulatory prior needed',optional:'Candidate list useful',required:'Additional reference needed'};
const computing={moderate:'Moderate',large:'Potentially substantial'};
const allOptions=(label,record)=>[['all',label],...Object.entries(record)];

function toolsPage(){
 return head('Methods','Which tool fits the question?','Start with what you measured. A module, a predictive edge, a target-set score and a simulated displacement answer different questions.')+
 `<div class="panel selector">
 <div class="controls">${field('task','Question',allOptions('All questions',problems))}${field('modality','Measurements',allOptions('All data types',measurements))}
 ${field('design','Independent units',allOptions('Any design',{one:'One biological unit',replicates:'Independent samples',paired:'Paired conditions',unknown:'Unclear replication'}))}</div>
 <div class="controls">${field('prior','Prior information',allOptions('Any prior',{none:'Expression only',required:'Uses a reference'}))}
 ${field('language','Language',allOptions('All languages',{Python:'Python',R:'R',Java:'Java'}))}
 ${field('budget','Resources',allOptions('Any workload',computing))}
 <label class="field fill">Search tools<input type="search" data-filter="filter" value="${html(ui.filter)}" placeholder="Name, output or requirement"></label>
 <button data-action="reset-tools" class="chip">Clear filters</button></div></div>
 <div id="methods-list">${methodResults()}</div>
 <div class="homeblock"><h2>Follow a worked analysis</h2><div class="tools">
 ${link('case/bulk/workflow','Bulk expression')+link('case/paired/workflow','Single-cell RNA')+link('case/celloracle/python','CellOracle in Python')+link('tool/scenicplus','Multiome triplets')}</div></div>`;
}
function methodResults(){
 const limited=['one','unknown'].includes(ui.design);
 const needsSamples=m=>m.task==='contrast'||(['modules','edges','triplets'].includes(m.task)&&
  (['bulk','pseudo','matched'].includes(ui.modality)||m.modalities.every(x=>['bulk','pseudo','matched'].includes(x))));
 const found=D.methods.filter(m=>(ui.task==='all'||ui.task===m.task)
   &&(ui.modality==='all'||m.modalities.includes(ui.modality))
   &&(ui.language==='all'||m.language.split(' / ').includes(ui.language))
   &&(ui.budget==='all'||m.load===ui.budget)
   &&(ui.prior!=='none'||m.prior!=='required')
   &&(ui.prior!=='required'||m.prior==='required')
   &&(!limited||!needsSamples(m))
   &&matches(textOf(m),ui.filter));
 const warnings=[];
 if(limited)warnings.push('With one or an unknown number of independent units, treat cell-level patterns as exploratory. Verify replication before testing a population contrast or estimating associations across people.');
 if(ui.design==='paired')warnings.push('Keep donor pairs together. A paired expression model can test a mean change. A change in an edge needs its own comparison.');
 if(ui.modality==='single'&&ui.task==='triplets')warnings.push('A region assignment requires genomic evidence. Obtain compatible chromatin data and an explicit pairing strategy.');
 if(ui.task==='simulate'&&ui.prior==='none')warnings.push('CellOracle needs a plausible base network. A published prior matched to the species and assembly is one option.');
 if(!found.length&&!warnings.length)warnings.push('Check what the requested score needs. For pseudobulk inference, first aggregate cells. For dynamics, supply a measured time course. Clear a restriction to inspect other approaches.');
 return `<div class="between mt"><h2 aria-live="polite">${found.length} ${found.length===1?'method':'methods'}</h2>
 <span class="small">Workload depends on dimensions and worker count.</span></div>
 ${warnings.length?info(found.length?'Check the design':'No match for this design',warnings.join(' '),true):''}
 <div class="cardgrid mt">${found.map(m=>`<a class="tile" href="#tool/${m.id}">${tag(m.language+' · '+problems[m.task])}
 <h3>${html(m.name)}</h3><p>${html(m.goal)}</p>
 <div class="small">${html(m.modalities.map(x=>measurements[x]).join(' · '))}<br>${html(priorLabels[m.prior])}</div>
 <span class="link">Inspect method ${arrow}</span></a>`).join('')}</div>`;
}
function toolComparison(m){
 const alternatives=D.methods.filter(x=>x!==m), other=alternatives.find(x=>x.id===ui.comparison)||alternatives[0];
 return panel('Compare the outputs',`<div class="controls">${field('comparison','Compare with',alternatives.map(x=>[x.id,x.name]))}</div>
 ${table(['Dimension',m.name,other.name],[['Purpose',m.goal,other.goal],['What it returns',m.output,other.output],['Main risk',m.risk,other.risk],['Atlas evidence',m.status,other.status]],'Comparison of '+m.name+' and '+other.name)}
 <p class="small">Do not put different score types on one scale. For a ranking comparison, fix the candidate set and reference first. ${cites(uniq([...m.refs.slice(0,1),...other.refs.slice(0,1),24]))}</p>
 <div class="tools">${link('tool/'+other.id,'Read about '+other.name)}${link('case/benchmark','Evaluate two rankings')}</div>`);
}
function toolPage(id){
 const m=byId(D.methods,id);
 if(!m)return missing();
 const action=m.id==='celloracle'?link('case/celloracle','Explore CellOracle','button'):link('lesson/'+m.lesson,'Open '+m.lesson,'button');
 return crumb(['tools','Tool selector'],['',m.name])+head(problems[m.task]+' · '+m.language,m.name,m.goal,m.refs)+
 `<div class="workspace"><div class="stack">
 ${panel('What you need',`<p>${html(m.input)}</p><p>${html(m.choices)}</p><p class="small">${html(priorLabels[m.prior])}. ${computing[m.load]} computational load at scale.</p>`)}
 ${panel('What you get',`<p>${html(m.output)}</p><p><b>Try this.</b> ${html(m.example)}</p>${refs(m.refs)}`)}</div>
 <div class="stack">${info('Interpretation',html(m.risk),true)}
 ${panel('Use and provenance',`<p>${html(m.status.replace(/\.$/,''))}.</p><p class="small">${html(m.license)} Check the terms for the version and databases you use.</p><div class="tools">
 <a href="${html(m.url)}" class="link" target="_blank" rel="noopener noreferrer">Project &amp; documentation ↗</a>${action}</div>`)}</div></div>
 ${m.id==='scenic'||m.id==='pyscenic'?scenicStudy():m.id==='scenicplus'?tripletStudy():''}
 <div class="mt">${toolComparison(m)}</div><div class="tools">${link('tools','Back to filtered tools')+link('lesson/'+m.lesson,'Lesson '+m.lesson)}</div>`;
}
function scenicStudy(){
 const stage=ui.pruning;
 const states={
   start:['1,046','candidate modules','A factor and genes with related expression form a starting proposal. Several modules may involve the same factor.'],
   pruned:['151','retained regulons','cisTarget uses motif enrichment to narrow candidate sets. The ratio of reported counts is '+pct(151,1046,2)+'. The companion 7% statistic counts factors instead.'],
   score:['AUCell','per cell and regulon','Sort each cell’s genes by expression. AUCell measures early recovery of a fixed set of targets. Read the area in the context of the rank cutoff and library depth.']
 };
 const [n,label,body]=states[stage];
 return `<div class="homeblock"><h2>A regulon in three stages</h2>
 ${tabs('pruning',[['start','Candidates'],['pruned','Motif support'],['score','Enrichment']],'SCENIC stages')}
 <div class="pair">${panel('Mouse brain · Fig. 1',`${stats([[n,label]])}<p>${body} ${cites([30,68])}</p>
 ${track('Starting set',1,'1,046')+track('Retained',151/1046,'151',inks[1])}`)}
 ${panel('Human melanoma · separate example',`<p>The melanoma analysis included 1,252 cells from 14 lesions. In the MITF-low program, the predicted NFATC2 and NFIB regulons contained 114 and 15 target genes, respectively. ${cites([30])}</p>
 <p>Those are gene counts. They cannot supply the missing denominator for mouse brain.</p>
 <div class="tools">${link('lab/E08','Check denominators')+link('case/paired/programs','Compare a fixed prior')}</div>`)}</div></div>`;
}
function tripletStudy(){
 const a=['both','tf'].includes(ui.layer),b=['both','gene'].includes(ui.layer);
 const shape=(x,word,sub)=>`<rect x="${x-59}" width="118" y="24" height="70" rx="11" fill="#ebf1e9" stroke="#bfd3c7"/>`+labelSVG(x,55,word,'#133c39',17)+labelSVG(x,76,sub,'#47615e',12);
 const edge=(x,on)=>`<path d="M${x} 60h44" stroke="${on?'#006e63':'#a5b5b0'}" stroke-width="2.5" ${on?'':'stroke-dasharray="4 5"'}/>`+labelSVG(x+22,42,on?'linked':'off',on?'#006e63':'#8f4325',13);
 const outcome=a&&b?'Two proposed links support a candidate triplet. A functional effect remains untested in this view.':a?'The factor is linked to a region. SPP1 is no longer assigned to it.':b?'The region is linked to SPP1. The responsible factor is unresolved.':'Only the three entities remain. Removing evidence does not turn the missing links into tested negatives.';
 return `<div class="homeblock"><h2>HepG2 · trace a candidate enhancer</h2>
 ${tabs('layer',[['both','Both links'],['tf','TF–region only'],['gene','Region–gene only'],['none','Neither']],'Triplet evidence')}
 <div class="pair">${panel('A candidate path to SPP1',SVG(476,116,outcome,shape(75,'HNF4A','factor')+edge(134,a)+shape(238,'chr4','open region')+edge(297,b)+shape(401,'SPP1','gene'))+`<p>${outcome}</p>
 ${table(['Proposed link','Shown','Support'],[['HNF4A → region',a?'Yes':'Hidden','Motif and occupancy context'],['Region → SPP1',b?'Yes':'Hidden','Model assignment']],'Triplet evidence state')}${refs([31])}`)}
 ${panel('What the paper shows',`<p>Figure 3m–n links an accessible region at <b>chr4:88107462–88107963</b> to SPP1. The authors also point to FOXA2 and CEBPB evidence. Coordinates follow the paper without conversion. ${cites([31])}</p>
 <p>Assess the genomic build, nearby promoters and competing explanations before transferring this link to a new cell type. This figure alone cannot rank alternative targets.</p>
 <div class="tools">${link('lab/E09','Test the evidence')+link('lesson/X02','Triplet lesson')}</div>`)}</div>
 <div class="mt">${info('Try a different study','GSE194122 includes joint RNA–ATAC measurements in bone marrow and a separate RNA–protein modality. Use matched cells, preserve donor and site keys, and verify access to fragment data before refitting. The HepG2 assignment has no marrow validation here. '+cites([69,79]))}</div></div>`;
}

function labsPage(){
 return head('Practice','Twelve questions you can check','Start from published observations and calculated summaries. Make a choice, inspect the arithmetic and replay it with Python, R, Rust or Python + Rust.')+
 `<div class="tools">${link('lab/E01','Start with motif sites','button')+link('downloads','Get scripts and tables')}</div>
 <div class="cardgrid mt">${D.exercises.map(e=>`<a class="tile" href="#lab/${e.id}">${tag(e.id+'  /  '+byId(D.sections,e.lesson[0]).title)}<h3>${html(e.title)}</h3><p>${html(e.prompt)}</p><span class="link">Open exercise ${arrow}</span></a>`).join('')}</div>`;
}
function labPage(id){
 const i=D.exercises.findIndex(e=>e.id===id), e=D.exercises[i], next=D.exercises[i+1];
 if(!e)return missing();
 return crumb(['labs','Exercises'],['',e.id])+head('Exercise '+e.id,e.title,'Use the inputs below or inspect the full evidence before choosing an answer.',e.refs)+
 `<div class="workspace"><div class="stack">
 ${quiz(e.id,e.prompt,e.options,e.answer,e.solution)}
 ${details('Show the worked answer',`<p><b>${html(e.options[e.answer])}.</b></p><p>${html(e.solution)}</p>${info('Common mistake',html(e.trap),true)}${refs(e.refs)}<example-code exercise="${e.id}">${link('downloads','Get code and inputs')}</example-code>`)}
 </div><div class="stack">
 ${panel('Inputs',table(['Quantity','Value'],e.rows.map(r=>r.map(html)),e.title+' inputs')+`<div class="tools">${link(e.route,'Inspect the evidence','button')+link('lesson/'+e.lesson,'Read '+e.lesson)}</div>`)}
 ${info('Reproduce this answer','Open the worked answer to compare implementations. Unpack the examples and find the output beginning with '+e.id+'. The scripts use the same exported values. '+link('downloads','Download examples'))}
 </div></div>
 <div class="between subtle">${i?link('lab/'+D.exercises[i-1].id,'← '+D.exercises[i-1].id,'link',false):link('labs','All exercises')}
 ${next?link('lab/'+next.id,'Next · '+next.id,'button'):link('lesson/V04','Closing argument · V04','button')}</div>`;
}
