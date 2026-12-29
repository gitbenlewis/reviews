'use strict';

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const view = $('#view');
const h = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad = n => String(n).padStart(2,'0');
const number = n => n.toLocaleString('en-US');
const uniq = rows => [...new Set(rows)];
const byId = (rows,id) => rows.find(r => r.id === id) || rows[0];
const pct = (n,total) => total ? (n>0 && n/total<.001 ? 'Below 0.1%' : `${+(100*n/total).toFixed(n/total<.01?2:1)}%`) : 'Undefined';
const ratio = (n,total) => `${number(n)} / ${number(total)}`;
const titleCase = x => x[0].toUpperCase()+x.slice(1);
const option = (value,label,current) => `<option value="${h(value)}"${value===current?' selected':''}>${h(label)}</option>`;
const choices = (id,label,items,current,all='') => `<label>${h(label)}<select id="${id}">
  ${all ? option('',all,current) : ''}${items.map(o=>Array.isArray(o)?option(o[0],o[1],current):option(o,o,current)).join('')}</select></label>`;
const search = (id,label) => `<label class="search">${label}<input id="${id}" type="search" placeholder="${label}" autocomplete="off"></label>`;
const normalize = input => String(input).toLowerCase().replace(/[-‐‑–−_]/g,'');
function matches(input, query) {
  const content = normalize(input);
  return normalize(query).trim().split(/\s+/).every(term => content.includes(term));
}
const indexText = record => JSON.stringify(Object.values(record));
const empty = '<p class="empty">No matching records. Try a shorter term or clear a filter.</p>';
const field = (k,v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
const fields = (row,pairs) => `<dl>${pairs.map(([k,label])=>field(label,h(row[k]))).join('')}</dl>`;
const caution = text => `<div class="caution"><b>Interpretation</b> ${h(text)}</div>`;
const link = (path,label) => `<a href="#${h(path)}">${h(label)}</a>`;
const go = (path,label) => `<a class="arrow" href="#${h(path)}">${h(label)} <span aria-hidden="true">→</span></a>`;
const read = n => go('chapter/'+n, 'Read chapter '+n);
const web = (url,label) => `<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(label)} ↗</a>`;
const intro = (tag,title,lead,action='') => `<div class="intro"><div class="eyebrow">${tag}</div>
  <h1>${h(title)}</h1><div class="deck"><p>${lead}</p>${action}</div></div>`;
const idLine = row => `<span class="identifier">${h(row.id)}</span>`;
const status = (n,all,unit='records') => `${n} of ${all} ${unit}`;
const count = (rows,all) => `<p class="hint" role="status">${status(rows.length,all.length)}</p>`;
const answers = new Map();
const sources = new Map(D.sources.map((s,i)=>[s.id,{...s,n:i+1}]));
const heading = n => D.chapters.find(c=>c.number===n);
const protein = gene => D.isoforms.find(p=>p.gene===gene && p.name!=='KRAS4A');
const variant = (gene,allele) => D.variants.find(v=>v.gene===gene && v.allele===allele);
const compound = name => D.drugs.find(d=>d.name===name);
const accession = id => web(`https://www.uniprot.org/uniprotkb/${id.split('-')[0]}/entry`,id);
const sourcePath = s => s.n<=12 ? 'source-'+s.n : 'source/'+s.id;

function cite(ids) {
  return `<span class="cites">${uniq(ids).map(id=>{
    const s = sources.get(id);
    return `<button data-ref="${s.id}" aria-label="Source ${s.n}, ${h(s.author)}, ${h(s.year)}" title="${h(s.title)}" aria-haspopup="dialog">${s.n}</button>`;
  }).join('')}</span>`;
}

function sourceInfo(s,dialog=false) {
  return `<article class="source" data-source="${s.id}" ${dialog?'':`id="source-${s.n}"`}>
    <div class="metadata">${s.kind} · ${s.year} · ${idLine(s)}</div>
    <h3>${dialog?'':`<a class="ref-num" href="#${sourcePath(s)}">[${s.n}]</a> `}${h(s.title)}</h3>
    <p>${h(s.author)} · ${h(s.locator)}</p>
    <div class="tools">${web(s.url,'Open original record')}
      ${s.id==='p34096690'?web('https://doi.org/10.1056/NEJMoa2103695','Article DOI'):''}
      ${s.id==='pdb6OIM'?web('https://www.cancer.gov/publications/dictionaries/cancer-drug/def/sotorasib','Sotorasib · NCI'):''}
      ${dialog?go(sourcePath(s),'Source and related records'):''}</div>
    </article>`;
}

function modal(id,opener) {
  opener.focus({preventScroll:true});
  const element = $(id);
  element.showModal();
  element.scrollTop=0;
}
function showSource(button) {
  const s = sources.get(button.dataset.ref);
  $('#citation-title').textContent = `Source ${s.n} · ${s.id}`;
  $('#citation-body').innerHTML=sourceInfo(s,true);
  modal('#citation',button);
}
const sections = {
  chapters:[['chapters','Chapters'],['timeline','Timeline'],['exercises','Exercises']],
  sequence:[['sequence','Protein sequences'],['variants','Variants'],['structures','3D structures'],['genes','Assays'],['pathways','Signaling']],
  landscape:[['landscape','Mutation frequencies'],['comutations','Co-mutations'],['exercises','Exercises']],
  drugs:[['drugs','Drug profiles'],['combinations','Combinations'],['resistance','Resistance'],['biomarkers','Biomarkers']],
  trials:[['trials','Study browser'],['cases','Case studies'],['evidence','Four cohorts'],['authorizations','US FDA actions']],
  sources:[['sources','Source index'],['downloads','Downloads']]
};
const groupFor = page => {
  const canonical = {chapter:'chapters',assays:'genes',source:'sources'}[page] || page;
  return Object.keys(sections).find(g=>sections[g].some(([key])=>key===canonical));
};
function tabs(page) {
  const group=groupFor(page);
  if(!group) return '';
  const selected={chapter:'chapters',assays:'genes',source:'sources'}[page]||page;
  return `<nav class="tabs" aria-label="Related tools">${sections[group].map(([key,label])=>
    `<a href="#${key}" ${selected===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
}
function replace(path) {
  history.replaceState(null,'','#'+path);
}
function buttonGroup(id, items, value) {
  return items.map(([v,label])=>`<button data-${id}="${v}" aria-pressed="${v===value}">${h(label)}</button>`).join('');
}
function press(selector,target) {
  $$(selector).forEach(button=>button.setAttribute('aria-pressed',button===target));
}
function clearFilters(node) {
  $$('select,input',node).forEach(el=>el.value='');
}
function drilldowns(data) {
  const {gene,allele}=data, v=variant(gene,allele);
  if (!v) return '';
  const p=protein(gene), path=D.pathways.find(r=>r.gene===gene && r.allele===allele);
  const crystal=D.complexes.find(c=>c.gene===gene && c.variant===allele);
  return `<div class="tools">${go(`sequence/${p.id}/${v.residue}`,`${p.name} sequence`)}
    ${crystal?go(`structures/${crystal.pdb}/${v.residue}`,'Structure '+crystal.pdb):''}
    ${path?go('pathways/'+path.id,'Signaling experiment'):''}
    ${data.id!==v.id?go('variants/'+v.id,`${v.gene} ${v.allele}`):''}
    ${D.frequencies.some(r=>r.gene===gene&&r.allele===allele)?go(`landscape/${gene}/${allele}`,'Cohort map'):''}
    ${!data.study&&D.trials.some(t=>t.gene===gene&&t.allele===allele)?go('trials/'+v.id,'Study records'):''}
    </div>`;
}

// Schematic proportions are independent of the selected experimental structures.
function switchDiagram() {
  const lipids=Array.from({length:27},(_,i)=>{
    const x=i*22-18,t=2*Math.PI*x/680;
    return `<g transform="translate(${x},${25+10*Math.sin(t)}) rotate(${5*Math.cos(t)})"><use href="#lipid"/><use href="#lipid" transform="translate(0 35) scale(1 -1)"/></g>`;
  }).join('');
  return `<svg viewBox="0 0 540 307" class="switch-art" role="img" aria-labelledby="switch-caption switch-desc">
    <title id="switch-caption">Membrane-associated RAS and the RAF signaling branch</title>
    <desc id="switch-desc">SOS promotes exchange, GAP accelerates GTP hydrolysis and GTP-bound RAS can engage RAF. The drug state shows attachment to Cys12 in GDP-bound KRAS G12C.</desc>
    <defs>
      <g id="lipid" fill="#84bca3" stroke="#84bca3" stroke-width="1.6" stroke-linecap="round">
        <circle r="4.5"/><path d="M-2 4V15M2 4l1 7 3 3" fill="none"/>
      </g>
      <linearGradient id="body-fill" x1="0" y1=".2" x2="1" y2=".9">
        <stop stop-color="#75b9a2"/><stop offset="1" stop-color="#3d8c77"/>
      </linearGradient>
      <linearGradient id="raf-fill" x1=".1" y1="0" x2=".9" y2="1">
        <stop stop-color="#edcd75"/><stop offset="1" stop-color="#e8b653"/>
      </linearGradient>
      <marker id="head" markerWidth="7" markerHeight="7" refX="5.7" refY="3.5" orient="auto">
        <path d="M1 1l5 2.5L1 6" stroke="#f6dc96" stroke-width="1.2" fill="none"/>
      </marker>
    </defs>
    <g opacity=".6">${lipids}</g>
    <g class="anchor"><path d="M228 45l5 7-6 8 8 9-3 8" stroke="#ffce75" stroke-width="5"/>
      <path d="M232 77q-12 5-4 14t-3 14" stroke="#b9e0c8" stroke-width="6"/></g>
    <path class="contour" d="M174 126c11-32 35-44 60-36s52-2 75 21c24 25 15 40 23 60s-5 47-28 55-31 33-66 28-62 3-80-27-32-51-13-75q8-10 29-26Z"/>
    <g class="core">
      <path d="M169 132c6-28 31-43 56-32 21 9 46-5 68 10 25 17 12 37 28 56 11 13 8 37-13 47-24 11-20 31-59 30-30 0-62 13-79-17-13-23-35-45-19-69q6-12 18-25Z" fill="url(#body-fill)" stroke="#afddc7" stroke-width="2"/>
      <path d="M167 182q-10-26 17-38t31-35m22 5q3 19 35 14t27 24m-119 58q9 29 39 13t51 5" fill="none" stroke="#c8ead4" stroke-linecap="round" stroke-width="6" opacity=".48"/>
      <text x="233" y="157" class="ras-name">RAS</text>
      <rect x="177" y="171" rx="20" width="117" height="38" fill="#143f37"/>
      <text id="nt" x="209" y="196">GTP</text>
      <g fill="#f4d279" stroke="#143f37" stroke-width="1.5"><circle cx="241" cy="190" r="7"/><circle cx="257" cy="190" r="7"/><circle id="third" cx="273" cy="190" r="7" fill="#ff9571"/></g>
    </g>
    <g class="exchange">
      <path d="M83 153q14-38 77-43" class="flow" marker-end="url(#head)"/>
      <text x="63" y="101">SOS</text><text class="sub" x="63" y="123">Exchange</text>
    </g>
    <g class="hydrolysis">
      <path d="M156 211q-29 14-62-3" class="flow" marker-end="url(#head)"/>
      <text x="64" y="241">GAP</text><text class="sub" x="64" y="263">Hydrolysis</text>
    </g>
    <g class="drug">
      <path d="M189 172l-32-22-27 8" stroke="#ffcf72" stroke-width="4" fill="none"/>
      <circle cx="189" cy="172" r="6" fill="#fcbd66" stroke="#133c32" stroke-width="2"/>
      <path d="M111 147l20 11-2 21-18 10-19-12 1-20Z" fill="#fa9066" stroke="#ffc891" stroke-width="2"/>
      <text x="77" y="123">Cys12</text>
      <path d="M112 129h47l26 33M86 201l13-15" class="leader"/>
      <text class="sub" x="76" y="222">Sotorasib</text>
    </g>
    <g class="relay">
      <path class="flow" marker-end="url(#head)" d="M335 170q13-52 58-55"/>
      <path class="flow" marker-end="url(#head)" d="M445 144v25"/>
      <path class="flow" marker-end="url(#head)" d="M445 211v25"/>
      <g fill="url(#raf-fill)">
        <path d="M405 107c4-20 29-22 45-17 29-4 44 26 30 40-10 10-23 3-34 7-33 10-54-9-41-30Z"/>
        <rect x="406" y="175" width="78" height="34" rx="17"/>
        <rect x="406" y="242" width="78" height="34" rx="17"/>
      </g>
      <text x="445" y="121">RAF</text><text x="445" y="199">MEK</text><text x="445" y="266">ERK</text>
    </g>
    <text x="235" y="290" class="sub" id="signal">RAF recruitment</text>
  </svg>`;
}

function home(state) {
  const modes = {
    gdp:['GDP bound','Hydrolysis weakens RAF binding','A GTPase-activating protein (GAP) accelerates hydrolysis. Loss of one phosphate leaves GDP-bound RAS with lower affinity for RAF.',['p9219684','p8332195'],'Reduced RAF binding','1WQ1'],
    gtp:['GTP bound','Exchange enables signaling','The exchange factor SOS helps RAS release GDP. When GTP binds, RAS can recruit RAF and relay a signal through MEK to ERK.',['p9690470','p8332195','p8413257'],'RAF recruitment','6XI7'],
    drug:['G12C + drug','Cys12 provides an anchor','KRAS G12C still visits the GDP state. Sotorasib bonds to cysteine 12 in this state, trapping an inactive form of the protein.',['pdb6OIM','p26841430'],'GDP-state capture','6OIM']
  };
  if(!Object.hasOwn(modes,state)) state='gtp';
  view.innerHTML = `<section id="switch" data-state="${state}" class="hero">
    <div class="hero-copy">
      <div class="eyebrow">Molecular oncology <span class="rule"></span> Interactive review</div>
      <h1>RAS signaling <br><em>in cancer</em></h1>
      <p class="standfirst">How does a change at one amino acid shape a tumor’s response? Follow KRAS, NRAS and HRAS from the molecular switch to patient studies.</p>
      <div class="tools"><a class="primary" href="#chapters">Browse ${D.chapters.length} chapters <span aria-hidden="true">→</span></a>${go('cases','Explore six cases')}</div>
      <p class="edition">Evidence through 22 December 2026</p>
    </div>
    <figure class="switch-box">
      <div class="plate"><b>01</b> The RAS switch <span>SCHEMATIC</span></div>
      ${switchDiagram()}
      <div class="state-controls" role="group" aria-label="Signaling state">${buttonGroup('state',Object.entries(modes).map(([k,m])=>[k,m[0]]),state)}</div>
      <figcaption aria-live="polite">${Object.entries(modes).map(([k,m])=>
        `<div id="${k}" ${k===state?'':'hidden'}><strong>${m[1]}</strong><p>${m[2]} ${cite(m[3])}</p>
        ${go('structures/'+m[5],`Open structure ${m[5]}`)}</div>`).join('')}</figcaption>
    </figure>
  </section>
  <section class="start"><div class="section-head"><h2>Follow one variant</h2><span class="tag">KRAS G12C</span></div>
    <div class="journey">${[
      ['sequence/b-kras4b/12','Find residue 12','Locate the glycine that becomes cysteine in the phosphate-binding loop.'],
      ['structures/6OIM/12','Inspect the bond','Rotate the crystal structure to find the attachment site for sotorasib.'],
      ['pathways/b-path-egfr','Trace the rebound','Look for a route to renewed signaling in colorectal cancer cells.'],
      ['evidence','Compare the cohorts','Check who entered each response denominator in CodeBreaK 100.']
    ].map(([url,title,text],i)=>`<a href="#${url}"><span>${pad(i+1)} <i aria-hidden="true">↗</i></span><h3>${title}</h3><p>${text}</p></a>`).join('')}</div>
  </section>
  <section class="quick"><h2>Explore the atlas</h2>${Object.values(sections).map(items=>`<div>${items.map(([key,label])=>go(key,label)).join('')}</div>`).join('')}
    <p class="hint">The switch summarizes a single branch. The circles represent the two phosphates of guanosine diphosphate (GDP) or the three of guanosine triphosphate (GTP). Their number gives no estimate of cellular signal strength.</p></section>`;

  function switchTo(value) {
    $('#switch').dataset.state=value;
    press('button[data-state]', $(`button[data-state="${value}"]`));
    for(const key in modes) $('#'+key).hidden=key!==value;
    $('#nt').textContent=value==='gtp'?'GTP':'GDP';
    $('.ras-name').textContent=value==='drug'?'KRAS':'RAS';
    $('#signal').textContent=modes[value][4];
  }
  $$('button[data-state]').forEach(b=>b.onclick=()=>{
    switchTo(b.dataset.state);
    replace('switch/'+b.dataset.state);
  });
  switchTo(state);
}

const guide = [
  ['timeline','Trace the discoveries'],['sequence','Align four RAS proteins'],['structures/6OIM','Inspect KRAS G12C'],['genes','Compare matched rates'],
  ['sequence/b-kras4b/186','Find the membrane anchor'],['pathways','Follow a signaling branch'],['variants','Compare substitutions'],
  ['landscape','Reconstruct a frequency'],['comutations','Build a two-by-two table'],['cases/c-case-leukemia','Study acute myeloid leukemia'],
  ['pathways/b-path-immune','Trace immune cell changes'],['structures/8AZV','Explore a switch II pocket'],
  ['structures/8V3A','Inspect dual-state inhibition'],['structures/7RPZ/12','Find Asp12'],['structures/9BG6/12','Inspect a three-part complex'],
  ['drugs/t-drug-bi3406/t-drug-bi1701963','Compare SOS1 inhibitors'],['drugs/t-drug-setidegrasib/t-drug-eli002','Compare degradation and vaccination'],
  ['resistance','Examine resistance'],['combinations','Compare trial designs'],['authorizations','Check US FDA actions'],
  ['biomarkers','Investigate biomarker selection'],['exercises','Try the worked examples']
];
const part = n => n<=7?'Molecular foundations':n<=11?'Tumors and their context':n<=17?'Therapeutic strategies':'Translation and analysis';

function chaptersPage() {
  view.innerHTML=tabs('chapters')+intro('Reading guide','Chapters','Start at the beginning or choose a question. Each chapter includes two knowledge checks and an interactive companion.',go('chapter/1','Start reading'))+
    `<div class="filters">${search('chapter-search','Find a chapter')}
    ${choices('part','Section',uniq(D.chapters.map(c=>part(c.number))),'','All sections')}<button id="clear">Clear</button></div>
    <div id="contents"></div>`;
  function filter() {
    const rows=D.chapters.filter(c=>(!$('#part').value || part(c.number)===$('#part').value)&&matches(indexText(c),$('#chapter-search').value));
    $('#contents').innerHTML=`<p class="hint" role="status">${status(rows.length,D.chapters.length,'chapters')}</p>`+
      (rows.length?uniq(rows.map(c=>part(c.number))).map(key=>`<section class="chapter-group">
        <h2>${key}</h2><div>${rows.filter(c=>part(c.number)===key).map(c=>`<a href="#chapter/${c.number}">
        <span class="ordinal">${pad(c.number)}</span><div><h3>${h(c.title)}</h3><p>${h(c.question)}</p></div><span aria-hidden="true">↗</span></a>`).join('')}</div></section>`).join(''):empty);
  }
  $('#chapter-search').oninput=$('#part').onchange=filter;
  $('#clear').onclick=()=>{clearFilters($('.filters'));filter();};
  filter();
}

function readChapter(number,anchor) {
  const c=heading(Number(number))||D.chapters[0],n=c.number;
  const previous=heading(n-1),next=heading(n+1);
  view.innerHTML=`<div class="reader"><div class="chapter-head">
    <div class="eyebrow">${link('chapters','Chapters')} / ${part(n)} / ${pad(n)} of ${D.chapters.length}</div>
    <h1>${h(c.title)}</h1><p>${h(c.question)}</p></div>
    <div class="reader-body"><aside>
      <div class="kicker">In this chapter</div>
      <nav aria-label="Chapter outline">${c.sections.map((s,i)=>link(`chapter/${n}/${i+1}`,s.title)).join('')}
        ${link(`chapter/${n}/quiz`,'Knowledge checks')}</nav>
      <div class="companion">${go(...guide[n-1])}</div>
      <label>Jump to chapter<select id="chapter-select">${D.chapters.map(ch=>option(ch.number,`${pad(ch.number)} · ${ch.title}`,n)).join('')}</select></label>
    </aside><article>
      ${c.sections.map((s,i)=>`<section id="section-${i+1}" tabindex="-1"><h2>${h(s.title)}</h2><p>${h(s.text)} ${cite(s.refs)}</p></section>`).join('')}
      <div class="takeaway"><div class="kicker">Takeaway</div><p>${h(c.takeaway)}</p>${go(...guide[n-1])}</div>
      <section id="section-quiz" tabindex="-1"><h2>Knowledge checks</h2>
        ${c.quizzes.map((q,i)=>`<fieldset data-quiz="${i}"><legend>${i+1}. ${h(q.question)}</legend>
          ${q.choices.map((label,j)=>`<button data-choice="${j}" aria-pressed="false"><span>${String.fromCharCode(65+j)}</span>${h(label)}</button>`).join('')}
          <div class="feedback" role="status"></div></fieldset>`).join('')}</section>
      <nav class="step" aria-label="Chapter progress">
        ${previous?link(`chapter/${n-1}`,`← ${pad(n-1)} · ${previous.title}`):link('chapters','← All chapters')}
        ${next?go(`chapter/${n+1}`,`${pad(n+1)} · ${next.title}`):go('exercises','Practice with data')}</nav>
    </article></div></div>`;
  $('#chapter-select').onchange=e=>location.hash='chapter/'+e.target.value;
  $$('[data-quiz]').forEach((group,i)=>{
    const q=c.quizzes[i],key=`${n}-${i}`;
    function choose(value) {
      const success=value===q.correct;
      $$('[data-choice]',group).forEach((btn,j)=>{
        btn.setAttribute('aria-pressed',value===j);
        btn.classList.toggle('solution',q.correct===j);
        btn.classList.toggle('incorrect',value===j&&!success);
      });
      $('.feedback',group).innerHTML=`<strong>${success?'Correct.':`Answer ${String.fromCharCode(65+q.correct)}. `}</strong> ${h(q.explanation)} ${cite(q.refs)}`;
      answers.set(key,value);
    }
    $$('[data-choice]',group).forEach((btn,j)=>btn.onclick=()=>choose(j));
    if(answers.has(key)) choose(answers.get(key));
  });
  if(anchor==='quiz'||(Number(anchor)>0&&Number(anchor)<=c.sections.length))return document.getElementById('section-'+anchor);
}

function timeline(id) {
  const t=byId(D.timeline,id);
  view.innerHTML=tabs('timeline')+intro('Historical experiments','A timeline of RAS','Select a year to separate the original experiment from what became clear later.',read(1))+
    `<div class="history"><div class="history-list" aria-label="Milestones">${D.timeline.map((e,i)=>
       `<a href="#timeline/${e.id}" ${e===t?'aria-current="step"':''}><b>${h(e.year)}</b><span>${h(e.title)}</span></a>`).join('')}</div>
    <article class="history-focus"><div class="date">${h(t.year)}</div><h2>${h(t.title)}</h2>
      ${fields(t,[['experiment','Experiment'],['finding','Finding']])}${caution(t.limitation)}${cite(t.refs)}
      <div class="step">${D.timeline[D.timeline.indexOf(t)-1]?link('timeline/'+D.timeline[D.timeline.indexOf(t)-1].id,'← Previous'):''}
        ${D.timeline[D.timeline.indexOf(t)+1]?go('timeline/'+D.timeline[D.timeline.indexOf(t)+1].id,'Next milestone'):read(2)}</div>
    </article></div>`;
  const active=$('.history-list [aria-current]');
  active.parentElement.scrollTop=active.offsetTop-(active.parentElement.clientHeight-active.offsetHeight)/2;
}

const library = [
  ['variants','Variant',r=>r.gene+' '+r.allele],['drugs','Therapy',r=>r.name],['structures','Structure',r=>r.pdb+' · '+r.label],
  ['cases','Case',r=>r.disease],['trials','Study',r=>r.study+' · '+r.disease],['pathways','Experiment',r=>r.branch+' · '+r.gene],
  ['timeline','History',r=>r.year+' · '+r.title],['combinations','Combination',r=>r.name],['biomarkers','Biomarker',r=>r.name],
  ['resistance','Resistance',r=>r.name],['authorizations','FDA action',r=>r.date+' · '+r.agent],
  ['exercises','Exercise',r=>r.name],['sequence','Protein',r=>r.name+' · '+r.uniprot]
];
function relatedRecords(id) {
  const out=[];
  for(const [key,label,name] of library) {
    const rows=key==='structures'?D.complexes:key==='sequence'?D.isoforms:D[key];
    for(const row of rows) {
      if(row.refs.includes(id)) out.push(go(`${key}/${row.pdb||row.id}`,`${label} · ${name(row)}`));
    }
  }
  for(const c of D.chapters) {
    if(c.sections.concat(c.quizzes).some(s=>s.refs.includes(id))) out.push(go('chapter/'+c.number,`${pad(c.number)} · ${c.title}`));
  }
  for(const group of uniq(D.assays.filter(a=>a.refs.includes(id)).map(r=>r.group)))out.push(go('assays/'+group,'Assay · '+group));
  for(const c of D.cohorts.filter(r=>r.refs.includes(id))) out.push(go('landscape/'+c.id,c.disease));
  return out.length?`<section class="linked"><h2>Linked records</h2>${out.join('')}</section>`:'';
}
function source(id) {
  const s=sources.get(id);
  if(!s) return references();
  view.innerHTML=tabs('source')+intro('Bibliography','Source '+s.n,'Open the publication or database record online. The source ID also appears in the downloadable tables.',go('sources','All sources'))+
    `<div class="narrow">${sourceInfo(s)}${relatedRecords(id)}</div>`;
}
function references() {
  view.innerHTML=tabs('sources')+intro('Evidence and scope','Source index','A narrative review of selected studies available through 22 December 2026. External records require internet access. Use the stable ID to cross-reference the guide and data tables.',go('downloads','Download citations'))+
  `<div class="filters">${search('source-search','Find a source or ID')}${choices('source-kind','Evidence type',uniq(D.sources.map(r=>r.kind)).sort(),'','All types')}
    ${choices('source-year','Year',uniq(D.sources.map(r=>r.year)).sort().reverse(),'','All years')}<button id="clear">Clear</button></div>
    <div id="source-count" class="hint" role="status"></div><div id="references" class="narrow"></div><button id="more">Show more sources</button>`;
  let matchesNow=[],cursor=0;
  function more() {
    const chunk=matchesNow.slice(cursor,cursor+32);
    $('#references').insertAdjacentHTML('beforeend',chunk.map(s=>sourceInfo(s)).join(''));
    cursor+=chunk.length;
    $('#more').hidden=cursor>=matchesNow.length;
    $('#source-count').textContent=`${cursor} displayed · ${status(matchesNow.length,sources.size,'sources match')}`;
  }
  function filter() {
    const kind=$('#source-kind').value,year=$('#source-year').value,q=$('#source-search').value;
    matchesNow=[...sources.values()].filter(s=>(!kind||kind===s.kind)&&(!year||year===s.year)&&matches(indexText(s),q));
    $('#references').innerHTML=matchesNow.length?'':empty;
    cursor=0;more();
  }
  $('#more').onclick=()=>{
    const offset=cursor;
    more();
    $('.source a',$('#references').children[offset]).focus({preventScroll:true});
  };
  $('#source-search').oninput=$('#source-kind').onchange=$('#source-year').onchange=filter;
  $('#clear').onclick=()=>{clearFilters($('.filters'));filter();};
  filter();
}

function downloads() {
  const file=d=>`<a href="${d.uri}" download="${h(d.name)}"><span><b>${h(d.label)}</b><small>${h(d.name)}</small></span><span aria-hidden="true">↓</span></a>`;
  view.innerHTML=tabs('downloads')+intro('Offline materials','Downloads','Use the printable guide, open the full evidence tables or work through the synthetic examples in Python, R, Rust and Python + Rust. All files are embedded in this page.')+
  `<section class="bundles">${D.downloads.filter(d=>!d.name.endsWith('.csv')).map(file).join('')}</section>
   <div class="section-head"><h2>Individual tables</h2><span class="hint">UTF-8 CSV</span></div>
   <div class="files">${D.downloads.filter(d=>d.name.endsWith('.csv')).map(file).join('')}</div>
   <div class="narrow about"><h2>Scope and reuse</h2>
   <p>Selected experimental, clinical and regulatory records reviewed 22 December 2026. A phase describes a particular study and an FDA action describes its US scope on the displayed date. This educational review cannot guide individual treatment.</p>
   <p>Protein sequences © UniProt Consortium, CC BY 4.0. Experimental coordinates from RCSB Protein Data Bank, CC0 1.0. Diagrams from NCBI PubChem except darlifarnib from ChEMBL, CC BY-SA 3.0. Inspect the source index for individual credits and locators.</p>
   ${go('sources','Inspect the evidence')}${go('exercises','Explore the synthetic data')}</div>`;
}

const residues={A:'Ala',R:'Arg',N:'Asn',D:'Asp',C:'Cys',Q:'Gln',E:'Glu',G:'Gly',H:'His',I:'Ile',L:'Leu',K:'Lys',M:'Met',F:'Phe',P:'Pro',S:'Ser',T:'Thr',W:'Trp',Y:'Tyr',V:'Val'};
const regions=[
  [10,17,'P-loop','loop'],[30,38,'Switch I','s1'],[60,76,'Switch II','s2'],
  [116,119,'Guanine recognition','base'],[143,147,'Nucleotide binding','base'],[167,189,'C-terminal region','tail']
];
const regionAt = pos => regions.find(([a,b])=>pos>=a&&pos<=b);
const positionOf = (n,length) => Number.isInteger(+n)&&+n>=1&&+n<=length ? +n : 12;
const geneLength = gene => Math.max(...D.isoforms.filter(p=>p.gene===gene).map(p=>p.length));
const modelResidue = (model,pos) => model.residues[model.chain].find(r=>r[2]===pos);

function sequence(id,at) {
  let iso=byId(D.isoforms,id||'b-kras4b'),pos=positionOf(at,geneLength(iso.gene));
  view.innerHTML=tabs('sequence')+intro('Molecular atlas','Four forms of RAS','Locate a residue in the full human protein sequence. Compare the same position across forms, then inspect the available experimental structures.',read(2))+
    `<div class="tools seq-controls">
      ${choices('isoform','Protein form',D.isoforms.map(p=>[p.id,p.name]),iso.id)}
      <label>Position<input type="number" id="position" min="1" max="${iso.length}" value="${pos}"></label>
      <div id="landmarks" class="tools"></div>
    </div>
    <div id="seq-error" class="hint" role="status"></div>
    <div class="split seq-wrap"><section><div id="protein-title"></div>
      <div class="legend">${regions.map(([a,b,name,key])=>`<span><i class="swatch ${key}"></i>${name} ${a}–${key==='tail'?'end':b}</span>`).join('')}</div>
      <div id="sequence-grid" aria-label="Protein sequence"></div>
      <p class="hint">Select a residue or use the arrow keys. Positions count from the initiator methionine. ${cite(heading(3).sections.slice(0,2).flatMap(s=>s.refs))}</p>
      <p class="hint">Sequences from the UniProt Consortium · ${web('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}. Full sequence unchanged. The highlighted windows are excerpts. ${cite(['b-uniprot-kras','b-uniprot-nras','b-uniprot-hras','b-up-license'])}</p>
    </section><aside id="residue-info" class="paper" aria-live="polite"></aside></div>
    <section class="tail-compare"><div class="section-head"><h2>Membrane targeting</h2>${read(5)}</div>
    <p>KRAS4A and KRAS4B first differ at position 151. The final four residues form a CaaX motif. Inspect the lipid modifications on the selected protein.</p>
    <div class="split"><div class="tails">${D.isoforms.map(p=>`<a href="#sequence/${p.id}/${p.length-3}"><strong>${p.name}</strong>
      <code>${p.tail.slice(0,-4)}<mark>${p.tail.slice(-4)}</mark></code></a>`).join('')}</div>
      <div id="processing"></div></div>
    </section>`;
  function update(n,focus=false) {
    if(!Number.isInteger(n)||n<1||n>iso.length) {
      $('#seq-error').textContent=`Enter a whole number from 1 to ${iso.length}.`;
      return;
    }
    $('#seq-error').textContent='';
    pos=n;
    $('#position').value=n;
    replace(`sequence/${iso.id}/${pos}`);
    for(const b of $$('[data-position]')) {
      const match=+b.dataset.position===n;
      b.setAttribute('aria-pressed',match);
      b.tabIndex=match?0:-1;
      if(match&&focus)b.focus();
    }
    const vars=D.variants.filter(v=>v.isoforms.includes(iso.id)&&v.residue===pos);
    const complexes=D.complexes.filter(c=>c.gene===iso.gene);
    const present=complexes.filter(c=>modelResidue(D.structures[c.pdb],pos));
    const left=Math.max(1,Math.min(181,pos-4));
    const positions=Array.from({length:9},(_,i)=>left+i);
    const series=(label,values)=>`<div><strong>${label}</strong>${values.map((v,i)=>`<span ${positions[i]===pos?'class="picked"':''}>${v}</span>`).join('')}</div>`;
    $('#residue-info').innerHTML=`<div class="kicker">${iso.name} · ${regionAt(pos)?.[2]||'Reference residue'}</div>
      <h2>${residues[iso.sequence[pos-1]]}${pos} <small>(${iso.sequence[pos-1]})</small></h2>
      <div class="window">${series('Position',positions)}${D.isoforms.map(p=>series(p.name,positions.map(n=>p.sequence[n-1]||'–'))).join('')}</div>
      <p class="hint">Same-number window across all four forms. A dash marks a shorter sequence. Equal numbering alone cannot establish structural equivalence in the variable tails.</p>
      ${vars.length?`<h3>Studied substitutions</h3><div class="pills">${vars.map(v=>link('variants/'+v.id,v.allele)).join('')}</div>`:'<p class="hint">No curated substitution for this position and protein.</p>'}
      <h3>Coordinates</h3>
      <p class="hint">${present.length} of ${complexes.length} ${iso.gene} entries model this Cα. A shared domain cannot identify a splice form.</p>
      ${present.length?`<div class="pills">${present.map(c=>link(`structures/${c.pdb}/${pos}`,`${c.pdb} · ${c.variant}`)).join('')}</div>`:''}
      ${complexes.length>present.length?`<p class="hint">Unresolved or outside the model · ${complexes.filter(c=>!present.includes(c)).map(c=>link(`structures/${c.pdb}/${pos}`,c.pdb)).join(', ')}</p>`:''}`;
  }
  function renderSequence() {
    $('#position').max=iso.length;
    $('#protein-title').innerHTML=`<h2>${iso.name} <small>${iso.length} amino acids</small></h2>
      <p class="hint">${iso.hgnc} · ${h(iso.transcript)} · ${h(iso.protein)} · ${accession(iso.uniprot)} · Sequence version ${h(iso.sequenceVersion)}</p>`;
    $('#landmarks').innerHTML=[12,13,61,117,146,151,iso.length-3].map(n=>`<button data-jump="${n}">${iso.sequence[n-1]}${n}</button>`).join('');
    $('#sequence-grid').innerHTML=Array.from(iso.sequence,(letter,i)=>{
      const region=regionAt(i+1);
      return `<button data-position="${i+1}" class="${region?.[3]||''}" aria-label="${residues[letter]} ${i+1} ${region?.[2]||''}"><small>${i+1}</small>${letter}</button>`;
    }).join('');
    $('#processing').innerHTML=`<h3>${iso.name}</h3>${fields(iso,[['processing','Processing'],['localization','Localization']])}${caution(iso.limitation)}${cite(iso.refs)}`;
    const requested=pos;
    update(Math.min(pos,iso.length));
    if(requested>iso.length)$('#seq-error').textContent=`${iso.name} ends at ${iso.length}. Showing its last residue because it has no position ${requested}.`;
  }
  $('#sequence-grid').onclick=e=>{const b=e.target.closest('[data-position]');if(b)update(+b.dataset.position);};
  $('#sequence-grid').onkeydown=e=>{
    const cols=getComputedStyle($('#sequence-grid')).gridTemplateColumns.split(' ').length;
    const steps={ArrowRight:pos+1,ArrowLeft:pos-1,ArrowUp:pos-cols,ArrowDown:pos+cols,Home:1,End:iso.length};
    if(Object.hasOwn(steps,e.key)){e.preventDefault();update(Math.max(1,Math.min(iso.length,steps[e.key])),true);}
  };
  $('#landmarks').onclick=e=>{if(e.target.dataset.jump)update(+e.target.dataset.jump);};
  $('#isoform').onchange=e=>{iso=byId(D.isoforms,e.target.value);renderSequence();};
  $('#position').onchange=e=>update(+e.target.value);
  $('#position').onkeydown=e=>{if(e.key==='Enter')update(+e.target.value);};
  renderSequence();
}

const studies={'johnson-2017':'Johnson · wild-type RAS (2017)','hunter-2015':'Hunter · KRAS (2015)','burd-2014':'Burd · NRAS (2014)','buhrman-2011':'Buhrman · HRAS (2011)','rabara-2019':'Rabara · NF1 (2019)','mcfall-2020':'McFall · NF1 (2020)'};
const conditions={alone:'RAS alone','raf-rbd':'With RAF domain',p120gap:'With p120GAP','raf-rbd-crd':'With RAF RBD + CRD',nf1:'With NF1'};
function assays(id,initial) {
  let group=Object.hasOwn(studies,id)?id:'johnson-2017';
  view.innerHTML=tabs('genes')+intro('Matched biochemical measurements','How quickly does RAS hydrolyze GTP?','Compare proteins within one experiment. Different studies used different constructs, assay conditions and units. A fitted hydrolysis rate cannot predict a tumor’s signaling output.',read(4))+
    `<div class="tools assay-controls">${choices('assay-group','Study',Object.entries(studies),group)}
      <div class="tools" id="conditions" role="group" aria-label="Assay condition"></div></div>
    <section id="genes" class="paper assay"><div id="assay-label"></div><div id="rates"></div><div class="axis"></div>
      <div id="readout" aria-live="polite"></div><div id="methods"></div></section>
    <section class="narrow about"><h2>Compare the NF1 experiments</h2>
      <p>Rabara and McFall reported different results for KRAS G13D. Open each study in turn. Inspect the wild-type comparator, units and experimental limitations before interpreting the contrast. ${cite(uniq(D.assays.filter(r=>r.condition==='nf1').flatMap(r=>r.refs)))}</p>
      <div class="tools">${go('pathways/b-path-nf1-rabara','Rabara experiment')}${go('pathways/b-path-nf1-mcfall','McFall experiment')}${go('variants/b-kras-g13d','KRAS G13D')}</div></section>`;
  function selectGroup(asked) {
    const rows=D.assays.filter(r=>r.group===group),keys=uniq(rows.map(r=>r.condition));
    const keyOf=v=>v==='raf-rbd'?'raf':v;
    const test=keys.find(k=>keyOf(k)===asked)||keys[0];
    $('#conditions').innerHTML=buttonGroup('assay',keys.map(k=>[keyOf(k),conditions[k]]),keyOf(test));
    function plot(condition) {
      const data=rows.filter(r=>r.condition===condition), first=data[0],johnson=group==='johnson-2017';
      const max=johnson?20:Math.max(...data.map(r=>r.value??0))*1.06;
      const u=first.unit;
      const style=(fit,low,high)=>`--fit:${100*fit/max}%;--lo:${100*(low??0)/max}%;--hi:${100*(high??fit)/max}%`;
      const ci=first.lower!==null;
      press('[data-assay]', $(`[data-assay="${keyOf(condition)}"]`));
      $('#assay-label').innerHTML=`<div class="kicker">${studies[group]}</div><h2>${first.endpoint} <small>${u}</small></h2>
        <p class="hint">${ci?'Points show fitted rates. Lines show the original 68% confidence intervals.':'Bars show the reported estimates. Uncertainty is printed as supplied.'} The axis applies only to this condition.</p>`;
      $('#rates').innerHTML=data.map(r=>{
        const v=variant(r.gene,r.allele);
        const label=r.gene+(r.allele==='WT'&&johnson?'':' '+r.allele);
        return `<div class="metric" data-record="${r.id}"><div><b>${v?link('variants/'+v.id,label):label}</b>
          <small>${accession(protein(r.gene).uniprot)}</small></div>
          <div class="track ${ci?'ci':''}" aria-hidden="true">${r.value===null?'':`<div style="${style(r.value,r.lower,r.upper)}"><span></span></div>`}</div>
          <div class="measure"><strong>${r.value??'Below detection'}</strong><small>${ci?`68% CI ${r.lower}–${r.upper}`:h(r.uncertainty)}</small></div></div>`;
      }).join('');
      $('.axis').innerHTML=Array.from({length:5},(_,i)=>`<span>${+(max*i/4).toPrecision(4)}</span>`).join('');
      $('#readout').textContent=johnson?(condition==='alone'?'KRAS and NRAS shared a fitted rate. HRAS hydrolyzed GTP faster under this condition.':'The fitted KRAS rate increased with the RAF domain. The authors reported little change in the two other proteins.'):first.endpoint+' · '+conditions[condition]+' · '+u;
      $('#methods').innerHTML=`${uniq(data.map(r=>r.method)).map(t=>`<p>${h(t)}</p>`).join('')}
        <p class="hint">${uniq(data.map(r=>r.protein)).join(' · ')}</p>${caution(uniq(data.map(r=>r.limitation)).join(' '))}${cite(data.flatMap(r=>r.refs))}`;
    }
    $$('[data-assay]').forEach((b,i)=>b.onclick=()=>{
      plot(keys[i]);
      replace('assays/'+group+'/'+b.dataset.assay);
    });
    plot(test);
  }
  $('#assay-group').onchange=e=>{group=e.target.value;replace('assays/'+group);selectGroup();};
  selectGroup(initial);
}

// A result list and its detail pane share the same selection. Filters never create unobserved records.
function explorer({route,id,prefix,headline,filters=[],hint,summary,article,initial={},rows=D[route],extra=''}) {
  const base='#'+prefix, searchId=prefix+'-search';
  let selected=byId(rows,id),available=[];
  view.innerHTML=tabs(route)+headline+extra+
    `<div class="filters" id="${prefix}-filters">${search(searchId,hint)}
      ${filters.map(([key,name])=>choices(prefix+'-'+key,name,uniq(rows.map(r=>r[key])).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})),initial[key]||'','All')).join('')}
      <button id="clear">Clear</button></div>
    <div class="browser"><aside><div class="section-head"><p role="status" class="hint" id="result-count"></p><a href="#detail" class="skip-list">Jump to detail ↓</a></div>
      <div id="results" aria-label="Matching records"></div></aside>
      <article class="paper detail" tabindex="-1" id="detail"></article></div>`;
  const detail=$('#detail'),list=$('#results');
  if(initial.query)$('#'+searchId).value=initial.query;
  $('.skip-list').onclick=e=>{e.preventDefault();detail.focus();detail.scrollIntoView({block:'start'});};
  function select(row,update,locate) {
    selected=row;
    if(update)replace(route+(row?'/'+row.id:''));
    detail.innerHTML=row?`<div data-record="${row.id}">${article(row)}</div>`:empty;
    $('.skip-list').hidden=!row;
    for(const a of $$('a',list)) {
      if(row&&a.dataset.row===row.id){
        a.setAttribute('aria-current','true');
        if(locate)list.scrollTop=Math.max(0,a.offsetTop-list.clientHeight/2);
      } else a.removeAttribute('aria-current');
    }
  }
  function filter(update) {
    const q=$('#'+searchId).value;
    const criteria=filters.map(([key])=>[key,$(base+'-'+key).value]);
    available=rows.filter(r=>criteria.every(([key,value])=>!value||r[key]===value)&&matches(indexText(r),q));
    $('#result-count').textContent=status(available.length,rows.length);
    list.innerHTML=available.map(r=>`<a href="#${route}/${r.id}" data-row="${r.id}">${summary(r)}</a>`).join('');
    select(available.includes(selected)?selected:available[0],update,true);
  }
  const container=$(base+'-filters');
  $('input',container).oninput=()=>filter(true);
  $$('select',container).forEach(node=>node.onchange=()=>filter(true));
  $('#clear').onclick=()=>{clearFilters(container);filter(true);};
  list.onclick=e=>{
    const a=e.target.closest('a');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    select(byId(available,a.dataset.row),true,false);
    if(innerWidth<760||e.detail===0){detail.focus({preventScroll:true});detail.scrollIntoView({block:'start'});}
  };
  filter(false);
}

function variants(id) {
  explorer({route:'variants',id,prefix:'variant',hint:'Find a variant',filters:[['gene','Gene'],['region','Region']],
    headline:intro('Molecular atlas','Variant profiles','Compare nucleotide exchange, hydrolysis, regulator sensitivity and effector binding. Each statement refers to the stated protein and assay.',read(7)),
    summary:v=>`<b>${v.gene} ${v.allele}</b><span>${v.region}</span>`,
    article:v=>`<div class="kicker">${v.region}</div><h2>${v.gene} ${v.allele}</h2>
      <p>${residues[v.allele[0]]}${v.residue} → ${residues[v.allele.at(-1)]}${v.residue} · ${v.isoforms.map(k=>link(`sequence/${k}/${v.residue}`,byId(D.isoforms,k).name)).join(' · ')}</p>
      ${fields(v,[['model','Experimental system'],['exchange','Nucleotide exchange'],['hydrolysis','GTP hydrolysis'],['regulation','Regulators'],['effector','Effector binding']])}
      ${caution(v.limitation)}${cite(v.refs)}${drilldowns(v)}
      <div class="tools">${uniq(D.assays.filter(r=>r.gene===v.gene&&r.allele===v.allele).map(r=>r.group)).map(key=>go('assays/'+key,studies[key])).join('')}</div>`
  });
}

const flow = steps => `<ol class="flowchart" aria-label="Reported observations">${steps.map(s=>`<li>${h(s)}</li>`).join('')}</ol>`;
const sharedEvidence = (rows,r) => rows.filter(o=>o.refs.some(id=>r.refs.includes(id)));

function pathways(id) {
  explorer({route:'pathways',id,prefix:'pathway',hint:'Find a pathway',filters:[['gene','Gene'],['allele','Allele'],['branch','Branch']],
    headline:intro('Molecular atlas','Signaling and feedback','Follow an intervention through a specific experiment. Filters show documented combinations only. “RAS” denotes mixed or unspecified paralogues.',read(6)),
    summary:r=>`<b>${h(r.branch)}</b><span>${r.gene} · ${h(r.allele)}</span><small>${h(r.intervention)}</small>`,
    article:r=>`<div class="kicker">${r.gene} · ${h(r.allele)}</div><h2>${h(r.branch)}</h2>
      ${fields(r,[['context','System'],['intervention','Intervention']])}
      ${flow(r.nodes)}
      ${fields(r,[['observation','What was measured'],['interpretation','What it suggests']])}
      ${caution(r.limitation)}<div class="metadata">${uniq(r.refs.map(id=>sources.get(id).kind)).join(' · ')}</div>${cite(r.refs)}
      ${drilldowns(r)}<div class="tools">${D.pathways.filter(o=>o!==r&&o.gene===r.gene&&o.allele===r.allele&&(o.branch===r.branch||o.context===r.context))
        .map(o=>go('pathways/'+o.id,'Compare · '+(o.context===r.context?o.intervention:o.context))).join('')}
        ${sharedEvidence(D.resistance,r).map(o=>go('resistance/'+o.id,'Resistance · '+o.name)).join('')}</div>`
  });
}

const clinicalLabels=[['regimen','Intervention or test'],['comparator','Comparator'],['design','Design'],['setting','Setting'],['line','Prior treatment or sampling'],['population','Analysis population'],['assessment','Assessment'],['cutoff','Cutoff and follow-up'],['safety','Safety']];
function result(t) {
  return `<div class="result"><div class="kicker">${h(t.endpoint)}</div>
    <p>${h(t.estimate)}</p><small>${h(t.uncertainty)}</small></div>`;
}
function regimenLinks(t) {
  const words=normalize(t.regimen+' '+(t.agent||''));
  const hits=D.drugs.filter(d=>[d.name,...d.aliases.split(' · ')].some(n=>words.includes(normalize(n))));
  return hits.length?`<div class="tools">${hits.map(d=>go(`drugs/${d.id}`,'Profile · '+d.name)).join('')}</div>`:'';
}
function trialArticle(t) {
  const linked=D.cases.filter(r=>r.trialIds.includes(t.id));
  return `<div class="kicker">${h(t.disease)}</div><h2>${h(t.study)}</h2>
    <p class="metadata">${h(t.gene)} · ${h(t.allele)}</p>${result(t)}
    ${fields(t,clinicalLabels)}${caution(t.limitation)}${cite(t.refs)}
    <div class="registry"><b>${h(t.registry)}</b> · ${h(t.sponsor)}
      <p>${/^[1-4]/.test(t.phase)?'Phase ':''}${h(t.phase)} · ${h(t.status)} · ${h(t.statusDate)}</p>
      <p class="hint">Registry status dates and analysis cutoffs can differ.</p></div>
    ${regimenLinks(t)}${drilldowns(t)}
    ${linked.map(r=>go('cases/'+r.id,'Case · '+r.disease)).join('')}`;
}
function trials(id) {
  const v=D.variants.find(v=>v.id===id),drug=D.drugs.find(d=>d.id===id);
  const initial=v?{gene:v.gene,allele:v.allele}:drug?{query:drug.name}:{};
  explorer({route:'trials',id,prefix:'trial',hint:'Study, drug or disease',initial,
    filters:[['gene','Gene'],['allele','Variant group'],['disease','Disease'],['phase','Phase'],['status','Status']],
    headline:intro('Clinical evidence','Study browser','Each record describes a reported analysis. Several can come from the same study. Keep the eligibility criteria, denominator and assessment attached to each estimate.',read(20)),
    summary:t=>`<b>${h(t.study)}</b><span>${h(t.disease)}</span><small>${h(t.endpoint)}</small>`,
    article:trialArticle
  });
}

function cases(id) {
  const c=byId(D.cases,id);
  view.innerHTML=tabs('cases')+intro('Clinical evidence','Six case studies','Compare endpoints and populations within a disease. These studies can overlap and should not be pooled.',go('evidence','See the original four cohorts'))+
    `<nav class="case-links" aria-label="Clinical cases">${D.cases.map((t,i)=>
      `<a href="#cases/${t.id}" ${t===c?'aria-current="page"':''}><small>${pad(i+1)}</small>${h(t.disease)}</a>`).join('')}</nav>
    <section class="case-story" data-record="${c.id}"><div class="kicker">${h(c.gene)} · ${h(c.allele)}</div>
      <h2>${h(c.name)}</h2><p class="question">${h(c.question)}</p>
      <div class="split"><p>${h(c.observations)}</p><p>${h(c.interpretation)}</p></div>
      ${caution(c.limitation)}${cite(c.refs)}
      <div class="tools">${c.id==='c-case-leukemia'?go('exercises/r-ex-clones','Bound clonal overlap'):''}${drilldowns(c)}</div></section>
    <h2>Study comparisons</h2><div class="case-studies">${c.trialIds.map(id=>{
      const t=byId(D.trials,id);
      return `<article data-trial="${id}"><div><h3>${h(t.study)}</h3><p>${h(t.regimen)}</p><p class="hint">${h(t.population)}</p></div>
        ${result(t)}<div><p>${h(t.limitation)}</p>${cite(t.refs)}<div>${go('trials/'+t.id,'Study details')}</div></div></article>`;
    }).join('')}</div>`;
}

const pilot=['lung','colorectal','leukemia','head-neck'];
function evidence(active) {
  view.innerHTML=tabs('evidence')+intro('Four original observations','Who enters the denominator?','Compare three response estimates with one diagnostic survey. These historical observations come from studies published through 2022.',go('trials','Browse all studies'))+
    `<div class="tools filter-chips" role="group" aria-label="Filter evidence by gene">${buttonGroup('filter',[['all','All'],['KRAS','KRAS'],['NRAS','NRAS'],['HRAS','HRAS']],'all')}</div>
    <p id="count" role="status" class="hint"></p>
    <table class="pilot"><thead><tr><th>Cancer</th><th>Study population</th><th>Observation</th><th>Interpretation</th></tr></thead>
    <tbody>${pilot.map(id=>{
      const t=byId(D.trials,'c-'+id),s=sources.get(t.refs[0]);
      return `<tr id="${id}" data-gene="${t.gene}" tabindex="-1" ${id===active?'class="focused"':''}>
        <th scope="row">${h(t.disease)}<small>${h(t.gene)} · ${link(sourcePath(s),'['+s.n+']')}</small></th>
        <td><b>${h(t.study)}</b><p>${h(t.regimen)} · ${h(t.line)}</p><p>${h(t.population)}</p></td>
        <td>${h(t.endpoint)}<strong>${pct(t.positive,t.total)}</strong>${number(t.positive)} of ${number(t.total)}<small>${h(t.uncertainty)}</small></td>
        <td>${h(t.limitation)}<small>${h(t.cutoff)}</small>${go('trials/'+t.id,'Full analysis')}</td></tr>`;
    }).join('')}</tbody></table>
    <details><summary>Can the KRAS cohorts establish which cancer responds better?</summary>
    <p>CodeBreaK 100 followed separate single-arm cohorts. Prior treatment, eligibility and follow-up differed. Each estimate belongs to its own population.</p>
    <p>A separate model study found stronger recovery of ERK phosphorylation in colorectal cancer lines. The authors implicated signaling through the epidermal growth factor receptor. A cell experiment cannot establish why individual participants responded. ${cite(['p34096690','p34919824','p32430388'])}</p>
    ${go('pathways/b-path-egfr','Inspect EGFR feedback')}</details>`;
  function filter(btn) {
    press('[data-filter]',btn);
    const key=btn.dataset.filter;
    const rows=$$('.pilot tbody tr');
    rows.forEach(r=>r.hidden=key!=='all'&&key!==r.dataset.gene);
    $('#count').textContent=status(rows.filter(r=>!r.hidden).length,rows.length,'observations')+' · CI means confidence interval.';
  }
  $$('[data-filter]').forEach(b=>b.onclick=()=>{filter(b);replace('evidence');});
  filter($('[data-filter]'));
  if(pilot.includes(active))return document.getElementById(active);
}

function authorizations(id) {
  const current=byId(D.authorizations,id||'c-action-dar');
  view.innerHTML=tabs('authorizations')+intro('United States · FDA','Regulatory actions','Read each action with its date, regimen and eligibility criteria. A later withdrawal can change the status of an earlier indication.',read(20))+
    `<div class="history"><nav class="history-list actions" aria-label="FDA actions">${D.authorizations.map(a=>`<a href="#authorizations/${a.id}" ${a===current?'aria-current="page"':''}>
      <b>${a.date}</b><span>${h(a.regimen)}<small>${h(a.action)}</small></span></a>`).join('')}</nav>
      <article class="history-focus" data-record="${current.id}">
        <div class="kicker">${h(current.action)} · ${current.date}</div>
        <h2>${h(current.regimen)}</h2><p>${h(current.disease)}</p>
        ${fields(current,[['allele','Molecular criteria'],['scope','Indication or action']])}
        ${caution(current.limitation)}${cite(current.refs)}${regimenLinks(current)}
        ${current.id.startsWith('c-action-ada-crc')?go('authorizations/'+(current.id==='c-action-ada-crc'?'c-action-ada-crc-withdrawn':'c-action-ada-crc'),current.id==='c-action-ada-crc'?'See the withdrawal':'See the earlier indication'):''}
      </article></div>`;
  const active=$('.history-list [aria-current]');
  active.parentElement.scrollTop=active.offsetTop-(active.parentElement.clientHeight-active.offsetHeight)/2;
}

// These summaries follow the observations in each cited resistance record.
const resistanceSteps={
  'c-res-egfr':['G12C inhibition','1 hour · ERK phosphorylation falls','24 hours · colorectal lines recover signaling'],
  'c-res-wt':['Mutant G12C inhibited','Wild-type RAS carries a signal','SHP2 inhibition limits rebound in models'],
  'c-res-new':['Inactive state trapped','Some cells load new G12C with GTP','Proliferation resumes in this subset'],
  'c-res-pocket':['G12C alone','Add a second substitution in cells','Sensitivity depends on residue and drug'],
  'c-res-bypass':['Initial benefit in 38 patients','Progression samples','Candidate changes in 17, several in 7'],
  'c-res-histology':['Lung adenocarcinoma','9 paired tissue samples','2 show squamous histology at progression'],
  'c-res-amplification':['Selected plasma samples','G12C amplification at progression','Signal can fall after withdrawal'],
  'c-res-aml':['4 people with leukemia','9 RAS-mutant populations at baseline','Expansion during treatment'],
  'c-res-melanoma':['Murine melanoma','Resistance to RMC-7977','Fewer infiltrating T cells'],
  'c-res-rms':['Block HRAS processing','Initial signaling suppression','ERK recovers as wild-type RAS activity rises'],
  'c-res-neuroblastoma':['23 paired tumors','18 with predicted activating lesions at relapse','7 events detected only at relapse']
};
function evidenceLibrary(route,id) {
  const [prefix,title,lead,chapter]={
    biomarkers:['biomarker','Biomarkers and selection','Find out when and how a sample was tested, which population was selected and what the result can support.',21],
    resistance:['resistance','Resistance mechanisms','Distinguish adaptive signals from acquired alterations. Each example names the clinical or experimental context.',18],
    combinations:['combination','Combination strategies','Read the mechanistic rationale next to the actual study design. Compare the partner, the control and the effects attributed to the intervention.',19]
  }[route];
  const combo=route==='combinations';
  explorer({route,id,prefix,hint:`Search ${route}`,headline:intro('Therapeutic strategies',title,lead,read(chapter)),
    summary:r=>`<b>${h(r.name)}</b><span>${h(combo?r.model:r.context)}</span>`,
    article:r=>`<div class="kicker">${h(combo?r.model:r.context)}</div><h2>${h(r.name)}</h2>
      ${route==='resistance'&&resistanceSteps[r.id]?flow(resistanceSteps[r.id]):''}
      ${fields(r,combo?[['rationale','Rationale'],['design','Design'],['result','Finding']]:[['model','Setting and method'],['evidence','Evidence']])}
      ${caution(r.limitation)}${cite(r.refs)}
      ${combo?regimenLinks({regimen:r.name}):''}
      <div class="tools">${sharedEvidence(D.pathways,r).map(o=>go('pathways/'+o.id,'Experiment · '+o.branch)).join('')}
        ${sharedEvidence(D.trials,r).map(t=>go('trials/'+t.id,t.study)).join('')}</div>`
  });
}

function diagramCredit(d) {
  return d.name==='Darlifarnib'?'ChEMBL CHEMBL6164353 · CC BY-SA 3.0 · PNG converted from RDKit SVG':`NCBI PubChem · CID ${d.cid}`;
}
function enlarge(button) {
  const d=byId(D.drugs,button.dataset.enlarge);
  $('#drawing-title').textContent=d.name;
  $('#credit').textContent=diagramCredit(d);
  const box=$('#drawing-box'),native=$('#native-size');
  box.innerHTML=`<img src="${D.images[d.structure]}" alt="Chemical structure of ${h(d.name)}">`;
  box.classList.remove('native');
  native.textContent='Original size';
  native.setAttribute('aria-pressed','false');
  native.onclick=()=>{
    const on=box.classList.toggle('native');
    native.textContent=on?'Fit to width':'Original size';
    native.setAttribute('aria-pressed',on);
    const img=$('img',box);
    box.scrollLeft=on?(img.clientWidth-box.clientWidth)/2:0;
    box.scrollTop=on?(img.clientHeight-box.clientHeight)/2:0;
  };
  modal('#drawing',button);
}
const pairs=[
  ['Sotorasib','Adagrasib'],['MRTX1133','Zoldonrasib'],['Daraxonrasib','RMC-7977'],['Tipifarnib','Darlifarnib'],['Avutometinib','Defactinib']
];
const structuresFor = drug => D.complexes.filter(c=>normalize(c.label).includes(normalize(drug.name)) ||
  (drug.name==='Sotorasib'&&c.pdb==='6OIM') || (drug.name==='Adagrasib'&&c.pdb==='6UT0'));
const trialHit = (drug,t) => [drug.name,...drug.aliases.split(' · ')].some(n=>normalize(t.regimen).includes(normalize(n)));
function drugHeader(d) {
  return `<section class="drug-intro" data-drug="${d.id}"><div class="kicker">${h(d.state)}</div>
    <h2>${h(d.name)}</h2><p class="hint">${h(d.aliases)}</p>
    ${d.structure?`<figure class="drawing"><img src="${D.images[d.structure]}" alt="Structure of ${h(d.name)}">
      <button data-enlarge="${d.id}" aria-label="Enlarge ${h(d.name)} structure" aria-haspopup="dialog">Enlarge ↗</button>
      <figcaption>${diagramCredit(d)}</figcaption></figure>`:
      '<p class="unpictured">No single verified drawing in this collection.</p>'}
    <div class="tools">${structuresFor(d).map(c=>go('structures/'+c.pdb,'3D · '+c.pdb)).join('')}
      ${D.trials.some(t=>trialHit(d,t))?go('trials/'+d.id,'Study records'):''}</div>
  </section>`;
}
function drugTable(selected) {
  const labels=[
    ['target','Molecular target'],['mechanism','Mechanism'],['form','Chemical form and identity'],['potency','Potency and assay'],
    ['selectivity','Selectivity'],['pk','Pharmacokinetics · exposure'],['pd','Pharmacodynamics · effect'],
    ['sponsor','Sponsor or research group'],['phase','Selected development setting'],['status','Study or label status'],['date','Record date'],['limitation','Limitation']
  ];
  const row=(label,render)=>`<div class="pair-row"><h3>${label}</h3>${selected.map(d=>
    `<div><b class="mobile-label">${h(d.name)}</b>${render(d)}</div>`).join('')}</div>`;
  return `<div class="drug-compare ${selected.length===1?'solo':''}"><div class="pair-head">${selected.map(drugHeader).join('')}</div>
    ${labels.map(([key,label])=>row(label,d=>h(d[key]))).join('')}
    ${row('Chemical identifiers',d=>d.cid?`${web('https://pubchem.ncbi.nlm.nih.gov/compound/'+d.cid,'PubChem CID '+d.cid)} · ${h(d.formula)}<br><code>${d.inchikey}</code>`:'Not assigned. See chemical form and identity.')}
    ${row('Sources',d=>cite(d.refs))}</div>`;
}
function drugs(first,second) {
  let active=byId(D.drugs,first),other=second?D.drugs.find(d=>d.id===second):(!first?compound('Adagrasib'):null);
  const filters=[['target','Target'],['state','Binding state or route'],['phase','Study or label'],['sponsor','Sponsor']];
  const options=rows=>rows.map(d=>option(d.id,d.name,active?.id)).join('');
  view.innerHTML=tabs('drugs')+intro('Therapeutic strategies','Drug profiles','Compare direct inhibitors, pathway interventions and other approaches. Filter the first profile and keep a second for comparison. Potency estimates depend on the assay.',read(13))+
    `<div class="filters" id="drug-filters">${search('drug-search','Drug, alias or mechanism')}${filters.map(([key,name])=>choices('drug-'+key,name,uniq(D.drugs.map(d=>d[key])).sort(),'','All')).join('')}<button id="clear">Clear</button></div>
      <div id="drug-count" class="hint" role="status"></div>
      <div class="split pick-pair"><label>First profile<select id="drug-a"></select></label>
        ${choices('drug-b','Compare with',D.drugs.map(d=>[d.id,d.name]),other?.id,'No comparison')}</div>
      <details class="examples-pairs"><summary>Selected comparisons and date conventions</summary>
        <div class="pills">${pairs.map(pair=>link(`drugs/${compound(pair[0]).id}/${compound(pair[1]).id}`,pair.join(' + '))).join('')}</div>
        <p>Phase and recruitment apply to one registry record at its latest posted update. They do not describe every study of a compound. Research examples use the cited publication date. US labels and the tipifarnib summary use the 22 December 2026 review date.</p>
      </details><div id="profiles"></div>`;
  const a=$('#drug-a'),b=$('#drug-b');
  function pick(update=true) {
    active=D.drugs.find(d=>d.id===a.value);
    other=D.drugs.find(d=>d.id===b.value);
    const same=other&&active===other;
    $('#profiles').innerHTML=active?`${same?'<p role="status">The same profile is selected twice. Showing it once.</p>':''}${drugTable(other&&!same?[active,other]:[active])}`:empty;
    if(update)replace('drugs'+(active?'/'+active.id+'/'+(other?.id||'single'):''));
  }
  function filter(update=true) {
    const q=$('#drug-search').value,criteria=filters.map(([key])=>[key,$('#drug-'+key).value]);
    const rows=D.drugs.filter(d=>criteria.every(([k,v])=>!v||d[k]===v)&&matches(indexText(d),q));
    $('#drug-count').textContent=status(rows.length,D.drugs.length,'profiles');
    a.innerHTML=rows.length?options(rows):option('','No matches','');
    a.disabled=!rows.length;
    pick(update);
  }
  $('#drug-search').oninput=()=>filter();
  $$('#drug-filters select').forEach(el=>el.onchange=()=>filter());
  $('#clear').onclick=()=>{clearFilters($('#drug-filters'));filter();};
  a.onchange=b.onchange=()=>pick();
  filter(false);
}

const atomLabel = a=>`${a.residue} ${a.chain}${a.number} ${a.atom}`;
const layerColor={ligand:'#f4b956',nucleotide:'#39d3bf',metal:'#dc9bff',protein:'#badac8',partner:'#b4afff',rasTrace:'#82c7ae',partnerTrace:'#9999ec'};
function structures(id,requested) {
  let current=D.complexes.find(c=>c.pdb===id?.toUpperCase()||c.id===id)||D.complexes.find(c=>c.pdb==='6OIM');
  view.innerHTML=tabs('structures')+intro('Molecular atlas','Experimental structures','Explore deposited coordinates. Rotate the model, select a contact or locate a residue by its reference position. Dashed measurements indicate distances in three dimensions.',read(3))+
    `<div class="tools structure-options">${choices('complex','PDB entry',D.complexes.map(c=>[c.pdb,`${c.pdb} · ${c.label}`]),current.pdb)}
      <div id="crystal-label"></div></div><section id="crystal"></section>`;
  function load(c,pos) {
    const m=D.structures[c.pdb],max=geneLength(c.gene),drug=D.drugs.find(d=>structuresFor(d).includes(c));
    const layers={rasTrace:`${c.gene} backbone`,partnerTrace:'Partner backbone',protein:'RAS atoms',partner:'Partner atoms',
      ligand:`Ligand ${m.ligand}`,nucleotide:`Nucleotide ${m.nucleotide}`,metal:'Magnesium'};
    const chains=Object.entries(m.chainNames);
    const groups=uniq(m.atoms.map(a=>a.group)).concat(chains.length>1?['rasTrace','partnerTrace']:['rasTrace']);
    const bound=variant(c.gene,c.variant);
    $('#crystal-label').innerHTML=`<h2>${h(c.label)}</h2><p class="hint">${m.species} · ${h(m.method)} · ${m.resolution} Å · ${h(c.state)}</p>`;
    $('#crystal').innerHTML=`<div class="model-layout" data-record="${c.id}"><section>
      <div class="stage"><div class="plate"><b>${c.pdb}</b> ${chains.map(([ch,name])=>`${ch} · ${h(name)}`).join(' / ')}</div>
        <canvas id="molecule" tabindex="0" role="img" aria-label="Rotatable ${h(c.label)} structure, ${c.pdb}" aria-describedby="rotate-help contact-info site-info"></canvas>
        <div id="atom-name" role="status">Select an atom to identify it</div></div>
      <div class="tools scene-controls"><button id="whole">Whole complex</button><button id="focus">Contact</button>
        <label>Zoom<input id="zoom" type="range" min="25" max="300" value="100" step="5"></label>
        <button id="reset-view">Reset</button></div>
      <p class="hint" id="rotate-help">Drag or use arrow keys to rotate. Use + and − to zoom and Home to reset. An orange ring marks the requested Cα when visible. The selected contact stays marked when layers are hidden.</p>
      <fieldset class="layers"><legend>Model layers</legend>${Object.entries(layers).filter(([key])=>groups.includes(key)).map(([key,label])=>
        `<label><input type="checkbox" value="${key}" checked><i class="swatch" style="background:${layerColor[key]}"></i>${h(label)}</label>`).join('')}</fieldset></section>
      <aside class="paper inspector">
        <div class="kicker">Reading the coordinates</div><p>${h(c.teaching)}</p>
        ${choices('contact','Measure a contact',m.contacts.map((t,i)=>[i,`${atomLabel(m.atoms[t.a])} ↔ ${atomLabel(m.atoms[t.b])}`]),0)}
        <div id="contact-info" role="status"></div>
        <div class="tools site-picker"><label>${c.gene} reference position<input type="number" id="site-position" min="1" max="${max}" value="${pos}"></label>
          <button id="site-focus">Locate</button></div>
        <div id="site-info" aria-live="polite"></div>${cite(c.refs)}
        <div class="tools">${drug?go('drugs/'+drug.id,drug.name+' profile'):''}
        ${bound?go('variants/'+bound.id,c.gene+' '+c.variant):''}</div>
      </aside></div>
      <section class="model-notes"><h2>Construct and coverage</h2>
        <div class="split"><div>${fields(c,[['construct','Protein construct'],['mapping','Reference mapping'],['gaps','Missing positions']])}</div>
        <div>${caution(c.limitation)}<p class="hint">${h(m.notes)}</p>
        <p class="hint">Coordinates from RCSB Protein Data Bank · CC0 1.0 · ${h(sources.get('pdb'+c.pdb).author)}. ${web(m.source,'Original mmCIF')}</p></div></div>
        <details><summary>Selected contacts and atom identities</summary>
        <p class="hint">Atom labels give the residue or component, author chain and number, then the atom name. Pairs report geometric distances. Only “covalent” identifies a deposited covalent link in this list.</p>
        <div class="scrollbox" tabindex="0" role="region" aria-label="Model contact table"><table><thead><tr><th>First atom</th><th>Second atom</th><th>Å</th><th>Type</th></tr></thead>
          <tbody>${m.contacts.map(t=>`<tr><td>${atomLabel(m.atoms[t.a])}</td><td>${atomLabel(m.atoms[t.b])}</td><td>${t.distance.toFixed(3)}</td><td>${t.type}</td></tr>`).join('')}</tbody></table></div></details>
      </section>`;
    const controller=drawCrystal(m);
    const input=$('#site-position');
    function site(focus) {
      const n=+input.value;
      if(!Number.isInteger(n)||n<1||n>max) {
        $('#site-info').textContent=`Enter a whole number from 1 to ${max}.`;
        controller.locate(null,false);
        return;
      }
      const residue=modelResidue(m,n);
      const text=residue?`${residue[1]} · author chain ${c.chain}, residue ${residue[0]}. This Cα is modeled.`:
        `No modeled Cα for reference position ${n}. This residue may be unresolved or outside the construct.`;
      const forms=D.isoforms.filter(p=>p.gene===c.gene&&n<=p.length);
      const longer=c.gene==='KRAS'&&n>protein(c.gene).length;
      $('#site-info').innerHTML=`<p><b>${longer?forms[0].uniprot:c.accession} · ${n}</b><br>${text}
        ${longer?'KRAS4A extends to 189. KRAS4B ends at 188.':''}</p>
        <div class="tools">${forms.map(p=>go(`sequence/${p.id}/${n}`,p.name+' sequence')).join('')}</div>`;
      controller.locate(residue,focus);
      if(focus)replace(`structures/${c.pdb}/${n}`);
    }
    input.onchange=()=>site(true);
    input.onkeydown=e=>{if(e.key==='Enter')site(true);};
    $('#site-focus').onclick=()=>site(true);
    site(Boolean(requested)&&c.pdb===id);
  }
  $('#complex').onchange=e=>{
    const next=D.complexes.find(c=>c.pdb===e.target.value),n=positionOf($('#site-position').value,geneLength(next.gene));
    replace(`structures/${next.pdb}/${n}`);
    load(next,n);
  };
  load(current,positionOf(requested,geneLength(current.gene)));
}

// Orthographic projection. All distances use the original three-dimensional coordinates.
function drawCrystal(model) {
  const canvas=$('#molecule'),ctx=canvas.getContext('2d');
  const {atoms,bonds,contacts,trace}=model;
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mean=points=>points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
  const midpoint=t=>mean([atoms[t.a].xyz,atoms[t.b].xyz]);
  const context=Object.values(trace).flat().map(r=>r.slice(1));
  const small=atoms.filter(a=>['nucleotide','ligand','metal'].includes(a.group)).map(a=>a.xyz);
  const site=small.concat([atoms[contacts[0].a].xyz,atoms[contacts[0].b].xyz]);
  const contact=$('#contact'),zoom=$('#zoom');
  let origin,radius,alpha,beta,pair,marker,positions,start,visible,mode;
  function measure() {
    pair=contacts[+contact.value];
    $('#contact-info').innerHTML=`<strong>${pair.distance.toFixed(3)} Å</strong><b>${titleCase(pair.type)}</b>
      <small>${atomLabel(atoms[pair.a])} ↔ ${atomLabel(atoms[pair.b])}</small>`;
  }
  function frame(points,minimum) {
    origin=mean(points);
    radius=Math.max(minimum,...points.map(p=>Math.hypot(...sub(p,origin))*1.15));
    zoom.value=100;
  }
  function draw() {
    const w=canvas.clientWidth,ht=canvas.clientHeight,ratio=Math.min(window.devicePixelRatio||1,2);
    if(!w||!ht)return;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(ht*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(ht*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,ht);
    const scale=Math.min(w-24,ht-25)*Number(zoom.value)/(200*radius);
    const cosX=Math.cos(alpha),sinX=Math.sin(alpha),cosY=Math.cos(beta),sinY=Math.sin(beta);
    function point(v) {
      const [x,y,z]=sub(v,origin),depth=cosY*z-sinY*x;
      return {x:w/2+(cosY*x+sinY*z)*scale,y:ht/2+(cosX*y-sinX*depth)*scale,z:sinX*y+cosX*depth};
    }
    function line(a,b,color,width,opacity=1) {
      ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    const layers=new Set($$('.layers input:checked').map(el=>el.value));
    const selected=[pair.a,pair.b];
    positions=atoms.map(a=>point(a.xyz));
    visible=atoms.map((a,i)=>layers.has(a.group)||selected.includes(i));
    const shapes=[],unit=Math.min(20,Math.max(6,scale));
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [chain,coords] of Object.entries(trace)) {
      const key=chain===model.chain?'rasTrace':'partnerTrace';
      if(!layers.has(key))continue;
      for(let i=1;i<coords.length;i++){
        const before=coords[i-1],after=coords[i];
        if(after[0]!==before[0]+1||Math.hypot(...sub(before.slice(1),after.slice(1)))>4.55) continue;
        const a=point(before.slice(1)),b=point(after.slice(1)),depth=(a.z+b.z)/2;
        const opacity=(mode==='whole'?.78:.19)*Math.max(.28,Math.min(1,.7+depth/55));
        shapes.push({depth,paint:()=>line(a,b,layerColor[key],mode==='whole'?3.6:3,opacity)});
      }
    }
    const pocket=a=>a.group==='protein'||a.group==='partner';
    for(const [i,j] of bonds) {
      if(!visible[i]||!visible[j])continue;
      const a=atoms[i],p=positions[i],q=positions[j],protein=pocket(a),width=unit*(protein?.09:.22);
      shapes.push({depth:(p.z+q.z)/2,paint(){
        line(p,q,'#0a221e',width+1.5,protein?.25:.8);
        line(p,q,layerColor[a.group],width,protein?.53:1);
      }});
    }
    function dot(i,emphasized=false) {
      const a=atoms[i],p=positions[i];
      const r=Math.max(emphasized?4:1,unit*(a.group==='metal'?.49:pocket(a)?.14:.25));
      const color=({O:'#fa827c',N:'#92baff',S:'#fbe890',CL:'#ace367',F:'#bde487',BR:'#fa9665',P:'#ffac62'})[a.element.toUpperCase()]||layerColor[a.group];
      const shade=ctx.createRadialGradient(p.x-.35*r,p.y-.4*r,0,p.x,p.y,r);
      shade.addColorStop(0,'#fffbea');shade.addColorStop(.42,color);shade.addColorStop(1,'#1c433c');
      ctx.globalAlpha=pocket(a)&&!emphasized?.64:1;
      ctx.fillStyle=shade;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
      if(emphasized)ring(p,r+2,'#fff6d2');
    }
    function ring(pt,r,color){
      ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=1.7;
      ctx.beginPath();ctx.arc(pt.x,pt.y,r,0,Math.PI*2);ctx.stroke();
    }
    atoms.forEach((a,i)=>{if(visible[i])shapes.push({depth:positions[i].z,paint:()=>dot(i)});});
    shapes.sort((a,b)=>a.depth-b.depth).forEach(o=>o.paint());
    const [a,b]=selected.map(i=>positions[i]);
    ctx.setLineDash([4,4]);line(a,b,'#fff5ca',2);ctx.setLineDash([]);
    ctx.font='600 12px system-ui,sans-serif';
    const inside=p=>p.x>0&&p.x<w&&p.y>0&&p.y<ht;
    function label(pt,text,left,y,bg) {
      const size=ctx.measureText(text).width+14,x=left?9:w-size-9;
      line(pt,{x:left?x+size:x,y},bg,1,.8);
      ctx.globalAlpha=1;ctx.fillStyle=bg;ctx.fillRect(x,y-11,size,22);
      ctx.fillStyle='#12362f';ctx.fillText(text,x+7,y+4);
    }
    selected.forEach((i,k)=>{
      const p=positions[i];
      if(!inside(p))return;
      const left=k===0?a.x<b.x:a.x>=b.x;
      label(p,atomLabel(atoms[i]),left,Math.min(ht-26,Math.max(28,p.y+(k?-62:62))),'#fff3d2');
      dot(i,true);
    });
    if(marker){
      const p=point(marker.xyz);
      if(inside(p)){
        ring(p,7,'#ff9a73');
        if(mode==='residue')label(p,marker.text,false,ht-24,'#ffc3a3');
      }
    }
  }
  function reset() {
    beta=-.82;alpha=-.36;mode='site';contact.value='0';
    $$('.layers input').forEach(el=>el.checked=true);
    $('#atom-name').textContent='Select an atom to identify it';
    frame(site,10);measure();draw();
  }
  function rotate(dx,dy){beta+=dx*.009;alpha-=dy*.009;draw();}
  function adjust(amount){zoom.value=+zoom.value+amount;draw();}
  function centerPair(){
    measure();mode='pair';origin=midpoint(pair);radius=Math.max(5,pair.distance+1);zoom.value=100;draw();
  }
  $('#whole').onclick=()=>{
    mode='whole';frame(context,20);
    $$('.layers input').filter(el=>el.value.endsWith('Trace')).forEach(el=>el.checked=true);
    draw();
  };
  $('#focus').onclick=contact.onchange=centerPair;
  zoom.oninput=draw;
  $('#reset-view').onclick=reset;
  $$('.layers input').forEach(el=>el.onchange=draw);
  canvas.onkeydown=e=>{
    const actions={ArrowUp:()=>rotate(0,-20),ArrowDown:()=>rotate(0,20),ArrowLeft:()=>rotate(-20,0),ArrowRight:()=>rotate(20,0),'+':()=>adjust(10),'=':()=>adjust(10),'-':()=>adjust(-10),Home:reset};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,dist:0};
  };
  canvas.onpointermove=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    rotate(dx,dy);
    start={x:e.clientX,y:e.clientY,dist:start.dist+Math.hypot(dx,dy)};
  };
  canvas.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    if(start.dist<5){
      const bounds=canvas.getBoundingClientRect();
      const distances=positions.map((p,i)=>visible[i]?Math.hypot(e.clientX-bounds.left-p.x,e.clientY-bounds.top-p.y):Infinity);
      const min=Math.min(...distances);
      $('#atom-name').textContent=min>18?'Select an atom to identify it':atomLabel(atoms[distances.indexOf(min)]);
    }
    start=null;
  };
  canvas.onlostpointercapture=()=>{start=null;};
  resizeView=draw;
  reset();
  return {locate(residue,focus){
    const row=residue&&trace[model.chain].find(r=>r[0]===residue[0]);
    marker=row?{xyz:row.slice(1),text:`${residue[1]} ${model.chain}${residue[0]} Cα`}:null;
    if(focus&&marker){
      mode='residue';origin=marker.xyz;radius=10;zoom.value=100;
      $('.layers [value="rasTrace"]').checked=true;
      $('#atom-name').textContent=marker.text;
    }else if(focus||!marker)$('#atom-name').textContent=marker?'Select an atom to identify it':'No modeled Cα at the selected position';
    draw();
  }};
}

function cohortDetails(c) {
  return `${fields(c,[['study','Study'],['version','Source version'],['assay','Assay'],['eligibility','Eligibility']])}
    ${caution(c.limitation)}${cite(c.refs)}<div class="tools">${web(c.url,'Cohort source')}</div>`;
}
function frequencyColor(f) {
  if(!f)return 'absent';
  const p=f.positive/f.eligible;
  return 'heat'+(p===0?0:p<.01?1:p<.05?2:p<.2?3:p<.5?4:5);
}

function landscape(id,requested) {
  const start=D.frequencies.find(f=>f.id===id);
  let cohort=D.cohorts.find(c=>c.id===(start?.cohortId||id)) || byId(D.cohorts,'r-tcga-luad');
  const direct=cohort;
  const projects=uniq(D.cohorts.map(c=>c.project)),genes=['KRAS','NRAS','HRAS'];
  let gene=start?.gene||(genes.includes(id)?id:'KRAS'),allele=start?.allele||requested||'Any hotspot';
  let group=[],columns=[],rows=[],lookup;
  view.innerHTML=tabs('landscape')+intro('Cancer map','RAS mutation frequencies','Select a cohort cell to recover its numerator, denominator and eligibility criteria. Switch projects to see how the counting unit changes.',read(8))+
    `<div class="filters">${choices('project','Source collection',projects,cohort.project)}
      <label>Gene<select id="map-gene"></select></label><label>Allele or category<select id="map-allele"></select></label>
      ${search('map-search','Find a cancer')}<button id="clear">Clear</button></div>
    <div class="map-layout"><section>
      <div class="legend heat-legend">${['0%','Below 1%','1–<5%','5–<20%','20–<50%','50% or more','Unavailable'].map((s,i)=>`<span><i class="swatch ${i===6?'absent':'heat'+i}"></i>${h(s)}</span>`).join('')}</div>
      <p class="hint" id="map-note"></p><p class="hint" id="map-count" role="status"></p>
      <div id="heatmap" class="scrollbox" role="region" aria-label="Mutation frequency heatmap" tabindex="0"></div>
    </section><aside class="paper" id="cohort-info" tabindex="-1" aria-live="polite"></aside></div>`;
  const project=$('#project'),genesList=$('#map-gene'),alleles=$('#map-allele'),map=$('#heatmap'),side=$('#cohort-info');
  function inspect(c,g,save) {
    cohort=c;gene=g;
    const f=lookup.get(c.id+'/'+gene+'/'+allele);
    const variants=D.variants.filter(v=>v.gene===gene&&v.allele===allele);
    const all=rows.filter(r=>r.cohortId===c.id&&r.gene===gene&&r.positive>0);
    const mean=lookup.get(c.id+'/'+gene+'/Any hotspot');
    const group=mean&&f&&mean.positive&&allele!=='Any hotspot'?
      `<p class="hint">Among ${gene} hotspot-positive specimens in this study, ${ratio(f.positive,mean.positive)} carry ${allele} (${h(pct(f.positive,mean.positive))}). This uses a different denominator.</p>`:'';
    $$('.frequency',map).forEach(b=>b.setAttribute('aria-pressed',b.dataset.cohort===c.id&&b.dataset.gene===gene));
    side.innerHTML=`<div class="kicker">${gene} · ${h(allele)}</div><h2>${h(c.disease)}</h2>
      <div class="frequency-total" ${f?`data-record="${f.id}"`:''}>${f?
        `<strong>${h(pct(f.positive,f.eligible))}</strong><span>${ratio(f.positive,f.eligible)} ${c.unit.toLowerCase()}</span>`:
        '<strong>Unavailable</strong><span>This study has no published cell here for this category.</span>'}</div>
      ${group}<div class="tools"><button id="back-map">Back to map ↑</button>${variants.map(v=>go('variants/'+v.id,`${gene} ${allele} biology`)).join('')}
      ${D.comutations.some(r=>r.cohortId===c.id)?go(`comutations/${c.id}/${gene}`,'Co-mutations'):''}</div>
      ${all.length?`<details><summary>Positive ${gene} categories in this cohort</summary><div class="category-rows">${all.map(r=>`<button data-category="${h(r.allele)}">${h(r.allele)} <b>${ratio(r.positive,r.eligible)}</b></button>`).join('')}</div>
        <p class="hint">Categories need not be mutually exclusive. Check the study’s eligibility rules.</p></details>`:''}
      ${cohortDetails(c)}`;
    $('#back-map').onclick=()=>$('.frequency[aria-pressed=true]',map).focus();
    if(save)replace('landscape/'+(f?.id||`${cohort.id}/${encodeURIComponent(allele)}`));
  }
  function plot(save=true) {
    const q=$('#map-search').value;
    const visible=group.filter(c=>matches(c.disease+' '+c.study,q));
    columns=genesList.value?[genesList.value]:uniq(rows.map(f=>f.gene));
    allele=alleles.value;
    $('#map-count').textContent=status(visible.length,group.length,'cohorts');
    if(!visible.length){map.innerHTML=side.innerHTML=empty;return;}
    map.innerHTML=`<table><thead><tr><th scope="col">${h(allele)}</th>${columns.map(g=>`<th scope="col">${g}</th>`).join('')}</tr></thead>
      <tbody>${visible.map(c=>`<tr><th scope="row">${h(c.disease)}<small>${number(c.eligible)} ${c.unit.toLowerCase()}</small></th>${columns.map(g=>{
        const f=lookup.get(c.id+'/'+g+'/'+allele);
        const val=f?pct(f.positive,f.eligible):'Unavailable';
        const description=f?`${ratio(f.positive,f.eligible)} ${c.unit.toLowerCase()}, ${val}`:val;
        return `<td><button class="frequency ${frequencyColor(f)}" data-gene="${g}" data-cohort="${c.id}" title="${h(description)}" aria-label="${h(c.disease)}, ${g}, ${h(allele)}, ${h(description)}">
          ${f?h(val):'—'}${columns.length===1&&f?`<small>${ratio(f.positive,f.eligible)}</small>`:''}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`;
    const keep=visible.includes(cohort)&&lookup.has(cohort.id+'/'+gene+'/'+allele);
    const next=keep?cohort:visible.find(c=>lookup.has(c.id+'/'+gene+'/'+allele))||visible[0];
    inspect(next,columns.includes(gene)?gene:columns[0],save);
  }
  function configure(save) {
    group=D.cohorts.filter(c=>c.project===project.value);
    const ids=new Set(group.map(c=>c.id));
    rows=D.frequencies.filter(f=>ids.has(f.cohortId));
    lookup=new Map(rows.map(f=>[f.cohortId+'/'+f.gene+'/'+f.allele,f]));
    const available=uniq(rows.map(r=>r.gene));
    if(!available.includes(gene))gene=available[0];
    const series=uniq(rows.map(r=>r.allele));
    if(!series.includes(allele))allele=rows.find(f=>f.cohortId===cohort.id)?.allele||series[0];
    genesList.innerHTML=(available.length>1?option('','All genes',''):'')+available.map(g=>option(g,g,'')).join('');
    alleles.innerHTML=series.map(a=>option(a,a,allele)).join('');
    $('#map-note').textContent=group[0].unit==='Specimens'?
      'TCGA specimens with missense calls at codons 12, 13, 61, 117 or 146. Zero means no qualifying call in this collection. Coverage can vary.':
      'GENIE patient cohorts contain selected published KRAS categories only. A dash means unavailable. The patient groups can overlap and should not be pooled.';
    plot(save);
  }
  project.onchange=()=>{$('#map-search').value='';configure(true);};
  genesList.onchange=()=>{gene=genesList.value||gene;plot();};
  alleles.onchange=$('#map-search').oninput=()=>plot();
  $('#clear').onclick=()=>{$('#map-search').value='';gene='KRAS';allele='Any hotspot';configure(true);};
  map.onclick=e=>{
    const b=e.target.closest('.frequency');
    if(!b)return;
    inspect(byId(group,b.dataset.cohort),b.dataset.gene,true);
    if(innerWidth<=860){side.focus({preventScroll:true});side.scrollIntoView({block:'start'});}
  };
  side.onclick=e=>{
    const b=e.target.closest('[data-category]');
    if(b){alleles.value=b.dataset.category;plot();alleles.focus();}
  };
  configure(false);
  if(start||D.cohorts.some(c=>c.id===id))inspect(direct,gene,false);
}

function comutations(id,requested) {
  const options=D.cohorts.filter(c=>D.comutations.some(x=>x.cohortId===c.id));
  const r=D.comutations.find(c=>c.id===id);
  const initial=r?.cohortId||options.find(c=>c.id===id)?.id||'r-tcga-luad';
  view.innerHTML=tabs('comutations')+intro('Cancer map','Co-mutations in one cohort','Reconstruct the four mutually exclusive counts, then compare the fraction with a partner alteration in the two groups. Each specimen enters once.',read(9))+
    `<div class="filters">${choices('cohort','TCGA study',options.map(c=>[c.id,c.disease]),initial)}
      ${choices('co-gene','RAS gene',uniq(D.comutations.map(x=>x.gene)),r?.gene||requested||'KRAS')}
      ${choices('partner','Partner',uniq(D.comutations.map(x=>x.partner)).sort(),r?.partner||'STK11')}</div>
    <div id="matrix" aria-live="polite"></div>`;
  function show(save) {
    const c=byId(options,$('#cohort').value);
    const row=D.comutations.find(x=>x.cohortId===c.id&&x.gene===$('#co-gene').value&&x.partner===$('#partner').value);
    const {gene,partner,both,rasOnly,partnerOnly,neither}=row;
    const hotspot=D.frequencies.find(f=>f.cohortId===c.id&&f.gene===gene&&f.allele==='Any hotspot');
    const stat=(name,a,b)=>`<div><span>${name}</span><div class="hbar"><i style="width:${b?100*a/b:0}%"></i></div>
      <b>${b?`${ratio(a,b)} · ${h(pct(a,b))}`:'Undefined · no specimens'}</b></div>`;
    $('#matrix').innerHTML=`<div class="split" data-record="${row.id}"><section>
      <div class="kicker">${h(c.disease)}</div><h2>${gene} and ${partner}</h2>
      <table class="cross"><caption>${number(c.eligible)} sequenced specimens</caption><thead><tr><th></th><th>${partner} +</th><th>${partner} −</th></tr></thead>
        <tbody><tr><th>${gene} +</th><td>${number(both)}<small>Both</small></td><td>${number(rasOnly)}<small>${gene} only</small></td></tr>
          <tr><th>${gene} −</th><td>${number(partnerOnly)}<small>${partner} only</small></td><td>${number(neither)}<small>Neither</small></td></tr></tbody></table>
      <h3>${partner} frequency</h3><div class="contrasts">${stat('With a '+gene+' hotspot',both,both+rasOnly)}${stat('Without one',partnerOnly,partnerOnly+neither)}</div>
      <p class="hint">Plus and minus denote presence or absence of a qualifying call. An empty group has no defined frequency. A specimen-level association cannot establish a shared clone or functional interaction.</p>
      ${cite(row.refs)}<div class="tools">${go('landscape/'+hotspot.id,'Cohort map')}${go('exercises/r-ex-clones','Bound clonal overlap')}</div>
      </section><aside class="paper"><h3>Worked example · lung adenocarcinoma</h3><p>${h(heading(8).sections[5].text)}</p>${cite(heading(8).sections[5].refs)}<h3>Selected cohort</h3>${cohortDetails(c)}</aside></div>`;
    if(save)replace('comutations/'+row.id);
  }
  $$('.filters select').forEach(el=>el.onchange=()=>show(true));
  show(false);
}

function exercises(id) {
  const ex=byId(D.exercises,id),rows=D.examples[ex.file],columns=Object.keys(rows[0]);
  const pack=D.downloads.find(f=>f.name==='RAS-examples.zip');
  view.innerHTML=tabs('exercises')+intro('Computational biology','Work through the data','These small, synthetic datasets illustrate analytical choices. View the input, work through a method and check the interpretation.',read(22))+
    `<div class="tools exercise-select">${choices('exercise','Exercise',D.exercises.map((r,i)=>[r.id,pad(i+1)+' · '+r.name]),ex.id)}
      ${pack?`<a class="primary" href="${pack.uri}" download="${pack.name}">Code and inputs ↓</a>`:go('downloads','Download examples')}</div>
    <div class="split exercise" data-record="${ex.id}"><section>
      <div class="kicker">Synthetic example</div><h2>${h(ex.question)}</h2><p>${h(ex.example)}</p>
      <h3>Method</h3><p>${h(ex.method)}</p><div id="calculator"></div>
      <details><summary>Reveal the worked answer</summary><p>${h(ex.answer)}</p>${caution(ex.limitation)}</details>
      <details><summary>Compare the code and results</summary><example-code exercise="${h(ex.id)}"></example-code></details>
      ${cite(ex.refs)}
    </section><aside><div class="kicker">Input · ${rows.length} rows</div><h3>${h(ex.file.split('/').pop())}</h3>
      <div class="scrollbox" tabindex="0" role="region" aria-label="Synthetic input">
      <table><thead><tr>${columns.map(k=>`<th>${h(k)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r=>`<tr>${columns.map(k=>`<td>${h(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="hint">Scroll the table to see all columns. These synthetic rows contain no patient records.</p></aside></div>`;
  $('#exercise').onchange=e=>location.hash='exercises/'+e.target.value;
  const input=(key,label,lo,hi,step,value)=>`<label>${label}<input type="number" id="${key}" min="${lo}" max="${hi}" step="${step}" value="${value}" required></label>`;
  const box=$('#calculator');
  let compute;
  if(id==='r-ex-mixtures'){
    box.innerHTML=`<h3>From reads to cell fraction</h3><div class="inputs">
      ${input('alternate','Alternate reads',0,1e7,1,24)}${input('total','Total reads',1,1e7,1,100)}
      ${input('purity','Tumor purity',.01,1,.01,.60)}${input('copies','Tumor copies',1,100,1,2)}${input('mutant','Mutant copies',1,100,1,1)}</div>
      <p class="hint">Assume two copies in normal cells and one uniform tumor copy state. The allele fraction is alternate reads divided by total reads.</p>`;
    compute=([alt,total,p,cn,m])=>{
      if(alt>total||m>cn)return 'Alternate reads cannot exceed total reads. Mutant copies cannot exceed tumor copies.';
      const v=alt/total,f=v*(2*(1-p)+p*cn)/(p*m);
      return `Variant allele fraction ${v.toFixed(3)} · Cancer cell fraction ${f.toFixed(2)}. ${f>1+1e-10?'Above one. The exact assumptions conflict with these counts.':'This estimate depends on purity and copy number.'}`;
    };
  }else if(id==='r-ex-clones'){
    box.innerHTML=`<div class="inputs">${input('clone-a','Fraction A',0,1,.01,.70)}${input('clone-b','Fraction B',0,1,.01,.60)}</div>`;
    compute=([a,b])=>`Shared cells range from ${Math.round(100*Math.max(0,a+b-1))}% to ${Math.round(100*Math.min(a,b))}% under these assumptions.`;
  }else if(id==='r-ex-plasma'){
    box.innerHTML=input('informative','Informative molecules',1,1e7,1,100);
    compute=([n])=>{
      const probability=100*.99**n;
      return `Probability of observing zero under a constant 1% allele fraction · ${probability<1e-300?'Below 10⁻³⁰⁰':probability.toPrecision(4)}%`;
    };
  }
  if(compute) {
    box.className='paper';
    box.insertAdjacentHTML('beforeend','<output id="calculation" aria-live="polite"></output>');
    const controls=$$('input',box);
    box.oninput=()=>$('#calculation').textContent=controls.every(el=>el.validity.valid)?compute(controls.map(el=>el.valueAsNumber)):'Enter values within the permitted ranges.';
    box.oninput();
  }
}

let resizeView;
let index=[];
function searchAtlas() {
  const input=$('#find-input');
  if(!index.length) {
    function add(path,label,title,body) {
      index.push({path,label,title,header:normalize(title+' '+label),text:normalize(body)});
    }
    for(const c of D.chapters)add('chapter/'+c.number,'Chapter '+pad(c.number),c.title,indexText(c));
    for(const [route,label,name] of library) {
      const rows=route==='structures'?D.complexes:route==='sequence'?D.isoforms:D[route];
      for(const r of rows) add(`${route}/${r.pdb||r.id}`,label,name(r),indexText(r)+(route==='exercises'?' Python R Rust PyO3 Cargo Python + Rust':''));
    }
    for(const [key,label] of Object.entries(studies))add('assays/'+key,'Assay',label,D.assays.filter(r=>r.group===key).map(indexText).join(' '));
    for(const c of D.cohorts)add('landscape/'+c.id,'Cohort',c.disease+' · '+c.project,indexText(c));
    for(const s of sources.values())add(sourcePath(s),'Source '+s.n+' · '+s.id,s.title,indexText(s));
  }
  function show() {
    const q=normalize(input.value).trim(),terms=q.split(/\s+/);
    const found=q?index.filter(r=>terms.every(t=>r.header.includes(t)||r.text.includes(t)))
      .sort((a,b)=>Number(b.header.includes(q))-Number(a.header.includes(q))):[];
    $('#find-results').innerHTML=q?`<p class="hint" role="status">${found.length} matches${found.length>40?' · Showing the first 40':''}</p>
      ${found.slice(0,40).map(r=>`<a href="#${r.path}"><small>${h(r.label)}</small>${h(r.title)}</a>`).join('')}`:
      `<p class="hint">Search across chapters, experiments, studies and citations. Press / to return here.</p>${link('switch','RAS switch')}${[...new Map(Object.values(sections).flat())].map(([key,label])=>link(key,label)).join('')}`;
  }
  input.value='';
  input.oninput=show;
  show();
  modal('#finder',$('#find'));
}

function menu(show) {
  $('#menu').setAttribute('aria-expanded',show);
  $('#navigation').classList.toggle('open',show);
  if(show)$('#navigation a').focus();
}
function render(focus=true) {
  menu(false);
  for(const dialog of $$('dialog[open]')) dialog.close();
  resizeView=null;
  let [page,id,detail]=location.hash.slice(1).split('/');
  const pages={switch:home,chapters:chaptersPage,chapter:readChapter,timeline,sequence,variants,structures,genes:assays,assays,pathways,
    landscape,comutations,drugs,trials,cases,evidence,authorizations,exercises,sources:references,source,downloads,
    biomarkers:id=>evidenceLibrary('biomarkers',id),resistance:id=>evidenceLibrary('resistance',id),combinations:id=>evidenceLibrary('combinations',id)};
  if(/^source-\d+$/.test(page)){id=D.sources[Number(page.slice(7))-1]?.id;page='source';}
  if(pilot.includes(page)){id=page;page='evidence';}
  if(!Object.hasOwn(pages,page))page='switch';
  const active=page==='downloads'?'downloads':groupFor(page)||page;
  $$('#navigation a').forEach(a=>{
    if(a.hash==='#'+active)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  const target=pages[page](id,detail);
  const title=page==='switch'?'RAS signaling in cancer':$('h1',view).innerText;
  document.title=`RAS Atlas · ${title}`;
  if(focus||target)(target||view).focus({preventScroll:true});
  if(target)target.scrollIntoView({block:'start'});else window.scrollTo(0,0);
}
$('#menu').onclick=()=>menu(!$('#navigation').classList.contains('open'));
$('#find').onclick=searchAtlas;
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button?.dataset.ref)showSource(button);
  if(button?.dataset.enlarge)enlarge(button);
  const link=e.target.closest('a[href^="#"]');
  if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(link.hash==='#view'){e.preventDefault();view.focus();return;}
  if(link.hash===location.hash){e.preventDefault();render();}
});
document.addEventListener('keydown',e=>{
  if($('dialog[open]'))return;
  if(e.key==='Escape'&&$('#navigation').classList.contains('open')) {
    menu(false);$('#menu').focus();
  }
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('input,select,textarea')) {
    e.preventDefault();searchAtlas();
  }
});
window.addEventListener('resize',()=>resizeView?.());
window.addEventListener('hashchange',()=>render());
window.addEventListener('load',()=>{
  if(['#switch','#genes','#evidence'].includes(location.hash))window.scrollTo(0,0);
});
render(false);
