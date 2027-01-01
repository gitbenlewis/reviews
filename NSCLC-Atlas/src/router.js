const records=indexRecords();
function switchView(path,focus){
  history.replaceState(null,'','#'+path);
  render(focus);
}
function render(focus){
  const [section,id,...rest]=route().split('/');
  if(section==='sources'&&get(D.sources,id)){
    const origin=rest.join('/');
    const related=records.filter(x=>x.section!=='sources'&&x.refs.includes(id));
    main.innerHTML=sourceCard(id,origin)+'<section><h2>Used in this atlas</h2><div class="list">'+related.map(x=>jump(x.url,x.label,x.section)).join('')+'</div></section>';
  } else if(section==='labs'&&id==='rna')main.innerHTML=rna(rest[0]);
  else main.innerHTML=views(section,id,rest);
  main.dataset.route=route();
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+(section==='chapter'?'chapters':section))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  bind(section,id,rest);
  (document.getElementById(focus)||main).focus({preventScroll:true});
  if(!focus)window.scrollTo(0,0);
  document.title=(main.querySelector('h1')?.innerText.replaceAll('\n',' ')||'Non-small cell lung cancer')+' · NSCLC Atlas · Benjamin Lewis';
}
document.querySelector('.skip').onclick=e=>{
  e.preventDefault();
  main.focus();
  main.scrollIntoView();
};
window.addEventListener('hashchange',()=>render());
render();
