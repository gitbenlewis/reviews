const brand=`<svg viewBox="0 0 36 38" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="2.6"><path d="M6 4C6 19 29 17 29 34M29 4C29 19 6 17 6 34" stroke="#81e0c8"/><path d="M9 8H26M13 14H22M13 24H22M9 30H26" stroke="#f4fbfc"/></g></svg>`;
function sidebar(){
  return `<a class="brand" href="#home">${brand}<div><b>CDISC</b><small>Masterclass</small></div></a>
   <nav class="nav-scroll" aria-label="Primary">${sectionList.map(([label,items],i)=>
    (i?`<div class="nav-title">${label}</div>`:'')+items.map(([k,t,ico])=>`<a class="navlink${k===page?' active':''}" href="#${k}" ${k===page?'aria-current="page"':''}>${icon(ico)}${t}${k==='course'?'<span class="count">'+state.done.length+'/15</span>':''}</a>`).join('')).join('')}</nav>
    <div class="navfoot">${spread('Course progress<b>'+Math.round(100*state.done.length/15)+'%</b>')}${meter(state.done.length,15)}</div>`;
}
function toggleNav(){
  if(matchMedia('(max-width:1000px)').matches) {
    document.body.classList.toggle('nav-open');
    if(document.body.classList.contains('nav-open'))$('sidebar').querySelector('.active')?.focus();
  } else {
    state.collapsed=!state.collapsed;document.body.classList.toggle('collapsed',state.collapsed);save();
  }
}
function searchResults(q){
  q=q.trim().toLowerCase();
  if(!q)return row(['ADSL','FLT3','CNSR','Baseline','Validation'].map(t=>btn(t,()=>{$('globalInput').value=t;$('searchResults').innerHTML=searchResults(t);},'pill')).join(''));
  const matches=[];
  const add=(name,category,fn,body='')=>{
    const t=name.toLowerCase(),txt=String(body).toLowerCase();
    const score=t===q?0:t.startsWith(q)?1:t.includes(q)?2:txt.includes(q)?3:4;
    if(score<4)matches.push({name,category,fn,score});
  };
  Object.entries(pages).forEach(([k,p])=>add(p.title,p.group,()=>go(k)));
  add('Rust and Python + Rust examples','Programming',()=>go('code'),'PyO3 maturin cargo Python R SAS');
  add('Day 118 · tied event and censor','Programming',()=>go('code/operations'),'Rust Python + Rust log-rank Cox Breslow');
  add('Day 29 · neutrophil change','Field guide',()=>go('code/day29'),'Rust Python + Rust ADLB');
  for(const m of modules){
    add(m.title,'Module '+m.id,()=>go('course/'+m.id),m.summary+' Python + Rust PyO3 lesson_'+zero(m.id));
    m.sections.forEach((s,i)=>add(s.title,'Lesson '+m.id,()=>{go('course/'+m.id);setTimeout(()=>$('lessonSec'+i)?.scrollIntoView(),80);},s.body.join(' ')));
  }
  for(const d of domains)add(d.id+' · '+d.title,'SDTM',()=>go('atlas/'+d.id),d.purpose);
  for(const k of Object.keys(M.tables))add(k+' · '+tableName(k),'Dataset',()=>jumpTable(k),k);
  for(const [k,[,label]] of Object.entries(guideFields)){
    const t=fieldTables(k)[0];
    if(t)add(k+' · '+label,'Column for 001',()=>go('columns/'+t+'/'+k),label);
    else add(k+' · '+label,'Atlas field',()=>variable(domains.find(d=>Object.hasOwn(d.vars,k)).id,k,true));
  }
  for(const [term,def] of glossary)add(term,'Glossary',()=>termModal(term),def);
  for(const a of M.adam.ADSL)add(a.USUBJID,'Patient',()=>setPerson(a.USUBJID));
  bank.forEach((v,i)=>add(v[1],'Interview',()=>go(interviewRoute(i)),v[2]+(v[6]?' Python + Rust PyO3 exercise_'+zero(v[8].exercise):'')));
  for(const [key,r] of sourceItems)add(r[0],'Source',()=>dialog('Source',refs([key])+'<p>'+h(r[2])+'</p>'),r[2]);
  return `<p class="small muted">${matches.length} matches${matches.length>60?' · first 60 shown':''}</p>`+matches.sort((a,b)=>a.score-b.score).slice(0,60).map(x=>`<div class="list-item">${tag(x.category)}${btn(h(x.name),x.fn,'link')}</div>`).join('');
}
function searchDialog(){
  dialog('Search the masterclass',()=>`<input type="search" id="globalInput" aria-label="Search the masterclass" placeholder="Find a module, variable, patient or question…" data-input="${bind(el=>$('searchResults').innerHTML=searchResults(el.value))}"><div id="searchResults">${searchResults('')}</div>`,()=>$('globalInput').focus(),false);
}
function toolbar(){
  const starred=state.bookmarks.includes(route);
  return ib('menu','Toggle navigation',toggleNav)+
    `<div class="crumb">${link(arg?pages[page].title:pages[page].group,arg?page:({Learn:'home',Workbench:'datasets',Practice:'quiz',Reference:'sheets'})[pages[page].group],'inline-link')}${icon('right')}<b>${h(arg&&routeTitle(route).startsWith(pages[page].title+' · ')?(tableName(arg)!==arg?arg+' · '+tableName(arg):arg):routeTitle(route))}</b></div><span class="grow"></span>`+
    btn(icon('search')+'<span>Search course</span> <kbd>/</kbd>',searchDialog,'search-open','Search course')+
    ib('bookmark',starred?'Remove bookmark':'Bookmark page',()=>{changeIn(state.bookmarks,route);save();render();toast(starred?'Bookmark removed.':'Bookmark saved.');},starred)+
    ib('note','Personal notes',()=>noteDialog(),!!state.notes[route])+
    ib(state.theme==='dark'?'sun':'moon',state.theme==='dark'?'Light mode':'Dark mode',()=>{
      state.theme=state.theme==='dark'?'light':'dark';save();document.documentElement.dataset.theme=state.theme;$('top').innerHTML=toolbar();
    });
}
function render(top=false){
  closeDlg();
  const rail=$('sidebar').querySelector('nav')?.scrollTop||0;
  const oldY=window.scrollY;
  const focusId=document.activeElement?.id;
  actions.clear();
  route=routeNow();[page,arg,sub]=route.split('/');
  if(page!=='home'){state.last=route;save();}
  document.title=routeTitle(route)+' · CDISC Masterclass';
  document.documentElement.dataset.theme=state.theme;
  document.body.classList.toggle('collapsed',state.collapsed);
  document.body.classList.remove('nav-open');
  $('sidebar').innerHTML=sidebar();
  const nav=$('sidebar').querySelector('nav');nav.scrollTop=rail;
  const active=nav.querySelector('.active');
  if(active&&nav.clientHeight){
    const item=active.getBoundingClientRect(),railBox=nav.getBoundingClientRect();
    if(item.top<railBox.top)nav.scrollTop+=item.top-railBox.top-8;
    if(item.bottom>railBox.bottom)nav.scrollTop+=item.bottom-railBox.bottom+8;
  }
  $('top').innerHTML=toolbar();
  const content=pageMap[page]();
  $('main').innerHTML=(!canSave?hint('Browser storage is unavailable. Progress is held in memory. Export a copy from Overview before closing.','src'):'')+content;
  $('footer').innerHTML=`<span>${btn('Synthetic data',openDataStory,'link')} · LUMEN-301 · Educational excerpts</span>`+row(link('Sources','sources','inline-link')+btn('Practice ZIP',practiceFile,'link')+btn('Back to top',()=>window.scrollTo(0,0),'link'));
  if(top){window.scrollTo(0,0);$('main').focus({preventScroll:true});}
  else{if(focusId&&$(focusId))$(focusId).focus({preventScroll:true});window.scrollTo(0,oldY);}
}
document.addEventListener('click',e=>{
  const command=e.target.closest('[data-run]');
  if(command){actions.get(+command.dataset.run)?.(command,e);return;}
  const anchor=e.target.closest('a[href^="#"]');
  if(anchor&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
    e.preventDefault();
    const r=anchor.getAttribute('href').slice(1);
    if(r==='main'){$('main').focus();return;}
    go(r);
  }
});
for(const event of ['input','change'])document.addEventListener(event,e=>{const id=e.target.dataset[event];if(id)actions.get(+id)?.(e.target,e);});
$('dialog').addEventListener('cancel',e=>{e.preventDefault();closeDlg();});
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){const r=$('dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDlg();}});
$('veil').addEventListener('click',toggleNav);
document.addEventListener('keydown',e=>{
  const field=['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName);
  if(!field&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key==='/'&&!$('dialog').open){e.preventDefault();searchDialog();}
  if(e.key==='Escape'&&!$('dialog').open)document.body.classList.remove('nav-open');
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-run]')){e.preventDefault();actions.get(+e.target.dataset.run)?.();}
  if(e.key==='Enter'&&e.target.id==='globalInput')$('searchResults').querySelector('button')?.click();
});
window.addEventListener('hashchange',()=>render(true));
render(true);
