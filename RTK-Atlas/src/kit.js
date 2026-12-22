// Each state links the highlighted region to the evidence for that particular question.
const kitRegions = {
  scf: {
    label:'Stem cell factor', site:'Arg381', position:381, title:'How does the signal cross the membrane?',
    description:'Two copies of KIT bind a stem cell factor dimer. Domains 4 and 5 face the other receptor near the membrane.',
    text:'A stem cell factor (SCF) dimer brings two KIT molecules together. Their first three domains engage SCF. The next two domains, D4 and D5, contact the other receptor near the membrane. A later study of full-length KIT resolved an asymmetric D5 interface.',
    evidence:'In mouse fibroblasts, changing Arg381 in D4 and Phe506 in D5 together eliminated detectable SCF-induced phosphorylation at Tyr703. A separate study found that SCF supported survival and growth in cultured human intestinal mast cells.',
    caution:'The crystal shows the external domains. The phosphorylation and cell growth results come from separate experiments.',
    refs:['p17662946','p36943885','p10224352','pdb2E9W'],
    links:[['structures/2E9W','Inspect KIT bound to SCF'],['structures/2E9W/381','Find the D4 contact'],['pathways/b-path-kit-scf','Follow the signal'],['experiments/b-exp-kit-scf','Inspect the experiment']]
  },
  juxtamembrane: {
    label:'Regulatory segment', site:'Trp557', position:557, title:'What keeps the kinase quiet?',
    description:'The highlighted segment immediately below the membrane can restrain the kinase. Tryptophan 557 marks one position in this segment.',
    text:'The juxtamembrane segment lies just inside the cell. It can hold the kinase in an inactive arrangement. Compare the ordered segment in sunitinib-bound KIT with the shorter region resolved beside imatinib.',
    evidence:'Investigators studied KIT variants from five gastrointestinal stromal tumors. The altered proteins showed kinase activity without added stem cell factor in the experimental system.',
    caution:'Trp557 marks the region on the reference protein. The discovery series cannot establish the effect of every change here.',
    refs:['p15123710','p19164557','pdb3G0E','pdb1T46','p9438854'],
    links:[['structures/3G0E/557','Locate Trp557 in 3G0E'],['alterations/b-alt-kit-jm','Read the tumor study'],['chapter/6/4','Compare regulatory mechanisms']]
  },
  pocket: {
    label:'Drug pocket', site:'Thr670', position:670, title:'What can an inhibitor contact tell us?',
    description:'The highlighted pocket in the intracellular kinase can bind an inhibitor. Threonine 670 lies at its edge.',
    text:'Thr670 lies at the entrance to a deeper part of the kinase pocket. In the imatinib complex, the distance from its side-chain oxygen to ligand nitrogen N13 is 2.95 Å. Switch to sunitinib and look for the same position.',
    evidence:'A surgical series found secondary KIT mutations in 7 of 15 people with acquired imatinib resistance. All seven had an initial KIT exon 11 mutation. Later models distinguished secondary changes in the ATP pocket from those in the activation loop.',
    caution:'The distance describes a reference protein. It cannot predict a patient’s response or reveal the mutations in other lesions.',
    refs:['pdb1T46','pdb3G0E','p15123710','p19164557','p15930355','p30792533'],
    links:[['structures/1T46/670','Imatinib in 1T46'],['structures/3G0E/670','Sunitinib in 3G0E'],['resistance/t-res-kit','Explore acquired resistance']]
  },
  loop: {
    label:'Activation loop', site:'Asp816', position:816, title:'What changes with D816V?',
    description:'Aspartate 816 sits in the activation loop within the kinase. D816V replaces aspartate with valine at that position.',
    text:'D816V replaces aspartate with valine in the activation loop. A study of bone marrow mast cells found that the frequency of this variant differed across subtypes of systemic mastocytosis.',
    evidence:'In the ROSA human mast cell model, cells carrying D816V grew without stem cell factor. In a separate observation, patient mast cells with D816V showed no increase in histamine release after immunoglobulin E stimulation.',
    caution:'Both drug-bound structures here contain Asp816. They locate the reference site. Neither shows the valine substitution.',
    refs:['p16741248','p24677542','pdb1T46','pdb3G0E'],
    links:[['structures/1T46/816','Locate reference Asp816'],['alterations/b-alt-kit-d816v','Check D816V evidence'],['trials/c-pioneer','Read PIONEER']]
  }
};

const kitTrials = ['c-s0033','c-peak','c-pioneer'].map(id=>D.trials.find(t=>t.id===id));

function kitSources(mode) {
  if(!mode)return kitTrials.flatMap(trial=>trial.refs);
  return ['r-uni-P10721',...kitRegions[mode].refs];
}

function renderKIT(view,cite,state) {
  const link = (route,label) => '<a class="arrow" href="#'+route+'">'+label+'</a>';
  const examples = [
    ['S0033','Which groups differed on imatinib?',
      'Investigators randomized the imatinib dose and measured tumor genotype in 428 participants. Median time to progression was 24.7 months for 283 people with KIT exon 11 changes and 16.7 months for 32 with exon 9 changes.',
      'Genotype was observed. The comparison cannot isolate the benefit of imatinib over no treatment.'],
    ['PEAK','What did the added drug change?',
      'After imatinib, the trial randomly assigned 204 participants to bezuclastinib with sunitinib and 209 to sunitinib alone. Median progression-free survival was 16.5 versus 9.2 months. The hazard ratio was 0.50 (95% confidence interval 0.39–0.65).',
      'KIT exon 9 status helped balance the groups. The trial compared regimens. Overall survival was immature at this analysis.'],
    ['PIONEER','Did patients report symptom relief?',
      'At week 24, the mean symptom score had fallen by 15.6 points with avapritinib (141 participants) and 9.2 with placebo (71 participants). Both arms received supportive care. Lower scores meant less severe symptoms.',
      'The primary outcome was symptom change. KIT D816V allele burden and serum tryptase were separate laboratory outcomes.']
  ];
  view.innerHTML=`<div class="subnav"><nav aria-label="Starting points"><a href="#home">Home</a><a href="#chapters">Chapters</a><span aria-current="page">KIT example</span></nav>
    <div>Read <a href="#chapter/2">Ch. 2</a><a href="#chapter/12">Ch. 12</a><a href="#chapter/19">Ch. 19</a></div></div>
    <header class="title-block kit-intro"><div class="kicker">Receptor example · CD117</div>
      <h1>How KIT switches on</h1>
      <p>KIT helps regulate mast cell development, blood formation and pigmentation. Start with the normal signal, then explore three regions that control kinase activity and inhibitor binding. ${cite(['r-uni-P10721'])}</p>
    </header>
    <div class="kit-example">
      <div class="kit-select" role="group" aria-label="Region of KIT">${Object.entries(kitRegions).map(([id,r],i)=>
        `<button type="button" data-kit-mode="${id}" aria-controls="kit-panel"><span>0${i+1}</span>${r.label}</button>`).join('')}</div>
      <div class="kit-focus">
        <figure><div id="kit-map" role="img"></div>
          <figcaption>Human KIT · <a href="#receptors/KIT">P10721</a> · Schematic<br>The diagram shows the ligand-bound pair for orientation. Positions use the full precursor sequence. ${cite(['r-uni-P10721'])}</figcaption>
        </figure>
        <article id="kit-panel" aria-live="polite" aria-atomic="true"></article>
      </div>
    </div>
    <section class="kit-clinical" aria-labelledby="kit-studies">
      <div class="kicker">Clinical evidence</div><h2 id="kit-studies">One receptor, three study questions</h2>
      <p>Check the disease, the treatment comparison and the outcome in each study. The outcome units differ across these examples.</p>
      <div class="kit-studies">${kitTrials.map((trial,i)=>{
        const [name,title,observation,limit]=examples[i];
        return `<article><div class="kit-study">${name}</div><strong>${trial.disease}</strong>
          <h3>${title}</h3><p>${observation} ${cite(trial.refs)}</p>
          <p class="kit-interpret">${limit}</p>
          ${link('trials/'+trial.id,'Inspect '+name)}</article>`;
      }).join('')}</div>
      <div class="kit-more">${link('chapter/19','Read KIT and PDGFRA in two diseases')}${link('resistance/t-res-kit-pair','Compare inhibitor coverage')}${link('authorizations/c-action-bezuclastinib','Check the 2026 US action')}</div>
    </section>`;

  const buttons=view.querySelectorAll('[data-kit-mode]');
  function select(mode) {
    const item=kitRegions[mode];
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.kitMode===mode));
    const map=view.querySelector('#kit-map');
    map.setAttribute('aria-label',item.description);
    map.innerHTML=kitMap(mode);
    view.querySelector('#kit-panel').innerHTML=`<div class="meta"><a href="#receptors/KIT/${item.position}">${item.site} · See sequence</a></div>
      <h2>${item.title}</h2><p>${item.text}</p><p>${item.evidence} ${cite(item.refs)}</p>
      <aside class="limit"><strong>Interpret with care</strong><p>${item.caution}</p></aside>
      <nav aria-label="Evidence for ${item.label}">${item.links.map(([path,label])=>link(path,label)).join('')}</nav>`;
    document.title=item.label+' · KIT example · RTK Atlas';
  }
  for(const b of buttons)b.addEventListener('click',()=>{
    select(b.dataset.kitMode);
    history.replaceState(null,'','#kit/'+b.dataset.kitMode);
  });
  select(Object.hasOwn(kitRegions,state)?state:'scf');
}

// Geometry here is schematic. The linked viewer uses coordinates from the individual deposits.
function kitMap(mode) {
  function zone(key,fill) {
    const active=mode===key;
    return active?'#b34127':fill;
  }
  const domain=(n,x,y,angle)=>`<g transform="translate(${x},${y}) rotate(${angle})">
    <rect x="-16.5" y="-21" width="33" height="42" rx="13" fill="url(#kit-fold)" stroke="#166f70" stroke-width="1.6"/>
    <path d="M-10 -11V9M10 11v-20" stroke="#e0f7ef" stroke-width="1.5" fill="none"/>
    <text text-anchor="middle" transform="rotate(${-angle})" y="5" fill="#ffffff" font-weight="bold">${n}</text>
    </g>`;
  const chain=`<path d="M106 36L75 78 94 116 139 151 141 196 146 242 145 259Q116 281 120 300L128 328 115 384Q102 406 73 394"
    stroke="#225370" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="133" y="216" width="23" height="38" rx="9" fill="#0c7474" stroke="#044f57" stroke-width="1.4"/>
    <path d="M136 223l17 7m-17 0 17 7m-17 0 17 7" stroke="#a4dedb" stroke-width="2.5"/>
    <path d="M144 256C146 272 110 257 112 285Q113 295 127 303" stroke="${zone('juxtamembrane','#00736e')}" stroke-width="8" stroke-linecap="round" fill="none"/>
    <g fill="url(#kit-lobe)" stroke="#264e85" stroke-width="1.6">
      <path d="M74 298Q82 276 100 287C116 294 119 279 134 285Q159 286 150 312C140 324 135 311 123 318L105 317Q91 335 79 317Q69 312 74 298Z"/>
      <path d="M104 333Q90 320 76 334Q69 356 84 365C78 388 107 383 119 381Q145 383 141 363Q157 354 150 336Q142 318 124 327Z"/>
    </g>
    <g stroke="#c9e0f3" stroke-width="2.6" fill="none" stroke-linecap="round">
      <path d="M88 300l9 9m0-13 10 10m0-10 9 9m1-8 7 7m4-8 6 7M92 339l-5 14m13-13-5 15m13-11-5 14m6 12 12-2"/>
    </g>
    <path d="M135 317Q121 326 104 322" stroke="${zone('pocket','#582c70')}" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M134 337C105 330 137 352 119 355" fill="none" stroke="${zone('loop','#f6d99a')}" stroke-width="6" stroke-linecap="round"/>`;
  const label=(key,d,x,y,txt,detail)=>`<g fill="${mode===key?'#9b321d':'#2b455b'}">
    <path d="${d}" stroke="currentColor" style="color:${mode===key?'#aa3c22':'#869ba4'}" stroke-width="${mode===key?2.4:1.2}" fill="none"/>
    ${mode===key?`<circle cx="${x}" cy="${y}" r="8" stroke="#fff" stroke-width="2" fill="#b34127"/>`:''}
    <text x="282" y="${y+4}" font-weight="${mode===key?750:500}">${txt}${detail?`<tspan x="282" dy="17">${detail}</tspan>`:''}</text></g>`;
  return `<svg viewBox="0 0 436 413" aria-hidden="true">
    <defs>
      <linearGradient id="kit-fold" x2=".9" y2=".55"><stop stop-color="#339b88"/><stop offset="1" stop-color="#066764"/></linearGradient>
      <linearGradient id="kit-lobe" x2=".3" y2="1"><stop stop-color="#6599c8"/><stop offset="1" stop-color="#30599b"/></linearGradient>
      <pattern id="kit-mem" patternUnits="userSpaceOnUse" width="11" height="28" y="221">
        <path d="M4 7v5m3-5v6m-3 9v-6m3 6v-7" stroke="#729f9e" stroke-width="1"/>
        <circle cx="5.5" cy="4" r="3.5" fill="#b4dcd3" stroke="#639595"/><circle cx="5.5" cy="24" r="3.5" fill="#b4dcd3" stroke="#639595"/>
      </pattern>
    </defs>
    <path d="M0 221H265V249H0Z" fill="url(#kit-mem)"/>
    ${mode==='scf'?'<rect x="40" y="5" width="240" height="210" rx="39" fill="#f9eee5"/>':''}
    <g>${chain}</g><g transform="translate(320,0) scale(-1,1)">${chain}</g>
    ${[[1,106,34,31],[2,74,77,0],[3,94,117,-40],[4,139,151,-7],[5,141,195,-6]].map(([n,x,y,a])=>domain(n,x,y,a)+domain(n,320-x,y,-a)).join('')}
    <g stroke="#96401b" stroke-width="1.6">
      <path d="M159 47C151 29 121 48 119 60C108 64 95 70 101 80Q101 99 127 99C143 111 164 92 160 79Z" fill="#edac77"/>
      <path d="M161 47C169 29 199 48 201 60C212 64 225 70 219 80Q219 99 193 99C177 111 156 92 160 79Z" fill="#f3c08f"/>
      <path d="M128 63l14 22m-7-27 15 23m26 5 16-23m-22 18 15-23" stroke="#fff6dc" stroke-width="4"/>
    </g>
    <path d="M155 150h10m-9 44h10" stroke="#006862" stroke-width="3" stroke-dasharray="3 2"/>
    ${label('scf','M200 64H270',200,64,'Stem cell factor','(SCF)')}
    <g fill="#37535d">
      <path d="M199 149h71M263 235h7" stroke="#869ba4" stroke-width="1.25"/>
      <text x="282" y="154">Domain 4</text><text x="282" y="240">Membrane</text>
    </g>
    ${label('juxtamembrane','M202 271H270',202,271,'Regulatory','segment')}
    ${label('pocket','M209 322H270',209,322,'Drug pocket')}
    ${label('loop','M196 354H270',196,354,'Activation loop')}
    <text x="282" y="393" font-size="14" fill="#416177">Inside the cell</text>
  </svg>`;
}
