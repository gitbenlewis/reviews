window.GistBiology = function({view,esc,cite,go,arrow,heading,sectionNav,picker,choose,browse,fields,limit,links,replace,byId,positionLink}) {
const $=(key,el=view)=>el.querySelector(key);
const $$=(key,el=view)=>Array.from(el.querySelectorAll(key));

// A single ordered curve runs from the cecum to the sigmoid colon. Sample at
// roughly equal arc lengths so the folds continue around both flexures.
function colon(){
  const knots=[[190,355],[186,332],[182,293],[184,257],[180,231],[190,209],[211,206],[243,218],[279,225],[316,225],[355,219],[392,207],[424,193],[443,202],[447,225],[443,260],[445,299],[439,342],[433,371],[412,392],[385,395],[361,385],[336,389],[326,405],[308,417]];
  const points=[knots[0]];
  let length=0,last=knots[0];
  for(let i=0;i<knots.length-1;i++){
    const [a,b,c,d]=[-1,0,1,2].map(j=>knots[Math.max(0,Math.min(knots.length-1,i+j))]);
    for(let j=1;j<=24;j++){
      const t=j/24;
      const p=[0,1].map(k=>b[k]+.5*t*((c[k]-a[k])+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))));
      length+=Math.hypot(p[0]-last[0],p[1]-last[1]);
      if(length>=2){points.push(p);length-=2;}
      last=p;
    }
  }
  const coord=v=>v.toFixed(1);
  const side=(i,across,along=0)=>{
    const before=points[Math.max(0,i-2)],after=points[Math.min(points.length-1,i+2)];
    const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy);
    return coord(points[i][0]+(dx*along-dy*across)/len)+' '+coord(points[i][1]+(dy*along+dx*across)/len);
  };
  const row=points.map((_,i)=>i),centers=row.filter(i=>i%10===4);
  return `<path d="M${row.map(i=>side(i,0)).join('L')}" fill="none" stroke="#9f5255" stroke-width="32" stroke-linecap="round"/>
    ${centers.map(i=>{
      const [x,y]=points[i],p=points[i-2];
      const angle=Math.atan2(y-p[1],x-p[0])*180/Math.PI;
      return `<ellipse cx="${coord(x)}" cy="${coord(y)}" rx="17.7" ry="19.2" fill="url(#colon-fold)" stroke="#9c5958" stroke-width="1.1" transform="rotate(${angle} ${coord(x)} ${coord(y)})"/>`;
    }).join('')}
    <path d="M${row.map(i=>side(i,0)).join('L')}" fill="none" stroke="#e9a68a" stroke-width="15" stroke-opacity=".48" stroke-linecap="round"/>
    ${row.filter(i=>i%10===9).map(i=>`<path d="M${side(i,-13)}Q${side(i,-7,2)} ${side(i,-3,-1)}M${side(i,14)}Q${side(i,10,-2)} ${side(i,5,0)}" stroke="#a45a56" stroke-opacity=".67" stroke-width="1.1" fill="none"/>`).join('')}
    <path d="M${row.map(i=>side(i,-3)).join('L')}" fill="none" stroke="#fff2d6" stroke-width="2.6" opacity=".66" stroke-linecap="round"/>`;
}
function digestivePlate(){
  function tube(d,w,color){
    const pairs={
      rose:['#994b4f','#ca7270','#e69482','#f3b5a0','#ffd5ac'],
      peach:['#ac5a4c','#db856a','#efa47f','#ffc598','#ffdfb7'],
      pink:['#914952','#b95e66','#da8184','#f0a69c','#ffc2ac']
    }[color];
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${pairs.map((c,i)=>`<path d="${d}" stroke="${c}" stroke-width="${[1,.9,.73,.43,.1][i]*w}" transform="translate(${-i*.039*w} ${-i*.041*w})" opacity="${i===4?.8:1}"/>`).join('')}</g>`;
  }
  return `<defs>
    <radialGradient id="colon-fold" cx=".36" cy=".26" r=".8">
      <stop stop-color="#ffd7ad"/><stop offset=".43" stop-color="#f8b18d"/><stop offset=".81" stop-color="#cf796b"/><stop offset="1" stop-color="#a55355"/>
    </radialGradient>
    <radialGradient id="stomach-fill" cx=".67" cy=".35" r=".71">
      <stop stop-color="#ffc9ad"/><stop offset=".34" stop-color="#f6a88d"/><stop offset=".68" stop-color="#dc726c"/><stop offset="1" stop-color="#9c4754"/>
    </radialGradient>
    <linearGradient id="esophagus-fill" x1="0" x2="1" y1="0" y2="0">
      <stop stop-color="#a35c5c"/><stop offset=".29" stop-color="#f6b199"/><stop offset=".5" stop-color="#ec9884"/><stop offset="1" stop-color="#b85361"/>
    </linearGradient>
    <linearGradient id="rectal-fill" x1="0" x2="1" y1="0" y2="0">
      <stop stop-color="#aa5155"/><stop offset=".41" stop-color="#e99a84"/><stop offset=".84" stop-color="#c77165"/><stop offset="1" stop-color="#9a4b51"/>
    </linearGradient>
  </defs>
  <path d="M174 49C151 113 149 154 148 211C147 285 147 320 165 365Q190 427 275 461M460 48C485 130 485 192 481 263C479 303 481 340 467 368Q434 430 346 462"
    stroke="#b49b8a" stroke-opacity=".32" fill="none" stroke-width="1.5"/>
  <ellipse cx="315" cy="251" rx="171" ry="199" fill="#f2e6dc" opacity=".44"/>
  <path d="M221 219Q191 303 204 344C216 413 379 415 416 354Q447 287 417 207Z" fill="#b75f50" opacity=".48"/>
  <g data-organ="b-rectum">
    <path d="M295 411Q282 439 299 460L301 476Q310 480 319 476L320 460Q335 442 322 407Z" stroke="#934656" stroke-width="1.1" fill="url(#rectal-fill)"/>
    <path d="M302 425Q293 439 306 461M314 427Q326 435 315 460" fill="none" stroke="#efb49a" stroke-width="2.1"/>
  </g>
  <g data-organ="b-duodenum">
    ${tube('M259 130C231 118 209 126 210 152C210 178 223 195 249 196L286 195C309 196 303 169 322 176Q339 181 340 204',27,'peach')}
  </g>
  <g data-organ="b-small-bowel">
    ${tube('M340 204C348 228 372 235 392 221C412 206 433 232 413 247C389 268 368 245 347 251C322 257 318 282 294 279C266 275 279 250 249 240C217 229 200 248 215 267C228 282 252 268 257 300C263 333 297 294 322 308C343 322 386 304 419 291Q437 285 441 258',27,'rose')}
    ${tube('M441 258C415 281 368 274 344 302C325 320 360 345 384 332Q427 295 420 327C414 353 389 368 368 365C339 362 346 332 316 335Q283 334 314 360C333 387 289 396 275 368C266 353 277 332 246 335C216 339 207 330 191 315',27,'rose')}
    ${tube('M191 315C212 321 227 294 239 307C264 328 261 357 240 363C217 369 207 334 186 344',27,'rose')}
  </g>
  <g data-organ="b-colon">
    ${tube('M187 355Q174 379 193 390Q198 397 194 401',7,'pink')}
    ${colon()}
  </g>
  <g data-organ="b-esophagus">
    <path d="M302 9Q299 42 308 72L334 79Q320 40 324 9Q314 4 302 9Z" fill="url(#esophagus-fill)" stroke="#9a4c59" stroke-width="1.2"/>
    <path d="M311 13Q308 43 318 73" fill="none" stroke="#f7bd9f" stroke-width="1.8"/>
    <ellipse cx="313" cy="9" rx="11" ry="3" fill="#a25559" stroke="#edaa92" stroke-width="1.5"/>
  </g>
  <g data-organ="b-stomach">
    <path d="M307 66Q310 77 306 91C302 111 285 111 269 114Q254 115 242 120Q234 131 247 143C268 142 282 152 306 162C345 182 382 169 403 141C426 111 419 69 394 54C373 41 350 44 337 59Q332 65 329 70Q319 74 307 66Z" stroke="#a04a51" stroke-width="1.5" fill="url(#stomach-fill)"/>
    <path d="M253 120Q266 125 258 140M299 106Q322 99 325 76M348 59Q362 53 376 60"
      stroke="#ffd0ac" fill="none" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M246 139C287 138 310 170 354 164Q392 159 409 120M291 150Q283 145 281 136M325 162Q316 159 309 142M353 164Q366 157 375 144M391 149Q401 136 399 123"
      fill="none" stroke="#b34448" stroke-width="1.3" opacity=".72"/>
    <path d="M321 103Q344 83 341 67M334 90L349 88 354 81M377 158Q390 144 387 131"
      fill="none" stroke="#ad4b60" stroke-width="1.3" opacity=".68"/>
  </g>`;
}
const sites=[
  ['b-esophagus','Esophagus','left',44,311,38],
  ['b-stomach','Stomach','right',105,371,101],
  ['b-duodenum','Duodenum','left',151,210,153],
  ['b-small-bowel','Jejunum / ileum','left',306,300,277],
  ['b-colon','Colon','right',256,444,257],
  ['b-rectum','Rectum','right',435,310,439]
];
function anatomy(){
  const anchors=sites.filter(([id])=>byId(D.sites,id));
  return `<figure class="tract-plate">
    <div class="tract-header"><span>Plate 01</span><b>Select a site</b></div>
    <div class="tract-canvas">
      <svg viewBox="0 0 630 490" role="img" aria-label="Digestive tract viewed from the front. The esophagus meets the stomach, which connects through the duodenum to the rest of the small intestine. The colon surrounds the intestinal loops and leads to the rectum.">
        ${digestivePlate()}
        ${anchors.map(([id,name,side,y,x,yh])=>{
          const l=side==='left'?1:-1,b=side==='left'?133:497;
          return `<g data-organ="${id}" class="tract-leader" aria-hidden="true">
            <path d="M${b} ${y}H${b+l*26}L${x-l*14} ${yh}H${x}"/>
            <circle cx="${x}" cy="${yh}" r="9"/>
            <circle cx="${x}" cy="${yh}" r="4"/>
          </g>`;
        }).join('')}
      </svg>
      <div role="group" aria-label="Anatomical site">
        ${anchors.map(([id,name,side,y])=>`<button type="button" class="tract-key ${side}" style="top:${100*y/490}%" data-site="${id}" aria-controls="site-result">${name}</button>`).join('')}
      </div>
    </div>
    <figcaption>Anterior view · Schematic · Markers indicate sites ${cite(['b-anatomy'])}</figcaption>
  </figure>`;
}

function siteView(id,home=false){
  view.innerHTML=(home?'':sectionNav('sites'))+
    `<section class="site-page ${home?'start':'site-detail'}">
      <div class="site-copy">
        ${home?`<div class="eyebrow">Sarcoma biology</div>
          <h1>Gastrointestinal<br><em>stromal tumors</em></h1>
          <p class="intro">All 44 esophageal leiomyomas in one series contained CD117-positive cells. The diagnostic distinction is <em>which cells stained</em>. ${cite(['b-p25487836'])}</p>
          <div class="stain-pair" role="group" aria-label="Two fictional spindle cell specimens">
            <section><h2>Scattered cells</h2>In an esophageal mass, the spindle cell fascicles express desmin and actin. The CD117 signal comes from admixed mast cells and Cajal cells.
            ${arrow('specimens/b-specimen-muscle','Esophageal specimen')}</section>
            <section><h2>Lesional cells</h2>Diffuse CD117 and DOG1 in a jejunal tumor support GIST. A limited DNA assay can still miss a KIT deletion across an exon boundary.
            ${arrow('specimens/b-specimen-coverage','Jejunal specimen')}</section>
          </div>
          <small>Two fictional specimens · Staining alone cannot establish genotype or drug sensitivity. ${cite(['b-p19606013','b-p33258138'])}</small>
          <div class="start-links">${go('chapter/1','Cell of origin','primary-button')}${arrow('chapters','All chapters')}</div>
          ${go('downloads','Field guide and downloads','mobile-guide')}`:
          heading('Anatomy','Sites of origin','Explore the pattern at each site and the limits of the comparison. The markers show anatomical locations. Their size does not represent frequency.')}
      </div>
      ${anatomy()}
      <div id="site-result" aria-live="polite"></div>
    </section>
    ${home?`<nav class="study-routes" aria-label="Explore the atlas">
      <div><h2>Evidence by topic</h2></div>
      <div><b>01 / Pathology</b>${arrow('specimens','Tumor morphology and stains')}<p>Fictional specimens illustrate how stains support a differential diagnosis.</p></div>
      <div><b>02 / Drivers</b>${arrow('variants','Variants by exon')}<p>KIT and PDGFRA alterations across protein domains.</p></div>
      <div><b>03 / Clinical studies</b>${arrow('trials','Trial designs and results')}<p>The population, comparison and endpoint in each study.</p></div>
    </nav>
    <div class="start-extras">${arrow('cases','Follow the six cases')+arrow('labs','Open the interactive labs')+arrow('downloads','Get the field guide')}</div>`:''}`;
  function select(id,save){
    const site=byId(D.sites,id)||byId(D.sites,'b-stomach');
    $$('[data-site]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.site===site.id)));
    $$('[data-organ]').forEach(g=>g.classList.toggle('active',g.dataset.organ===site.id));
    const target=home?'sites/'+site.id:'chapter/1';
    $('#site-result').innerHTML=`<div class="site-state">
      <div><span class="smallcap">Selected site</span><h2>${esc(site.name)}</h2></div>
      <p>${esc(site.pattern)} ${cite(site.refs)}</p>
      ${home?arrow(target,'Examine this site'):''}
      </div>
      ${home?'':`<div class="site-notes">${fields(site,{clue:'Site features',comparison:'Compare sites'})}${limit(site)}
      ${links([['chapter/1','Read about the cell of origin'],['specimens','Inspect a specimen'],['labs/risk','Explore recurrence classifications']])}</div>`}`;
    if(save)replace((home?'home':'sites')+'/'+site.id);
    if(!home)document.title=site.name+' · GIST Atlas · Benjamin Lewis';
  }
  $('.tract-canvas').onclick=e=>{
    const hit=e.target.closest('[data-site],[data-organ]');
    if(hit)select(hit.dataset.site||hit.dataset.organ,true);
  };
  select(id,false);
}

const references=r=>`<div class="source-line">Sources ${cite(r.refs)}</div>`;
function assays(id){
  browse({route:'assays',id,title:'Diagnostic tests and their limits',
    intro:'Look at the specimen and the observation before interpreting a stain or a molecular result.',
    hint:'Test or material',
    article:r=>`<div class="smallcap">Test and specimen</div><h2>${esc(r.name)}</h2>
      <p class="record-lead">${esc(r.material)}</p>
      ${fields(r,{observation:'Observation',interpretation:'Interpretation'})}
      ${limit(r)}${references(r)}${links([['specimens','Specimen examples'],['subtypes','Compare molecular subtypes']])}`
  });
}
function specimens(id){
  const row=byId(D.specimens,id)||D.specimens[0],n=D.specimens.indexOf(row);
  view.innerHTML=sectionNav('specimens')+heading('Pathology','Specimen interpretation','These fictional reports pair the findings in each specimen with the evidence for an interpretation and its limits.')+
    `<div class="specimens">
      <div class="slides"><nav aria-label="Fictional specimens">${D.specimens.map((s,i)=>
        `<a href="#specimens/${esc(s.id)}" ${s===row?'aria-current="page"':''}><span>${i+1}</span>${esc(s.name)}</a>`).join('')}</nav>
        <div class="specimen-label"><div class="smallcap">Fictional specimen ${n+1}</div><h2>${esc(row.name)}</h2>
          <p>${esc(row.presentation)}</p>${fields(row,{findings:'Reported findings'})}${references(row)}
        </div>
      </div>
      <article data-record="${esc(row.id)}">
        <h2>${esc(row.interpretation)}</h2><p>${esc(row.explanation)}</p>
        ${links([['assays','Review the tests'],D.specimens[n+1]&&['specimens/'+D.specimens[n+1].id,'Next specimen'],['chapter/2','Read the pathology chapter']])}
      </article>
    </div>`;
}
const molecular={
  'b-kit':['b-path-kit',4],'b-pdgfra':['b-path-pdgfra',5],
  'b-sdh':['b-path-sdh',6],'b-nf1':['b-path-nf1',7]
};
function subtypes(id){
  browse({route:'subtypes',id,title:'Molecular subtypes',
    intro:'Compare the evidence for each group, how it is detected and which findings remain unexplained.',hint:'Gene or finding',
    article:r=>{
      const [pathway,n]=molecular[r.id]||[null,7];
      const gene=D.variants.find(v=>v.gene.toLowerCase()===r.id.slice(2));
      return `<div class="smallcap">${esc(r.gene)}</div><h2>${esc(r.name)}</h2>
        <p class="record-lead">${esc(r.finding)}</p>${fields(r,{mechanism:'Mechanism',context:'Clinical context',assay:'Test and interpretation'})}
        ${limit(r)}${references(r)}${links([
          gene&&['variants/'+gene.id,gene.gene+' map'],pathway&&['pathways/'+pathway,'Open the pathway'],
          ['chapter/'+n,'Read chapter '+n],['assays','See tests and stains']
        ])}`;
    }
  });
}

// Each marker stands for an exon in the curated table. It carries no length or
// frequency encoding. A second choice distinguishes variants at the same exon.
function variants(id){
  const rows=D.variants;
  const genes=[...new Set(rows.map(r=>r.gene))];
  function track(gene){
    const group=rows.filter(r=>r.gene===gene);
    const exons=[...new Set(group.map(r=>r.exon))].sort((a,b)=>Number(a)-Number(b));
    return `<div class="exon-track"><h2>${esc(gene)}</h2>
      <div class="exon-points" role="group" aria-label="${esc(gene)} exons">
      ${exons.map(ex=>{
        const entry=group.find(r=>r.exon===ex);
        return `<button type="button" data-gene="${esc(gene)}" data-exon="${esc(ex)}" aria-label="${esc(gene)} exon ${esc(ex)}"
          data-id="${esc(entry.id)}" aria-controls="variant-options"><span>${esc(ex)}</span></button>`;
      }).join('')}</div></div>`;
  }
  const label=r=>r.gene+' · Exon '+r.exon+' · '+r.alteration+' · '+r.role;
  view.innerHTML=sectionNav('variants')+heading('Variant map','Locate the alteration','Select an exon in KIT or PDGFRA, then compare the examples at that exon. Each record preserves the setting in which the alteration was described.')+
    `<figure class="exon-plate">
      <div class="map-bar"><div class="smallcap">Selected exons · In sequence order</div>
        ${picker('variants-select','Go to variant',choose(rows,label,id))}</div>
      ${genes.map(track).join('')}
      <figcaption>Exons are equally spaced. Gaps in numbering indicate omitted exons. Marker size carries no information about frequency or exon length.</figcaption>
    </figure>
    <div class="variant-detail">
      <section id="variant-options" aria-label="Examples at this exon"></section>
      <article id="variant" aria-live="polite"></article>
    </div>`;
  const menu=$('#variants-select'),choices=$('#variant-options'),article=$('#variant');
  function select(row,save){
    const {gene,exon}=row;
    const same=rows.filter(r=>r.gene===gene&&r.exon===exon);
    const target=positionLink(row),pathway=molecular['b-'+gene.toLowerCase()];
    menu.value=row.id;
    document.title=gene+' '+row.alteration+' · GIST Atlas · Benjamin Lewis';
    $$('[data-exon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gene===gene&&b.dataset.exon===exon)));
    if(!byId(same,article.dataset.record)){
      choices.innerHTML=`<h3>${esc(gene)} exon ${esc(exon)}</h3>
        ${same.map(r=>`<button type="button" data-variant="${esc(r.id)}" aria-controls="variant">
          <b>${esc(r.alteration)}</b><span>${esc(r.role)}</span></button>`).join('')}`;
    }
    $$('[data-variant]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.variant===row.id)));
    article.dataset.record=row.id;
    article.innerHTML=`<div class="smallcap">${esc(row.role)}</div>
      <h2>${esc(gene)} ${esc(row.alteration)}</h2>
      <p class="variant-site">Exon ${esc(exon)} · ${esc(row.region)}</p><p class="record-lead">${esc(row.evidence)}</p>
      ${limit(row)}${references(row)}${target}
      ${links([['subtypes/b-'+gene.toLowerCase(),gene+' context'],['pathways/'+pathway[0],'Signaling'],!target&&['labs/structures','Browse kinase structures'],['labs/evolution','Resistance over time']])}`;
    if(save)replace('variants/'+row.id);
  }
  $('.exon-plate').onclick=e=>{
    const b=e.target.closest('[data-exon]');
    if(b)select(byId(rows,b.dataset.id),true);
  };
  choices.onclick=e=>{
    const b=e.target.closest('[data-variant]');
    if(b)select(byId(rows,b.dataset.variant),true);
  };
  menu.onchange=()=>select(byId(rows,menu.value),true);
  select(byId(rows,id)||rows[0],false);
}

// The icons name the steps of each source-derived model. They do not encode
// structural coordinates, kinetics, molecular counts or interaction strengths.
function pathwayIcons(path){
  const text=(x,y,label)=>`<text x="${x}" y="${y}">${label}</text>`;
  const circle=(x,y,r,cls='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  const cross=(x,y)=>`<path d="M${x-9} ${y-9}l18 18m0-18-18 18" class="strike"/>`;
  const bead=(x,y,w,h,cls='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(10,h/2)}" class="${cls}"/>`;
  const protein=(name,w=64,x=67,y=43)=>bead(x-w/2,y-16,w,32,'protein')+text(x,y+5,name);
  const chain=(name1,name2)=>protein(name1,57,37,28)+protein(name2,57,96,59)+'<path d="M40 44v15h23m-7-6 7 6-7 6"/>';
  const signal=(name)=>protein(name)+`<path class="signal" d="M40 18l-4-7M65 16V5m24 13 5-7M41 67l-4 7M65 69v10m24-12 5 7"/>`;
  const cells=`<g class="cells">${[[32,48],[53,23],[66,56],[88,34],[107,59]].map(([x,y])=>circle(x,y,15)+circle(x-1,y-2,5,'nucleus')).join('')}</g>`;
  if(path==='b-path-scf'){
    const ligand=`<path d="M62 16H72"/><path class="ligand" d="M59 7Q45 8 48 17C53 29 65 26 65 16Q65 6 59 7ZM74 7C68 5 67 18 70 22C75 30 91 18 83 11Q80 7 74 7Z"/>`;
    function kit(step){
      if(!step)return `<g transform="translate(-56 12) scale(1.85)">${ligand}</g>`;
      const hot=step===1?'ligand':'protein',low=step===2?'ligand':'protein';
      const x=step===1?56:62;
      const one=`<path d="M43 10L43 22 53 31 ${x} 42V64L53 76"/>${circle(43,10,5,hot)+circle(43,22,5,hot)+circle(53,31,5,hot)+circle(x,42,5,low)+circle(x,54,5,low)}
        ${bead(45,68,14,12,'protein')}${step===3?circle(36,75,8,'ligand')+text(36,80,'P'):''}`;
      return `<path class="membrane" d="M14 64H120"/>${ligand}${one}
        <g transform="translate(134 0) scale(-1 1)">${one.replace(text(36,80,'P'),'')}</g>${step===3?text(98,80,'P'):''}`;
    }
    return [0,1,2,3].map(kit);
  }
  const strand=`<path d="M9 51Q23 29 37 51T65 51T93 51T121 51M9 51Q23 73 37 51T65 51T93 51T121 51"/>
    ${[19,26,48,55,76,83,104,111].map(x=>`<path d="M${x} 43v16"/>`).join('')}`;
  const methyl=x=>`<path d="M${x} 40V28"/>`+circle(x,21,6,'ligand');
  const express=gene=>strand+`<path class="signal" d="M64 39V22h45m-7-6 7 6-7 6"/>`+text(41,27,gene);
  const tf=gene=>strand+protein(gene,56,66,30);
  const kinase=open=>`<path class="protein" d="M34 34Q24 10 55 7Q90 5 96 21L83 34L59 31L49 38Z
      M41 45Q32 67 52 74Q78 84 102 63L93 41L73 46L61 40Z"/>
      <path class="strike" d="${open?'M86 37Q118 40 107 61':'M88 37Q60 53 46 35'}"/>`;
  switch(path){
    case 'b-path-kit':return [
      `<path d="M21 12H111M21 19H111M65 8V25Q77 38 68 49"/>${protein('KIT',61,67,62)}${circle(69,34,6,'ligand')}`,
      kinase(true),signal('KIT'),cells];
    case 'b-path-pdgfra':return [text(67,48,'D842V')+`<path class="signal" d="M32 32V24H99V32M32 55V63H99V55"/>`,kinase(false)+cross(62,38),kinase(true),signal('PDGFRA')];
    case 'b-path-etv1':return [signal('KIT'),signal('MAPK'),tf('ETV1'),express('KIT')];
    case 'b-path-sdh':return [protein('II',47)+cross(88,28),
      [[45,19],[79,24],[58,42],[93,51],[37,63],[72,68]].map(([x,y])=>circle(x,y,8,'ligand')).join(''),
      strand+methyl(50)+cross(74,22),strand+methyl(23)+methyl(51)+methyl(79)+methyl(107)];
    case 'b-path-insulator':return [strand+methyl(52)+methyl(79),tf('CTCF')+cross(95,17),
      `<path d="M12 65H44C101 65 96 10 64 10C32 10 29 65 90 65H122"/>${circle(47,62,7,'protein')+circle(81,62,7,'ligand')}`,express('FGF4')];
    case 'b-path-nf1':return [protein('NF1')+cross(97,25),protein('RAS',60,46,42)+bead(76,30,42,25,'ligand')+text(97,47,'GTP'),chain('RAF','MEK'),signal('ERK')];
    case 'b-path-pi3k':return [protein('KIT')+circle(91,27,7,'ligand'),protein('KIT',52,41,34)+protein('PI3K',56,92,51),signal('AKT'),cells];
  }
}
function pathways(id){
  const row=byId(D.pathways,id)||D.pathways[0];
  view.innerHTML=sectionNav('pathways')+heading('Signal and mechanism','Trace a pathway','Choose a model and follow it from left to right or top to bottom. Check which links the experiment can establish.')+
    `<div class="path-select">${picker('pathways-select','Pathway model',choose(D.pathways,r=>r.name,row.id))}
      <div role="group" aria-label="Pathway models">${D.pathways.map(r=>`<button data-path="${esc(r.id)}" type="button" title="${esc(r.name)}">${r.id==='b-path-insulator'?'CTCF':esc(r.id.slice(7).toUpperCase())}</button>`).join('')}</div>
    </div><article id="pathway" aria-live="polite"></article>`;
  const menu=$('#pathways-select'),article=$('#pathway');
  function select(r,save){
    const icons=pathwayIcons(r.id);
    menu.value=r.id;
    $$('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.path===r.id)));
    const subtype=['sdh','insulator'].includes(r.id.slice(7))?'sdh':
      ['pdgfra','nf1'].includes(r.id.slice(7))?r.id.slice(7):'kit';
    document.title=r.name+' · GIST Atlas · Benjamin Lewis';
    article.dataset.record=r.id;
    article.innerHTML=`<h2>${esc(r.name)}</h2><p>${esc(r.stimulus)}</p>
      <figure><ol class="path-strip">${r.steps.map((s,i)=>`<li>
        <span class="step-no">0${i+1}</span>${icons?.[i]?`<svg viewBox="0 0 134 86" aria-hidden="true">${icons[i]}</svg>`:''}
        <b>${esc(s)}</b></li>`).join('')}</ol>
        <figcaption>Arrows may span indirect or inferred steps. ${cite(r.refs)}</figcaption></figure>
      <div class="path-evidence">${fields(r,{model:'System studied',evidence:'Observed evidence'})}${limit(r)}</div>
      ${links([['subtypes/b-'+subtype,'Related subtype'],['chapter/8','Explore experimental evidence']])}`;
    if(save)replace('pathways/'+r.id);
  }
  $('.path-select').onclick=e=>{
    const b=e.target.closest('[data-path]');
    if(b)select(byId(D.pathways,b.dataset.path),true);
  };
  menu.onchange=()=>select(byId(D.pathways,menu.value),true);
  select(row,false);
}
return {home:id=>siteView(id,true),sites:id=>siteView(id),assays,specimens,subtypes,variants,pathways};
};
