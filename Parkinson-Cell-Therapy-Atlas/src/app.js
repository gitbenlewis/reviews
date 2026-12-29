const page = $('#page'), menu = $('#nav'), menuButton = $('#navButton');
const search = $('#search'), reference = $('#reference');
const searchItems = [];
function addResults(rows,kind,url,title) {
  for (const row of rows) {
    searchItems.push({kind,url:url(row),title:title(row),text:normalize(Object.values(row).flat(2).join(' ')+(kind==='Exercise'?' Python R Rust PyO3 Cargo Python + Rust':''))});
  }
}
function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
addResults(D.programs,'Program',p=>'program/'+p.id,p=>p.name+' · '+p.product);
addResults(D.studies,'Trial',s=>'trials/'+s.id,s=>s.registry+' · '+s.name);
addResults(D.glossary,'Definition',g=>'lesson/'+g.lesson,g=>g.term+' · '+g.definition);
addResults(D.lessons,'Lesson',l=>'lesson/'+l.id,l=>l.id+' · '+l.title);
addResults(D.exercises,'Exercise',l=>'lab/'+l.id,l=>l.id+' · '+l.title);
addResults(D.sources,'Source',s=>'source-'+s.number,s=>s.by+' · '+s.title);
addResults([{id:'kyoto',text:'Kyoto clinical case four seven six dopamine Japan approval motor PET'},{id:'diary',text:'ON time home diary trial comparison'}],'Case',c=>'case/'+c.id,c=>c.id==='kyoto'?'Four improved. Out of how many?':'What changed at home?');

function searchAtlas() {
  const query=normalize($('#query').value);
  const results=searchItems.filter(x=>query.split(' ').every(t=>x.text.includes(t)));
  results.sort((a,b)=>Number(normalize(b.title).includes(query))-Number(normalize(a.title).includes(query)));
  $('#matches').textContent=query?results.length+' matches':'Start with a program or trial';
  const list=query?results:results.slice(0,9);
  $('#results').innerHTML=list.map(x=>`<a href="#${x.url}"><small>${x.kind}</small>${esc(x.title)}</a>`).join('')||'Try a study name, a cell source or a shorter phrase.';
}
function showSearch() {
  $('#query').value='';
  searchAtlas();
  search.showModal();
  $('#query').focus();
}
function navigation(open=false) {
  menu.classList.toggle('shown',open);
  menuButton.setAttribute('aria-expanded',String(open));
}
let route='', fromArticle=false;
function closeRef() {
  if(fromArticle) history.back();
  else location.replace('#sources');
}

function view(area,id,extra) {
  const has=(object,key)=>Object.hasOwn(object,key);
  switch(area) {
    case 'home': return home();
    case 'lessons': return contents(id);
    case 'lesson': if(has(lessons,id)) return lesson(lessons[id],extra); break;
    case 'programs': return programCompare(has(programs,id)?id:null,has(programs,extra)?extra:null);
    case 'program': if(has(programs,id)) return profile(programs[id]); break;
    case 'trials': return trials(has(studies,id)?studies[id]:null);
    case 'case':
      if(id==='kyoto') return kyotoCase(extra);
      if(id==='diary') return diaryCase(extra);
      break;
    case 'labs': return exercises();
    case 'lab': if(has(labs,id)) return exercises(labs[id]); break;
    case 'sources': return bibliography();
    case 'glossary': return glossary();
    case 'downloads': return downloads();
    case 'about': return about();
  }
  return bar('Navigation','Page unavailable','This link does not match a section. Use Overview or search to find a topic.');
}
function render() {
  const next=location.hash.slice(1)||'home';
  navigation();
  if(search.open) search.close();
  const label=next.match(/^source-(\d+)$/);
  const s=label && D.sources[Number(label[1])-1];
  if (s) {
    fromArticle=Boolean(route);
    if(!route) {
      page.innerHTML=bibliography();
      route='sources';
    }
    reference.innerHTML=referenceView(s);
    if(!reference.open) reference.showModal();
    reference.scrollTop=0;
    return;
  }
  if(reference.open) reference.close();
  if(next===route) return;
  const [area,id,extra]=next.split('/');
  const sameCase=area==='case' && route.startsWith('case/'+id+'/');
  const sameCompare=area==='programs' && route.startsWith('programs');
  const oldY=window.scrollY;
  const selected=sameCompare?[...page.querySelectorAll('select')].indexOf(document.activeElement):-1;
  page.innerHTML=view(area,id,extra);
  const title=$('main h1')?.innerText.replace(/\s+/g,' ');
  document.title=title+' · Cell Therapy Atlas';
  const active=({lesson:'lessons',program:'programs',lab:'labs',case:'home'})[area]||area;
  for(const node of document.querySelectorAll('#mast a')) {
    if(node.hash==='#'+active) node.setAttribute('aria-current','page');
    else node.removeAttribute('aria-current');
  }
  route=next;
  const focus=sameCase?$('.tabs [aria-current]'):selected>=0?page.querySelectorAll('select')[selected]:page;
  (focus||page).focus({preventScroll:true});
  window.scrollTo(0,sameCase||sameCompare?oldY:0);
}

document.addEventListener('click',event=>{
  const target=event.target.closest('button,a');
  if(!menu.contains(event.target)&&!menuButton.contains(event.target)) navigation();
  if(!target) return;
  if(target.matches('.skip')) {event.preventDefault();page.focus();return;}
  if(target===menuButton) {navigation(!menu.classList.contains('shown'));return;}
  if(target.matches('[data-top]')) {page.focus();window.scrollTo(0,0);}
  if(target.matches('#searchButton,[data-search]')) showSearch();
  if(target.hasAttribute('data-close')) {if(reference.open) closeRef(); else search.close();}
  if(target.matches('a[href^="#"]')) {
    navigation();
    if(search.open) search.close();
    if(target.hash===location.hash) {
      event.preventDefault(); page.focus(); window.scrollTo(0,0);
    }
  }
  if(target.dataset.partButton) {
    const key=target.dataset.partButton;
    $('.plate').dataset.selected=key;
    for(const b of page.querySelectorAll('[data-part-button]')) b.setAttribute('aria-pressed',String(b===target));
    $('#circuit-caption').textContent=circuit[key][1];
  }
  if(target.dataset.count) {
    for(const b of page.querySelectorAll('[data-count]')) b.setAttribute('aria-pressed',String(b===target));
    $('#count-display').innerHTML=denominator(target.dataset.count);
  }
  if(target.dataset.visit) {
    for(const b of page.querySelectorAll('[data-visit]')) b.setAttribute('aria-pressed',String(b===target));
    $('#visit').innerHTML=visitReadout(measures[target.dataset.visit]);
  }
  if(target.dataset.lab || target.hasAttribute('data-reset')) {
    const l=labs[target.dataset.lab];
    for(const b of page.querySelectorAll('[data-answer]')) b.setAttribute('aria-pressed',String(b===target));
    const correct=l && l.correct===Number(target.dataset.answer);
    $('#feedback').innerHTML=!l?'':correct?'<b>Correct.</b> '+l.result:'<b>Try again.</b> '+l.reason;
    $('#solution').open=Boolean(correct);
  }
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.matches('[data-route]')) location.hash=el.value;
  if(el.id==='measure-filter') {
    const items=[...page.querySelectorAll('[data-measure]')];
    items.forEach(row=>row.hidden=Boolean(el.value && row.dataset.measure!==el.value));
    $('#measure-total').textContent=items.filter(row=>!row.hidden).length+' observations';
  }
  if(el.id==='type') {
    const items=[...page.querySelectorAll('[data-type]')];
    items.forEach(a=>a.hidden=Boolean(el.value && el.value!==a.dataset.type));
    $('#found').textContent=items.filter(a=>!a.hidden).length+' sources';
  }
});
$('#query').addEventListener('input',searchAtlas);
reference.addEventListener('cancel',event=>{ event.preventDefault(); closeRef(); });
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && menu.classList.contains('shown')) {navigation();menuButton.focus();}
  if(event.key==='/' && !event.ctrlKey && !event.metaKey && !reference.open && !search.open && !event.target.matches('input,select,textarea')) {
    event.preventDefault(); showSearch();
  }
});
window.addEventListener('hashchange',render);
render();
