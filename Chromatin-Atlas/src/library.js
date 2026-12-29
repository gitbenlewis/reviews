const workflowKeys=['nfatacseq','nfchipseq','nfcutandrun','nfmethylseq','nfhic'];
const methodLinks = list=>lineList(list.map(a=>[methodRoute(a.id),a.name,a.measure]));
function methodPage(m) {
  if (!m) return missing();
  return `<nav class="trail" aria-label="Breadcrumb">${link('assays','Assay index')} / ${q(m.group)}</nav>`+
    heading(m.group,m.name,m.alias)+
    `<div class="layout"><article class="reading">
      <h2>What enters the analysis?</h2><p>${q(m.measure)} ${refs(m.sources)}</p>
      ${table(['Question','Evidence'],[['Unit',q(m.unit)],['Analysis',q(m.analysis)],['Scope',q(m.limit)]],m.name+' analysis guide')}
      ${callout('Check first',q(m.check))}
      ${m.survey?`<p>Survey cross-reference · “${q(m.survey)}” in Table 1. ${cite('t3')}</p>`:''}
      <div class="actions">${cta('assays/compare/'+m.id,'Compare with another method','outline')}${link('lesson/'+m.lesson,'Read the lesson →')}</div>
      ${readings(m.sources)}</article><aside>
      ${part('Related methods',methodLinks(assays.filter(r=>r.group===m.group&&r.id!==m.id)))}
      ${lineList([['files','Inspect a file'],['choose','Choose by question'],['methods','Scope and assumptions']])}</aside></div>`;
}

function assayPage(filter,first) {
  const selected=first&&assayIndex[first];
  return heading('Method reference','Assay index','Browse experimental methods, protocol variants and computational comparisons. Compare what each observes, which controls it needs and how to analyze it.',
    cta('choose','Start with a question','outline'))+
    pick([['assays','All entries'],['assays/structure','Genome structure'],['assays/compare','Compare two'],['files','File guide']],
      filter?'assays/'+filter:'assays','Method views')+
    (filter==='compare'?`<div class="filters"><label>First method<select id="left-method">${assayOptions(selected?.id||'atac-seq')}</select></label>
        <label>Second method<select id="right-method">${assayOptions(selected?.id==='dnase-seq'?'atac-seq':selected?
        (assays.find(a=>a.group===selected.group && a!==selected)?.id||'dnase-seq'):'dnase-seq')}</select></label></div>
        <div id="contrast" class="pair" aria-live="polite"></div>`:
    `<div class="filters"><label>Find an entry<input type="search" id="method-query" placeholder="e.g. Micro-C, NOMe or H3"></label>
       <label>Group<select id="method-group">${choices([['','All groups'],...uniq((filter?D.structure:assays).map(a=>a.group)).map(v=>[v,v])],'')}</select></label>
       ${action('Clear','clear-methods')}</div><p class="caption" id="method-count" aria-live="polite"></p><div id="method-list"></div>`);
}
function assayOptions(active) {
  return choices(assays.slice().sort((a,b)=>a.name.localeCompare(b.name,'en')).map(a=>[a.id,a.name]),active);
}
function bindAssay(filter) {
  if (filter==='compare') {
    const left=$('#left-method'),right=$('#right-method');
    function update() {
      $('#contrast').innerHTML=[left.value,right.value].map(k=>{
        const m=assayIndex[k];
        return `<article class="panel"><span class="eyebrow">${q(m.group)}</span><h2>${q(m.name)}</h2>
          <p>${q(m.alias)}</p>${table(['Compare','Details'],[['Observable',q(m.measure)],['Unit',q(m.unit)],
          ['Analysis',q(m.analysis)],['QC',q(m.check)],['Scope',q(m.limit)]],m.name+' details')}
          <p>${refs(m.sources)}</p>${link(methodRoute(k),'Open full entry →')}</article>`;
      }).join('');
    }
    left.onchange=right.onchange=update;update();
    return;
  }
  const term=$('#method-query'),group=$('#method-group');
  const list=filter?D.structure:assays;
  function update() {
    const matches=list.filter(a=>(!group.value||a.group===group.value)&&norm([a.name,a.alias,a.group,a.measure,a.unit,a.check,a.analysis].join(' ')).includes(norm(term.value)));
    $('#method-count').textContent=matches.length+' of '+list.length+' index entries. Protocols, related methods and computational views are labeled separately.';
    $('#method-list').innerHTML=uniq(matches.map(m=>m.group)).map(g=>
      `<section class="method-group"><h2>${q(g)}</h2><div class="grid3">${matches.filter(a=>a.group===g).map(m=>cardTitle(m.name,m.measure,methodRoute(m.id))).join('')}</div></section>`).join('')||'<p>No matching methods. Clear the group or try a shorter name.</p>';
  }
  $('[data-act="clear-methods"]').onclick=()=>{term.value='';group.value='';update();};
  wireFilter(main,'#method-query,#method-group',update);
}

function formatsPage(key) {
  const active=D.formats.find(r=>r.id===key)||D.formats[0];
  return heading('Data formats','Start from a file','Identify the object you have before choosing a calculation. This guide works locally without reading or uploading any of your files.')+
    `<div class="layout"><section>
      <label class="stack">Available input<select id="format">${choices(D.formats.map(v=>[v.id,v.name]),active.id)}</select></label>
      <h2>${q(active.name)}</h2>
      <p class="lead">${q(active.unit)} ${refs(active.sources)}</p>
      ${part('What you can assess',`<p>${q(active.can)}</p>`)}
      ${callout('Check what is missing',q(active.need))}
      ${lineList([lessonLine(active.lesson),labLine(lessonIndex[active.lesson].lab)])}
      ${readings(active.sources)}
    </section><aside>${part('Before comparing files',`<p>Match organism, assembly and contig sequence, annotation release, coordinate convention, sample and controls. Confirm the software release, exclusions, duplicate rules and whether the values are raw or transformed. ${cite('uc','fmt','std')}</p>`)}
    ${part('Workflow reading',`<p>Versioned nf-core guides for interpreting pipeline inputs and outputs. These workflows were not run to produce the atlas.</p>${workflowKeys.map(k=>`<p>${q(sourceIndex[k].title)} ${cite(k)}</p>`).join('')}`)}</aside></div>`;
}

function glossaryPage() {
  return heading('Quick reference','Glossary','Open a term’s lesson for the analysis context.')+
    `<label class="stack">Find a term<input id="term-query" type="search" placeholder="e.g. FRiP, alleles or dyad"></label><div id="definitions"></div>`;
}
function updateTerms() {
  const list=D.guide.terms.filter(v=>norm(v.name+' '+v.definition).includes(norm($('#term-query').value)));
  $('#definitions').innerHTML=list.length?table(['Term','Definition','Lesson'],list.map(v=>[q(v.name),q(v.definition),link('lesson/'+v.lesson,v.lesson)]),'Glossary'):'<p>No matching terms.</p>';
}

function methodsPage() {
  const atlasSources=D.sources.filter(s=>s.type==='Released file');
  return heading('About the evidence','Methods & scope','A human-first guide to the analysis of existing public data. The review is a dated inventory through 28 December 2026.')+
  `<article class="reading wide">
    <h2>Coverage and omissions</h2>
    ${table(['Area','Included','Limits'],[
      ['Accessibility','An ATAC-seq course plus cleavage, labeling, spatial and single-molecule designs. '+cite('ocr','ata'),'Peak calls cannot recreate the underlying fragment library. No individual raw reads are bundled.'],
      ['Histones',fmt(siteRows.length)+' labeled cells across '+Object.keys(proteins).length+' human variants, with named biochemical extensions. '+cite('chwb','hdb','hist'),'A source annotation need not be experimentally established. The extract supplies three histone-mark maps. Other maps and protein-specific contexts require independent checks.'],
      ['Methylation',D.chemistries.length+' ideal readout comparisons plus enrichment, array, native-read and single-cell methods. '+cite('joint','mchem'),'The two WGBS tracks contain integer percentages. Original modified-read counts cannot be inferred exactly.'],
      ['3D and spatial data',D.structure.length+' entries including all '+D.structure.filter(a=>a.survey).length+' rows of the starting 3D survey, related assays and computational views. '+cite('t3','t4','nuc'),'Aliases share entries. Some method families encompass multiple implementations. Limited regions cannot support whole-chromosome compartment calls.']
    ],'Coverage and limitations')}
    <p>Methods were organized by observable, selection and analysis unit using primary studies, reviews, ENCODE, 4DN and public documentation. Historical designs remain for comparison. Extensions do not imply exhaustive coverage of newly reported chemistry, every commercial workflow, or all organisms.</p>
    <h2>One window, separate experiments</h2>
    <p>All aligned tracks are from released human K562 records. The cell line has documented genomic alterations. We use the shared locus to illustrate measurement, without assuming that aliquots, passages or treatments match. Evidence in public studies elsewhere is labeled separately. ${cite('k562','glob','policy','cite')}</p>
    ${details('The '+atlasSources.length+' released file records',table(['File','Role','Experiment','Assembly','Analysis'],atlasSources.map(s=>{
      const f=D.files.files[s.id];return [s.id+cite(s.id),q(f.role),f.experiment+cite(f.experiment),q(f.assembly),q(f.analyses[0][0])];
    }),'Public file manifest'))}
    <h3>Intervals and signal</h3><p>Chromosome 11 coordinates use GRCh38, zero-based starts and excluded ends. Transcript extents use canonical Ensembl 116 records. We clip and merge overlapping intervals for base coverage while retaining source summits. Each 100 bp signal bin is a length-weighted mean of the bigWig spans, rounded to six decimals. ${cite('uc','ens','ensuse','fmt')}</p>
    <h3>Strand-specific calls</h3><p>Both bigBed extracts are restricted to reference CG. Context after calling can differ. We retain exact strand and coverage, display an unweighted site mean or an approximate read-weighted mean, and keep missing observations separate. ${refs(sampleNames)}</p>
    <h3>Contact matrices</h3><p>The 5 and 10 kb triangles were extracted independently from the same version 9 .hic file. Each sums to ${fmt(calc.matrix(5000).count)} contacts. The displayed observed/expected ratio uses a local diagonal mean. Only loops and domains derived from the same parent are overlaid. ${cite('ENCFF080DPJ','ENCFF134HIZ','ENCFF173VDJ')}</p>
    <h3>Illustration</h3><p>The original rendering uses the heavy-atom coordinates of nucleosome core particle 1KX5. Color separates DNA and histone chains. The structural model is illustrative and is independent of the K562 experiments. ${cite('pdb','ncp','pdbuse')}</p>
    ${histAudit()}
    <h2>Corrections and reproducibility</h2>
    <p>The methylation platform paper’s correction updates the EPIC turnaround value. We also link corrections to Capture-C, ArchR and the clipping paper. ${cite('err1','err2','archErr','clipErr')}</p>
    <p>Calculations in this reader use the bundled public tables. They illustrate selected comparisons and do not constitute a full sequencing reanalysis. We do not infer personal outcomes, prescribe universal quality thresholds or run external analysis jobs.</p>
    <div class="actions">${cta('downloads','Download the evidence')}${link('sources','Source records')}</div>
  </article>`;
}

function sourcesPage() {
  return heading('Evidence library','Sources','Look up a publication, ENCODE accession, correction or technical reference. The citation details are local. Following an external record requires a connection.')+
    `<div class="filters"><label>Find a source<input type="search" id="source-query" placeholder="Author, accession, DOI or topic"></label>
    <label>Type<select id="source-type">${choices([['','All sources'],...uniq(D.sources.map(v=>v.type)).map(v=>[v,v])],'')}</select></label></div>
    <p id="source-count" class="caption" aria-live="polite"></p><div id="source-index"></div>`;
}
function updateSources() {
  const query=norm($('#source-query').value), kind=$('#source-type').value;
  const entries=D.sources.filter(s=>(!kind || kind===s.type) && norm([s.id,s.number,s.by,s.title,s.locator,s.year,s.doi,s.pmid].join(' ')).includes(query));
  $('#source-count').textContent=entries.length+' of '+D.sources.length+' references';
  $('#source-index').innerHTML=entries.map(s=>`<article class="sourcerow">${cite(s.id)}
    <div><a href="#source-${s.number}">${q(s.title)}</a><small>${q([s.by,s.venue,s.year,s.type].filter(Boolean).join(' · '))}</small>
    ${s.related?`<span class="tag">Linked ${s.type==='Correction'?'paper':'correction'}</span>`:''}</div></article>`).join('');
}
