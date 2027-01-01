// The illustrations are conceptual. Counts and citation targets come from the assay records.
function renderOpening(element, cite, state, paths) {
  const modes = {
    sequence: {label:'Sequence', heading:'An insertion in exon 20',
      result:'ERBB2 mutation', context:'Three of the four tumors with a mutation carried the illustrated YVMA insertion.',
      alt:'A second YVMA segment is inserted between alanine 775 and glycine 776 in HER2.'},
    copy: {label:'Copy number', heading:'Two DNA probes',
      result:'Gene amplification', context:'The study used a HER2 to chromosome 17 probe ratio of at least 2.',
      alt:'A schematic nucleus with more ERBB2 probe signals than chromosome 17 reference signals.'},
    stain: {label:'Protein', heading:'Staining at the membrane',
      result:'Staining score of 2+ or 3+', context:'Only 25 specimens were available for staining. The others have no result for this test.',
      alt:'A drawing of cells with colored borders indicates where a membrane stain is scored.'}
  };
  const arrows = '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6" stroke="currentColor" fill="none" stroke-width="1.7"/></svg>';
  const link = (hash, title, cls='') => '<a class="'+cls+'" href="#'+hash+'">'+title+arrows+'</a>';

  function protein() {
    return `<defs>
      <linearGradient id="rtk-turq" x1="0" y1="0" x2=".85" y2=".7">
        <stop stop-color="#b3ebd6"/><stop offset=".45" stop-color="#58bfae"/><stop offset="1" stop-color="#14897f"/>
      </linearGradient>
      <linearGradient id="rtk-blue" x1=".25" y1="0" x2=".7" y2="1">
        <stop stop-color="#b7d6fa"/><stop offset=".54" stop-color="#729edb"/><stop offset="1" stop-color="#4169a9"/>
      </linearGradient>
      <pattern id="rtk-lipid" width="12" height="36" patternUnits="userSpaceOnUse" y="141">
        <path d="M4 9v4l-1 3m5-7v7m-4 11v-7m4 7v-4l1-3" stroke="#79aca8" stroke-width="1.3" fill="none"/>
        <g stroke="#76aaa5" fill="#c0dfd9"><circle cx="6" cy="5" r="4"/><circle cx="6" cy="31" r="4"/></g>
      </pattern>
    </defs>
    <rect x="0" y="141" width="266" height="36" rx="8" fill="#edf5ef"/>
    <rect x="0" y="141" width="266" height="36" rx="8" fill="url(#rtk-lipid)"/>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M125 23C103 57 136 58 152 82S141 114 139 136V175C139 193 160 187 152 208S124 230 137 248C144 257 162 255 158 268S136 270 126 277Q117 284 96 271" fill="none" stroke="#184967" stroke-width="4"/>
      <g stroke="#155f61" stroke-width="1.8" fill="url(#rtk-turq)">
        <path d="M143 48Q133 62 114 57C86 62 70 39 85 21C92 11 105 15 115 9C133 0 161 25 143 48Z"/>
        <path d="M142 39C153 23 170 30 172 45Q187 44 192 57L213 63C221 72 190 79 174 72Q160 83 143 71Q132 65 142 54Q138 47 142 39Z"/>
        <path d="M154 81Q176 96 157 107Q147 115 125 108Q92 113 84 95C69 86 84 62 105 66Q133 58 154 81Z"/>
        <path d="M160 82Q175 69 189 81C199 94 181 103 170 109Q169 123 156 123C161 135 148 142 136 136C121 130 136 114 148 112Q142 102 163 95Z"/>
      </g>
      <g fill="none" stroke="#dcf6df" stroke-width="2.7">
        <path d="M93 29l30 10m-23-17 34 11M89 37l27 11M155 40l12 21 8-7 7 10M90 81l29-6M93 89l39-8m-28 15 37-8m35-4-4 12 8-7M152 121l-10 7"/>
      </g>
      <g fill="#2e7f82" stroke="#164e59" stroke-width="1.4">
        <rect x="131" y="136" width="16" height="47" rx="8"/>
        ${[139,147,155,163,171].map(y=>'<path d="M132 '+y+'l14 6" stroke="#b0e2d6" stroke-width="3.5"/>').join('')}
      </g>
      <g fill="url(#rtk-blue)" stroke="#274f85" stroke-width="1.8">
        <path d="M142 187Q171 178 177 195Q187 216 170 218L146 213Q124 220 110 208Q100 193 121 188Q130 181 142 187Z"/>
        <path d="M132 214Q148 222 164 223Q184 223 180 240Q172 260 150 253C130 256 110 247 115 236Q100 221 116 216Z"/>
      </g>
      <path d="M119 199l10-7m0 13 11-11m0 13 11-10m-26 31 7 13m3-12 7 15m5-14 7 13m5-12 6 10" stroke="#d7e7ff" stroke-width="3"/>
    </g>
    <g font-size="15" fill="#3c5c64">
      <text x="4" y="128">Outside</text><text x="4" y="199">Inside</text>
      <text x="4" y="64" fill="#006862" font-weight="700">HER2</text>
      <path d="M49 59h14l14-16M64 239h36l8-9" stroke="currentColor" fill="none"/>
      <text x="4" y="244" fill="#254c85" font-weight="600">Kinase</text>
    </g>`;
  }

  function inset(key) {
    if (key === 'sequence') {
      const before = D.receptors.find(r=>r.gene==='ERBB2').sequence.slice(774,776);
      const letters = before[0]+'YVMA'+before[1];
      return `
        <rect x="304" y="68" width="285" height="172" rx="12" fill="#edf3f6"/>
        <g font-size="16" font-weight="600">
          <text x="323" y="96">Flanking residues</text>
          <text x="323" y="204" fill="#9a3e27">Inserted amino acids</text>
        </g>
        <g fill="#38576d" font-size="16"><text x="323" y="120">Ala775</text><text x="510" y="120">Gly776</text></g>
        <path d="M341 126v9m210-9v9M386 178v5h122v-5" stroke="#617e87" fill="none"/>
        ${[...letters].map((a,i)=>`<g transform="translate(${323+i*42} 137)">
          <rect width="36" height="35" rx="6" fill="${i===0||i===5?'#40679c':'#b2432c'}"/>
          <text x="18" y="25" text-anchor="middle" font-family="monospace" font-size="21" font-weight="700" fill="white">${a}</text></g>`).join('')}
        <text x="323" y="225" font-size="15" fill="#4b616d">One example from exon 20</text>`;
    }
    if (key === 'copy') {
      return `<ellipse cx="446" cy="140" rx="110" ry="75" transform="rotate(-12 446 140)" fill="#dce6f5" stroke="#96adce" stroke-width="2"/>
        <ellipse cx="399" cy="158" rx="31" ry="24" fill="#c6d6ee"/>
        ${[[457,103],[475,101],[487,116],[471,135],[421,154],[397,157]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="#c34e30" stroke="white" stroke-width="1.5"/>`).join('')}
        <g fill="#006862" stroke="#fff" stroke-width="1.5"><path d="M393 106l9 9-9 9-9-9Z"/><path d="M485 164l9 9-9 9-9-9Z"/></g>
        <circle cx="327" cy="243" r="6" fill="#c34e30"/><text x="340" y="249" font-size="16">ERBB2</text>
        <path d="M421 236l8 8-8 8-8-8Z" fill="#006862"/><text x="435" y="249" font-size="16">Chromosome 17</text>`;
    }
    const cells=[[396,112],[463,112],[530,112],[363,169],[430,169],[497,169],[464,226]];
    return `<g stroke-linejoin="round">${cells.map(([x,y],i)=>`
      <g transform="translate(${x} ${y}) rotate(${[3,-1,4,0,2,-2,2][i]})">
        <path d="M0-35L30-18 30 18 0 35-30 18-30-18Z" fill="#f7e6cb" stroke="#a4612c" stroke-width="4.5"/>
        <ellipse cx="${i%2?4:-4}" cy="${i-3}" rx="10" ry="14" transform="rotate(${i*42})" fill="#717aa5" stroke="#576791" stroke-width="1.5"/>
      </g>`).join('')}</g>`;
  }

  const route = [
    ['receptors/ERBB2','Find the kinase','Locate the membrane and catalytic region on the human HER2 sequence.'],
    ['structures/1S78','Inspect the antibody','Rotate the complex to find where pertuzumab contacts HER2.'],
    ['pairs/ERBB2/r-tcga-brca','Count the overlap','Compare mutations and high-level amplification in breast tumors.']
  ];
  element.innerHTML=`<section class="rtk-opening" aria-labelledby="rtk-title">
    <div class="rtk-intro">
      <div class="rtk-label"><i></i>Biology to pharmacology</div>
      <h1 id="rtk-title">Receptor<br><em>tyrosine kinases</em></h1>
      <p>A CD117 stain localizes KIT protein. In five gastrointestinal stromal tumors, sequencing identified changes whose activity without ligand required a separate functional assay. ${cite(['p9438854'])}</p>
      <dl class="kit-readouts">
        <div><dt>Structure</dt><dd>Stem cell factor pairs two KIT ectodomains. The crystal resolves receptor contacts outside the cell. ${cite(['p17662946','pdb2E9W'])}</dd></div>
        <div><dt>Activation</dt><dd>In fibroblasts, the R381A/F506A double substitution eliminated detectable ligand-induced phosphorylation at Tyr703. ${cite(['p36943885'])}</dd></div>
        <div><dt>Clinical study</dt><dd>In S0033, median time to progression on imatinib was 24.7 months for KIT exon 11 versus 16.7 for exon 9. The trial randomized dose, while genotype was observed. ${cite(['p18955451'])}</dd></div>
      </dl>
      <div class="rtk-actions">${link('kit','KIT domains','rtk-solid')}${link('trials/c-s0033','Genotype analysis')}${link('paths','Evidence by topic')}</div>
    </div>
    <figure class="rtk-plate">
      <div class="rtk-head"><span>Fig. 01</span><strong>HER2 · One receptor, three tests</strong></div>
      <p class="rtk-parallel">HER2 illustrates the same measurement problem in lung adenocarcinoma. Protein, amplification and sequence were assessed in different subsets. Each count uses the specimens available for that assay. ${cite(['p26723242'])}</p>
      <div class="rtk-options" role="group" aria-label="Choose a HER2 test">${Object.entries(modes).map(([key,mode])=>`<button type="button" data-test-mode="${key}">${mode.label}</button>`).join('')}</div>
      <div class="rtk-scene">
        <div class="rtk-artwork" id="rtk-figure" role="img"></div>
        <div class="rtk-art-credit">
          <button type="button" class="rtk-zoom" aria-expanded="false" aria-controls="rtk-figure">Enlarge diagram</button>
          HER2 ${cite(['r-uni-P04626'])}
        </div>
      </div>
      <figcaption class="rtk-results" aria-live="polite">${Object.entries(modes).map(([key,mode])=>{
        const assay=D.assays.find(r=>r.id==='r-test-her2-'+key);
        return `<div class="rtk-result" data-result="${key}">
          <div class="rtk-count"><strong>${assay.positive}</strong><span>of ${assay.total}</span></div>
          <div><p><b>${mode.result} · ${assay.disease.toLowerCase()}</b><br>${mode.context} ${cite(['p26723242'])}</p>
          ${link('assays/'+assay.id,'Read the assay details')}</div></div>`;
      }).join('')}</figcaption>
    </figure>
  </section>
  ${paths}
  <section class="rtk-routes" aria-label="Study HER2">
    <div><h2>HER2 by assay</h2><p>Structure, binding and alterations in tumors</p></div>
    ${route.map(([to,name,desc],i)=>`<div><span>0${i+1}</span>${link(to,name)}<p>${desc}</p></div>`).join('')}
  </section>`;
  const buttons = element.querySelectorAll('[data-test-mode]');
  const art = element.querySelector('.rtk-artwork');
  const zoom = element.querySelector('.rtk-zoom');
  zoom.addEventListener('click',()=>{
    const expanded=art.classList.toggle('rtk-enlarged');
    zoom.setAttribute('aria-expanded',String(expanded));
    zoom.textContent=expanded?'Reduce diagram':'Enlarge diagram';
  });
  function show(key) {
    const mode=modes[key];
    for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.testMode===key));
    for (const caption of element.querySelectorAll('[data-result]')) {
      caption.setAttribute('aria-hidden',String(caption.dataset.result!==key));
    }
    const [x,y,dy]=key==='sequence'?[167,201,170]:[186,60,100];
    const connector=key==='copy'?'':`<path class="rtk-connector" d="M${x} ${y}H241L288 ${dy}H300" stroke="#af472b" stroke-dasharray="4 4" stroke-width="1.5" fill="none"/>
      <circle cx="${x}" cy="${y}" r="5" stroke="#fff" stroke-width="2" fill="#be4929"/>`;
    art.setAttribute('aria-label','Schematic of HER2 spanning the membrane. '+mode.alt);
    art.innerHTML=`<svg viewBox="0 0 300 290" aria-hidden="true">${protein()}${connector}</svg>
      <svg viewBox="300 0 300 290" aria-hidden="true"><text x="448" y="39" text-anchor="middle" font-size="20" font-weight="600">${mode.heading}</text>${inset(key)}</svg>`;
  }
  for (const b of buttons) b.addEventListener('click',()=>{
    const key=b.dataset.testMode;
    show(key);
    history.replaceState(null,'','#home/'+key);
  });
  show(Object.hasOwn(modes,state)?state:'sequence');
}
