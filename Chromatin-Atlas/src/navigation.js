const shortcuts=[
  ['locus','K562 locus browser','β-globin · aligned tracks, peaks and transcripts'],
  ['accessibility/atac','ATAC-seq','Chromatin accessibility and alignment quality'],
  ['histones','Histone modification explorer','CHHM · variant, residue and evidence'],
  ['histones/labels','Histone chemical labels','All five families, modification types and related chemistry'],
  ['histones/counts','Histone evidence counts','CHHM · overlapping methylation labels, proteins and sites'],
  ['methylation','DNA methylation','Chemistry, conversion and base identity'],
  ['methylation/compare','Compare K562 CpGs','Two WGBS files · coverage and strand'],
  ['structure','Genome structure','Hi-C, Micro-C, multiway contacts and imaging'],
  ['structure/matrix','Hi-C contact lab','Raw counts, balancing, viewpoints and loops'],
  ['choose','Choose an assay','Select a measurement goal'],
  ['assays/compare','Compare methods','Compare two different measurements'],
  ['lessons','Topics','Chromatin biology and measurement'],
  ['practice','Case studies','Public data and interpretation'],
  ['labs','Calculations','Worked results from public data'],
  ['glossary','Glossary','Terms and definitions'],
  ['files','File guide','Start with a file format'],
  ['downloads','Downloads','PDF guide, public tables and examples in Python, R, Rust and Python + Rust'],
  ['methods','Methods and scope','Coverage, omissions, evidence and corrections'],
  ['sources','Sources','Public records and publications']
];
const searchItems=[
  ...shortcuts,
  ...Object.entries(D.sites.labels).map(([k,v])=>[labelRoute(k),v.replaceAll('*',''),'Histone label · '+k]),
  ...D.histones.extensions.map(v=>['histones/labels',v.name,'Related chemistry and structural changes',v.note]),
  ...primers.map(p=>['histones/'+p.name,p.name,p.meaning+' · '+p.protein,p.note]),
  ...D.lessons.map(v=>['lesson/'+v.id,v.title,v.lead,v.id+' '+v.read+' '+v.decide]),
  ...assays.map(v=>[methodRoute(v.id),v.name,v.group+' · '+v.alias,v.measure]),
  ...D.cases.map(c=>['cases/'+c.slug,c.title,'Case study',c.id+' '+c.opening]),
  ...D.exercises.map(x=>['lab/'+x.id,x.title,x.lead,x.id+' '+x.method+' Python R Rust PyO3 Cargo Python + Rust']),
  ...D.formats.map(x=>['files/'+x.id,x.name,'File guide · '+x.unit]),
  ...D.guide.terms.map(x=>['lesson/'+x.lesson,x.name,x.definition]),
  ...region.genes.map(g=>['locus/'+g.name,g.name,'GRCh38 · '+g.id,g.gene]),
  ...D.sources.map(s=>['source-'+s.number,s.title,s.by+' · '+s.type,s.id+' '+s.doi+' '+s.pmid]),
].map(([route,title,note,body=''])=>({route,title,note,key:norm(title),hint:norm(note),body:norm(body)}));

function search() {
  const query=$('#lookup').value.trim(), token=norm(query);
  const list=token?searchItems.map(v=>{
    const weight=v.key===token?0:v.key.startsWith(token)?1:v.key.includes(token)?2:v.hint.includes(token)?3:v.body.includes(token)?4:5;
    return {...v,weight};
  }).filter(x=>x.weight<5).sort((a,b)=>a.weight-b.weight):searchItems.slice(0,7);
  const site=token&&siteRows.some(r=>r.search.includes(token));
  $('#results').innerHTML=`<p class="caption" aria-live="polite">${token?fmt(list.length)+' matches'+(list.length>45?' · showing first 45':''):'Jump to a section'}</p>`+
    lineList([...(site?[['histones/'+encodeURIComponent(query),'Search histone records for “'+query+'”','Variant, protein, site or modification']]:[]),
    ...list.slice(0,45).map(x=>[x.route,x.title,x.note])]);
}

function missing() {
  return heading('Page unavailable','This view could not be found','Search for a method, topic or file name.')+cta('home','Return to the atlas');
}
const finder=$('#finder');
function openSearch() {
  $('#lookup').value=''; search();
  finder.showModal();
  $('#lookup').focus();
}
function closeMenu() {
  $('#primary').classList.remove('visible');
  $('[data-act="menu"]').setAttribute('aria-expanded','false');
}
function render() {
  const hash=location.hash.slice(1) || 'home';
  if (hash==='main') return;
  let parts;
  try {parts=hash.split('/').map(decodeURIComponent);} catch {parts=['invalid'];}
  const [route,a,b]=parts;
  const sourceRoute=/^source-\d+$/.test(route);
  let view, bind=null, active=route;
  switch (route) {
    case 'home': view=home();break;
    case 'choose': view=choosePage(+a);bind=bindChoose;active='assays';break;
    case 'locus': view=locusPage();bind=()=>{
      bindLocus();
      if (region.genes.some(g=>g.name===a)) {$('#window').value=a;$('#window').dispatchEvent(new Event('change'));}
    };break;
    case 'accessibility':view=accessibility();bind=bindAtac;active='lessons';break;
    case 'histones':
      if (a==='counts') view=countingPage();
      else if (a==='labels') view=chemicalIndex();
      else {view=histonePage(a);bind=()=>bindHistones(a,b,parts[3]);}
      break;
    case 'methylation':{
      const tab=['compare','labels'].includes(a)?'methylation/'+a:'methylation';
      view=methylPage(tab);bind=a==='compare'?bindCg:a==='labels'?null:bindChemistry;break;
    }
    case 'structure':
      if (!a) {
        view=structurePage();bind=()=>{const m=calc.matrix(5000);paintMatrix($('#map-preview'),m,...m.centers[0]);};
      } else if(a==='matrix') {view=contactLab();bind=()=>bindMap(Number(b)-1);}
      else {view=methodPage(assayIndex[a]);active='assays';}
      break;
    case 'lessons':view=lessonsPage(a);break;
    case 'lesson':view=lessonPage(a);active='lessons';break;
    case 'practice':case 'labs':view=practicePage(route);active='practice';break;
    case 'lab':view=labPage(a);if(a==='X18') bind=bindProjection;active='practice';break;
    case 'cases': {
      const stage=Number(b||1);
      view=casePage(a,stage);active='practice';break;
    }
    case 'assays':
      if (!a||['compare','structure'].includes(a)) {view=assayPage(a,b);bind=()=>bindAssay(a);}
      else view=methodPage(assayIndex[a]);
      break;
    case 'files': view=formatsPage(a);bind=()=>{$('#format').onchange=e=>location.hash='files/'+e.target.value;};break;
    case 'glossary':view=glossaryPage();bind=()=>{$('#term-query').oninput=updateTerms;updateTerms();};break;
    case 'sources':view=sourcesPage();bind=()=>wireFilter(main,'#source-type,#source-query',updateSources);break;
    case 'methods': view=methodsPage();active='sources';break;
    case 'downloads':view=downloadsPage();break;
    default:
      if (sourceRoute&&D.sources[Number(route.slice(7))-1]) {
        const item=D.sources[Number(route.slice(7))-1];
        view=heading('Reference '+item.number,'Source record')+sourceCard(item).replace('id="source-','id="record-')+lineList([['sources','All references'],['methods','Methods and scope']]);
        active='sources';
      } else view=missing();
  }
  for (const d of $$('dialog[open]')) d.close();
  closeMenu();
  for (const el of $$('#primary a')) {
    if (el.hash==='#'+active) el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  }
  main.innerHTML=route==='home'?view:`<div class="wrap body">${view}</div>`;
  if (bind) bind();
  main.dataset.route=hash;
  document.title=(route==='home'?'':((sourceRoute?D.sources[Number(route.slice(7))-1]?.title:main.querySelector('h1')?.textContent)||'Reference')+' · ')+'Chromatin and epigenomics · Benjamin Lewis';
  main.focus({preventScroll:true});window.scrollTo(0,0);
}

document.addEventListener('click',e=>{
  const el=e.target.closest('a,button');
  if (!el) return;
  if (el.matches('.skip')) {e.preventDefault();main.focus();main.scrollIntoView();return;}
  if (el.dataset.source) {e.preventDefault();showSource(el.dataset.source);return;}
  if (el.matches('a[href^="#"]')) {
    const dialog=el.closest('dialog');
    if (dialog) dialog.close();
    if (el.hash===location.hash) {e.preventDefault();render();}
    return;
  }
  switch(el.dataset.act) {
    case 'close':el.closest('dialog').close(); break;
    case 'menu':el.setAttribute('aria-expanded',String($('#primary').classList.toggle('visible')));break;
    case 'print':window.print();break;
    case 'search':openSearch();break;
    case 'download':download(el.dataset.key);break;
  }
});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape'&&$('#primary').classList.contains('visible')) {closeMenu();$('[data-act="menu"]').focus();}
  if (e.key==='/'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!$('dialog[open]')&&!e.target.matches('input,textarea,select')) {e.preventDefault();openSearch();}
  if (finder.open) {
    const links=$$('#results a');
    if (e.key==='Enter' && e.target.id==='lookup') {e.preventDefault();links[0]?.click();}
    else if (e.key==='ArrowDown'||e.key==='ArrowUp') {
      e.preventDefault();
      const next=links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
      if (next<0) $('#lookup').focus(); else links[Math.min(next,links.length-1)]?.focus();
    }
  }
});
for (const dialog of $$('dialog')) dialog.addEventListener('click',e=>{
  if (e.target===dialog) {
    const r=dialog.getBoundingClientRect();
    if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
  }
});
$('#lookup').oninput=search;
// Include supporting details in print without expanding long reference tables.
window.addEventListener('beforeprint',()=>{
  for (const panel of $$('.reading details:not([open])')) {
    panel.dataset.printOpened='true';
    panel.open=true;
  }
});
window.addEventListener('afterprint',()=>{
  for (const panel of $$('details[data-print-opened]')) {
    panel.open=false;
    delete panel.dataset.printOpened;
  }
});
window.addEventListener('hashchange',render);
render();
