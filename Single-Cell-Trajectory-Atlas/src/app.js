const views={pancreas,velocity,fates,marrow,erythroid,transport,clones,cycle};
const viewIndex={home,cases:caseIndex,lessons,tools:toolsPage,labs,sources:()=>sources(),downloads};
function render(update=false){
 const focused=document.activeElement, oldY=scrollY;
 const wasOpen=update?$$('main details[open] summary').map(el=>el.textContent):[];
 const focusKey=focused?.dataset?.key,focusVal=focused?.dataset?.val,focusId=focused?.id;
 const [p,query='']=location.hash.slice(1).split('?');
 route=p||'home';params=new URLSearchParams(query);plots=[];
 const [group,id]=route.split('/');
 let content,active=group;
 if(group==='case'&&Object.hasOwn(views,id)){content=views[id]();active='cases';}
 else if(group==='lesson'){content=lesson(id);active='lessons';}
 else if(group==='lab'){content=lab(id);active='labs';}
 else if(/^source-\d+$/.test(group)){content=sources(Number(group.slice(7)));active='sources';}
 else if(Object.hasOwn(viewIndex,route))content=viewIndex[route]();
 else{content=home();active=route='home';}
 main.innerHTML=content;
 $$('#nav a,.utilities a').forEach(el=>{if(el.hash==='#'+active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 document.title=(route==='home'?'Single-cell trajectory analysis':$('h1').textContent)+' · Trajectory Atlas';
 for(const el of $$('main details'))if(wasOpen.includes(el.querySelector('summary').textContent))el.open=true;
 drawAll();
 if(update){
   const target=focusId?document.getElementById(focusId):focusKey?$$('main [data-key]').find(b=>b.dataset.key===focusKey&&b.dataset.val===focusVal):null;
   if(target)target.focus({preventScroll:true});
   window.scrollTo(0,oldY);
 }else{
   menu(false);main.focus({preventScroll:true});window.scrollTo(0,0);
 }
}
function menu(expanded){
 $('#nav').classList.toggle('open',expanded);$('#menubtn').setAttribute('aria-expanded',String(expanded));
}
const searchItems=[
 ...D.cases.map(c=>['Investigation',c.name,'case/'+c.id,[c.tag,c.intro,c.study].join(' ')]),
 ...D.lessons.map(l=>['Lesson '+l.id,l.title,'lesson/'+l.id,[l.idea,l.detail,l.task].join(' ')]),
 ...D.tools.map(t=>['Method',t.name,'lesson/'+t.lesson,t.output+' '+t.tip]),
 ...D.labs.map(l=>['Exercise '+l.id,l.title,'lab/'+l.id,l.prompt+' Python R Rust PyO3 Cargo Python + Rust']),
 ...D.genes.map(g=>['Gene',g.name,'case/velocity?gene='+g.name,'pancreas phase portrait velocity']),
 ...D.sources.map(s=>['Source '+s.id,s.title,'source-'+s.id,s.note]),
 ['Download','Guide, data, code and exercises','downloads','PDF ZIP HTML Python R Rust PyO3 Python + Rust']
];
const searchDialog=$('#find'),searchField=$('#search');
function searchResults(){
 const term=searchField.value.trim().toLowerCase();
 let hits=searchItems.filter(row=>row.join(' ').toLowerCase().includes(term));
 if(term)hits.sort((a,b)=>Number(b[1].toLowerCase().includes(term))-Number(a[1].toLowerCase().includes(term)));
 $('#hits').innerHTML=hits.slice(0,36).map(([label,title,href])=>`<a href="#${href}"><small>${label}</small>${esc(title)}</a>`).join('')||'<p class="small">No match. Try a gene name, an analysis tool or a lesson number.</p>';
}
function openSearch(){menu(false);searchField.value='';searchResults();searchDialog.showModal();searchField.focus();}
function saveFile(file,blob){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function saveReader(){
 const doc=document.documentElement.cloneNode(true);
 doc.querySelector('main').innerHTML='<noscript>Please enable JavaScript to use this offline reader.</noscript>';
 doc.querySelector('nav').classList.remove('open');
 doc.querySelector('#hits').innerHTML='';doc.querySelector('dialog').removeAttribute('open');
 saveFile('Single-Cell-Trajectory-Atlas.html',new Blob(['<!doctype html>\n',doc.outerHTML],{type:'text/html;charset=utf-8'}));
}
searchField.addEventListener('input',searchResults);
document.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(a){
   if(a.classList.contains('skip')){e.preventDefault();main.focus();return;}
   if(a.closest('#find'))searchDialog.close();
   if(a.closest('#nav,.brand'))menu(false);
   if(a.hash===location.hash&&a.getAttribute('href')?.startsWith('#')){e.preventDefault();render();}
   return;
 }
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.key){setParam(b.dataset.key,b.dataset.val);return;}
 if(b.dataset.download!=null){
   const d=D.downloads[Number(b.dataset.download)];
   saveFile(d.file,new Blob([Uint8Array.from(atob(d.data),x=>x.charCodeAt(0))],{type:d.mime}));return;
 }
 switch(b.dataset.act){
   case 'search':openSearch();break;
   case 'reader':saveReader();break;
   case 'close':searchDialog.close();break;
   case 'menu':menu(!$('#nav').classList.contains('open'));break;
   case 'reset':if(params.size)location.hash=route;else render();break;
   case 'reveal':setParam('answer',D.labs.find(l=>route==='lab/'+l.id).correct);break;
   case 'back':if(visited)history.back();else location.hash='sources';break;
 }
});
document.addEventListener('change',e=>{
 const field=e.target;if(!field.dataset.set)return;
 if(field.type==='number'&&(!field.value||!field.checkValidity())){field.reportValidity();return;}
 setParam(field.dataset.set,field.type==='checkbox'?Number(field.checked):field.value);
});
document.addEventListener('input',e=>{if(e.target.id==='cut')$('#cutshow').value=num(e.target.value/100);});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!searchDialog.open){
  if($('#nav').classList.contains('open')){menu(false);$('#menubtn').focus();}
  else if(route.startsWith('source-')){if(visited)history.back();else location.hash='sources';}
 }
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/input|select|textarea/i.test(e.target.tagName)){e.preventDefault();openSearch();}
 if(e.key==='Enter'&&e.target===searchField)$('#hits a')?.click();
 if(e.key==='Enter'&&e.target.type==='number')e.target.blur();
});
let resizeTimer,visited=false;
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawAll,110);});
addEventListener('hashchange',()=>{visited=true;render();});
render();
