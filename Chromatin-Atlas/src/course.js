function lessonList(group) {
  return lineList(D.lessons.filter(l=>l.id.startsWith(group)).map(l=>lessonLine(l.id)));
}
function lessonsPage(id) {
  const group=groupIndex[id];
  const banner=heading('Reference','Chromatin biology and measurement','The same locus can be described in terms of DNA accessibility, chemical modifications, three-dimensional contacts and transcription.');
  const navigation=pick([['lessons','All sections'],...groups.map(g=>['lessons/'+g.id,g.name])],
    group?'lessons/'+group.id:'lessons','Topics');
  if (!group) return banner+navigation+`<div class="grid3">${groups.map(g=>
    `<a class="panel sectioncard g${g.id}" href="#lessons/${g.id}">${illustration(g.icon)}<span class="eyebrow">${D.lessons.filter(x=>x.id[0]===g.id).length} topics</span>
      <h2>${q(g.title)}</h2><p>${q(g.description)}</p><b>Browse topics ${arrow}</b></a>`).join('')}</div>`;
  return banner+navigation+`<div class="layout"><section><h2>${q(group.title)}</h2>${lessonList(id)}</section>
    <aside>${part('Related resources',lineList([...(group.path.startsWith('lessons')?[]:[[group.path,group.title]]),
      ['choose','Compare measurements'],['files','Inspect a file format'],['glossary','Look up a term']]))}
      ${part('Related cases',lineList(D.cases.filter(c=>c.lessons.some(l=>l.startsWith(id))).map(caseLine)))}</aside></div>`;
}

function lessonPage(id) {
  const item=lessonIndex[id];
  if (!item) return missing();
  const family=groupIndex[id[0]];
  const i=D.lessons.indexOf(item), ex=labIndex[item.lab];
  const related=D.cases.filter(c=>c.lessons.includes(id));
  const view=family.path.startsWith('lessons')?'locus':family.path;
  return `<nav class="trail" aria-label="Breadcrumb">${link('lessons','Topics')} / ${link('lessons/'+family.id,family.name)}</nav>`+
    heading('Chromatin biology',item.title,item.lead)+
    `<div class="layout"><article class="reading">
      <p>${q(item.read)} ${refs(item.sources)}</p>
      <p>${q(item.decide)}</p>
      ${callout('Interpretation',q(item.risk))}
      <section class="panel lesson-example"><span class="eyebrow">Worked calculation</span><h3>${q(ex.title)}</h3>
        ${table(['Quantity','Result'],allResults(item.lab).map(r=>r.map(q)),ex.title)}
        <p class="caption">${q(ex.read)} ${refs(ex.sources)}</p>${link('lab/'+ex.id,'See the calculation →')}</section>
      ${readings(item.sources)}
    </article><aside>${part('Related evidence',lineList([...related.map(caseLine),[view,'Open the interactive view']]))}
      ${details('More on '+family.name,lessonList(family.id))}
      ${lineList([['glossary','Glossary'],['downloads','Save the guide']])}</aside></div>`+
    nextPrev(i>0&&lessonLine(D.lessons[i-1].id),D.lessons[i+1]&&lessonLine(D.lessons[i+1].id));
}

function practicePage(tab) {
  return heading('Public data',tab==='labs'?'Worked calculations':'Case studies','K562 tracks and published comparisons illustrate how measurement choices shape biological interpretation.')+
    pick([['practice','Case studies'],['labs','Calculations'],['downloads','Offline materials']],tab,'Example type')+
    `<div class="grid2">${(tab==='labs'?D.exercises:D.cases).map(v=>{
      const isLab=tab==='labs';
      return `<a class="panel practicecard" href="#${isLab?'lab/'+v.id:'cases/'+v.slug}"><span class="eyebrow">${isLab?'Calculation':'Case study'}</span><h2>${q(v.title)} ${arrow}</h2>
        <p>${q(isLab?v.lead:v.opening)}</p></a>`;
    }).join('')}</div>`;
}

function casePage(slug, stage) {
  const c=D.cases.find(c=>c.slug===slug);
  if (!c || ![1,2,3].includes(stage)) return missing();
  // Previous stage URLs all resolve to the complete case.
  return `<nav class="trail" aria-label="Breadcrumb">${link('practice','Case studies')} / ${q(c.title)}</nav>`+
    heading('Case study',c.title,c.opening)+
    `<div class="layout"><article class="reading">
      ${c.observations.map(o=>`<h2>${q(o.heading)}</h2><p>${q(o.text)} ${refs(c.sources)}</p>`).join('')}
      ${readings(c.sources)}
    </article><aside>${part('Worked calculations',lineList(c.labs.map(labLine)))}
      ${details('Related topics',lineList(c.lessons.map(lessonLine)))}
      ${lineList([['practice','All cases'],['labs','All calculations']])}</aside></div>`;
}

function labPage(id) {
  const ex=labIndex[id];
  if (!ex) return missing();
  const items=D.reported.filter(r=>r.lab===id);
  const c=D.cases.find(c=>c.labs.includes(id));
  const i=D.exercises.indexOf(ex);
  const inputs=ex.sources.filter(k=>D.files.files[k]);
  const models=inputs.flatMap(k=>Object.entries(D.files.files[k].qc).map(([field,v])=>[q(k),q(field),q(v)]));
  return `<nav class="trail" aria-label="Breadcrumb">${link('practice','Cases')} / ${link('labs','Calculations')}</nav>`+
    heading('Worked calculation',ex.title,ex.lead)+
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
      <example-code exercise="${id}">${action('Save the examples ZIP ↓','download','examples')}</example-code>
      ${readings(ex.sources)}
    </article><aside>${part('Case study',lineList([caseLine(c)]))}
    ${part('Related topics',lineList(D.lessons.filter(l=>l.lab===id).map(l=>lessonLine(l.id))))}
    ${lineList([['downloads','All downloads'],['labs','All calculations']])}</aside></div>`+
    nextPrev(i>0&&labLine(D.exercises[i-1].id),D.exercises[i+1]&&labLine(D.exercises[i+1].id));
}

function accessibility() {
  const list=D.assays.filter(a=>a.lesson[0]==='A');
  return heading('Chromatin accessibility','ATAC-seq',
    'Read pairs, fragments and covered bases describe different aspects of accessibility at the same locus.',
    cta('locus','Explore the peaks'))+
    `<div class="layout"><article class="reading">
      <h2>Library quality across K562 replicates</h2>
      <p>ENCODE profiled three K562 biological replicates. Compare the fraction of mitochondrial reads with enrichment around transcription start sites (TSS). ${cite('ENCSR868FGK','eAT')}</p>
      <div class="panel">
      <label class="stack">Display metric<select id="atac-metric"><option value="fraction">Mitochondrial read fraction</option><option value="tss_enrichment">TSS enrichment</option></select></label>
      <div id="atac-bars" aria-live="polite"></div>
      ${table(['Replicate','Mitochondrial','Non-mitochondrial','Mito %','TSS'],calc.bam.map(r=>[r.rep+' '+cite(r.id),fmt(r.mito_reads),fmt(r.non_mito_reads),fmt(r.fraction,2)+'%',fmt(r.tss_enrichment,2)]),'Alignment QC')}
      <p class="caption">ENCODE combines mapped counts from two alignment passes. In replicate 2, 38,392,399 of 259,578,195 reads were mitochondrial. The filtered BAM excludes them. TSS enrichment is ENCODE’s score. ${cite('encode-mito')}</p></div>
      ${callout('Two measures of quality','Replicate 2 ranks highest on both measures. Mitochondrial reads reduce nuclear sampling, while a strong TSS signal can still be present. Review complexity, insert sizes and reproducibility together.')}
      <h2>One interval, three summits</h2><p>Two reads may delimit one recovered fragment. Its ends can estimate insertion positions. Clustering signal creates calls, and several calls can share the same boundaries. ${cite('ata','ENCFF333TAT')}</p>
      <div class="panel">${summitPlot()}<p>Three offsets describe different local maxima. For base coverage the interval contributes its length only once.</p>${link('lab/X02','See exact positions →')}</div>
      <h2>GATA1 staining and accessibility</h2>
      <p>Researchers selected K562 cells from the top and bottom 15% of GATA1 staining. Both experiments list two biological replicate IDs. ${cite('ENCSR956DNB','ENCSR859USB')}</p>
      ${details('A common set of peaks for comparison',`<p>Selection depends on depth and thresholds. First check pairing and batch, build a common feature set, and count fragments by biological sample. A replicate-aware test can assess association. Sorting alone cannot isolate a causal effect of GATA1. ${cite('atac','scda')}</p>`)}
      <h2>Other accessibility methods</h2>${methodLinks(list)}
    </article><aside>${part('ATAC-seq topics',lessonList('A'))}${lineList([caseLine(D.cases[1]),caseLine(D.cases[2]),labLine('X03')])}</aside></div>`;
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
