const main=$('#content');
const dialog=$('#search-box');
let currentLab,originalPage;
function tile(path,label,title,subtitle,extra=''){
  return `<a class="tile ${extra}" href="#${E(path)}">${eyeline(label)}<h3>${E(title)}</h3><p>${E(subtitle)}</p>${arrow}</a>`;
}
function home(){
  return `<div class="opening clinical-lead">
    ${eyeline('Published evidence · Measurable residual disease')}
    <h1>Randomization <em>before or after detection</em></h1>
    <p class="lede">DYNAMIC tested a strategy for using circulating tumor DNA (ctDNA). IMvigor011 tested treatment in eligible people with detectable ctDNA. The ${paper('imvigor011-2025','357 who stayed negative')} under surveillance were never the placebo group.</p>
  </div>${contrast()}
  <p class="cohort-caption">The trials estimated different effects in different cancers. Their survival estimates cannot rank the two interventions. ${weakLink('studies','All clinical studies')}</p>
  <section class="opening-case"><div>
    ${eyeline('Fictional case  /  P01')}
    <h2>A gap in surveillance</h2>
    <p>Plasma carries fragments of cell-free DNA (cfDNA). The portion that comes from a tumor is circulating tumor DNA (ctDNA). On day 30 after surgery a plasma test detects no ctDNA. A missed visit on day 90 leaves a gap before the first positive result.</p>
    ${refline(['nci-ctdna','origin'])}
    <p>Detection on day 150 precedes the positive scan by 60 days. That interval measures lead time. It provides no estimate of survival under an earlier intervention.</p>
    <div class="button-row">${linkButton('lab/4','Explore the timeline')}${weakLink('capstone','Review the evidence')}</div>
  </div><div class="case-outcome">
    ${eyeline('Days after surgery')}
    <ol class="visit-track"><li><b>30</b><span>Plasma test</span><strong>Undetected</strong></li>
      <li class="absent"><b>90</b><span>Scheduled draw</span><strong>Not collected</strong></li>
      <li class="found"><b>150</b><span>Plasma test</span><strong>Detected</strong></li>
      <li class="found"><b>210</b><span>Imaging</span><strong>Positive scan</strong></li></ol>
  </div></section>
  <div class="hero"><div class="opening">${eyeline('Fictional sampling model')}
    <h2>One expected target can still mean an empty sample</h2>
    <p class="lede">With 1,000 independent templates and a target probability of 0.001 per template, the chance of sampling none is 36.77%. This is a probability calculation, separate from clinical assay performance.</p>
    <div class="button-row">${linkButton('lab/1','Sampling probabilities')}${weakLink('lessons','Review topics')}</div></div>
    <figure>${plasmaPlate()}<figcaption>Cell-free DNA fragments in blood · Schematic without a measurement scale</figcaption></figure></div>
  ${sepHead('Interactive analyses','From a sample to a decision',weakLink('labs','All analyses'))}
  <div class="grid3">
    ${tile('lab/1','Detection','Independent templates','A small sample can miss a rare target. A sampling model quantifies that chance under explicit assumptions.')}
    ${tile('lab/5','Prognosis','Predictive values','Prediction depends on a defined population, a reference outcome and a time horizon.')}
    ${tile('lab/8','Clinical utility','Treatment assignment','Trials compare actions in defined groups. The timing of assignment determines which effect can be estimated.')}
  </div>
  <div class="reader-note">${eyeline('Scope and evidence')}<p>This review covers selected solid tumors and acute myeloid leukemia (AML). It cannot interpret an individual test or guide care. The fictional records and published studies are separate.</p>${weakLink('method','Evidence selection')}</div>`;
}
function lessonList(){
  return intro('Review','Topics','From the origin of a plasma signal to comparative evidence for clinical decisions.')+
    D.units.map(u=>`<section class="unit"><div><h2>${E(u.title)}</h2><p>${E(u.summary)}</p>${weakLink('lab/'+u.lab,byID(D.labs,u.lab).title)}</div>
    <div class="link-list">${D.lessons.filter(l=>l.unit===u.id).map(l=>`<a href="#lesson/${l.id}"><span>${E(l.title)}</span>${arrow}</a>`).join('')}</div></section>`).join('')+
    pager(null,['cases','Case studies']);
}
function lessonPage(l){
  const u=unitOf(l),labs=D.labs.filter(b=>b.lesson===l.id);
  const relevant=labs.length?labs:[byID(D.labs,u.lab)];
  return crumb('lessons','Topics',u.title)+intro(l.fictional?'Worked illustration and evidence':'Review',l.title,l.lead)+
    `<div class="columns"><article class="prose">
      <p>${E(l.idea)}</p>${l.fictional?fictional():''}<p>${E(l.example)}</p>
      <p>${E(l.method)}</p>${l.id===23?endpointBasis():evidencePoint(l.refs[0])}${refline(l.refs)}
    </article><aside class="rail-links">
      ${relevant.map(b=>nextTo('Interactive analysis',b.prompt,'lab/'+b.id,b.title)).join('')}
      ${weakLink('glossary','Glossary')}
    </aside></div>`+pager(l.id>1?['lesson/'+(l.id-1),D.lessons[l.id-2].title]:['lessons','All topics'],
      D.lessons[l.id]?['lesson/'+(l.id+1),D.lessons[l.id].title]:['cases','Case studies']);
}
function labList(){
  return intro('Methods','Interactive analyses','The models below link sampling assumptions, study populations and clinical outcomes. Each link retains the selected inputs.')+
    `<div class="grid3">${D.labs.map(l=>tile('lab/'+l.id,l.kind,l.title,l.prompt)).join('')}</div>`;
}
function exercise(id){
  const ex=byID(D.exercises,id);
  if(!ex)return '';
  return `<details class="code-example"><summary>Reproduce the calculation · Python, R, Rust or Python + Rust</summary>
    ${fictional()}<h3>${E(ex.title)}</h3><p>${E(ex.method)}</p>
    ${id===8?'<p>The code uses an invented 100-person example to isolate the two designs. It does not recompute results from the clinical trials.</p>':'<p>The code opens with the archive’s example inputs. It runs separately from the controls above.</p>'}
    <example-code exercise="${id}"></example-code>
    ${dl([['Expected',ex.expected],['Sensitivity analysis',ex.try],['Boundary',ex.limit]])}
    ${weakLink('downloads','Download the full examples')}</details>`;
}
function labPanel(id,params){
  const model=labModel(id,params);
  currentLab={id,state:model.state};
  return `<div class="controls">
    <div class="ctrl-head">${id<7?fictional():typeLabel('Published evidence')}<button class="small" data-reset>Reset analysis</button></div>
    ${model.controls}
    <div class="permalink"><button data-permalink class="small">Copy analysis link</button><span id="copy-report" role="status"></span></div>
    <p class="caption">The address holds the current inputs. Changes apply only to this analysis.</p>
  </div>
  <article class="lab-result">
    ${model.changed?`<p class="adjusted">${E(model.changed)}</p>`:''}
    ${model.view}
  </article>`;
}
function labPage(l,params){
  const i=l.id;
  return crumb('labs','Analyses',l.kind)+intro(i<7?'Fictional model':'Published evidence',l.title,l.prompt)+
    `<section class="lab" aria-label="Interactive analysis">${labPanel(i,params)}</section><div id="live-lab" class="sr" role="status"></div>
    <div class="after-lab"><details><summary>${E(l.detail)}</summary><p>${E(l.interpretation)}</p>${refline(l.refs)}</details>
    ${exercise(i)}
    <div class="button-row">${weakLink('lesson/'+l.lesson,byID(D.lessons,l.lesson).title)}</div></div>`+
    pager(i>1?['lab/'+(i-1),D.labs[i-2].title]:['labs','All analyses'],D.labs[i]?['lab/'+(i+1),D.labs[i].title]:['cases','Case studies']);
}
function studyList(){
  return intro('Evidence  /  Study designs','Studies','The two strategy trials assigned care before the result. ALTAIR and IMvigor011 randomized selected participants after a positive test. The 2016 cohort followed marker groups without assigning treatment.')+
    `<div class="grid3">${D.studies.map(s=>tile('study/'+s.study_id,design[s.design],s.name,s.question)).join('')}
    ${tile('lab/7','Definitions','From plasma to AML','Compare specimen, units and observation windows across five measurement settings.','tinted')}</div>
    ${sepHead('Report map','Reports by study')}
    ${D.studies.map(s=>{
      const rows=D.results.filter(r=>r.study_id===s.study_id);
      return `<div class="report-row"><h3>${E(s.name)}</h3><div>${uniq(rows.map(r=>r.report_id)).map(report=>{
        const matches=rows.filter(r=>r.report_id===report);
        return `<details><summary>${E(matches[0].report)} · ${matches.length} results</summary>${endpointLinks(matches)}</details>`;
      }).join('')}</div></div>`;
    }).join('')}${pager(['lab/8','Compare assignment'],['method','Read the methods'])}`;
}
function endpointLinks(rows){
  return `<div class="link-list">${rows.map(r=>`<a href="#${E(resultURL(r))}"><span>${E(r.endpoint)}<small>${E(r.report)} · ${E(r.population)} · ${E(r.horizon)}</small></span>${arrow}</a>`).join('')}</div>`;
}
function studyPage(s){
  return crumb('studies','Studies',design[s.design])+intro(s.setting,s.name,s.question)+
    `<div class="columns"><div>
    ${dl([['Registry',s.registry||'No registry identified'],['Eligibility',s.eligibility],['Sampling',s.sampling]])}
    <h2>Study population</h2>${participantFlow(s,s.design==='cohort'?'analysis':'random')}${studySources(s)}
    ${observation('Limit on the claim',s.limitation)}
    ${refline(s.source_ids)}${s.study_id==='dynamic3'?endpointBasis():''}<h2>Outcomes by population</h2>${endpointLinks(D.results.filter(r=>r.study_id===s.study_id))}</div>
    <aside class="rail-links">${nextTo('Participant groups','Inspect the meaning of each count. Several rows can describe the same people.','lab/8?study='+s.study_id,'Treatment assignment')}
    ${nextTo('Endpoints','Compare the evidence for each outcome under the correct population and time horizon.','lab/9?study='+s.study_id,'Endpoint comparisons')}</aside></div>`;
}
function casesPage(){
  return intro('Evidence in context','Case studies','These examples connect observations to the limits of inference. The first two use fictional measurements and outcomes. The third compares published studies.')+
    `<div class="grid3">${D.cases.cases.map(c=>tile('case/'+c.id,'Case '+c.id,c.title,c.story)).join('')}</div>
    <section class="cap-call">${eyeline('Integrated case study')}<h2>${E(D.cases.capstone.title)}</h2><p>${E(D.cases.capstone.intro)}</p>${linkButton('capstone','Explore the evidence')}</section>`;
}
function casePage(c){
  const i=D.cases.cases.indexOf(c);
  return crumb('cases','Case studies','Case '+c.id)+intro(c.id==='C'?'Clinical evidence':'Fictional example',c.title,c.story)+
    `<div class="columns"><article class="prose">
      <p><strong>${E(c.finding)}</strong></p><p>${E(c.interpretation)}</p><p>${E(c.key)}</p>${refline(c.refs)}
    </article><aside class="rail-links">${eyeline('Related analyses')}
    <div class="link-list">${c.steps.map(([id,label])=>`<a href="#lab/${id}"><span>${E(label)}</span>${arrow}</a>`).join('')}</div></aside></div>`+
    pager(i?['case/'+D.cases.cases[i-1].id,D.cases.cases[i-1].title]:['cases','All cases'],i+1<D.cases.cases.length?['case/'+D.cases.cases[i+1].id,D.cases.cases[i+1].title]:['capstone',D.cases.capstone.title]);
}
function capstone(){
  const c=D.cases.capstone;
  return crumb('cases','Case studies','Fictional timeline')+intro('Integrated case study',c.title,c.intro)+
    `<div class="columns"><article class="prose">${eyeline('Unsupported claim')}<blockquote>“${E(c.claim)}”</blockquote>
    ${c.parts.map(p=>`<section><h2>${E(p.label)}</h2><p>${E(p.finding)} ${E(p.explain)}</p>${weakLink('lab/'+p.lab,byID(D.labs,p.lab).title)}</section>`).join('')}</article>
    <aside class="audit rail-links"><div class="adjacent">${eyeline('Interpretation')}<p>${E(c.conclusion)}</p>${refline(c.refs)}<button class="small" data-audit-save>Save analysis (.md)</button></div></aside></div>`;
}
function library(){
  return intro('For reference','Library','Trace statements to their sources or take the reader, guide and worked examples offline.')+
    `<div class="grid2">
    ${tile('glossary','Terms and definitions','Glossary',`Look up ${D.glossary.length} terms. Each entry links to its topic.`)}
    ${tile('sources','Evidence register','Sources',`Inspect ${D.sources.length} references, their locations and access limits.`)}
    ${tile('method','How to read the atlas','Methods and scope','What we looked for, which groups we compared and where uncertainty remains.')}
    ${tile('downloads','Offline files','Downloads','Keep the illustrated guide, evidence tables, four-language examples and independent reader.','tinted')}</div>`;
}
function methods(){
  return crumb('library','Library','Review methods')+intro('Review cutoff  /  29 December 2026 UTC','Methods and scope','This review covers detection, prognosis and clinical utility in solid tumors and acute myeloid leukemia.')+
    `<div class="columns"><div class="prose">
    <h2>Detection, validity and utility</h2>
    <p>Analytical detection concerns the material in a specimen. Clinical validity asks whether the result identifies a state or predicts a specified outcome in a defined setting. Clinical utility asks whether using it improves outcomes relative to an alternative.</p>
    <p>The sampling, timing and prediction models use fictional records and probabilities. Definitions, randomization and endpoints draw on named studies. The code example on randomization illustrates two designs with separate invented inputs. We checked published ALTAIR estimates against the public study files. This atlas includes no participant-level clinical data.</p>
    <h2>How we selected sources</h2><p>We searched PubMed and Europe PMC, then checked named reports against trial registries, full articles where available, FDA records and professional guidance. We retained prospective cohorts, randomized comparisons, analytical examples and definitions needed to interpret these comparisons. We kept studies with inconclusive findings and adverse outcomes.</p>
    <p>This was a targeted review. It has no exhaustive screening count, duplicate systematic review, certainty grade or pooled effect. The evidence archive contains queries, versions, access levels, limitations and the table dictionary.</p>
    <h2>Eligibility and time</h2><p>Keep the test version, specimen and observation window with the clinical setting. Separate enrollment, valid measurements, treatment assignment, analysis and adverse-event groups. Dates on a scan describe observations. A later report updates follow-up for the same trial.</p>
    <h2>DYNAMIC-III endpoint definition</h2>${endpointBasis()}
    <p>The DYNAMIC-III analysis included 702 people with negative tests and 259 with positive tests. The ASCO slide gives 14 November 2024 for the positive group. The ESMO slide gives 29 July 2025 for the negative group. Neither date establishes the journal cutoff. The mortality hazard ratio’s reference arm in the five-year DYNAMIC report was unclear. Use the labeled survival estimates to read direction.</p>
    ${refline(['dynamic3-2025','dynamic3-fig1','dynamic3-fig2','dynamic3-asco-slide','dynamic3-esmo-slide','dynamic2-2025'])}
    <h2>Regulation and disease definitions</h2><p>The US guidance on drug development, a specific regulatory decision and the AML consensus answer different questions. The ELN–DAVID 2025 update appeared in a 2026 journal issue. Check the named source, version, date and jurisdiction before applying any definition.</p>
    ${refline(['fda-guidance','fda-action','fda-label','eln'])}
    <p>All schematics and fictional exercises are original teaching material. The linked articles and regulatory records retain their original rights. This atlas offers no patient-specific advice, laboratory instructions or treatment recommendation.</p>
    </div><aside class="rail-links">${nextTo('Methods record','Read the exact search history, data dictionary and trial notes in the evidence ZIP.','downloads','Get the evidence')}
    ${nextTo('Read further','For background on colorectal cancer and acute myeloid leukemia, see the two related reviews.','sources','Find a source')}
    <p class="caption">Related reviews open online.</p><div class="external"><a href="https://gitbenlewis.github.io/reviews/CRC-Atlas/" target="_blank" rel="noopener noreferrer">Colorectal cancer ↗</a><a href="https://gitbenlewis.github.io/reviews/AML-Atlas/" target="_blank" rel="noopener noreferrer">Acute myeloid leukemia ↗</a></div></aside></div>`;
}
function glossary(){
  return crumb('library','Library','Definitions')+intro('Reference','Glossary','Each entry links to its discussion in the review.')+
    `<dl class="gloss">${D.glossary.map((g,i)=>`<div id="term-${i}"><dt>${E(g.term)}</dt><dd>${E(g.definition)}</dd><dd>${weakLink('lesson/'+g.lesson,byID(D.lessons,g.lesson).title)}</dd></div>`).join('')}</dl>`;
}
function sources(){
  return crumb('library','Library','Source register')+intro('Evidence register','Sources','Review the source location, access level and limitations before relying on a result. External documents require an internet connection.')+
    D.sources.map(s=>infoSource(s)+weakLink('source/'+s.id,'Where this source is used')).join('');
}
function sourcePage(s){
  const linked=[...D.lessons.filter(l=>l.refs.includes(s.id)).map(l=>['lesson/'+l.id,l.title]),
    ...D.labs.filter(l=>l.refs.includes(s.id)).map(l=>['lab/'+l.id,'Lab '+pad(l.id)+' · '+l.title]),
    ...D.assays.filter(a=>refIDs(a.source_ids).includes(s.id)).map(a=>['lab/7?assay='+a.id,a.setting]),
    ...D.studies.filter(r=>refIDs(r.source_ids).includes(s.id)).map(r=>['study/'+r.study_id,r.name]),
    ...D.results.filter(r=>refIDs(r.source_ids).includes(s.id)).map(r=>[resultURL(r),study(r.study_id).name+' · '+r.endpoint+' · '+r.horizon]),
    ...D.cases.cases.filter(c=>c.refs.includes(s.id)).map(c=>['case/'+c.id,'Case '+c.id+' · '+c.title])];
  if(D.cases.capstone.refs.includes(s.id))linked.push(['capstone',D.cases.capstone.title]);
  return crumb('sources','All sources','Reference '+(D.sources.indexOf(s)+1))+`<h1 class="short">Source ${D.sources.indexOf(s)+1}</h1>`+infoSource(s)+
    `<h2>Related material</h2><div class="link-list">${linked.map(([href,name])=>`<a href="#${E(href)}">${E(name)} ${arrow}</a>`).join('')}</div>`;
}
const files=[
  ['guide','PDF','Reference guide','Illustrations, equations, trial summaries, case analyses and source locators.','Liquid-Biopsy-reference-guide.pdf'],
  ['evidence','ZIP','Evidence and methods','Published study and result tables, fictional records, the dictionary, source register and review notes.','Liquid-Biopsy-evidence.zip'],
  ['examples','ZIP','Worked examples','Six fictional exercises, inputs, expected outputs and solutions in Python, R, Rust and Python + Rust.','Liquid-Biopsy-examples.zip'],
  ['offline','HTML','Standalone reader','This atlas with the other three files included. Opens without a server.','Liquid-Biopsy-Atlas.html']
];
const fileURLs=new Map();
function downloadURL(key){
  if(!fileURLs.has(key)){
    const blob=key==='offline'?new Blob([originalPage],{type:'text/html;charset=utf-8'}):
      new Blob([Uint8Array.from(atob(blobs[key]),c=>c.charCodeAt(0))],{type:key==='guide'?'application/pdf':'application/zip'});
    fileURLs.set(key,URL.createObjectURL(blob));
  }
  return fileURLs.get(key);
}
function downloadPage(){
  return crumb('library','Library','Offline files')+intro('Reference  /  Offline files','Downloads','No internet connection is needed to save these files. Original publications and linked reviews open online.')+
    `<div class="grid2">${files.map(([key,type,title,about,name])=>`<div class="tile download">${eyeline(type)}<h2>${E(title)}</h2><p>${E(about)}</p>
    <a class="btn light" download="${name}" href="${downloadURL(key)}">Download ${type} ↓</a></div>`).join('')}</div>
    <div class="reader-note"><h2>Reproduce an exercise</h2><p>Extract the examples ZIP and open README.md. Start with the supplied inputs, compare the result with expected.tsv, then change an assumption. The browser displays code for inspection. Run the solutions locally with the indicated language tools.</p>
    <div class="link-list">${D.exercises.map(ex=>`<a href="#lab/${ex.id}"><b>${pad(ex.id)}</b>${E(ex.title)} ${arrow}</a>`).join('')}</div></div>`;
}
const searchIndex=[
  ...D.lessons.map(l=>['lesson/'+l.id,unitOf(l).title,l.title,Object.values(l).join(' ')]),
  ...D.labs.map(l=>['lab/'+l.id,l.kind,l.title,Object.values(l).join(' ')+(byID(D.exercises,l.id)?' Python R Rust Python + Rust PyO3 examples code':'')]),
  ...D.cases.cases.map(c=>['case/'+c.id,'Case '+c.id,c.title,c.story]),
  ['capstone','Case study',D.cases.capstone.title,D.cases.capstone.claim],
  ...D.studies.map(s=>['study/'+s.study_id,'Study',s.name,Object.values(s).join(' ')]),
  ...D.results.map(r=>[resultURL(r),'Result',study(r.study_id).name+' · '+r.endpoint+' · '+r.horizon,Object.values(r).join(' ')]),
  ...D.assays.map(a=>['lab/7?assay='+a.id,'Definition',a.setting,Object.values(a).join(' ')]),
  ...D.glossary.map((g,i)=>['glossary/'+i,'Glossary',g.term,g.definition]),
  ...D.sources.map((s,i)=>['source/'+s.id,'Source '+(i+1),s.title,Object.values(s).join(' ')]),
  ['downloads','Library','Downloads','pdf guide zip data code evidence offline'],
  ['method','Library','Methods and scope','study selection limits access search queries'],
  ['sources','Library','Sources','evidence register citations references']
];
function search(){
  const term=$('#find').value.toLowerCase().trim();
  let results=searchIndex.filter(row=>term.split(/\s+/).every(word=>row.join(' ').toLowerCase().includes(word)));
  if(!term)results=results.filter(r=>['lab/1','lab/4','lab/8','downloads','sources'].includes(r[0]));
  else results.sort((a,b)=>Number(b[2].toLowerCase().includes(term))-Number(a[2].toLowerCase().includes(term)));
  $('#match-count').textContent=term?(results.length?results.length+' matches':'No matches. Try a study name or a shorter term.'):'Suggested starting points';
  $('#find-results').innerHTML=results.map(([href,tag,name])=>`<a href="#${E(href)}"><small>${E(tag)}</small>${E(name)}</a>`).join('');
}
function showSearch(){
  dialog.showModal();
  $('#find').focus();
  $('#find').select();
  search();
}
function route(){
  const [path,query]=location.hash.slice(1).split('?');
  const [name,id]=path.split('/');
  const params=Object.fromEntries(new URLSearchParams(query));
  const section=({lesson:'lessons',lab:'labs',study:'studies',case:'cases',capstone:'cases',glossary:'library',method:'library',
    sources:'library',source:'library',downloads:'library'})[name]||name||'home';
  const l=byID(D.lessons,id),b=byID(D.labs,id),c=byID(D.cases.cases,id),s=source(id),t=study(id);
  const pages={home,lessons:lessonList,labs:labList,cases:casesPage,studies:studyList,library,method:methods,
    glossary,sources,downloads:downloadPage,capstone,lesson:l&&(()=>lessonPage(l)),lab:b&&(()=>labPage(b,params)),
    case:c&&(()=>casePage(c)),source:s&&(()=>sourcePage(s)),study:t&&(()=>studyPage(t))};
  const fn=Object.hasOwn(pages,name||'home')?pages[name||'home']:null;
  currentLab=null;
  $('#nav').innerHTML=routes.map(([key,label])=>`<a href="#${key}" ${section===key?'aria-current="page"':''}>${label}</a>`).join('');
  main.innerHTML=fn?fn():intro('Unrecognized address','Page unavailable','Use the section links or search to find a topic, analysis or study.')+weakLink('home','Return to the overview');
  document.title=(!name||name==='home'?'':$('h1').innerText+' · ')+'Liquid biopsy & MRD · Benjamin Lewis';
  const term=name==='glossary'&&id&&D.glossary[Number(id)]?document.getElementById('term-'+id):null;
  if(term){term.classList.add('term-focus');term.tabIndex=-1;term.focus();term.scrollIntoView({block:'center'});}
  else{window.scrollTo(0,0);if(name)main.focus({preventScroll:true});}
}
function changeLab(control,reset=false){
  const {id,state}=currentLab;
  const key=control.dataset.key,value=control.dataset.value??control.value;
  const params=reset?{}:{...state,[key]:value};
  const model=labModel(id,params);
  const addr='#lab/'+id+(reset?'':'?'+new URLSearchParams(model.state));
  history.replaceState(null,'',addr);
  const panel=$('.lab');
  const target=reset?'[data-reset]':`[data-key="${key}"]${control.tagName==='BUTTON'?'[data-value="'+value+'"]':''}`;
  const y=control.getBoundingClientRect().top;
  panel.innerHTML=labPanel(id,params);
  const next=panel.querySelector(target);
  next.focus({preventScroll:true});
  if(matchMedia('(max-width: 820px)').matches)window.scrollBy(0,next.getBoundingClientRect().top-y);
  $('#live-lab').textContent=(reset?'Original settings restored. ':'')+model.changed+model.summary;
}
function saveAudit(){
  const c=D.cases.capstone;
  const md=['# '+c.title+' · fictional case study',
    'Benjamin Lewis · [Scientific reviews](https://gitbenlewis.github.io/reviews/) · [Methods & sources](https://gitbenlewis.github.io/reviews/#methodology)',
    'Targeted clinical review · Evidence through 29 December 2026',
    'Unsupported claim — '+c.claim,
    ...c.parts.map(p=>`## ${p.label}\n\n${p.finding} ${p.explain}`),
    '## Revised caption',c.conclusion,'## References',...c.refs.map(k=>source(k).title+' · '+source(k).locator+' — '+source(k).url)].join('\n\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([md+'\n'],{type:'text/markdown'}));
  a.download='MRD-fictional-claim-audit.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('button,a');
  if(!el)return;
  const data=el.dataset;
  if(el.matches('.skip')){e.preventDefault();main.focus();return}
  if(el.hasAttribute('data-search'))showSearch();
  if(el.hasAttribute('data-close'))dialog.close();
  if(el.closest('#find-results')){dialog.close();if(location.hash===el.hash)route();}
  if(data.auditSave!=null)saveAudit();
  if(data.key)changeLab(el);
  if(data.reset!=null)changeLab(el,true);
  if(data.permalink!=null){
    const target=$('#copy-report');
    const link=location.protocol==='file:'?location.hash:location.href;
    try{await navigator.clipboard.writeText(link);target.textContent=location.protocol==='file:'?'Fragment copied. Append it to the reader’s address.':'Link copied';}
    catch{target.innerHTML=`<label>Copy this ${location.protocol==='file:'?'fragment':'link'}<input readonly value="${E(link)}"></label>`;target.querySelector('input').select();}
  }
});
document.addEventListener('change',e=>{if(e.target.matches('select[data-key]'))changeLab(e.target)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&dialog.open){e.preventDefault();dialog.close();return;}
  if(e.key==='/'&&!dialog.open&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.matches('input,select,textarea')){
    e.preventDefault();showSearch();
  }
});
$('#find').addEventListener('input',search);
$('#find').addEventListener('keydown',e=>{if(e.key==='Enter')$('#find-results a')?.click()});
window.addEventListener('hashchange',route);
window.addEventListener('DOMContentLoaded',()=>{
  originalPage='<!doctype html>\n'+document.documentElement.outerHTML;
  route();
});
