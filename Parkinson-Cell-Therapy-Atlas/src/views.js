const $ = selector => document.querySelector(selector);
const D = JSON.parse($('#data').textContent);
const indexById = rows => Object.fromEntries(rows.map(row => [row.id, row]));
const lessons = indexById(D.lessons), programs = indexById(D.programs), studies = indexById(D.studies);
const sources = indexById(D.sources), measures = indexById(D.outcomes), labs = indexById(D.exercises);
const sections = [...new Set(D.lessons.map(row => row.section))];
const paths = {
  family: {name: 'Daily life and study participation', desc: 'Graft studies measure movement, time at home and risks from surgery and follow-up care.',
    ids: 'P01 P02 P03 P06 P16 P18 P22 P24 P25 P27'.split(' ')},
  research: {name: 'Cell biology and clinical evidence', desc: 'Cell identity, donor relationships and trial design shape how researchers interpret a change in symptoms.',
    ids: 'P05 P06 P07 P08 P09 P10 P11 P12 P13 P14 P15 P16 P17 P18 P19 P20 P21 P22 P23 P26 P28'.split(' ')}
};
const arrow = '<span class="arr" aria-hidden="true">→</span>';
const esc = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const cite = ids => `<span class="citations">${ids.map(id => {
  const s = sources[id];
  return `<a href="#source-${s.number}" title="${esc(s.title)}">[${s.number}]</a>`;
}).join(' ')}</span>`;
const measureSource = m => `<a href="${esc(sources[m.refs[0]].url)}">${esc(m.locator)}</a> ${cite(m.refs)}`;
const link = (url,text,style='text-link') => `<a class="${style}" href="#${url}">${text} ${arrow}</a>`;
const back = (url,text) => `<a class="back" href="#${url}"><span aria-hidden="true">←</span> ${text}</a>`;
const art = id => $('#'+id).innerHTML;
const bar = (label,title,copy='',parent='home',parentName='Overview') => `<div class="wrap opening">${back(parent,parentName)}
  <div class="eyebrow">${label}</div><h1>${title}</h1>${copy ? `<p class="lead">${copy}</p>`:''}</div>`;
const flow = (items, name='Key distinctions') => `<ol class="flow" aria-label="${esc(name)}">${items.map(([a,b])=>`<li><span>${a}</span><strong>${b}</strong></li>`).join('')}</ol>`;
const note = (title,copy) => `<aside class="note"><b>${title}</b><p>${copy}</p></aside>`;
const tabs = (items, selected, label) => `<nav class="tabs" aria-label="${label}">${items.map(([url,name])=>`<a href="#${url}" ${url===selected?'aria-current="page"':''}>${name}</a>`).join('')}</nav>`;
const eyebrow = text => `<div class="eyebrow">${text}</div>`;
const lessonLink = (l,p='') => `<a href="#lesson/${l.id}${p?'/'+p:''}" class="lesson-link"><b>${l.title}</b>${arrow}</a>`;

function tracks() {
  return Object.entries(paths).map(([id,p],i)=>`<a class="path" href="#lessons/${id}"><div class="eyebrow">${i?'For clinicians &amp; researchers':'For people with PD &amp; families'}</div><h3>${p.name}</h3><p>${p.desc}</p><span class="text-link">Browse ${p.ids.length} topics ${arrow}</span></a>`).join('');
}

function programRows() {
  return `<div class="program-rows">${D.programs.map(p=>`<a href="#program/${p.id}">
    <span class="pmark ${p.id}" aria-hidden="true"></span><div><b>${p.name}</b><small>${p.region}</small></div><div>${p.product}</div>
    <div><span class="tag">${p.origin}</span> ${p.donor}</div>${arrow}</a>`).join('')}</div>`;
}

function home() {
  return `<section class="hero"><div class="wrap hero-inner">
    <div class="intro"><div class="eyebrow"><span class="dash"></span> Movement disorders <i></i> Kyoto</div>
      <h1>Stem cell therapies <br>for <em>Parkinson’s</em> disease</h1>
      <p>Two years after grafting in <a class="kyoto-paper" href="${sources.kyoto.url}#Fig2">Kyoto</a>, four of six people improved on a movement exam off medication. Their diaries showed no clear average gain in time with better movement. The study had no control group.</p>
      <div class="actions">${link('case/kyoto/group','Explore the Kyoto study','btn warm')}${link('programs','Compare programs','light-link')}</div>
    </div>
    <figure>${art('anatomy')}<figcaption>The grafts targeted the putamen. ${cite(['ninds','kyoto'])}</figcaption>
      <div class="kyoto-flow"><a href="${sources.kyoto.url}#Fig1">Sawamoto et al. · Fig. 1</a>
      <ol aria-label="Kyoto study populations"><li><b>7</b> safety follow-up</li><li><b>6</b> motor exams</li><li><b>4</b> improved OFF</li></ol>
      <span>OFF means more than 12 hours without medication. <a href="${sources.kyoto.url}#Fig2">Fig. 2c–d</a></span></div></figure>
  </div></section>
  <div class="wrap">
    <div class="data-strip"><span>In this review</span><div>
    ${[['lessons',D.lessons,'topics'],['programs',D.programs,'programs'],['labs',D.exercises,'analyses'],['sources',D.sources,'sources']].map(([url,group,name])=>`<a href="#${url}"><b>${group.length}</b> ${name}</a>`).join('')}</div></div>
    <section class="block"><h2>Cell replacement in Parkinson’s disease</h2><div class="pair routes">${tracks()}</div></section>
    <section class="block top-rule"><div class="split-head"><div>${eyebrow('Cell sources and studies')}<h2>Four programs</h2></div>${link('programs','Compare side by side')}</div>
      <p>Induced pluripotent stem cells (iPSCs) come from reprogrammed cells. Human embryonic stem cells (hESCs) come from embryos. An iPSC graft can come from the patient or a donor. ${cite(['nih','review'])}</p>${programRows()}</section>
    <section class="block top-rule"><h2>Worked examples</h2>
      <div class="pair"><a href="#case/kyoto/group" class="case-link">${dots(6,4)}<h3>Movement after grafting in Kyoto</h3><p>Four of six participants improved on the OFF motor examination at 24 months.</p><span class="text-link">Open the Kyoto case ${arrow}</span></a>
      <a href="#case/diary/hi" class="case-link"><div class="case-icon" aria-hidden="true">${['br_thi0','br_thi6','br_thi12','br_thi'].map(k=>`<i style="height:${measures[k].value*3}px"></i>`).join('')}</div>
      <h3>Useful ON time at home</h3><p>Home diaries in exPDite record time without troublesome involuntary movements.</p><span class="text-link">Open the diary case ${arrow}</span></a></div></section>
    ${note('About this edition','This selected review uses public reports and registries. It does not recommend a treatment or determine eligibility. '+link('about','How the evidence was chosen'))}
  </div>`;
}

function contents(path) {
  const all = !Object.hasOwn(paths,path);
  const p = all ? {name:'All topics',desc:'The review covers dopamine pathways, graft development, clinical studies and access to treatment.',ids:D.lessons.map(l=>l.id)} : paths[path];
  const groups = all ? sections.map(s=>[s,D.lessons.filter(l=>l.section===s)]) : [[p.name,p.ids.map(k=>lessons[k])]];
  return bar('Evidence review',p.name,p.desc)+`<div class="wrap">
    ${tabs([['lessons','All topics'],['lessons/family',paths.family.name],['lessons/research',paths.research.name]],all?'lessons':'lessons/'+path,'Topics')}
    <div class="contents-grid">${groups.map(([s,list])=>`<section><h2>${s}</h2>${list.map(l=>lessonLink(l,all?'':path)).join('')}</section>`).join('')}</div>
    ${link('glossary','Browse plain-language definitions')}</div>`;
}

const circuit = {
  origin: ['Substantia nigra','Dopamine-producing neurons here are lost in Parkinson’s disease. Their cell bodies normally sit in the midbrain.'],
  projection: ['Dopamine pathway','These fibers normally carry signals toward the striatum.'],
  target: ['Putamen','The studies discussed here place progenitors in this receiving region. The goal is a local supply of dopamine.']
};

function anatomyPanel() {
  return `<figure class="plate" data-selected="origin">${art('anatomy')}
    <div class="segments" aria-label="Highlight a part of the pathway" role="group">${Object.entries(circuit).map(([key,[label]])=>`<button data-part-button="${key}" aria-pressed="${key==='origin'}">${label}</button>`).join('')}</div>
    <figcaption><span role="status" id="circuit-caption">${circuit.origin[1]}</span> ${cite(['ninds','kyoto','review'])}</figcaption></figure>`;
}

function lessonData(l, research) {
  const groups = {
    P13: ['asp_graft','asp_follow','asp_low_diary','asp_high_diary'],
    P14: ['br_graft','br_ext','br_dhi','br_offhi'],
    P15: ['st_graft','st_end','st_sae','st_cell','st_offlo','st_offhi'],
    P16: ['ky_graft','ky_eval','ky_off','ky_on'],
    P17: ['ky_off_pts','ky_on_pts'],
    P18: ['br_thi0','br_thi','br_dhi','br_tlo0','br_tlo','br_dlo'],
    P19: ['ky_ki0','ky_ki1','ky_pet'],
    P22: ['asp_sae','asp_people','br_sae','st_sae','st_death','st_cell']
  };
  const ids = groups[l.id] || labs[l.lab]?.input;
  if (!ids?.length) return '';
  return `<details class="data-drawer" ${research?'open':''}><summary>Show the evidence · ${ids.length} observations</summary>${ids.map(id=>{
    const m=measures[id], s=studies[m.study];
    const spread = m.rangeLow!==null?' · range '+m.rangeLow+' to '+m.rangeHigh:m.sd!==null?' · SD '+m.sd:'';
    return `<div><small>${s?`<a href="#trials/${s.id}">${s.name}</a>`:'Preclinical pilot'} · ${m.visit} · ${m.state}</small>
      <strong>${m.metric} · ${number(m)}</strong><small>${m.stat}${spread} · ${m.population}${m.denominator?' · n = '+m.denominator:''} · ${measureSource(m)}</small></div>`;
  }).join('')}</details>`;
}

function lesson(l, path) {
  const p = Object.hasOwn(paths,path) && paths[path].ids.includes(l.id) ? paths[path] : null;
  const ids = p?p.ids:D.lessons.map(r=>r.id), index=ids.indexOf(l.id);
  const parent = p?'lessons/'+path:'lessons';
  const url = id => 'lesson/'+id+(p?'/'+path:'');
  const program = D.programs.find(a=>a.lesson===l.id);
  const topics = D.glossary.filter(g=>g.lesson===l.id);
  const fig = l.id==='P02' ? anatomyPanel() : l.id==='P05' ? art('progenitors') : '';
  const jump = {P01:['case/kyoto/group','Open the Kyoto case'],P06:['programs','Compare cell sources'],P17:['case/kyoto/measures','Inspect the measures'],P18:['case/diary/hi','Explore the diary'],P19:['case/kyoto/measures','Check the units'],P20:['case/diary/design','Read the trial designs'],P21:['case/diary/design','Compare trial designs'],P24:['case/kyoto/decision','Read the decision'],P28:['programs','Choose a program']}[l.id];
  const links = [program && link('program/'+program.id,'Study profile'),jump && link(...jump),l.lab && link('lab/'+l.lab,labs[l.lab].title)].filter(Boolean);
  return bar(l.section,l.title,l.lead,parent,p?p.name:'All topics')+`<div class="wrap reader-grid">
  <article class="prose"><p>${l.body} ${cite(l.refs.slice(0,3))}</p>${fig}${flow(l.visual)}
    <p>${l.evidence} ${cite(l.refs)}</p>${lessonData(l,path==='research')}${note('Limit of the evidence',l.limit)}
    <div class="actions">${links.join('')}</div>
    <div class="stepper">${index?back(url(ids[index-1]),lessons[ids[index-1]].title):back(parent,'Contents')}${index+1<ids.length?link(url(ids[index+1]),lessons[ids[index+1]].title,'btn'):link(parent,'Contents','btn')}</div>
  </article><aside class="rail"><label for="jump">${p?p.name:'All topics'}</label><select id="jump" data-route>${ids.map(id=>`<option value="${url(id)}" ${id===l.id?'selected':''}>${lessons[id].title}</option>`).join('')}</select>
    ${topics.map(g=>`<details><summary>${g.term}</summary><p>${g.definition} ${cite(g.refs)}</p></details>`).join('')}
    ${link('glossary','Full glossary')}<h3>Sources</h3>${l.refs.map(k=>`<p>${cite([k])} <a href="${esc(sources[k].url)}">${esc(sources[k].title)}</a></p>`).join('')}
  </aside></div>`;
}
