function unknown(){
  return `${lead('Link unavailable','That page is outside this atlas','Search the atlas or return to the overview.')}
    <div class="row">${go('start','Overview','primary')}${go('search','Search the atlas')}</div>`;
}
function pageFor(hash){
  const [type,id,track]=hash.split('/');
  const n=Number(id);
  if((type==='lessons'||type==='progress')&&(!id||Object.hasOwn(paths,id))&&!track){
    if(id)pathName=id;
    return lead('Linear algebra','Topics','Foundations, machine learning and bioinformatics share the same notation and examples. Each topic links to a calculation and its implementation.')+
      pathControls()+filterBox('lessons','Filter topics','Topic, matrix or technique');
  }
  if(type==='lesson'&&/^\d{1,2}$/.test(id)&&lessons[n-1]&&(!track||Object.hasOwn(paths,track))){
    pathName=track||'all';
    if(!paths[pathName][1].includes(partFor(lessons[n-1]).part))pathName='all';
    return lessonPage(lessons[n-1]);
  }
  if(type==='lab'&&/^\d{1,2}$/.test(id)&&D.labs[n-1]&&!track)return labPage(n);
  if(type==='exercise'&&/^\d{1,2}$/.test(id)&&D.exercises[n-1]&&!track)return exercisePage(D.exercises[n-1]);
  if(/^source-\d+$/.test(hash))return sourcesPage(Number(hash.slice(7)));
  switch(hash){
    case 'start':return home();
    case 'replay':return replay();
    case 'labs':return lead('Interactive analyses','Matrices in practice','Each analysis connects a change in the inputs to its effect on a calculation. Reset restores the original values.')+filterBox('labs','Find an analysis','For example, rank or projection');
    case 'cases':return casesPage();
    case 'wine':return winePage();
    case 'airway':return airwayPage();
    case 'offline':return offlinePage();
    case 'reference':return lead('Symbols, tasks and symptoms','Reference','A letter can play different roles. Check the object and its shape in the current problem.')+
      `<div class="row">${go('sources','Numbered references →')}${go('cases','Compare methods →')}</div>`+
      filterBox('reference','Find a symbol or problem','Try singular fit, PCA, memory or Xᵀ');
    case 'search':return lead('Chapter search','Find a calculation','Search topics, calculations, code, cases and sources.')+
      filterBox('search','Search the entire atlas','Topic, operation or dataset');
    case 'sources':return sourcesPage();
    default:return unknown();
  }
}
function route(){
  const hash=location.hash.slice(1)||'start';
  if(hash==='reader'){reader.focus();return;}
  activeLab=0;
  if(history.state?.filter){
    const {key,value}=history.state.filter;
    if(Object.hasOwn(filters,key))filters[key]=value;
  }
  current=hash;
  reader.innerHTML=pageFor(hash);
  if(activeLab)updateLab();
  const path=hash.split('/')[0];
  const key=({lesson:'lessons',progress:'lessons',lab:'labs',wine:'cases',airway:'cases',exercise:'offline',sources:'reference'})[path]||
    (path.startsWith('source-')?'reference':path);
  for(const a of $$('header a')) {
    if(a.hash==='#'+key&&!a.classList.contains('brand'))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=(hash==='start'?D.title:$('h1').innerText+' · Linear Algebra')+' · Benjamin Lewis';
  const target=hash==='search'?$('#query'):$('h1');
  target.tabIndex=hash==='search'?0:-1;
  target.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function refreshOpening(key){
  const open=$('#opening details').open;
  $('#opening').innerHTML=openingView();
  $('#opening details').open=open;
  $(key).focus({preventScroll:true});
}
function refilter(el){
  const key=el.dataset.filter;
  filters[key]=el.value;
  history.replaceState({...history.state,filter:{key,value:el.value}},'');
  $('#matches').innerHTML=matches(key);
  const n=$$('#matches .lesson-list li, #matches .hit, #matches .card, #matches .ref, #matches .source').length;
  $('#filter-count').textContent=el.value.trim()?`${n} match${n===1?'':'es'}`:'';
}
function changeControl(el){
  const c=specs[activeLab].find(c=>c.key===el.dataset.key);
  state[c.key]=c.box?el.checked:c.items?c.items.find(([v])=>String(v)===el.value)[0]:Number(el.value);
  updateLab();
}
document.addEventListener('input',event=>{
  const t=event.target;
  if(t.hasAttribute('data-filter'))refilter(t);
  if(t.matches('input[type=range][data-key]'))changeControl(t);
});
document.addEventListener('change',event=>{
  const t=event.target;
  if(t.hasAttribute('data-key')&&t.type!=='range')changeControl(t);
  if(t.id==='wine-rank')$('#validation-result').innerHTML=validationSummary(Number(t.value));
  if(t.id==='gene')$('#pairs').innerHTML=pairView(Number(t.value));
  if(t.id==='fit-set'||t.id==='mirror-axis')$('#map').innerHTML=airwayScores($('#fit-set').value,$('#mirror-axis').checked);
  if(t.id==='wine-id')$('#wine-row').innerHTML=wineRow(Number(t.value));
});
document.addEventListener('click',event=>{
  const t=event.target.closest('button,a,[data-sample]');
  if(!t)return;
  const d=t.dataset;
  if(t.matches('.skip')){event.preventDefault();reader.focus();return;}
  if(d.file)saveDownload(t);
  if('back' in d){if(history.state?.within)history.back();else location.hash='sources';}
  if(t.hash&&t.hash.startsWith('#source-')&&t.origin===location.origin){
    event.preventDefault();
    history.pushState({within:true},'',t.hash);
    route();
  }
  if('resetLab' in d){state=specDefaults(activeLab);updateLab();}
  if(d.preset){
    if(d.preset==='collapse')Object.assign(state,{ax:2,ay:1,bx:4,by:2});
    else{state.bx=-state.bx;state.by=-state.by;}
    updateLab();
  }
  if('mirror' in d){
    openingFlip=openingFlip==='pair'?'none':'pair';
    refreshOpening('[data-mirror]');
  }
  if('trace' in d||'sample' in d){
    const i=Number(d.trace??d.sample);
    if(activeLab===10){state.sample=i;updateLab();}
    else{openingSample=i;refreshOpening(`[data-trace="${i}"]`);}
  }
  if('clear' in d||'keyword' in d){const el=$('#query');el.value=d.keyword||'';refilter(el);el.focus();}
});
let dragging=null;
document.addEventListener('pointerdown',event=>{
  const h=event.target.closest('[data-handle]');
  if(!h)return;
  dragging={key:h.dataset.handle,pointer:event.pointerId};
  $('#lab-result').setPointerCapture(event.pointerId);
  event.preventDefault();
});
document.addEventListener('pointermove',event=>{
  if(!dragging||event.pointerId!==dragging.pointer||activeLab!==5)return;
  const svg=$('.drag-plane');
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const snap=x=>Math.min(4,Math.max(-4,Math.round(x*2)/2));
  state[dragging.key+'x']=snap((p.x-200)/31);
  state[dragging.key+'y']=snap((160-p.y)/31);
  updateLab();
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(type,event=>{if(dragging?.pointer===event.pointerId)dragging=null;});
}
window.addEventListener('hashchange',route);
route();
