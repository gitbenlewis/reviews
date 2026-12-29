function routeCards(){
  const descriptions={
    core:'Start with a table. Finish by reconstructing a row without a formula hint.',
    ml:'From the common core to gradients, attention and a held-out Wine comparison.',
    bio:'From the common core to paired counts, cell graphs and a new-line projection.'
  };
  return `<div class="cards three">${Object.entries(descriptions).map(([id,text],j)=>`
    <a class="card" href="#lessons/${id}">${mark(['Parts 1–6','Parts 1–7 and 10','Parts 1–6 and 8–10'][j])}
    <h3>${paths[id][0]} <span aria-hidden="true">↗</span></h3><p>${text}</p></a>`).join('')}</div>`;
}
function home(){
  return `<section class="hero"><div class="intro">
    ${mark('Linear algebra for machine learning and bioinformatics')}
    <h1>Can both plots<br> be right?</h1>
    <p>Two analysts start with the same four samples. Their principal component plots look like mirror images. What should stay the same?</p>
    <fieldset class="poll"><legend>Make a prediction</legend>${['Every score','Distances and fitted values','Only the feature means'].map((s,i)=>`<button data-predict="${i}" aria-pressed="false">${s}</button>`).join('')}</fieldset>
    <div id="prediction" role="status"></div>
    </div>
    <div id="opening" class="plate">${openingView()}</div></section>
    <div class="underhero">${go('lesson/01/core','Begin the first lesson →','primary')}${go('lab/10','Try a different scale','secondary')}${go('lab/15','Test condition vs batch','link')}</div>
    <section class="block">${mark('One row, one projection')}<h2>Where does S1 land?</h2>
    ${duo(projectionArt(),`<p>These four profiles are invented continuous values in arbitrary units. Subtract the feature means (10, 10, 4) from S1 to get (2, −2, 1). Project that row onto the unit arrow (1, −1, 0)ᵀ/√2.</p>
    ${formula(['S1 · v₁ = (2 + 2 + 0)/√2 = 2√2','Keep PC1 → (12, 8, 4) after restoring the means'])}
    <p>Keeping PC2 too recovers C. In the opening orientation the first component accounts for 8/9 of the centered sum of squares. ${cites([2,6])}</p>`)}
    ${details('Inspect the four input rows and metadata',teachingTable()+`<p>Condition and batch do not enter the projection. They are identical here. What can a fitted design separate? ${jump('lab',7,'Slide along the null direction.')}</p>`)}
    </section>
    <section class="block">${mark('50 lessons · 20 labs · 100 checks')}<h2>Choose a route</h2><p>Elementary algebra and a table are enough to start. Each route includes worked examples and optional code. ${go('reference','Look up a symbol or problem.')}</p>
    ${routeCards()}<div class="row">${go('replay','Already familiar with PCA? Repeat the puzzle without hints →')}</div></section>
    ${block('Try a public dataset',caseCards())}`;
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
  return `<nav class="chips" aria-label="Reading route">${Object.entries(paths).map(([key,[title]])=>`<a href="#lessons/${key}" ${key===pathName?'aria-current="true"':''}>${title}</a>`).join('')}</nav>`;
}
const searchText = (obj,q) => JSON.stringify(obj).toLowerCase().includes(q.toLowerCase().trim());
const lHref = (l,track=pathName) => `lesson/${num(l.id)}/${paths[track][1].includes(partFor(l).part)? track:'all'}`;
const noMatches = '<p class="empty">No matches. Try a shorter phrase or clear your filter.</p>';
function matches(where) {
  const q=filters[where].trim();
  const relevant=(o)=>searchText(o,q);
  if(where==='lessons'){
    return D.lessons.filter(p=>paths[pathName][1].includes(p.part)).map(p=>{
      const ls = p.lessons.filter(l=>relevant([l.title,l.shape,l.question,l.idea,l.trap,l.work,l.read,p.title,num(l.id)]));
      if(!ls.length)return '';
      return `<section class="module">${mark('Part '+num(p.part))}<h2>${p.title}</h2><p>${p.outcome}</p>
        <ol class="lesson-list">${ls.map(l=>`<li><a href="#${lHref(l)}"><b>${num(l.id)}</b><span>${safe(l.title)}</span><small>${countChecks([l]).correct}/2 correct</small></a></li>`).join('')}</ol>
        <div class="row">${D.labs.filter(l=>Math.ceil(l.id/2)===p.part).map(l=>jump('lab',l.id,'L'+num(l.id)+' · '+l.title)).join('')}${jump('exercise',p.part,'E'+num(p.part)+' · Python & R')}</div></section>`;
    }).join('')||noMatches;
  }
  if(where==='labs'){
    const ls=D.labs.filter(l=>relevant([l.title,l.task,l.predict,'L'+num(l.id),D.lessons[Math.floor((l.id-1)/2)].title]));
    return ls.length?`<div class="cards">${ls.map(l=>`<a class="card" href="#lab/${num(l.id)}">${mark('L'+num(l.id)+' / Part '+num(Math.ceil(l.id/2)))}<h2>${l.title}</h2><p>${l.predict}</p></a>`).join('')}</div>`:noMatches;
  }
  if(where==='reference'){
    return D.reference.filter(relevant).map(g=>`<article class="ref"><div>${mark(g.symptom)}<h2>${g.term}</h2></div><div><p>${safe(g.meaning)}</p><div class="row">${jump('lesson',g.lesson,'Worked example '+num(g.lesson))}${jump('lab',g.lab,'Test it in L'+num(g.lab))}</div></div></article>`).join('')||noMatches;
  }
  if(where==='sources')return D.sources.filter(relevant).map(sourceEntry).join('')||noMatches;
  const links=[
    ...lessons.map(l=>[lHref(l),'Lesson '+num(l.id),l.title,l.question,[l.shape,l.idea,l.work,l.trap]]),
    ...D.labs.map(l=>['lab/'+num(l.id),'Lab '+num(l.id),l.title,l.predict,l.task]),
    ...D.exercises.map(e=>['exercise/'+num(e.id),'Exercise '+num(e.id),e.title,e.task,e.q]),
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
    <div class="reading"><article>${lead('Part '+p.part+' · Lesson '+num(l.id),l.title,l.question)}
    <div class="shape">${safe(l.shape)}</div><p>${safe(l.idea)}</p>
    <section><h2>Work it out</h2>${formula(l.work)}<p>${safe(l.read)}</p></section>
    ${note('Try a change',l.experiment)}
    <div class="row">${jump('lab',lab.id,'L'+num(lab.id)+' · '+lab.title,'secondary')}${l.id===49?go('wine','Open Wine →'):l.id===50?go('airway','Open airway →'):''}</div>
    ${note('Common mistake',l.trap,'warning')}
    ${details('Follow the derivation',`<p>${safe(l.derive)}</p>`)}
    ${details('Run the same calculation in Python or R',`<p>Python with <code>import numpy as np</code></p>${code(l.python)}<p>Base R</p>${code(l.r)}${jump('exercise',p.part,`Open paired exercise E${num(p.part)} →`)}`)}
    <div class="refs">${cites(l.refs)}</div>
    <section class="quiz"><h2>Two quick checks</h2>${l.checks.map((q,j)=>checkBox(l,j)).join('')}</section>
    <nav class="pager" aria-label="Lessons">${prev?go(lHref(prev),'← '+num(prev.id)+' · '+prev.title):go('start','← Opening puzzle')}${next?go(lHref(next),num(next.id)+' · '+next.title+' →'):go(pathName==='core'?'replay':'cases',pathName==='core'?'Repeat the opening calculation →':'Try both cases →')}</nav></article>
    <aside>${mark('Part '+num(p.part))}<h2>${p.title}</h2>${p.lessons.map(s=>`<a href="#${lHref(s)}" ${s.id===l.id?'aria-current="page"':''}>${num(s.id)} · ${safe(s.title)}</a>`).join('')}
    ${D.labs.filter(b=>Math.ceil(b.id/2)===p.part).map(b=>jump('lab',b.id,'L'+num(b.id)+' · '+b.title)).join('')}${jump('exercise',p.part,'E'+num(p.part)+' · Code exercise')}${go('reference','Symbols and troubleshooting')}</aside></div>`;
}
function checkBox(l,i) {
  const q=l.checks[i],k=answerKey(l,i);
  return `<fieldset class="check" data-check="${k}"><legend>${i+1}. ${safe(q.q)}</legend>
    ${q.options.map((o,j)=>`<label><input type="radio" name="${k}" value="${j}" ${progress[k]===j?'checked':''}>${safe(o)}</label>`).join('')}
    <div class="feedback" role="status">${feedback(q,progress[k])}</div>
    <button type="button" data-reset-check="${k}" class="text-button">Reset check</button></fieldset>`;
}
function feedback(q,choice){
  if(choice==null)return '';
  return `<strong>${choice===q.answer?'Correct.':'Review your answer.'} ${safe(q.options[q.answer])}</strong><p>${safe(q.why)}</p>`;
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
    return `${crumb('All sources','sources')}<h1>Source ${id}</h1>${sourceEntry(s)}
      <div class="row"><button data-back class="secondary">Return to reading</button>${related.map(l=>go(lHref(l),num(l.id)+' · '+l.title)).join('')}</div>`;
  }
  return `${lead('Evidence and conventions','Sources and methods','Original problems and diagrams accompany the references. External links open in another tab and require a connection. The reader itself works offline.')}
    ${details('Dates, units and numerical conventions',`<p>Reviewed 29 December 2026. This teaching collection has no systematic literature cutoff. Its examples use real-valued matrices with observations down rows unless labeled otherwise. The invented table, vectors, simulated cells and regression examples are independent of the two public datasets.</p>
    <p>Display values round to at most four decimal places unless a different precision is shown. Percentages use two decimals. Calculations use unrounded values. The downloadable reference stores ten significant digits. Use binary64 ε≈2.22×10⁻¹⁶ and compare singular values to max(n,p)εσ₁. Treat complete tied subspaces as a unit. ${cites([7,30])}</p>
    <p>In every PCA, V has unit feature directions, scores are XcV and the sample divisor is n−1. Signs can vary. Numerical checks compare invariant quantities and use scale-dependent error bounds. The code archive records software versions.</p>`)}
    ${details('Public data and attribution',attribution())}${filterBox('sources','Filter the sources','Author, title, topic or accession')}`;
}
function attribution(){
  const m=D.manifest;
  return `<p>${safe(m.wine.license)}. ${safe(m.wine.changes)} ${cites([15])} <a href="${m.wine.terms}" target="_blank" rel="noopener noreferrer">License ↗</a></p>
    <p>${safe(m.airway.license)} ${safe(m.airway.changes)} ${cites([18,19,20,21])} <a href="${m.airway.terms}" target="_blank" rel="noopener noreferrer">License ↗</a></p>
    <p>The evidence archive includes retrieval dates, source hashes, transformation details, the LGPL text and source for regenerating the extracts. No complete sequencing reads are needed.</p>`;
}
function progressPage(){
  const c=countChecks();
  const next=lessons.find(l=>countChecks([l]).correct<l.checks.length);
  return `${lead('Your practice','Check progress',memoryOnly?'This browser blocks local storage. Answers last for the open page only.':'Selections stay in this browser when local storage is available. No responses are transmitted.')}
    ${metrics([['Attempted',`${c.attempted} / ${allChecks.length}`],['Correct',c.correct],['To revisit',c.attempted-c.correct]])}
    <div class="row">${next?go(lHref(next),'Continue at '+num(next.id)+' · '+next.title,'primary'):go('cases','Compare the two case studies →','primary')}</div>
    ${table('By part',['Part','Attempted','Correct'],D.lessons.map(p=>{const c=countChecks(p.lessons);return [{html:go(lHref(p.lessons[0]),num(p.part)+' · '+p.title)},c.attempted,c.correct];}))}
    ${details('Clear all saved answers',`<p>This clears the selections for this chapter on this device.</p><button class="secondary" data-reset-all>Clear my answers</button>`)}`;
}
function downloadLink(key,label,cls='secondary'){
  return `<a class="${cls}" href="${D.files[key]}" download="${D.files[key].split('/').at(-1)}" data-file="${key}">${safe(label)} ↓</a>`;
}
function exerciseLinks(){
  return D.exercises.map(e=>`<a class="hit" href="#exercise/${num(e.id)}">${mark('Exercise '+num(e.id))}<strong>${safe(e.title)}</strong><span>Python &amp; R · Part ${e.id}</span></a>`).join('');
}
function exercisePage(e){
  const k='E'+num(e.id);
  const solved=Object.entries(result.exercises[k]).map(([name,x])=>[name,Math.abs(x)<1e-9&&x!==0?sci(x):fmt(x,6)]);
  return `${crumb('All code exercises','offline')}${lead('Paired exercise · '+k,e.title,e.task)}
    ${downloadLink('examples','Save the code and data','primary')}
    <p>Extract the ZIP and open a terminal at its top level. Run either line. Both programs use the same saved input rows.</p>
    ${code('python3 -B examples/atlas.py '+k+'\nRscript --vanilla examples/atlas.R '+k)}
    ${note('Before running',e.q)}
    ${details('Show the worked answer',`<p>${safe(e.result)}</p>${table('Reference outputs · up to six decimal places',['Quantity','Value'],solved)}<p>${safe(e.why)}</p>`)}
    ${details('Read the Python implementation',code(D.code.python))}
    ${details('Read the R implementation',code(D.code.r))}
    <div class="row">${D.labs.filter(b=>Math.ceil(b.id/2)===e.id).map(b=>jump('lab',b.id,'L'+num(b.id)+' · '+b.title)).join('')}${e.id===10?go('cases','Case studies'):jump('exercise',e.id+1,'Next exercise →')}</div>`;
}
function offlinePage(){
  return `${lead('Offline kit','Take the calculations with you','The reader, guide, evidence and paired exercises can be saved separately. All worked calculations use local data.')}
    <div class="cards">${[
      ['offline','Reader · HTML','Save this single file to use lessons, labs, answers and downloads without a server.'],
      ['guide','Reference guide · PDF','Print the notation key, worked lessons, lab snapshots, case studies and solutions.'],
      ['evidence','Evidence · ZIP','Get the original teaching fixtures, licensed public extracts, data dictionary, sources and reference outputs.'],
      ['examples','Examples · ZIP','Run E01–E10 with Python and NumPy or base R. Optional Rust CLI with a Python subprocess caller.']
    ].map(([k,title,text])=>`<section class="card"><h2>${title}</h2><p>${text}</p>${downloadLink(k,'Save '+k)}</section>`).join('')}</div>
    ${details('Attribution and reuse',attribution())}
    ${block('Ten paired exercises',`<p>Each exercise asks for a prediction, a calculation and a short interpretation. The final exercise audits the two public datasets. Numeric outputs can be compared with the bundled reference table.</p>${exerciseLinks()}`)}`;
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
  return `${crumb('First visit','lessons/core')}${lead('End of the common core','Reconstruct a row from scratch','Work on paper with the invented table. Keep metadata separate. No formula hints are shown until you open the solutions.')}
    ${teachingTable()}
    <div class="block"><h2>1. Recover the leading direction</h2>
    <p>Center the three expression columns. Choose a unit first loading with positive weight on A. Calculate the first coordinate of S2 and the fraction of variation captured by this direction.</p>
    ${details('Check the direction and score',formula(['μ = (10, 10, 4),  S2 − μ = (2, −2, −1)','v₁ = (1, −1, 0)ᵀ/√2','t₂₁ = 2√2,  σ₁²/(σ₁²+σ₂²) = 32/36 = 8/9'])+`<p>The centered A and B columns are exact opposites. Their contrast carries more energy than C. ${cites([2,6])}</p>`)}</div>
    <div class="block"><h2>2. Reflect and reconstruct</h2>
    <p>Find the rank-one approximation of S2 in the original units. Reflect the first axis. Recover S2 again with both axes and compare the two analysts’ answers. What happens if only the first score changes sign?</p>
    ${details('Compare the fitted rows',formula(['Rank one → (10, 10, 4) + (2, −2, 0) = (12, 8, 4)','Add the C residual → (12, 8, 3)','Paired signs → (12, 8, 3). Score alone → (8, 12, 3)'])+
    `<p>Paired sign changes cancel. If the loading stays fixed while the score reverses, the first contribution becomes (−2,2,0). ${jump('lab',10,'Check both analysts.')}</p>`)}</div>
    <div class="block"><h2>3. Change the question</h2>
    <p>Which direction leads if C is multiplied by three? Can the difference in A be attributed separately to condition after adjusting for batch?</p>
    ${details('Check units and estimability',`<p>Tripling C multiplies its energy by nine, from 4 to 36. It now leads with 36/68 = 9/17. The design columns for condition and batch coincide, so only their combined slope is identified at −4. ${jump('lab',15,'Add a simulated crossed row.')}</p>`)}</div>
    ${block('Choose an application',`<div class="row">${go('lesson/31/ml','Continue to machine learning','primary')}${go('lesson/36/bio','Continue to expression studies','secondary')}</div>`)}`;
}
