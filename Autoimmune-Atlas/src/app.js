'use strict';
const D=JSON.parse(document.getElementById('content-data').textContent);
const main=document.getElementById('content'),modal=document.getElementById('modal'),inside=document.getElementById('inside');
const sourceIDs=Object.keys(D.sources);
const pad=n=>String(n).padStart(2,'0');
const escapeHTML=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const profile=n=>D.profiles.find(x=>x.id===+n);
const go=(route,title,cl='')=>`<a href="#${route}" class="${cl}">${escapeHTML(title)}</a>`;
const cite=keys=>`<span class="refs">${keys.map(k=>{const n=sourceIDs.indexOf(k)+1;return `<a href="#source-${n}" aria-label="Source ${n}, ${escapeHTML(D.sources[k].title)}">[${n}]</a>`}).join('')}</span>`;
const onward=(url,title)=>`<div class="onward">${go(url,title+' →','btn')}</div>`;
function source(k){
  const v=D.sources[k],n=sourceIDs.indexOf(k)+1;
  return `<article class="reference" id="source-${n}"><span class="eyebrow">[${n}] · ${v.kind}</span><h3>${escapeHTML(v.title)}</h3>
   <p>${escapeHTML(v.by)} · ${v.date}</p><p>${escapeHTML(v.where)}</p><a href="${escapeHTML(v.url)}" rel="noopener noreferrer" target="_blank">Open public record ↗</a>${v.correction?` · <a href="${v.correction}" rel="noopener noreferrer" target="_blank">Read correction ↗</a>`:''}</article>`;
}
function observationLinks(item){
  return item.measurements.map(m=>`<p class="measurement">${escapeHTML(m.text)} <a href="${escapeHTML(D.sources[m.source].url)}">${escapeHTML(m.label)}</a></p>`).join('');
}
function home(key){
  const item=D.antibody.find(x=>x.key===key)||D.antibody[0];
  return `<section class="hero">
   <div><div class="eyebrow overline">${item.label} · Antibody evidence</div><h1><span>Autoimmune</span> <em>diseases</em></h1>
   <p class="deck">${item.lead}</p>
   <p class="hero-measure">${item.key==='thyroid'?'In receptor-bearing cells, K1-18 raised cyclic AMP, a signal inside the cell. K1-70 blocked that response. Binding alone cannot tell us which effect dominates in the thyroid. ':item.key==='ana'?'A positive test alone cannot diagnose lupus. ':''}<a href="${D.sources[item.measurements[0].source].url}">${item.measurements[0].label}</a></p>
   <div class="actions">${go('case/antibody/'+item.key,'Compare antibody effects →','btn')}${go('diseases','Browse diseases','quiet')}</div></div>
   <figure class="hero-art">${plate(item.key)}<figcaption>${choose(D.antibody.map((x,j)=>[x.key,pad(j+1)+'  '+x.label]),item.key,'home','Illustration')}<small>Schematic ${cite(item.refs)}</small></figcaption></figure></section>
   <section class="routes"><div class="eyebrow overline">Ways to explore</div><div class="tiles">
    ${[['diseases','Disease atlas','Find a tissue on the map and open a disease profile.'],['course','Mechanisms and evidence','From immune recognition to tissue injury and clinical outcomes.'],['labs','Investigations','Clinical studies, tissue findings and published measurements.']].map(([url,title,deck],i)=>`<a href="#${url}"><span class="count">${pad(i+1)} <b>↗</b></span><h2>${title}</h2><p>${deck}</p></a>`).join('')}</div></section>`;
}
const fields={life:'Living with it',biology:'Mechanism',evidence:'Evidence for the mechanism',readout:'Diagnostic measurements',outcome:'Study outcomes',limit:'Limits of the evidence'};
function disease(id){
  const p=profile(id);
  if(!p)return missing();
  return `<div class="crumb">${go('diseases','Diseases')} / Profile ${pad(id)}</div><h1>${p.name}</h1><p class="deck">${p.life} ${cite(p.refs)}</p>
    <div class="reading"><aside>${icon(p.organs[0])}<span class="eyebrow">${p.mechanism}</span><h3>${p.target}</h3><p>${p.aliases.join(' · ')}</p><div class="site-links">${p.organs.map(k=>go('diseases/'+k,organs[k])).join(' · ')}</div>
    ${go('compare/'+p.id+'/'+p.peer,'Compare with '+(profile(p.peer)?.name||'another profile'),'btn')}
    ${go('lesson/'+p.lesson,D.lessons[p.lesson-1].title+' →')}${go('case/'+p.lab,caseTitle(p.lab)+' →')}</aside><section>
    ${Object.keys(fields).slice(1).map(k=>`<h2>${fields[k]}</h2><p>${p[k]} ${cite(p.refs)}</p>`).join('')}</section></div>`;
}
function selectProfile(p,name){
  return `<label>${name}<select id="${name}" aria-label="${name} disease">${[...D.profiles].sort((a,b)=>a.name.localeCompare(b.name)).map(d=>`<option value="${d.id}" ${p===d?'selected':''}>${d.name}</option>`).join('')}</select></label>`;
}
function compare(a,b){
  const p=profile(a)||profile(10), q=profile(b)||profile(p.peer);
  if(!q)return missing();
  return `<div class="crumb">${go('diseases','Diseases')} / Compare</div><h1>Compare two diseases</h1><p class="deck">These profiles compare the affected tissues, immune targets and outcome measures for each disease.</p>
   <div class="spread select">${selectProfile(p,'First')}${selectProfile(q,'Second')}</div>
   ${p===q?'<p class="note">Both columns show the same profile. Choose another disease to see the differences.</p>':''}
   ${Object.entries({target:'Target or site',...fields}).map(([k,x])=>`<section class="row"><h3>${x}</h3><div class="spread">${[p,q].map(d=>`<div>${go('profile/'+d.id,d.name)}<p>${d[k]} ${cite(d.refs)}</p></div>`).join('')}</div></section>`).join('')}`;
}
function missing(){return `<h1>Page unavailable</h1><p>Use the search or ${go('home','open the atlas')} to find a topic.</p>`}
function pageContent(a,b,c){
  if(a==='home')return home(b);
  if(a==='course')return course();
  if(a==='library'||a==='downloads')return library();
  if(a==='exercise')return exercise(b,c);
  if(a==='about')return methods();
  if(a==='lesson')return lesson(b);
  if(a==='diseases'||(a==='case'&&b==='map'))return mapPage(b,c);
  if(a==='directory')return directory(b);
  if(a==='boundaries')return boundaries();
  if(a==='entry'||a==='boundary'){
    const item=(a==='entry'?D.portfolio.terms:D.boundaries)[+b];
    return item?indexItem(item,+b)+onward(a==='entry'?'directory/'+item.group:'boundaries','Browse related entries'):missing();
  }
  if(a==='glossary'||a==='term'){
    const list=a==='term'?[D.glossary[+b]].filter(Boolean):D.glossary;
    return '<div class="crumb">'+go('library','Library')+' / Terms</div><h1>Glossary</h1><div class="two terms">'+list.map(g=>`<article class="term"><h3>${g.term}</h3><p>${g.meaning} ${cite(D.lessons[g.lesson-1].refs)}</p>${go('lesson/'+g.lesson,D.lessons[g.lesson-1].title+' →')}</article>`).join('')+'</div>'+onward(a==='term'?'glossary':'course',a==='term'?'All terms':'All topics');
  }
  if(a==='labs')return investigations();
  if(a==='case')return investigation(b,c);
  if(a==='organ'&&b==='kidney')return investigation('kidney',c);
  if(a==='mechanism'&&b==='b-cells')return investigation('targets',b);
  if(a==='profile')return disease(+b);
  if(a==='compare')return compare(b,c);
  if(a==='sources')return '<h1>Sources</h1>'+sourceIDs.map(source).join('');
  if(/^source-\d+$/.test(a)&&sourceIDs[+a.slice(7)-1])return source(sourceIDs[+a.slice(7)-1])+onward('sources','All sources');
  return missing();
}
function render(){
  const parts=location.hash.slice(1).split('/');
  const a=parts[0]||'home';
  const inPage=document.activeElement?.closest('main');
  const selectedMap=inPage&&document.activeElement?.closest('.bodymap');
  const oldSearch=inPage&&(document.getElementById('termFilter')||document.getElementById('diseaseFilter'));
  const keep=location.hash.startsWith('#home/')||location.hash.startsWith('#case/')||a==='compare';
  const focusLink=inPage&&keep&&document.activeElement.getAttribute('href')===location.hash;
  const linkGroup=focusLink&&document.activeElement.closest('[role=group]')?.getAttribute('aria-label');
  const select=inPage&&document.activeElement.tagName==='SELECT'?document.activeElement.id:null;
  if(modal.open)modal.close();
  document.getElementById('toggle').setAttribute('aria-expanded','false');
  document.getElementById('menu').classList.remove('open');
  main.className='wrap '+(a==='home'?'':'inner');
  main.innerHTML=pageContent(a,...parts.slice(1));
  const field=document.getElementById('diseaseFilter')||document.getElementById('termFilter');
  if(field&&oldSearch&&field.id===oldSearch.id&&(select||selectedMap))field.value=oldSearch.value;
  updateCards();updateTerms();
  const section=({directory:'diseases',entry:'diseases',boundaries:'diseases',boundary:'diseases',term:'library',exercise:'library',case:'labs',organ:'labs',mechanism:'labs',profile:'diseases',lesson:'course',sources:'library',downloads:'library',glossary:'library',about:'library'})[a]||a;
  for(const anchor of document.querySelectorAll('nav a'))anchor.setAttribute('aria-current',anchor.hash==='#'+section?'page':'false');
  document.title=(a==='home'?'':(main.querySelector('h1,h3')?.innerText||'Overview')+' · ')+'Autoimmune Disease Atlas · Benjamin Lewis';
  const next=selectedMap?document.querySelector('.bodymap [aria-current=true]'):select?document.getElementById(select):focusLink?[...main.querySelectorAll('a')].find(a=>a.getAttribute('href')===location.hash&&(!linkGroup||a.closest('[role=group]')?.getAttribute('aria-label')===linkGroup)):null;
  if(next)next.focus({preventScroll:true});
  else {window.scrollTo(0,0);main.focus({preventScroll:true})}
}
function openDialog(title,body){
  inside.innerHTML=`<h2 id="dialogtitle">${title}</h2>${body}`;
  if(!modal.open)modal.showModal();
  else modal.querySelector('button').focus();
  modal.scrollTop=0;
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]:not(svg a)');
  if(a?.hash==='#content'){e.preventDefault();main.focus();return}
  if(a?.hash.startsWith('#source-')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
    e.preventDefault();openDialog('Evidence',source(sourceIDs[+a.hash.slice(8)-1]));return
  }
  if(a&&modal.open)modal.close();
  if(a&&a.hash===location.hash)render();
  if(e.target.closest('#toggle')){
    const open=document.getElementById('menu').classList.toggle('open');
    document.getElementById('toggle').setAttribute('aria-expanded',String(open));
  }
});
main.addEventListener('change',e=>{
  if(e.target.closest('.select'))location.hash='compare/'+document.getElementById('First').value+'/'+document.getElementById('Second').value;
});
window.addEventListener('hashchange',render);
