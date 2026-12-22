const $=id=>document.getElementById(id), h=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=(x,n=2)=>Number.isFinite(x)?Number(x.toFixed(n)).toLocaleString('en-US',{maximumFractionDigits:n}):'—';
const percent=(n,d,dec=1)=>d?fmt(100*n/d,dec)+'%':'—';
const pretty=v=>v==null||v===''?'—':typeof v==='number'?fmt(v,5):String(v);
const zero=n=>String(n).padStart(2,'0'),short=id=>id?.slice(-3)||'—';
const DAYS=new Set(['ADT','RANDDT','DTHDT','TRTSDT','TRTEDT','AENDT','ASTDT','STARTDT']);
const value=(k,v)=>DAYS.has(k)&&v!=null?Study.iso(v):pretty(v);
const artwork={
 home:'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
 book:'M3 4Q7 3 12 6Q16 3 21 4v15Q17 18 12 21Q7 18 3 19z M12 6v15',
 route:'M4 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15 6H6a3 3 0 0 0 0 6h12a2.5 2.5 0 0 1 0 5h-8',
 user:'M9 4a4 4 0 1 0 6 5.3A4 4 0 0 0 9 4 M4 21v-2q0-5 8-5t8 5v2z',
 data:'M3 4h18v16H3z M3 9h18 M3 14h18 M10 9v11 M16 9v11',
 branch:'M3 4h6v5H3z M15 15h6v5h-6z M15 4h6v5h-6z M9 6.5h6 M12 7v10.5h3',
 flow:'M3 7h15l-3-3 M21 17H6l3 3 M18 7l-3 3 M6 17l3-3',
 flask:'M9 3h6 M10 3v6L3 20q0 1 1 1h16q1 0 1-1L14 9V3 M7 15h10',
 chart:'M3 3v18h18 M5 6h5v4h5v4h5v4 M12 3v3 M18 8v3',
 shield:'M12 2l8 4v6q0 6-8 10Q4 18 4 12V6z M8.5 12l2.5 2.5 5-5',
 dna:'M5 2q0 7 7 10t7 10 M19 2q0 7-7 10T5 22 M6 5h12 M9 9h6 M8 16h8 M6 20h12',
 list:'M4 5l1 1 2-2 M4 12l1 1 2-2 M4 19l1 1 2-2 M11 5h9 M11 12h9 M11 19h9',
 file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h5',
 check:'M4 12l5 5L20 6', play:'M8 5v14l11-7z',
 code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
 cards:'M3 7h15v13H3z M6 4h15v13 M7 11h7 M7 15h5',
 speech:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 arrow:'M4 12h16 M14 6l6 6-6 6', right:'M9 5l7 7-7 7', left:'M15 5l-7 7 7 7',
 menu:'M3 4h18v16H3z M9 4v16', cross:'M5 5l14 14 M5 19L19 5',
 note:'M5 3h14v13l-5 5H5z M14 21v-6h5 M9 8h6 M9 12h4',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
 moon:'M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12z',
 bookmark:'M6 3h12v18l-6-4-6 4z', external:'M10 5H4v15h15v-6 M13 3h8v8 M21 3L10 14',
 download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v5 M12 7v.2',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 reset:'M3 10a9 9 0 1 1 1.5 7 M3 4v6h6',
 print:'M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1'
};
const icon=(name,filled=false)=>`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${artwork[name]||artwork.circle}" ${filled?'fill="currentColor"':''}/></svg>`;
const sectionList=[
 ['Learn',[['home','Overview','home'],['course','Course modules','book'],['plan','30-day plan','route']]],
 ['Workbench',[['patient','Patient timeline','user'],['datasets','Dataset explorer','data'],['columns','Column names','list'],['atlas','Domain atlas','branch'],
 ['mapping','Source mapping','flow'],['lineage','Data lineage','route'],['derive','Derivation lab','flask'],['survival','Survival analysis','chart'],
 ['safety','Safety analysis','shield'],['markers','Biomarkers','dna'],['submission','Submission files','file'],['validate','Validation lab','list']]],
 ['Practice',[['code','Programming','code'],['interview','Interview prep','speech'],['cards','Flashcards','cards'],['quiz','Assessments','check']]],
 ['Reference',[['glossary','Glossary','book'],['sheets','Quick sheets','file'],['sources','Standards & sources','branch']]]
];
const pages=Object.fromEntries(sectionList.flatMap(([group,items])=>items.map(([k,title,ico])=>[k,{title,ico,group}])));
const pageMap={},modules=D.course.modules,domains=D.domains.domains, glossary=D.glossary;
const domainBy=id=>domains.find(d=>d.id===id), moduleAt=n=>modules.find(m=>m.id===Number(n));
const groupOf=k=>k.startsWith('RAW')?'src':k.startsWith('AD')?'ad':'sd';
const layerLabel={src:'Source',sd:'SDTM',ad:'ADaM',out:'Result',reg:'Guidance'};
const fresh=()=>({schema:1,done:[],scores:{},answers:{},bookmarks:[],notes:{},cards:{},last:'course/1',theme:'light',plan:[],validated:[],collapsed:false,person:'LUMEN-301-001'});
const storageKey='cdisc.lumen.progress.v1';
let canSave=true, state=fresh(), toastID, traceTrail=[], modalHistory=[];
function checkedState(x) {
  if (!x||x.schema!==1) throw Error('Choose an exported CDISC progress file, schema 1.');
  const out=fresh();
  for(const key of ['done','plan','bookmarks','validated']){
    if(!Array.isArray(x[key])) throw Error('Progress collection missing or invalid.');
    const ok=k=>key==='bookmarks'?typeof k==='string'&&validRoute(k):Number.isInteger(k)&&k>=1&&k<=({done:15,plan:30,validated:9}[key]);
    out[key]=[...new Set(x[key].filter(ok))];
  }
  for(const key of ['notes','answers','scores','cards']) {
    if(!x[key]||Array.isArray(x[key])||typeof x[key]!=='object') throw Error('Invalid progress entries.');
    for(const [k,v] of Object.entries(x[key])){
      if(!/^[\w/-]{1,90}$/.test(k)||['__proto__','constructor','prototype'].includes(k)) continue;
      if(key==='notes'&&validRoute(k)&&typeof v==='string') out.notes[k]=v;
      if(key==='answers'&&Array.isArray(v)&&v.every(n=>Number.isInteger(n)&&n>=0&&n<8)) out.answers[k]=v;
      if(key==='scores'&&Number.isFinite(v)&&v>=0&&v<=100) out.scores[k]=v;
      if(key==='cards'&&v&&Number.isInteger(v.streak)&&v.streak>=0&&v.streak<=30&&Number.isFinite(v.due)) out.cards[k]={streak:v.streak,due:v.due};
    }
  }
  if(validRoute(x.last))out.last=x.last;
  out.theme=x.theme==='dark'?'dark':'light';
  out.collapsed=x.collapsed===true;
  if(/^LUMEN-301-\d{3}$/.test(x.person)&&D.raw.RAWEDC.some(r=>r.ID===x.person))out.person=x.person;
  return out;
}
function validRoute(r){return typeof r==='string'&&/^[a-z]+(?:\/[a-zA-Z0-9_-]+){0,2}$/.test(r)&&Object.hasOwn(pages,r.split('/')[0]);}
try{const s=localStorage.getItem(storageKey);if(s)state=checkedState(JSON.parse(s));localStorage.setItem(storageKey,JSON.stringify(state));}catch{canSave=false;}
function save(){if(canSave)try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{canSave=false;toast('Storage unavailable. Export progress to keep it.');}}
function toast(msg){$('toast').textContent=msg;clearTimeout(toastID);toastID=setTimeout(()=>$('toast').textContent='',3800);}
let actions=new Map(), serial=0;
function bind(fn){const id=++serial;actions.set(id,fn);return id;}
const runAttr=fn=>`data-run="${bind(fn)}"`;
const svgRun=(fn,label)=>`${runAttr(fn)} role="button" aria-label="${h(label)}" tabindex="0"`;
const btn=(label,fn,cls='btn',title='')=>`<button type="button" class="${cls}" ${runAttr(fn)} ${title?'title="'+h(title)+'" aria-label="'+h(title)+'"':''}>${label}</button>`;
const ib=(name,label,fn,active=false)=>btn(icon(name,active),fn,'iconbtn'+(active?' sea':''),label);
const link=(label,route,cls='btn')=>`<a class="${cls}" href="#${h(route)}">${label}</a>`;
const tag=(label,cls='')=>`<span class="tag ${cls}">${h(label)}</span>`;
const hint=(txt,t='neutral')=>`<div class="note ${t}">${txt}</div>`;
const titleBlock=(c,t,d='',buttons='')=>`<div class="pagehead"><div class="heading"><div class="eyebrow">${h(c)}</div><h1>${h(t)}</h1>${d?`<p>${d}</p>`:''}</div><div class="actions">${buttons}</div></div>`;
const box=(body,cls='')=>`<section class="box ${cls}">${body}</section>`;
const row=(s,cls='')=>`<div class="row ${cls}">${s}</div>`;
const spread=s=>`<div class="spread">${s}</div>`;
const head=(title,right='')=>`<div class="section-head"><h2>${title}</h2>${right}</div>`;
const meter=(n,total)=>`<div class="meter" role="progressbar" aria-label="Progress" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${total?100*n/total:0}%"></i></div>`;
const metric=(title,note,caption,fn)=>{const content=`<small>${title}</small><span class="metric">${note}</span><small>${caption}</small>`;return fn?btn(content,fn,'plain'):`<div>${content}</div>`;};
const metrics=content=>box(content,'metrics');
const detail=(label,body,open=false)=>`<details ${open?'open':''}><summary>${label}</summary><div class="inside flow">${body}</div></details>`;
const table=(headings,rows,cls='')=>`<div class="scroll" tabindex="0"><table class="${cls}"><thead><tr>${headings.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>${!rows.length?'<div class="empty">No matching records.</div>':''}</div>`;
const tabs=(items,current,fn)=>`<div class="tabs">${items.map(([k,label,desc])=>btn(h(label),()=>fn(k),k===current?'active':'',desc?label+' · '+desc:'')).join('')}</div>`;
const ref=k=>D.sources[k]?`<a href="${h(D.sources[k][1])}" target="_blank" rel="noopener noreferrer" title="${h(D.sources[k][2])}">${h(D.sources[k][0])}${icon('external')}</a>`:'';
const refs=keys=>`<div class="refs">${(keys||[]).map(ref).join('')}</div>`;
const opts=values=>Array.isArray(values)?values.map(x=>Array.isArray(x)?x:[x,x]):Object.entries(values);
const combo=(label,v,values,fn,cls='',id='')=>`<label class="${cls}"><span class="caption">${h(label)}</span><select ${id?'id="'+h(id)+'"':''} data-change="${bind(el=>fn(el.value,el))}">${opts(values).map(([k,t])=>`<option value="${h(k)}" ${String(k)===String(v)?'selected':''}>${h(t)}</option>`).join('')}</select></label>`;
const input=(label,v,fn,attrs='',instant=false,cls='')=>`<label class="${cls}"><span class="caption">${h(label)}</span><input ${attrs} value="${h(v)}" data-${instant?'input':'change'}="${bind(el=>fn(el.value,el))}"></label>`;
const toggle=(label,v,fn)=>`<label class="row small"><input type="checkbox" ${v?'checked':''} data-change="${bind(el=>fn(el.checked))}">${h(label)}</label>`;
function dialog(title,body,after=null,append=true){
  if(!append)modalHistory=[];
  if(modalHistory.length&&!append)modalHistory.length=0;
  modalHistory.push({title,body,after});
  drawDialog();
}
function drawDialog(){
  const {title,body,after}=modalHistory.at(-1);
  $('dlghead').innerHTML=(modalHistory.length>1?ib('left','Back',()=>{modalHistory.pop();drawDialog();}):'')+`<h2 id="dlgtitle" class="grow">${h(title)}</h2>`+ib('cross','Close',closeDlg);
  $('dlgbody').innerHTML=typeof body==='function'?body():body;
  $('dlgbody').scrollTop=0;
  if(!$('dialog').open)$('dialog').showModal();
  document.body.classList.add('dialog-open');
  if(after)after();else $('dlghead').querySelector('button:last-child').focus({preventScroll:true});
}
function closeDlg(){if($('dialog').open)$('dialog').close();document.body.classList.remove('dialog-open');modalHistory=[];}
function download(name,content,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function exportCSV(name,rows,fields=Object.keys(rows[0]||{})) {
  const cell=x=>/[",\r\n]/.test(String(x??''))?'"'+String(x).replace(/"/g,'""')+'"':String(x??'');
  download(name+'.csv',[fields.join(','),...rows.map(r=>fields.map(k=>cell(r[k])).join(','))].join('\r\n')+'\r\n','text/csv;charset=utf-8');
}
const routeNow=()=>validRoute(location.hash.slice(1))?location.hash.slice(1):'home';
let route=routeNow(),page=route.split('/')[0],arg=route.split('/')[1],sub=route.split('/')[2];
function go(r){closeDlg();if(routeNow()===r)render(true);else location.hash=r;}
function changeIn(arr,v){if(arr.includes(v))arr.splice(arr.indexOf(v),1);else arr.push(v);}
const trial=makeTrial();
let raw=D.raw,mapped=trial.map(raw),M=Study.derive(raw,mapped),prefs=M.p;
let edited=false,impact='';
const selected=()=>M.patients[state.person];
const patientPick=(extra=null)=>combo('Participant',state.person,M.adam.ADSL.map(r=>[r.USUBJID,short(r.USUBJID)+' · '+r.TRT01P+(r.SAFFL==='N'?' · No dose':'')]),v=>{state.person=v;save();if(extra)extra(v);render();},'','patientSelect');
function setPerson(id,destination='patient'){state.person=id;save();go(destination);}
const personLink=(id)=>btn(h(short(id)),()=>setPerson(id),'link mono','Open participant '+short(id));
function recalc(patch={},remap=false,reset=false){
  const prev=M;
  if(remap)mapped=trial.map(raw);
  M=Study.derive(raw,mapped,{...prefs,...patch});
  prefs=M.p;
  const changes=[];
  for(const [k,rows] of Object.entries(M.adam)){
    if(k==='ADTTE'){
      const old=new Map(prev.adam.ADTTE.map(r=>[r.USUBJID+r.PARAMCD,r]));
      let n=0;
      for(const r of rows){const key=r.USUBJID+r.PARAMCD;if(JSON.stringify(r)!==JSON.stringify(old.get(key)))n++;old.delete(key);}
      if(n+old.size)changes.push(k+' '+(n+old.size));
    }else{
      const n=rows.reduce((acc,r,i)=>acc+(JSON.stringify(r)!==JSON.stringify(prev.adam[k][i])),0)+Math.max(0,prev.adam[k].length-rows.length);
      if(n)changes.push(k+' '+n);
    }
  }
  impact=reset?'Original study data and settings restored.':changes.length?'Changed records · '+changes.join('  /  '):'The displayed cohort or settings changed. Derived values are unchanged.';
  render();
}
function resetStudy(){
  raw=D.raw;edited=false;chosenLab='';changedReport='';analysisTest='NEUT';vitalTest='WEIGHT';analysisVisit=29;
  safetyLevel='all';safetyGroup='AEDECOD';gradeThreshold=1;shiftTest='NEUT';shiftArm='All';
  endpointTab='aml';focusDay=180;bands=true;showCensors=true;
  recalc(Study.defaults,true,true);
}
function resetButton(){return btn(icon('reset')+' Reset study',resetStudy,'btn mini','Reset all study rules and edited data');}
const impactLine=()=>impact?`<div class="notice-line">${tag('Live','out')}${h(impact)}</div>`:'';
const isDefault=()=>!edited&&Object.keys(Study.defaults).every(k=>prefs[k]===Study.defaults[k]);
const isKnown=k=>Object.hasOwn(pages,k);
function routeTitle(r) {
  const [k,v]=r.split('/');
  const title=pages[k]?.title||'Overview';
  if(!v)return title;
  if(k==='course'&&moduleAt(v))return zero(v)+' · '+moduleAt(v).title;
  if(k==='quiz')return v==='0'?'Final assessment':'Assessment · Module '+v;
  if(k==='lineage')return lineageChoices.find(([x])=>x===v)?.[1]||title;
  return title+' · '+v;
}
const termIndex=new Map(glossary.map(([t,d,c])=>[t.toLowerCase(),{t,d,c}]));
const expression=new RegExp('(?<![a-zA-Z0-9_])('+glossary.map(r=>r[0]).filter(t=>t.length>1).sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^$`{}()|[\]\\]/g,'\\$&')).join('|')+')(?![a-zA-Z0-9_])','gi');
function termModal(t){
  const x=termIndex.get(t.toLowerCase());
  if(!x)return;
  dialog(x.t,tag(x.c,'sd')+`<p>${h(x.d)}</p>`+row(link('Glossary','glossary')+columnShortcut(x.t)+(domainBy(t)?link('View domain','atlas/'+t):'')+(M.tables[t]?link('Explore rows','datasets/'+t):'')));
}
function annotated(txt) {
  const used=new Set();
  return String(txt).split('`').map((chunk,i)=>{
    if(i%2)return '<code>'+h(chunk)+'</code>';
    let out='',pos=0;
    for(const m of chunk.matchAll(expression)){
      const term=m[0],x=termIndex.get(term.toLowerCase());
      if(!x||used.has(x.t)||used.size>=5||(x.t===x.t.toUpperCase()&&term!==x.t))continue;
      used.add(x.t);out+=h(chunk.slice(pos,m.index))+btn(h(term),()=>termModal(x.t),'term',x.t+' · '+x.d);pos=m.index+term.length;
    }
    return out+h(chunk.slice(pos));
  }).join('');
}
