function routeCards(){
  const descriptions={
    core:'Vectors, transformations, projections, principal components and low-rank approximations.',
    ml:'Model fitting, gradients, attention and a fixed comparison on the Wine data.',
    bio:'Paired counts, cell graphs and projection of a held-out cell line.'
  };
  return `<div class="cards three">${Object.entries(descriptions).map(([id,text])=>`
    <a class="card" href="#lessons/${id}">
    <h3>${paths[id][0]} <span aria-hidden="true">↗</span></h3><p>${text}</p></a>`).join('')}</div>`;
}
function home(){
  return `<section class="hero"><div class="intro">
    ${mark('Linear algebra for machine learning and bioinformatics')}
    <h1>One projection,<br> two orientations</h1>
    <p>Distances and fitted values stay fixed when a principal component’s scores and loadings reverse sign together. Refitting the axes with two more samples can change both.</p>
    <div class="row">${go('airway','Project an unseen airway pair →','primary')}</div>
    <div class="provenance">GSE52778 · Six runs define the axes. Two from N061011 are projected. ${sourceLink(20,'Study design')}</div>
    </div>
    <div id="opening" class="plate">${openingView()}</div></section>
    <div class="underhero">${go('replay','Reconstruct a sample →','secondary')}${go('lab/10','PCA and feature scale','secondary')}${go('lab/15','Condition and batch','link')}</div>
    <section class="block">${mark('One row, one projection')}<h2>The first coordinate of S1</h2>
    ${duo(projectionArt(),`<p>These four profiles are invented continuous values in arbitrary units. Subtract the feature means (10, 10, 4) from S1 to get (2, −2, 1). Project that row onto the unit arrow (1, −1, 0)ᵀ/√2.</p>
    ${formula(['S1 · v₁ = (2 + 2 + 0)/√2 = 2√2','Keep PC1 → (12, 8, 4) after restoring the means'])}
    <p>Adding PC2 restores feature C. In the opening orientation the first component accounts for 8/9 of the centered sum of squares. ${cites([2,6])}</p>`)}
    ${details('Inspect the four input rows and metadata',teachingTable()+`<p>Condition and batch do not enter the projection. Their identical columns allow only a combined effect. ${jump('lab',7,'The null direction →')}</p>`)}
    </section>
    ${block('Topics',routeCards())}
    ${block('Public datasets',caseCards())}`;
}
function teachingTable(){
  return table('Invented expression and separate 0/1 metadata',['Sample','A','B','C','Condition','Batch'],
    D.teaching.map(r=>{const m=D.labels.find(v=>v.id===r.id);return [r.id,r.A,r.B,r.C,m.condition,m.batch];}));
}
function projectionArt(){
  const g=seq(4,i=>seq(3,j=>{
    const x=12+j*38,y=38+i*30;
    return `<rect x="${x}" y="${y}" width="34" height="26" rx="4" fill="${i?'#e4efec':'#125f59'}"/>`+label(x+17,y+18,X[i][j],'middle',14,i?'#264449':'white');
  }).join('')).join('');
  return fig('Rows S1 to S4, columns A to C. S1 centers to (2, −2, 1). Its first coordinate is 2√2. The perpendicular residual has length 1.',`
    ${g}${genes.map((a,j)=>label(29+j*38,29,a)).join('')}${label(67,178,'4 × 3 table')}
    ${arrow(139,95,198,95)}${label(168,79,'center','middle',13)}
    ${line(212,130,422,130,'#768b90')}${line(290,24,290,168,'#768b90')}
    ${label(421,150,'PC1','end')}${label(281,23,'PC2','end')}
    ${arrow(290,130,389,95,'#125f59')}${line(389,95,389,130,'#aa4325','4 3',2)}
    ${circle(389,95,5,'#aa4325')}${label(389,82,'S1')}${circle(389,130,4,'#125f59')}
    ${label(375,152,'2√2','end')}${label(403,114,'1')}
    ${label(315,191,'projection + residual')}`,440,208,'art');
}
function filterBox(where,labelText,placeholder) {
  return `<div class="filter"><label for="query">${safe(labelText)}</label><div>
    <input type="search" id="query" data-filter="${where}" placeholder="${safe(placeholder)}" value="${safe(filters[where])}">
    <button data-clear="${where}" class="secondary">Clear</button></div></div><div role="status" id="filter-count"></div><div id="matches">${matches(where)}</div>`;
}
function pathControls(){
  return `<nav class="chips" aria-label="Topic group">${Object.entries(paths).map(([key,[title]])=>`<a href="#lessons/${key}" ${key===pathName?'aria-current="true"':''}>${title}</a>`).join('')}</nav>`;
}
const searchText = (obj,q) => JSON.stringify(obj).toLowerCase().includes(q.toLowerCase().trim());
const lHref = (l,track=pathName) => `lesson/${num(l.id)}/${paths[track][1].includes(partFor(l).part)? track:'all'}`;
const noMatches = '<p class="empty">No matches. Try a shorter phrase or clear your filter.</p>';
function matches(where) {
  const q=filters[where].trim();
  const relevant=(o)=>searchText(o,q);
  if(where==='lessons'){
    return D.lessons.filter(p=>paths[pathName][1].includes(p.part)).map(p=>{
      const ls = p.lessons.filter(l=>relevant([l.title,l.shape,l.summary,l.idea,l.trap,l.work,l.read,p.title,num(l.id)]));
      if(!ls.length)return '';
      return `<section class="module"><h2>${p.title}</h2><p>${p.outcome}</p>
        <ul class="lesson-list">${ls.map(l=>`<li><a href="#${lHref(l)}"><span>${safe(l.title)}</span></a></li>`).join('')}</ul>
        <div class="row">${D.labs.filter(l=>Math.ceil(l.id/2)===p.part).map(l=>jump('lab',l.id,l.title)).join('')}${jump('exercise',p.part,'Code in Python and R')}</div></section>`;
    }).join('')||noMatches;
  }
  if(where==='labs'){
    const ls=D.labs.filter(l=>relevant([l.title,l.task,'L'+num(l.id),D.lessons[Math.floor((l.id-1)/2)].title]));
    return ls.length?`<div class="cards">${ls.map(l=>`<a class="card" href="#lab/${num(l.id)}">${mark(D.lessons[Math.floor((l.id-1)/2)].title)}<h2>${l.title}</h2><p>${l.task}</p></a>`).join('')}</div>`:noMatches;
  }
  if(where==='reference'){
    return D.reference.filter(relevant).map(g=>`<article class="ref"><div>${mark(g.symptom)}<h2>${g.term}</h2></div><div><p>${safe(g.meaning)}</p><div class="row">${jump('lesson',g.lesson,lessons[g.lesson-1].title)}${jump('lab',g.lab,D.labs[g.lab-1].title)}</div></div></article>`).join('')||noMatches;
  }
  if(where==='sources')return D.sources.filter(relevant).map(sourceEntry).join('')||noMatches;
  const links=[
    ...lessons.map(l=>[lHref(l),'Topic',l.title,l.summary,[l.shape,l.idea,l.work,l.trap]]),
    ...D.labs.map(l=>['lab/'+num(l.id),'Analysis',l.title,l.task]),
    ...D.exercises.map(e=>['exercise/'+num(e.id),'Code',e.title,e.task,e.why]),
    ...D.reference.map(g=>['lesson/'+num(g.lesson),'Reference',g.term,g.meaning,g.symptom]),
    ['wine','Case','UCI Wine','Rank selection, centroids and the held-out comparison.'],
    ['airway','Case','Paired airway counts','GSE52778, cell lines, dexamethasone, a held-out pair and PCA.'],
    ...D.sources.map(s=>['source-'+s.id,'Source '+s.id,s.title,s.author,s.locator])
  ];
  if(!q)return `<p>Try ${['zero norm','PCA','batch','centroid','graph'].map(s=>`<button class="keyword" data-keyword="${s}">${s}</button>`).join(' ')}</p>`;
  return links.filter(relevant).map(([hash,type,title,info])=>`<a class="hit" href="#${hash}">${mark(type)}<strong>${safe(title)}</strong><span>${safe(info)}</span></a>`).join('')||noMatches;
}
function lessonPage(l){
  const p=partFor(l), list=D.lessons.filter(t=>paths[pathName][1].includes(t.part)).flatMap(t=>t.lessons);
  const i=list.indexOf(l), next=list[i+1],prev=list[i-1];
  const lab=D.labs[l.lab-1];
  return `${crumb(paths[pathName][0],'lessons/'+pathName)}
    <div class="reading"><article>${lead(p.title,l.title,l.summary)}${methodRefs(l.refs)}
    <div class="shape">${safe(l.shape)}</div>
    ${l.id===1?details('Notation for a scalar, vector and matrix',`<p>${safe(l.idea)}</p>`):`<p>${safe(l.idea)}</p>`}
    <section><h2>Worked calculation</h2>${formula(l.work)}
    ${l.solution?details(l.solution.title,equationSteps(l.solution.steps)+`<p class="caption">${safe(l.derive)}</p>`):''}
    <p>${safe(l.read)}</p></section>
    <p>${safe(l.comparison)}</p>
    <div class="row">${jump('lab',lab.id,lab.title,'secondary')}${l.id===49?go('wine','Open Wine →'):l.id===50?go('airway','Open airway →'):''}</div>
    ${note('Interpretation and limits',l.trap,'warning')}
    ${l.solution?'':details('Derivation',`<p>${safe(l.derive)}</p>`)}
    ${details('Run the same calculation in Python or R',`<p>Python with <code>import numpy as np</code></p>${code(l.python)}<p>Base R</p>${code(l.r)}${jump('exercise',p.part,'Complete code example →')}`)}
    <nav class="pager" aria-label="Related topics">${prev?go(lHref(prev),'← '+prev.title):go('start','← Overview')}${next?go(lHref(next),next.title+' →'):go(pathName==='core'?'replay':'cases',pathName==='core'?'Sample reconstruction →':'Case studies →')}</nav></article>
    <aside><h2>${p.title}</h2>${p.lessons.map(s=>`<a href="#${lHref(s)}" ${s.id===l.id?'aria-current="page"':''}>${safe(s.title)}</a>`).join('')}
    ${D.labs.filter(b=>Math.ceil(b.id/2)===p.part).map(b=>jump('lab',b.id,b.title)).join('')}${jump('exercise',p.part,'Reproducible code')}${go('reference','Symbols and troubleshooting')}</aside></div>`;
}
function sourceEntry(s){
  return `<article class="source" id="source-${s.id}"><h2><a href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">[${s.id}] ${safe(s.title)} ↗</a></h2>
    <p>${safe(s.author)} · ${safe(s.venue)}</p><p>${safe(s.locator)}</p></article>`;
}
function sourcesPage(id){
  if(id){
    const s=D.sources.find(r=>r.id===id);
    if(!s)return unknown();
    const related=lessons.filter(l=>l.refs.some(([n])=>n===id));
    return `${crumb('All sources','sources')}<h1>Source ${id} · ${safe(s.author)}</h1>${sourceEntry(s)}
      <div class="row"><button data-back class="secondary">Return to reading</button>${related.map(l=>go(lHref(l),l.title)).join('')}</div>`;
  }
  return `${lead('Evidence and conventions','Sources and methods','The experiment, counts and run metadata come from separate records. The choice of panel, held-out line and PCA fit belongs to this review.')}
    ${details('Dates, units and numerical conventions',`<p>Selected methods review through 29 December 2026. The sources document the experimental design, data, software and mathematics. The projections and test scores are original recalculations. Its examples use real-valued matrices with observations down rows unless labeled otherwise. The invented table, vectors, simulated cells and regression examples are independent of the two public datasets.</p>
    <p>Display values round to at most four decimal places unless a different precision is shown. Percentages use two decimals. Calculations use unrounded values. The downloadable reference stores ten significant digits. The airway display uses those saved values for its reconstruction check. Use binary64 ε≈2.22×10⁻¹⁶ and compare singular values to max(n,p)εσ₁. Treat complete tied subspaces as a unit. ${cites([7,30])}</p>
    <p>In every PCA, V has unit feature directions, scores are XcV and the sample divisor is n−1. Signs can vary. Numerical checks compare invariant quantities and use scale-dependent error bounds. The code archive records software versions.</p>`)}
    ${details('Public data and attribution',attribution())}${filterBox('sources','Filter the sources','Author, title, topic or accession')}`;
}
function attribution(){
  const m=D.manifest;
  return `<p>${safe(m.wine.license)}. ${safe(m.wine.changes)} ${cites([15])} <a href="${m.wine.terms}" target="_blank" rel="noopener noreferrer">License ↗</a></p>
    <p>${safe(m.airway.license)} ${safe(m.airway.changes)} ${cites([18,19,20,21])} <a href="${m.airway.terms}" target="_blank" rel="noopener noreferrer">License ↗</a></p>
    <p>${sourceLink(33,'GEO series matrix (GZIP)')} and ${sourceLink(32,'ENA run metadata (TSV)')} connect the source samples and runs. The evidence archive includes retrieval dates, source hashes, transformation details, the LGPL text and source for regenerating the extracts. No complete sequencing reads are needed.</p>`;
}
function downloadLink(key,label,cls='secondary'){
  return `<a class="${cls}" href="${D.files[key]}" download="${D.files[key].split('/').at(-1)}" data-file="${key}">${safe(label)} ↓</a>`;
}
function exerciseLinks(){
  return D.exercises.map(e=>`<a class="hit" href="#exercise/${num(e.id)}">${mark('Reproducible example')}<strong>${safe(e.title)}</strong><span>Python &amp; R</span></a>`).join('');
}
function exercisePage(e){
  const k='E'+num(e.id);
  const solved=Object.entries(result.exercises[k]).map(([name,x])=>[name,Math.abs(x)<1e-9&&x!==0?sci(x):fmt(x,6)]);
  return `${crumb('Code and downloads','offline')}${lead('Code example · '+k,e.title,e.task)}
    ${downloadLink('examples','Save the code and data','primary')}
    <p>Extract the ZIP and open a terminal at its top level. Run either line. Both programs use the same saved input rows.</p>
    ${code('python3 -B examples/atlas.py '+k+'\nRscript --vanilla examples/atlas.R '+k)}
    <h2>Reference results</h2><p>${safe(e.result)}</p>${table('Reference outputs · up to six decimal places',['Quantity','Value'],solved)}<p>${safe(e.why)}</p>
    ${details('Read the Python implementation',code(D.code.python))}
    ${details('Read the R implementation',code(D.code.r))}
    <div class="row">${D.labs.filter(b=>Math.ceil(b.id/2)===e.id).map(b=>jump('lab',b.id,b.title)).join('')}${e.id===10?go('cases','Case studies'):jump('exercise',e.id+1,D.exercises[e.id].title+' →')}</div>`;
}
function offlinePage(){
  return `${lead('Offline kit','Take the calculations with you','The reader, guide, evidence and paired exercises can be saved separately. All worked calculations use local data.')}
    <div class="cards">${[
      ['offline','Reader · HTML','Save this single file to use topics, analyses, cases and downloads without a server.'],
      ['guide','Reference guide · PDF','Print the notation key, worked examples, figures and case studies.'],
      ['evidence','Evidence · ZIP','Get the original teaching fixtures, licensed public extracts, data dictionary, sources and reference outputs.'],
      ['examples','Examples · ZIP','Run E01–E10 with Python and NumPy or base R. Optional Rust CLI with a Python subprocess caller.']
    ].map(([k,title,text])=>`<section class="card"><h2>${title}</h2><p>${text}</p>${downloadLink(k,'Save '+k)}</section>`).join('')}</div>
    ${details('Attribution and reuse',attribution())}
    ${block('Reproducible calculations',`<p>Python and R examples include a comparison of the two public datasets. Numeric outputs can be compared with the bundled reference table.</p>${exerciseLinks()}`)}`;
}
function saveDownload(a){
  const key=a.dataset.file;
  const packages=$('#bundles').textContent;
  const bytes=JSON.parse(packages)[key];
  if(!bytes)return;
  const raw=Uint8Array.from(atob(bytes),ch=>ch.charCodeAt(0));
  const content=key==='offline'?new TextDecoder().decode(raw)
    .replace('id="bundles">{}',()=> 'id="bundles">'+packages):raw;
  const type=key==='offline'?'text/html;charset=utf-8':key==='guide'?'application/pdf':'application/zip';
  const url=URL.createObjectURL(new Blob([content],{type}));
  const prior=a.getAttribute('href');
  a.href=url;
  setTimeout(()=>{URL.revokeObjectURL(url);a.setAttribute('href',prior);}, 30000);
}

function replay(){
  return `${crumb('Foundations','lessons/core')}${lead('Principal components','Reconstructing a sample from its scores','In this illustrative table, the first component recovers A and B. The second restores C. Metadata stay outside the projection.')}
    ${teachingTable()}
    <div class="block"><h2>Leading direction and score</h2>
    <p>Centering the three expression columns gives a contrast between A and B. The orientation here assigns positive weight to A.</p>
    ${formula(['μ = (10, 10, 4),  S2 − μ = (2, −2, −1)','v₁ = (1, −1, 0)ᵀ/√2','t₂₁ = 2√2,  σ₁²/(σ₁²+σ₂²) = 32/36 = 8/9'])}
    <p>The centered A and B columns are exact opposites. Their contrast carries more energy than C. ${cites([2,6])}</p></div>
    <div class="block"><h2>Reflection and reconstruction</h2>
    ${formula(['Rank one → (10, 10, 4) + (2, −2, 0) = (12, 8, 4)','Add the C residual → (12, 8, 3)','Paired signs → (12, 8, 3). Score alone → (8, 12, 3)'])}
    <p>Paired sign changes cancel. If the loading stays fixed while the score reverses, the first contribution becomes (−2, 2, 0). ${jump('lab',10,'Compare orientations →')}</p></div>
    <div class="block"><h2>Units and estimability</h2>
    <p>Tripling C multiplies its energy by nine, from 4 to 36. It now leads with 36/68 = 9/17. The design columns for condition and batch coincide, so only their combined slope is identified at −4. ${jump('lab',15,'Simulated crossed designs →')}</p></div>
    ${block('Applications',`<div class="row">${go('lesson/31/ml','Machine learning','primary')}${go('lesson/36/bio','Expression studies','secondary')}</div>`)}`;
}
