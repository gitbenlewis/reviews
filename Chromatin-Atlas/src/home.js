function illustration(key) {
  const icons={
    atac:'<path d="M4 38h6l2-10 3 8 2-25 3 27h4l3-15 2 10 2-26 3 31h3l2-10 2 10h4"/><path opacity=".4" d="M5 43h39"/>',
    hist:'<path d="M4 25c1-8 8-11 15-6s3 18-5 17C3 35 7 21 19 24s10 14 19 10c8-4 4-17-4-16-9 1-9 14 0 16 6 1 10-2 11-6M12 17l-1-6m20 6 3-8m4 10 4-5"/><circle cx="10" cy="9" r="2"/><circle cx="35" cy="7" r="2"/>',
    meth:'<path d="M4 20h40M4 33h40M10 20v13m8-13v13m12-13v13m8-13v13M18 20v-7m12 7v-5M6 38h10m14 0h12"/><circle cx="18" cy="9" r="4" fill="currentColor"/><circle cx="30" cy="11" r="4"/>',
    hic:Array.from({length:6},(_,i)=>Array.from({length:i+1},(_,j)=>`<rect x="${5+6.7*j}" y="${5+6.7*i}" width="5.2" height="5.2" fill="currentColor" opacity="${i===j?1:(i+j)%3?.4:.72}" stroke="none"/>`).join('')).join('')+'<path d="M23 10h16v15" opacity=".55"/>',
    genes:'<path d="M8 42C5 25 39 28 38 6M8 6c-1 21 32 19 30 36M11 13h24M14 19h17M14 29h17M10 35h25"/>',
    mix:'<path d="m5 14 19-9 19 9-19 9zM5 23l19 9 19-9M5 32l19 9 19-9"/>'
  };
  return `<svg class="articon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;
}

function home() {
  return `<section class="hero">
    <div class="wrap hero-inner">
      <div class="hero-copy">
        <div class="eyebrow"><span class="dash"></span> K562 · Human β-globin region</div>
        <h1>Chromatin &amp;<br><em>epigenomics</em></h1>
        <p>Two ATAC-seq intervals overlap the HBG1 transcript. Only one peak summit falls inside it. The other lies 102 bases upstream, even though its interval crosses the start of the gene.</p>
        <div class="actions">${cta('locus/HBG1','Inspect HBG1','mint')}${cta('choose','Choose an assay','bare')}</div>
      </div>
      <figure class="hbg-example">
        ${boundaryPlot()}
        <figcaption>GRCh38 · chr11 · one-based coordinates. The orange marks show summits. <a href="${q(sourceIndex[atac.id].url)}">${atac.id}</a> ${cite(atac.id,atac.signal,'ens')}</figcaption>
      </figure>
    </div>
  </section>
  <div class="portal"><nav class="wrap tracks-nav" aria-label="Explore four sections">
    ${groups.slice(1,5).map(g=>`<a class="g${g.id}" href="#${g.path}">${illustration(g.icon)}
      <div><span>${q(g.name)}</span><small>${({A:'ATAC-seq & more',H:'Residue explorer',M:'CpG comparison',D:'Hi-C contact maps'})[g.id]}</small></div>${arrow}</a>`).join('')}
  </nav></div>
  <div class="wrap body homebody">
    <section><div class="section-head"><div><span class="eyebrow">K562 · β-globin region</span>
      <h2>One locus, five signals</h2></div>${cta('locus','Inspect all layers','outline')}</div>
      <div class="startplot panel"><div class="plotbar"><b>GRCh38</b> chr11:5,230,001–5,310,000 <span>80 kb</span></div>
      ${miniTracks()}
      <p class="caption">Fold change over control · 100 bp means · independent scales. Each row is a separate public file. ${refs(D.locus.tracks.map(t=>t.signal))}</p>
      </div>
    </section>
    <section class="packaging">
      <div><h2>DNA around a histone core</h2>
        <p>DNA winds around histones in a nucleosome. The ATAC-seq profile above shows the average accessibility signal in each 100 bp bin. It cannot place individual nucleosomes. These peak files lack fragment lengths and insertion coordinates.</p>
        <p>${link('accessibility/atac','ATAC-seq evidence')} · ${link('histones','Histone residues')} ${cite('pdb','eAT')}</p>
      </div>
      <figure class="specimen">
        <div class="rings" aria-hidden="true"></div>
        <img src="data:image/webp;base64,${assets.molecule.content}" alt="Space-filling model of DNA, in warm colors, wrapped around a histone core in teal and blue. Colors are illustrative.">
        <svg class="leaders" viewBox="0 0 520 390" aria-hidden="true">
          <path d="M201 176 110 86H35"/><circle cx="201" cy="176" r="3.8"/><text x="35" y="76">DNA</text>
          <path d="m307 221 71 83h110"/><circle cx="307" cy="221" r="3.8"/><text x="413" y="294">Histones</text>
        </svg>
        <figcaption>Nucleosome · PDB 1KX5 ${cite('pdb')}</figcaption>
      </figure>
    </section>
    <section class="startpaths"><div class="section-head"><h2>Methods and evidence</h2></div>
      <div class="grid3">
      ${cardTitle('File formats','Peak tables, bigWig tracks and contact matrices record different quantities.','files')}
      ${cardTitle('Chromatin biology','Accessibility, histone marks, methylation, chromosome structure and gene regulation.','lessons')}
      ${cardTitle('Case studies','Public data and reproducible calculations from individual residues to chromosome contacts.','practice')}
      </div>
    </section>
    <div class="bottomline"><span>Public data only · No uploads or tracking</span>${link('methods','How this atlas was made →')}</div>
  </div>`;
}

function choosePage(index) {
  const list=D.guide.chooser, active=list[index] || list[0];
  const a=[active.first,active.second].map(k=>assayIndex[k]);
  return heading('Study design','Choose an assay','The most informative comparison depends on the molecular feature and the scale of the sample.')+
    `<div class="layout"><div><label class="stack">Measurement goal<select id="choose-question">${choices(list.map((v,i)=>[i,v.topic]),list.indexOf(active))}</select></label>
    <h2>${q(active.topic)}</h2><p class="lead">${q(active.decision)}</p>
    <div class="pair">${a.map(v=>`<section class="panel"><span class="eyebrow">${q(v.unit)}</span><h3>${q(v.name)}</h3>
    <p>${q(v.measure)} ${refs(v.sources)}</p><p>${q(v.check)}</p>${link(methodRoute(v.id),'View assay →')}</section>`).join('')}</div>
    ${callout('Before interpreting the result',q(active.control))}
    ${lineList([lessonLine(active.lesson)])}</div><aside>
    ${part('Choose the scale',`<label class="stack">Sample or resolution<select id="scale">${choices([['bulk','Population'],['cells','Cell types'],['molecules','Individual molecules'],['tissue','Tissue positions']],'bulk')}</select></label><div id="scale-note" aria-live="polite"></div>`)}
    ${lineList([['files','Start from a file'],['assays','Compare all methods'],['glossary','Understand a term']])}</aside></div>`;
}

function bindChoose() {
  $('#choose-question').onchange=e=>location.hash='choose/'+e.target.value;
  const scale=$('#scale');
  function update() {
    const cases={
      bulk:['Match source material, controls and biological replicate IDs. A change in the cell mixture can change a bulk profile.','I05'],
      cells:['Keep the sample ID for each cell or nucleus. Check doublets, depth and cell type support before aggregating by sample.','A11'],
      molecules:['Choose a read, linked complex or chromatin fragment spanning the relevant features. Inspect the callable length and linkage errors.','D13'],
      tissue:['Use a spatial assay or registered imaging when position matters. Estimate how many cells contribute per spot.','I04']
    };
    const [body,id]=cases[scale.value];
    $('#scale-note').innerHTML=`<p>${q(body)}</p>${link('lesson/'+id,lessonIndex[id].title+' →')}`;
  }
  scale.onchange=update;
  update();
}

function downloadsPage() {
  return heading('Offline materials','Downloads','Each file is embedded here. You can save it without a network connection.')+
    `<div class="grid3">${[['pdf','Reference guide','Topics, cases and worked calculations with a source index.'],
      ['evidence','Evidence tables','Public genomic extracts, QC and file provenance, histone records, the method index and data dictionary.'],
      ['examples','Worked calculations','All 20 calculations in Python, R, Rust and Python + Rust with matching input tables.']].map(([k,t,b])=>
      `<section class="panel download"><span class="eyebrow">${k==='pdf'?'PDF':'ZIP'} · ${fmt(assets[k].bytes/1024)} KB</span>
      <h2>${q(t)}</h2><p>${q(b)}</p>${action('Download '+(k==='pdf'?'PDF':'ZIP')+' ↓','download',k,'class="btn primary"')}<small>${q(assets[k].name)}</small></section>`).join('')}</div>
      <section class="panel prose"><h2>Reproduce a calculation</h2><p>Extract the examples ZIP. After setup in the README, run any command below to reproduce the strand-specific CpG comparison. Omit X11 to run all calculations.</p>
      <pre><code>python3 analyze.py X11
Rscript --vanilla analyze.R X11
cargo run --locked --manifest-path rust/Cargo.toml -- X11
python3 -B python_rust.py X11</code></pre><p>The Python example requires Python 3.10 or newer. Output order and units are in the included results table. The data use one reference window or public study summaries. No raw sequencing files are required.</p>
      ${link('lab/X11','Open the CpG calculation →')}</section>`;
}
