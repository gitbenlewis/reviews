'use strict';
// The guide reuses the reader's verified records, drawing functions and arithmetic.
function makeBook(){
  const sheets=[];
  const page=(id,section,title,body)=>sheets.push({id,section,title,body});
  const jump=(id,t)=>`<a href="#${id}">${t}</a>`;
  const intro=(title,summary)=>`<h2>${title}</h2><p>${summary}</p>`;
  const answer=q=>`<div class="problem"><b>${q.statement}</b><p><strong>${q.answer?'True':'False'}.</strong> ${q.why}</p></div>`;
  const catalogue=(id,section,title,items,per,render)=>{
    for(let i=0;i<items.length;){
      // Share the last two pages when the final reference would sit alone.
      const count=items.length-i===per+1?Math.ceil((per+1)/2):per;
      page(id+(i||''),section,title,items.slice(i,i+count).map(render).join(''));
      i+=count;
    }
  };
  page('front','Field guide','Autoimmune diseases',`<div class="lead">A field guide to antibodies, tissues and the evidence behind a diagnosis.</div>${plate('thyroid','cover')}
    <div class="callout">A stimulating antibody can act like a signal to the thyroid. Other antibodies affect transmission at a muscle or simply reveal recognition in a test. ${cite(['graves','mg','ana'])}</div>
    <p>Illustrated educational review · 29 December 2026</p><p><a href="https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/">Open the interactive atlas ↗</a></p>`);
  page('contents','Orientation','Inside the atlas','');
  page('method','Orientation','How to read the evidence',`<div class="lead">Start with the tissue. Find out what was measured, which people were included and what the result leaves open.</div>
  ${intro('Scope','Selected public human studies, medical reference works, registries and US regulatory records reviewed through 29 December 2026. This guide is educational. It cannot diagnose illness, determine eligibility or recommend care.')}
  ${intro('How conditions were selected','The NIH research portfolio includes related and coexisting conditions. We selected profiles for their teaching contrasts. An organ tag or mechanism is a way to browse complex biology, and does not establish a diagnosis. '+cite(['scope','portfolio','proof','spectrum']))}
  ${intro('What the drawings represent','Original tissue diagrams show relationships schematically. Their sizes and positions do not represent patient observations. The synovial T-cell map uses only pooled, public bin counts. '+cite(['joint']))}
  ${intro('What a number means','Observed counts, model-adjusted estimates, composite scores, follow-up windows and harms are kept separate. A zero describes observations, while a missing field may be unknown or inapplicable. A report of a retraction is included as a warning only. '+cite(['withdraw','kdigo']))}
  ${intro('Navigation','Select a citation number to find its entry, then follow the title to the public source. Use the contents link in the footer to return. Some summaries are based on public abstracts. The online reader has searchable evidence, quizzes and two downloadable archives.')}`);
  catalogue('course','Contents · Lessons','Course map',D.lessons,20,l=>`<p class="listing">${pad(l.id)} &nbsp; ${jump('lesson/'+l.id,l.title)}</p>`);
  for(const l of D.lessons){
    page('lesson/'+l.id,`Lesson ${pad(l.id)} · ${parts[Math.floor((l.id-1)/5)]}`,l.title,
      `<p class="lead">${l.body}</p>${pathway(l)}
      ${intro('Read the evidence',l.example)}${intro('Limits of interpretation',l.limit+' '+cite(l.refs))}
      <h2>Check your reasoning</h2>${l.qs.map(answer).join('')}
      <div class="related">Related profiles · ${l.profiles.map(n=>jump('profile/'+n,profile(n).name)).join(' · ')}</div>`);
  }
  const ordered=[...D.profiles].sort((a,b)=>a.name.localeCompare(b.name));
  catalogue('profiles','Contents · Diseases','Detailed profiles',ordered,16,p=>`<p class="listing">${pad(p.id)} &nbsp; ${jump('profile/'+p.id,p.name)}</p>`);
  for(const p of D.profiles){
    page('profile/'+p.id,`Profile ${pad(p.id)} · ${p.mechanism}`,p.name,
      `<div class="target">${icon(p.organs[0])}<div><strong>${p.target}</strong><p>${p.organs.map(x=>organs[x]).join(' · ')}</p></div></div>
      ${Object.keys(fields).map(k=>intro(fields[k],p[k])).join('')}<p class="refline">Sources ${cite(p.refs)}</p>
      <div class="related">Compare with ${jump('profile/'+p.peer,profile(p.peer).name)} · ${jump('lesson/'+p.lesson,'Lesson '+pad(p.lesson))} · ${jump('case/'+p.lab,'Investigation')}</div>`);
  }
  page('investigations','Contents · Investigations','Working with evidence',D.labs.map((l,i)=>`<p class="listing">${pad(i+1)} &nbsp; ${jump('case/'+l.id,l.title)}</p><p class="blurb">${l.intro}</p>`).join(''));
  for(const [i,l] of D.labs.entries()){
    let j=0;
    const id=l.id;
    const add=(subtitle,body)=>{
      const section=`Investigation ${pad(i+1)} · ${l.title}`;
      page('case/'+id+(j?'-'+j:''),section,subtitle,body+
        `${l.exercise?`<div class="related">${jump('exercise/'+l.exercise,'Worked exercise '+pad(l.exercise))}</div>`:''}`);
      j++;
    };
    if(id==='antibody'){
      D.antibody.flatMap(p=>p.contrast?[p,p.contrast]:[p]).forEach((p,k)=>add(p.name,`${plate(p.key,'antibody'+k)}<div class="callout">${p.question}</div>${intro('What happens',p.answer)}${intro('What else to ask',p.limit+' '+cite(p.refs))}`));
      add('Positive in a survey',anaStudy());
    }else if(['kidney','gut','targets'].includes(id)){
      for(const p of D.panels.filter(x=>x.caseId===id)){
        const art={kidney:kidneyArt,gut:gutArt,targets:targetArt}[id](p.id);
        add(p.title,`<figure>${art}<figcaption>Original schematic · ${p.tab} ${cite(p.refs)}</figcaption></figure><p class="lead">${panelDescription(p)}</p>${intro('Interpretation',p.limit)}${p.id==='trial'?safety('ADAPT'):`<div class="callout">${l.check.prompt}<p>${l.check.answer}</p></div>`}`);
      }
    }else if(id==='tulip'){
      D.tulip.forEach((v,k)=>add(`${v.trial} · ${v.measure}`,`<p class="lead">${v.role} · ${v.analysis}</p>${trialFigure(v)}<p>${v.detail}</p>
        ${intro('Definition',v.measure==='SRI-4'?'The SLE Responder Index-4 requires improvement on a lupus activity scale and checks for worsening elsewhere.':'The BILAG-based Composite Lupus Assessment checks improvement across active organ systems with limits on worsening elsewhere.')}
        <p>${v.adjustedActive!=null?`The adjusted arm estimates were ${v.adjustedActive}% and ${v.adjustedControl}%. `:''}Dividing counts by arm sizes gives crude percentages. Reported estimates can account for baseline disease activity, corticosteroids and interferon signature. ${cite(['saph','tulip'])}</p>
        <p>Adults with active lupus, anifrolumab 300 mg versus placebo on background therapy. Repeated TULIP-1 analyses use the same groups.</p>`));
      add('Response and harms use different windows',safety('TULIP-1')+safety('TULIP-2'));
    }else if(id==='tn10'){
      for(const [key,title] of [['events','Time to diagnosis'],['rates','A discrepancy in units'],['protect','C-peptide after diagnosis']])add(title,diabetesCase(key));
    }else if(id==='map'){
      add('One diagnosis, several sites',`<div class="mini">${organMap('kidney')}</div>`+intro('Explore the kidney',`The map is a navigation diagram. Selected profiles involving the kidney include ${D.profiles.filter(p=>p.organs.includes('kidney')).map(p=>jump('profile/'+p.id,p.name)).join(', ')}. One person can contribute to several organ categories. ${cite(['renal','sle','vasc','gbm','ttp'])}`));
    }else if(id==='population'){
      for(const [k,t] of [['uk','The UK cohort'],['us','The US estimate'],['overlap','Co-occurrence']])add(t,burden(k));
    }else if(id==='blood'){
      for(const [k,t] of [['people','Participants and visits'],['arrays','Biological and technical repeats'],['tissue','A second study in kidney tissue']])add(t,bloodStudy(k));
    }else if(id==='joint'){
      add('Synovial T cells',gridPlot()+intro('How to read the projection','Each occupied square pools cells with nearby UMAP coordinates. The projection does not measure physical distance in the joint, elapsed time or lineage. A dense square shows captured cells, not a population prevalence. '+cite(['joint'])));
      add('Which observations were reused?',table(['Source','T cells'],Object.entries(D.synovium.sources),'GSE202375 · captured cells')+
        intro('Check the origin','Four new collections appear with earlier AMP data. Do not add their participants to those of earlier reports without checking overlap. '+cite(['joint','amp']))+
        intro('Check the annotation','The publication describes granzyme K-positive CD8 T cells. The coordinate workbook does not contain the subtype labels needed to assign those cells to any one tile. '+cite(['granzyme'])));
    }else if(id==='genes'){
      for(const [k,t] of [['stat','Shared genetic associations'],['ins','An insulin-region comparison'],['single','Single-gene disorders']])add(t,genetics(k));
    }else if(id==='cart'){
      add('A case series with variable follow-up',cellStudy('series'));
      add('CASTLE · several diseases in one trial',cellStudy('castle'));
    }
  }
  for(const x of D.exercises)page('exercise/'+x.id,`Exercise ${pad(x.id)} · Python, R, Rust and Python + Rust`,x.title,
    `<p class="lead">${x.prompt}</p>${intro('Approach',x.analysis+' '+cite(x.refs))}<h2>Expected output</h2><pre>${escapeHTML(x.expected)}</pre>${intro('Interpretation',x.result)}
    <div class="callout">Extract the <a href="https://gitbenlewis.github.io/reviews/Autoimmune-Atlas/output/data/Autoimmune-examples.zip">examples archive</a> and choose a command. See the README for setup.<pre>python3 -B E${pad(x.id)}.py\nRscript --vanilla E${pad(x.id)}.R\ncargo run --locked --manifest-path rust/Cargo.toml -- E${pad(x.id)}\npython3 -B python_rust.py E${pad(x.id)}</pre></div>`);
  catalogue('boundaries','Disease directory','Where the boundaries matter',D.boundaries,4,t=>`<h2>${t.name}</h2><p>${t.note} ${cite(t.refs)}</p>`);
  page('portfolio','Disease directory','What the index covers',`<p class="lead">NIH describes 144 conditions across 15 research groups. Its three-page June 2025 table contains ${D.portfolio.terms.length} displayed entries after line wrapping is removed. Some terms overlap. These are research categories, not a count of confirmed diseases. ${cite(['scope','portfolio','nase'])}</p>
   ${intro('How to use the list','The next pages retain the source wording. Links identify related profiles, which can be more specific than the group label. Each entry has a scope note or a direct link to a full profile. Some terms describe a symptom, a disease family or a coexisting condition. Inclusion alone cannot establish an autoimmune cause.')}
   ${D.portfolio.groups.map((x,i)=>`<p class="listing">${pad(i+1)} &nbsp; ${x}</p>`).join('')}`);
  catalogue('index','Disease directory','Research portfolio terms',D.portfolio.terms,5,t=>{
    const profileLink=t.profile?jump('profile/'+t.profile,profile(t.profile).name):'';
    return `<section class="entry"><small>${pad(t.group)} · ${t.category||'Detailed profile'}</small><h3>${t.term}</h3>
      <p>${t.note?`${t.note} ${cite(t.refs)}`:''} ${profileLink?`See ${profileLink}.`:''}</p></section>`;
  });
  catalogue('glossary','Reference','Glossary',D.glossary,6,t=>`<h3>${t.term} · ${jump('lesson/'+t.lesson,'Lesson '+t.lesson)}</h3><p>${t.meaning}</p>`);
  catalogue('sources','Reference','Sources and corrections',sourceIDs,5,k=>{
    const x=D.sources[k],n=sourceIDs.indexOf(k)+1;
    return `<div class="bib" id="source-${n}"><h3>[${n}] <a href="${escapeHTML(x.url)}">${escapeHTML(x.title)}</a></h3><p>${escapeHTML(x.by)} · ${x.date} · ${escapeHTML(x.where)}${x.correction?` · <a href="${x.correction}">Correction</a>`:''}</p></div>`;
  });
  const toc=['method','course','profiles','investigations','exercise/1','boundaries','portfolio','glossary','sources'];
  sheets[1].body='<p class="lead">Start with the lessons or jump directly to a disease, data exercise or study.</p>'+toc.map(k=>{
    const i=sheets.findIndex(p=>p.id===k);
    return `<a href="#${k}" class="toc"><span>${k==='exercise/1'?'Worked exercises':k==='portfolio'?'Research portfolio index':sheets[i].title}</span><b>${i+1}</b></a>`;
  }).join('')+'<div class="callout">Quick comparisons · '+['antibody','kidney','tulip','tn10'].map((k,i)=>jump('case/'+k,['Antibody action','Kidney staining','Lupus trials','Type 1 diabetes'][i])).join(' · ')+'</div>';
  document.body.innerHTML=sheets.map(({id,section,title,body},i)=>`<section class="sheet" id="${id}">
    <div class="running"><strong>Autoimmune Atlas</strong><span>${section}</span></div>
    <div class="paper"><h1>${title}</h1>${body}</div>
    <div class="folio"><a href="#contents">↑ Contents</a><span>29 December 2026 &nbsp; / &nbsp; ${i+1}</span></div></section>`).join('');
  document.querySelectorAll('.pills, .choices').forEach(e=>e.remove());
  document.querySelectorAll('details').forEach(e=>e.open=true);
  document.querySelectorAll('.sheet svg a').forEach(a=>a.removeAttribute('href'));
  for(const el of document.querySelectorAll('a[href^="#"]')){
    if(!document.getElementById(el.getAttribute('href').slice(1)))throw Error('Unresolved guide link '+el.getAttribute('href'));
  }
  return [...document.querySelectorAll('.sheet')].map(el=>{
    const content=el.querySelector('.paper');
    let px=18;
    const fit=()=>content.scrollHeight<=content.offsetHeight+1&&content.scrollWidth<=content.offsetWidth+1;
    while(!fit()&&px>14){
      px-=.25;
      content.style.fontSize=px+'px';
    }
    if(!fit())throw Error(`Overflow ${el.id} · ${content.scrollHeight}/${content.offsetHeight}, ${content.scrollWidth}/${content.offsetWidth}`);
    return {id:el.id,px};
  });
}
