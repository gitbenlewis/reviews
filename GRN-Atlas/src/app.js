let returnTo=null,sourceBase=null;
const menu=document.getElementById('sections');
function closeMenu(){
 menu.classList.remove('open');
 document.getElementById('toggle').setAttribute('aria-expanded','false');
}
function showDialog(content){
 if(!drawer.open) {
  returnTo=document.activeElement;
  document.getElementById('drawer-content').innerHTML=content;
  drawer.showModal();
 } else document.getElementById('drawer-content').innerHTML=content;
 drawer.scrollTop=0;
 (drawer.querySelector('input')||drawer.querySelector('button')).focus({preventScroll:true});
}
function closeDialog(restore=true){
 if(!drawer.open)return;
 drawer.close();
 if(restore&&returnTo?.isConnected)returnTo.focus({preventScroll:true});
 returnTo=null;
}
function openSearch(){
 closeMenu();
 showDialog(`<div class="between"><h2 id="dialog-title">Search atlas</h2><button data-action="close" class="chip">Close ×</button></div><input type="search" id="searchText" aria-label="Search" placeholder="Try Gata1, pseudobulk or a paper"><div id="results">${searchResults('')}</div>`);
}
function dismiss(){
 if(sourceBase!==null){
  if(history.state?.drawer)history.back();
  else location.hash='sources';
 }else closeDialog();
}
function pageContent(name,id,part){
 switch(name){
 case 'home':return home();
 case 'cases':return casesPage();
 case 'lessons':return lessonsPage(id);
 case 'lesson':return lessonPage(id);
 case 'case':
  switch(id){
  case 'celloracle':return oraclePage(part);
  case 'globin':return globinPage(part);
  case 'p53':return pulsePage(part);
  case 'bulk':return bulkPage(part);
  case 'paired':return pairedPage(part);
  case 'benchmark':return benchmarkPage();
  }
  break;
 case 'tools':return toolsPage();
 case 'tool':return toolPage(id);
 case 'labs':return labsPage();
 case 'lab':return labPage(id);
 case 'sources':return sourcesPage();
 case 'glossary':case 'term':return glossaryPage(id);
 case 'downloads':return downloads();
 case 'about':return aboutPage();
 }
 return missing();
}
function render(keep=false){
 const rawHash=location.hash.slice(1)||'home';
 const source=/^source-(\d+)$/.exec(rawHash);
 if(source&&D.sources[Number(source[1])-1]){
   if(!main.querySelector('h1')) main.innerHTML='<div class="wrap page">'+sourcesPage()+'</div>';
   sourceBase=history.state?.base||'sources';
   showDialog(sourceDetail(Number(source[1])));
   return;
 }
 const restored=sourceBase===rawHash&&drawer.open;
 sourceBase=null;
 closeDialog(restored);
 if(restored)return;
 if(rawHash==='reading'){main.focus();return;}
 closeMenu();
 const [name,id,part]=rawHash.split('/');
 const active={lesson:'lessons',case:id==='celloracle'?'case/celloracle':'cases',lab:'labs',term:'sources',about:'sources',glossary:'sources',tool:'tools'}[name]||name;
 document.querySelectorAll('.mast a:not(.brand)').forEach(a=>{
    if(a.hash==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 const y=window.scrollY;
 const saved=keep?[...main.querySelectorAll('details')].map(x=>x.open):[];
 const body=pageContent(name,id,part);
 main.innerHTML=name==='home'?body:`<div class="wrap page">${body}</div>`;
 document.title=(main.querySelector('h1')?.innerText||'Gene regulatory networks').replace(/\n/g,' ')+' · GRN Atlas';
 if(keep){
   main.querySelectorAll('details').forEach((x,i)=>{if(i<saved.length)x.open=saved[i];});
   window.scrollTo(0,y);
 }else{
   window.scrollTo(0,0);
   main.focus({preventScroll:true});
 }
}
function change(control){
 const key=control.dataset.key;
 const v=control.dataset.val??control.value;
 if(!Object.hasOwn(ui,key))return;
 ui[key]=v;
 if(key==='hero')ui.cluster=v;
 if(key==='cluster'||key==='hero')ui.fitCluster=v;
 if(key==='cluster'&&coGroup(v).context)ui.hero=v;
 if(key==='factor'||key==='cluster'||key==='edgeLimit')ui.chosen='';
 if(key==='core'&&ui.partner===v)ui.partner=v==='ISG15'?'IFIT1':'ISG15';
 if(key==='viewGene'&&ui.viewGene2===v)ui.viewGene2=v==='MDM2'?'CDKN1A':'MDM2';
 if(key==='group'||key==='gene')ui.other='';
 const el=control.closest('.scroll');
 const offset=el?.scrollTop;
 const which=control.tagName.toLowerCase();
 render(true);
 const next=Array.from(main.querySelectorAll('[data-key]')).find(e=>e.dataset.key===key&&e.tagName.toLowerCase()===which&&(which==='select'||e.dataset.val===v));
 if(next?.closest('.scroll')&&offset)next.closest('.scroll').scrollTop=offset;
 if(which!=='g')next?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const anchor=e.target.closest('a');
 if(anchor){
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||anchor.target==='_blank')return;
   closeMenu();
   if(anchor.hash==='#reading'){e.preventDefault();main.focus();return;}
   if(/^#source-\d+$/.test(anchor.hash)){
     e.preventDefault();
     const base=sourceBase||location.hash.slice(1)||'home';
     if(sourceBase!==null&&history.state?.drawer)history.replaceState({drawer:true,base},'',anchor.hash);
     else history.pushState({drawer:true,base},'',anchor.hash);
     render();return;
   }
   if(anchor.hash===location.hash){e.preventDefault();render();}
   return;
 }
 const ctl=e.target.closest('button,[data-key]');
 if(!ctl){if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)dismiss();return;}
 if(ctl.tagName==='SELECT')return;
 const data=ctl.dataset;
 if('key' in data){ change(ctl);return; }
 if('download' in data){download(Number(data.download));return;}
 if('choice' in data){
   const box=ctl.closest('[data-quiz]'),chosen=Number(data.choice),correct=Number(box.dataset.correct);
   answers.set(box.dataset.quiz,chosen);
   box.querySelectorAll('[data-choice]').forEach(el=>{
     el.setAttribute('aria-pressed',String(el===ctl));
     el.toggleAttribute('data-incorrect',el===ctl&&chosen!==correct);
   });
   const output=box.querySelector('.answer');
   output.classList.toggle('error',chosen!==correct);
   output.textContent=(chosen===correct?'Correct. ':'Try again. ')+output.dataset.feedback;
   return;
 }
 switch(data.action){
 case 'search': openSearch();break;
 case 'menu':
   ctl.setAttribute('aria-expanded',String(menu.classList.toggle('open')));break;
 case 'close':dismiss();break;
 case 'example':
   Object.assign(ui,{factor:'Cebpa',cluster:'GMP_0',edgeLimit:'all',chosen:'Hp'});
   render(true);document.getElementById('co-inspect')?.scrollIntoView({block:'center'});break;
 case 'reset-tools':
   Object.assign(ui,{task:'all',modality:'all',language:'all',design:'all',prior:'all',budget:'all',filter:''});
   render(true);document.querySelector('[data-action="reset-tools"]')?.focus({preventScroll:true});break;
 }
});
document.addEventListener('change',e=>{if(e.target.matches('select[data-key]'))change(e.target);});
document.addEventListener('input',e=>{
 const field=e.target;
 if(field.id==='searchText')document.getElementById('results').innerHTML=searchResults(field.value);
 if(field.dataset.filter){
   const k=field.dataset.filter;ui[k]=field.value;
   if(k==='libraryFilter')document.getElementById('library-list').innerHTML=sourcesList();
   if(k==='glossary')document.getElementById('glossary-list').innerHTML=glossaryList(field.value);
   if(k==='filter')document.getElementById('methods-list').innerHTML=methodResults();
 }
});
drawer.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.classList.contains('open')){closeMenu();document.getElementById('toggle').focus();}
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!drawer.open&&!e.target.closest('select,input,textarea')){e.preventDefault();openSearch();}
});
window.addEventListener('hashchange',()=>render());
if('scrollRestoration' in history)history.scrollRestoration='manual';
render();
