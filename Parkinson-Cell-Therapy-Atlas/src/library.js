function exercises(l) {
  if (!l) return bar('Check your reading','Eight exercises','Work directly from the cited public aggregates and trial records. No patient information is collected.')+
    `<div class="wrap"><div class="contents-grid">${D.exercises.map(x=>`<section>${eyebrow(x.id+' · '+x.context)}<h2>${x.title}</h2><p>${x.prompt}</p>${link('lab/'+x.id,'Work through it')}</section>`).join('')}</div>${link('downloads','Download the Python and R solutions')}</div>`;
  const next=D.exercises[D.exercises.indexOf(l)+1];
  return bar(l.id+' · '+l.context,l.title,'','labs','All exercises')+`<div class="wrap">
   <div class="pair lab-body">
     <div class="instrument"><h2>Public inputs</h2>
       <dl class="inputs">${(l.id==='E08' ? [[D.decisions[0].term,'Japan · authorization'],...['japanpm','inspire','expdite2'].map(k=>[studies[k].window,studies[k].name])] :
          l.input.map(k=>{const m=measures[k];return [number(m),(studies[m.study]?.name || 'Cell quality')+' · '+m.metric+' · '+m.state+' · '+m.visit]})).map(([a,b])=>`<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl>
       <p>${cite(l.refs)}</p>
     </div>
     <div><h2 id="question">${l.prompt}</h2>
       <div class="answers" role="group" aria-labelledby="question">${l.choices.map((c,i)=>`<button data-answer="${i}" data-lab="${l.id}" aria-pressed="false"><b>${'ABC'[i]}</b> ${c}</button>`).join('')}</div>
       <div id="feedback" role="status"></div>
       <details id="solution"><summary>See the calculation and explanation</summary><p><b>${l.result}</b></p><p>${l.reason} ${cite(l.refs)}</p><p class="small">${l.limit}</p></details>
       <button class="reset" data-reset>Reset answer</button>
    </div></div>
    <div class="stepper">${back('lesson/'+l.lesson,'Read the lesson')}${next?link('lab/'+next.id,'Next exercise','btn'):link('downloads','Get the solutions','btn')}</div>
    <details><summary>Compare code and results</summary><example-code exercise="${l.id}"></example-code></details>
    ${link('downloads','Run the same exercise in Python, R, Rust or Python + Rust')}</div>`;
}

function bibliography() {
  return bar('Evidence library','Public sources','Select a reference for its locator, date, evidence type and links back to the atlas. Publication dates, registry revisions and study visits are different clocks.')+
    `<div class="wrap"><div class="split-head filters"><label>Filter by evidence type <select id="type"><option value="">All sources</option>${[...new Set(D.sources.map(s=>s.kind))].sort().map(k=>`<option>${k}</option>`).join('')}</select></label>
    <button class="btn" data-search>Search the library</button></div>
    <p class="small" role="status" id="found">${D.sources.length} sources</p>
    <div class="source-list">${D.sources.map(s=>`<a href="#source-${s.number}" data-type="${s.kind}"><b>[${s.number}]</b><div>${s.title}<small>${s.by} · ${s.date}</small></div><span class="tag">${s.kind}</span>${arrow}</a>`).join('')}</div></div>`;
}

function referenceView(s) {
  const uses=[...D.lessons.filter(l=>l.refs.includes(s.id)).map(l=>['lesson/'+l.id,l.id+' · '+l.title]),
    ...D.studies.filter(t=>t.refs.includes(s.id)).map(t=>['trials/'+t.id,t.name]),
    ...D.exercises.filter(e=>e.refs.includes(s.id)).map(e=>['lab/'+e.id,e.id+' · '+e.title]),
    ...D.programs.filter(p=>p.refs.includes(s.id)).map(p=>['program/'+p.id,p.name])];
  return `<div class="pop-top">${eyebrow('['+s.number+'] · '+s.kind)}<button data-close aria-label="Close source">×</button></div>
    <h2 id="refTitle"><span id="source-${s.number}">${s.title}</span></h2><p>${s.by} · ${s.date}</p>
    <h3>Where to look</h3><p>${s.locator}</p>
    <p>${s.note}</p><a class="btn" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open public source ↗</a>
    <p class="small">Reviewed ${s.checked} · Original link requires internet</p>
    <button class="text-link" data-close>← Return to reading</button>
    <h3>Related reading</h3>${uses.map(([url,title])=>`<div class="ref-use">${link(url,title)}</div>`).join('')}`;
}

function glossary() {
  return bar('Reader tools','Glossary','Follow a definition back to the lesson where it is used.')+
    `<div class="wrap definitions">${D.glossary.map(g=>`<section><h2>${g.term}</h2><p>${g.definition} ${cite(g.refs)}</p>${link('lesson/'+g.lesson,'Lesson '+g.lesson)}</section>`).join('')}</div>`;
}

function downloads() {
  return bar('Offline library','Files to take away','The files below are inside this page. You can save them offline. Extract each ZIP before opening the tables or running the scripts.')+`<div class="wrap">
    <div class="grid downloads">${D.files.map(f=>`<article><div>${eyebrow(f.type+' · '+Math.ceil(f.content.length*.75/1024)+' KB')}<h2>${f.name}</h2><p>${f.detail}</p></div>
    <a class="btn" download="${f.file}" aria-label="Save ${f.name} as ${f.type}" href="data:${f.mime};base64,${f.content}">Save ${f.type} ↓</a></article>`).join('')}</div>
    <section class="block prose"><h2>Check the calculations</h2>
    <p>Open a terminal in the extracted examples folder. Use Python 3.10 or newer or base R directly. For Rust and Python + Rust, complete the setup in the README first. All four paths use the published inputs.</p>
    <pre>python3 -B exercises.py
Rscript --vanilla exercises.R
cargo run --locked --manifest-path rust/Cargo.toml
python3 -B python_rust.py</pre>
    <p>The data archive contains public study summaries, definitions, identifiers and source locators. Keep the value and its unit, group and time window together.</p>
    ${link('about','Read the methods and limitations')}</section></div>`;
}

function about() {
  return bar('About this review','Methods and limits','Evidence cutoff and review date · 28 December 2026')+
  `<div class="wrap prose"><h2>Why these programs?</h2>
  <p>We selected four human programs that illustrate different stem cell sources and paths to clinical evaluation. Historical grafts, a personalized report, a separate Korean trial and a study of stromal cells provide context. This is a selected educational review. It cannot identify the best treatment for a person.</p>
  <h2>How we read the evidence</h2>
  <p>Every value in the exercise inputs comes from public evidence. We used regulator documents for decisions, dated registries for planned designs, and primary reports for observed outcomes. Posters and developer statements are labeled separately. A repeated publication or a follow-up registry can describe the same people.</p>
  <p>ClinicalTrials.gov records were checked through the public API. Direct access to the Japanese trial registry was intermittent. The postmarketing target and endpoint come from indexed jRCT fields. The Kyoto study identifiers were cross-checked against the primary paper. ${cite(['jpost','kyoto','jstudy'])}</p>
  <h2>What the numbers mean</h2>
  <p>Changes subtract baseline from follow-up. We display reported means and their published standard deviations where selected. A count of events can exceed the number of people. Empty fields in the archive are unknown or inapplicable, never measured zero. Derived percentages use the displayed denominators. No missing assessments were filled in.</p>
  <p>Comparisons are descriptive, with no pooled treatment effects or rankings. Company and investigator sources can have financial or professional interests. Consult each source for disclosures. This edition has not undergone independent clinical review.</p>
  <h2>Privacy and access</h2>
  <p>The diagrams are original schematics. The reader uses no personal records, generated observations, tracking or external resources. Search and answers stay on this page. Only opening a public source takes you online.</p>
  ${note('For individual decisions','Discuss symptoms, risks, local status and participation with an appropriate clinician. The atlas does not determine eligibility or advise changes in medication.')}${link('sources','Browse the source register')}</div>`;
}
