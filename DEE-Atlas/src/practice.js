const lessons = byId(D.lessons), exercises = byId(D.labs), cases = byId(D.cases);
const tools = {labs:'Open calculation', cases:'Follow case', studies:'Review study', kcnt1:'Explore KCNT1', patterns:'Compare patterns', iciss:'Follow ICISS', glossary:'View glossary', about:'Read safety resources'};
const pathLabel = route => tools[route.split('/')[0]];
const crumb = (path, text) => `<a href="#${path}">${text}</a>`;
const smallHead = (text, tag = '') => `<div class="crumb">${crumb('home','Atlas')} / ${text}${tag?' / '+tag:''}</div>`;
function courseList(k) {
  const list = D.lessons.filter(l=>l.id.startsWith(k?'K':'G'));
  const groups = k ? ['Clinical spectrum','Genes and channels','Natural history and care','Interventions and trials'] :
    ['Foundations','Newborns and infants','Syndromes over time','From a pattern to a cause','Biology, care and safety','Outcomes and adulthood'];
  const n = k ? 3 : 4;
  return `<div class="coursegrid">${groups.map((tag,i) =>
    `<section><h3>${tag}</h3>${list.slice(i*n,(i+1)*n).map(l=>`<a class="rowlink" href="#chapter/${l.id}"><span>${copy(l.title)}</span><span aria-hidden="true">›</span></a>`).join('')}</section>`).join('')}</div>`;
}
function lessonPage(id) {
  const l = lessons[id];
  if (!l) return missing();
  const k = id.startsWith('K');
  const list = D.lessons.filter(row=>row.id[0]===id[0]);
  const home = k?'kcnt1':'chapters';
  const cls = k?'KCNT1':'DEE';
  const related = lessons[l.next];
  return `<div class="readingpage">${smallHead(crumb(home,cls+' topics'))}
    <div class="readerlayout"><article>
    <h1>${copy(l.title)}</h1><p class="lead">${copy(l.lead)}</p>
    <h2>${copy(l.head)}</h2><p>${copy(l.body)} ${cite(l.refs)}</p>
    <div class="worked"><h2>${copy(l.example)}</h2><p>${copy(l.interpretation)} ${cite(l.exampleRefs)}</p>
    ${id==='K01'?cohortTable()+link(l.tool,'Compare study populations'):link(l.tool,pathLabel(l.tool))}</div>
    ${id==='G20'?safetyLinks():''}
    <div class="turnpage">${link('chapter/'+l.next,copy(related.title))}
      <button class="textbtn" data-action="print">Print section</button></div>
    ${printRefs([l.refs,l.exampleRefs].join(' '))}</article>
    <aside><details class="lessonindex" open><summary>${cls} topics</summary>
    <nav aria-label="Related topics">${list.map(row=>`<a href="#chapter/${row.id}" ${row.id===id?'aria-current="page"':''}>${copy(row.title)}</a>`).join('')}</nav></details>
    <div class="asidebox">${link('glossary','Glossary')}</div></aside>
    </div></div>`;
}
function cohortTable() {
  const rows = [
    ['All EIMFS cases','KCNT1','ek','eim','burgess','Burgess'],
    ['EIMFS with a genetic cause identified','KCNT1','ek','solved','burgess','Burgess'],
    ['KCNT1 series','EIMFS','ke','kAll','bonardi','Bonardi']
  ];
  return `<table class="ascertainment"><caption>One syndrome, two ways to select a study group</caption>
    <thead><tr><th scope="col">Entry group</th><th scope="col">Finding</th><th scope="col">Seen in</th></tr></thead>
    <tbody>${rows.map(([label,condition,n,d,ref,author])=>`<tr><th scope="row">${label}<br><a href="${esc(sources[ref].url)}">${author} et al.</a> ${cite(ref)}</th><td>${condition}</td><td>${value(n)}/${value(d)}<br>${percent(n,d)}%</td></tr>`).join('')}</tbody></table>`;
}
function printRefs(refs) {
  return `<div class="printonly"><h2>Sources</h2>${[...new Set(words(refs))].map(id=>{const r=sources[id];return `<p>[${numbers[id]}] ${esc(r.author)}. ${esc(r.title)}. ${r.year}. ${esc(r.locator)}. ${esc(r.url)}</p>`}).join('')}</div>`;
}
function practice(which) {
  const lab = which==='labs';
  const records = lab ? D.labs : D.cases;
  return titleBlock('Study analysis',lab?'Worked calculations':'Evidence cases',lab?
    'Published inputs, formulas and results are available with code in Python, R, Rust and Python + Rust.':
    'Study design, measurement and interpretation in eight clinical examples.') +
    tabs('practice',lab?'labs':'cases',[['cases','Cases'],['labs','Calculations']],'Study analysis') +
    `<div class="grid practice">${records.map(r=>`<a class="card" href="#${lab?'labs/'+r.id:'cases/'+r.id+'/1'}"><small>${esc(r.tag||r.origin)}</small><h3>${copy(r.title)}</h3><span class="link">${lab?'View analysis':'Read case'} →</span></a>`).join('')}</div>`+
    strip(link('chapters','DEE topics'),link('library','Data and code'));
}
function casePage(id) {
  const record = cases[id];
  if (!record) return missing();
  const steps = D.steps.filter(s=>s.caseId===id);
  return `<section class="narrow">${smallHead(crumb('practice','Cases'),record.origin)}
    <h1>${copy(record.title)}</h1>
    ${steps.map(s=>`<section data-finding="${s.id}"><h2>${copy(s.heading)}</h2>
      <p>${copy(s.context)} ${cite(s.refs)}</p><p>${copy(s.interpretation)}</p></section>`).join('')}
    ${strip(link('chapter/'+record.chapter,copy(lessons[record.chapter].title)),link('labs/'+record.lab,copy(exercises[record.lab].title)))}
    ${printRefs(steps.map(s=>s.refs).join(' '))}</section>`;
}

function calculation(row) {
  const x = words(row.keys).map(value);
  const [a,b,c,d] = x;
  switch(row.op) {
    case 'sum': return [x.join(' + '),x.reduce((sum,v)=>sum+v,0)];
    case 'share': {
      const total = x.reduce((sum,v)=>sum+v,0);
      return [`100 × ${a} ÷ (${x.join(' + ')})`,total>0?100*a/total:null];
    }
    case 'diff': return [`${a} − ${b}`,a-b];
    case 'pct': return [`100 × ${a} ÷ ${b}`, b>0?100*a/b:null];
    case 'gap': return [`100 × (${a}/${b} − ${c}/${d})`,b>0&&d>0?100*(a/b-c/d):null];
    case 'change': return [`100 × (${a} − ${b}) ÷ ${a}`,a>0?100*(a-b)/a:null];
    case 'remaining': return [`${a} − (${b} + ${c})`,a-b-c];
    case 'coverage': return [`(${a} + ${b}) − (${c} + ${d})`,a+b-c-d];
    case 'both': return [`${b}/${a} and ${c}/${a} cover the same whole group`,a===b&&b===c?a:null];
  }
}
function resultString(v, unit) {
  if (v === null) return 'Cannot be determined';
  if (unit === '%') return v.toFixed(1)+'%';
  return (unit.includes('points')?v.toFixed(1):v)+' '+unit;
}
function labPage(id, measure) {
  const l = exercises[id];
  if (!l) return missing();
  const tasks = D.calculations.filter(row=>row.lab===id);
  const m = tasks.find(r=>r.id===measure)||tasks[0], active = words(m.keys);
  const [formula,result] = calculation(m);
  return `<div class="labpage">${titleBlock(crumb('practice/labs','Calculations'),l.title,l.intro)}
    ${tabs('labs/'+id,m.id,tasks.map(r=>[r.id,r.prompt]),'Calculation')}
    <div class="two"><section class="labtask"><p class="kicker">${l.tag} · ${m.id}</p><h2>${copy(m.prompt)}</h2>
    <p>${cite(l.refs)}</p>
    <details class="answer" open><summary><span>Show calculation</span><span>Hide calculation</span></summary>
    <div><div class="formula">${formula}</div><strong class="answerValue">${resultString(result,m.unit)}</strong><p>${copy(m.explanation)}</p></div></details>
    ${note('Interpretation',l.caution,l.refs)}</section>
    <div><table><caption>Published inputs</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th></tr></thead>
    <tbody>${words(l.inputs).map(key=>{const f=facts[key], used=active.includes(key);return `<tr class="${used?'used':''}"><th scope="row">${used?'<small>Used</small> ':''}${copy(f.measure)} ${cite(f.refs)}</th><td>${f.value} ${f.unit}</td></tr>`}).join('')}</tbody></table></div></div>
    <details><summary>Compare code for ${m.id}</summary><example-code exercise="${id}" calculation="${m.id}"></example-code></details>
    ${strip(link('chapter/'+l.lesson,copy(lessons[l.lesson].title)),download('DEE-examples.zip','Code and inputs'),link('practice/labs','All calculations'))}</div>`;
}
