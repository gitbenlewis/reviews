const bases=['C','5mC','5hmC','5fC','5caC'];
function methylPage(tab) {
  const headingHtml=heading('Methylation','DNA methylation','Follow the chemistry from the original base to its sequencing readout. Compare two public WGBS files without treating a missing call as zero.')+
    pick([['methylation','Chemistry'],['methylation/compare','Compare K562 CpGs'],['methylation/labels','Other substrates'],['lessons/M','Methylation topics']],tab,'Methylation sections');
  if (tab==='methylation/compare') return headingHtml+cgPage();
  if (tab==='methylation/labels') return headingHtml+
    `<div class="grid2">${[
      ['Endogenous DNA','5mC and its oxidation products occur on cytosine. Native long reads can also support model-dependent calls. Validate rare mammalian adenine methylation against background and contamination.','M06',['mchem','art']],
      ['Introduced methyl labels','NOMe-seq labels accessible GpC sites. Fiber-seq can record exposed adenines. DiMeLo-seq targets labeling near a selected protein. Preserve label origin and ambiguous sequence contexts.','A12',['nome','fiber0','dime']],
      ['Protein methylation','H3K27me3 describes trimethylated lysine 27 on histone H3. Sequencing can locate enriched chromatin fragments but the modified substrate is a protein.','H02',['chwb','eHI']],
      ['RNA methylation','An RNA m⁶A assay asks about adenosine in RNA. Evaluate transcript abundance, antibody specificity or conversion bias and the unit of localization.','I02',['rnachem']]
    ].map(([a,b,l,s])=>part(a,`<p>${b} ${refs(s)}</p>${link('lesson/'+l,'Related topic →')}`)).join('')}</div>`;
  return headingHtml+`<section class="panel">
    <div class="section-head"><div><span class="eyebrow">Cytosine-bearing strand</span><h2>Indistinguishable bases after conversion</h2></div>
      <label>Original base<select id="base">${choices(bases.map((v,i)=>[i,v]),2)}</select></label></div>
    <p>Follow a column down the table. Each letter is the expected sequencing readout under ideal conversion. Highlighted cells show the selected starting base. Rare derivatives may contribute to channels usually interpreted as 5mC or 5hmC.</p>
    <div id="chem"></div>
    <div class="filters"><label>Compare assay<select id="method-a">${choices(D.chemistries.map((c,i)=>[i,c.id]),0)}</select></label>
    <label>With<select id="method-b">${choices(D.chemistries.map((c,i)=>[i,c.id]),3)}</select></label>
    ${action('Reset comparison','reset-chem')}</div>
    <div id="chem-readout" aria-live="polite"></div>
    <p class="caption">C · cytosine. 5mC · methyl. 5hmC · hydroxymethyl. 5fC · formyl. 5caC · carboxyl. A complementary read must first be put on the analytical strand. These ideal responses are not measured efficiencies. ${cite('mchem','joint','em')}</p>
    </section>
    <div class="pair">${part('From individual sites to regions',`<p>Match the callable sites before pooling. Compare positions, promoter or enhancer intervals, CpG islands and flanking shores, gene bodies or broad domains under a stated selection rule. Keep coverage and biological replication visible. ${cite('dmr','wg','pmd')}</p>${cta('methylation/compare','Compare matched CpGs')}`)}
    ${part('Beyond chemical conversion',`<p>Choose long reads for molecule-level phasing, capture for regional enrichment, arrays for selected probes or mass spectrometry for overall abundance. The unit changes with the assay. ${cite('phase','meth','epic','mchem')}</p>${link('cases/chemistry','Platform comparison →')}`)}</div>
    ${details('Browse DNA and RNA measurement methods',methodLinks(D.assays.filter(a=>a.group.includes('methylation')||a.group.startsWith('Methylation'))))}
    ${details('DNA methylation topics',lessonList('M'))}`;
}

function bindChemistry() {
  const a=$('#method-a'), b=$('#method-b'), t=$('#base');
  function update() {
    const k=+t.value, methods=D.chemistries;
    $('#chem').innerHTML=table(['Assay',...bases,'Primary interpretation'],methods.map((c,i)=>[
      `<button type="button" data-chem="${i}" aria-pressed="${i===+a.value}">${q(c.id)}</button>`,
      ...c.states.map((s,j)=>`<span class="chem ${j===k?'selected':''}">${s}</span>`),q(c.channel)+refs(c.sources)]),
      'Expected C and T calls on the cytosine-bearing strand');
    for (const el of $$('[data-chem]')) el.onclick=()=>{a.value=el.dataset.chem;update();$('[data-chem="'+a.value+'"]').focus({preventScroll:true});};
    const one=methods[+a.value], two=methods[+b.value];
    const others=bases.filter((s,j)=>j!==k && one.states[j]===one.states[k] && two.states[j]===two.states[k]);
    $('#chem-readout').innerHTML=callout('Interpretation',`For <strong>${bases[k]}</strong>, ${q(one.id)} reads <b>${one.states[k]}</b> and ${q(two.id)} reads <b>${two.states[k]}</b>. ${others.length?'The same pattern is expected for '+others.join(', ')+'.':'The other four states have different paired patterns in this ideal table.'} Separate aliquots estimate population fractions. A paired pattern here does not identify the original base on an individual molecule.`)+
      `<div class="pair">${uniq([one,two]).map(c=>`<div><h3>${q(c.id)} · ${q(c.name)}</h3><p>${q(c.control)} ${refs(c.sources)}</p></div>`).join('')}</div>`;
  }
  a.onchange=b.onchange=t.onchange=update;
  $('[data-act="reset-chem"]').onclick=()=>{a.value='0';b.value='3';t.value='2';update();};
  update();
}

function cgPage() {
  return `<section class="panel">
    <div class="section-head"><div><span class="eyebrow">K562 · GRCh38 · chr11:5,230,001–5,310,000</span><h2>Keep the same sites in view</h2></div>
    ${action('Reset filters','reset-cg')}</div>
    <p>File A is replicate 1 (${sampleNames[0]}) and file B is replicate 2 (${sampleNames[1]}). Each key is chromosome, zero-based start and strand. Complementary cytosines stay separate. ${refs(sampleNames)} ${cite('ENCSR765JPC')}</p>
    <div class="filters" id="cg-tools">
      <label>Minimum reads in each file<input type="number" min="1" max="99999" step="1" value="1" id="depth" required></label>
      <label>Strand<select id="strand"><option value="both">Both, separate</option><option>+</option><option>−</option></select></label>
      <label>Context<select id="context"><option value="ref">Reference CG</option><option value="both">Also called CG in each</option></select></label>
      <label>Regional summary<select id="weight"><option value="site">Equal site weights</option><option value="weighted">Weight by coverage</option></select></label>
    </div>
    <div class="presets"><span>Minimum coverage</span>${[1,5,10].map(i=>action(i+'×','depth',i)).join('')}</div>
    <div id="cg-summary" aria-live="polite"></div>
    <div class="scroll landscape" tabindex="0" role="region" aria-label="Strand-specific WGBS profiles"><div id="cg-profile"></div></div>
    <p class="caption">Each plotted point is an observed percentage on shared support. Circle · plus strand. Triangle · minus strand. Ticks along the lower margin mark entries missing from a source file. No line fills the gaps.</p>
    <div id="cg-change"></div>
    </section><section class="panel">
    <div class="section-head"><h2>Inspect the calls</h2>${action('Download filtered CSV ↓','save-cg')}</div>
    <div class="filters"><label>Rows to show<select id="show-cg"><option value="common">Pass in both files</option><option value="all">All selected-strand keys</option><option value="missing">Absent from one file</option><option value="excluded">Excluded by filters</option></select></label>
    <label>Find BED start<input type="search" inputmode="numeric" placeholder="Enter or paste a position" id="cg-find"></label></div>
    <div id="cg-rows"></div><div class="pager">${action('← Previous','cg-prev')}<span id="cg-current"></span>${action('Next →','cg-next')}</div>
    <p class="caption">“Missing” means no reference-CG record for that key. “Filtered” means a record exists but fails your rule. A 0% entry still has coverage. The table and CSV retain the reported percent, strand and called context.</p>
    </section>${lineList([labLine('X11'),labLine('X12'),labLine('X13')])}`;
}

function bindCg() {
  const depth=$('#depth'), strand=$('#strand'), context=$('#context'), weight=$('#weight');
  const mode=$('#show-cg'), query=$('#cg-find');
  let result,rows,page=0;
  const pageSize=12;
  const head=['Chromosome','Start · BED','Strand','A reads','A %','A context','A status','B reads','B %','B context','B status'];
  const values=r=>['chr11',r.x,r.strand,...r.calls.flatMap((c,i)=>[c?.[3],c?.[4],c?.[6],c?r.pass[i]?'Pass':'Filtered':'Missing'])];
  function drawTable() {
    const idx=page*pageSize;
    $('#cg-rows').innerHTML=rows.length?table(head,rows.slice(idx,idx+pageSize).map(r=>values(r).map(v=>q(v??'—'))),'WGBS original calls and eligibility'):'<p>No rows match this view.</p>';
    $('#cg-current').textContent=rows.length?`${idx+1}–${Math.min(idx+pageSize,rows.length)} of ${fmt(rows.length)}`:'No rows';
    $('[data-act="cg-prev"]').disabled=page===0;
    $('[data-act="cg-next"]').disabled=idx+pageSize>=rows.length;
    $('[data-act="save-cg"]').disabled=!rows.length;
  }
  function filterRows() {
    const needle=query.value.replaceAll(',','').trim();
    rows=result.all.filter(r=>String(r.x).includes(needle) &&
      (mode.value==='common'?r.pass.every(Boolean):mode.value==='missing'?r.calls.includes(null):
       mode.value==='excluded'?r.calls.every(Boolean)&&!r.pass.every(Boolean):true));
    page=0;
    drawTable();
  }
  function update() {
    if (!depth.validity.valid) {
      result={all:[]};
      $('#cg-summary').textContent='Enter a whole number from 1 to 99,999 reads to calculate coverage.';
      $('#cg-profile').replaceChildren();
      $('#cg-change').replaceChildren();
      filterRows();
      return;
    }
    const key=weight.value;
    result=calc.joinCpGs(+depth.value,strand.value==='−'?'-':strand.value,context.value==='both');
    const n=result.common.length;
    const label=i=>n?fmt(result.averages[i][key],2)+'%':'—';
    $('#cg-summary').innerHTML=stats([['A · passing',fmt(result.counts[0])],['B · passing',fmt(result.counts[1])],
      ['Either file',fmt(result.union)],['Both files',fmt(n)],['A · mean',label(0)],['B · mean',label(1)]]);
    const x=v=>95+810*(v-region.start)/(region.end-region.start);
    let content='';
    for (const i of [0,1]) {
      const base=104+i*115;
      content+=`<text x="4" y="${base-41}" class="label">File ${i?'B':'A'}</text>`;
      for (const pc of [0,50,100]) content+=`<text class="sub" x="87" text-anchor="end" y="${base-pc*.82+4}">${pc}%</text><path d="M95 ${base-pc*.82}h810" stroke="#e6e7e5"/>`;
      let plus='',minus='',missing='';
      for (const r of result.all) {
        const left=x(r.x).toFixed(2);
        if (!r.calls[i]) missing+=`M${left} ${base+5}v6`;
        if (!r.pass.every(Boolean)) continue;
        const y=(base-r.calls[i][4]*.82).toFixed(2);
        if (r.strand==='+') plus+=`M${left} ${y}h.1`;
        else minus+=`M${left} ${y}l-2 3.6h4z`;
      }
      content+=`<path d="${plus}" stroke="#16776b" opacity=".72" stroke-width="4" stroke-linecap="round"/>
        <path d="${minus}" fill="#ac4e21" opacity=".8"/><path d="${missing}" stroke="#354754" stroke-width="1.5"/>`;
    }
    content+='<text x="95" y="254">5,230,000</text><text x="500" y="254" text-anchor="middle">GRCh38 · chr11 · BED start</text><text x="905" y="254" text-anchor="end">5,310,000</text>';
    $('#cg-profile').innerHTML=n?svg(922,263,content,'Observed WGBS percentages on '+n+' matched keys. Table below.','tracks'):'<p>No shared keys meet these conditions. No mean can be calculated.</p>';
    $('#cg-change').innerHTML=callout('Interpretation',`${fmt(n)} of ${fmt(scores.X11[2])} initially shared reference-CG keys remain after applying strand, context and coverage choices. ${key==='weighted'?'The weighted mean divides the sum of percentage times coverage by total coverage separately in each file. Integer percentages only approximate a pooled read fraction.':'The site mean gives each retained key equal weight, regardless of read coverage.'} ${n?'The two denominators in reads are '+fmt(result.averages[0].coverage)+' and '+fmt(result.averages[1].coverage)+'.':'The dash indicates missing support.'}`);
    filterRows();
  }
  for (const el of $$('[data-act="depth"]')) el.onclick=()=>{depth.value=el.dataset.key;update();};
  $('[data-act="cg-prev"]').onclick=()=>{page--;drawTable();};
  $('[data-act="cg-next"]').onclick=()=>{page++;drawTable();};
  $('[data-act="save-cg"]').onclick=()=>downloadCsv('K562-CpG-comparison.csv',head,rows.map(values));
  $('[data-act="reset-cg"]').onclick=()=>{
    for (const sel of [strand,context,weight,mode]) sel.selectedIndex=0;
    depth.value='1'; query.value=''; update();
  };
  query.oninput=mode.onchange=filterRows;
  depth.oninput=update;
  wireFilter(main,'#cg-tools select',update);
}
