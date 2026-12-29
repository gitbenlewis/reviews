'use strict';
const downloads={
  pdf:['Illustrated guide','The lessons, profiles and evidence in a printable book.','output/pdf/Autoimmune-reference-guide.pdf'],
  evidence:['Evidence tables','CSV tables with the study definitions, sources and data dictionary.','output/data/Autoimmune-evidence.zip'],
  examples:['Python and R','Eight paired exercises, public inputs and expected results.','output/data/Autoimmune-examples.zip']
};
function linkDownload(key){
  const [title,desc,url]=downloads[key];
  if(key==='pdf'&&location.protocol==='file:')return `<a href="${url}" class="btn" data-download="pdf" aria-label="Open ${title}">Open PDF ↗</a>`;
  return `<a href="${url}" class="btn" data-download="${key}" download="${url.split('/').pop()}" aria-label="Download ${title}">Download ${key==='pdf'?'PDF':'ZIP'} ↓</a>`;
}
function downloadsView(){
  return `<div class="tiles files">${Object.entries(downloads).map(([k,[title,summary]])=>`<section><h3>${title}</h3><p>${summary}</p>${linkDownload(k)}</section>`).join('')}</div>
    <p class="muted">The two ZIPs are embedded in the reader. For offline use, save the PDF separately or keep it in the adjacent output/pdf folder. External sources require a connection.</p>`;
}
function methods(){
  return `<div class="crumb">${go('library','Library')} / Method</div><h1>About this evidence</h1>
  <p class="deck">A selective review of publicly accessible evidence through 29 December 2026. Use this guide to learn how results are interpreted. It cannot diagnose a person, recommend a treatment or decide trial eligibility.</p>
  <div class="two terms">
    <section class="term"><h3>How we chose examples</h3><p>We selected diseases that illustrate different mechanisms or a useful comparison within one organ. The ${go('directory','NIH portfolio index')} also contains associated conditions and historical terms. A listing alone does not establish an autoimmune cause. ${cite(['scope','portfolio','nase'])}</p><p>Mechanism labels are for browsing. Each highlights one aspect of a complex disease. Conditions and manifestations may overlap. ${cite(['proof','spectrum'])}</p></section>
    <section class="term"><h3>What each source supports</h3><p>Numbered links open public records with a location for the evidence. Some summaries rely on abstracts. We kept original study endpoints distinct from post hoc work, label summaries, registry fields and our arithmetic. Corrections are linked where identified. A retracted vasculitis report contributes no efficacy estimate. ${cite(['withdraw','kdigo'])}</p></section>
    <section class="term"><h3>How to read the illustrations</h3><p>The original organ drawings and cellular diagrams explain mechanisms. Shapes and sizes are schematic. The joint heatmap uses published coordinates combined into bins. It contains no individual cell or participant identifiers. ${cite(['joint'])}</p><p>Every percentage needs a population, a denominator and an observation window. Missing fields mean unknown or inapplicable. A displayed zero means none observed.</p></section>
    <section class="term"><h3>Reuse and privacy</h3><p>The exports contain original notes, source locations and public aggregate facts. Third-party rights and reuse terms still apply. No records from individuals, user inputs, analytics or simulated patients are included. Answers stay in the current page and are cleared when it changes.</p><p>${go('sources','Source list')} · ${go('downloads','Downloads')} · <a href="https://gitbenlewis.github.io/reviews/Immune-System-Atlas/#chapter/31">Review immune tolerance ↗</a></p></section>
  </div>`;
}
function library(){
  return `<div class="crumb">Library</div><h1>Take the evidence with you</h1><p class="deck">Download the illustrated guide or reproduce selected calculations with public study tables.</p>
  <div class="actions">${go('sources',sourceIDs.length+' sources')}${go('glossary','Glossary')}${go('about','How we reviewed the evidence')}</div>${downloadsView()}
  <h2 class="section-title">Worked exercises</h2>
  <section class="two terms">${D.exercises.map(x=>`<article class="term"><span class="eyebrow">Exercise ${pad(x.id)}</span><h3>${go('exercise/'+x.id,x.title)}</h3><p>${x.prompt}</p>${go('exercise/'+x.id,'See the calculation →')}</article>`).join('')}</section>`;
}
function exercise(id,lang){
  const x=D.exercises.find(v=>v.id===+id);
  if(!x)return missing();
  const ext=lang==='R'?'R':'py',fname='E'+pad(x.id)+'.'+ext;
  return `<div class="crumb">${go('library','Library')} / Exercise ${pad(x.id)}</div><h1>${x.title}</h1><p class="deck">${x.prompt}</p>
   <div class="reading lesson"><aside><strong>Try the exercise</strong><p>Extract the examples ZIP. Keep its inputs folder beside the scripts. From that directory run</p><code>${ext==='py'?'python3 -B':'Rscript --vanilla'} ${fname}</code>${linkDownload('examples')}${go('case/'+x.lab,'Open study →')}</aside>
   <section><h2>Approach</h2><p>${x.analysis} ${cite(x.refs)}</p>${choose([['py','Python 3.10+'],['R','Base R']],ext,'exercise/'+x.id,'Programming language')}
    <pre tabindex="0" aria-label="Example program"><code>${escapeHTML(x[ext])}</code></pre><details open><summary>Expected output</summary><pre tabindex="0">${escapeHTML(x.expected)}</pre></details>
    <h3>Interpretation</h3><p>${x.result} ${cite(x.refs)}</p></section></div>
    <div class="turn">${go('library','← All exercises')}${x.id<D.exercises.length?go('exercise/'+(x.id+1)+'/'+ext,'Next exercise →','btn'):go('downloads','Downloads','btn')}</div>`;
}
main.addEventListener('click',e=>{
  const link=e.target.closest('[data-download]');
  if(!link||link.dataset.download==='pdf')return;
  e.preventDefault();
  const bytes=Uint8Array.from(atob(D.downloads[link.dataset.download]),s=>s.charCodeAt(0));
  const file=document.createElement('a');
  file.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
  file.download=link.download;
  file.click();
  setTimeout(()=>URL.revokeObjectURL(file.href),30000);
});
