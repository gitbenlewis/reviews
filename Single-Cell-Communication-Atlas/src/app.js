const snapshot="<!doctype html>\n"+document.documentElement.outerHTML;
const home="https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/";
const investigations={signal:signalPage,receptors:receptorPage,cellchat:skinPage,nichenet:nichePage,
                     compare:comparePage,paired:pairedPage,spatial:spatialPage,validation:validationPage};
const notices=document.getElementById("notice");
let timer, priorRoute=false;
function flash(s){
  notices.textContent=s;
  clearTimeout(timer);
  timer=setTimeout(()=>{notices.textContent=""},3150);
}
const routes={
 home:homePage, cases:casesPage, lessons:libraryPage, methods:methodsPage, exercises:practicePage,
 downloads:downloadsPage, glossary:glossaryPage, sources:()=>sourcesPage()
};
function render(reset=false) {
  const raw=location.hash.slice(1)||"home", cut=raw.indexOf("?");
  route=cut<0?raw:raw.slice(0,cut);
  [view,part]=route.split("/");
  param=new URLSearchParams(cut<0?"":raw.slice(cut+1));
  const active=document.activeElement, previousScroll=window.scrollY;
  const focusKey=active?.dataset?.set, focusValue=active?.dataset?.value;
  const rememberKey=active?.id;
  const selector=active?.dataset?.pair??"";
  const oldDetails=Array.from(root.querySelectorAll("details")).filter(d=>d.open).map(d=>d.querySelector("summary").textContent);
  const scrolls=[...root.querySelectorAll(".scroll,.matrix-scroll,.trail")].map(d=>[d.scrollLeft,d.scrollTop]);
  const same=!reset&&root.dataset.route===route;
  let html, section=view;
  const item=cases.find(c=>c.slug===part);
  const lesson=D.lessons.find(l=>l.id===part);
  const exercise=D.exercises.find(e=>e.id===part);
  if(view==="case"&&item){html=caseFrame(item,investigations[item.slug]());section="cases"}
  else if(view==="lesson"&&lesson){html=lessonPage(lesson);section="lessons"}
  else if(view==="exercise"&&exercise){html=problem(exercise);section="exercises"}
  else if(view==="source"&&Object.hasOwn(bySource,part)){html=sourcesPage(bySource[part]);section="sources"}
  else if(Object.hasOwn(routes,view))html=routes[view]();
  else html=intro("Page not found","Choose another section","This link does not match an atlas page.")+entry("home","Back to the atlas →","btn");
  root.innerHTML=html;
  root.dataset.route=route;
  document.querySelectorAll("header a").forEach(a=>{
    if(a.hash==="#"+section)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  document.title=(view==="home"?"Single-cell communication analysis":root.querySelector("h1")?.textContent||"Atlas")+" · Communication Atlas";
  if(same){
    root.querySelectorAll("details").forEach(d=>{
      if(oldDetails.includes(d.querySelector("summary").textContent))d.open=true;
    });
    [...root.querySelectorAll(".scroll,.matrix-scroll,.trail")].forEach((el,i)=>{
      if(scrolls[i]){el.scrollLeft=scrolls[i][0];el.scrollTop=scrolls[i][1]}
    });
    const focus=rememberKey?document.getElementById(rememberKey):[...root.querySelectorAll("button")].find(b=>
       focusKey?b.dataset.set===focusKey&&b.dataset.value===focusValue:selector?b.dataset.pair===selector:
       active?.dataset?.action?active.dataset.action===b.dataset.action:active?.dataset?.answer!=null&&b.dataset.answer===active.dataset.answer);
    focus?.focus({preventScroll:true});
    window.scrollTo(0,previousScroll);
  }else{
    const heading=exerciseViews[param.get("exercise")]?.[2];
    if(heading)for(const detail of root.querySelectorAll(".investigation details")){
      if(detail.querySelector("summary").textContent.startsWith(heading))detail.open=true;
    }
    const current=root.querySelector(".trail [aria-current]");
    if(current)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft-current.parentElement.offsetLeft-20);
    if(reset){window.scrollTo(0,0);root.focus({preventScroll:true})}
  }
}
function update(values){
  const query=new URLSearchParams(param);
  for(const [k,v] of Object.entries(values))v===null?query.delete(k):query.set(k,v);
  const url="#"+route+(query.size?"?"+query.toString():"");
  try{history.replaceState(null,"",url);render()}
  catch(e){if(e.name!=="SecurityError")throw e;location.replace(url)}
}
function fieldChange(key,value){
  const changes={[key]:value};
  if(key==="resolution")Object.assign(changes,{a:null,b:null});
  if(key==="ligand"||key==="gene")changes.complex=null;
  if(key==="gene")changes.hits=null;
  if(key==="cell")changes.gene=null;
  update(changes);
}
function saveFile(blob,name) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
async function copyValue(text) {
  try{await navigator.clipboard.writeText(text);flash("Copied to clipboard")}
  catch{window.prompt("Copy this text",text)}
}
const searchIndex=[
 ...cases.map(c=>["case/"+c.slug,c.label+" · "+c.title,c.desc+" "+c.study,"Investigation"]),
 ...D.lessons.map(l=>["lesson/"+l.id,l.id+" · "+l.title,l.body+" "+l.task,"Lesson"]),
 ...D.exercises.map(e=>["exercise/"+e.id,e.id+" · "+e.q,e.why,"Exercise"]),
 ...methods.map((m,i)=>["methods?goal="+(["network","response","multi","network","network","resource","multi","space","space","space"][i]),m.name,m.q+" "+m.input,"Method"]),
 ...glossary.map(([k,v])=>["glossary",k,v,"Glossary"]),
 ...D.sources.map(s=>["source/"+s.key,s.author+" · "+s.title,s.note,"Source"]),
 ...D.nichenet.agnostic.map(r=>["case/nichenet?scope=agnostic&gene="+encodeURIComponent(r.ligand),r.ligand,"NicheNet ligand","Gene"])
];
const normalize=s=>s.toLowerCase().replace(/[‐‑–—]/g,"-").replace(/β/g,"beta");
function search() {
  const q=normalize(document.getElementById("query").value.trim());
  const hits=searchIndex.filter(([url,title,more])=>!q||q.split(/\s+/).every(t=>normalize(title+" "+more).includes(t)));
  const res=document.getElementById("matches");
  res.innerHTML=(hits.length?`<p class="muted">Showing ${Math.min(hits.length,32)} of ${hits.length} matches</p>`:"<p>No match. Try a gene, method or study.</p>")+
    hits.slice(0,32).map(([url,title,,type])=>entry(url,`<small>${type}</small><b>${esc(title)}</b>`,"row-link")).join("");
  res.scrollTop=0;
}
function openSearch(){
  if(searchbox.open)return;
  searchbox.showModal();search();document.getElementById("query").select();
}
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&searchbox.open){e.preventDefault();searchbox.close();return}
  if(e.key==="/"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches("input:not([type=checkbox]):not([type=range]),select,textarea")){
    e.preventDefault();openSearch();
  }
});
document.getElementById("query").addEventListener("input",search);
document.addEventListener("change",e=>{
  const el=e.target;
  if(el.matches("select.jump"))location.hash="case/"+el.value;
  if(el.dataset.key)fieldChange(el.dataset.key,el.type==="checkbox"?(el.checked?"yes":"no"):el.value);
});
document.addEventListener("click",e=>{
  const a=e.target.closest("a");
  if(a){
    if(searchbox.open)searchbox.close();
    if(a.classList.contains("skip")){e.preventDefault();root.focus();return}
    if(a.hash===location.hash&&a.origin===location.origin&&!a.download){e.preventDefault();render(true)}
    return;
  }
  const button=e.target.closest("button");
  if(!button)return;
  const d=button.dataset;
  if(d.set){fieldChange(d.set,d.value);return}
  if(d.answer!=null){activeAnswers.set(part,+d.answer);render();return}
  if(d.pair){
    const [i,j]=d.pair.split(",").map(Number), groups=D.chat.runs.LS.groups;
    update({from:groups[i],to:groups[j]});return;
  }
  if(d.download!=null){
    const row=D.downloads[+d.download], v=Uint8Array.from(atob(row.data),s=>s.charCodeAt(0));
    saveFile(new Blob([v],{type:row.mime}),row.file);return;
  }
  const field=k=>document.getElementById("f-"+k).value;
  switch(d.action){
    case "reset-answer":activeAnswers.delete(part);render();break;
    case "search":openSearch();break;
    case "close":searchbox.close();break;
    case "offline":saveFile(new Blob([snapshot],{type:"text/html;charset=utf-8"}),"Communication-Atlas.html");break;
    case "share":copyValue(home+location.hash);break;
    case "copy-code":copyValue(button.closest(".code").querySelector("code").textContent);break;
    case "reverse":update({from:field("to"),to:field("from")});break;
    case "swap-map":update({a:field("b"),b:field("a")});break;
    case "example-cxcl":update({from:"APOE+ FIB",to:"LC",interaction:"CXCL12_CXCR4",skin:"LS"});break;
    case "example-mask":update({from:"Inflam. FIB",to:"Inflam. DC",interaction:"CCL19_CCR7",skin:"NL",model:"saved"});break;
    case "back":if(priorRoute)history.back();else location.hash="sources";break;
  }
});
window.addEventListener("hashchange",()=>{priorRoute=true;render(true)});
render();
