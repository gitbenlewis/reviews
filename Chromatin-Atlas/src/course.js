function lessonList(group) {
  return lineList(D.lessons.filter(l=>l.id.startsWith(group)).map(l=>lessonLine(l.id)));
}
function lessonsPage(id) {
  const group=groupIndex[id];
  const banner=heading('Six sections · 68 lessons','Lessons','Start with the foundations or go directly to an assay. Each lesson connects one decision to public evidence.');
  const navigation=pick([['lessons','All sections'],...groups.map(g=>['lessons/'+g.id,g.name])],
    group?'lessons/'+group.id:'lessons','Lesson groups');
  if (!group) return banner+navigation+`<div class="grid3">${groups.map(g=>
    `<a class="panel sectioncard g${g.id}" href="#lessons/${g.id}">${illustration(g.icon)}<span class="eyebrow">${g.id} · ${D.lessons.filter(x=>x.id[0]===g.id).length} lessons</span>
      <h2>${q(g.title)}</h2><p>${q(g.description)}</p><b>Browse lessons ${arrow}</b></a>`).join('')}</div>`+cta('lesson/F01','Begin with the nucleosome');
  return banner+navigation+`<div class="layout"><section><h2>${q(group.title)}</h2>${lessonList(id)}</section>
    <aside>${part('Other ways in',lineList([...(group.path.startsWith('lessons')?[]:[[group.path,group.title]]),
      ['choose','Compare measurements'],['files','Inspect a file format'],['glossary','Look up a term']]))}
      ${part('Try a related case',lineList(D.cases.filter(c=>c.lessons.some(l=>l.startsWith(id))).map(caseLine)))}</aside></div>`;
}

function lessonPage(id) {
  const item=lessonIndex[id];
  if (!item) return missing();
  const family=groupIndex[id[0]];
  const i=D.lessons.indexOf(item), ex=labIndex[item.lab];
  const related=D.cases.filter(c=>c.lessons.includes(id));
  const view=family.path.startsWith('lessons')?'locus':family.path;
  return `<nav class="trail" aria-label="Breadcrumb">${link('lessons','Lessons')} / ${link('lessons/'+family.id,family.name)} / ${id}</nav>`+
    heading('Lesson '+id,item.title,item.question)+
    `<div class="layout"><article class="reading">
      <h2>What you observe</h2><p>${q(item.read)} ${refs(item.sources)}</p>
      <h2>Analysis decision</h2><p>${q(item.decide)}</p>
      ${callout('A possible misreading',q(item.risk))}
      <section class="panel lesson-example"><span class="eyebrow">Related example · ${ex.id}</span><h3>${q(ex.question)}</h3>
        ${table(['Quantity','Result'],allResults(item.lab).map(r=>r.map(q)),ex.title)}
        <p class="caption">${q(ex.read)} ${refs(ex.sources)}</p>${link('lab/'+ex.id,'See the calculation →')}</section>
      <h2>Check your reasoning</h2>
      ${item.checks.map(([question,answer])=>details(question,`<p>${q(answer)}</p>`)).join('')}
      ${readings(item.sources)}
    </article><aside>${part('Practice',lineList([...related.map(caseLine),[view,'Open the interactive view']]))}
      ${details('Other lessons in '+family.name,lessonList(family.id))}
      ${lineList([['glossary','Glossary'],['downloads','Save the guide']])}</aside></div>`+
    nextPrev(i>0&&lessonLine(D.lessons[i-1].id),D.lessons[i+1]&&lessonLine(D.lessons[i+1].id));
}

function practicePage(tab) {
  return heading('Practice','Work with the evidence','Make a decision in a case, then follow its data into a reproducible calculation.')+
    pick([['practice','Guided cases · 12'],['labs','Calculations · 20'],['downloads','Offline materials']],tab,'Practice type')+
    `<div class="grid2">${(tab==='labs'?D.exercises:D.cases).map(v=>{
      const isLab=tab==='labs';
      return `<a class="panel practicecard" href="#${isLab?'lab/'+v.id:'cases/'+v.slug}"><span class="eyebrow">${v.id} · ${isLab?'Calculation':v.labs.join(' + ')}</span><h2>${q(v.title)} ${arrow}</h2>
        <p>${q(isLab?v.question:v.opening)}</p></a>`;
    }).join('')}</div>`;
}

function casePage(slug, stage) {
  const c=D.cases.find(c=>c.slug===slug);
  if (!c || ![1,2,3].includes(stage)) return missing();
  const step=c.steps[stage-1];
  const base='cases/'+slug+'/';
  return `<nav class="trail" aria-label="Breadcrumb">${link('practice','Guided cases')} / ${c.id}</nav>`+
    heading('Case '+c.id,c.title,c.opening)+
    pick([[base+'1','1 · Observation'],[base+'2','2 · Interpretation'],[base+'3','Review']],base+stage,'Case step')+
    `<div class="layout"><article class="reading">
      ${step?`<fieldset class="question"><legend>${q(step.question)}</legend>
        ${step.choices.map((v,i)=>`<button type="button" data-choice="${i}" aria-pressed="false"><b>${'ABC'[i]}</b>${q(v)}</button>`).join('')}</fieldset>
        <div id="feedback" aria-live="polite"></div>
        ${details('Show the reasoning',`<p><strong>${q(step.choices[step.correct])}.</strong> ${q(step.why)} ${refs(c.sources)}</p>`)}
        <div class="actions">${cta(base+(stage+1),stage===1?'Next decision':'Review both decisions')}${link(base+'1','Start over','restart')}</div>`:
      `<h2>What the evidence supports</h2>${c.steps.map(s=>`<h3>${q(s.question)}</h3><p><strong>${q(s.choices[s.correct])}.</strong> ${q(s.why)}</p>`).join('')}
      ${cta('lab/'+c.labs[0],'Reproduce the calculation')} ${link(base+'1','Repeat case')}`}
      ${readings(c.sources)}
    </article><aside>${part('Try the numbers',lineList(c.labs.map(labLine)))}
      ${details('Related lessons',lineList(c.lessons.map(lessonLine)))}
      ${lineList([['practice','All cases'],['labs','All calculations']])}</aside></div>`;
}
function bindCase(slug,stage) {
  const c=D.cases.find(c=>c.slug===slug);
  if (!c) return;
  const step=c.steps[stage-1];
  for (const b of $$('[data-choice]')) b.onclick=()=>{
    const right=+b.dataset.choice===step.correct;
    for (const el of $$('[data-choice]')) {
      el.setAttribute('aria-pressed', String(el===b));
      el.classList.toggle('right',el===b&&right);
    }
    $('#feedback').innerHTML=callout(right?'That fits the evidence':'Look again',
      q(step.why)+' '+refs(c.sources)+(right?'':' You can try another answer.'));
  };
}

function labPage(id) {
  const ex=labIndex[id];
  if (!ex) return missing();
  const items=D.reported.filter(r=>r.lab===id);
  const c=D.cases.find(c=>c.labs.includes(id));
  const i=D.exercises.indexOf(ex);
  const inputs=ex.sources.filter(k=>D.files.files[k]);
  const models=inputs.flatMap(k=>Object.entries(D.files.files[k].qc).map(([field,v])=>[q(k),q(field),q(v)]));
  return `<nav class="trail" aria-label="Breadcrumb">${link('practice','Practice')} / ${link('labs','Calculations')} / ${id}</nav>`+
    heading('Calculation '+id,ex.title,ex.question)+
    `<div class="layout"><article class="reading">
      <h2>Public inputs</h2>
      ${items.length?`<p>${q(items[0].locator)} ${cite(items[0].source)}</p>${table(['Published quantity','Value'],items.map(x=>[q(x.label),fmt(x.value)]),'Source values')}`:''}
      ${inputs.length?table(['File','Assembly','Source object'],inputs.map(k=>[q(k)+cite(k),D.files.files[k].assembly,q(D.files.files[k].output)]),'Input files'):''}
      ${models.length?details('File-level quality fields',table(['File','Field','Value'],models,'Quality metrics')):''}
      ${id==='X06'||id==='X07'?`<p>Human Histone List and labeled cells from the five CHHM family sheets. ${cite('chwb','manual')}</p>`:''}
      ${id==='X18'?projection():''}
      <h2>Calculation</h2><p>${q(ex.method)} ${refs(ex.sources)}</p>
      <section class="panel result" data-lab="${id}"><span class="eyebrow">Calculated from local inputs</span>
        ${table(['Output','Value'],allResults(id).map(r=>r.map(q)),'Calculated results','numbers')}
        <p>${q(ex.read)}</p>${cta(ex.view,'Explore this example','outline')}</section>
      ${details('Reproduce with Python or R',`<p>Extract the examples archive, then run either command in its folder. Both use the same public input tables.</p>
        <pre>python3 analyze.py ${id}\nRscript --vanilla analyze.R ${id}</pre>${action('Save the examples ZIP ↓','download','examples')}`)}
      ${readings(ex.sources)}
    </article><aside>${part('Guided case',lineList([caseLine(c)]))}
    ${part('Related lessons',lineList(D.lessons.filter(l=>l.lab===id).map(l=>lessonLine(l.id))))}
    ${lineList([['downloads','All downloads'],['labs','All calculations']])}</aside></div>`+
    nextPrev(i>0&&labLine(D.exercises[i-1].id),D.exercises[i+1]&&labLine(D.exercises[i+1].id));
}

function accessibility() {
  const list=D.assays.filter(a=>a.lesson[0]==='A');
  return heading('01 · Chromatin accessibility','ATAC-seq',
    'Follow a pair of reads into an accessible interval. Then ask which biological claims survive a change in the denominator.',
    cta('locus','Explore the peaks'))+
    `<div class="layout"><article class="reading">
      <h2>Which library would you keep?</h2>
      <p>ENCODE profiled three K562 biological replicates. Compare the fraction of mitochondrial reads with enrichment around transcription start sites (TSS). ${cite('ENCSR868FGK','eAT')}</p>
      <div class="panel">
      <label class="stack">Display metric<select id="atac-metric"><option value="fraction">Mitochondrial read fraction</option><option value="tss_enrichment">TSS enrichment</option></select></label>
      <div id="atac-bars" aria-live="polite"></div>
      ${table(['Replicate','Mitochondrial','Non-mitochondrial','Mito %','TSS'],calc.bam.map(r=>[r.rep+' '+cite(r.id),fmt(r.mito_reads),fmt(r.non_mito_reads),fmt(r.fraction,2)+'%',fmt(r.tss_enrichment,2)]),'Alignment QC')}
      <p class="caption">Each fraction divides mitochondrial reads by the sum of both read categories in that alignment. TSS enrichment is the source’s score.</p></div>
      ${callout('What changed?','Replicate 2 ranks highest on both measures. Mitochondrial reads reduce nuclear sampling, while a strong TSS signal can still be present. Review complexity, insert sizes and reproducibility together.')}
      <h2>One interval, three summits</h2><p>Two reads may delimit one recovered fragment. Its ends can estimate insertion positions. Clustering signal creates calls, and several calls can share the same boundaries. ${cite('ata','ENCFF333TAT')}</p>
      <div class="panel">${summitPlot()}<p>Three offsets describe different local maxima. For base coverage the interval contributes its length only once.</p>${link('lab/X02','See exact positions →')}</div>
      <h2>Design a GATA1 comparison</h2>
      <p>Researchers selected K562 cells from the top and bottom 15% of GATA1 staining. Both experiments list two biological replicate IDs. ${cite('ENCSR956DNB','ENCSR859USB')}</p>
      ${details('Can we subtract the two peak lists?',`<p>Selection depends on depth and thresholds. First check pairing and batch, build a common feature set, and count fragments by biological sample. A replicate-aware test can assess association. Sorting alone cannot isolate a causal effect of GATA1. ${cite('atac','scda')}</p>`)}
      <h2>Other accessibility methods</h2>${methodLinks(list)}
    </article><aside>${part('12 ATAC-seq lessons',lessonList('A'))}${lineList([caseLine(D.cases[1]),caseLine(D.cases[2]),labLine('X03')])}</aside></div>`;
}
function bindAtac() {
  const sel=$('#atac-metric');
  function draw() {
    const key=sel.value, top=Math.max(...calc.bam.map(x=>x[key]));
    $('#atac-bars').innerHTML=calc.bam.map(r=>`<div class="barrow"><span>Rep ${r.rep}</span><i><b style="width:${100*r[key]/top}%"></b></i><strong>${fmt(r[key],2)}${key==='fraction'?'%':''}</strong></div>`).join('');
  }
  sel.onchange=draw;
  draw();
}
