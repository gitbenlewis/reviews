const proteins=D.sites.proteins;
const primers=D.histones.primers;
const siteRows=D.sites.rows.map(([acc,res,seq,n,label,codes,level,cell])=>{
  const p=proteins[acc];
  const suffix=D.histones.aliases[label] || label;
  const position=res+n, mark=p.family+position+suffix;
  const prefix=acc==='P16104'?'H2A.X':p.name.replace(/^.*[Hh]istone\s+/,'');
  const short=prefix+position+suffix;
  const search=norm([mark,short,p.family+position,acc,p.entry,p.gene,p.name,position+label,
    D.sites.labels[label],label,level,acc==='P16104'&&n===139&&label==='ph'?'γH2AX gamma H2AX':''].join(' '));
  return {acc,res,seq,n,label,codes,level,cell,position,mark,short,search,protein:p};
});
const evidenceNames=D.histones.levels;
function primer(m) {
  if (!m) return '';
  const target=siteRows.find(r=>r.acc===m.protein && r.n===m.site && r.label===m.label);
  const track=region.tracks.find(t=>t.title===m.name);
  return `<div class="primer">
    <div><span class="eyebrow">${q(m.meaning)}</span><h2>${q(m.name)}</h2>
    <p>${q(m.note)} ${refs(m.sources)}</p>
    <p class="caption">${track?link('locus','K562 genomic track · '+track.id+' →'):'No corresponding genomic track in this extract. The protein-level evidence is separate.'}</p></div>
    <div class="notation"><div><strong>${q(target.protein.name.replace(/^Histone /,''))}</strong><span>${m.protein}</span></div>
      <div><strong>${m.residue}${m.site}</strong><span>Site</span></div>
      <div><strong>${m.residue}${target.seq}</strong><span>Sequence</span></div>
      <div><strong>${q(D.histones.aliases[m.label]||m.label)}</strong><span>State</span></div></div>
    </div>`;
}
const histoneTabs = active => pick([['histones','Residues'],['histones/labels','Chemical labels'],
  ['histones/counts','Counting rules'],['lessons/H','Lessons']],active,'Histone views');
const labelRoute = (label,family='') => 'histones/label/'+encodeURIComponent(label)+(family?'/'+family:'');

function chemicalIndex() {
  const families=Object.keys(D.histones.paperByFamily.rows);
  const rows=Object.entries(D.sites.labels).map(([label,name])=>{
    const hits=siteRows.filter(v=>v.label===label);
    const counts=families.map(f=>hits.filter(v=>v.protein.family===f).length);
    return [link(labelRoute(label),label),q(name.replaceAll('*','')),
      ...counts.map((n,i)=>`<small aria-hidden="true">${families[i]}</small>`+
        (n?`<a href="#${labelRoute(label,families[i])}" aria-label="${fmt(n)} ${families[i]} cells · ${q(label)}">${fmt(n)}</a>`:'0')),
      '<small aria-hidden="true">All</small>'+fmt(hits.length)];
  });
  return heading('Histone inventory','Chemical labels by family',
    'Compare labels in the public human histone workbook. Select a label for all variants or choose a family count to open those cells.')+
    histoneTabs('histones/labels')+
    `<section class="panel">
      <h2>${rows.length} workbook labels</h2>
      <p>Counts include direct evidence and inferences. They show what has been cataloged. A zero means there is no labeled cell in that family in this version. Compare the evidence classes before drawing a biological conclusion. ${cite('chhm','chwb','manual')}</p>
      ${table(['Source label','Meaning',...families,'All'],rows,'Labeled workbook cells by chemical state and histone family','labels-grid')}
      <p class="caption">The workbook distinguishes methylation states, uncertain identities and two UV crosslinks. Several labels can describe one modification type. ${link('histones/counts','See how overlaps affect the count →')}</p>
      </section>`+extensions();
}

function extensions() {
  return `<section class="panel"><h2>Related chemistry and structural changes</h2>
      <p>These notes include literature beyond the workbook, plus adjacent processes. Species, assay and chemical specificity matter.</p>
      ${table(['Topic','Context','What the evidence adds'],D.histones.extensions.map(r=>[q(r.name),q(r.context),q(r.note)+refs(r.sources)]),'Literature additions and context')}
    </section>`;
}

function histonePage(name) {
  const m=primers.find(v=>norm(v.name)===norm(name||'H3K27ac'));
  return heading('Histones & occupancy','Histone modifications',
    'Look up human histone variants and chemical states. Compare a conventional site with its position in the source sequence, then inspect the evidence behind each label.')+histoneTabs('histones')+
    `<section class="panel">
      <div class="section-head"><label class="stack">Worked example<select id="primer">${choices([['','Choose a mark'],...primers.map(r=>[r.name,r.name+' · '+r.meaning])],m?.name||'')}</select></label>
        ${link('lessons/H','Histone marks and occupancy →')}</div>
      ${primer(m)}
    </section>
    <section class="panel" id="catalog">
      <div class="section-head"><div><span class="eyebrow">CHHM · Human histones</span><h2>Residue explorer</h2></div>
        ${action('Show all records','clear-sites')}</div>
      <div class="filters">
        <label>Family<select id="family">${choices([['','All families'],...['H1','H2A','H2B','H3','H4'].map(f=>[f,f])],'')}</select></label>
        <label>Protein<select id="protein"></select></label>
        <label>Find a mark, site or gene<input type="search" id="site-term" placeholder="e.g. H4K20, R17 or P68431" autocomplete="off"></label>
        <label>Chemical label<select id="chemical">${choices([['','All labels'],...Object.entries(D.sites.labels).map(([k,v])=>[k,k+' · '+v.replaceAll('*','')])],'')}</select></label>
        <label>Support<select id="support">${choices([['','All evidence'],...Object.entries(evidenceNames).map(([k,v])=>[k,'CL'+k+' · '+v])],'')}</select></label>
      </div>
      <div id="sequence"></div>
      <div class="section-head"><h3 id="site-count" aria-live="polite"></h3>${action('Save matching rows ↓','save-sites')}</div>
      <div id="site-matches"></div>
      <div class="pager">${action('← Previous','sites-prev')}<span id="page-n"></span>${action('Next →','sites-next')}</div>
      <div id="site-selection" aria-live="polite"></div>
      <p class="caption">One row per labeled workbook cell. CL describes evidence in the curation. Select a position to inspect its exact coordinate, source codes and support. ${cite('chwb','manual')}</p>
      ${details('How to read codes, sequence positions and uncertain states',`<p>Site Location No. is the source site label. AA Residue No. indexes the protein sequence including the initiating methionine. A site value of 0 here marks that initiating position. Sequence versions refer to the cited workbook snapshot. An accession’s current sequence can change.</p>
        <p>“meX” leaves the methyl state unresolved. “sym/asym me2” does not specify arginine symmetry. A row can list several source symbols. They do not guarantee independent experiments. Individual records do not establish a sample, reader, writer, eraser, validated antibody or genomic location unless separately cited.</p>
        ${table(['Symbol','Meaning'],Object.entries(D.histones.symbols).map(([k,v])=>[q(k),q(v)]),'Workbook source symbols')}`)}
    </section>
    ${histAudit()}
    ${extensions()}
    ${details('Compare protein and histone assays',methodLinks(D.assays.filter(a=>a.group.startsWith('Occupancy')||a.id==='histone-proteomics')))}
    ${details('Histones and occupancy',lessonList('H'))}
    <div class="actions">${cta('cases/marks','Two numbers for H3 lysine 4')}${cta('lab/X07','Histone workbook totals','outline')}</div>`;
}

function histAudit() {
  const published=Object.fromEntries(D.reported.filter(r=>r.lab==='X07').map(r=>[r.key,r.value]));
  const codes={'3':'ltp','2':'htp','1a':'isd','1b':'iss'};
  return `<section class="panel"><h2>Counting annotated sites</h2>
    <p>Ma and colleagues report 31 modification types and two UV-induced crosslink types across 64 human histone variants. The workbook uses ${Object.keys(D.sites.labels).length} labels, including state-specific and ambiguous forms. ${cite('chhm','chwb')}</p>
    ${table(['Evidence class','Article entries','Workbook cells'],[...Object.entries(evidenceNames).map(([key,v])=>['CL'+key+' · '+q(v),fmt(published[codes[key]]),fmt(siteRows.filter(x=>x.level===key).length)]),
      ['Total',fmt(scores.X07[2]),fmt(siteRows.length)]],'Evidence reconciliation')}
    <p>Across ${fmt(calc.unique(siteRows.map(r=>r.acc+':'+r.seq)))} distinct variant positions, one residue can have multiple chemical labels. A comparison flags ${fmt(scores.X07[5])} ambiguous methyl labels that also have more specific records among retrieved annotations. Omitting all the broad labels reproduces family totals but misses seven confidence-class counts. The choice of which label to keep matters at 16 positions.</p>
    ${cta('histones/counts','Inspect the counting rules','outline')}
    <p class="caption">Adapted from Ma, Ding, Xu and Poon (2024), CHHM, under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. We transcribed labels, source symbols and positions, decoded cell styles and added search aliases. Original evidence is retained. ${cite('manual','chwb')}</p>
    <p>For protein nomenclature, comparative catalogs and enzyme context see HistoneDB, HISTome2 and the earlier catalog. ${cite('hdb','hist','hc')}</p></section>`;
}


function countingPage() {
  const paper=D.histones.paperByFamily;
  const total=calc.total, count=calc.overlapsByLabel;
  const families=Object.keys(paper.rows);
  const summary=families.map(f=>{
    const all=siteRows.filter(r=>r.protein.family===f);
    const flags=count.filter(x=>proteins[x.row[0]].family===f);
    return [f, fmt(calc.unique(all.map(r=>r.acc))),fmt(calc.unique(all.map(r=>r.acc+':'+r.seq))),
      fmt(all.length),fmt(flags.length),fmt(all.length-flags.length),fmt(total(paper.rows[f]))];
  });
  const changes=count.filter(x=>x.alternative!==x.row);
  const evidence=paper.classes.map((k,i)=>{
    const all=siteRows.filter(r=>r.level===k).length;
    const flagged=count.filter(x=>x.row[6]===k).length;
    const reported=total(Object.values(paper.rows).map(r=>r[i]));
    const alternative=all-count.filter(x=>x.alternative[6]===k).length;
    return ['CL'+k,fmt(all),fmt(all-flagged),fmt(alternative),fmt(reported)];
  });
  const label=v=>q(v[4])+' · CL'+v[6]+' · '+q(v[7]);
  return heading('Histone inventory','Variants, residues and chemical labels',
    'A variant, a residue on that variant and a chemical label are three different counting units.',
    cta('histones','Explore residues','outline'))+
    histoneTabs('histones/counts')+stats([['Human variants',fmt(Object.keys(proteins).length)],['Variant positions',fmt(calc.unique(siteRows.map(x=>x.acc+':'+x.seq)))],
      ['Labeled cells',fmt(siteRows.length)],['Paper entries',fmt(scores.X07[2])]])+
    `<section class="panel"><h2>Overlapping records and chemical specificity</h2>
    <p>Ma and colleagues report nonredundant entries in Table 2. We counted every labeled workbook cell, including uncertain chemical states. Each cell has its own accession, sequence position and label. ${cite('chhm','chwb','manual')}</p>
    <p>For a sensitivity check, consider only retrieved records (CL3, CL2 and CL1a) when identifying overlaps. At the same accession and sequence position, flag a broad label once if any of the following labels also occurs.</p>
    ${table(['Broad label','More specific label at the same position'],[
      ['meX (K)','me (K), me2 or me3'],['meX (R)','Nω-me, sym/asym me2, sym me2 or asym me2'],
      ['sym/asym me2','sym me2 or asym me2']],'Methylation labels being compared')}
    <p>CL1b marks additional inferences made by the authors. These stay in both counts and never trigger a flag. Each comparison leaves the underlying workbook and downloads intact.</p>
    ${table(['Family','Proteins','Positions','Cells','Flagged','After subtraction','Article'],summary,'Family reconciliation')}
    ${callout('Agreement across histone families',`Omitting each broad label gives ${fmt(scores.X07[6])} entries. That matches every family total in Table 2, yet leaves 15 fewer CL3 entries, one fewer CL2 entry and 16 more CL1a entries.`)}
    <h2>Evidence strength and chemical specificity</h2>
    <p>At ${changes.length} positions the broad label has stronger evidence than every narrower label. Each has one narrower label supported only by database inference (CL1a). In a second count, keep the broad observation at these positions and omit that inference instead.</p>
    ${table(['Class','All cells','Specificity first','Retain stronger evidence','Table 2'],evidence,'Two ways to count overlapping methylation labels')}
    <p>The second count matches all 20 family and confidence-class combinations. We tested this rule after seeing the discrepancy. The published method assigns each residue its highest observed evidence level but does not specify how to count overlapping chemical labels. ${cite('chhm','manual')}</p>
    <p>For ${link('histones/P33778.K46','P33778 K46')}, workbook cell AJ345 supports methylation (CL3), AJ346 infers monomethylation (CL1a) and AJ347 supports dimethylation (CL2). Both counts keep AJ347. Omitting AJ346 in place of AJ345 preserves evidence for methylation without establishing monomethylation. ${cite('chwb')}</p>
    <div class="actions">${cta('lab/X07','Reproduce the calculation')}${link('downloads','Download the source tables')}</div></section>
    <section class="panel"><h2>Inspect the overlapping records</h2>
    <p>The first count omits the broad label. Where the second count differs, the last column identifies the omitted inference. Each position links to the full set of labels. ${cite('chwb')}</p>
    ${families.map(f=>{
      const matches=count.filter(v=>proteins[v.row[0]].family===f);
      return details('#'+f+' · '+matches.length+' overlaps',table(['Protein and site','Broad label','Related labels'],
        matches.map(({row,related,alternative})=>[link('histones/'+row[0]+'.'+row[1]+row[3],row[0]+' '+row[1]+row[3]),label(row),
          related.map(r=>label(r)+(r===alternative?' · omitted in second count':'')).join('<br>')]),'Overlaps in '+f));
    }).join('')}
    </section>`;
}

function bindHistones(name, label, selectedFamily) {
  const p=$('#protein'), family=$('#family'), term=$('#site-term'), state=$('#chemical'), level=$('#support');
  const rowsPerPage=12;
  let matches=[],page=0;
  const m=primers.find(v=>norm(v.name)===norm(name||'H3K27ac'));
  $('#primer').onchange=e=>{
    if (!e.target.value) return;
    const target='histones/'+e.target.value;
    if (location.hash.slice(1)===target) render(); else location.hash=target;
  };
  function proteinsForFamily(selected) {
    const available=Object.entries(proteins).filter(([,x])=>!family.value||x.family===family.value);
    p.innerHTML=choices([['','All proteins'],...available.map(([id,x])=>[id,x.name+' · '+id])],selected);
  }
  function change() {
    const query=norm(term.value);
    matches=siteRows.filter(r=>(!family.value||r.protein.family===family.value) && (!p.value||r.acc===p.value)
      && (!level.value||r.level===level.value) && (!state.value||r.label===state.value) && (/^[a-z]\d+$/.test(query) ? norm(r.position)===query : r.search.includes(query)));
    page=0;
    const seq=proteins[p.value];
    if (seq) {
      const hits=new Set(matches.map(r=>r.n)), all=new Set(siteRows.filter(r=>r.acc===p.value).map(r=>r.n));
      $('#sequence').innerHTML=`<div class="seqhead"><strong>${q(seq.name)} · ${q(seq.entry)}</strong>
        <span>${seq.length} residues · ${q(seq.gene)}</span></div>
        <p class="caption">Select a residue to see all its labels. Dark backgrounds match the filters. Underlined letters have a workbook annotation. Numbers use the site row.</p>
        <div class="sequence">${[...seq.sequence].map((aa,i)=>
          `<button type="button" title="${aa+i} · sequence ${i+1}" data-aa="${aa+i}" class="${hits.has(i)?'matching':''}" ${all.has(i)?'':'disabled'}>${aa}<small>${i}</small></button>`).join('')}</div>`;
      for (const btn of $$('[data-aa]')) btn.onclick=()=>{
        term.value=btn.dataset.aa;
        state.value=''; level.value='';
        change();
        $('[data-aa="'+btn.dataset.aa+'"]').focus({preventScroll:true});
      };
    } else $('#sequence').innerHTML='<p class="caption">Select one protein for its sequence map. The table searches all selected variants.</p>';
    $('#site-count').textContent=`${fmt(matches.length)} labeled cells · ${calc.unique(matches.map(r=>r.acc))} proteins`;
    $('[data-act="save-sites"]').disabled=!matches.length;
    drawPage();
  }
  function selectRecord(index) {
    const r=matches[index];
    const code=[...r.codes].map(k=>D.histones.symbols[k]||k).join(', ');
    const track=region.tracks.find(t=>t.title===r.mark && r.protein.family==='H3');
    $('#site-selection').innerHTML=callout(r.protein.name+' · '+r.position+' · '+r.label,
      `${q(D.sites.labels[r.label].replaceAll('*',''))}. ${q(r.acc)} · sequence ${r.res}${r.seq} · source sheet #${q(r.protein.family)}, cell ${q(r.cell)} ${cite('chwb')}.
      CL${r.level} · ${q(evidenceNames[r.level])}. Source codes ${q(r.codes)} · ${q(code)}.
      ${track?link('locus','Related bulk map →')+' This map does not resolve the histone variant.':'No variant-specific genomic map supplied.'}`);
    $$('[data-site]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.site===index)));
  }
  function drawPage() {
    const entries=matches.slice(page*rowsPerPage,(page+1)*rowsPerPage);
    $('#site-matches').innerHTML=entries.length?table(['Site','Variant','Accession','Sequence','State','Support','Cell'],
      entries.map((r,i)=>[`<button data-site="${i+page*rowsPerPage}" type="button">${q(r.position)}</button>`,q(r.protein.name),q(r.acc),
        r.res+r.seq,q(r.label)+' · '+q(D.sites.labels[r.label].replaceAll('*','')),'CL'+r.level,q(r.cell)]),'Histone records'):
      '<p>No matching annotations. Check your filters. Lack of an entry cannot establish absence.</p>';
    $('#page-n').textContent=entries.length?`${page+1} of ${Math.ceil(matches.length/rowsPerPage)}`:'0 results';
    $('[data-act="sites-prev"]').disabled=page===0;
    $('[data-act="sites-next"]').disabled=(page+1)*rowsPerPage>=matches.length;
    for (const el of $$('[data-site]')) el.onclick=()=>selectRecord(+el.dataset.site);
    if (entries.length) selectRecord(page*rowsPerPage); else $('#site-selection').innerHTML='';
  }
  $('[data-act="sites-prev"]').onclick=()=>{page--;drawPage();};
  $('[data-act="sites-next"]').onclick=()=>{page++;drawPage();};
  $('[data-act="clear-sites"]').onclick=()=>{
    family.value=''; proteinsForFamily(''); term.value=''; state.value=''; level.value=''; change();
  };
  $('[data-act="save-sites"]').onclick=()=>downloadCsv('CHHM-selected.csv',
    [...D.sites.columns,'sheet','credit'],matches.map(r=>[r.acc,r.res,r.seq,r.n,r.label,r.codes,'CL'+r.level,r.cell,'#'+r.protein.family,
      'Adapted from Ma et al. 2024 CHHM, doi:10.7150/ijbs.95954, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/']));
  family.onchange=()=>{proteinsForFamily('');term.value='';state.value='';change();};
  p.onchange=()=>{term.value='';change();};
  state.onchange=level.onchange=change;
  term.oninput=()=>{
    if (/^[A-Z]\d+[A-Z]/i.test(term.value)) state.value='';
    if (/^(H[1-4]|gamma|γ|[A-Z0-9]{6})/i.test(term.value)) {family.value='';proteinsForFamily('');state.value='';}
    change();
  };
  if (m) {
    family.value=proteins[m.protein].family; proteinsForFamily(m.protein);
    term.value=m.residue+m.site; state.value=m.label;
  } else if (name==='label' && Object.hasOwn(D.sites.labels,label)) {
    family.value=selectedFamily||'';
    proteinsForFamily('');
    state.value=label;
  } else if (name && /^[A-Z0-9-]+\.[A-Z]\d+$/.test(name) && proteins[name.split('.')[0]]) {
    const [acc,site]=name.split('.');
    family.value=proteins[acc].family; proteinsForFamily(acc); term.value=site;
  } else {
    proteinsForFamily(''); term.value=name || '';
  }
  change();
}
