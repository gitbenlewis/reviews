window.RccKidney=(()=>{
'use strict';

// The reader and sampling lab share the same section plane and core coordinates.
const outline='M315 25C407 7 486 68 486 147C486 185 460 202 432 212C395 225 375 239 375 270C375 309 417 319 438 341C472 377 461 434 420 477C365 533 266 548 198 489C140 438 120 355 126 264C132 163 204 46 315 25Z';
const mass='M148 93C156 71 172 64 191 58C203 30 232 25 257 36C283 26 313 43 319 70C344 85 351 121 331 145C336 173 315 194 292 199C274 222 241 227 213 211C185 215 160 196 157 172C128 153 127 119 148 93Z';
const cores=[['A',190,110],['B',279,90],['C',247,174]];
const renalDefs=`<defs>
  <radialGradient id="renal-cortex" cx=".38" cy=".33" r=".73">
    <stop stop-color="#ffdbc2"/><stop offset=".48" stop-color="#f7a680"/>
    <stop offset=".84" stop-color="#db7064"/><stop offset="1" stop-color="#9f394c"/>
  </radialGradient>
  <linearGradient id="renal-coat" x2=".3" y2="1">
    <stop stop-color="#b8444b"/><stop offset=".48" stop-color="#983246"/><stop offset="1" stop-color="#602538"/>
  </linearGradient>
  <linearGradient id="renal-medulla" x2=".2" y2="1">
    <stop stop-color="#913348"/><stop offset=".27" stop-color="#b5494f"/>
    <stop offset=".76" stop-color="#eb886f"/><stop offset="1" stop-color="#ffc6a0"/>
  </linearGradient>
  <radialGradient id="renal-sinus" cx=".63" cy=".48" r=".65">
    <stop stop-color="#fff0c2"/><stop offset=".8" stop-color="#ffd89e"/><stop offset="1" stop-color="#db875d"/>
  </radialGradient>
  <linearGradient id="renal-funnel" x1=".2" y1=".9" x2=".8" y2=".3">
    <stop stop-color="#b77945"/><stop offset=".26" stop-color="#ffd999"/>
    <stop offset=".63" stop-color="#fff2cb"/><stop offset="1" stop-color="#e7ad69"/>
  </linearGradient>
  <radialGradient id="renal-mass" cx=".33" cy=".3" r=".75">
    <stop stop-color="#fff1ad"/><stop offset=".44" stop-color="#ffc967"/>
    <stop offset=".81" stop-color="#ea9939"/><stop offset="1" stop-color="#ae5529"/>
  </radialGradient>
  <radialGradient id="renal-nodule" cx=".45" cy=".36" r=".69">
    <stop stop-color="#ffefaa"/><stop offset=".66" stop-color="#f5ad45"/><stop offset="1" stop-color="#c17326"/>
  </radialGradient>
  <pattern id="renal-grain" width="22" height="19" patternUnits="userSpaceOnUse">
    <path d="M3 2l3 3m10 5 3-3m-8 9-3 2M2 10l1 2" fill="none" stroke="#8d2435" stroke-linecap="round" stroke-width="1.4" opacity=".38"/>
    <path d="M13 2l2 1M4 14l1-2M9 6l1 1m8 8 2 2" fill="none" stroke="#ffe7be" stroke-linecap="round" stroke-width="2.4" opacity=".62"/>
  </pattern>
  <clipPath id="renal-cut"><path d="${outline}"/></clipPath>
  <clipPath id="renal-cap"><path d="${mass}"/></clipPath>
</defs>`;
const colors={
  artery:['#94332d','#c33736','#e85343','#ff9370'],
  vein:['#224f78','#2b6b9e','#5299c3','#a2dcf0'],
  urine:['#ad7348','#efb469','#ffdda1','#fff4d4'],
  proximal:['#a9522d','#d67a44','#f5a45f','#ffd49e'],
  loop:['#185e63','#2c827c','#62b3a2','#b3e7c9'],
  distal:['#4e436e','#74609a','#9886bc','#dac6e8']
};
function tube(d,w,key){
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${colors[key].map((c,i)=>
    `<path d="${d}" stroke="${c}" stroke-width="${w*[1,.88,.66,.24][i]}" transform="translate(${-i*w*.044} ${-i*w*.043})"/>`
  ).join('')}</g>`;
}

// Local origin at the papilla, with the wide base facing the cortex.
const pyramids=[
  [383,172,31,86,68],[339,157,-7,98,75],[296,194,-42,106,75],
  [268,241,-78,101,74],[261,281,-102,98,68],[270,319,-126,97,76],
  [300,354,-146,109,76],[336,370,-174,115,83],[374,350,154,91,62]
];
function pyramid([x,y,angle,len,width]){
  const striae=Array.from({length:17},(_,i)=>{
    const dx=(i-8)*3.6;
    return `<path d="M${dx} ${-94+Math.abs(i-8)*1.6}Q${dx*.48} -49 ${dx*.21} -3"
      stroke="${i%2?'#7c2f38':'#ffc19a'}" stroke-width="${i%3?1.2:1.9}" opacity="${i%2?.34:.52}"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <g data-hit="b-pelvis">
      <path d="M-18 -15Q-26 1 -10 13L-8 22H8L10 13Q26 1 18 -15Q0 6 -18 -15" fill="#ffdfac" stroke="#c9884c" stroke-width="2"/>
      <path d="M-15 -6Q-10 7 0 7Q10 7 15 -6Q10 12 0 12Q-10 12 -15 -6" fill="#fff7dc"/>
    </g>
    <g data-hit="b-medulla" transform="scale(${width/70} ${len/100})">
      <path d="M-9 1Q0 8 9 1C14-19 27-48 34-75Q38-88 24-94Q-2-105-25-94Q-38-89-34-73C-27-48-13-20-9 1Z" fill="url(#renal-medulla)" stroke="#903442" stroke-width="1.5"/>
      <g fill="none" stroke-linecap="round">${striae}</g>
      <path d="M-31-81Q-29-90-15-93L-5-95" stroke="#ffd9bc" stroke-width="2" fill="none" opacity=".55"/>
    </g>
  </g>`;
}
function drainage(){
  const upper='M333 246Q333 203 342 173L339 159M338 201Q366 196 383 172M331 219Q315 215 296 194';
  const lower='M341 271Q311 296 319 320Q323 348 336 370M317 317Q306 337 300 354M322 331Q355 337 374 350M315 307Q286 307 270 319';
  const middle='M333 252Q304 254 268 241M323 263Q293 270 261 281';
  const ureter='M407 299C450 312 471 331 479 372S486 460 507 511';
  return `<g data-hit="b-ureter">
    ${tube(ureter,27,'urine')}
    <ellipse cx="507" cy="511" rx="13.5" ry="6.2" transform="rotate(-22 507 511)" fill="#ffdfb1" stroke="#ad7348" stroke-width="2"/>
    <ellipse cx="507" cy="511" rx="7" ry="3" transform="rotate(-22 507 511)" fill="#8d4b2c"/>
  </g>
  <g data-hit="b-pelvis">
    ${tube(upper,23,'urine')}${tube(lower,22,'urine')}${tube(middle,21,'urine')}
    <path d="M326 218Q340 229 353 223C365 234 365 243 387 258Q405 270 436 296L425 320C412 310 388 307 359 312Q348 315 330 330L313 320Q301 284 313 266Z" fill="url(#renal-funnel)"/>
    <path d="M353 223C365 234 365 243 387 258Q405 270 436 296M425 320C412 310 388 307 359 312Q348 315 330 330" fill="none" stroke="#ab6940" stroke-width="2.3"/>
    <path d="M331 262Q357 267 366 285T428 305" fill="none" stroke="#fff3cd" stroke-linecap="round" stroke-width="6"/>
  </g>`;
}
function vessels(){
  const twigs=[
    'M379 224C355 197 386 138 374 102Q366 73 344 59M375 98Q379 73 402 75',
    'M327 241Q280 213 266 170Q258 159 243 160',
    'M331 246Q277 263 226 257C182 254 173 264 157 237M210 257Q171 258 163 285',
    'M321 277C263 298 270 300 224 319Q177 339 167 313M202 329Q169 344 185 369',
    'M332 293C327 318 273 336 258 365Q228 417 194 389M232 399Q211 405 218 432',
    'M344 303Q314 322 310 365Q302 407 278 450Q271 467 251 459M278 450Q282 485 304 490',
    'M369 302C351 336 364 359 369 395Q386 450 361 469M376 425Q379 455 408 449'
  ].join('');
  const branches='M360 222Q331 241 317 264L332 292L366 304M318 267L255 291M340 237L259 256M370 212L374 128M328 295L283 345';
  function trunk(site,name,x,y,angle,w,d){
    return `<g data-hit="${site}">${tube(d,w,name)}
      <g transform="translate(${x} ${y}) rotate(${angle})">
        <ellipse rx="${w*.31}" ry="${w*.5}" fill="${colors[name][2]}" stroke="${colors[name][0]}" stroke-width="2"/>
        <ellipse rx="${w*.18}" ry="${w*.36}" fill="${colors[name][0]}" stroke="${colors[name][3]}" stroke-width="2"/>
      </g>
    </g>`;
  }
  return `<g data-hit="b-artery">${tube(twigs,5.4,'artery')}${tube(branches,9,'artery')}</g>
    <g data-hit="b-vein" transform="translate(5 6)">${tube(twigs,4.8,'vein')}${tube(branches,9.4,'vein')}</g>
    <g data-hit="b-artery">
      ${tube('M440 213Q398 214 377 191M400 216C349 227 325 217 301 241M385 221Q359 233 345 264',16,'artery')}
    </g>
    ${trunk('b-artery','artery',554,198,-10,36,'M554 198C514 191 465 221 414 218Q375 214 354 227')}
    <g data-hit="b-vein">
      ${tube('M397 249C361 249 347 279 335 294M381 243Q357 232 331 239M382 247Q376 223 381 205',18,'vein')}
    </g>
    ${trunk('b-vein','vein',558,260,10,40,'M558 260Q486 245 438 252Q391 260 365 242')}`;
}
function tumor(){
  const lobules=[[178,101,51,41],[220,78,44,51],[275,68,47,40],[309,114,42,39],[201,166,58,50],
    [170,142,45,34],[297,156,40,47],[244,178,48,44],[248,117,49,39]];
  return `<g>
    <path d="${mass}" fill="#802f30" transform="translate(1 6)" opacity=".62" stroke="#a45131" stroke-width="4"/>
    <path d="${mass}" fill="url(#renal-mass)" stroke="#a85c2a" stroke-width="6"/>
    <g clip-path="url(#renal-cap)">
      ${lobules.map(([x,y,a,b])=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="url(#renal-nodule)" opacity=".7"/>`).join('')}
      <path d="M191 58C177 105 242 91 219 122C208 139 172 126 157 171M213 212Q210 170 242 148T274 93Q289 82 316 72M241 149Q275 122 298 145T330 141M276 95Q262 72 252 64T255 32" fill="none" stroke="#fff5b7" stroke-linecap="round" stroke-width="5" opacity=".7"/>
      <path d="M148 141C183 121 193 155 212 166M188 142Q198 133 204 137M221 51Q214 64 224 78Q234 87 235 99M219 66L239 68M314 103C319 116 301 130 281 121M308 121Q311 126 321 128M288 193C292 169 282 162 264 163M288 177L298 175" fill="none" stroke="#a55624" stroke-width="2.5" opacity=".68"/>
      <path d="${mass}" fill="url(#renal-grain)" opacity=".62"/>
      <path d="${mass}" stroke="#fff4c4" stroke-width="6" fill="none"/>
    </g>
  </g>`;
}
const kidney=`${renalDefs}
  <g data-hit="b-cortex">
    <path d="${outline}" transform="translate(4 6)" fill="url(#renal-coat)" stroke="#792942" stroke-width="10"/>
    <path d="${outline}" fill="url(#renal-cortex)" stroke="#9a3544" stroke-width="6"/>
    <path d="${outline}" fill="url(#renal-grain)" stroke="#ffe2bc" stroke-width="2.4"/>
    <path d="M302 38C369 21 450 55 471 127M137 247C124 329 149 453 236 500M299 516Q395 515 433 444" fill="none" stroke="#fff2d4" stroke-opacity=".53" stroke-linecap="round" stroke-width="4"/>
  </g>
  <path d="M350 137Q395 144 415 184C429 206 368 234 378 279Q392 314 396 335C388 367 347 391 314 375Q263 359 244 298Q230 231 288 178Q316 144 350 137" fill="url(#renal-sinus)" stroke="#d48054" stroke-width="2"/>
  ${drainage()}
  <g clip-path="url(#renal-cut)">${pyramids.map(pyramid).join('')}</g>
  ${vessels()}${tumor()}`;

function nephron(){
  const proximal='M284 160C328 169 353 149 333 121C294 65 374 47 381 98S428 165 439 123C452 72 471 151 442 180S384 199 372 173S317 178 317 224L317 255';
  const descending='M317 255L317 449C317 503 261 503 261 449L261 363';
  const ascending='M261 363V257C261 208 173 244 173 167';
  const distal='M173 167C169 100 143 94 170 63C196 34 212 85 239 65C266 45 233 18 290 29S326 60 374 39C440 10 452 66 493 87';
  const capillaries=[
    'M193 138C202 92 244 122 241 142Q237 166 220 150C199 124 217 106 237 111C257 117 268 151 249 166',
    'M190 140Q198 131 206 152C210 177 179 160 202 138Q214 124 230 148C251 178 217 189 207 172Q196 155 215 151',
    'M242 117C270 105 275 144 260 150C237 164 246 132 264 149C284 168 250 186 236 183C218 180 233 153 249 164C261 174 244 194 218 179Q200 178 193 163'
  ];
  const flow=(x,y,rotation)=>`<path d="M-7-5L0 4L7-5" transform="translate(${x} ${y}) rotate(${rotation})" stroke="#253b41" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<defs>
      <linearGradient id="renal-bands" x2="0" y2="1">
        <stop stop-color="#ffeae0"/><stop offset=".49" stop-color="#f9d1c4"/><stop offset=".491" stop-color="#e9ddd9"/><stop offset="1" stop-color="#f8eae5"/>
      </linearGradient>
      <pattern id="renal-rays" width="17" height="30" patternUnits="userSpaceOnUse">
        <path d="M2 0V30M9 0V30" stroke="#aa7671" opacity=".13" stroke-width="1.8"/>
      </pattern>
    </defs>
    <rect x="10" y="5" width="700" height="515" rx="18" fill="url(#renal-bands)"/>
    <rect x="12" y="258" width="696" height="253" fill="url(#renal-rays)"/>
    <path d="M10 257H710" stroke="#9e645d" stroke-width="2.5" stroke-dasharray="6 7"/>
    <g data-hit="b-collecting">
      ${tube('M553 55C558 103 500 114 500 156M564 156Q557 178 532 188Q500 198 500 232M438 219Q450 246 471 247Q500 251 500 288',22,'urine')}
      ${tube('M500 56V491',34,'urine')}
      <ellipse cx="500" cy="491" rx="17" ry="6" stroke="#935b31" fill="#aa6734" stroke-width="2"/>
      ${flow(500,300,0)}${flow(500,442,0)}
    </g>
    <g data-hit="b-loop">
      ${tube(descending,15,'loop')+tube(ascending,21,'loop')}
      ${flow(317,330,0)}${flow(261,295,180)}
    </g>
    <g data-hit="b-distal">
      ${tube(distal,26,'distal')}
      ${flow(174,96,159)}${flow(388,34,-100)}
    </g>
    <g data-hit="b-proximal">
      ${tube(proximal,28,'proximal')}
      ${flow(316,156,-110)}${flow(382,108,-14)}${flow(317,224,0)}
    </g>
    <g data-hit="b-glomerulus">
      <path d="M183 129C195 78 272 77 282 128Q285 146 300 146V172Q284 171 276 185C245 220 193 204 183 167Z" fill="#fff1c9" stroke="#ad6938" stroke-width="3"/>
      <path d="M190 123Q220 69 271 116M264 189Q235 216 198 181" stroke="#f2ba72" stroke-linecap="round" stroke-width="5" fill="none"/>
      ${tube('M120 108C166 107 163 138 202 137',18,'artery')}
      ${tube('M193 163C166 175 152 142 115 147',12,'artery')}
      ${capillaries.map(d=>tube(d,10,'artery')).join('')}
    </g>`;
}
const layers=[
  {id:'kidney',name:'Kidney',source:'b-anatomy',art:kidney,
    alt:'Cutaway of a kidney with three sample sites in one fictional upper mass. The cortex surrounds the medullary pyramids. The central pelvis narrows to the ureter. Red marks the artery and blue the vein.',
    markers:[
      ['b-cortex','Cortex',77,263,147,283,112,263],
      ['b-medulla','Medulla',79,398,214,371,145,398],
      ['b-pelvis','Pelvis',638,364,381,296,527,364],
      ['b-artery','Artery',638,141,522,201,585,141],
      ['b-vein','Vein',638,255,522,255,580,255],
      ['b-ureter','Ureter',638,474,490,450,560,474]
    ]},
  {id:'nephron',name:'Nephron',source:'b-nephron',art:nephron(),
    alt:'Fluid passes from the glomerular capsule into the proximal tubule. The loop descends into the medulla and returns to the cortex. The distal tubule leads toward a shared collecting duct.',
    markers:[
      ['b-glomerulus','Glomerulus',91,202,218,174,160,202],
      ['b-proximal','Proximal tubule',624,113,444,151,571,113],
      ['b-loop','Loop of Henle',102,383,262,378,176,383],
      ['b-distal','Distal tubule',86,55,196,61,143,55],
      ['b-collecting','Collecting duct',620,385,500,385,566,385]
    ]}
];
const place=(x,y,width=720,left=0)=>`left:${100*(x-left)/width}%;top:${100*y/552}%`;
function coreMarkers(selected){
  return `<div class="core-targets" role="group" aria-label="Biopsy sites in one fictional mass">
    ${cores.map(([key,x,y])=>selected?
      `<button type="button" data-core="${key}" style="${place(x,y,486,104)}" aria-label="Region ${key}" aria-pressed="${selected.includes(key)}">${key}</button>`:
      `<a href="#labs/sampling/${key}" data-core="${key}" style="${place(x,y)}" aria-label="Sample region ${key} in the lab">${key}</a>`
    ).join('')}
  </div>`;
}
function sampleMap(selected=[]){
  return `<figure class="renal-sample">
    <svg viewBox="104 0 486 552" role="img" aria-label="${layers[0].alt}">${kidney}</svg>
    ${coreMarkers(selected)}
  </figure>`;
}

function reader({view,esc,cite,go,arrow,heading,sectionNav,picker,choose,browse,fields,limit,links,replace,byId}){
const $=(sel,el=view)=>el.querySelector(sel);
const $$=(sel,el=view)=>Array.from(el.querySelectorAll(sel));
const references=r=>`<div class="source-line">Sources ${cite(r.refs)}</div>`;
function plate(layer){
  const renal=layer.id==='kidney';
  const leaders=layer.markers.map(([id,,x,y,tx,ty,kx,ky])=>`<g data-leader="${id}">
    <path d="M${x} ${y}L${kx} ${ky}L${tx} ${ty}"/>
    <path d="M${x} ${y}L${kx} ${ky}L${tx} ${ty}"/>
    <circle cx="${tx}" cy="${ty}" r="6"/>
  </g>`).join('');
  const labels=layer.markers.map(([id,label,x,y])=>`<button type="button" style="${place(x,y)}" data-marker="${id}" data-site="${id}" aria-label="${esc(byId(D.sites,id).name)}" aria-controls="site-result">${label}</button>`).join('');
  return `<svg viewBox="0 0 720 552" role="img" aria-label="${layer.alt}">
      ${layer.art}
      <g id="leaders" aria-hidden="true">${leaders}
        ${renal?'<g><path d="M75 102H119L170 81"/><path d="M75 102H119L170 81"/><circle cx="170" cy="81" r="5"/></g>':''}
      </g>
    </svg>
    ${renal?coreMarkers()+`<a class="renal-mass" href="#labs/sampling/A" style="${place(75,102)}">Mass</a>`:
      `<span class="renal-band" style="${place(621,224)}">Cortex</span><span class="renal-band" style="${place(621,291)}">Medulla</span>`}
    <div id="plate-labels" role="group" aria-label="Anatomical landmarks">${labels}</div>`;
}
const journeys=[
  ['cases/e-small','Pathology','A renal mass on imaging','Imaging localizes the mass. Tissue can reveal its cellular features.',
    '<path d="M12 40a10 10 0 0 1 0-20h4m-5 20h27M8 45h34M18 33h21M13 16l11-11 5 5-11 11zM23 17l7 7 5-5-7-7M33 23l4 4m-23-8 5 5-4 4-5-5z"/><circle cx="12" cy="20" r="4"/>'],
  ['pathways/b-path-oxygen','Mechanism','Oxygen sensing','VHL helps regulate the response to oxygen through HIF proteins.',
    '<path d="M13 14l9 7m5 0 9-7M24 29v7M11 34l8 5m10 0 9-5"/><circle cx="9" cy="11" r="5"/><circle cx="39" cy="11" r="5"/><circle cx="24" cy="24" r="6"/><circle cx="24" cy="40" r="4"/><circle cx="8" cy="32" r="4"/><circle cx="40" cy="32" r="4"/>'],
  ['labs/trials/c-ls022/c-kn564','Clinical evidence','Postoperative trials','The two studies used different comparisons after surgery.',
    '<path d="M7 5v37h36M8 12h13v4h9v3h10v8h3M8 15h6v8h7v7h9v4h13"/><path stroke-dasharray="2 5" d="M7 27h17v15"/>']
];
function paths(){
  return `<nav class="journeys" aria-label="Three learning paths">
      <h2>Choose a path</h2>
      <div>${journeys.map(([url,theme,title,question,icon])=>`<a href="#${url}">
        <span class="journey-theme"><svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true">${icon}</svg>${theme}</span>
        <h3>${title} <span aria-hidden="true">→</span></h3><p>${question}</p></a>`).join('')}</div>
    </nav>
    <nav class="first-links" aria-label="Atlas contents">${arrow('chapters','All '+D.chapters.length+' chapters')+arrow('labs','All '+window.RccLabs.items.length+' labs')+arrow('cases','All '+D.cases.length+' fictional cases')+arrow('downloads','Guide and data files')}</nav>`;
}
function siteView(id,home){
  const page=home?'home':'sites';
  view.innerHTML=(home?'':sectionNav('sites'))+
    `<section class="atlas-front ${home?'start':'site-detail'}">
      <div class="cover-text">
        ${home?`<div class="eyebrow">Multiregion sampling</div>
          <h1>Renal cell <em>carcinoma</em></h1>
          <p class="intro">In one clear-cell tumor, only 34% of mutations detected across the nephrectomy specimen were found in every evaluable region. ${cite(['b-p22397650'])}</p>
          <div class="regional-calls">
            <div class="smallcap">Separate fictional example · PBRM1</div>
            <dl>${D.sampling.filter(r=>r.feature==='PBRM1').map(r=>`<div><dt>Core ${r.region}</dt><dd>${r.call===null?'Test failed':r.call?'Detected':'Negative'}</dd></div>`).join('')}</dl>
            A and B establish discordance. Core C adds a SETD2 finding but leaves two histories possible for PBRM1. The variant could be confined to B or shared by B and C.
          </div>
          <p class="invitation"></p>
          <div class="start-links">${go('labs/sampling/AB/matrix','Compare A and B','primary-button')+arrow('labs/sampling/ABC/tree','Add core C')}</div>
          <div class="review-date">Evidence through 28 December 2026</div>`:
          heading('Anatomy','Inside the kidney','Choose a landmark in the kidney or nephron. A, B and C mark sites in one fictional mass.')}
      </div>
      <figure class="organ-plate">
        <div class="plate-tools">
          <span class="smallcap">Explore anatomy</span>
          <div role="group" aria-label="Anatomical view">
            ${layers.map(d=>`<button type="button" data-layer="${d.id}" aria-controls="plate-canvas">${d.name}</button>`).join('')}
          </div>
        </div>
        <div id="plate-canvas"></div>
        <figcaption id="plate-caption"></figcaption>
      </figure>
      <div id="site-result" aria-live="polite"></div>
    </section>${home?paths():''}`;
  const canvas=$('#plate-canvas'),summary=$('#site-result');
  let active;
  function select(key,save){
    const site=byId(D.sites,key)||byId(D.sites,'b-cortex');
    const layer=layers.find(d=>d.markers.some(m=>m[0]===site.id));
    if(active!==layer){
      active=layer;
      if(home)$('.invitation').textContent=layer.id==='kidney'?
        'The kidney map links each core to the sampled region.':
        'The nephron view follows tubular flow. The kidney view locates the three samples.';
      canvas.dataset.mode=layer.id;
      $$('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layer===layer.id)));
      canvas.innerHTML=plate(layer);
      $('#plate-caption').innerHTML=`<span>${layer.id==='kidney'?'Kidney section · Fictional tumor':'Nephron and collecting duct · Fluid flow'} · Schematic</span> ${cite([layer.source])}`;
    }
    $$('[data-marker]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.marker===site.id)));
    $$('[data-leader],[data-hit]').forEach(el=>el.classList.toggle('active',(el.dataset.leader||el.dataset.hit)===site.id));
    summary.innerHTML=`<div class="site-card">
      <h2>${esc(site.name)}</h2>
      <p>${esc(site.pattern)} ${cite(site.refs)}</p>
      ${home?arrow('sites/'+site.id,'Explore this site'):''}
    </div>
    ${home?'':`<div class="site-notes">${fields(site,{clue:'Finding',comparison:'Comparison'})}${limit(site)}
      ${links([['chapter/1','Read about anatomy'],['chapter/3','Examine imaging patterns'],['labs/sampling/A','Sample the mass']])}</div>`}`;
    if(save)replace(page+'/'+site.id);
    if(!home)document.title=site.name+' · RCC Atlas · Benjamin Lewis';
  }
  $('.plate-tools').onclick=e=>{
    const b=e.target.closest('[data-layer]');
    if(!b||b.dataset.layer===active.id)return;
    select(byId(layers,b.dataset.layer).markers[0][0],true);
  };
  canvas.onclick=e=>{
    const el=e.target.closest('[data-marker],[data-hit],[data-leader]');
    if(el)select(el.dataset.marker||el.dataset.hit||el.dataset.leader,true);
  };
  select(id,false);
}

function assays(id){
  browse({route:'assays',id,title:'Diagnostic tests and their limits',
    intro:'Check which material was tested, how the result was observed and which interpretations remain possible.',
    hint:'Test, stain or material',
    article:r=>`<div class="smallcap">Test and specimen</div><h2>${esc(r.name)}</h2>
      <p class="record-lead">${esc(r.material)}</p>${fields(r,{observation:'Observation',interpretation:'Interpretation'})}
      ${limit(r)}${references(r)}${links([['specimens','Read a specimen'],['subtypes','Compare tumor types'],
        ['labs/diagnostics','Diagnostic comparisons'],['chapter/17','Read about assays']])}`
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
        ${links([['labs/diagnostics/'+row.id,'Examine this specimen in stages'],['assays','Review the tests'],
          D.specimens[n+1]&&['specimens/'+D.specimens[n+1].id,'Next specimen'],['chapter/5','Read about histology']])}
      </article>
    </div>`;
}
function subtypes(id){
  browse({route:'subtypes',id,title:'Tumor classification',
    intro:'Tissue features and molecular findings can support a diagnosis or indicate the need for further testing.',
    hint:'Tumor, gene or finding',
    article:r=>`<div class="smallcap">Tumor profile</div><h2>${esc(r.name)}</h2>
      <p class="record-lead">${esc(r.finding)}</p>${fields(r,{gene:'Genes',mechanism:'Mechanism',context:'Context',assay:'Test and interpretation'})}
      ${limit(r)}${references(r)}${links([['assays','Check the tests'],['variants','Inspect variant examples'],['labs/diagnostics','Review a specimen']])}`
  });
}

function variants(id){
  const rows=D.variants,genes=[...new Set(rows.map(r=>r.gene))];
  const initial=byId(rows,id)||rows[0];
  view.innerHTML=sectionNav('variants')+heading('Molecular biology','From gene to variant',
    'Select a gene and a specific alteration. Read each exon number with its reference transcript, then check where the finding was observed.')+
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
    menu.value=row.id;
    document.title=row.gene+' '+row.alteration+' · RCC Atlas · Benjamin Lewis';
    article.dataset.record=row.id;
    const related={
      VHL:[['pathways/b-path-oxygen','Explore oxygen sensing'],['chapter/6','Read about VHL loss']],
      MET:[['pathways/b-path-met','Trace MET signaling'],['chapter/11','Read about papillary tumors']],
      FH:[['chapter/13','Read about enzyme deficiency']],FLCN:[['chapter/16','Read about inherited predisposition']]
    }[row.gene]||[];
    article.innerHTML=`<div class="smallcap">Variant example</div>
      <h2>${esc(row.gene)} ${esc(row.alteration)}</h2>
      <p class="variant-site">Exon ${esc(row.exon)} · ${esc(row.region)}</p>
      <p class="record-lead">${esc(row.role)}</p>${fields(row,{evidence:'Evidence'})}
      ${limit(row)}${references(row)}
      ${links([...related,['assays','Review test methods'],['labs/cohorts','Examine study populations']])}`;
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

function pathways(id){
  const row=byId(D.pathways,id)||D.pathways[0];
  view.innerHTML=sectionNav('pathways')+heading('Molecular biology','Follow a pathway',
    'Each pathway links observations from a particular model to a proposed mechanism.')+
    `<div class="path-select">
      <div role="group" aria-label="Pathway models">${D.pathways.map(r=>`<button data-path="${esc(r.id)}" type="button">${esc(r.name)}</button>`).join('')}</div>
      ${picker('pathways-select','Pathway model',choose(D.pathways,r=>r.name,row.id))}
    </div><article id="pathway" aria-live="polite"></article>`;
  const menu=$('#pathways-select'),article=$('#pathway');
  function select(r,save){
    const related={
      'b-path-oxygen':[['labs/oxygen','Change oxygen and VHL'],['labs/structures/1LM8','Inspect 1LM8'],['labs/structures/7W80','Inspect 7W80'],['chapter/7','Read about HIF']],
      'b-path-met':[['chapter/11','Read about papillary tumors'],['trials/c-papmet','Read PAPMET']],
      'b-path-vegf':[['chapter/8','Read about angiogenesis'],['labs/expression','Compare RNA and protein']],
      'b-path-mtor':[['chapter/10','Read about metabolism']]
    }[r.id]||[];
    menu.value=r.id;
    $$('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.path===r.id)));
    document.title=r.name+' · RCC Atlas · Benjamin Lewis';
    article.dataset.record=r.id;
    article.innerHTML=`<h2>${esc(r.name)}</h2><p>${esc(r.stimulus)}</p>
      <figure><ol class="path-strip">${r.steps.map((s,i)=>`<li>
        <span aria-hidden="true">${i+1}</span><b>${esc(s)}</b></li>`).join('')}</ol>
        <figcaption>Arrows show the order of events or comparisons in this model. Some links may be indirect. ${cite(r.refs)}</figcaption></figure>
      <div class="path-evidence">${fields(r,{model:'System studied',evidence:'Observed evidence'})}${limit(r)}</div>
      ${links([...related,['variants','Explore variants'],['subtypes','Compare tumor types']])}`;
    if(save)replace('pathways/'+r.id);
  }
  $('.path-select').onclick=e=>{
    const b=e.target.closest('[data-path]');
    if(b)select(byId(D.pathways,b.dataset.path),true);
  };
  menu.onchange=()=>select(byId(D.pathways,menu.value),true);
  select(row,false);
}
return {home:id=>siteView(id,true),sites:id=>siteView(id,false),assays,specimens,subtypes,variants,pathways};
}
return {reader,sampleMap};
})();
