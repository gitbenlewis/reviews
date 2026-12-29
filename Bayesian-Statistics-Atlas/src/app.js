let routeName='',timer=0;
const main=$('#main'), finder=$('#finder');
function alertReader(message) {
  const el=$('#notice');
  el.textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>{el.textContent='';},4600);
}
function saveFile(name,value,type) {
  const url=URL.createObjectURL(new Blob([value],{type})), a=document.createElement('a');
  a.href=url; a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function openFind() {
  if(finder.open) return;
  finder.showModal();
  $('#query').value='';
  find();
  $('#query').focus();
}
$('#search').onclick=openFind;
$('#close-find').onclick=()=>finder.close();
$('#query').oninput=find;
$('#query').onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();finder.close();}
  if(e.key==='Enter') $('#find-results a')?.click();
};
finder.addEventListener('click',e=>{
  if(e.target.closest('a')||e.target===finder) finder.close();
});
$('#skip').onclick=e=>{e.preventDefault();main.focus();};
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.matches('input,select,textarea,[contenteditable]')&&!finder.open){
    e.preventDefault();openFind();
  }
});
function htmlRoute() {
  const arg=routeName.split('/')[1];
  const id=Number(arg);
  if(routeName==='lab/'+id && activeLab===id && labs[id-1]) return labView(labs[id-1]);
  if(routeName==='lesson/'+id && lessons[id-1]) return lesson(lessons[id-1]);
  if(routeName==='case/'+arg && cases.some(c=>c.id===arg)) return casePage(cases.find(c=>c.id===arg));
  if(/^source-\d+$/.test(routeName) && sources[+routeName.slice(7)-1]) return source(sources[+routeName.slice(7)-1]);
  switch(routeName) {
    case 'home':return opening();
    case 'course':return course();
    case 'labs':case 'cases':return indexes(routeName);
    case 'library':return reference();
    case 'equations':return equations();
    case 'glossary':return glossary();
    case 'downloads':return downloads();
    case 'report':return report();
    default:return titleBlock('Address not found','Find your place','This fragment does not match a lesson, lab or case.')+link('home','Open the atlas','btn');
  }
}
const widths=new ResizeObserver(entries=>{
  for(const {target} of entries) target.toggleAttribute('data-overflow',target.scrollWidth>target.clientWidth+1);
});
function draw(previous=null){
  const rect=previous?.getBoundingClientRect();
  const focus=previous?['action','flip','quiz','index','set','value'].filter(k=>previous.hasAttribute('data-'+k)).map(k=>`[data-${k}="${CSS.escape(previous.dataset[k])}"]`).join(''):'';
  const expanded=previous?new Set([...main.querySelectorAll('details[open]')].map(x=>x.querySelector('summary')?.textContent)):new Set();
  widths.disconnect();
  main.innerHTML=htmlRoute();
  main.querySelectorAll('.table, .formula').forEach(box=>widths.observe(box));
  if(expanded.size) main.querySelectorAll('details').forEach(d=>{if(expanded.has(d.querySelector('summary').textContent)) d.open=true;});
  const target=focus?main.querySelector(focus):null;
  if(target && !target.disabled){
    target.focus({preventScroll:true});
    window.scrollBy(0,target.getBoundingClientRect().top-rect.top);
  }
  if(previous && !target && !previous.hasAttribute('data-quiz')){
    const alt=main.querySelector('[data-action="unlock"],[data-action="lock"],.experiment h2,.experiment table, h1');
    if(alt) {alt.tabIndex=-1;alt.focus({preventScroll:true});alt.scrollIntoView({block:'nearest'});}
  }
  if(previous && !previous.dataset.quiz && !previous.dataset.action?.match(/^(compare|lock|unlock)$/)){
    const msg=main.querySelector('.metrics, .experiment .warn, .experiment figure p');
    if(msg) $('#changes').textContent=[...msg.children].map(x=>x.innerText).join(' · ')||msg.innerText;
  }
}
function navigate(){
  const [path='',query='']=location.hash.slice(1).split('?');
  routeName=path||'home';
  activeLab=routeName==='home'?1:/^lab\/\d+$/.test(routeName)?+routeName.split('/')[1]:0;
  problem='';
  state=labs[activeLab-1]?decode(activeLab,new URLSearchParams(routeName==='home'?'':query)):{};
  if(activeLab===11 && !query && survey) state={...survey.settings};
  const section=routeName.split('/')[0];
  const selected=({lesson:'course',lab:'labs',case:'cases',report:'cases',glossary:'library',equations:'library'})[section]|| (section.startsWith('source-')?'library':section);
  $('#nav').querySelectorAll('a').forEach(a=>{
    if(a.hash==='#'+selected) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  draw();
  document.title=(routeName==='home'?'Bayesian statistics · Scientific reviews':main.querySelector('h1').textContent+' · Bayesian statistics');
  if(finder.open) finder.close();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function refresh(el) {
  problem='';
  if(routeName!=='home') history.replaceState(null,'','#'+settings(activeLab,state));
  draw(el);
}
function setValue(target,value) {
  const k=target.dataset.set;
  state[k]=typeof labs[activeLab-1].defaults[k]==='string'?value:Number(value);
  if(k==='hold') state.count=null;
  if(['threshold','truth','schedule'].includes(k)) {
    state.compare=0; delete notes.justified;
    if(k!=='truth') { state.locked=0; survey=null; }
  }
  refresh(target);
}
main.addEventListener('input',e=>{
  const t=e.target;
  if(t.matches('[data-note]')) {
    notes[t.dataset.note]=t.value;
    if(t.dataset.note==='reason')delete notes.justified;
  }
  if(t.type==='range'){
    const label=t.value+t.dataset.unit;
    t.previousElementSibling.textContent=label;
    t.setAttribute('aria-valuetext',label);
  }
  if(t.id==='filter'){
    const q=t.value.trim().toLowerCase();
    let count=0;
    main.querySelectorAll('.glossary > div').forEach(row=>{row.hidden=!row.textContent.toLowerCase().includes(q); if(!row.hidden) count++;});
    $('#term-count').textContent=count+' terms';
  }
});
main.addEventListener('change',e=>{
  if(e.target.matches('input[type="range"]')) setValue(e.target,Number(e.target.value)/Number(e.target.dataset.scale));
});
main.addEventListener('submit',e=>{
  if(e.target.id!=='audit') return;
  e.preventDefault();
  const missing=[...e.target.querySelectorAll('textarea')].find(t=>!t.value.trim());
  if(missing){missing.focus();alertReader('Please complete this response first.');return;}
  exportReport(true);
});
main.addEventListener('click',async e=>{
  const t=e.target.closest('button');
  if(!t)return;
  if(t.dataset.download){
    const f=DATA.downloads[t.dataset.key];
    saveFile(f.name,Uint8Array.from(atob(f.data),c=>c.charCodeAt(0)),f.name.endsWith('pdf')?'application/pdf':'application/zip');
    return;
  }
  if(t.dataset.quiz){
    const key=t.dataset.quiz;
    answers[key]=Number(t.dataset.index);
    const [id,i]=key.split('-').map(Number);
    t.closest('fieldset').outerHTML=quiz(lessons[id-1],i);
    const newButton=main.querySelector(`[data-quiz="${key}"][aria-pressed=true]`);
    newButton.focus({preventScroll:true});
    $('#changes').textContent=newButton.closest('fieldset').querySelector('.feedback').innerText;
    return;
  }
  if(t.hasAttribute('data-set')) {setValue(t,t.dataset.value);return;}
  if(t.hasAttribute('data-flip')){
    const bits=state.bits.split('');
    const i=Number(t.dataset.flip);
    bits[i]=String(1-Number(bits[i]));
    state.bits=bits.join('');
    refresh(t);return;
  }
  const lab=labs[activeLab-1];
  switch(t.dataset.action){
    case 'copy': {
      const address=location.href.split('#')[0]+'#'+settings(activeLab,state);
      try {await navigator.clipboard.writeText(address);alertReader('Settings link copied. Notes are private.');}
      catch {window.prompt('Copy the settings link',address);}
      return;
    }
    case 'reset':
      state={...lab.defaults};
      if(activeLab===11){survey=null;delete notes.justified;delete notes.reason;}
      break;
    case 'numbers':saveFile('Bayesian-lab-'+pad(activeLab)+'.json',JSON.stringify({lab:lab.id,settings:state,values:labData(lab,state)},null,2),'application/json');return;
    case 'reverse':state.bits=state.bits.split('').reverse().join('');break;
    case 'reveal':state.reveal=1-state.reveal;break;
    case 'restore-count':state.count=null;break;
    case 'lock':state.locked=1;break;
    case 'unlock':state.locked=0;state.compare=0;survey=null;delete notes.justified;break;
    case 'compare':
      if(!notes.reason?.trim()){alertReader('Give a reason before comparing the schedules.');main.querySelector('[data-note="reason"]').focus();return;}
      notes.justified=designKey(state);state.compare=1;break;
    case 'draft':exportReport(false);return;
    default:return;
  }
  refresh(t);
});
window.addEventListener('hashchange',navigate);
navigate();
