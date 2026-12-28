const current=()=>location.hash.slice(1)||'home';
function sourceList(){
  return intro('Evidence','Sources and scope','Selected evidence reviewed 28 December 2026. Follow the numbered notes to a specific table or passage. External links require a connection.')+
    `<details class="register"><summary>What does this review cover?</summary><p>This adult-focused review covers primary epithelial cancers of major and minor salivary glands in the head and neck. The selected international evidence includes mixed populations and dated US regulatory decisions. We distinguish study findings, sponsor forecasts and fictional teaching cases. This is a selective educational review. Clinical decisions require current guidance and an individual assessment.</p><p>Examples use aggregate results. The source notes flag corrections, differences between reports and limits on what was available. The tables and bibliography are included in the evidence download.</p>${anchor('downloads','Download the evidence')}</details>${filterBox('Find a study, identifier or author')}<div class="cards" id="records">${D.sources.map(sourceCard).join('')}</div>`;
}
function missing(){return intro('Navigation','This section is unavailable')+anchor('home','Back to overview')}
function page(path){
  const [name,id,state]=path.split('/');
  if(/^source-\d+$/.test(name)){
    const index=Number(name.slice(7))-1, s=D.sources[index];
    return s?intro('Reference '+(index+1),'Evidence note','','sources','Sources')+sourceCard(s):missing();
  }
  switch(name){
    case 'home':return home(id);
    case 'hras':return hras(id,state);
    case 'chapter':return chapter(id,state);
    case 'studies':return studyList(id,state);
    case 'actions':return actionList();
    case 'glossary':return terms(id);
    case 'assays':return assays(id);
    case 'chapters':return chapterList();
    case 'types':return types(id,state);
    case 'glands':return glands(id);
    case 'labs':return exercise(id,state);
    case 'cases':return cases(id,state);
    case 'sources':return sourceList();
    case 'downloads':return downloads();
    default: return intro('Navigation','Choose another section')+anchor('home','Back to overview');
  }
}
function render(){
  const path=current();
  const [name,id]=path.split('/');
  const oldView=view.dataset.route||'';
  const stay=oldView && oldView.split('/')[0]===name && (['home','hras','types','studies','glands','assays'].includes(name)||(name!=='cases'&&oldView.split('/')[1]===id));
  const y=scrollY, focusID=document.activeElement?.id;
  const clicked=document.activeElement?.getAttribute('href');
  const restoreFilter=stay&&document.getElementById('filter')?.value;
  const previous=stay?[...view.querySelectorAll('[data-answer][aria-pressed=true]')].map(el=>[el.closest('.question').dataset.question,el.dataset.answer]):[];
  if(overlay.open)overlay.close();
  view.innerHTML=`<div class="frame ${name==='home'?'landing':'page'}">${page(path)}</div>`;
  view.dataset.route=path;
  if(restoreFilter&&document.getElementById('filter')){
    document.getElementById('filter').value=restoreFilter;filterRecords();
  }
  for(const [qid,choice] of previous){
    const el=view.querySelector(`[data-question="${qid}"] [data-answer="${choice}"]`);
    if(el)answer(el);
  }
  document.title=view.querySelector('h1').innerText.replace(/\s+/g,' ')+' · SGC Atlas';
  document.querySelectorAll('nav a').forEach(a=>{
    const section=name==='chapter'?(id?.startsWith('H')?'hras':'chapters'):name;
    if(a.hash==='#'+section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  if(stay){
    scrollTo(0,y);
    if(focusID)view.querySelector("#"+CSS.escape(focusID))?.focus({preventScroll:true});
    if(clicked==='#'+path)view.querySelector('a[href="'+CSS.escape(clicked)+'"]')?.focus({preventScroll:true});
  }else{
    scrollTo(0,0);
    if(oldView)view.focus({preventScroll:true});
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a');
  if(!el)return;
  if(el.hasAttribute('data-restart')&&el.hash===location.hash){e.preventDefault();render()}
  else if(el.id==='search')search();
  else if(el.id==='menu')sectionMenu();
  else if(el.hasAttribute('data-clear')){
    document.getElementById('filter').value='';filterRecords();document.getElementById('filter').focus();
  }else if(el.dataset.answer)answer(el);
  else if(el.hasAttribute('data-close'))overlay.close();
  else if(el.dataset.cite){e.preventDefault();sourceDialog(el.dataset.cite)}
  else if(el.dataset.download)download(el.dataset.download);
  else if(el.hasAttribute('data-print'))window.print();
  else if(el.getAttribute('href')==='#view'){e.preventDefault();view.focus()}
  else if(el.getAttribute('href')?.startsWith('#')&&overlay.open)overlay.close();
});
document.addEventListener('input',e=>{
  if(e.target.id==='filter')filterRecords();
  if(e.target.id==='query')searchResults();
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!overlay.open&&!e.target.closest('input,select,textarea')){
    e.preventDefault();search();
  }else if(e.target.id==='query'&&e.key==='Enter'){
    e.preventDefault();document.querySelector('#matches a')?.click();
  }
});
document.addEventListener('change',e=>{
  if(e.target.hasAttribute('data-contrast')){
    e.target.closest('details').querySelectorAll('p').forEach((p,i)=>p.hidden=i!==Number(e.target.dataset.contrast));
  }
  const panel=e.target.closest('[data-pair]');
  if(panel){
    const s=[...panel.querySelectorAll('select')],values=s.map(o=>o.value);
    if(values[0]===values[1])values[1-s.indexOf(e.target)]=e.target.querySelector('option[selected]').value;
    location.hash=[panel.dataset.pair,...values].join('/');
  }
});
overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.close()});
window.addEventListener('hashchange',render);
history.scrollRestoration='manual';
render();
