function unknown(){
  return `${lead('Link unavailable','That page is outside this atlas','Check the lesson or lab number, or look for the topic in the atlas index.')}
    <div class="row">${go('start','Opening puzzle','primary')}${go('search','Search the atlas')}</div>`;
}
function pageFor(hash){
  const [type,id,track]=hash.split('/');
  const n=Number(id);
  if(type==='lessons'&&(!id||Object.hasOwn(paths,id))&&!track){
    if(id)pathName=id;
    return lead('Ten parts · two checks per lesson','Lessons','Select a route, then follow its order or jump into a topic. A correct answer counts toward your progress.')+
      pathControls()+filterBox('lessons','Filter this route','Topic, question or lesson number');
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
    case 'labs':return lead('20 investigations','Labs','Predict what will change, move a control and inspect the numbers. Each reset restores the original inputs.')+filterBox('labs','Find a lab','For example, rank or L05');
    case 'cases':return casesPage();
    case 'wine':return winePage();
    case 'airway':return airwayPage();
    case 'offline':return offlinePage();
    case 'progress':return progressPage();
    case 'reference':return lead('Symbols, tasks and symptoms','Reference','A letter can play different roles. Check the object and its shape in the current problem.')+
      `<div class="row">${go('sources','Numbered references →')}${go('cases','Compare methods →')}</div>`+
      filterBox('reference','Find a symbol or problem','Try singular fit, PCA, memory or Xᵀ');
    case 'search':return lead('Chapter search','Find a calculation','Search lessons, labs, exercises, cases and source records.')+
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
  const key=({lesson:'lessons',lab:'labs',wine:'cases',airway:'cases',exercise:'offline',sources:'reference'})[path]||
    (path.startsWith('source-')?'reference':path);
  for(const a of $$('header a')) {
    if(a.hash==='#'+key&&!a.classList.contains('brand'))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  updateCount();
  document.title=(hash==='start'?D.title:$('h1').innerText+' · Linear Algebra');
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
  if(t.closest('[data-check]')&&t.type==='radio'){
    const [id,i]=t.name.split('_').map(Number);
    progress[t.name]=Number(t.value);
    sync();
    $('.feedback',t.closest('[data-check]')).innerHTML=feedback(lessons[id-1].checks[i],Number(t.value));
  }
  if(t.id==='gene')$('#pairs').innerHTML=pairView(Number(t.value));
  if(t.id==='fit-set')$('#map').innerHTML=airwayScores(t.value);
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
  if('predict' in d){
    for(const b of $$('[data-predict]'))b.setAttribute('aria-pressed',b===t);
    $('#prediction').textContent=(d.predict==='1'?'Yes. ':'Try reflecting both factors. ')+
      'Distances and fitted values stay fixed. The reflected scores and loadings reverse sign together.';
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
  if('resetCheck' in d){
    const box=t.closest('fieldset');
    delete progress[d.resetCheck];sync();
    for(const el of $$('input',box))el.checked=false;
    $('.feedback',box).textContent='Answer cleared.';
    $('input',box).focus();
  }
  if('resetAll' in d){progress={};sync();route();}
  if('clear' in d||'keyword' in d){const el=$('#query');el.value=d.keyword||'';refilter(el);el.focus();}
  if('validation' in d)showValidation();
  if('test' in d){
    t.disabled=true;$('#test-hint').textContent='One fixed evaluation, with no further tuning.';
    $('#test-result').innerHTML=wineTest();$('#test-result').focus();
  }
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
