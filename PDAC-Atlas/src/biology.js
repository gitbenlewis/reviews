window.PdacBiology = function({view,esc,cite,go,arrow,heading,sectionNav,picker,choose,browse,fields,limit,links,replace,byId,positionLink}){
const $=(sel,el=view)=>el.querySelector(sel);
const $$=(sel,el=view)=>Array.from(el.querySelectorAll(sel));
const anatomyRefs=['b-anatomy','b-vascular'];
const references=r=>`<div class="source-line">Sources ${cite(r.refs)}</div>`;
const organOutline='M135 172Q133 154 151 151Q165 138 183 141Q202 131 224 144C253 157 278 148 302 141Q323 126 344 128Q362 115 380 122Q404 112 418 116Q441 109 454 114Q470 103 494 110Q517 99 538 109Q562 102 575 112Q594 106 608 121Q632 128 622 146Q632 163 609 170Q597 186 575 183Q560 195 542 191Q520 212 498 205Q475 221 455 216Q438 231 414 221Q390 231 375 225Q349 239 328 228Q304 234 293 228Q274 226 263 248Q255 274 297 277Q317 272 338 259Q353 251 363 261Q373 277 354 288Q347 303 325 306Q316 319 290 318Q274 330 252 325Q231 335 211 327Q195 332 176 320Q159 319 151 300Q129 301 130 276Q113 267 122 245Q112 226 122 214Q110 199 128 188Q124 178 135 172Z';

// Round the polygons of a deterministic Voronoi tiling inside the hand-drawn
// outline. The surface lobules give the gland texture at different zoom levels.
function surface(){
  let seed=573;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const pts=[];
  for(let x=86;x<650;x+=19){
    for(let y=73;y<(x<409?377:256);y+=16){
      pts.push([x+(random()-.5)*15,y+(random()-.5)*13]);
    }
  }
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  const print=p=>p.map(x=>x.toFixed(1)).join(' ');
  return pts.map(([x,y])=>{
    let cell=[[x-28,y-28],[x+28,y-28],[x+28,y+28],[x-28,y+28]];
    for(const [a,b] of pts){
      const dx=a-x,dy=b-y,dist=dx*dx+dy*dy;
      if(dist===0||dist>2600)continue;
      const weight=p=>(p[0]-x)*dx+(p[1]-y)*dy-dist/2;
      const clipped=[];
      for(let i=0;i<cell.length;i++){
        const p=cell[i],q=cell[(i+1)%cell.length],s=weight(p),t=weight(q);
        if(s<=0)clipped.push(p);
        if((s<=0)!==(t<=0)){
          const u=s/(s-t);
          clipped.push([p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1])]);
        }
      }
      cell=clipped;
    }
    const start=mid(cell.at(-1),cell[0]);
    const d='M'+print(start)+cell.map((p,i)=>'Q'+print(p)+' '+print(mid(p,cell[(i+1)%cell.length]))).join('')+'Z';
    return `<path d="${d}" fill="url(#lobe-${random()<.4?'dark':'light'})" opacity="${(.66+random()*.33).toFixed(2)}"/>`;
  }).join('');
}

const pipeColors={
  vein:['#285478','#4d82ac','#86b4cf','#c4dfeb'],
  artery:['#9a392e','#ca5343','#e9795b','#ffc2a5'],
  bowel:['#9c5145','#c1745d','#e6a984','#f6ca9b'],
  bile:['#526d44','#779449','#b1c877','#d4e393']
};
function pipe(d,w,material){
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${pipeColors[material].map((c,i)=>`<path d="${d}" stroke="${c}" stroke-width="${w*[1,.91,.67,.25][i]}" transform="translate(${-i*w*.032} ${-i*w*.044})"/>`).join('')}
  </g>`;
}
function organDefs(){
  return `<defs>
    <radialGradient id="lobe-light" cx=".31" cy=".23" r=".89">
      <stop stop-color="#fff0c3"/><stop offset=".36" stop-color="#f6cc88"/><stop offset=".79" stop-color="#e3a157"/><stop offset="1" stop-color="#ba7641"/>
    </radialGradient>
    <radialGradient id="lobe-dark" cx=".3" cy=".29" r=".82">
      <stop stop-color="#ffdda2"/><stop offset=".42" stop-color="#efb363"/><stop offset=".83" stop-color="#cf833c"/><stop offset="1" stop-color="#b4653c"/>
    </radialGradient>
    <linearGradient id="gland-light" x1="0" y1=".12" x2=".24" y2="1">
      <stop stop-color="#fff5c3" stop-opacity=".45"/><stop offset=".43" stop-color="#fdd285" stop-opacity=".28"/>
      <stop offset=".69" stop-color="#dc893a" stop-opacity=".2"/><stop offset="1" stop-color="#962f1e" stop-opacity=".4"/>
    </linearGradient>
    <radialGradient id="spleen" cx=".65" cy=".26" r=".75">
      <stop stop-color="#d17e76"/><stop offset=".52" stop-color="#b6595b"/><stop offset=".85" stop-color="#8c4555"/><stop offset="1" stop-color="#663c51"/>
    </radialGradient>
    <clipPath id="pancreas"><path d="${organOutline}"/></clipPath>
    <clipPath id="mesenteric-window"><path d="M246 241Q268 226 293 228Q311 235 330 228L365 230V426H246Z"/></clipPath>
  </defs>`;
}
function duodenum(){
  const loop='M220 87C193 87 160 88 127 102C98 114 80 151 82 185C83 220 84 241 91 275C97 320 125 355 177 365Q263 389 334 355C369 338 375 297 405 293';
  return `<g class="duodenum" data-landmark="duodenum">
    ${pipe(loop,65,'bowel')}
    <path fill="none" stroke="#a75846" stroke-opacity=".58" stroke-linecap="round" stroke-width="2" d="M181 59Q175 65 175 72M150 66Q153 76 161 82M104 87Q110 90 117 101M74 123Q79 133 95 136M58 149Q67 154 77 153M51 192Q58 197 71 197M55 223Q61 228 72 227M58 260Q66 264 77 260M72 312Q87 305 90 298M101 351Q106 339 111 337M140 378Q143 365 152 358M186 397Q184 386 189 379M228 401L230 388M274 400Q267 392 270 382M315 392Q306 383 310 376M367 370Q351 362 347 352M398 331Q386 327 381 319"/>
    <path d="M77 135Q54 177 70 242M106 319Q135 362 214 358M315 354Q342 350 371 307" fill="none" stroke="#ffe2ba" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="221" cy="87" rx="15" ry="32" transform="rotate(5 221 87)" fill="#e0a07e" stroke="#9f5644" stroke-width="1.6"/>
    <ellipse cx="221" cy="87" rx="10" ry="24" transform="rotate(5 221 87)" fill="#9c554a" stroke="#f5ca97" stroke-width="3"/>
    <ellipse cx="406" cy="293" rx="17" ry="31" transform="rotate(-25 406 293)" fill="#dda27f" stroke="#a56249" stroke-width="1.5"/>
    <ellipse cx="406" cy="293" rx="11" ry="24" transform="rotate(-25 406 293)" fill="#884a42" stroke="#fac294" stroke-width="3"/>
  </g>`;
}
function spleen(){
  return `<g class="spleen" data-landmark="spleen">
    <path d="M598 107C610 81 663 78 695 103C732 132 759 218 714 262Q685 284 657 257C637 238 657 208 636 191Q630 184 615 186L609 174Q633 160 627 142C619 130 601 139 595 127Q591 119 598 107Z" fill="url(#spleen)" stroke="#82474d" stroke-width="2"/>
    <path d="M621 96C680 77 713 126 726 163M727 181Q737 219 713 250M682 258Q656 246 663 229" stroke="#edafa1" fill="none" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M637 116Q644 141 633 157Q631 169 646 179L655 208M640 139Q658 132 669 120M647 177L664 175L671 185" stroke="#7d3043" fill="none" stroke-width="2"/>
  </g>`;
}
function vessels(){
  return `<g class="vessel-paths">
    <g data-landmark="sma">
      ${pipe('M310 122Q322 178 319 236C317 296 326 342 346 398',19,'artery')}
      ${pipe('M330 340Q373 344 398 376M322 303Q361 301 375 314M324 323Q297 336 293 386M337 373Q365 388 367 403',7,'artery')}
    </g>
    <g data-landmark="splenic-artery">
      ${pipe('M337 106C362 126 391 81 421 100S452 64 480 89C507 112 510 67 541 90Q572 112 601 100L624 127',13,'artery')}
      ${pipe('M598 101Q625 102 644 113M607 108C601 134 619 143 638 144M614 135Q619 172 651 184',7,'artery')}
    </g>
    <g data-landmark="splenic-vein">
      ${pipe('M284 194Q354 181 417 177C482 174 549 177 616 157',17,'vein')}
      ${pipe('M591 163Q622 174 647 197M609 160Q628 161 649 149M606 159Q627 155 643 131',8,'vein')}
    </g>
    <g data-landmark="portal">
      ${pipe('M284 207Q288 185 259 136Q242 109 234 58',24,'vein')}
    </g>
    <g data-landmark="smv">
      ${pipe('M282 197C287 235 287 294 277 342Q272 375 269 409',22,'vein')}
      ${pipe('M282 308Q264 337 241 339M277 339Q299 362 304 400M273 366Q239 367 228 396',9,'vein')}
    </g>
  </g>`;
}

const mainDuct='M608 142Q580 151 544 153C507 155 485 164 455 163C414 161 384 173 347 177C311 183 284 186 262 192C222 202 202 213 175 231Q146 247 102 238';
const bileDuct='M146 42Q146 121 151 169Q156 215 122 240';
function ducts(){
  const tributaries=[
    'M577 150Q578 136 567 124M576 136L587 126','M557 152Q550 160 541 177L527 175',
    'M527 154Q525 134 539 121M526 140L508 126','M504 158Q506 172 487 193M497 182L505 191',
    'M472 162Q460 148 479 122M468 142L452 131','M450 163Q448 181 436 199M442 191L453 197',
    'M418 165Q428 143 409 131M421 151L430 133','M398 169Q400 190 382 209M394 194L403 205',
    'M365 175Q366 157 349 142M362 156L370 145','M342 178Q347 192 331 213M340 197L352 203',
    'M319 182Q319 155 302 154','M289 185Q286 198 298 214','M263 192Q249 180 255 165',
    'M236 199Q231 179 206 160M221 173L222 158','M228 203Q225 226 239 239M230 228L220 239',
    'M199 216Q184 204 185 163M185 181L170 174M185 190L201 180',
    'M184 225Q204 242 199 274Q184 286 192 306M198 267L212 251M199 274Q219 300 244 303',
    'M163 237Q171 259 150 274M158 266L169 288'
  ].join('');
  return `<g class="duct-trace" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${tributaries}" stroke="#fff1cc" stroke-width="5"/>
    <path d="${tributaries}" stroke="#5c8587" stroke-width="2.5"/>
    <g data-hit="bile">
      <path d="${bileDuct}" stroke="#fff5c9" stroke-width="14"/>
      ${pipe(bileDuct,11,'bile')}
    </g>
    <g data-hit="b-duct">
      <path d="${mainDuct}" stroke="#fff1d0" stroke-width="13"/>
      <path d="${mainDuct}" stroke="#225566" stroke-width="8.5"/>
      <path d="${mainDuct}" stroke="#79bdc7" stroke-width="4"/>
    </g>
    <circle data-landmark="opening" cx="102" cy="238" r="6" stroke="#994c34" stroke-width="2.4" fill="#e7c58c"/>
  </g>`;
}
let plateArt;
function artwork(){
  if(plateArt)return plateArt;
  plateArt=`${organDefs()}
    <path d="M65 372Q266 427 416 339T735 246M62 342Q250 395 414 320T748 226" fill="none" stroke="#8aa0a5" stroke-opacity=".16" stroke-width="1.2"/>
    ${spleen()}${duodenum()}
    <g class="posterior-vessels" id="all-vessels">${vessels()}</g>
    <g class="gland">
      <path d="${organOutline}" fill="#ba7b4a" stroke="#a46536" stroke-width="2" transform="translate(1 3)"/>
      <g clip-path="url(#pancreas)">
        <path d="${organOutline}" fill="#c37d46"/>
        ${surface()}
        <path d="${organOutline}" fill="url(#gland-light)" stroke="#bd7337" stroke-width="2"/>
        <path d="M138 166C165 153 198 140 220 152Q270 170 311 146M348 140Q397 120 457 126Q524 111 597 126"
          stroke="#ffe7b7" stroke-linecap="round" stroke-width="4" opacity=".4" fill="none"/>
      </g>
      <path d="${organOutline}" fill="none" stroke="#a56333" stroke-width="1.7"/>
    </g>
    <use href="#all-vessels" clip-path="url(#mesenteric-window)" class="front-vessels"/>
    <g class="organ-hits" clip-path="url(#pancreas)">
      <path data-hit="b-head" d="M95 100H246L248 258L176 352H95Z"/>
      <path data-hit="b-neck" d="M246 100H330V246L248 258Z"/>
      <path data-hit="b-body" d="M330 88H519V246H330Z"/>
      <path data-hit="b-tail" d="M519 88H640V246H519Z"/>
      <path data-hit="b-uncinate" d="M176 352L248 258L380 247V352Z"/>
    </g>
    ${ducts()}`;
  return plateArt;
}
const landmarks=[
  {id:'bile',name:'Common bile duct',pattern:'The common bile duct descends toward the duodenum. In this example it joins the main pancreatic duct near the bowel wall.',site:'b-head'},
  {id:'opening',name:'Duct opening',pattern:'The main duct carries pancreatic juice into the duodenum. This view shows a shared outlet with the bile duct.',site:'b-duct'},
  {id:'duodenum',name:'Duodenum',pattern:'The first segment of the small intestine curves around the pancreatic head. Its inner border meets the ducts in this view.',site:'b-head'},
  {id:'spleen',name:'Spleen',pattern:'The tail of the pancreas narrows toward the spleen on the person’s left. Nearby vessels run between the two organs.',site:'b-tail'},
  {id:'portal',name:'Portal vein',pattern:'Behind the neck of the pancreas the superior mesenteric and splenic veins join to form the portal vein.',site:'b-neck'},
  {id:'splenic-artery',name:'Splenic artery',pattern:'The winding artery runs along the upper border of the gland toward the spleen. Only selected branches are shown.',site:'b-body'},
  {id:'splenic-vein',name:'Splenic vein',pattern:'This vein runs behind the pancreatic body from the spleen toward its junction with the superior mesenteric vein.',site:'b-body'},
  {id:'smv',name:'Superior mesenteric vein',pattern:'The vein passes behind the pancreatic neck and in front of the uncinate process. Here it lies on the person’s right side of the accompanying artery.',site:'b-neck'},
  {id:'sma',name:'Superior mesenteric artery',pattern:'The artery passes behind the neck and in front of the uncinate process. This view makes the gland translucent to reveal that course.',site:'b-uncinate'}
].map(r=>({...r,refs:anatomyRefs}));
const drawings=[
  {id:'regions',name:'Regions',description:'The duodenum curves around the head at image left. The body and tail extend toward the spleen at image right.',
    markers:[
      ['b-head','Head',86,40,177,196,72,157],
      ['b-uncinate','Uncinate',126,442,239,298,207,391],
      ['b-neck','Neck',318,38,273,206,318,114],
      ['b-body','Body',506,36,391,143,472,77],
      ['b-tail','Tail',715,43,574,162,681,109],
      ['b-duct','Main duct',615,387,476,161,516,315]
    ]},
  {id:'ducts',name:'Ducts',description:'The green bile duct joins the blue pancreatic duct near the duodenum in this example. The ducts are exposed for illustration.',
    markers:[
      ['bile','Bile duct',96,45,150,127,106,102],
      ['b-duct','Main duct',415,42,368,175,415,109],
      ['opening','Duct opening',113,441,102,238,91,330],
      ['duodenum','Duodenum',542,410,370,319,422,367],
      ['spleen','Spleen',707,52,694,171,708,133]
    ]},
  {id:'vessels',name:'Vessels',description:'Vessel courses are simplified. Red marks arteries and blue marks veins. The translucent gland reveals the vessels behind the neck.',
    markers:[
      ['portal','Portal vein',110,53,253,123,183,88],
      ['splenic-artery','Splenic artery',483,38,472,84,477,65],
      ['splenic-vein','Splenic vein',661,363,536,173,586,268],
      ['smv','SMV',146,440,277,341,228,390],
      ['sma','SMA',449,437,322,309,385,355]
    ]}
];

function organPlate(){
  return `<figure class="organ-plate">
    <div class="plate-tools">
      <span>Pancreas <i>·</i> anterior view</span>
      <div role="group" aria-label="Anatomical layer">
        ${drawings.map(d=>`<button type="button" data-layer="${d.id}" aria-controls="plate-canvas">${d.name}</button>`).join('')}
      </div>
    </div>
    <div class="plate-direction" aria-hidden="true"><span>← Patient’s right</span><span>Patient’s left →</span></div>
    <div id="plate-canvas">
      <svg viewBox="0 0 800 480" role="img" aria-label="Pancreas from the front, with the patient’s right on the left of the illustration." aria-describedby="plate-caption">
        ${artwork()}<g id="leaders" aria-hidden="true"></g>
      </svg>
      <div id="plate-labels" role="group" aria-label="Select a landmark"></div>
    </div>
    <figcaption id="plate-caption"><span></span> ${cite(anatomyRefs)}</figcaption>
  </figure>`;
}
function leadLines(markers){
  const paths=markers.map(([id,,x,y,tx,ty,kx,ky])=>`<g data-leader="${id}">
    <path d="M${x} ${y}L${kx} ${ky}L${tx} ${ty}" class="leader-back"/>
    <path d="M${x} ${y}L${kx} ${ky}L${tx} ${ty}"/>
    <circle cx="${tx}" cy="${ty}" r="9.5"/><circle cx="${tx}" cy="${ty}" r="5.5"/>
  </g>`).join('');
  $('#leaders').innerHTML=paths;
  $('#plate-labels').innerHTML=markers.map(([id,name,x,y])=>{
    const extra=byId(landmarks,id);
    const label=id==='sma'||id==='smv'?name+' · '+extra.name:extra?.name;
    return `<button type="button" style="left:${x/8}%;top:${y/4.8}%" data-marker="${id}" ${extra?`aria-label="${esc(label)}"`:`data-site="${id}"`} aria-controls="site-result">${esc(name)}</button>`;
  }).join('');
}
function siteView(id,home=false,requestedLayer){
  const page=home?'home':'sites';
  view.innerHTML=(home?'':sectionNav('sites'))+
    `<section class="atlas-front ${home?'start':'site-detail'}">
      <div class="cover-text">
        ${home?`<div class="eyebrow">Spatial pathology</div>
          <h1>Pancreatic ductal <br><em>adenocarcinoma</em></h1>
          <p class="intro">The estimated probability of finding an M2-like macrophage within 20 µm of a tumor cell varied across resections. Higher proximity was associated with shorter disease-free survival. ${cite(['b-p33262135'])}</p>
          <div class="spatial-estimate">
            <strong>Adjusted HR 1.72 <span>95% CI 1.14–2.60</span></strong>
            Highest versus lowest quartile of proximity within each center. Each quartile contained 73 patients. The 292 patients in this analysis came from a cohort of 305 upfront resections.
          </div>
          <div class="start-links">${go('labs/spatial','Tissue neighborhoods','primary-button')}${arrow('chapters','All chapters')}</div>
          ${go('downloads','Guide and downloads','mobile-guide')}`:
        heading('Anatomy','Inside the pancreas','Choose a region or switch to the ducts and vessels. The plate shows selected landmarks from the front with the stomach removed from view.')}
      </div>
      ${home?`<figure class="field-example">
        <div class="eyebrow">Constructed field · No distance scale</div>
        ${window.PdacLabs.neighborhood(D.spatial[0],'all')}
        <figcaption>Orange epithelial cells, green fibroblasts and purple immune cells illustrate a community inferred from expression data. The icons have no patient coordinates or M2 assignments. The hazard ratio comes from a separate imaging study. ${cite(['b-p35902743','b-p33262135'])}</figcaption>
      </figure>
    </section>
    <section class="atlas-front site-detail">
      <div class="cover-text"><div class="eyebrow">Anatomical context</div><h2>Biopsy site and tissue composition</h2>
      <p class="intro">A needle can sample an epithelial focus or the surrounding stroma. The resulting tumor fraction affects the variants detectable in mixed DNA. ${cite(['b-p28810144','e-absolute'])}</p>
      ${arrow('labs/purity','Tumor fraction and detection')}</div>`:''}
      ${organPlate()}
      <div id="site-result" aria-live="polite"></div>
    </section>
    ${home?`<nav class="first-questions" aria-label="Explore the atlas">
      <h2>Evidence by topic</h2>
      <div>
        <a href="#specimens"><span>01 <i>·</i> Pathology</span>Biopsy findings</a>
        <a href="#variants/b-g12d"><span>02 <i>·</i> Variants</span>KRAS alleles</a>
        <a href="#labs/spatial"><span>03 <i>·</i> Tissue</span>Cellular neighborhoods</a>
        <a href="#trials"><span>04 <i>·</i> Studies</span>Trial populations</a>
      </div>
    </nav>
    <div class="first-links">${arrow('cases','Follow the '+D.cases.length+' cases')+arrow('labs','Open the interactive labs')+arrow('downloads','Save a guide or dataset')}</div>`:''}`;
  const canvas=$('#plate-canvas'),summary=$('#site-result');
  let active;
  function select(key,save){
    const prior=active||byId(drawings,requestedLayer);
    const layer=prior?.markers.some(m=>m[0]===key)?prior:drawings.find(d=>d.markers.some(m=>m[0]===key))||drawings[0];
    if(active!==layer){
      active=layer;
      canvas.dataset.mode=layer.id;
      $$('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layer===layer.id)));
      leadLines(layer.markers);
      $('#plate-caption span').textContent=layer.description;
    }
    const site=byId(D.sites,key)||byId(landmarks,key)||byId(D.sites,'b-head');
    $$('[data-marker]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.marker===site.id)));
    $$('[data-leader],[data-hit]').forEach(el=>el.classList.toggle('active',(el.dataset.leader||el.dataset.hit)===site.id));
    const parent=site.site&&byId(D.sites,site.site);
    const next=parent?['sites/'+parent.id,'Explore the '+parent.name.toLowerCase()]:home?['sites/'+site.id,'Examine this region']:null;
    summary.innerHTML=`<div class="site-card">
      <div><span class="smallcap">${parent?'Landmark':'Selected site'}</span><h2>${esc(site.name)}</h2></div>
      <p>${esc(site.pattern)} ${cite(site.refs)}</p>
      ${next?arrow(...next):''}
    </div>
    ${home||parent?'':`<div class="site-notes">${fields(site,{clue:'Finding',comparison:'Comparison'})}${limit(site)}
      ${links([['chapter/1','Read about anatomy'],['chapter/15','Imaging and staging'],['specimens','Examine a biopsy']])}</div>`}`;
    if(save)replace(page+'/'+site.id+(site.id==='b-duct'&&layer.id==='ducts'?'/ducts':''));
    if(!home)document.title=site.name+' · PDAC Atlas · Benjamin Lewis';
  }
  $('[data-layer="regions"]').parentElement.onclick=e=>{
    const b=e.target.closest('[data-layer]');
    if(!b||b.dataset.layer===active.id)return;
    const entry=byId(drawings,b.dataset.layer);
    select(entry.markers[0][0],true);
  };
  canvas.onclick=e=>{
    const button=e.target.closest('[data-marker]');
    const hit=e.target.closest('[data-hit],[data-leader],[data-landmark]');
    if(button)select(button.dataset.marker,true);
    else if(hit){
      const key=hit.dataset.hit||hit.dataset.leader||hit.dataset.landmark;
      if(active.markers.some(m=>m[0]===key))select(key,true);
    }
  };
  select(id,false);
}

function assays(id){
  browse({route:'assays',id,title:'Diagnostic tests and their limits',
    intro:'Look at the specimen and the observation before interpreting a stain or a molecular result.',
    hint:'Test or material',
    article:r=>`<div class="smallcap">Test and specimen</div><h2>${esc(r.name)}</h2>
      <p class="record-lead">${esc(r.material)}</p>
      ${fields(r,{observation:'Observation',interpretation:'Interpretation'})}
      ${limit(r)}${references(r)}${links([['specimens','Specimen examples'],['subtypes','Compare molecular classes'],
        r.id==='b-ctdna'?['labs/liquid','Read a plasma result']:['labs/purity','Explore sample purity'],['chapter/14','Read about testing']])}`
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
        ${links([['assays','Review the tests'],D.specimens[n+1]&&['specimens/'+D.specimens[n+1].id,'Next specimen'],['chapter/4','Read the pathology chapter']])}
      </article>
    </div>`;
}

function subtypes(id){
  const related={
    'b-kras':[['variants/b-g12d','KRAS variants'],['pathways/b-path-mapk','RAF and MAP kinase']],
    'b-wild':[['chapter/7','Alternative drivers'],['assays/b-rna','RNA testing']],
    'b-nrg1':[['pathways/b-path-nrg1','NRG1 signaling'],['trials/c-enrgy','NRG1 study']],
    'b-hrd':[['chapter/13','Hereditary risk and DNA repair'],['trials/c-polo','Maintenance study']],
    'b-msi':[['chapter/14','Read about testing'],['assays/b-mmr','Mismatch repair testing']]
  };
  browse({route:'subtypes',id,title:'DNA and expression subtypes',
    intro:'A DNA alteration and an expression pattern describe different dimensions of a tumor. These groups can overlap. Check which test supports each finding.',
    hint:'Gene or finding',
    article:r=>{
      const paths=['b-classical','b-basal'].includes(r.id)?
        [['chapter/11','Transcriptional states'],['labs/expression','Compare expression profiles']]:related[r.id]||[];
      return `<div class="smallcap">${esc(r.gene)}</div><h2>${esc(r.name)}</h2>
        <p class="record-lead">${esc(r.finding)}</p>${fields(r,{mechanism:'Mechanism',context:'Context',assay:'Test and interpretation'})}
        ${limit(r)}${references(r)}${links([...paths,['assays','See tests and stains']])}`;
    }
  });
}

// A change to one base is shown only for the demonstrated KRAS examples.
const codons={G12D:['GAT','Asp'],G12V:['GTT','Val'],G12R:['CGT','Arg'],G12C:['TGT','Cys']};
function codonPlate(r){
  const [triplet,amino]=codons[r.alteration],ref='GGT';
  const index=[...triplet].findIndex((c,i)=>ref[i]!==c);
  const bases=seq=>[...seq].map((b,i)=>i===index?`<mark>${b}</mark>`:`<span>${b}</span>`).join('');
  return `<figure class="codon">
    <figcaption><b>KRAS codon 12</b> · NM_004985.5 ${cite(['b-seq-kras','b-p26037647'])}</figcaption>
    <div class="triplets">
      <div><code>${bases(ref)}</code><span>Gly12</span></div>
      <span aria-hidden="true">→</span>
      <div><code>${bases(triplet)}</code><span>${amino}12</span></div>
      <p>Single-base change <strong>c.${34+index}G&gt;${triplet[index]}</strong></p>
    </div>
  </figure>`;
}
function variants(id){
  const rows=D.variants,genes=[...new Set(rows.map(r=>r.gene))];
  const initial=byId(rows,id)||byId(rows,'b-g12d');
  view.innerHTML=sectionNav('variants')+heading('Molecular biology','From gene to variant',
    'Select a gene and then a specific alteration. Read exon numbers with their transcript and check how each finding was studied.')+
    `<div class="variant-menu">
      <div role="group" aria-label="Genes">${genes.map(g=>`<button type="button" data-gene="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      ${picker('variants-select','All variants',choose(rows,r=>r.gene+' · '+r.alteration,initial.id))}
    </div>
    <div class="variant-detail">
      <div id="variant-options" class="mutation-list"></div>
      <article id="variant" aria-live="polite"></article>
    </div>`;
  const list=$('#variant-options'),article=$('#variant'),menu=$('#variants-select');
  function select(row,save){
    if(list.dataset.gene!==row.gene){
      list.dataset.gene=row.gene;
      $$('.variant-menu [data-gene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gene===row.gene)));
      list.innerHTML=`<h3>${esc(row.gene)} examples</h3>`+rows.filter(r=>row.gene===r.gene).map(r=>
        `<button type="button" data-variant="${esc(r.id)}"><b>${esc(r.alteration)}</b><span>Exon ${esc(r.exon)}</span></button>`).join('');
    }
    $$('[data-variant]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.variant===row.id)));
    const kr=row.gene==='KRAS'&&codons[row.alteration];
    const related=kr?[
      ['labs/cohorts/g-msk-all/'+row.alteration+'/allele','Inspect the allele count'],
      ['pathways/'+(row.alteration==='G12R'?'b-path-pi3k':row.alteration==='G12D'?'b-path-feedback':'b-path-mapk'),'Related pathway'],
      ['chapter/5','Read about KRAS']
    ]:[['labs/cohorts','Inspect cohort data'],['assays/b-dna','Read the test conditions']];
    menu.value=row.id;
    document.title=row.gene+' '+row.alteration+' · PDAC Atlas · Benjamin Lewis';
    article.dataset.record=row.id;
    article.innerHTML=`<div class="smallcap">${esc(row.role)}</div>
      <h2>${esc(row.gene)} ${esc(row.alteration)}</h2>
      <p class="variant-site">Exon ${esc(row.exon)} · ${esc(row.region)}</p>
      ${kr?codonPlate(row):''}
      <p class="record-lead">${esc(row.evidence)}</p>${limit(row)}${references(row)}
      ${positionLink(row)}${links(related)}`;
    if(save)replace('variants/'+row.id);
  }
  $('.variant-menu').onclick=e=>{
    const b=e.target.closest('[data-gene]');
    if(b&&b.dataset.gene!==list.dataset.gene)select(rows.find(r=>r.gene===b.dataset.gene),true);
  };
  list.onclick=e=>{
    const b=e.target.closest('[data-variant]');
    if(b)select(byId(rows,b.dataset.variant),true);
  };
  menu.onchange=()=>select(byId(rows,menu.value),true);
  select(initial,false);
}

// These symbols follow the recorded study sequence. No quantitative scale or
// inference about the strength or direction of an unmeasured interaction.
function pathwayIcons(key){
  const label=(s,x=67,y=48)=>`<text x="${x}" y="${y}">${s}</text>`;
  const membrane='<path class="membrane" d="M10 40H124M10 50H124"/>';
  const nucleus='<ellipse class="cell" cx="67" cy="43" rx="51" ry="34"/>';
  const dna='<path d="M24 55Q34 42 45 55T66 55T87 55T108 55M24 55Q34 68 45 55T66 55T87 55T108 55"/>';
  const gene=s=>nucleus+dna+label(s,67,37);
  const signal=(s,x=67,y=43)=>`<ellipse class="ligand" cx="${x}" cy="${y}" rx="26" ry="15"/>`+label(s,x,y+5);
  const protein=(s,x=67,y=44)=>`<path class="protein" transform="translate(${x} ${y})" d="M-32 -5Q-31 -22 -11 -18Q7 -30 19 -16Q37 -14 32 3Q34 18 15 18Q-2 28 -17 16Q-38 15 -32 -5Z"/>`+label(s,x,y+5);
  const ras=s=>'<path class="membrane" d="M15 12H119M15 18H119"/><path d="M62 15V32M72 15V32"/>'+protein(s,67,47);
  const blocked=svg=>svg+'<path class="strike" d="M28 73L104 13"/>';
  const pair=(a,b)=>signal(a,34,43)+signal(b,100,43)+'<path class="signal" d="M60 43H74"/>';
  const receptor=x=>`<path class="protein" transform="translate(${x} 0)" d="M-4 76V34L-16 20L-8 12L0 23L8 12L16 20L4 34V76Z"/>`;
  const up='<path class="signal" d="M119 52V23M112 31L119 23L126 31"/>';
  const down='<path class="strike" d="M119 30V59M112 51L119 59L126 51"/>';
  const cargo='<circle class="ligand" cx="56" cy="40" r="6"/><circle class="ligand" cx="70" cy="54" r="6"/><circle class="ligand" cx="79" cy="34" r="6"/>';
  const vesicle='<circle class="protein" cx="67" cy="43" r="35"/>';
  const cell='<path class="cell" d="M12 44Q8 15 39 14Q66 -2 89 15Q127 15 122 47Q120 78 89 73Q60 86 39 72Q8 72 12 44Z"/>';
  const drop='<path class="strike" d="M50 20L84 68M84 20L50 68"/>';
  const complex=membrane+receptor(46)+receptor(87);
  const uptake='<path class="membrane" d="M6 20H30C55 20 21 70 67 70S79 20 104 20H128"/>'+cargo;
  return {
    mapk:[ras('KRAS')+signal('GTP',92,67),protein('RAF'),protein('MEK'),protein('ERK')],
    pi3k:[ras('G12R'),protein('G12R',37,26)+'<path class="signal" stroke-dasharray="2 5" d="M67 30L86 44"/>'+signal('p110α',96,60),membrane+protein('PI3Kγ',67,59),uptake],
    feedback:[blocked(ras('G12D')),complex+up,blocked(complex),'<path class="strike" d="M25 15L67 45L109 72M81 72H109V44"/>'],
    tgf:[membrane+receptor(67)+signal('TGF-β',67,17),gene('SMAD4'),gene('KLF5')+down,cell+label('SOX4')+'<path class="strike" d="M43 13L50 22L39 29M86 72L77 66L84 58"/>'],
    wnt:[blocked(protein('RNF43')),membrane+receptor(37)+receptor(67)+receptor(97),membrane+receptor(67)+signal('WNT',67,15),gene('β-catenin')],
    hippo:[blocked(ras('Kras')),gene('YAP1')+up,pair('TEAD2','E2F'),gene('Cell cycle')],
    autophagy:[blocked(protein('ERK')),cell+'<path class="strike" d="M74 18L50 45H68L59 68L87 36H66Z"/>',vesicle+cargo+up,vesicle+'<circle cx="67" cy="43" r="28"/>'+cargo],
    stroma:[cell+signal('IL-1',77,38),'<path class="cell" d="M4 72C27 62 18 33 58 28Q91 26 130 13Q101 32 97 45C75 68 48 50 4 72Z"/>'+signal('LIF'),pair('JAK','STAT'),gene('Response')],
    immune:[membrane+receptor(67),protein('NBR1',50,43)+signal('MHC I',99,43),vesicle+cargo+drop,membrane+receptor(67)+down],
    nrg1:[signal('NRG1'),membrane+receptor(67)+signal('NRG1',67,16)+label('HER3',102,71),complex,protein('PI3K')]
  }[key];
}
function pathways(id){
  const row=byId(D.pathways,id)||D.pathways[0];
  const names={mapk:'MAPK',pi3k:'PI3K',feedback:'Feedback',tgf:'TGF-β',wnt:'WNT',hippo:'Hippo',autophagy:'Autophagy',stroma:'Stroma',immune:'Immunity',nrg1:'NRG1'};
  const reading={mapk:8,pi3k:8,feedback:8,tgf:9,wnt:9,hippo:9,autophagy:9,stroma:10,immune:10,nrg1:7};
  const related={
    mapk:['variants','KRAS alleles'],pi3k:['variants/b-g12r','KRAS G12R'],feedback:['variants/b-g12d','KRAS G12D'],
    stroma:['labs/spatial','Explore tissue neighborhoods'],immune:['labs/spatial','Explore tissue neighborhoods'],
    nrg1:['subtypes/b-nrg1','NRG1 fusions']
  };
  view.innerHTML=sectionNav('pathways')+heading('Cell biology','Follow a pathway','Each pathway links observations from a particular model to a proposed mechanism.')+
    `<div class="path-select">
      <div role="group" aria-label="Pathway models">${D.pathways.map(r=>`<button data-path="${esc(r.id)}" type="button" title="${esc(r.name)}">${esc(names[r.id.slice(7)])}</button>`).join('')}</div>
      ${picker('pathways-select','Pathway model',choose(D.pathways,r=>r.name,row.id))}
    </div><article id="pathway" aria-live="polite"></article>`;
  const menu=$('#pathways-select'),article=$('#pathway');
  function select(r,save){
    const key=r.id.slice(7),icons=pathwayIcons(key),n=reading[key];
    menu.value=r.id;
    $$('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.path===r.id)));
    document.title=r.name+' · PDAC Atlas · Benjamin Lewis';
    article.dataset.record=r.id;
    article.innerHTML=`<h2>${esc(r.name)}</h2><p>${esc(r.stimulus)}</p>
      <figure><ol class="path-strip">${r.steps.map((s,i)=>`<li>
        <span class="step-no">0${i+1}</span><svg viewBox="0 0 134 86" aria-hidden="true">${icons[i]}</svg>
        <b>${esc(s)}</b></li>`).join('')}</ol>
        <figcaption>Arrows show the order of events or comparisons in this model. Some steps are indirect or inferred. ${cite(r.refs)}</figcaption></figure>
      <div class="path-evidence">${fields(r,{model:'System studied',evidence:'Observed evidence'})}${limit(r)}</div>
      ${links([['chapter/'+n,'Read chapter '+n],related[key]])}`;
    if(save)replace('pathways/'+r.id);
  }
  $('.path-select').onclick=e=>{
    const b=e.target.closest('[data-path]');
    if(b)select(byId(D.pathways,b.dataset.path),true);
  };
  menu.onchange=()=>select(byId(D.pathways,menu.value),true);
  select(row,false);
}
return {home:(id,layer)=>siteView(id,true,layer),sites:(id,layer)=>siteView(id,false,layer),assays,specimens,subtypes,variants,pathways,landmarks};
};
