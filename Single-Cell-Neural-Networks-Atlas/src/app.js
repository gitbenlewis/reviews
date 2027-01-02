const portableDocument="<!doctype html>\n"+document.documentElement.outerHTML;
const renderers = {home:overview,study:experiment,design,proteins,architecture,outputs,interpret:interpretation,likelihood,
  models:modelIndex,model:modelPage,packages,comparisons,comparison,sources:sourceView,downloads,python:pythonView};
const catalog=[
  ...pages.map(([key,title,words])=>({url:"#"+key,title,desc:words,kind:"Section"})),
  ...models.map(m=>({url:"#model/"+m.id,title:m.name,desc:JSON.stringify(m),kind:m.category})),
  ...D.comparisons.map(r=>({url:"#comparison/"+r.id,title:r.title,desc:JSON.stringify(r),kind:r.family})),
  ...D.calculations.map(r=>({url:link("outputs",{case:r.id}),title:r.title,desc:r.body+" "+r.detail,kind:find(models,r.id).name})),
  ...D.packages.map(r=>({url:link("packages",{role:r.role,package:r.name}),title:r.name,desc:JSON.stringify(r),kind:"Python distribution"})),
  ...notes.map(n=>({url:"#"+(["geometry","replication"].includes(n.id)?"interpret":n.id==="sampling"?"likelihood":["versions","companion","mlx"].includes(n.id)?"packages":["register","settings","loop","diff"].includes(n.id)?"outputs":"architecture"),
    title:n.title,desc:n.body+" "+n.detail,kind:"Technical note"})),
  ...D.sources.map(s=>({url:link("sources",{q:s.title}),title:s.title,desc:JSON.stringify(s),kind:"Evidence"}))
];
function notFound(){
  return head("Navigation","This section is unavailable","Check the model name or use the index to open the current entry.")+
    `<div class="actions">${jump("#home","Overview","solid")}${jump("#models","Model index")}</div>`;
}
function setMenu(open){
  $("#sections").classList.toggle("opened",open);
  $(".menu").setAttribute("aria-expanded",String(open));
}
function paint(focus=null){
  const raw=location.hash.slice(1)||"home",split=raw.indexOf("?");
  [route,id=""]=(split<0?raw:raw.slice(0,split)).split("/");
  params=new URLSearchParams(split<0?"":raw.slice(split+1));
  const previous=focus?.getBoundingClientRect().top, wasOpen=focus?.closest("details[open]")!==null;
  const dialog=$("#find");
  if(dialog.open)dialog.close();
  setMenu(false);
  document.querySelectorAll("#sections a").forEach(a=>{
    if(navGroups[a.hash.slice(1)].includes(route))a.setAttribute("aria-current",route===a.hash.slice(1)?"page":"location");
    else a.removeAttribute("aria-current");
  });
  const view=Object.hasOwn(renderers,route)?renderers[route]:notFound;
  main.innerHTML=view();
  if(route==="models")filterModels();
  if(route==="sources")filterSources();
  const selectedPkg=route==="packages"&&params.get("package")?document.getElementById("pkg-"+params.get("package")):null;
  if(selectedPkg)selectedPkg.open=true;
  main.dataset.route=Object.hasOwn(renderers,route)?route:"missing";
  document.title=$("h1").textContent+" · Benjamin Lewis";
  const next=focus&&document.getElementById(focus.id);
  if(next){
    if(wasOpen&&next.closest("details"))next.closest("details").open=true;
    next.focus({preventScroll:true});
    window.scrollBy(0,next.getBoundingClientRect().top-previous);
    const name=next.matches("select")?next.selectedOptions[0].textContent:next.textContent;
    $("#live").textContent="Updated "+name+". "+$("h1").textContent;
  }else{
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
    if(selectedPkg)selectedPkg.scrollIntoView({block:"center"});
    if(route==="outputs"&&params.has("case"))$("#terms").scrollIntoView({block:"start"});
    if(route==="proteins"&&params.has("marker"))$("#marker-comparison").scrollIntoView({block:"start"});
  }
}
function changeField(node){
  const key=node.dataset.key;
  if(key==="model"){
    id=node.value;
    if(params.get("vs")===id)params.delete("vs");
  } else {
    if(node.value)params.set(key,node.value);
    else params.delete(key);
    if(key==="stratum")params.delete("level");
    if(key==="fold"&&route==="study")params.delete("label");
    if(key==="role"||key==="check")params.delete("package");
  }
  setAddress();
  paint(node);
}
function setAddress(){
  const path=(id&&["model","comparison"].includes(route))?route+"/"+id:route;
  history.replaceState(null,"",link(path,Object.fromEntries(params)));
}
function searchLibrary(){
  const q=$("#query").value.trim();
  const hits=q?catalog.filter(r=>match(r.title+" "+r.kind+" "+r.desc,q)).sort((a,b)=>Number(match(b.title,q))-Number(match(a.title,q))):catalog.slice(0,pages.length);
  $("#hits").innerHTML=`<p class="small" role="status">${q?hits.length+" results":"Sections"}</p>`+hits.map(r=>
    `<a href="${esc(r.url)}"><span>${esc(r.title)}</span><small>${esc(r.kind)}</small></a>`).join("");
}
function openSearch(){
  setMenu(false);
  $("#query").value="";
  searchLibrary();
  $("#find").showModal();
  $("#query").focus();
}
document.addEventListener("click",e=>{
  const node=e.target.closest("a, button");
  if(!node){
    if(!e.target.closest("header"))setMenu(false);
    return;
  }
  if(node.matches(".skip")){
    e.preventDefault();
    main.focus();
    return;
  }
  if(node.matches("a[href^='#']")&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
    if($("#find").open)$("#find").close();
    setMenu(false);
    if(node.hash===location.hash){e.preventDefault();paint()}
    return;
  }
  if(node.dataset.action==="search")openSearch();
  if(node.dataset.action==="menu")setMenu(node.getAttribute("aria-expanded")!=="true");
  if(node.dataset.save)saveFile(node.dataset.save);
  if(node.dataset.key)changeField(node);
});
document.addEventListener("change",e=>{if(e.target.matches("select[data-key]"))changeField(e.target)});
document.addEventListener("input",e=>{
  if(e.target.id==="query")searchLibrary();
  if(["model-search","source-search"].includes(e.target.id)){
    if(e.target.value)params.set("q",e.target.value);
    else params.delete("q");
    setAddress();
    (route==="models"?filterModels:filterSources)();
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("#sections").classList.contains("opened")){
    setMenu(false);$(".menu").focus();
  }
  if(e.key==="/"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!$("#find").open&&!e.target.closest("input,select,textarea")){
    e.preventDefault();openSearch();
  }
});
window.addEventListener("hashchange",()=>paint());
paint();
