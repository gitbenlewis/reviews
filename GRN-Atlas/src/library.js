function sourceDetail(n) {
 const r=D.sources[n-1];
 const data=D.evidence.filter(e=>e.refs.includes(n));
 const related=[...D.lessons.filter(l=>l.refs.includes(n)).map(l=>['lesson/'+l.id,l.title]),
                ...D.methods.filter(m=>m.refs.includes(n)).map(m=>['tool/'+m.id,m.name])];
 return `<div class="between"><h2 id="dialog-title">Source ${n}</h2><button data-action="close" class="chip">Close ×</button></div>
  ${document.querySelector('.review-credit').outerHTML}
  ${tag(r.kind+'  /  '+r.year)}<h3>${html(r.title)}</h3><p>${html(r.author)} · <em>${html(r.venue)}</em></p>
  <p class="small">${html(r.locator)}</p>${n===13?'<p><a class="evidence-link" href="https://doi.org/10.1038/s41587-020-0715-9">Kang et al. · 2020 methods correction</a></p>':''}<p class="mt">${html(r.note)}</p>
  ${r.doi?`<p class="mt small">DOI ${html(r.doi)}</p>`:''}
  <div class="tools"><a href="${html(r.url)}" target="_blank" rel="noopener noreferrer" class="button">Open original ↗</a><button class="link" data-action="close">Return to reading</button></div>
  ${data.length?details('Linked measurements and denominators',data.map(e=>`<section class="entry">${tag(e.locator)}<h3>${html(e.measure)}</h3>
   <p><b>${html(e.value)}${e.denominator===null?'':' / '+fmt(e.denominator)} ${html(e.unit)}</b> · ${html(e.context)}</p>
   <p class="small">${html(e.population)}. ${html(e.meaning)}</p>${e.refs.length>1?refs(e.refs.filter(id=>id!==n)):''}</section>`).join(''),true):''}
  <div class="mt">${tag('Related reading')}${related.slice(0,4).map(([route,title])=>`<a class="entry" href="#${route}"><h3>${html(title)}</h3></a>`).join('')||'<p class="small">Find this record in the source library.</p>'}</div>`;
}
const matches=(r,q)=>String(r).normalize('NFKD').toLowerCase().includes(q.normalize('NFKD').trim().toLowerCase());
const textOf=r=>Object.values(r).join(' ');
function searchResults(q){
 const items=[
  ...D.cases.map(c=>['case/'+c.slug,'Case '+c.id,c.title+' · '+c.heading,c.detail]),
  ...D.methods.map(m=>['tool/'+m.id,'Method',m.name,textOf(m)]),
  ...D.lessons.map(l=>['lesson/'+l.id,byId(D.sections,l.id[0]).title,l.title,textOf(l)]),
  ...D.exercises.map(e=>['lab/'+e.id,'Example '+e.id,e.title,textOf(e)+' Python R Rust PyO3 Cargo Python + Rust']),
  ...D.glossary.map(g=>['term/'+g.id,'Glossary',g.name,g.meaning]),
  ...D.sources.map(r=>['source-'+r.id,'Source '+r.id,r.title,textOf(r)]),
  ...D.datasets.map(d=>['about','Dataset',d.name,textOf(d)]),
  ['downloads','Download','PDF, evidence tables and Python, R, Rust and Python + Rust examples','scripts'],
  ['case/celloracle/projection','Interactive','CellOracle · Gata1 projection and control','grid gradient score virtual loss sensitivity simulation refit'],
  ['case/paired/programs','Interactive','Compare STAT1 and its targets','regulon paired donors cross-validation holdout'],
  ...D.workflows.map(w=>[w.id[0]==='B'?'case/bulk/workflow':'case/paired/workflow','Analysis walkthrough',w.title,w.step]),
  ['case/celloracle/python','Walkthrough','CellOracle · Python guide','code simulation tutorial'],
  ['case/celloracle/network','Interactive','CellOracle · Gata1 and other regulators',D.oracle.factors.join(' ')],
  ['tools','Methods','Choose a tool','comparison']
 ];
 const hits=q.trim()?items.filter(r=>matches(r.join(' '),q)).sort((a,b)=>Number(matches(b[2],q))-Number(matches(a[2],q))):items.slice(0,6);
 return `<p class="small mt" role="status">${q.trim()?hits.length+' matches':'Try a case'}</p>${hits.map(([href,type,name])=>`<a class="entry" href="#${href}">${tag(type)}<h3>${html(name)}</h3></a>`).join('')||'<p>Try a gene, method, author or dataset.</p>'}`;
}
function libraryTabs(selected){
 return `<div class="tabs" aria-label="Library pages" role="group">${[['sources','Sources'],['glossary','Glossary'],['about','Methods & scope'],['downloads','Downloads']].map(([k,t])=>`<a href="#${k}" ${k===selected?'aria-current="page"':''}>${t}</a>`).join('')}</div>`;
}
function sourcesList(){
 const rows=D.sources.filter(s=>(ui.library==='all'||s.kind===ui.library)&&matches(textOf(s),ui.libraryFilter));
 return `<p class="small" role="status">${rows.length} sources</p>${rows.map(r=>`<article class="sourceRow"><div>${cites([r.id])}</div><div>${tag(r.kind+' · '+r.year)}<h3><a href="#source-${r.id}">${html(r.title)}</a></h3><p>${html(r.author)} · <em>${html(r.venue)}</em></p><p class="small">${html(r.locator)} · ${html(r.note)}</p><a class="small" target="_blank" rel="noopener noreferrer" href="${html(r.url)}">Open original ↗</a></div></article>`).join('')}`;
}
function sourcesPage(){
 return libraryTabs('sources')+head('Reference library','Sources','Select a numbered source to see the exact location used. Original papers and external data repositories open in a new tab.')+
  `<div class="controls"><label class="field fill">Search the register<input type="search" data-filter="libraryFilter" value="${html(ui.libraryFilter)}" placeholder="Title, author or accession"></label>${field('library','Source type',[['all','All types'],...uniq(D.sources.map(s=>s.kind))])}</div><div id="library-list">${sourcesList()}</div>`;
}
function glossaryList(q){
 const items=D.glossary.filter(g=>matches(textOf(g),q));
 return `<p class="small" role="status">${items.length} entries</p><div class="pair">${items.map(g=>`<article class="gloss"><h3>${html(g.name)}</h3><p>${html(g.meaning)} ${cites(g.refs)}</p>${link('lesson/'+g.lesson,byId(D.lessons,g.lesson).title)}</article>`).join('')}</div>`;
}
function glossaryPage(id){
 const g=byId(D.glossary,id);
 if(g)return libraryTabs('glossary')+head('Glossary',g.name,g.meaning,g.refs)+`<div class="tools">${link('lesson/'+g.lesson,byId(D.lessons,g.lesson).title,'button')}${link('glossary','All definitions')}</div>`;
 return libraryTabs('glossary')+head('Library','Glossary','Definitions link to their sources and related topics.')+`<label class="field fill">Find a term<input type="search" data-filter="glossary" value="${html(ui.glossary)}"></label><div id="glossary-list" class="mt">${glossaryList(ui.glossary)}</div>`;
}
function aboutPage(){
 return libraryTabs('about')+head('Scope · 28 December 2026','Methods and limitations','A selected educational review for biologists and analysts. Follow a link from the measured assay through the assumptions to the strongest claim the data support.')+
 `<div class="pair">${panel('What the labels mean','<p><b>Measured</b> means the source recorded an observation. <b>Derived</b> means the atlas summarizes public records. <b>Fitted</b> means a statistical model supplied a number. <b>Predicted</b> is a consequence of a model. <b>Conceptual</b> labels a schematic or mathematical identity.</p>')}
 ${panel('Boundaries','<p>The literature cutoff and review date are 28 December 2026. No systematic review, clinical guidance or independent validation is implied. The atlas runs locally without uploading data. Search terms stay on the current page.</p>')}</div>
 <div class="homeblock"><h2>Study designs</h2><div class="mt cardgrid">${D.datasets.map(d=>panel(d.name,`<p>${html(d.design)}</p><p>${html(d.use)}</p><p class="note">${html(d.limit)}</p>${refs(d.refs)}`)).join('')}</div></div>
 <div class="homeblock"><h2>What ran</h2>${D.runs.map(r=>`<div class="entry">${tag(r.status)}<h3>${html(r.name)}</h3><p>${html(r.method)} ${html(r.limit)} ${cites(r.refs)}</p></div>`).join('')}</div>
 ${info('Reuse and software','The downloads include original explanations and selected public summaries. Check each source before reusing third-party material. CellOracle has specific terms for academic use. The example code calls the package only in a separate analysis environment. '+cites([27,28]))}`;
}
function downloads(){
 return libraryTabs('downloads')+head('Offline library','Take the atlas with you','These files are embedded in the reader. The examples include worked calculations, data and instructions. Open a ZIP by extracting the whole folder first.')+
  `<div class="trio">${D.files.map((f,i)=>`<article class="tile">${tag(f.type+'  ·  '+fmt(f.size/1024,0)+' KiB')}<h3>${html(f.name)}</h3><p>${html(f.description)}</p><small>${html(f.file)}</small><button class="button" data-download="${i}">Save ${f.type} ↓</button></article>`).join('')}</div>
  <div class="pair mt">${info('Run the small examples','Use Python or base R directly. The README also explains the initial build for Rust and Python + Rust. All four paths use the included tables.')}
  ${info('Explore CellOracle','Use the separate walkthrough for the original model inputs and simulation. The reader separates the public archive from the independent fit. No CellOracle package or upstream expression matrix is embedded. '+cites([21,22,23,27]),true)}</div>`;
}
function download(i){
 const file=D.files[i], str=atob(file.bytes);
 const url=URL.createObjectURL(new Blob([Uint8Array.from(str,c=>c.charCodeAt(0))],{type:file.mime}));
 const a=document.createElement('a');
 a.href=url;a.download=file.file;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
