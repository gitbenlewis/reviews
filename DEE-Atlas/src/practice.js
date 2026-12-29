const lessons = byId(D.lessons), exercises = byId(D.labs), cases = byId(D.cases);
const tools = {labs:'Open calculation', cases:'Follow case', studies:'Review study', kcnt1:'Explore KCNT1', patterns:'Compare patterns', iciss:'Follow ICISS', glossary:'View glossary', about:'Read safety resources'};
const pathLabel = route => tools[route.split('/')[0]];
const crumb = (path, text) => `<a href="#${path}">${text}</a>`;
const smallHead = (text, tag = '') => `<div class="crumb">${crumb('home','Atlas')} / ${text}${tag?' / '+tag:''}</div>`;
function qa(q, label) {
  return `<div class="check" data-q="${q.id}"><p class="kicker">${label}</p><h3>${copy(q.question)}</h3>
    <div class="choices">${['a','b'].map(key=>`<button data-choice="${key.toUpperCase()}" aria-pressed="false"><span>${key.toUpperCase()}</span>${copy(q[key])}</button>`).join('')}</div>
    <div class="feedback" role="status"></div>
    <div class="printonly">Answer ${q.answer} · ${copy(q.why)}</div></div>`;
}
const prompts = byId([...D.questions, ...D.steps]);
main.addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (!button) return;
  const block = button.closest('.check');
  const q = prompts[block.dataset.q];
  const pass = q.answer === button.dataset.choice;
  for (const b of block.querySelectorAll('[data-choice]')) {
    b.setAttribute('aria-pressed', b === button ? 'true' : 'false');
    b.classList.toggle('right',b === button && pass);
    b.classList.toggle('wrong',b === button && !pass);
  }
  $('.feedback',block).innerHTML = `<p><b>${pass?'Correct.':'Review the evidence.'}</b> ${copy(q.why)} ${cite(q.refs)}</p>`;
});
function courseList(k) {
  const list = D.lessons.filter(l=>l.id.startsWith(k?'K':'G'));
  const groups = k ? ['Clinical spectrum','Genes and channels','Natural history and care','Interventions and trials'] :
    ['Foundations','Newborns and infants','Syndromes over time','From a pattern to a cause','Biology, care and safety','Outcomes and adulthood'];
  const n = k ? 3 : 4;
  return `<div class="coursegrid">${groups.map((tag,i) =>
    `<section><h3>${tag}</h3>${list.slice(i*n,(i+1)*n).map(l=>`<a class="rowlink" href="#chapter/${l.id}"><small>${l.id}</small><span>${copy(l.title)}</span><span aria-hidden="true">›</span></a>`).join('')}</section>`).join('')}</div>`;
}
function lessonPage(id) {
  const l = lessons[id];
  if (!l) return missing();
  const k = id.startsWith('K'), n = Number(id.slice(1));
  const list = D.lessons.filter(row=>row.id[0]===id[0]);
  const home = k?'kcnt1':'chapters';
  const questions = D.questions.filter(q=>q.lesson===id);
  const cls = k?'KCNT1':'DEE';
  const before = list[n-2], after = list[n];
  return `<div class="readingpage">${smallHead(crumb(home,cls+' course'),id)}
    <div class="readerlayout"><article>
    <div class="lessonmeta"><span class="kicker">${cls} · Lesson ${n} of ${list.length}</span><button class="textbtn" data-action="print">Print lesson</button></div>
    <h1>${copy(l.title)}</h1><p class="lead">${copy(l.lead)}</p>
    <h2>${copy(l.head)}</h2><p>${copy(l.body)} ${cite(l.refs)}</p>
    <div class="worked"><span class="kicker">Reading the evidence</span><h2>${copy(l.example)}</h2><p>${copy(l.interpretation)} ${cite(l.exampleRefs)}</p>
    ${link(l.tool,pathLabel(l.tool))}</div>
    ${id==='G20'?safetyLinks():''}
    <h2>Check your understanding</h2>
    ${questions.map((q,i)=>qa(q,'Question '+(i+1))).join('')}
    <div class="turnpage"><a href="#${before?'chapter/'+before.id:home}">← ${before?before.id:'Contents'}</a>
    ${go(after?'chapter/'+after.id:home,after?'Next · '+after.id:'Back to course')}</div>
    ${printRefs([l.refs,l.exampleRefs].join(' '))}</article>
    <aside><details class="lessonindex" open><summary>${cls} course</summary>
    <nav aria-label="Lesson index">${list.map(row=>`<a href="#chapter/${row.id}" ${row.id===id?'aria-current="page"':''}><small>${row.id}</small>${copy(row.title)}</a>`).join('')}</nav></details>
    <div class="asidebox"><p class="kicker">Related reading</p>${link('chapter/'+l.next,copy(lessons[l.next].title))}${link('glossary','Glossary')}</div></aside>
    </div></div>`;
}
function printRefs(refs) {
  return `<div class="printonly"><h2>Sources</h2>${[...new Set(words(refs))].map(id=>{const r=sources[id];return `<p>[${numbers[id]}] ${esc(r.author)}. ${esc(r.title)}. ${r.year}. ${esc(r.locator)}. ${esc(r.url)}</p>`}).join('')}</div>`;
}
function practice(which) {
  const lab = which==='labs';
  const records = lab ? D.labs : D.cases;
  return titleBlock('Practice',lab?'Calculation labs':'Evidence cases',lab?
    'Use published numbers, inspect each formula and run the same calculations in Python, R, Rust or Python + Rust.':
    'Follow a real study in three steps. Choose an answer to see which observations support it.') +
    tabs('practice',lab?'labs':'cases',[['cases','8 cases'],['labs','12 labs']],'Practice type') +
    `<div class="grid practice">${records.map((r,i)=>`<a class="card" href="#${lab?'labs/'+r.id:'cases/'+r.id+'/1'}"><small>${lab?r.id:'Case '+String(i+1).padStart(2,'0')} · ${esc(r.tag||r.origin)}</small><h3>${copy(r.title)}</h3><span class="link">${lab?'Calculate':'Start case'} →</span></a>`).join('')}</div>`+
    strip(link('chapters','DEE course'),link('library','Data and code'));
}
function casePage(id, step) {
  const record = cases[id];
  if (!record) return missing();
  const steps = D.steps.filter(s=>s.caseId===id);
  const current = steps.find(r=>String(r.step)===step) || steps[0];
  const n = current.step;
  return `<section class="narrow">${smallHead(crumb('practice','Cases'),record.origin)}
    <p class="kicker">Study walkthrough · Step ${n} of ${steps.length}</p><h1>${copy(record.title)}</h1>
    <nav class="progress" aria-label="Case steps">${steps.map(s=>`<a href="#cases/${id}/${s.step}" ${s.step===n?'aria-current="step"':''}>Step ${s.step}</a>`).join('')}</nav>
    <p class="lead">${copy(current.context)} ${cite(current.refs)}</p>${qa(current,'Interpret the evidence')}
    <div class="turnpage">${link(n===1?'practice':'cases/'+id+'/'+(n-1),n===1?'All cases':'Previous step')}
    ${n<steps.length?go('cases/'+id+'/'+(n+1),'Next step'):go('labs/'+record.lab,'Related lab · '+record.lab)}</div>
    ${strip(link('chapter/'+record.chapter,'Read the lesson'),link('cases/'+id+'/1','Restart case'))}
    ${printRefs(current.refs)}</section>`;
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
  return `<div class="labpage">${titleBlock(crumb('practice/labs','Labs')+' / '+id,l.title,l.intro)}
    ${tabs('labs/'+id,m.id,tasks.map((r,i)=>[r.id,'Question '+(i+1)]),'Calculation')}
    <div class="two"><section class="labtask"><p class="kicker">${l.tag} · ${m.id}</p><h2>${copy(m.prompt)}</h2>
    <p>Use the highlighted inputs. ${cite(l.refs)}</p>
    <details class="answer"><summary><span>Show calculation</span><span>Hide calculation</span></summary>
    <div><div class="formula">${formula}</div><strong class="answerValue">${resultString(result,m.unit)}</strong><p>${copy(m.explanation)}</p></div></details>
    ${note('Interpretation',l.caution,l.refs)}</section>
    <div><table><caption>Published inputs</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th></tr></thead>
    <tbody>${words(l.inputs).map(key=>{const f=facts[key], used=active.includes(key);return `<tr class="${used?'used':''}"><th scope="row">${used?'<small>Used</small> ':''}${copy(f.measure)} ${cite(f.refs)}</th><td>${f.value} ${f.unit}</td></tr>`}).join('')}</tbody></table></div></div>
    <details><summary>Compare code for ${m.id}</summary><example-code exercise="${id}" calculation="${m.id}"></example-code></details>
    ${strip(link('chapter/'+l.lesson,'Read the lesson'),download('DEE-examples.zip','Code and inputs'),link('practice/labs','All labs'))}</div>`;
}
