const {units}=DATA;
const lead=text=>`<p class="lead">${text}</p>`;
function pager(type,n,max,records){
  return `<nav class="pager" aria-label="Previous and next">${n>1?link(type+'/'+(n-1),'← '+esc(records[n-2].title)):link(type==='lab'?'labs':'course','← Index')}${n<max?link(type+'/'+(n+1),esc(records[n].title)+' →'):link('report','The 95% threshold →')}</nav>`;
}
const titleBlock=(type,title,sub)=>tag(type)+`<h1>${esc(title)}</h1>`+lead(sub);
const hostLink=s=>link('lab/'+s,esc(labs[s-1].title)+' →','entry');
function opening(){
  const r=B.update(state);
  return `<div class="hero">
    <div>${tag('Bayesian statistics')}
    <h1>${["None","One","Two","Three","Four","Five"][r.y]} out of five.<br><em>Two forecasts.</em></h1>
    <p class="lead">Two analysts start at 50%. Their forecasts for the next inspection differ because one gives the prior more weight.</p>
    ${observations()}
    ${choice('concentration','Prior strength',['2','4 · original','10','40 · strong'])}
    <p class="finding"><b>${r.y} out of 5</b> succeeded. With ${2*r.h} units of prior weight, the next-pass probability is <b>${pct(r.m,1)}</b>. With ${r.h===20?4:40} units it is <b>${pct(r.h===20?r.reference:r.strong,1)}</b>. ${citation(['S01'])}</p>
    <div class="row">${link(settings(1,state),'Explore this update →','btn')}${link('course','Browse methods','textlink')}</div></div>
    <div class="plate">${probabilityFigures(r,true)}${batchPlot(r)}</div></div>
    ${probabilities(r)}
    ${details('Forecast and batch probabilities',table('Current estimate',['Term','Value'],[['Successes',r.y],['Prior concentration',r.h*2],['Posterior mean',fmt(r.m,7)],['90% interval',span(r.band,v=>fmt(v,6))],['Chance p > 0.5',fmt(r.tail,7)]])+table('Next batch',['Successes','Mass'],r.mass.map((v,k)=>[k,fmt(v,8)])))}
    <section class="routes">${heading('Bayesian inference in practice')}
    <div class="tiles">${[
      ['course','Statistical methods','Conditional probability, predictive distributions, regression, computation and trial design.'],
      ['labs','Interactive analyses','Forecast a batch, compare models or examine the order of observations. Each calculation has a reproducible example.'],
      ['cases','Case studies','Forecasting, transfer between sites, sampler reliability and evidence from fictional trials.'],
      ['report','The 95% threshold','A fixed posterior threshold gives different false-alarm rates under different analysis schedules.']
    ].map(([url,title,description])=>link(url,`<h3>${title} ↗</h3><p>${description}</p>`,'tile')).join('')}</div></section>
    <div class="row">${link('library','Browse the glossary and sources →')}${link('downloads','Get the guide and runnable examples →')}</div>`;
}
function course(){
  return titleBlock('Statistical methods','From observations to decisions','A probability can describe an unknown rate, a future observation or a decision across repeated studies. Each quantity has its own model and interpretation.')
    +units.map((u,i)=>`<section class="unit">${columns(heading(u.title)+paragraph(u.goal)+hostLink(i*2+1)+hostLink(i*2+2),
      lessons.slice(i*6,i*6+6).map(l=>link('lesson/'+l.id,esc(l.title),'item')).join(''))}</section>`).join('')
    +link('report','The 95% threshold →','btn');
}
function lesson(l) {
  const id=l.id, lab=Math.ceil(id/3), unit=units[Math.floor((id-1)/6)];
  return link('course','← Statistical methods','back')+titleBlock(unit.title,l.title,esc(l.intro)+' '+citation(l.refs))
    +columns(paragraph(esc(l.worked))+formula(l.formula)
      +`<div class="notations">${l.terms.map(([name,def])=>details(esc(name),paragraph(esc(def)))).join('')}</div>`
      +`<aside class="note"><p>${esc(l.pitfall)}</p></aside>`,`<aside class="sidenote">${hostLink(lab)+tag('Case studies')+related(lab)}
      ${tag('Definitions')}${terms.filter(x=>x.lesson===id).map(t=>details(esc(t.term),paragraph(esc(t.definition)))).join('')||link('glossary','Glossary →')}</aside>`,'lesson-grid')
    +pager('lesson',id,lessons.length,lessons);
}
function indexes(type){
  if(type==='labs')return titleBlock('Interactive analyses','Model assumptions and their consequences','Each figure links the calculation to the underlying model, numerical results and code. A settings link preserves the selected inputs.')
    +`<div class="tiles">${labs.map(l=>link('lab/'+l.id,tag(units[Math.floor((l.id-1)/2)].title)+`<h3>${esc(l.heading)} →</h3><p>${esc(l.intro)}</p>`,'tile')).join('')}</div>`;
  return titleBlock('Case studies','Decisions under uncertainty','A forecast depends on the population, the way observations are combined and the consequences of acting on the result.')
    +cases.map(c=>link('case/'+c.id,tag(c.title)+`<h2>${esc(c.heading)} →</h2><p>${esc(c.story)}</p>`,'case-entry')).join('')+link('report','The 95% threshold →','btn');
}
function casePage(c){
  const key='case-'+c.id;
  return link('cases','← Case studies','back')+titleBlock(c.title,c.heading,esc(c.story))
    +columns(c.steps.map(([id,task])=>`<article class="step">${link(snapshots[id]?settings(id,snapshots[id].settings):'lab/'+id,esc(labs[id-1].title)+' →')}<p>${esc(task)}</p>${snapshots[id]?paragraph('<b>Your result</b> · '+esc(snapshots[id].summary)):''}</article>`).join(''),
      `<aside class="sidenote">${heading('Interpretation')+paragraph(esc(c.reading))+details('Personal notes',noteBox(key,'Notes for this case',5)+paragraph('Reloading the tab clears these notes.')+link('report','Export with the analysis →','outline'))}</aside>`);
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
    +heading('Related methods')+lessons.filter(l=>l.refs.includes(s.id)).map(l=>link('lesson/'+l.id,esc(l.title),'item')).join('')+'</section>';
}
function glossary(){
  return link('library','← Reference','back')+titleBlock('Glossary',terms.length+' terms','Each definition links to a worked example.')
    +`<label class="filter">Filter terms <input type="search" id="filter" placeholder="Search words or definitions"></label><p role="status" id="term-count"></p><dl class="glossary">${[...terms].sort((a,b)=>a.term.localeCompare(b.term,'en')).map(t=>`<div><dt>${esc(t.term)}</dt><dd>${esc(t.definition)} ${link('lesson/'+t.lesson,esc(lessons[t.lesson-1].title)+' →')}</dd></div>`).join('')}</dl>`;
}
function equations(){
  return link('library','← Reference','back')+titleBlock('Equation index','One equation at a time','Each equation links to its notation, units and worked example.')+
    lessons.map(l=>`<div class="equation">${link('lesson/'+l.id,esc(l.title))}${formula(l.formula)}</div>`).join('');
}
function downloads() {
  return titleBlock('Offline collection','Take the atlas with you','These three files are built into this page. Save them locally even without a connection. No code runs when you download a file.')
    +Object.entries(DATA.downloads).map(([key,{name,size}])=>{
      const [title,text]={
        guide:['Printable guide','Worked calculations, figures, case studies, an analysis of the 95% threshold, equations, definitions and sources.'],
        evidence:['Evidence and calculations','Claim locators, data tables, synthetic aggregates, saved traces, analysis scripts, numerical conventions and independent checks.'],
        examples:['Runnable examples','Twelve examples in Python, R, standalone Rust and Python calling Rust through PyO3. Start with the README inside examples/.']
      }[key];
      return `<section class="file-row"><div>${tag(name.split('.').pop().toUpperCase()+' · '+Math.round(size/1024)+' KiB')}<h2>${title}</h2><p>${text}</p></div><button class="btn" data-download="${name}" data-key="${key}">Save ${key} ↓</button></section>`;
    }).join('')
    +heading('Use the reader offline')+paragraph('Keep the original index.html file. Open it directly in a modern browser with JavaScript enabled. No server is needed. Notes and saved calculations disappear when this tab reloads. Save the '+link('report','Markdown audit')+' before leaving.')
    +details('Software and reproducibility',paragraph('The exercises use standard Python 3.10 or later and base R, plus a separate locked Rust project. Building the Python extension needs compatible Rust, Python and maturin. A first build may need to download dependencies. The sampler checks in the evidence archive use NumPy, SciPy and R with jsonlite. The exact versions and commands are in the accompanying notes.')+paragraph('The examples differ intentionally from a live notebook. They demonstrate the documented inputs. Open an interactive analysis to copy or save a selected source file.'));
}
const proposition='“There is a 95% chance the method works, so only 5% of future studies can make a false claim.”';
function report(){
  return titleBlock('Trial design','A 95% posterior threshold and false alarms','In a one-arm study, a posterior probability describes uncertainty about a rate after observing the data. The false-alarm rate describes the complete decision rule over repeated studies.')
    +paragraph('The claim under review is '+proposition)
    +DATA.audit.map(([name,content])=>`<h2>${esc(name)}</h2><p>${esc(content)}</p>`).join('')+citation(['S01','S12'])
    +heading('Sensitivity to the analysis schedule')
    +(survey?note('Saved rule',esc(survey.summary))+link(settings(11,survey.settings),'Inspect the saved rule →','textlink'):
      link('lab/11','Compare thresholds and schedules →','textlink'))
    +details('Saved calculations',Object.values(snapshots).map(o=>paragraph(link(settings(o.id,o.settings),esc(labs[o.id-1].title))+' · '+esc(o.summary))).join('')||'No calculations saved in this tab.')
    +details('Personal notes',noteBox('analysis','Notes for this analysis',5))
    +`<div class="row">${action('audit','Save analysis as Markdown ↓','btn')}${action('draft','Save notes only','outline')}</div>
    <p class="sub">The analysis includes the worked example, saved settings and optional notes. Use fictional examples only. Notes stay out of links and are cleared on reload.</p>`;
}
function exportReport(done) {
  const text=['# Bayesian statistics · '+(done?'Decision audit':'Working notes'),'Fictional examples only.'];
  if(done) {
    text.push('Claim under review',proposition);
    for(const [name,content] of DATA.audit) text.push('## '+name,content);
  }
  if(done && survey) text.push('## Saved rule',survey.summary);
  if(notes.analysis) text.push('## Personal notes',notes.analysis);
  for(const c of cases) if(notes['case-'+c.id]) text.push('## '+c.title,notes['case-'+c.id]);
  for(const l of labs){
    const o=snapshots[l.id],note=notes['lab'+l.id];
    if((!done || !o) && !note) continue;
    text.push('## '+l.title);
    if(done && o) text.push(o.summary,'Settings `'+JSON.stringify(o.settings)+'`','Reader fragment `#'+settings(l.id,o.settings)+'`',l.limit);
    if(note) text.push(note);
  }
  text.push('## Reference','Bayesian Statistics Atlas · teaching review, 29 December 2026. See S01 and S12. Thresholds are illustrative.');
  saveFile(done?'Bayesian-audit.md':'Bayesian-notes.md',text.join('\n\n')+'\n','text/markdown');
}
const findRows=[
  ...labs.map(l=>['lab/'+l.id,'Analysis',l.heading,l.title+' '+l.intro+' '+l.derive+' '+l.equation+' '+l.limit+' Python R Rust PyO3']),
  ...lessons.map(l=>['lesson/'+l.id,'Method',l.title,l.intro+' '+l.worked+' '+l.formula]),
  ...cases.map(c=>['case/'+c.id,'Case',c.title,c.heading+' '+c.story]),
  ...terms.map(t=>['lesson/'+t.lesson,'Definition',t.term,t.definition]),
  ...sources.map(s=>['source-'+Number(s.id.slice(1)),s.id,s.title,s.claims.map(c=>c.claim+' '+c.ref).join(' ')]),
  ['downloads','Files','Download the guide and runnable examples','PDF ZIP Python Rust R PyO3 scripts'],
  ['report','Trial design','A 95% posterior threshold and false alarms','95% report Markdown']
];
function find(){
  const q=$('#query').value.trim().toLowerCase(), tokens=q.split(/\s+/);
  const hits=findRows.filter(r=>tokens.every(t=>r.join(' ').toLowerCase().includes(t))).sort((a,b)=>Number(b[2].toLowerCase().includes(q))-Number(a[2].toLowerCase().includes(q)));
  $('#found').textContent=q?(hits.length?hits.length+' matches':'No matches. Try a shorter term.'):'Search methods, examples and sources.';
  $('#find-results').innerHTML=hits.slice(0,q?60:12).map(([url,kind,title])=>link(url,`<small>${esc(kind)}</small>${esc(title)}`)).join('');
}
