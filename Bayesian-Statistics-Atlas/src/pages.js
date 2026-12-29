const {units}=DATA;
const lead=text=>`<p class="lead">${text}</p>`;
function pager(type,n,max,records){
  return `<nav class="pager" aria-label="Previous and next">${n>1?link(type+'/'+(n-1),'← '+pad(n-1)+' · '+esc(records[n-2].title)):link(type==='lab'?'labs':'course','← Index')}${n<max?link(type+'/'+(n+1),pad(n+1)+' · '+esc(records[n].title)+' →'):link('report','Complete your audit →')}</nav>`;
}
const titleBlock=(type,title,sub)=>tag(type)+`<h1>${esc(title)}</h1>`+lead(sub);
const hostLink=s=>link('lab/'+s,'Lab '+pad(s)+' · '+esc(labs[s-1].title)+' →','entry');
function opening(){
  const r=B.update(state);
  return `<div class="hero">
    <div>${tag('An interactive atlas · 01 / 12')}
    <h1>${["None","One","Two","Three","Four","Five"][r.y]} out of five.<br><em>What comes next?</em></h1>
    <p class="lead">Two analysts start at 50%. One gives that starting belief more weight. How far do five inspections move each prediction?</p>
    ${observations()}
    ${choice('concentration','Prior strength',['2','4 · original','10','40 · strong'])}
    <p class="finding"><b>${r.y} out of 5</b> succeeded. With ${2*r.h} units of prior weight, your next prediction is <b>${pct(r.m,1)}</b>. With ${r.h===20?4:40} units it is <b>${pct(r.h===20?r.reference:r.strong,1)}</b>. ${citation(['S01'])}</p>
    <div class="row">${link(settings(1,state),'Explore this update →','btn')}${link('course','Start the course','textlink')}</div></div>
    <div class="plate">${probabilityFigures(r,true)}${batchPlot(r)}</div></div>
    ${probabilities(r)}
    ${details('Table · read the opening example as numbers',table('Current estimate',['Term','Value'],[['Successes',r.y],['Prior concentration',r.h*2],['Posterior mean',fmt(r.m,7)],['90% interval',span(r.band,v=>fmt(v,6))],['Chance p > 0.5',fmt(r.tail,7)]])+table('Next batch',['Successes','Mass'],r.mass.map((v,k)=>[k,fmt(v,8)])))}
    <section class="routes">${tag('Choose a route')}${heading('One question, four ways in')}
    <div class="tiles">${[
      ['lab/1','First 15 minutes','Predict the next outcome in lab 1. Choose a capacity in lab 4. Then challenge the model with lab 8.'],
      ['course','Six units, 36 lessons','Work from counts to models with short derivations and two questions after each lesson.'],
      ['cases','Four investigations','Make a forecast, evaluate another site, question a sampler or audit a fictional trial.'],
      ['report','Write your audit','Challenge a 95% claim with evidence from a saved rule and your own explanation.']
    ].map(([url,title,description],i)=>link(url,tag('0'+(i+1))+`<h3>${title} ↗</h3><p>${description}</p>`,'tile')).join('')}</div></section>
    <div class="row">${link('library','Browse the glossary and sources →')}${link('downloads','Get the guide and runnable examples →')}</div>`;
}
function course(){
  return titleBlock('The course · 36 lessons','From observations to decisions','Each lesson has a short example, an equation you can unpack and two checks with feedback. Use the labs without writing any code.')
    +units.map((u,i)=>`<section class="unit">${columns(tag('Unit '+pad(u.id))+heading(u.title)+paragraph(u.goal)+hostLink(i*2+1)+hostLink(i*2+2),
      lessons.slice(i*6,i*6+6).map(l=>link('lesson/'+l.id,`<span>${pad(l.id)}</span>${esc(l.title)}`,'item')).join(''))}</section>`).join('')
    +link('report','Finish with an audit →','btn');
}
function quiz(l,i) {
  const q=l.quiz[i], key=l.id+'-'+i, answer=answers[key];
  return `<fieldset class="quiz"><legend>${tag('Check '+(i+1))}${esc(q.q)}</legend>${q.choices.map((x,j)=>{
    const selected=answer===j;
    return `<button type="button" data-quiz="${key}" data-index="${j}" aria-pressed="${selected}" class="${selected?j===q.answer?'right':'retry':''}"><b>${'ABC'[j]}</b> ${esc(x)}</button>`;
  }).join('')}<div class="feedback" role="status">${answer===undefined?'':`<strong>${answer===q.answer?'Correct.':'Try again.'}</strong> ${esc(q.why[answer])}`}</div>${answer!==undefined?details('Explain all options',q.why.map((x,j)=>paragraph(`<b>${'ABC'[j]}${j===q.answer?' · correct':''}</b> ${esc(x)}`)).join('')):''}</fieldset>`;
}
function lesson(l) {
  const id=l.id, lab=Math.ceil(id/3), unit=units[Math.floor((id-1)/6)];
  return link('course','← All lessons','back')+titleBlock(`Unit ${pad(unit.id)} · ${unit.title} / Lesson ${pad(id)}`,l.title,esc(l.intro)+' '+citation(l.refs))
    +columns(heading('Work it through')+paragraph(esc(l.worked))+formula(l.formula)
      +`<div class="notations">${l.terms.map(([name,def])=>details(esc(name),paragraph(esc(def)))).join('')}</div>`
      +note('Watch for this',esc(l.pitfall)),`<aside class="sidenote">${tag('Try it yourself')+hostLink(lab)+tag('Investigations')+related(lab)}
      ${tag('Look up a term')}${terms.filter(x=>x.lesson===id).map(t=>details(esc(t.term),paragraph(esc(t.definition)))).join('')||link('glossary','Glossary →')}</aside>`,'lesson-grid')
    +`<section class="checks">${heading('Check your understanding')}${columns(quiz(l,0),quiz(l,1))}</section>`
    +pager('lesson',id,36,lessons);
}
function indexes(type){
  if(type==='labs')return titleBlock('Experiment · 12 labs','Change one assumption','Choose a lab. Its settings travel in a link. Each example also includes source code and a table of numerical results.')
    +`<div class="tiles">${labs.map(l=>link('lab/'+l.id,tag('Lab '+pad(l.id)+' · '+units[Math.floor((l.id-1)/2)].title)+`<h3>${esc(l.title)} →</h3><p>${esc(l.question)}</p>`,'tile')).join('')}</div>`;
  return titleBlock('Four investigations','Build a case','Each investigation connects a few labs. Bring the calculation and its limitations to the closing audit.')
    +cases.map((c,i)=>link('case/'+c.id,tag(`Investigation ${'ABCD'[i]} · ${c.title}`)+`<h2>${esc(c.question)} →</h2><p>${esc(c.story)}</p>`,'case-entry')).join('')+link('report','Write the closing audit →','btn');
}
function casePage(c){
  const key='case-'+c.id;
  return link('cases','← Investigations','back')+titleBlock(c.title,c.question,esc(c.story))
    +columns(c.steps.map(([id,task])=>`<article class="step">${link(snapshots[id]?settings(id,snapshots[id].settings):'lab/'+id,'Lab '+pad(id)+' · '+esc(labs[id-1].title)+' →')}<p>${esc(task)}</p>${snapshots[id]?paragraph('<b>Your result</b> · '+esc(snapshots[id].summary)):''}</article>`).join(''),
      `<aside class="sidenote">${tag('Investigation notes')+noteBox(key,esc(c.prompt),7)+paragraph('Return here after each lab. Notes stay in memory until you reload or close the tab.')+link('report','Review your notes →','outline')}</aside>`)
    +details('Compare with a worked interpretation',paragraph(esc(c.reading)));
}
function reference(){
  return titleBlock('Reference','Methods and vocabulary','Choose a numbered source to see which claim it supports, how it was checked and where its use stops.')
    +`<div class="row">${link('glossary',terms.length+' definitions →','btn')}${link('equations','Equation index →','outline')}${link('downloads','Get the evidence tables →','textlink')}</div>`
    +heading('Sources and scope')
    +paragraph('This is a selected methods review through 29 December 2026. It uses original teaching examples and a fictional study. No clinical literature cutoff applies. The FDA item is a US draft. Dates for online documentation refer to the version reviewed.')
    +sources.map(s=>link('source-'+Number(s.id.slice(1)),`<span>${s.id}</span>${esc(s.title)} →`,'item')).join('')
    +details('How the examples were checked',paragraph('Exact finite sums, independent numerical integration, source-table joins and saved simulation streams test different parts of the analysis. The examples project has separate Python and R calculations. The compiled program and Python binding share a Rust solver. Code runs locally after extraction.')+link('downloads','Methods, input hashes and tables →'));
}
function source(s){
  const cite=Number(s.id.slice(1));
  return link('library','← Source index','back')+`<section id="source-${cite}">${titleBlock('Source '+s.id+' · '+s.reviewed,s.title,esc(s.limit))}`
    +s.claims.map(c=>`<article class="source">${tag(c.id+' · '+esc(c.kind))}<h3>${esc(c.claim)}</h3><p><a rel="noreferrer" href="${esc(c.url)}">${esc(c.ref)} ↗</a> (${esc(c.year)})</p><p>${esc(c.locator)}</p></article>`).join('')
    +heading('Related lessons')+lessons.filter(l=>l.refs.includes(s.id)).map(l=>link('lesson/'+l.id,`<span>${pad(l.id)}</span>${esc(l.title)}`,'item')).join('')+'</section>';
}
function glossary(){
  return link('library','← Reference','back')+titleBlock('Glossary',terms.length+' terms','Follow any definition back to its lesson.')
    +`<label class="filter">Filter terms <input type="search" id="filter" placeholder="Search words or definitions"></label><p role="status" id="term-count"></p><dl class="glossary">${[...terms].sort((a,b)=>a.term.localeCompare(b.term,'en')).map(t=>`<div><dt>${esc(t.term)}</dt><dd>${esc(t.definition)} ${link('lesson/'+t.lesson,'Lesson '+pad(t.lesson)+' →')}</dd></div>`).join('')}</dl>`;
}
function equations(){
  return link('library','← Reference','back')+titleBlock('Equation index','One equation at a time','Choose a lesson to find each symbol, its units and the example that uses it.')+
    lessons.map(l=>`<div class="equation">${link('lesson/'+l.id,pad(l.id)+' · '+esc(l.title))}${formula(l.formula)}</div>`).join('');
}
function downloads() {
  return titleBlock('Offline collection','Take the atlas with you','These three files are built into this page. Save them locally even without a connection. No code runs when you download a file.')
    +Object.entries(DATA.downloads).map(([key,{name,size}])=>{
      const [title,text]={
        guide:['Printable guide','The six units, illustrated lab results, questions, answer key, worked audit, equations, terms and source notes.'],
        evidence:['Evidence and calculations','Claim locators, data tables, synthetic aggregates, saved traces, analysis scripts, numerical conventions and independent checks.'],
        examples:['Runnable examples','Twelve exercises in Python, R, standalone Rust and Python calling Rust through PyO3. Start with the README inside examples/.']
      }[key];
      return `<section class="file-row"><div>${tag(name.split('.').pop().toUpperCase()+' · '+Math.round(size/1024)+' KiB')}<h2>${title}</h2><p>${text}</p></div><button class="btn" data-download="${name}" data-key="${key}">Save ${key} ↓</button></section>`;
    }).join('')
    +heading('Use the reader offline')+paragraph('Keep the original index.html file. Open it directly in a modern browser with JavaScript enabled. No server is needed. Research links and companion chapters require a connection. Notes and quiz answers disappear when this tab reloads. Save the '+link('report','Markdown audit')+' before leaving.')
    +details('Software and reproducibility',paragraph('The exercises use standard Python 3.10 or later and base R, plus a separate locked Rust project. Building the Python extension needs compatible Rust, Python and maturin. A first build may need to download dependencies. The sampler checks in the evidence archive use NumPy, SciPy and R with jsonlite. The exact versions and commands are in the accompanying notes.')+paragraph('The examples differ intentionally from a live notebook. They demonstrate the documented inputs. Open an individual lab to copy or save a selected source file.'));
}
const prompts=[
  ['success','Define success and the population. What is the unknown quantity?'],
  ['model','State the prior, outcome model and assumptions.'],
  ['observed','What can you say after observing a particular result? Use a count and a posterior probability.'],
  ['repeat','What happens over repeated studies at a fixed true rate? Explain the role of the look schedule.'],
  ['counter','Give a numerical counterexample to the statement.'],
  ['check','Describe a sensitivity check, a predictive check and one computational limitation.'],
  ['advice','Write a plain-language recommendation. What would you still need to know?']
];
const proposition='“There is a 95% chance the method works, so only 5% of future studies can make a false claim.”';
function report(){
  return titleBlock('Capstone · an audit in your own words','What does 95% promise?',proposition)
    +paragraph('Use the one-arm teaching design in lab 11. Separate a probability given observations from a frequency across hypothetical studies. Your previous lab settings and notes can accompany the report as an appendix.')
    +(survey?note('Your saved decision rule',esc(survey.summary))+link(settings(11,survey.settings),'Inspect your rule →','textlink'):
      note('First, save a rule in lab 11',link('lab/11','Choose a threshold and schedule →')))
    +`<form id="audit">${prompts.map(([k,label],i)=>noteBox(k,`${i+1}. ${label}`,3,true)).join('')}
    <div class="row"><button type="submit" class="btn">Save audit as Markdown ↓</button>${action('draft','Save unfinished notes','outline')}</div>
    <p class="sub">Use fictional examples only. This page sends nothing to a server. Your typed text stays out of links and is cleared on reload.</p></form>`
    +details('Saved calculations · most recent visit per lab',Object.values(snapshots).map(o=>paragraph(link(settings(o.id,o.settings),'Lab '+pad(o.id))+' · '+esc(o.summary))).join('')||'No calculations yet.')
    +details('Read an annotated example',DATA.audit.map(([name,content])=>`<h3>${esc(name)}</h3><p>${esc(content)}</p>`).join('')+citation(['S01','S12']));
}
function exportReport(done) {
  if(done && !survey) { alertReader('Save a rule in lab 11 first.'); return; }
  const text=['# Bayesian statistics · '+(done?'Decision audit':'Working notes'),'Fictional examples only.',proposition];
  if(survey) text.push('## Saved rule',survey.summary);
  for(const [k,label] of prompts) text.push('## '+label,notes[k]?.trim()||'Open');
  if(notes.reason) text.push('## Why compare these schedules?',notes.reason);
  for(const c of cases) if(notes['case-'+c.id]) text.push('## '+c.title,notes['case-'+c.id]);
  for(const l of labs){
    const o=snapshots[l.id],note=notes['lab'+l.id];
    if(!o && !note) continue;
    text.push('## Lab '+l.id+' · '+l.title);
    if(o) text.push(o.summary,'Settings `'+JSON.stringify(o.settings)+'`','Reader fragment `#'+settings(l.id,o.settings)+'`',l.limit);
    if(note) text.push(note);
  }
  text.push('## Reference','Bayesian Statistics Atlas · teaching review, 29 December 2026. See S01 and S12. Thresholds are illustrative.');
  saveFile(done?'Bayesian-audit.md':'Bayesian-notes.md',text.join('\n\n')+'\n','text/markdown');
}
const findRows=[
  ...labs.map(l=>['lab/'+l.id,'Lab '+pad(l.id),l.title,l.question+' '+l.intro+' '+l.derive+' '+l.equation+' '+l.limit+' Python R Rust PyO3']),
  ...lessons.map(l=>['lesson/'+l.id,'Lesson '+pad(l.id),l.title,l.intro+' '+l.worked+' '+l.formula]),
  ...cases.map(c=>['case/'+c.id,'Case',c.title,c.question+' '+c.story]),
  ...terms.map(t=>['lesson/'+t.lesson,'Definition',t.term,t.definition]),
  ...sources.map(s=>['source-'+Number(s.id.slice(1)),s.id,s.title,s.claims.map(c=>c.claim+' '+c.ref).join(' ')]),
  ['downloads','Files','Download the guide and runnable examples','PDF ZIP Python Rust R PyO3 scripts'],
  ['report','Capstone','Write your decision audit','95% report Markdown']
];
function find(){
  const q=$('#query').value.trim().toLowerCase(), tokens=q.split(/\s+/);
  const hits=findRows.filter(r=>tokens.every(t=>r.join(' ').toLowerCase().includes(t))).sort((a,b)=>Number(b[2].toLowerCase().includes(q))-Number(a[2].toLowerCase().includes(q)));
  $('#found').textContent=q?(hits.length?hits.length+' matches':'No matches. Try a shorter term.'):'Start with a lab or search the full atlas.';
  $('#find-results').innerHTML=hits.slice(0,q?60:12).map(([url,kind,title])=>link(url,`<small>${esc(kind)}</small>${esc(title)}`)).join('');
}
