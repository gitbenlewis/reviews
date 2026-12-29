'use strict';
function indexItem(t,i){
  const name=t.name||t.term,peer=profile(t.profile);
  return `<article class="term" id="term-${i}"><span class="eyebrow">${t.category||'Profile'}</span>
    <h3>${name}</h3>${t.name&&t.term?`<small>Source wording · ${t.term}</small>`:''}
    ${t.note?`<p>${t.note} ${cite(t.refs)}</p>`:''}
    ${peer?go('profile/'+peer.id,`${t.note?'Related profile':'Read profile'} · ${peer.name} →`):''}
    ${t.group?`<p class="muted">${D.portfolio.groups[t.group-1]} ${cite(['portfolio'])}</p>`:''}</article>`;
}
function boundaries(){
  return `<div class="crumb">${go('diseases','Diseases')} / Context</div><h1>Where the boundaries matter</h1>
    <p class="deck">A shared symptom or inflammatory pathway can link different illnesses. These comparisons ask what the evidence actually supports. The categories overlap. ${cite(['spectrum','proof'])}</p>
    <section class="two terms">${D.boundaries.map(indexItem).join('')}</section>${onward('directory','Search the wider index')}`;
}
function directory(groupID){
  const chosen=D.portfolio.groups[+groupID-1]?+groupID:0;
  return `<div class="crumb">${go('diseases','Diseases')} / Wider index</div><h1>What belongs in the atlas?</h1>
    <p class="deck">The NIH research portfolio includes conditions that can coexist with autoimmune disease. Inclusion alone cannot establish an autoimmune cause. ${cite(['scope','portfolio','nase'])}</p>
    <details><summary>How to read the index</summary>
    <p>NIH describes 144 conditions and 15 groups. We counted ${D.portfolio.terms.length} named entries in its June 2025 table after joining wrapped lines. Some entries combine several names or overlap. We do not know exactly how the counts reconcile. Neither total counts confirmed autoimmune diseases.</p>
    <p>Each label has a brief note or a link to a full profile. A related profile provides a comparison and can be narrower than the original label. To explore disputed or overlapping categories, read ${go('boundaries','the comparison notes')}. Some names are historical. ${cite(['portfolio','scope'])}</p></details>
    <section class="filterset"><label>Research group<select id="research"><option value="0">All groups</option>${D.portfolio.groups.map((v,i)=>`<option value="${i+1}" ${i+1===chosen?'selected':''}>${v}</option>`).join('')}</select></label>
    <label>Term or synonym<input type="search" id="termFilter" placeholder="Find a condition"></label></section>
    <div class="pair summary"><strong id="total" aria-live="polite"></strong>${go('directory','Reset filters')}</div>
    <div id="terms" class="two terms"></div>`;
}
function updateTerms(){
  const field=document.getElementById('termFilter');
  if(!field)return;
  const group=+document.getElementById('research').value;
  const list=D.portfolio.terms.filter(t=>(!group||t.group===group)&&matches([t.name,t.term,profile(t.profile)?.aliases].join(' '),field.value)).sort((a,b)=>(a.name||a.term).localeCompare(b.name||b.term));
  document.getElementById('total').textContent=`${list.length} matching entries`;
  document.getElementById('terms').innerHTML=list.map(indexItem).join('')||'<p>Try another search or reset the filters.</p>';
}
function searchItems(){
  return [
    ...D.profiles.map(p=>['Profile',p.name,'profile/'+p.id,[p.aliases,p.target,p.mechanism,p.organs.map(k=>organs[k]),p.readout,p.biology,p.evidence].join(' ')]),
    ...D.lessons.map(l=>['Lesson '+pad(l.id),l.title,'lesson/'+l.id,l.body+' '+l.example]),
    ...D.antibody.flatMap(p=>p.contrast?[p,p.contrast]:[p]).map(v=>['Antibody comparison',v.label,'case/antibody/'+v.key,[v.name,v.answer,v.limit].join(' ')]),
    ...D.panels.map(p=>['Evidence',p.title,'case/'+p.caseId+'/'+p.id,[p.tab,p.body,p.limit].join(' ')]),
    ...D.labs.map(l=>['Investigation',l.title,'case/'+l.id,l.intro]),
    ...D.exercises.map(x=>['Exercise',x.title,'exercise/'+x.id,x.prompt+' Python R Rust PyO3 Cargo Python + Rust']),
    ...D.glossary.map((g,i)=>['Glossary',g.term,'term/'+i,g.meaning]),
    ...D.portfolio.terms.map((t,i)=>['Portfolio',t.term,'entry/'+i,[t.name,t.note,t.category,D.portfolio.groups[t.group-1]].join(' ')]),
    ...D.boundaries.map((t,i)=>['Comparison',t.name,'boundary/'+i,t.note]),
    ...sourceIDs.map((k,i)=>{const v=D.sources[k];return ['Source',v.title,'source-'+(i+1),v.by+' '+v.where+' '+v.url]})
  ];
}
function openSearch(){
  openDialog('Search the atlas',`<label class="finder">Disease, marker, treatment or study ID<input type="search" id="query" autocomplete="off" placeholder="Try lupus, AChR or NCT02446899"></label><p id="resultCount" class="muted" role="status"></p><div id="matches"></div>`);
  const rows=searchItems(),field=inside.querySelector('#query'),list=inside.querySelector('#matches');
  function results(){
    const q=field.value.trim();
    const found=q?rows.filter(r=>matches([r[1],r[3]].join(' '),q)).sort((a,b)=>Number(matches(b[1],q))-Number(matches(a[1],q))):rows.filter(r=>r[0]==='Investigation');
    inside.querySelector('#resultCount').textContent=q?found.length?`${found.length} results`:'No results. Check spelling or try a shorter term.':'Suggested investigations';
    list.innerHTML=found.map(([kind,title,route])=>`<a href="#${route}" class="match"><small>${kind}</small>${escapeHTML(title)}</a>`).join('');
  }
  field.oninput=results;
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.querySelector('a')?.click()}};
  results();field.focus();
}
document.getElementById('search').addEventListener('click',openSearch);
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!modal.open&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault();openSearch();
  }
  if(e.key==='Escape'&&!modal.open&&document.getElementById('menu').classList.contains('open')){
    document.getElementById('toggle').click();document.getElementById('toggle').focus();
  }
});
main.addEventListener('input',e=>{
  if(e.target.id==='diseaseFilter')updateCards();
  if(e.target.id==='termFilter')updateTerms();
});
main.addEventListener('change',e=>{
  if(e.target.id==='research')location.hash='directory/'+e.target.value;
  if(['site','mechanism'].includes(e.target.id))location.hash='diseases/'+document.getElementById('site').value+'/'+document.getElementById('mechanism').value;
});
