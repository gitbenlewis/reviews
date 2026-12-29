const main=$('#content');
const dialog=$('#search-box');
const answers=new Map();
let currentLab,originalPage;
function tile(path,label,title,subtitle,extra=''){
  return `<a class="tile ${extra}" href="#${E(path)}">${eyeline(label)}<h3>${E(title)}</h3><p>${E(subtitle)}</p>${arrow}</a>`;
}
const opener=[
  ['Could the sample miss a target?','Yes. A small sample can miss a rare target. A sampling model can quantify that chance if its assumptions hold.','lab/1','Model the sample'],
  ['Can this result predict recurrence?','One draw and one later outcome cannot estimate predictive accuracy. Start with a defined group, a reference outcome and a time horizon.','lab/5','Rebuild the table'],
  ['Would an earlier intervention help?','The dates alone cannot establish benefit. Compare outcomes under a defined action and an alternative, including potential harms.','lab/8','Inspect the comparison']
];
function home(){
  return `<div class="hero"><div class="opening">
    ${eyeline('An interactive atlas  /  Biomarker studies')}
    <h1>Liquid biopsy<br><em>&amp; MRD</em></h1>
    <p class="lede">What can a blood test tell us about <strong>measurable residual disease</strong> (MRD) after treatment? Follow a DNA fragment from a single draw to a clinical trial.</p>
    <div class="button-row">${linkButton('lab/1','Start in 15 minutes')}${weakLink('lessons','All lessons')}</div>
  </div><figure>${plasmaPlate()}<figcaption><b>01</b> Cell-free DNA fragments in blood · Illustration, not to scale</figcaption></figure></div>
  <section class="opening-case"><div>
    ${eyeline('The opening case  /  Fictional')}
    <h2>Nothing detected.<br>What does that tell us?</h2>
    <p>Plasma carries fragments of cell-free DNA (cfDNA). The portion that comes from a tumor is circulating tumor DNA (ctDNA). On day 30 after surgery, a plasma test finds no ctDNA. The next visit is missed.</p>
    ${refline(['nci-ctdna','origin'])}
    <p class="mini-title">Choose a question to reveal what happened next.</p>
    <div class="options">${opener.map(([q],i)=>`<button data-opening="${i}" aria-controls="opening-outcome" aria-pressed="false">${E(q)} ${arrow}</button>`).join('')}</div>
  </div><div class="case-outcome" id="opening-outcome" tabindex="-1">
    ${eyeline('P01  /  Days after surgery')}
    <ol class="visit-track"><li><b>30</b><span>Plasma test</span><strong>Undetected</strong></li><li class="absent"><b>90</b><span>Scheduled draw</span><strong>Not collected</strong></li><li class="pending"><b>?</b><span>Next draw</span><strong>Unrevealed</strong></li><li class="pending"><b>?</b><span>Imaging</span><strong>Unrevealed</strong></li></ol>
    <div id="opening-answer" role="status">Consider what one specimen can establish before seeing the outcome.</div>
  </div></section>
  ${sepHead('Choose a route','Explore the atlas',weakLink('library','Reference library'))}
  <div class="grid3">
    ${tile('lessons','01  /  Foundations','Follow the signal','Read seven short units on measurements, missing data and clinical trials. Each lesson ends with a question.')}
    ${tile('labs','02  /  Methods','Change an assumption','Try nine interactive labs. Rebuild predictive values, move a landmark and inspect a trial’s endpoint.')}
    ${tile('cases','03  /  Practice','Challenge a claim','Test three investigations, then decide whether an earlier test result supports a survival claim.')}
  </div>
  <div class="reader-note">${eyeline('Scope and evidence')}<p>This teaching review covers selected solid tumors and acute myeloid leukemia (AML). Use it to read evidence. It cannot interpret an individual test or guide care. The fictional records and published studies are separate.</p>${weakLink('method','How the evidence was selected')}</div>`;
}
function lessonList(){
  return intro('Foundations  /  Seven units','Lessons','Start with the specimen. Work through the sequence or follow a particular question. Checks and answers stay in this tab until you reload.')+
    D.units.map(u=>`<section class="unit"><div>${eyeline('Unit '+pad(u.id))}<h2>${E(u.title)}</h2><p>${E(u.task)}</p>${weakLink('lab/'+u.lab,'Try lab '+pad(u.lab))}</div>
    <div class="link-list">${D.lessons.filter(l=>l.unit===u.id).map(l=>`<a href="#lesson/${l.id}"><b>${pad(l.id)}</b><span>${E(l.title)}</span>${answers.get('lesson-'+l.id)===l.answer?'<span class="done">✓ Correct</span>':arrow}</a>`).join('')}</div></section>`).join('')+
    pager(null,['cases','Apply what you learned']);
}
function qaData(key){
  const [kind,id]=key.split('-');
  if(kind==='lesson')return byID(D.lessons,id);
  if(kind==='case')return byID(D.cases.cases,id);
  return D.cases.capstone.parts[Number(id)];
}
function feedback(key){
  const q=qaData(key),v=answers.get(key);
  if(v==null)return '';
  const good=v===q.answer;
  return `<div class="response ${good?'right':'wrong'}"><strong>${good?'Correct.':'Try again.'}</strong> ${E(q.feedback?q.feedback[v]:q.explain||q.why)}</div>`;
}
function quiz(key){
  const q=qaData(key);
  return `<fieldset class="quiz" data-quiz="${key}"><legend>${E(q.check||q.question||q.label)}</legend>
  <div class="options">${q.options.map((x,i)=>`<button type="button" data-answer="${i}" aria-pressed="${answers.get(key)===i}"><b>${String.fromCharCode(65+i)}</b><span>${E(x)}</span></button>`).join('')}</div>
  <div class="feedback" role="status">${feedback(key)}</div></fieldset>`;
}
function lessonPage(l){
  const u=unitOf(l),labs=D.labs.filter(b=>b.lesson===l.id);
  const relevant=labs.length?labs:[byID(D.labs,u.lab)];
  return crumb('lessons','Lessons','Unit '+pad(u.id)+' · '+u.title)+
    intro(`Lesson ${pad(l.id)} of ${D.lessons.length}`,l.title,l.prompt)+
    `<div class="columns"><article class="prose">
      <p>${E(l.idea)}</p>${l.fictional?fictional():''}<p>${E(l.example)}</p>
      <details><summary>Look closer at the method</summary><p>${E(l.method)}</p></details>${refline(l.refs)}
      <section class="checkpoint">${eyeline('Check your understanding')}${quiz('lesson-'+l.id)}</section>
    </article><aside class="rail-links">
      ${relevant.map(b=>nextTo('Lab '+pad(b.id),b.prompt,'lab/'+b.id,b.title)).join('')}
      ${nextTo('This unit',u.task,'lessons','See the sequence')}
      ${weakLink('glossary','Find a definition')}
    </aside></div>`+pager(l.id>1?['lesson/'+(l.id-1),D.lessons[l.id-2].title]:['lessons','All lessons'],
      D.lessons[l.id]?['lesson/'+(l.id+1),D.lessons[l.id].title]:['cases','Investigations']);
}
function labList(){
  return intro('Interactive methods','Labs','Change one assumption at a time. Every lab has a reset, a text explanation and a direct link that retains the selected inputs.')+
    `<section class="path-row"><div>${eyeline('15-minute route')}<h2>From a sample to a decision</h2></div>
    <div class="link-list">${D.teaching.quick.map(id=>`<a href="#lab/${id}"><b>${pad(id)}</b><span>${E(byID(D.labs,id).title)}</span>${arrow}</a>`).join('')}</div></section>
    <div class="grid3">${D.labs.map(l=>tile('lab/'+l.id,`Lab ${pad(l.id)}  /  ${l.kind}`,l.title,l.prompt)).join('')}</div>
    ${nextTo('Methods route','Rebuild the one-year table in Lab 05. Check the risk set in Lab 06. Then compare the treatment assignments in Lab 08 and the endpoints in Lab 09.','lab/5','Start with predictive values')}`;
}
function exercise(id){
  const ex=byID(D.exercises,id);
  if(!ex)return '';
  return `<details class="code-example"><summary>Reproduce the calculation · Python, R, Rust or Python + Rust</summary>
    ${fictional()}<h3>${E(ex.question)}</h3><p>${E(ex.method)}</p>
    ${id===8?'<p>The code uses an invented 100-person example to isolate the two designs. It does not recompute results from the clinical trials.</p>':'<p>The code opens with the archive’s example inputs. It runs separately from the controls above.</p>'}
    <example-code exercise="${id}"></example-code>
    ${dl([['Expected',ex.expected],['Try this',ex.try],['Boundary',ex.limit]])}
    ${weakLink('downloads','Download the full examples')}</details>`;
}
function labPanel(id,params){
  const model=labModel(id,params);
  currentLab={id,state:model.state};
  return `<div class="controls">
    <div class="ctrl-head">${id<7?fictional():typeLabel('Published evidence')}<button class="small" data-reset>Reset lab</button></div>
    ${model.controls}
    <div class="permalink"><button data-permalink class="small">Copy lab link</button><span id="copy-report" role="status"></span></div>
    <p class="caption">The address holds the current inputs. Changes apply only to this lab.</p>
  </div>
  <article class="lab-result">
    ${model.changed?`<p class="adjusted">${E(model.changed)}</p>`:''}
    ${model.view}
  </article>`;
}
function labPage(l,params){
  const i=l.id,k=D.teaching.quick.indexOf(i),step=D.teaching.quick[k+1];
  return crumb('labs','Labs',l.kind)+intro('Lab '+pad(i),l.title,l.prompt)+
    `<p class="task">${E(l.task)}</p>
    <section class="lab" aria-label="Interactive exercise">${labPanel(i,params)}</section><div id="live-lab" class="sr" role="status"></div>
    <div class="after-lab"><details><summary>${E(l.question)}</summary><p>${E(l.answer)}</p>${refline(l.refs)}</details>
    ${exercise(i)}
    <div class="button-row">${weakLink('lesson/'+l.lesson,'Read lesson '+pad(l.lesson))}
    ${k<0?'':step?linkButton('lab/'+step,'15-minute route · Lab '+pad(step),'light'):linkButton('case/C','Finish the route · Case C','light')}</div></div>`+
    pager(i>1?['lab/'+(i-1),D.labs[i-2].title]:['labs','All labs'],D.labs[i]?['lab/'+(i+1),D.labs[i].title]:['cases','Apply the evidence']);
}
function studyList(){
  return intro('Evidence  /  Study designs','Studies','Start with who entered, then follow the comparison. Reports from the same trial stay together. Open an endpoint to see its population, cutoff, uncertainty and source.')+
    `<div class="grid3">${D.studies.map(s=>tile('study/'+s.study_id,design[s.design],s.name,s.question)).join('')}
    ${tile('lab/7','Definitions','From plasma to AML','Compare specimen, units and observation windows across five measurement settings.','tinted')}</div>
    ${sepHead('Report map','One study, several questions')}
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
    <h2>Who entered the comparison?</h2>${participantFlow(s,'random')}
    ${observation('Limit on the claim',s.limitation)}
    ${refline(s.source_ids)}<h2>Follow a result</h2>${endpointLinks(D.results.filter(r=>r.study_id===s.study_id))}</div>
    <aside class="rail-links">${nextTo('Participant groups','Inspect the meaning of each count. Several rows can describe the same people.','lab/8?study='+s.study_id,'Open lab 08')}
    ${nextTo('Endpoints','Compare the evidence for each outcome under the correct population and time horizon.','lab/9?study='+s.study_id,'Open lab 09')}</aside></div>`;
}
function casesPage(){
  return intro('Practice','Investigations','Use a lab to examine the evidence, then return to the case and test your conclusion. Answers stay in this tab until reload.')+
    `<div class="grid3">${D.cases.cases.map(c=>tile('case/'+c.id,'Case '+c.id,c.title,c.story)).join('')}</div>
    <section class="cap-call">${eyeline('Capstone  /  Claim audit')}<h2>“${E(D.cases.capstone.claim)}”</h2>${linkButton('capstone','Review the claim')}</section>`;
}
function casePage(c){
  const i=D.cases.cases.indexOf(c);
  return crumb('cases','Investigations','Case '+c.id)+intro('Fictional case '+c.id,c.title,c.story)+
    `<div class="columns"><section>
    <h2>Trace the evidence</h2>
    <div class="link-list">${c.steps.map(([id,task])=>`<a href="#lab/${id}"><b>${pad(id)}</b><span>${E(task)}</span>${arrow}</a>`).join('')}</div>
    <p class="caption">Use your browser’s Back command to return after each lab.</p>
    <div class="checkpoint">${quiz('case-'+c.id)}</div>
    <details><summary>Read the worked answer</summary><p>${E(c.options[c.answer])}</p><p>${E(c.feedback[c.answer])}</p><p>${E(c.key)}</p>${refline(c.refs)}</details></section>
    <aside class="rail-links">${nextTo('Before you answer',c.key,'method','Evidence boundaries')}</aside></div>`+
    pager(i?['case/'+D.cases.cases[i-1].id,'Previous case']:['cases','All cases'],i+1<D.cases.cases.length?['case/'+D.cases.cases[i+1].id,'Next case']:['capstone','Audit the claim']);
}
function auditSummary(){
  const c=D.cases.capstone;
  const done=c.parts.filter((p,i)=>answers.has('audit-'+i)).length;
  const good=c.parts.filter((p,i)=>answers.get('audit-'+i)===p.answer).length;
  return `<p><b>${done} of ${c.parts.length} answered</b> · ${good} correct</p>${done===c.parts.length?`<h3>${good===done?'Claim corrected':'Review the highlighted explanations'}</h3><p>${E(c.conclusion)}</p>${refline(c.refs)}<button class="small" data-audit-save>Save my audit (.md)</button>`:'<p>Complete the six checks to see the revised caption and save your audit.</p>'}`;
}
function capstone(){
  const c=D.cases.capstone;
  return crumb('cases','Investigations','Capstone')+intro('Fictional claim',c.title,c.intro)+
    `<blockquote>“${E(c.claim)}”</blockquote><div class="columns"><section>${c.parts.map((p,i)=>`<div class="checkpoint">${eyeline('Check '+pad(i+1))}${quiz('audit-'+i)}${weakLink('lab/'+p.lab,'Revisit lab '+pad(p.lab))}</div>`).join('')}</section>
    <aside class="audit rail-links"><div class="adjacent"><div role="status" id="audit-summary">${auditSummary()}</div><button class="small" data-audit-reset>Reset audit</button></div></aside></div>`;
}
function library(){
  return intro('For reference','Library','Trace statements to their sources or take the reader, guide and worked examples offline.')+
    `<div class="grid2">
    ${tile('glossary','Terms and definitions','Glossary',`Look up ${D.glossary.length} terms. Follow each one to a lesson.`)}
    ${tile('sources','Evidence register','Sources',`Inspect ${D.sources.length} references, their locations and access limits.`)}
    ${tile('method','How to read the atlas','Methods and scope','What we looked for, which groups we compared and where uncertainty remains.')}
    ${tile('downloads','Offline files','Downloads','Keep the illustrated guide, evidence tables, four-language examples and independent reader.','tinted')}</div>`;
}
function methods(){
  return crumb('library','Library','Review methods')+intro('Review cutoff  /  29 December 2026 UTC','Methods and scope','A structured teaching review of selected questions in solid tumors and acute myeloid leukemia.')+
    `<div class="columns"><div class="prose">
    <h2>Three different questions</h2>
    <p>Analytical detection concerns the material in a specimen. Clinical validity asks whether the result identifies a state or predicts a specified outcome in a defined setting. Clinical utility asks whether using it improves outcomes relative to an alternative.</p>
    <p>The first six labs use fictional records and probabilities. Labs 07–09 summarize named studies. The fictional coding exercise in Lab 08 illustrates two designs with separate invented inputs. No individual patient records were analyzed.</p>
    <h2>How we selected sources</h2><p>We searched PubMed and Europe PMC, then checked named reports against trial registries, full articles where available, FDA records and professional guidance. We retained prospective cohorts, randomized comparisons, analytical examples and definitions useful for the teaching questions. We kept studies with inconclusive findings and adverse outcomes.</p>
    <p>This was a targeted review. It has no exhaustive screening count, duplicate systematic review, certainty grade or pooled effect. The evidence archive contains queries, versions, access levels, limitations and the table dictionary.</p>
    <h2>How to read the comparisons</h2><p>Keep the test version, specimen and observation window with the clinical setting. Separate enrollment, valid measurements, treatment assignment, analysis and adverse-event groups. Dates on a scan describe observations. A later report updates follow-up for the same trial.</p>
    <p>We could not verify all DYNAMIC-III tables, the final calendar cutoff or all positive-group denominators. The recorded sources describe the study groups and the reported comparison. The mortality hazard ratio’s reference arm in the five-year DYNAMIC report was unclear. Use the labeled survival estimates to read direction.</p>
    ${refline(['dynamic3-2025','dynamic3-group','dynamic3-review','dynamic2-2025'])}
    <h2>Regulation and disease definitions</h2><p>The US guidance on drug development, a specific regulatory decision and the AML consensus answer different questions. The ELN–DAVID 2025 update appeared in a 2026 journal issue. Check the named source, version, date and jurisdiction before applying any definition.</p>
    ${refline(['fda-guidance','fda-action','fda-label','eln'])}
    <p>All schematics and fictional exercises are original teaching material. The linked articles and regulatory records retain their original rights. This atlas offers no patient-specific advice, laboratory instructions or treatment recommendation.</p>
    </div><aside class="rail-links">${nextTo('Methods record','Read the exact search history, data dictionary and trial notes in the evidence ZIP.','downloads','Get the evidence')}
    ${nextTo('Read further','For background on colorectal cancer and acute myeloid leukemia, see the two related reviews.','sources','Find a source')}
    <p class="caption">Related reviews open online.</p><div class="external"><a href="https://gitbenlewis.github.io/reviews/CRC-Atlas/" target="_blank" rel="noopener noreferrer">Colorectal cancer ↗</a><a href="https://gitbenlewis.github.io/reviews/AML-Atlas/" target="_blank" rel="noopener noreferrer">Acute myeloid leukemia ↗</a></div></aside></div>`;
}
function glossary(){
  return crumb('library','Library','Definitions')+intro('Reference','Glossary','Open a term in context by following its lesson number.')+
    `<dl class="gloss">${D.glossary.map((g,i)=>`<div id="term-${i}"><dt>${E(g.term)}</dt><dd>${E(g.definition)}</dd><dd>${weakLink('lesson/'+g.lesson,'Lesson '+pad(g.lesson))}</dd></div>`).join('')}</dl>`;
}
function sources(){
  return crumb('library','Library','Source register')+intro('Evidence register','Sources','Review the source location, access level and limitations before relying on a result. External documents require an internet connection.')+
    D.sources.map(s=>infoSource(s)+weakLink('source/'+s.id,'Where this source is used')).join('');
}
function sourcePage(s){
  const linked=[...D.lessons.filter(l=>l.refs.includes(s.id)).map(l=>['lesson/'+l.id,'Lesson '+pad(l.id)+' · '+l.title]),
    ...D.labs.filter(l=>l.refs.includes(s.id)).map(l=>['lab/'+l.id,'Lab '+pad(l.id)+' · '+l.title]),
    ...D.assays.filter(a=>refIDs(a.source_ids).includes(s.id)).map(a=>['lab/7?assay='+a.id,a.setting]),
    ...D.studies.filter(r=>refIDs(r.source_ids).includes(s.id)).map(r=>['study/'+r.study_id,r.name]),
    ...D.results.filter(r=>refIDs(r.source_ids).includes(s.id)).map(r=>[resultURL(r),study(r.study_id).name+' · '+r.endpoint+' · '+r.horizon]),
    ...D.cases.cases.filter(c=>c.refs.includes(s.id)).map(c=>['case/'+c.id,'Case '+c.id+' · '+c.title])];
  if(D.cases.capstone.refs.includes(s.id))linked.push(['capstone','Audit the claim']);
  return crumb('sources','All sources','Reference '+(D.sources.indexOf(s)+1))+`<h1 class="short">Source ${D.sources.indexOf(s)+1}</h1>`+infoSource(s)+
    `<h2>Related material</h2><div class="link-list">${linked.map(([href,name])=>`<a href="#${E(href)}">${E(name)} ${arrow}</a>`).join('')}</div>`;
}
const files=[
  ['guide','PDF','Reference guide','Illustrations, equations, trial summaries, answer keys and source locators.','Liquid-Biopsy-reference-guide.pdf'],
  ['evidence','ZIP','Evidence and methods','Published study and result tables, fictional records, the dictionary, source register and review notes.','Liquid-Biopsy-evidence.zip'],
  ['examples','ZIP','Worked examples','Six fictional exercises, inputs, expected outputs and solutions in Python, R, Rust and Python + Rust.','Liquid-Biopsy-examples.zip'],
  ['offline','HTML','Standalone reader','This atlas with the other three files included. Opens without a server. Your answers are left out.','Liquid-Biopsy-Atlas.html']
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
  ...D.lessons.map(l=>['lesson/'+l.id,'Lesson '+pad(l.id),l.title,Object.values(l).join(' ')]),
  ...D.labs.map(l=>['lab/'+l.id,'Lab '+pad(l.id),l.title,Object.values(l).join(' ')+(byID(D.exercises,l.id)?' Python R Rust Python + Rust PyO3 examples code':'')]),
  ...D.cases.cases.map(c=>['case/'+c.id,'Case '+c.id,c.title,c.story]),
  ['capstone','Capstone',D.cases.capstone.title,D.cases.capstone.claim],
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
  main.innerHTML=fn?fn():intro('Unrecognized address','Page unavailable','Use the section links or search to find a lesson, lab or study.')+weakLink('home','Return to the overview');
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
  const md=['# Claim audit · fictional teaching exercise','Original claim — '+c.claim,
    ...c.parts.map((p,i)=>`## ${p.label}\n\nMy choice — ${p.options[answers.get('audit-'+i)]}\n\nWorked answer — ${p.options[p.answer]} ${p.explain}`),
    '## Revised caption',c.conclusion,'## References',...c.refs.map(k=>source(k).title+' — '+source(k).url)].join('\n\n');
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
  if(data.opening!=null){
    const [,reply,dest,label]=opener[+data.opening];
    document.querySelectorAll('[data-opening]').forEach(b=>b.setAttribute('aria-pressed',b===el));
    $('.visit-track').innerHTML=`<li><b>30</b><span>Plasma test</span><strong>Undetected</strong></li>
      <li class="absent"><b>90</b><span>Scheduled draw</span><strong>Not collected</strong></li>
      <li class="found"><b>150</b><span>Plasma test</span><strong>Detected</strong></li>
      <li class="found"><b>210</b><span>Imaging</span><strong>Positive scan</strong></li>`;
    $('#opening-answer').innerHTML=`<p><span class="sr">Plasma detected on day 150. Imaging positive on day 210. </span>${E(reply)}</p>${weakLink(dest,label)}`;
    if(matchMedia('(max-width: 820px)').matches)$('#opening-outcome').focus();
  }
  if(data.answer!=null){
    const box=el.closest('[data-quiz]'),key=box.dataset.quiz;
    answers.set(key,Number(data.answer));
    box.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',b===el));
    box.querySelector('.feedback').innerHTML=feedback(key);
    if($('#audit-summary'))$('#audit-summary').innerHTML=auditSummary();
  }
  if(data.auditReset!=null){
    D.cases.capstone.parts.forEach((p,i)=>answers.delete('audit-'+i));
    route();
  }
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
