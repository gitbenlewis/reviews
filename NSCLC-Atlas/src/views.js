const parts=['The specimen','Molecular drivers','Tumor ecology','Treatment studies','Progression and evidence'];
const part=n=>n<=8?0:n<=17?1:n<=20?2:n<=27?3:4;
const chapterId=n=>String(n).padStart(2,'0');
const chapterLink=id=>link('chapter/'+id,id+' · '+get(D.chapters,id).title);
const jump=(path,label,summary='',serial='')=>`<a class="jump" href="#${path}">${serial?`<span class="serial">${esc(serial)}</span>`:''}<span><b>${esc(label)}</b>${summary?`<small>${esc(summary)}</small>`:''}</span><span class="arrow" aria-hidden="true">↗</span></a>`;
const titleBlock=(name,desc,top='')=>`${top||crumb(name)}<h1>${esc(name)}</h1><p class="lead">${esc(desc)}</p>`;
const studyLabel=t=>t.study+' · '+t.endpoint+' · '+t.cutoff.slice(0,4);
const targetLabel=t=>t.name+' · '+t.context;
const distribution = (label,value,width,detail='',active=false)=>`<div class="barline${active?' selected':''}"><span>${esc(label)}</span><b>${esc(value)}</b><span class="rail"><i style="width:${width}%"></i></span>${detail?`<small>${esc(detail)}</small>`:''}</div>`;
const field=(label,html)=>`<div class="field"><b>${esc(label)}</b><div>${html}</div></div>`;
const pair=(a,b)=>`<div class="pair">${a}${b}</div>`;
const panel=(body,cls='')=>`<div class="panel ${cls}">${body}</div>`;
const eyebrow=s=>`<p class="eyebrow">${esc(s)}</p>`;
const dropdown=(id,label,values,current)=>`<label class="control">${esc(label)}<select id="${id}">${values.map(([k,v])=>`<option value="${esc(k)}"${current===k?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const linkedTrials=t=>t.registry.split(' ').map(k=>get(D.registries,k));
const reports=D.trials.map(t=>({...t,studies:linkedTrials(t)}));
const drugList=D.drugs.map(d=>{
  const studies=d.reports?d.reports.split(' ').flatMap(k=>get(reports,k).studies):[];
  return {...d,studies:[...new Set(studies)]};
});
function options(items,key){
  const values=items.flatMap(t=>t[key]??t.studies.map(s=>s[key]));
  return [...new Set(values)].sort().map(s=>[s,s]);
}
function searchable(r){
  const {studies=[],...row}=r;
  return [...Object.values(row),...studies.map(s=>s.phase+' '+s.sponsor)].join(' ').toLowerCase();
}
const reportURL=t=>{
  const partner={ada:'laura',laura:'pac',fla:'flaos',flaos:'fla',cm:'cmos',pathcr:'cm',cmos:'cm',neo:'cm',
    pac:'laura',kn:'kn5',kn5:'kn',pap:'fla',alex:'alexos',alexos:'alex',ret:'ros',kras:'braf',
    her:'nrg',nrg:'ntrk',braf:'kras',ros:'ret',met:'braf',ntrk:'nrg'};
  return 'trials/'+t.id+'/'+partner[t.id];
};
const related={
  '10':['Ras-atlas/#switch','Follow the RAS switch'],
  '09':['RTK-Atlas/#kit','Compare another receptor kinase'],
  '17':['p53-atlas/','Explore p53 in cancer'],
  '30':['clinical_trial_data/CDISC_Interactive_Masterclass.html','Trace clinical trial data'],
  '16':['PDAC-Atlas/','Compare pancreatic ductal adenocarcinoma']
};
const network='https://gitbenlewis.github.io/reviews/';
function home(){
  return `<section class="hero">
    <div class="intro"><div class="kicker"><i></i>Thoracic oncology <span> / </span> Interactive atlas</div>
    <h1>Non-small cell<br>lung cancer</h1>
    <p class="lead">Follow a lung biopsy from tissue to sequence. See how the sample, the assay and the people in a trial shape what a result means.</p>
    <div class="row">${button('cases/specimen','Trace a biopsy  →',true)}${button('chapters','Browse 32 chapters')}</div>
    <p class="fine">Reviewed 28 December 2026</p></div>
    <a class="plate" href="#labs/anatomy" aria-label="Explore the anatomy of the lung">${D.lung}<span class="plateLink">Explore anatomy <b>↗</b></span></a>
  </section>
  <section class="feature">
    <div><div class="kicker"><i></i>Featured lab &nbsp; / &nbsp; RNA testing</div>
    <h2>36 findings. Which denominator?</h2><p>Some samples failed sequencing. Include or exclude those attempts to see how the answer changes. ${ref('rna')}</p>
    ${link('labs/rna','Follow the sample flow  →','textLink')}</div>
    <div class="preview"><div aria-live="polite" id="preview"></div><div class="row">
    <button data-preview="attempted" aria-pressed="true">All attempts</button><button data-preview="successful" aria-pressed="false">Successful tests</button></div></div>
  </section>
  <section><div class="sectionhead"><h2>Choose a case</h2>${link('cases','All cases →')}</div>
  <div class="casegrid">${D.cases.map((r,i)=>jump('cases/'+r.id,r.title,'','0'+(i+1))).join('')}</div></section>
  <section><h2>Reference desks</h2><div class="grid">
  ${jump('targets','Molecular targets','From EGFR variants to surface antigens.')}
  ${jump('trials','Study comparisons','Put two analysis populations side by side.')}
  ${jump('actions','US regulatory decisions','Read dated indications and limits.')}
  ${jump('drugs','Drug index','Find mechanisms and the relevant study arms.')}
  ${jump('exercises','Python, R, Rust and Python + Rust','Rebuild ten calculations from fixed inputs.')}
  ${jump('downloads','Field guide and data','Save the illustrated PDF and evidence tables.')}</div></section>`;
}
function preview(key){
  const n=get(D.flow,'positive').count, d=get(D.flow,key).count;
  document.querySelector('#preview').innerHTML=`<strong>${pct(n,d)}</strong><span>${n} / ${d}<small>${key==='attempted'?'22 coverage failures included':'22 coverage failures excluded'}</small></span>`;
  document.querySelectorAll('[data-preview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.preview===key));
  document.querySelector('.feature .textLink').href='#labs/rna/'+key;
}
main.addEventListener('click',e=>{
  if(e.target.dataset.preview)preview(e.target.dataset.preview);
});
function chapters(){
  return titleBlock('The course','Read in sequence or choose a question. Each chapter includes a worked interpretation and two questions with explanations.')+
    parts.map((name,i)=>`<section><h2>${name}</h2><div class="list">${D.chapters.filter(c=>part(+c.id)===i).map(c=>jump('chapter/'+c.id,c.title,c.lead,c.id)).join('')}</div></section>`).join('');
}
function chapter(c){
  const n=+c.id, adjacent=(d,label)=>n+d>0&&n+d<=D.chapters.length?button('chapter/'+chapterId(n+d),label):button('chapters','All chapters');
  const targets=D.targets.filter(t=>t.chapter===c.id);
  return `${crumb(link('chapters','Chapters'),parts[part(n)],c.id+' of 32')}
    <article class="reading"><div><h1>${esc(c.title)}</h1><p class="lead">${esc(c.lead)}</p>
      <p>${esc(c.body)} ${ref(c.sources)}</p><p>${esc(c.detail)} ${ref(c.sources)}</p></div>
      <aside>${eyebrow('Investigate')}${jump(c.route,c.action)}
      ${targets.length?'<h3>Target notes</h3><div class="row">'+targets.map(t=>button('targets/'+t.id,t.id)).join('')+'</div>':''}
      ${related[c.id]?'<p class="sub">Related review · Online<br>'+external(network+related[c.id][0],related[c.id][1])+'</p>':''}
      ${link('sources','Source directory')} ${ref(c.sources)}</aside>
    </article>
    <section class="interpret"><h2>Work through the evidence</h2>
      ${field('Question',esc(c.prompt))}${field('Interpretation',esc(c.interpretation)+' '+ref(c.sources))}${field('Limit',esc(c.limit))}</section>
    ${questions(c.id)}
    <div class="row next">${adjacent(-1,'← Previous')}${button('chapters','Contents')}${adjacent(1,'Next chapter →')}</div>`;
}
function cases(id,step){
  const c=get(D.cases,id);
  if(!c)return titleBlock('Case routes','Start from a specimen, compare study designs or audit a figure. Clinical histories are fictional.')+
    `<div class="list">${D.cases.map((x,i)=>jump('cases/'+x.id,x.title,x.history,chapterId(i+1))).join('')}</div>`;
  const steps=D.steps.filter(x=>x.route===c.id), item=get(steps,c.id+'-'+step)||steps[0], i=steps.indexOf(item);
  return titleBlock(c.title,c.history,crumb(link('cases','Cases'),c.type))+
    `<div class="caseview"><aside>${eyebrow('Steps in this case')}${steps.map((s,j)=>link('cases/'+id+'/'+(j+1),chapterId(j+1)+'   '+s.title,i===j?'selected':'')).join('')}</aside>
    <div class="panel"><p class="eyebrow">${c.type} · Step ${i+1} of ${steps.length}</p><h2>${item.title}</h2><p>${item.finding}</p>
    <details class="reveal"><summary>${item.question}</summary><p>${item.answer} ${ref(item.sources)}</p></details>
    ${jump(item.destination,item.action)}
    <div class="row next">${button('cases/'+id+'/1','Restart')}${i+1<steps.length?button('cases/'+id+'/'+(i+2),'Next step →',true):button('cases','More cases →',true)}</div></div></div>`;
}
const measureList=()=>D.measures.map(r=>field(r.term,esc(r.definition)+' '+ref(r.sources))).join('');
function trialPanel(t){
  const extra=D.burden.filter(x=>x.trial===t.id);
  const follow=D.trials.filter(s=>s.study===t.study&&s.id!==t.id);
  return panel(`${eyebrow(t.setting+' · '+t.marker)}<h2>${t.study}</h2><div class="result"><small>${t.endpoint}</small><b>${t.result}</b><span>${t.uncertainty}</span></div>
    ${field('Population',t.eligibility)}
    ${field('Group A · n = '+t.n1,t.intervention)}
    ${field(t.n2?'Group B · n = '+t.n2:'Design',t.control)}
    ${field('Outcome',t.assessment)}${field('Cutoff',t.cutoff)}${field('Observation',t.followup)}
    ${field('Read carefully',t.interpretation+' '+ref(t.sources))}
    ${extra.map(r=>`<div class="note"><b>${r.measure}</b><p>${r.population}</p><strong>${r.value}</strong><p>${r.interpretation} ${ref(r.sources)}</p></div>`).join('')}
    ${follow.length?field('Same trial',follow.map(r=>link('trials/'+t.id+'/'+r.id,r.endpoint+' · '+r.cutoff)).join('<br>')):''}
    ${field('Registry',t.registry.split(' ').map(n=>{const r=get(D.registries,n);return external(r.url,n)+' · '+r.phase+'<br><small>'+esc(r.sponsor)+' · record '+r.updated+'</small>'}).join('<br>'))}
    ${D.actions.filter(a=>a.trial===t.id).map(a=>link('actions/'+a.id,'US decision · '+a.date)).join('')}`,'study');
}
function compare(a,b){
  const first=get(D.trials,a)||D.trials[0],second=get(D.trials,b)||D.trials[first===D.trials[1]?0:1];
  const group=(key,t)=>dropdown(key,'Report '+key.slice(-1),D.trials.map(r=>[r.id,studyLabel(r)]),t.id);
  const same=first.registry===second.registry;
  const diff=['setting','marker','endpoint','cutoff'].filter(k=>first[k]!==second[k]).map(k=>({setting:'clinical setting',marker:'selection',endpoint:'endpoint',cutoff:'cutoff'})[k]);
  return titleBlock('Compare trial reports','Read group A first in every estimate. These are selected historical analyses. The date belongs to the analysis, not the publication.',crumb(link('trials','Trials'),'Compare'))+
  pair(group('reportA',first),group('reportB',second))+
  `<div class="note" role="status"><b>${first===second?'Same report selected twice.':same?'Same trial. Participants can overlap.':'Separate studies. No randomized comparison between columns.'}</b>
  ${diff.length?'Differences include '+diff.join(', ')+'. ':''}${[first,second].some(t=>t.id==='alex')?'Brain response uses a restricted imaging population. ':''}Check eligibility, assessment and time origin.</div>
  <details class="reveal"><summary>How to read the measures</summary>${measureList()}</details>
  ${pair(trialPanel(first),trialPanel(second))}<div class="row">${button('trials','All reports')}${button('drugs','Drug index')}${button('actions','US decisions')}</div>`;
}
function filterForm(label,items,keys){
  return `<div class="filters"><label class="control">Find ${label}<input type="search" id="filter" placeholder="Type to narrow the list"></label>
    ${keys.map(([k,l])=>dropdown('filter-'+k,l,[['','All'],...options(items,k)],'')).join('')}
    <button id="clear" type="button">Clear filters</button></div><p class="sub" id="matches" role="status"></p><div class="list" id="records"></div>`;
}
function filters(items,keys,show){
  const input=document.querySelector('#filter');
  const select=keys.map(k=>document.getElementById('filter-'+k));
  function update(){
    const terms=input.value.toLowerCase().trim().split(/\s+/);
    const found=items.filter(r=>{
      const match=study=>select.every((el,i)=>!el.value||(r[keys[i]]??study[keys[i]])===el.value);
      // A drug can occur in trials with different sponsors and phases.
      if(!(r.studies?.length?r.studies.some(match):match({})))return false;
      const text=searchable(r);
      return terms.every(w=>text.includes(w));
    });
    document.querySelector('#records').innerHTML=found.map(show).join('');
    document.querySelector('#matches').textContent=found.length?found.length+' of '+items.length+' records':'No match. Clear a filter or try another term.';
  }
  input.oninput=update;
  select.forEach(el=>el.onchange=update);
  document.querySelector('#clear').onclick=()=>{input.value='';select.forEach(s=>s.selectedIndex=0);update();input.focus()};
  update();
}
const trialJump=t=>jump(reportURL(t),studyLabel(t),t.intervention+' · '+t.marker+' · '+t.registry);
function trials(){
  return titleBlock('Study reports','Open a report with a related analysis, then change either column. Several rows share a study. Use the registry ID to recognize overlapping participants.')+
    `<div class="row">${button('trials/ada/laura','Start with EGFR →',true)}${button('drugs','Drug index')}${button('actions','US decisions')}${button('measures','How to read the measures')}${button('chapter/30','Read about safety')}</div>`+
    filterForm('reports',reports,[['setting','Setting'],['endpoint','Endpoint'],['phase','Trial phase'],['sponsor','Lead sponsor']]);
}
function targets(t){
  if(!t)return titleBlock('Molecular targets','Search by gene or alias. Separate the test from the biological hypothesis and the evidence available for it.')+
    `<div class="row">${button('labs/signals','Pathway map')}${button('labs/structure','EGFR structures')}${button('drugs','Drug index')}</div>`+filterForm('targets',D.targets,[['family','Family']]);
  return titleBlock(t.name,t.role,crumb(link('targets','Targets'),t.family))+
    pair(panel(field('Measurement',t.test)+field('Context',t.context)+field('Evidence',t.evidence+' '+ref(t.sources))+field('Limit',t.limit)),
    `<div>${eyebrow('Follow the evidence')}${jump('chapter/'+t.chapter,get(D.chapters,t.chapter).title)}
    ${t.trial?trialJump(get(D.trials,t.trial)):''}${t.id==='EGFR'?jump('labs/structure','Rotate the kinase'):''}
    ${t.id==='TROP2'?jump('actions/dato','Read the US notice'):''}
    ${jump('targets','All targets')}</div>`);
}
function actions(id){
  const a=get(D.actions,id);
  const top=titleBlock('US regulatory decisions','Selected FDA actions in non-small cell lung cancer. Each row describes the decision on that date. This timeline does not establish current labeling or availability.');
  if(!a)return top+`<div class="list">${[...D.actions].reverse().map(r=>jump('actions/'+r.id,r.drug,r.date+' · '+r.category)).join('')}</div>${button('chapter/31','How to interpret an action')}`;
  return titleBlock(a.drug,a.category+' · United States · '+a.date,crumb(link('actions','US decisions'),'Historical notice'))+
    pair(panel(field('Lung indication',a.scope)+field('Reading note',a.detail+' '+ref(a.sources))),
    `<div>${a.trial?trialJump(get(D.trials,a.trial)):jump('targets/TROP2','See the binding target')}${jump('chapter/31','How to read dated actions')}${jump('actions','All US decisions')}</div>`)+
    '<p class="sub">This is a historical action. Check later notices and the current official label for subsequent changes.</p>';
}
function drugs(t){
  if(!t)return titleBlock('Drug index','Selected agents and regimens in the evidence tables. Search by a drug, binding target or modality. Phase and sponsor refer to the linked trial records. Agents with no linked trial appear only when both filters are clear.')+
    filterForm('drugs',drugList,[['mechanism','Modality'],['target','Target'],['phase','Trial phase'],['sponsor','Lead sponsor']]);
  return titleBlock(t.name,t.mechanism+' · '+t.target,crumb(link('drugs','Drugs'),'Mechanism'))+
    `<div class="note">${t.note} ${ref(t.sources)}</div>`+
    (t.reports?t.reports.split(' ').map(id=>trialJump(get(D.trials,id))).join(''):t.id==='gef'?jump('labs/structure','Examine experimental structures'):jump('actions/dato','Read the dated US decision'));
}
function exercises(id){
  const x=get(D.exercises,id);
  if(!x)return titleBlock('Ten calculations','Choose Python, R, Rust or Python + Rust. The first exercise uses study counts. The others use synthetic data. Open an exercise to see the expected values.')+
    download('NSCLC-examples.zip')+`<div class="list">${D.exercises.map(e=>jump('exercises/'+e.id,e.title,e.input,chapterId(e.id))).join('')}</div>`;
  const results=D.expected.filter(r=>r.exercise===x.id);
  const lab=['rna','oncoprint','landscape','purity','rna','mixture','mixture','survival','liquid','timeline'][+x.id-1];
  return titleBlock(x.title,x.input,crumb(link('exercises','Exercises'),'Exercise '+x.id))+
    pair(panel(`${eyebrow('Try it')}<p>${esc(x.task)}</p><details class="reveal"><summary>Check your interpretation</summary><p>${esc(x.answer)} ${ref(x.sources)}</p></details>
    <div class="note">${esc(x.caveat)}</div>${button('labs/'+lab,'Open related lab →')}`),
    panel(eyebrow('Expected output')+results.map(r=>field(r.measure,esc(r.value))).join('')+'<p class="sub">Fractions use the 0–1 scale. Values are printed to six decimals.</p>'))+
    `<example-code exercise="${esc(x.id)}">${download('NSCLC-examples.zip')}</example-code><div class="row">${button('exercises/'+(+x.id%10+1),'Next exercise →')}</div>`;
}
function sources(){
  return titleBlock('Evidence and scope','Selected primary studies, method papers and dated regulatory records. Follow a source to its locator and the pages that use it.')+
    `<details class="reveal"><summary>How to use this edition</summary>
    <p>Reviewed on 28 December 2026. This is a focused educational review of non-small cell lung cancer, with selected reports available by that date. It is not a systematic review, a treatment guide or a complete list of current regulatory indications.</p>
    <p>Reports keep their original eligibility, follow-up and analysis dates. The US timeline describes dated decisions. Evidence tables contain published aggregates and derived calculations. Fictional histories and simulated profiles teach interpretation. None describes an individual patient.</p>
    <p>Author and study links require internet access. The text, structure data, figures, exercises and downloads work offline. ${link('downloads','Get the tables')} or ${link('trials','browse registry links')}.</p></details>`+
    filterForm('sources',D.sources,[['kind','Evidence type']]);
}
const tableNotes={
  sources:'Bibliography and evidence locators',measures:'Terms for interpreting clinical results',trials:'One report population and endpoint per row',registries:'Study identifiers and sponsor snapshots',burden:'Safety, surgery and participant reports',actions:'Selected US decisions by date',flow:'RNA attrition, observed counts',landscape:'Two TCGA series and event definitions',landmark:'TRACERx surgery and relapse counts',targets:'Genes, assays and limits',drugs:'Mechanisms and cohort links',models:'EGFR coordinate provenance',contacts:'Nearest modeled heavy atoms, in angstroms',exercises:'Calculations and interpretation',cases:'Teaching routes',steps:'Case observations',chapters:'Course text and links',questions:'Question bank and explanations'
};
function downloads(){
  return titleBlock('Take the atlas offline','All files below are embedded in this page. The reference guide includes cited readings, worked figures and a question key.')+
    `<div class="grid">${[['NSCLC-reference-guide.pdf','Illustrated field guide'],['NSCLC-evidence.zip','Evidence tables and dictionary'],['NSCLC-examples.zip','Python, R, Rust and Python + Rust']].map(([name,label])=>panel('<h3>'+label+'</h3>'+download(name)+'<p class="sub">'+Math.round(D.files[name].bytes.length*.75/1024)+' KiB</p>')).join('')}</div>
    <example-code></example-code><h2>Individual tables</h2>${Object.entries(tableNotes).map(([k,label])=>field(label,download(k+'.csv'))).join('')}
    <div class="note">Source IDs in each table join to sources.csv. Open identifier fields as text in spreadsheet programs to retain leading zeros. Source links require internet access. ${link('sources','Read the review scope')}.</div>`;
}
function indexRecords(){
  const entries=[];
  const add=(data,section,name)=>data.forEach(r=>{
    const label=name(r);
    const url=section==='trials'?reportURL(r):section+'/'+r.id;
    const extra=section==='trials'?D.burden.filter(x=>x.trial===r.id):section==='chapter'?D.questions.filter(x=>x.chapter===r.id):section==='cases'?D.steps.filter(x=>x.route===r.id):[];
    const refs=new Set([r,...extra].flatMap(x=>(x.sources||'').split(' ')));
    const keywords=[r,...extra].map(searchable).join(' ')+(section==='exercises'?' python r rust pyo3 cargo':'');
    entries.push({label,url,section,refs:[...refs],keywords});
  });
  add(D.chapters,'chapter',r=>r.id+' · '+r.title);
  add(labs,'labs',t=>t.title);
  add(D.cases,'cases',t=>t.title);
  add(D.targets,'targets',targetLabel);
  add(drugList,'drugs',r=>r.name);
  add(reports,'trials',studyLabel);
  entries.push({label:'How to read the measures',url:'measures',section:'trials',
    refs:D.measures.flatMap(m=>m.sources.split(' ')),keywords:D.measures.map(searchable).join(' ')});
  add(D.actions,'actions',t=>t.drug+' · '+t.date);
  add(D.exercises,'exercises',t=>t.title);
  add(D.sources,'sources',r=>r.title);
  return entries;
}
const finder=document.querySelector('#finder'), query=document.querySelector('#query');
function search(){
  const text=query.value.trim().toLowerCase(),terms=text.split(/\s+/);
  const score=x=>x.label.toLowerCase().startsWith(text)?0:x.label.toLowerCase().includes(text)?1:2;
  const matches=records.filter(r=>terms.every(w=>r.keywords.includes(w))).sort((a,b)=>score(a)-score(b));
  document.querySelector('#hits').innerHTML=matches.length?matches.map(x=>jump(x.url,x.label,x.section)).join(''):'<p>No match. Try a gene symbol, study name or registry ID.</p>';
  document.querySelector('#hits').scrollTop=0;
}
document.querySelector('#search').onclick=()=>{finder.showModal();query.value='';search();query.focus()};
query.oninput=search;
query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();document.querySelector('#hits a')?.click()}};
finder.addEventListener('click',e=>{if(e.target.closest('a'))finder.close()});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!finder.open&&!e.target.matches('input,select,textarea')){
    e.preventDefault();document.querySelector('#search').click();
  }
});
function views(section,id,rest){
  switch(section){
    case 'home':return home();
    case 'chapter':if(get(D.chapters,id))return chapter(get(D.chapters,id));break;
    case 'chapters':return chapters();
    case 'cases':return cases(id,rest[0]);
    case 'measures':return titleBlock('How to read the measures','Start with the population. Then check the clock, the event and who assessed it.',crumb(link('trials','Trials'),'Methods'))+
      panel(measureList())+'<div class="row">'+button('trials','All reports')+button('labs/survival','Build a survival curve')+'</div>';
    case 'trials':return id?compare(id,rest[0]):trials();
    case 'drugs':return drugs(get(D.drugs,id));
    case 'targets':return targets(get(D.targets,id));
    case 'actions':return actions(id);
    case 'labs':return labView(id,rest);
    case 'exercises':return exercises(id);
    case 'sources':return sources();
    case 'downloads':return downloads();
  }
  return '<h1>Page unavailable</h1>'+button('home','Return to the atlas');
}
function bind(section,id,rest){
  if(section==='home')preview('attempted');
  if(section==='trials'&&id){
    for(const el of main.querySelectorAll('select'))el.onchange=()=>{
      const path='trials/'+document.getElementById('reportA').value+'/'+document.getElementById('reportB').value;
      switchView(path,el.id);
    };
  }
  if(section==='labs'&&id)bindLab(id,rest);
  if(document.querySelector('#filter')){
    if(section==='trials')filters(reports,['setting','endpoint','phase','sponsor'],trialJump);
    if(section==='sources')filters(D.sources,['kind'],s=>jump('sources/'+s.id,s.title,s.author+' · '+s.year+' · '+s.kind,'['+(D.sources.indexOf(s)+1)+']'));
    if(section==='targets')filters(D.targets,['family'],t=>jump('targets/'+t.id,t.name,t.role));
    if(section==='drugs')filters(drugList,['mechanism','target','phase','sponsor'],t=>jump('drugs/'+t.id,t.name,t.target+' · '+t.mechanism));
  }
}
