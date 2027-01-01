'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const view = $('#view');
const sources = new Map(D.sources.map((s, i) => [s.id, {...s, n: i + 1}]));
const get = (list, id) => list.find(row => row.id === id) || list[0];
const pad = n => String(n).padStart(2, '0');
const unique = entries => [...new Set(entries)];
const option = (value, label, current) => `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`;
const hints = {chapter:'Find a chapter', protein:'Search proteins or genes', trial:'Find a study or disease',
  evidence:'Find a drug or model', source:'Find a source or ID'};
const search = (id, label) => `<label class="search"><span class="sr">${label}</span>
  <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
  <input type="search" id="${id}-search" placeholder="${hints[id]}"></label>`;
const searchable = row => Object.values(row).join(' ').toLowerCase();
const normalize = text => text.toLowerCase().replace(/[-‐‑–]/g,'');
const matches = (text, query) => normalize(query).trim().split(/\s+/).every(word => normalize(text).includes(word));
const field = (term, value) => `<div><dt>${term}</dt><dd>${value}</dd></div>`;
const warning = text => `<div class="limit">${text}</div>`;
const introduction = (label, title, lead, link = '') => `<div class="intro">
  <div><div class="kicker">${label}</div><h1>${title}</h1><p>${lead}</p></div>${link}</div>`;
const go = (url, text) => `<a href="#${url}" class="arrow">${text} <span aria-hidden="true">→</span></a>`;
const crossref = (number, text) => go(`chapter/${number}`, text || `Read chapter ${number}`);
const roles = {substrate:'FTase substrate', downstream:'Downstream protein', 'processing-enzyme':'Processing enzyme', control:'Control'};
const switches = {demonstrated:'Alternative lipid observed', 'not-observed':'No switch in this model', uncertain:'Unresolved', 'not-applicable':'Outside this comparison'};
const proteinName = p => `${p.symbol} · ${p.name}`;
const proteinShort = p => p.symbol === 'LMNA' ? (p.id.endsWith('prelamin') ? 'Prelamin A' : 'Progerin') : p.symbol;
const articleLink = p => go(`proteins/${p.id}`, `Inspect ${proteinShort(p)}`);

function cite(ids) {
  return `<span class="cites">${unique(ids).map(id => {
    const s = sources.get(id);
    return `<button data-ref="${id}" aria-label="Source ${s.n}, ${s.author} ${s.year}" title="${s.author} · ${s.kind}">${s.n}</button>`;
  }).join('')}</span>`;
}

function sourceInfo(s, inDialog = false) {
  return `<span class="kicker">Source ${s.n} · <code>${s.id}</code> · ${s.kind}</span>
    <h${inDialog ? '2 id="citation-title"' : '2'}>${s.title}</h2>
    <p><b>${s.author} · ${s.year}</b></p><p>${s.locator}</p>
    <a target="_blank" href="${s.url}" rel="noopener noreferrer">Open original source ↗</a>`;
}

function chaptersPage() {
  view.innerHTML = introduction('Reading guide', 'The 18 chapters',
    'The history of farnesylation connects a yeast signaling molecule to the protein targets of FTase inhibitors in cancer and progeria.', go('timeline','View the timeline')) +
    `<div class="filters">${search('chapter','Find a topic, gene, compound or disease')}<span id="total" role="status"></span></div>
    <div class="contents"></div>`;
  const groups = [[1,5,'The molecular foundations'],[6,12,'Cellular consequences'],[13,18,'Therapeutic opportunities']];
  const records = D.chapters.map(c => ({...c, terms: searchable({...c, sections:c.sections.map(s => `${s.title} ${s.text}`)})}));
  function filter() {
    const list = records.filter(c => matches(c.terms, $('#chapter-search').value));
    $('#total').textContent = `${list.length} of ${records.length} chapters`;
    $('.contents').innerHTML = groups.map(([min,max,title]) => {
      const rows = list.filter(c => c.number >= min && c.number <= max);
      return rows.length ? `<section><h2>${title}</h2><ol>${rows.map(c => `<li>
        <a href="#chapter/${c.number}"><span class="num">${pad(c.number)}</span>
        <div><strong>${c.title}</strong><p>${c.takeaway}</p></div><span aria-hidden="true">→</span></a></li>`).join('')}</ol></section>` : '';
    }).join('') || empty;
  }
  $('#chapter-search').oninput = filter;
  filter();
}

const empty = '<p class="empty">No matches. Try a shorter term or clear a filter.</p>';
const related = [
  ['timeline','See all milestones'],['network','Explore the branch point'],['structures/1TN8','View the bound peptide'],
  ['pathways/b-path-processing','Follow CaaX processing'],['proteins/b-protein-ulk3','Inspect the labeling evidence'],
  ['network/b-protein-kras/on','Test KRAS bypass'],['network/b-protein-rheb/on','Explore RHEB signaling'],
  ['network/b-protein-progerin/on','Explore progerin'],['pathways/b-path-mitosis','Follow Spindly and CENP-E'],
  ['proteins/b-protein-dnaja1','Inspect DNAJA1'],['network/b-protein-rhob/on','Explore RhoB'],
  ['evidence/combinations','Compare combinations'],['compounds','Compare structures and activity'],
  ['evidence/resistance','Inspect resistance mechanisms'],['evidence/biomarkers','Compare biomarkers'],
  ['trials','Read the trial records'],['evidence/combinations','Inspect the evidence'],['downloads','Download the evidence tables']
];

function readChapter(number) {
  const c = D.chapters.find(c => c.number === Number(number)) || D.chapters[0];
  const n = c.number;
  view.innerHTML = `<div class="reading">
    <aside class="chapter-guide">
    <a href="#chapters">← Chapter index</a>
    <label>Jump to chapter<select id="jump">${D.chapters.map(ch => option(ch.number, `${pad(ch.number)} · ${ch.title}`, n)).join('')}</select></label>
    <div class="contents-links"><h2 class="kicker">In this chapter</h2>
      ${c.sections.map((s,i) => `<a href="#chapter/${n}/${i+1}">${s.title}</a>`).join('')}</div>
    ${go(...related[n-1])}
    </aside>
    <article class="reader">
      <h1>${c.title}</h1><p class="question">${c.takeaway}</p>
      ${c.sections.map((s,i) => `<section id="section-${i+1}"><h2>${s.title}</h2><p>${s.text}</p>${cite(s.refs)}</section>`).join('')}
      <div id="section-quiz">${go(...related[n-1])}</div>
      <nav class="pager" aria-label="Chapter navigation">
        <a href="#${n > 1 ? 'chapter/'+(n-1) : 'chapters'}">← ${n > 1 ? D.chapters[n-2].title : 'Chapter index'}</a>
        ${n < D.chapters.length ? crossref(n+1, D.chapters[n].title) : go('downloads','Get the guide')}
      </nav>
    </article></div>`;
  $('#jump').onchange = e => location.hash = 'chapter/' + e.target.value;
}

function timelinePage(year) {
  view.innerHTML = introduction('Selected milestones', 'A history of FTase inhibition',
    'Choose a year to see what changed in the evidence, from biochemical observations to treatment studies.', crossref(1)) +
    `<div class="history"><div class="years" role="group" aria-label="Milestone year">
    ${D.timeline.map(t => `<button data-year="${t.year}">${t.year}</button>`).join('')}</div>
    <article class="milestone" aria-live="polite"></article></div>`;
  function show(t) {
    $$('.years button').forEach(b => b.setAttribute('aria-pressed', b.dataset.year === t.year));
    $('.milestone').innerHTML = `<div class="date">${t.year}</div><h2>${t.title}</h2><p>${t.text}</p>${cite(t.refs)}`;
  }
  $$('.years button').forEach((b,i) => b.onclick = () => {
    show(D.timeline[i]);
    replace(`timeline/${b.dataset.year}`);
  });
  show(D.timeline.find(t => t.year === year) || D.timeline[0]);
}

const substrates = D.proteins.filter(p => p.role === 'substrate');
const branch = {
  carbon:['Making mevalonate', 'Three acetyl-CoA units supply the carbon for HMG-CoA. HMG-CoA reductase converts this intermediate to mevalonate. Inhibiting that upstream step would affect several branches.', ['b-iso','b-hmg']],
  mevalonate:['Assembling a lipid donor', 'Mevalonate supplies isopentenyl diphosphate (IPP) and its isomer DMAPP. Farnesyl diphosphate synthase joins one DMAPP and two IPP units to make the 15-carbon donor.', ['b-mvd','b-fdps']],
  fpp:['A branch point', 'Farnesyl diphosphate (FPP) can supply sterol synthesis, a 15-carbon chain for FTase, or the substrate for a longer lipid donor. A selective FTI acts on the transfer step. The diagram leaves donor synthesis intact.', ['b-iso','b-fdps','b-ft']],
  sterol:['Sterol synthesis', 'FPP also supplies squalene, a precursor of cholesterol. The model leaves this route available during selective FTase inhibition. It does not predict the amount of sterol produced.', ['b-iso']],
  ggpp:['Extending the chain', 'Adding one five-carbon IPP unit to FPP gives geranylgeranyl diphosphate (GGPP), a 20-carbon donor. The enzyme that makes GGPP is distinct from the enzymes that attach it to proteins.', ['b-ggpp','b-iso']],
  ftase:['Farnesyltransferase', 'FTase positions the cysteine of a protein near zinc and transfers the 15-carbon chain from FPP. An FTI can exclude the protein even while the donor remains bound. Previously modified proteins can persist.', ['b-ft','b-zinc','b-cycle','dpdb1sa4']],
  ggtase:['A second transferase', 'GGTase-I can attach a 20-carbon chain to compatible protein tails. Some are already geranylgeranylated in untreated cells. Rab geranylgeranyltransferase uses a separate recognition system. Only GGTase-I is drawn here.', ['b-ggt','b-rab8','b-ras','b-probes']]
};

// A compact layout keeps the same branches and text targets on a narrow screen.
function pathwayDiagram(p, inhibited, compact) {
  const W = compact ? 346 : 612, y = compact ? 173 : 177;
  const a = W * .13, m = W * .392, f = W * .635, s = W * .875, l = W * .215, r = W * .785;
  const half = W / 2, small = compact ? 35 : 56, donor = compact ? 24 : 33;
  const observed = p.alternate === 'demonstrated';
  const dual = ['RRAS2','RHOB'].includes(p.symbol);
  const alternate = inhibited ? observed : dual;
  const uncertain = inhibited && p.alternate === 'uncertain';
  const outcome = inhibited ? observed ? 'C20 observed' : uncertain ? 'Switch unclear' : 'No switch seen' : dual ? 'C15 and C20' : 'C15 pathway';
  const label = proteinShort(p);
  const node = (id,x,z,name,body) => `<g transform="translate(${x} ${z})" data-node="${id}" tabindex="0" role="button" aria-label="Explore ${name}">
    <title>${name} · inspect evidence</title>${body}</g>`;
  const metabolite = (id,x,z,name,width,chip='') => node(id,x,z,name,`
    <rect class="pill" x="${-width}" y="-20" width="${2*width}" height="40" rx="20"/>
    <text y="5">${name}</text>${chip ? `<text class="cap" y="-26">${chip}</text>` : ''}`);
  const enzyme = (id,x,z,name,chain,shade) => node(id,x,z,name,`
    <path class="enzyme ${shade}" d="M-53 -5Q-52 -24 -36 -26C-19 -27 -24 -38 -6 -36C10 -34 7 -23 16 -23C24 -24 25 -32 38 -27Q57 -21 53 -3C51 6 61 18 45 27Q33 35 16 28C7 26 5 37 -12 35Q-31 33 -31 25C-48 24 -61 12 -53 -5Z"/>
    <path class="fold" d="M-44 -8Q-39 -20 -30 -17T-14 -26M18 20Q24 16 32 20T46 11M32 -19Q44 -20 45 -8"/>
    <text class="enz" y="0">${name}</text><text class="cap light" y="15">${chain}</text>`);
  const link = (path,style='pine',head=true) => `<path class="route ${style}" d="${path}" ${head ? `marker-end="url(#arr-${style})"` : ''}/>`;
  const productX = half + (compact ? 63 : 84);
  const productLeft = 2*half-productX;
  return `<svg class="map ${compact ? 'compact' : ''}" role="group" viewBox="0 0 ${W} 339" aria-labelledby="network-name network-desc">
    <title id="network-name">Farnesyltransferase inhibition and the mevalonate pathway</title>
    <desc id="network-desc">Acetyl-CoA via mevalonate gives FPP. FPP supplies sterols, FTase or GGPP. GGPP supplies GGTase-I. FTase is ${inhibited ? 'inhibited' : 'available'}. ${label} · ${outcome}. Choose a molecule for evidence.</desc>
    <defs>${['pine','sea','quiet','rust'].map(t => `<marker id="arr-${t}" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L6 3 0 6Z" class="${t}"/></marker>`).join('')}</defs>
    ${link(`M${a+small+1} 44H${m-small-4}`)}
    ${link(`M${m+small+1} 44H${f-donor-4}`)}
    ${link(`M${f+donor+1} 44H${s-small+1}`)}
    ${link(`M${f-11} 64V70Q${f-11} 87 ${f-28} 87H${l+18}Q${l} 87 ${l} 105V${y-42}`)}
    ${link(`M${f+12} 64V72Q${f+12} 81 ${f+20} 81H${r-12}Q${r} 81 ${r} 95V99`,'sea')}
    ${link(`M${r} 141V${y-25}`,'sea')}
    ${link(`M${l} ${y+(inhibited ? 74 : 36)}V256Q${l} 291 ${l+34} 291H${productLeft-4}`,inhibited ? 'quiet' : 'pine',!inhibited)}
    ${link(`M${r} ${y+53}V256Q${r} 291 ${r-34} 291H${productX+4}`,alternate ? 'sea' : 'quiet',alternate)}
    ${metabolite('carbon',a,44,'Acetyl-CoA',small)}
    ${metabolite('mevalonate',m,44,'Mevalonate',small)}
    ${metabolite('fpp',f,44,'FPP',donor,'15 carbons')}
    ${metabolite('sterol',s,44,'Sterols',small-5)}
    <text class="cap" x="${r+23}" y="93">+ IPP</text>
    ${metabolite('ggpp',r,121,'GGPP',donor+4)}
    ${enzyme('ftase',l,y,'FTase','C15 transfer',inhibited ? 'blocked' : 'active')}
    ${enzyme('ggtase',r,y+16,'GGTase-I','C20 transfer','other')}
    ${inhibited ? `<g class="stop" transform="translate(${l} ${y+46})"><path d="M-15 0H15M0 -10V0"/><text x="0" y="19">FTI block</text></g>` : ''}
    ${uncertain ? `<text class="query" x="${r}" y="262">?</text>` : ''}
    ${node('substrate',half,291,label,`<rect class="product" x="${half-productX}" y="-28" width="${2*(productX-half)}" height="56" rx="10"/>
      <text class="target" y="-2">${label}</text><text class="cap" y="15">${outcome}</text>`)}
    </svg>`;
}

function network(id, status) {
  const chosen = get(substrates, id || 'b-protein-rheb');
  const shortcuts = ['rheb','kras','progerin','spdl1'].map(name => get(substrates, 'b-protein-' + name));
  view.innerHTML = `<div class="hero"><div><div class="kicker"><i></i> 22 Dec 2026</div>
    <h1>Farnesyltransferase inhibitors</h1>
    <p>Blocking the same enzyme leaves different substrates with different routes to the membrane.</p></div>
    <div class="starts"><a href="#chapter/1" class="primary">Discovery studies <span aria-hidden="true">→</span></a>
    <a href="#chapters">${D.chapters.length} chapters</a></div></div>
    <section class="substrate-contrast" aria-label="Substrate-specific evidence">
      <div><h2><a href="#network/b-protein-rheb/on">RHEB and mTORC1</a></h2>
        Lonafarnib suppressed S6 phosphorylation. An engineered RHEB tail that accepts a geranylgeranyl group preserved the signal. The rescue tests the role of RHEB processing. ${cite(['b-rheb'])}</div>
      <div><h2><a href="#network/b-protein-kras/on">RAS isoforms</a></h2>
        In COS cells, K-Ras4A, K-Ras4B and N-Ras incorporated a geranylgeranyl group and remained in the membrane fraction. H-Ras lost its normal membrane association. ${cite(['b-ras'])}</div>
      <div><h2><a href="#network/b-protein-progerin/on">Prelamin A and progerin</a></h2>
        Mature lamin A loses the lipid-bearing segment. Progerin lacks the normal final cleavage site. Blocking new modification can improve nuclear shape in fibroblasts. Mortality is a separate clinical endpoint. ${cite(['b-lamin','b-fibro','d29710166'])}</div>
    </section>
    <section class="lab" aria-labelledby="lab-title">
      <div class="controls"><div><span class="kicker">Interactive pathway</span><h2 id="lab-title">Fates of different FTase substrates</h2></div>
      <div class="choose"><label>Protein substrate<select id="substrate">${substrates.map(p => option(p.id,proteinName(p),chosen.id)).join('')}</select></label>
      <label class="check"><input id="fti" type="checkbox" role="switch" ${status === 'off' ? '' : 'checked'}><span>FTI <span id="switch-state"></span></span></label></div></div>
      <div class="stage">
        <div class="figure">
          <div id="diagram"></div>
          <div class="key"><span>Farnesyl route</span><span>Geranylgeranyl route</span><span>Inactive or unconfirmed</span></div>
        </div>
        <div class="verdict">
          <div id="outcome" aria-live="polite"></div>
          <div class="shortcuts"><b>Other substrates</b>${shortcuts.map(p => `<button data-quick="${p.id}">${proteinShort(p)}</button>`).join('')}</div>
        </div>
      </div>
      <div class="note">Select an enzyme or molecule for evidence. The model tracks new protein modification. It cannot predict the extent of inhibition, the fate of existing protein or a clinical response.</div>
    </section>
    <section id="node-info" class="examine" tabindex="-1"></section>
    <nav class="related" aria-label="Explore the atlas">
      ${go('pathways','Trace ten pathways')}${go('structures','Rotate the enzyme')}${go('trials','Explore trial evidence')}${go('timeline','View the timeline')}
    </nav>`;
  const picker = $('#substrate'), toggle = $('#fti');
  let selected = 'substrate', compact;
  function inspect(move) {
    const p = get(substrates, picker.value);
    const path = D.pathways.find(row => row.name === p.pathway);
    const [label,text,refs] = selected === 'substrate' ? [proteinName(p),p.evidence,p.refs] : branch[selected];
    const info = $('#node-info');
    info.innerHTML = `<div><div class="kicker">Evidence for this connection</div><h2>${label}</h2><p>${text}</p>
      ${selected === 'substrate' ? `<dl>${field('Model',p.model)}${field('Biological effect',p.effect)}</dl>${warning(p.limitation)}` : ''}
      <div class="inline-nav">${articleLink(p)}${go('pathways/'+path.id,path.name)}</div></div>
      <div><h3>Experiments and sources</h3>
      ${refs.map(id => {const s = sources.get(id); return `<button class="source-row" data-ref="${id}"><span>${s.kind}</span><b>${s.author} · ${s.year} ↗</b></button>`;}).join('')}</div>`;
    $$('[data-node]').forEach(el => el.setAttribute('aria-pressed',el.dataset.node === selected));
    if (move) {
      info.focus({preventScroll:true});
      info.scrollIntoView({block:'nearest'});
    }
  }
  function draw() {
    compact = $('#diagram').clientWidth < 510;
    $('#diagram').innerHTML = pathwayDiagram(get(substrates,picker.value),toggle.checked,compact);
    $$('[data-node]').forEach(el => {
      el.onclick = () => {selected = el.dataset.node; inspect(true);};
      el.onkeydown = e => {
        if (['Enter',' '].includes(e.key)) {
          e.preventDefault();
          el.onclick();
        }
      };
    });
    inspect(false);
  }
  function update(write) {
    const p = get(substrates,picker.value);
    const on = toggle.checked;
    selected = 'substrate';
    if (write) replace(`network/${p.id}/${on?'on':'off'}`);
    $('#switch-state').textContent = on ? 'on' : 'off';
    $('#outcome').dataset.alternate = p.alternate;
    $('#outcome').innerHTML = `<div class="kicker">${p.pathway}</div>
      <h3>${proteinShort(p)}</h3>
      <div class="signal ${on ? p.alternate : ''}">${on ? switches[p.alternate] : 'FTase available'}</div>
      <p>${on ? p.inhibited : p.modification}</p>
      <p class="detail">${on ? p.bypass : 'Turn on the inhibitor to inspect evidence for an alternative lipid on this protein.'}</p>
      ${cite(p.refs)}`;
    $$('[data-quick]').forEach(b => b.setAttribute('aria-pressed',b.dataset.quick === p.id));
    draw();
  }
  picker.onchange = toggle.onchange = () => update(true);
  $$('[data-quick]').forEach(b => b.onclick = () => {picker.value = b.dataset.quick;update(true);});
  update(false);
  resizeView = () => {if (compact !== ($('#diagram').clientWidth < 510)) draw();};
}

function pathways(id) {
  const start = get(D.pathways,id);
  view.innerHTML = introduction('Mechanism explorer','From donors to cell function',
    'Follow a sequence of events, then check which steps were measured and where interpretation depends on the model.', go('network','Return to the network')) +
    `<label class="chooser">Choose a pathway<select id="pathway">${D.pathways.map(p => option(p.id,p.name,start.id)).join('')}</select></label>
    <div id="steps" aria-live="polite"></div>`;
  function show(p) {
    const linked = D.proteins.filter(row => row.pathway === p.name);
    $('#steps').innerHTML = `<ol class="steps">${p.nodes.map((node,i) => `<li><span>${pad(i+1)}</span>${node}</li>`).join('')}</ol>
      <section class="examine"><div><h2>${p.name}</h2><p>${p.explanation}</p>${warning(p.limitation)}
      ${cite(p.refs)}</div><div><h3>Explore the connection</h3><div class="relates">
      ${linked.length ? linked.map(row => `<a href="#proteins/${row.id}">${proteinShort(row)} <span>${roles[row.role]}</span></a>`).join('') :
       go(p.id.endsWith('transfer') ? 'structures/1TN8' : 'network', p.id.endsWith('transfer') ? 'Inspect the peptide and zinc' : 'View the branch point')}
       </div></div></section>`;
  }
  $('#pathway').onchange = e => {replace('pathways/'+e.target.value); show(get(D.pathways,e.target.value));};
  show(start);
}

// The list and the selected record share a filter so a hidden match cannot masquerade as an active result.
function explorer({route, key, initial, rows, hint, filters, accepts, summary, article}) {
  $('#explore').innerHTML = `<div class="filters">${search(key,hint)}${filters}
    <span id="total" role="status"></span><button class="reset" type="button">Clear filters</button></div>
    <div class="browse"><nav class="index" aria-label="Matching records"></nav><article id="record" tabindex="-1"></article></div>`;
  const searchbox = $(`#${key}-search`);
  const index = $('.index');
  const record = $('#record');
  const terms = new Map(rows.map(row => [row.id,searchable(row)]));
  let current = get(rows,initial);
  function select(row, move) {
    current = row;
    $$('.index a').forEach(a => {
      if (a.dataset[key] === row.id) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
    record.innerHTML = article(row);
    if (move) {
      replace(`${route}/${row.id}`);
      record.focus({preventScroll:true});
      if (record.getBoundingClientRect().top < 0 || innerWidth < 760) record.scrollIntoView({block:'start'});
    }
  }
  function filter(write) {
    const list = rows.filter(row => matches(terms.get(row.id),searchbox.value) && accepts(row));
    $('#total').textContent = `${list.length} of ${rows.length} records`;
    index.innerHTML = list.map(row => `<a data-${key}="${row.id}" href="#${route}/${row.id}">${summary(row)}</a>`).join('');
    if (list.length) {
      select(list.includes(current) ? current : list[0],false);
      if (write) replace(`${route}/${current.id}`);
      const chosen = index.querySelector('[aria-current]');
      index.scrollTop = chosen.offsetTop - index.offsetTop;
    } else {
      record.innerHTML = empty;
      replace(route);
    }
  }
  index.onclick = e => {
    const anchor = e.target.closest('a');
    if (!anchor || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    select(get(rows,anchor.dataset[key]),true);
  };
  searchbox.oninput = () => filter(true);
  $$('.filters select').forEach(input => input.onchange = () => filter(true));
  $('.reset').onclick = () => {
    searchbox.value = '';
    $$('.filters select').forEach(input => input.selectedIndex = 0);
    filter(true);
    searchbox.focus();
  };
  filter(false);
}

function proteins(id) {
  view.innerHTML = introduction('Protein database','FTase substrates and their partners',
    'Compare direct substrates with processing enzymes, downstream proteins and experimental controls. Each record links the measured effect to the system studied.',
    go('pathways','Trace the pathways')) + '<div id="explore"></div>';
  explorer({
    route:'proteins', key:'protein', initial:id || 'b-protein-rheb', rows:D.proteins,
    hint:'Search symbols, proteins or experiments',
    filters:`<select id="protein-role" aria-label="Protein role"><option value="">All roles</option>
      ${Object.entries(roles).map(([k,v]) => option(k,v)).join('')}</select>
      <select id="protein-path" aria-label="Protein pathway"><option value="">All pathways</option>
      ${unique(D.proteins.map(p => p.pathway)).map(n => option(n,n)).join('')}</select>`,
    accepts:p => (!$('#protein-role').value || p.role === $('#protein-role').value) &&
      (!$('#protein-path').value || p.pathway === $('#protein-path').value),
    summary:p => `<strong>${p.symbol}</strong><span>${p.name}</span><small>${roles[p.role]}</small>`,
    article:p => {
      const path = D.pathways.find(row => row.name === p.pathway);
      return `<div class="kicker">${roles[p.role]} · ${p.pathway}</div><h2>${proteinName(p)}</h2>
        <p class="lead">${p.inhibited}</p><dl>
        ${field('Usual modification or role', p.modification)}
        ${field(p.role === 'substrate' ? switches[p.alternate] : 'Relation to prenylation',p.bypass)}
        ${field('Biological effect',p.effect)}
        ${field('Experimental model',p.model)}
        ${field('Measurement',p.evidence)}</dl>
        ${warning(p.limitation)}${cite(p.refs)}
        <div class="inline-nav">${p.role === 'substrate' ? go(`network/${p.id}/on`,'Test FTase inhibition') : ''}${go('pathways/'+path.id,path.name)}</div>`;
    }
  });
}

function credit(d) {
  return d.id === 'ddarlifarnib' ? 'EMBL-EBI ChEMBL · CHEMBL6164353 · CC BY-SA 3.0' : `NCBI PubChem · CID ${d.cid}`;
}

function enlarge(button) {
  const d = get(D.drugs,button.dataset.enlarge);
  const dialog = $('#drawing');
  const box = $('#drawing-box');
  $('#drawing-title').textContent = d.name;
  box.innerHTML = `<img alt="Chemical structure of ${d.name}" src="${d.image}">`;
  $('#credit').textContent = credit(d);
  const sizeButton = $('#native-size');
  function fit(original) {
    box.classList.toggle('original',original);
    sizeButton.textContent = original ? 'Fit to screen' : 'Original size';
    box.scrollTo(0,0);
  }
  sizeButton.onclick = () => fit(!box.classList.contains('original'));
  button.focus({preventScroll:true});
  dialog.showModal();
  fit(false);
}

function compounds(first,second) {
  const a = get(D.drugs,first), b = D.drugs.find(d => d.id === second && d !== a) || D.drugs.find(d => d !== a);
  const choose = (letter,d) => `<label>Compound ${letter.toUpperCase()}<select id="drug-${letter}">${D.drugs.map(row => option(row.id,row.name,d.id)).join('')}</select></label>`;
  view.innerHTML = introduction('Medicinal chemistry','Compare two inhibitors',
    'Read each measurement with its assay and chemical form. Enzyme potency, cellular effects and human exposure answer different questions.',crossref(13)) +
    `<div class="selectors">${choose('a',a)}${choose('b',b)}</div><div id="comparison" aria-live="polite"></div>`;
  function show(write) {
    const pair = [$('#drug-a'),$('#drug-b')].map(input => get(D.drugs,input.value));
    if (write) replace('compounds/'+pair.map(d => d.id).join('/'));
    const columns = render => `<div class="columns">${pair.map(d => `<div>${render(d)}</div>`).join('')}</div>`;
    const rows = [['form','Chemical form'],['scaffold','Scaffold'],['mechanism','Mechanism'],['binding','Binding geometry'],
      ['selectivity','Selectivity and assay'],['pk','Pharmacokinetics · PK'],['pd','Pharmacodynamics · PD'],
      ['development','Development context'],['limitations','Limits of interpretation']];
    $('#comparison').innerHTML = `${columns(d => `<div class="chem">
      <button data-enlarge="${d.id}" aria-label="Enlarge ${d.name} diagram"><img alt="Chemical structure of ${d.name}" src="${d.image}">
      <span>Enlarge ↗</span></button><div>${credit(d)}</div></div>
      <h2>${d.name}</h2><p>${d.aliases}</p><div class="chemical-id"><b>${d.formula}</b> · CID ${d.cid}<br>${d.inchikey}</div>`)}
      ${rows.map(([key,name]) => `<section><h3>${name}</h3>${columns(d => `<p><b class="small-name">${d.name} </b>${d[key]}</p>`)}</section>`).join('')}
      <section><h3>Sources and structures</h3>${columns(d => {
        const match = D.complexes.find(c => c.label === d.name);
        return `<p class="small-name">${d.name}</p>${cite(d.refs)}${match ? go('structures/'+match.pdb,'View '+match.pdb) : ''}`;
      })}</section>`;
  }
  let previous = [a.id,b.id];
  $('#drug-a').onchange = $('#drug-b').onchange = e => {
    const left = $('#drug-a'), right = $('#drug-b');
    if (left.value === right.value) {
      if (e.target === left) right.value = previous[0];
      else left.value = previous[1];
    }
    previous = [left.value,right.value];
    show(true);
  };
  show(false);
}

const cases = {
  aml:{title:'Acute myeloid leukemia', heading:'Remission and survival in older adults',
    ids:['ct-aml'], read:'This trial enrolled patients aged 70 or older. A complete response in some patients does not establish a survival advantage over the other randomized group.'},
  head:{title:'Head and neck cancer', heading:'HRAS selection and response assessment',
    ids:['ct-ho','ct-aim'], read:'In the high HRAS variant allele frequency cohorts, the response fraction depends on whether the denominator includes all dosed patients or only those evaluable for response. In AIM-HN the independent and investigator assessments also differed within one cohort. Pooling these percentages would obscure both differences.'},
  progeria:{title:'Progeria', heading:'Follow-up in matched survival analyses',
    ids:['ct-hgps'], read:'The mean survival difference depends on the duration of follow-up. The three-year interval includes zero. The longer estimate comes from a matched external comparison. These estimates cannot be treated as the life expectancy of an individual.'}
};
function caseLinks() {
  return `<nav class="inline-nav cases" aria-label="Clinical case studies"><strong>Case studies</strong>${Object.entries(cases).map(([key,c]) =>
    `<a href="#cases/${key}">${c.title}</a>`).join('')}</nav>`;
}

function trialArticle(t) {
  return `<div class="kicker">${t.phase} · ${t.agent}</div><h2>${t.disease}</h2><p class="study">${t.study}</p>
    <dl>${field('Design',t.design)}${field('Study population',t.population)}${field('Denominator',t.denominator)}
    ${field('Endpoint and assessment',t.endpoint)}${field('Result',`<b>${t.result}</b>`)}${field('Data cutoff',t.cutoff)}</dl>
    ${warning(t.limitation)}${cite(t.refs)}`;
}

function clinicalCase(id) {
  const c = Object.hasOwn(cases,id) ? cases[id] : cases.aml;
  const rows = c.ids.map(key => get(D.trials,key));
  view.innerHTML = introduction('Clinical case study',c.heading,c.read,go('trials','All trial records')) + caseLinks() +
    `<div class="case-grid ${rows.length === 1 ? 'single' : ''}">${rows.map(t => `<article>${trialArticle(t)}
     <div class="inline-nav">${go('trials/'+t.id,'View in trial explorer')}</div></article>`).join('')}</div>`;
}

function trials(id) {
  view.innerHTML = introduction('Clinical development','Trial evidence',
    'Search across diagnoses, drug combinations, study identifiers and results. Each record describes a specific analysis. Trial status may have changed since the source date.',crossref(16)) +
    caseLinks() + '<div id="explore"></div>';
  explorer({
    route:'trials',key:'trial',initial:id,rows:D.trials,hint:'Search disease, study, drug or endpoint',
    filters:`<select id="trial-agent" aria-label="Trial agent"><option value="">All agents</option>
      ${unique(D.trials.map(t => t.agent)).map(n => option(n,n)).join('')}</select>`,
    accepts:t => !$('#trial-agent').value || t.agent === $('#trial-agent').value,
    summary:t => `<strong>${t.disease}</strong><span>${t.study}</span><small>${t.agent} · ${t.phase}</small>`,
    article:t => trialArticle(t) + Object.entries(cases).filter(([,c]) => c.ids.includes(t.id)).map(([name,c]) =>
      `<div class="inline-nav">${go('cases/'+name,'Case study · '+c.title)}</div>`).join('')
  });
}

function evidence(kind) {
  const groups = {biomarkers:['Biomarkers',15,'Assays of target engagement and predictors of clinical benefit measure different outcomes.'],
    resistance:['Resistance',14,'Compare mechanisms of escape and the experiments that support them. A clinical failure alone cannot identify a mechanism.'],
    combinations:['Combinations',17,'Read the model and treatment context together. A combination response can leave the contribution of each drug unresolved.']};
  if (!Object.hasOwn(groups,kind)) kind = 'biomarkers';
  const [name,chapter,lead] = groups[kind];
  view.innerHTML = introduction('Evidence matrix',name,lead,crossref(chapter)) +
    `<nav class="tabs" aria-label="Evidence type">${Object.entries(groups).map(([key,[label]]) =>
      `<a href="#evidence/${key}" ${key === kind ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <div class="filters">${search('evidence','Search mechanisms, drugs or models')}<span id="total" role="status"></span></div>
    <table class="matrix"><caption class="sr">${name} by experimental context, evidence and limitations</caption>
      <thead><tr><th scope="col">${name}</th><th scope="col">Context</th><th scope="col">Evidence</th><th scope="col">Limitations</th></tr></thead><tbody></tbody></table>`;
  function filter() {
    const list = D[kind].filter(row => matches(searchable(row),$('#evidence-search').value));
    $('#total').textContent = `${list.length} of ${D[kind].length} records`;
    $('.matrix tbody').innerHTML = list.map(row => `<tr data-evidence="${row.id}"><th scope="row">${row.name}${cite(row.refs)}</th>
      <td data-label="Context">${row.context}</td><td data-label="Evidence">${row.evidence}</td><td data-label="Limitations">${row.limitation}</td></tr>`).join('') ||
      `<tr><td colspan="4">${empty}</td></tr>`;
  }
  $('#evidence-search').oninput = filter;
  filter();
}

function references() {
  view.innerHTML = introduction('Source index','References',
    'Numbers match the citations throughout this review. Source details remain available offline.') +
    `<div class="filters">${search('source','Search authors, numbers, titles or methods')}
      <select aria-label="Source type" id="source-kind"><option value="">All source types</option>
      ${unique(D.sources.map(s => s.kind)).sort().map(name => option(name,name)).join('')}</select><span id="total" role="status"></span></div>
      <div class="bibliography"></div>`;
  function filter() {
    const kind = $('#source-kind').value;
    const list = [...sources.values()].filter(s => (!kind || kind === s.kind) && matches(searchable(s),$('#source-search').value));
    $('#total').textContent = `${list.length} of ${sources.size} sources`;
    $('.bibliography').innerHTML = list.map(s => `<article data-source="${s.id}">${sourceInfo(s)}</article>`).join('') || empty;
  }
  $('#source-search').oninput = $('#source-kind').onchange = filter;
  filter();
}

function downloads() {
  view.innerHTML = introduction('22 Dec 2026','Downloads',
    'Save the printable guide or use the evidence tables for your own review. Join the source IDs in a record to the source table to check the original evidence.',go('sources','Browse sources')) +
    `<div class="downloads">${[...D.downloads].sort((a,b) => Number(a.name.endsWith('.csv'))-Number(b.name.endsWith('.csv'))).map(file =>
      `<a download="${file.name}" href="${file.href}"><span>${file.label}<small>${file.name}</small></span><span aria-hidden="true">↓</span></a>`).join('')}</div>
      <section class="scope"><h2>Scope and use</h2><p>This educational review draws on selected primary experiments, trial reports, conference presentations and regulatory records searched on 22 December 2026. It is intended for study. It does not provide treatment guidance or a systematic review. Use each study’s own data cutoff.</p>
      <p>The structural views are extracts of experimental coordinates. The compound diagrams identify the chemical forms shown. The evidence archive contains tabular records and citations. Images and three-dimensional coordinates remain in the interactive review.</p></section>`;
}

const atomLabel = a => `${a.residue} ${a.chain}${a.number} ${a.atom}`;
const contactTypes = {metal:'Deposited zinc contact',gap:'Nearest atom to zinc, no ligand bond',donor:'Pocket to donor',interface:'Donor to bound molecule'};

function structures(id) {
  let current = D.complexes.find(c => c.pdb === id || c.id === id) || D.complexes[0];
  view.innerHTML = introduction('Experimental structures','Inside the active site',
    'Compare the native zinc environment, a substrate peptide and bound inhibitors. Each view uses deposited heavy-atom coordinates.',crossref(3)) +
    `<label class="chooser">Crystal structure<select id="complex">${D.complexes.map(c =>
      option(c.id,`${c.label} · ${c.pdb} · ${c.species === 'Homo sapiens' ? 'human' : 'rat'}`,current.id)).join('')}</select></label>
      <div id="viewer"></div>`;
  function show(c) {
    const m = c.model;
    const peptide = m.ligand === 'GCVLS';
    const selected = m.contacts.findIndex(t => ['ligand','peptide'].includes(m.atoms[t.b].group) && ['metal','gap'].includes(t.type));
    $('#viewer').innerHTML = `<div class="viewer">
      <div><div class="canvas-wrap">
        <canvas id="molecule" tabindex="0" aria-label="${c.label} bound to ${m.species} FTase. Drag or use arrow keys to rotate. Use plus and minus for zoom and Home to reset." aria-describedby="contact-info">${c.teaching}</canvas>
        <div class="canvas-title">PDB ${c.pdb} · ${c.resolution} Å</div>
        <div class="atom-name" id="atom-name">Select an atom to identify it</div>
      </div>
      <div class="tools">
        <button id="whole">Both subunits</button><button id="focus">Contact</button>
        <label>Zoom<input type="range" min="25" max="300" value="100" step="5" id="zoom"></label>
        <button id="reset-view">Reset</button>
      </div>
      <p class="help">Drag to rotate or use the arrow keys on the figure. Press + or − to zoom and Home to reset. Select an atom for its deposited label.</p></div>
      <section class="inspector"><div class="kicker">${m.species} · ${m.method}</div>
        <h2>${c.label}</h2><p>${c.teaching}</p>
        <label>Measure a contact<select id="contact">${m.contacts.map((t,i) =>
          option(i,`${atomLabel(m.atoms[t.a])} ↔ ${atomLabel(m.atoms[t.b])}`,selected)).join('')}</select></label>
        <div id="contact-info" aria-live="polite"></div>
        <fieldset class="layers"><legend>Show layers</legend>${[
          ['bound',peptide ? 'Peptide GCVLS' : `Ligand ${m.ligand}`],
          ['donor',m.donor === 'FII' ? 'FII analogue' : 'FPP donor'],
          ['metal','Zinc and water'],['protein','Pocket residues'],['A','α subunit'],['B','β subunit']
        ].map(([key,label]) => `<label><input type="checkbox" value="${key}" checked><i class="swatch ${key}"></i>${label}</label>`).join('')}</fieldset>
        ${cite(c.refs)}
      </section></div>
      <details><summary>What the structure shows</summary><p>${m.notes}</p>
      <p>Thin traces follow the backbone of each subunit. The active site uses sticks and colored atoms. The highlighted pair remains visible when other layers are hidden. The numbers describe the model geometry. Crystal resolution and coordinate uncertainty limit how precisely they can be interpreted.</p>
      <p>Coordinate subset from the RCSB Protein Data Bank · CC0 1.0 · ${sources.get('dpdb'+c.pdb.toLowerCase()).author}. <a href="${m.source}" target="_blank" rel="noopener noreferrer">Original coordinate file ↗</a></p></details>`;
    drawCrystal(m);
  }
  $('#complex').onchange = e => {
    current = get(D.complexes,e.target.value);
    replace(`structures/${current.pdb}`);
    show(current);
  };
  show(current);
}

// Orthographic rotation of the deposited coordinates. Distances always come from the three-dimensional model.
function drawCrystal(model) {
  const canvas = $('#molecule'), ctx = canvas.getContext('2d');
  const {atoms,bonds,contacts,trace} = model;
  const subtract = (u,v) => u.map((x,i) => x-v[i]);
  const mean = points => points[0].map((_,i) => points.reduce((sum,p) => sum+p[i],0)/points.length);
  const active = atoms.filter(a => ['ligand','peptide','metal','donor'].includes(a.group)).map(a => a.xyz);
  const center = mean(active);
  const context = Object.values(trace).flat().map(row => row.slice(1));
  const maxDistance = Math.max(...active.map(p => Math.hypot(...subtract(p,center))));
  const initial = Number($('#contact').value);
  const layer = a => ['peptide','ligand'].includes(a.group) ? 'bound' : a.group === 'water' ? 'metal' : a.group;
  const colors = {bound:'#ffc36b',donor:'#59dfce',metal:'#dfa0ff',protein:'#b5c8bf',A:'#84c8eb',B:'#bcb0f4'};
  let angleX, angleY, origin, selected, positions, visible, start, zoomBase;
  function reset() {
    angleX = -0.36;
    angleY = -0.82;
    origin = center;
    zoomBase = maxDistance * 1.13;
    $('#zoom').value = 100;
  }
  function pick() {
    selected = contacts[Number($('#contact').value)];
    $('#contact-info').innerHTML = `<strong>${selected.distance.toFixed(3)} Å</strong><span>${contactTypes[selected.type]}</span>
      <small>${atomLabel(atoms[selected.a])} ↔ ${atomLabel(atoms[selected.b])}</small>`;
  }

  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight, ratio = Math.min(window.devicePixelRatio || 1,2);
    if (canvas.width !== Math.round(W*ratio) || canvas.height !== Math.round(H*ratio)) {
      canvas.width = Math.round(W*ratio);
      canvas.height = Math.round(H*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,W,H);
    const scale = Math.min(W-24,H-44) * Number($('#zoom').value) / (200*zoomBase);
    const ax = Math.cos(angleX), bx = Math.sin(angleX), ay = Math.cos(angleY), by = Math.sin(angleY);
    function project(p) {
      const [x,y,z] = subtract(p,origin);
      const depth = ay*z-by*x;
      return {x:W/2+(ay*x+by*z)*scale,y:H/2+(ax*y-bx*depth)*scale,z:bx*y+ax*depth};
    }
    function line(p,q,color,size,alpha=1) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(p.x,p.y);
      ctx.lineTo(q.x,q.y);
      ctx.stroke();
    }
    const shown = new Set($$('.layers input:checked').map(input => input.value));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const chain of ['A','B']) {
      if (!shown.has(chain)) continue;
      let prev = null;
      for (const row of trace[chain]) {
        const p = project(row.slice(1));
        if (prev && row[0] === prev.n + 1) {
          const alpha = (zoomBase > 20 ? .55 : .18) * Math.max(.35, Math.min(1.2, .85+p.z/48));
          line(prev,p,colors[chain],zoomBase>20 ? 2.4 : 3.5,alpha);
        }
        prev = {...p,n:row[0]};
      }
    }
    positions = atoms.map(a => project(a.xyz));
    const selectedPair = [selected.a,selected.b];
    visible = atoms.map((a,i) => shown.has(layer(a)) || selectedPair.includes(i));
    const objects = [];
    const unit = Math.min(24,Math.max(7,scale));
    for (const [i,j] of bonds) {
      if (!visible[i] || !visible[j]) continue;
      const a = atoms[i], p = positions[i], q = positions[j];
      const pocket = a.group === 'protein';
      const width = unit*(pocket ? .09 : .22);
      objects.push({z:(p.z+q.z)/2,paint() {
        line(p,q,'#0b2725',width+1.5,pocket ? .27 : .75);
        line(p,q,colors[layer(a)],width,pocket ? .42 : .94);
      }});
    }
    for (const t of contacts) {
      if (t.type !== 'metal' || !visible[t.a] || !visible[t.b]) continue;
      ctx.setLineDash([3,4]);
      line(positions[t.a],positions[t.b],'#e9d2ff',1.5,.8);
      ctx.setLineDash([]);
    }
    function atom(i,selectedAtom) {
      const a = atoms[i], p = positions[i];
      const pocket = a.group === 'protein';
      const r = Math.max(selectedAtom ? 4 : 1,unit*(a.group === 'metal' ? .56 : pocket ? .14 : .25));
      const color = ({O:'#fe7d76',N:'#92baff',S:'#fce78f',CL:'#a9de67',BR:'#fa9665',P:'#ffa574'})[a.element.toUpperCase()] || colors[layer(a)];
      ctx.globalAlpha = pocket && !selectedAtom ? .55 : 1;
      const shade = ctx.createRadialGradient(p.x-r*.35,p.y-r*.4,0,p.x,p.y,r);
      shade.addColorStop(0,'#fffef3');
      shade.addColorStop(.4,color);
      shade.addColorStop(1,'#213f3c');
      ctx.fillStyle = shade;
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
      if (selectedAtom) {
        ctx.strokeStyle = '#fff9d9';ctx.lineWidth = 1.4;
        ctx.beginPath();ctx.arc(p.x,p.y,r+2,0,Math.PI*2);ctx.stroke();
      }
    }
    atoms.forEach((a,i) => {
      if (visible[i]) objects.push({z:positions[i].z,paint:() => atom(i,false)});
    });
    objects.sort((a,b) => a.z-b.z).forEach(item => item.paint());
    const [p,q] = selectedPair.map(i => positions[i]);
    ctx.setLineDash([4,4]);line(p,q,'#fffad7',2);ctx.setLineDash([]);
    ctx.font = 'bold 12px system-ui,sans-serif';
    selectedPair.forEach((i,k) => {
      const a = atoms[i], pt = positions[i];
      if (pt.x<0 || pt.x>W || pt.y<0 || pt.y>H) return;
      const text = a.group === 'metal' ? 'Zn' : `${a.residue} ${a.atom}`;
      const left = k === 0 ? p.x < q.x : p.x >= q.x;
      const width = ctx.measureText(text).width+16;
      const x = left ? 12 : W-width-12;
      const y = Math.max(52,Math.min(H-55,pt.y+(k === 0 ? -58 : 58)));
      line(pt,{x:left?x+width:x, y},'#fffbda',1,.83);
      atom(i,true);
      ctx.fillStyle = '#fffbda';
      ctx.fillRect(x,y-12,width,24);
      ctx.fillStyle = '#163a32';
      ctx.fillText(text,x+8,y+4);
    });
  }
  function rotate(dx,dy) {
    angleX -= dy*.009;
    angleY += dx*.009;
    draw();
  }
  function zoom(delta) {
    $('#zoom').value = Number($('#zoom').value)+delta;
    draw();
  }
  function home() {
    reset();
    $('#contact').value = initial;
    $$('.layers input').forEach(el => el.checked = true);
    $('#atom-name').textContent = 'Select an atom to identify it';
    pick();draw();
  }
  $('#reset-view').onclick = home;
  $('#zoom').oninput = draw;
  $('#whole').onclick = () => {
    origin = mean(context);
    zoomBase = Math.max(...context.map(p => Math.hypot(...subtract(p,origin))));
    $('#zoom').value = 100;
    $$('.layers input').filter(input => ['A','B'].includes(input.value)).forEach(input => input.checked = true);
    draw();
  };
  $('#focus').onclick = () => {
    origin = mean([atoms[selected.a].xyz,atoms[selected.b].xyz]);
    zoomBase = Math.max(5,selected.distance);
    $('#zoom').value = 100;
    draw();
  };
  $('#contact').onchange = () => {
    pick();
    origin = mean([atoms[selected.a].xyz,atoms[selected.b].xyz]);
    draw();
  };
  $$('.layers input').forEach(input => input.onchange = draw);
  canvas.onkeydown = e => {
    const keys = {ArrowUp:()=>rotate(0,-20),ArrowDown:()=>rotate(0,20),ArrowLeft:()=>rotate(-20,0),
      ArrowRight:()=>rotate(20,0), '+':()=>zoom(10), '=':()=>zoom(10), '-':()=>zoom(-10), Home:home};
    if (Object.hasOwn(keys,e.key)) {e.preventDefault();keys[e.key]();}
  };
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start = {x:e.clientX,y:e.clientY,moved:0};
  };
  canvas.onpointermove = e => {
    if (!start || !e.isPrimary) return;
    const dx = e.clientX-start.x, dy = e.clientY-start.y;
    rotate(dx,dy);
    start = {x:e.clientX,y:e.clientY,moved:start.moved + Math.hypot(dx,dy)};
  };
  canvas.onpointerup = e => {
    if (!start || !e.isPrimary) return;
    if (start.moved < 5) {
      const box = canvas.getBoundingClientRect();
      const distances = positions.map((pt,i) => visible[i] ? Math.hypot(pt.x-e.clientX+box.left,pt.y-e.clientY+box.top) : Infinity);
      const nearest = Math.min(...distances);
      $('#atom-name').textContent = nearest > 18 ? 'Select an atom to identify it' : atomLabel(atoms[distances.indexOf(nearest)]);
    }
    start = null;
  };
  canvas.onlostpointercapture = () => {start = null;};
  resizeView = draw;
  home();
}

let resizeView;
function replace(path) {
  history.replaceState(null,'','#'+path);
}

function menu(expanded) {
  $('#menu').setAttribute('aria-expanded',expanded);
  $('#navigation').classList.toggle('open',expanded);
}

function render() {
  menu(false);
  if ($('#citation').open) $('#citation').close();
  if ($('#drawing').open) $('#drawing').close();
  const [page,id,detail] = location.hash.slice(1).split('/');
  const pages = {network,chapters:chaptersPage,chapter:readChapter,timeline:timelinePage,pathways,proteins,
    compounds,trials,cases:clinicalCase,evidence,sources:references,downloads,structures};
  const route = Object.hasOwn(pages,page) ? page : 'network';
  const active = {chapter:'chapters',timeline:'chapters',pathways:'network',cases:'trials'}[route] || route;
  $$('#navigation a').forEach(a => {
    if (a.hash === '#'+active) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  resizeView = undefined;
  pages[route](id,detail);
  document.title = `FTI Atlas · ${$('h1').textContent} · Benjamin Lewis`;
  const section = route === 'chapter' ? document.getElementById(`section-${detail}`) :
    page === 'network' && id && $('#substrate').value === id && $('.lab');
  if (section) {
    section.tabIndex = -1;
    section.focus({preventScroll:true});
    section.scrollIntoView();
  } else {
    view.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

$('#menu').onclick = () => menu($('#menu').getAttribute('aria-expanded') !== 'true');
$('.skip').onclick = e => {e.preventDefault();view.focus();};
document.addEventListener('keydown',e => {
  if (e.key === 'Escape' && $('#navigation').classList.contains('open')) {
    menu(false);
    $('#menu').focus();
  }
});
document.addEventListener('click',e => {
  const jump = e.target.closest('.substrate-contrast a');
  if (jump && jump.hash === location.hash && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    render();
    return;
  }
  const ref = e.target.closest('button[data-ref]');
  if (ref) {
    $('#citation-body').innerHTML = sourceInfo(sources.get(ref.dataset.ref),true);
    $('#citation').showModal();
  }
  if (e.target.closest('#navigation a')) menu(false);
  const diagram = e.target.closest('button[data-enlarge]');
  if (diagram) enlarge(diagram);
  if (e.target.matches('dialog')) {
    const box = e.target.getBoundingClientRect();
    if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) e.target.close();
  }
});
window.addEventListener('resize',() => resizeView?.());
window.addEventListener('hashchange',render);
render();
