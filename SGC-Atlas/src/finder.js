const sections=[
  ['home','Overview'],['glands','Explore the glands'],['chapters','All chapters'],
  ['types','Compare tumor types'],['assays','Biomarkers and testing'],['hras','HRAS-mutant SGC'],
  ['studies','Compare clinical reports'],['actions','Dated US decisions'],['cases','Case walkthroughs'],
  ['labs','Reproducible labs'],['glossary','Glossary'],['sources','Sources and scope'],['downloads','Offline files']
];
function sectionMenu(){
  openDrawer(`<div class="jump">${sections.map(([route,name])=>anchor(route,name)).join('')}</div>`,'All sections');
}
const shortcuts=[
  ['hras','HRAS-mutant salivary gland cancer','Molecular focus','HRAS HRAS-m HRAS mutant H-RAS p.Q61R Q61R p.Gln61Arg'],
  ['studies/tip/fit','Tipifarnib in HRAS-mutant SGC','R115777 · Salivary cohort','tipifarnib R115777 R-115777'],
  ['studies/fit/tip','Darlifarnib in RAS-altered solid tumors','KO-2806 · FIT-001 · selected salivary cases','KO-2806 FIT-001 darlifarnib'],
  ['types/sc/accc','Secretory carcinoma','MASC · Historical terminology','MASC mammary analogue secretory carcinoma'],
  ['hras/mechanism','Membrane localization and farnesylation','Mechanism','FTI farnesyltransferase RAS'],
  ['hras/evidence','HRAS treatment evidence','Timeline · Published results and plans','darlifarnib KO-2806 proposed study'],
  ['labs/X09','Salivary response groups','Tipifarnib · Treated vs evaluable','tipifarnib R115777'],
  ['labs/X10','Audit the selected salivary cases','Darlifarnib · FIT-001','FIT-001 KO-2806 darlifarnib']
];
function findRecords(query){
  const key=clean(query);
  if(!key)return shortcuts.slice(0,5);
  const matches=[],seen=new Set();
  function add(route,title,context,terms='',detail=''){
    const score=route==='hras'&&['hras','hrasm','hrasmutant','pq61r','q61r','pgln61arg'].includes(key)?-1:
      clean(terms)===key||clean(title)===key?0:
      terms.split(' ').some(t=>clean(t)===key)?1:
      clean(title).includes(key)?2:clean(context+' '+terms).includes(key)?3:clean(detail).includes(key)?4:5;
    if(score<5)matches.push({route,title,context,score});
  }
  shortcuts.forEach(r=>add(...r));
  D.histology.forEach(r=>add('types/'+r.id,r.name,r.short+' · Tumor profile',r.short,r.tests+' '+r.pattern));
  D.studies.forEach(r=>add('studies/'+r.id,r.name,r.registry+' · Clinical report',r.registry,r.population+' '+r.selection));
  D.sites.forEach(r=>add('glands/'+r.id,r.name,'Anatomy',r.location,r.anatomy));
  D.chapters.forEach(r=>add('chapter/'+r.id,r.title,r.id+' · '+moduleTitle(r),r.id,r.lead+' '+r.body+' '+r.detail));
  D.cases.forEach(r=>add('cases/'+r.id,r.name,'Case · '+r.origin,'',r.lead));
  D.exercises.forEach(r=>add('labs/'+r.id,r.title,'Lab · '+r.origin,r.id,r.prompt+' Python R Rust PyO3 Cargo Python + Rust'));
  D.terms.forEach(r=>add('glossary/'+r.id,r.term,'Glossary · '+r.meaning));
  D.assays.forEach(r=>add('assays/'+r.id,r.name,'Assay',r.id,r.observation+' '+r.limit));
  D.actions.forEach(r=>add('actions',r.drug,r.date+' · US decision',r.target,r.population));
  sections.forEach(([route,name])=>add(route,name,'Section'));
  D.sources.forEach((r,i)=>add('source-'+(i+1),r.title,`[${i+1}] · ${r.author} · ${r.year}`,r.pmid+' '+r.doi,r.locator+' '+r.url));
  return matches.sort((a,b)=>a.score-b.score).filter(r=>{
    if(seen.has(r.route))return false;
    seen.add(r.route);return true;
  }).map(r=>[r.route,r.title,r.context]);
}
function searchResults(){
  const q=document.getElementById('query').value, results=findRecords(q);
  document.getElementById('summary').textContent=!clean(q)?'Try a topic':results.length?results.length+' results':'No matches. Try a gene, trial identifier or histology.';
  document.getElementById('matches').innerHTML=results.map(([route,title,context])=>
    `<a href="#${route}"><b>${fmt(title)}</b><small>${fmt(context)}</small></a>`).join('');
}
function search(){
  openDrawer(`<input type="search" id="query" aria-label="Search" autocomplete="off" placeholder="Gene, tumor, trial or term">
   <p class="small" role="status" id="summary"></p><div id="matches" class="jump"></div>`,'Search the atlas');
  searchResults();
}
function assays(id){
  const a=get('assays',id||'protein');
  if(!a)return missing();
  return intro('Molecular pathology','What does the test measure?','Choose a method to see the observation it supports. Then match the biological question to a report.')+
    `<div class="tabs">${D.assays.map(r=>chip('assays/'+r.id,r.name,r===a)).join('')}</div>
    <section class="panel"><div class="tag">Test interpretation</div><h2>${fmt(a.name)}</h2><p class="lead">${fmt(a.observation)}. ${cite(a.sources)}</p>
    ${note('Limit',a.limit)}${anchor('labs/X03','Change the RNA result')}</section>
    <section class="block">${section('Marker index','From marker to evidence','chapter/G15','Testing chapter')}
    <div class="cards">${[
      ['cases/duct','AR','Nuclear staining in ductal tumors','ar'],
      ['studies/her2/adc','HER2 and ERBB2','Expression, amplification and study definitions','her2 adc'],
      ['cases/fusion','ETV6 and NTRK','A rearrangement, its partner and a fusion report','trktest'],
      ['hras','HRAS','Exact allele, tissue pattern and clinical evidence','emc sdc hanna'],
      ['labs/X07','PIK3CA','Reverse a co-alteration question','sdc'],
      ['chapter/G08','MAML2','Fusion evidence in mucoepidermoid carcinoma','who anc'],
      ['chapter/G09','MYB and MYBL1','Molecular context in adenoid cystic carcinoma','who anc'],
      ['chapter/G10','NR4A3','Acinar differentiation and a mimic','who anc'],
      ['chapter/G13','PLAG1 and HMGA2','Evidence of origin in pleomorphic adenoma','origin']
    ].map(([route,name,desc,refs])=>`<article class="card">${anchor(route,name)}<p>${fmt(desc)} ${cite(refs)}</p></article>`).join('')}</div></section>`;
}
function downloads(){
  return intro('Offline library','Keep a local copy','These files are included in the reader. No connection is needed to use them. External articles and registries open online.')+
    `<div class="cards bundles">${[
      ['SGC-reference-guide.pdf','Reference guide','Chapters, case conclusions, worked exercises and linked references.'],
      ['SGC-evidence.zip','Evidence tables','CSV exports, field definitions and sources. Published aggregates and simulations are labeled separately.'],
      ['SGC-examples.zip','Reproducible exercises','Python, R, Rust and Python + Rust. Extract the archive for inputs, expected results and setup.']
    ].map(([name,title,desc])=>`<article class="card"><div class="tag">${name.split('.').at(-1)} · ${num(Math.ceil(atob(D.files[name]).length/1024))} KiB</div>
      <h3>${title}</h3><p>${desc}</p>${fileLink(name,'Download '+name.split('.').at(-1).toUpperCase())}</article>`).join('')}</div>
      <section class="block">${section('Data','Individual tables','labs','Open the labs')}
      <div class="actions">${Object.keys(D.files).filter(n=>n.endsWith('.csv')).sort().map(n=>fileLink(n,n)).join('')}</div></section>`;
}
