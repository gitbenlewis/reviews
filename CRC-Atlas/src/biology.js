window.CrcAnatomy=(()=>{
'use strict';
const $=(sel,node=document)=>node.querySelector(sel);
const $$=(sel,node=document)=>Array.from(node.querySelectorAll(sel));

// One anterior view serves the opening cases and the detailed landmark map.
// Each point is a fold between adjacent pouches, with a local half-width.
const folds=[
  [164,367,33],[162,331,34],[155,303,31],[158,267,30],[154,236,31],[156,199,30],[151,165,29],
  [151,133,27],[166,110,25],[194,110,24],[221,127,25],[250,143,25],[281,154,25],[315,159,25],
  [349,154,24],[379,143,24],[408,125,24],[427,98,23],[449,76,23],[475,75,22],[491,97,22],
  [492,126,23],[484,158,23],[487,190,24],[483,222,24],[488,254,23],[484,285,23],[488,316,23],
  [481,345,22],[467,371,21],[445,383,20],[421,375,20],[400,355,20],[377,340,19],[350,340,19],
  [329,357,18],[320,381,18],[321,401,18]
];
const labels=['cecum','ascending','hepatic','transverse','splenic','descending','sigmoid'];
const section=i=>labels[[2,7,10,17,21,28,37].findIndex(stop=>i<stop)];
const round=n=>+n.toFixed(2);
const point=(x,y)=>round(x)+' '+round(y);

// Taper the inner edges at the two flexures. Adjacent surfaces share the
// curved boundary at each fold, so the bowel stays continuous at bends.
function pouches(){
  const edges=folds.map(([x,y,r],i)=>{
    const a=folds[i-1]||folds[i],b=folds[i+1]||folds[i];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[0]-a[0])/length,dy=(b[1]-a[1])/length;
    return (side,along=0)=>[x-dy*r*side+dx*along,y+dx*r*side+dy*along];
  });
  let shapes='',gradients='';
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i],b=edges[i+1],start=folds[i],end=folds[i+1];
    const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
    const at=(fn,pos,d=0)=>point(...fn(pos,d));
    const mid=(side,tangent=0)=>{
      const [x1,y1]=a(side),[x2,y2]=b(side);
      return point((x1+x2)/2+tangent*dx,(y1+y2)/2+tangent*dy);
    };
    const edge=(side,reverse=false)=>{
      const from=reverse?b:a,to=reverse?a:b,k=reverse?-1:1;
      const [x1,y1]=a(side),[x2,y2]=b(side);
      const span=Math.hypot(x2-x1,y2-y1);
      const bulge=side*(1+Math.min(.41,.007*span+.003*length)*(.97+.2*Math.cos(i*2+side)));
      return `C${at(from,bulge,k*span*.3)} ${at(to,bulge,-k*span*.3)} ${at(to,side)}`;
    };
    const [lx,ly]=mid(-1.35).split(' '),[rx,ry]=mid(1.35).split(' ');
    gradients+=`<linearGradient id="sac-${i}" href="#serosa-light" gradientUnits="userSpaceOnUse" x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}"/>`;
    const crease=6+Math.sin(i*1.6)*3,following=6+Math.sin((i+1)*1.6)*3;
    const outline=`M${at(a,-1)}${edge(-1)}Q${at(b,0,following)} ${at(b,1)}${edge(1,true)}Q${at(a,0,crease)} ${at(a,-1)}Z`;
    shapes+=`<g data-hit="b-${section(i)}">
      <path d="${outline}" fill="url(#sac-${i})" stroke="#863740" stroke-width="1.15"/>
      <path d="M${at(a,-1)}Q${at(a,0,crease)} ${at(a,1)}Q${at(a,.25,crease+10)} ${at(a,-1)}" fill="#832b36" opacity=".25"/>
      <path d="M${at(b,-1)}Q${at(b,.1,following-12)} ${at(b,1)}Q${at(b,0,following)} ${at(b,-1)}" fill="#903038" opacity=".17"/>
      <path d="M${at(a,-.87,4)}Q${mid(-1.38)} ${at(b,-.94,-3)}Q${mid(-1.18)} ${at(a,-.87,4)}" fill="#ffa274" opacity=".47"/>
      <path d="M${at(a,.74,4)}Q${mid(1.36)} ${at(b,.89,-3)}Q${mid(.94)} ${at(a,.74,4)}" fill="#ffe0b6" opacity=".35"/>
      <path d="M${at(a,-.38,6)}Q${mid(-.67,-.13)} ${mid(-.42,.23)}T${at(b,-.19,-1)}" fill="none" stroke="#ffdebd" opacity=".45" stroke-width="1.7"/>
      <path d="M${at(a,-.67,6)}Q${mid(-.76,-.13)} ${mid(-.64,.2)}M${at(a,.57,6)}Q${mid(.78)} ${at(b,.66,-3)}" fill="none" stroke="#7c211b" opacity=".17" stroke-width="1"/>
      <path d="M${at(a,.14,3)}Q${mid(.18)} ${at(b,.13,2)}" fill="none" stroke="#903539" opacity=".33" stroke-width="5"/>
      <path d="M${at(a,.08,3)}Q${mid(.11)} ${at(b,.07,2)}" fill="none" stroke="#ffe1b0" opacity=".78" stroke-width="4.3" stroke-linecap="round"/>
      <path d="M${mid(-.29,-.17)}Q${mid(-.03,-.24)} ${mid(.31,-.16)}" stroke="#fff1da" fill="none" stroke-width="1.55" opacity=".39"/>
      </g>`;
  }
  return `<defs>${gradients}</defs>${shapes}`;
}

function colon(){
  const fat=[[194,275,-95],[196,268,-87],[181,173,-90],[239,177,-24],[251,182,8],[270,191,-6],
    [341,183,3],[347,182,15],[378,177,-12],[416,153,3],[455,181,109],[454,209,65],[455,216,70],
    [458,295,101],[455,305,83],[405,392,-34],[399,386,28],[355,363,-5]];
  return `<defs>
    <linearGradient id="serosa-light">
      <stop stop-color="#8b333b"/><stop offset=".16" stop-color="#bc514e"/>
      <stop offset=".42" stop-color="#ed896d"/><stop offset=".62" stop-color="#ffb995"/>
      <stop offset=".81" stop-color="#f19576"/><stop offset="1" stop-color="#9d3f43"/>
    </linearGradient>
    <linearGradient id="rectal-light" x1="280" x2="351" href="#serosa-light" gradientUnits="userSpaceOnUse"/>
    <linearGradient id="ileum-light" x1=".5" y1=".17" x2=".75" y2=".82">
      <stop stop-color="#a04e3f"/><stop offset=".42" stop-color="#ffd3a2"/><stop offset=".65" stop-color="#f7bd90"/><stop offset="1" stop-color="#ad5147"/>
    </linearGradient>
    <radialGradient id="lobule" cx=".39" cy=".29" r=".82">
      <stop stop-color="#ffe8a8"/><stop offset=".62" stop-color="#e9ac62"/><stop offset="1" stop-color="#b8713c"/>
    </radialGradient>
    <radialGradient id="plate-wash"><stop stop-color="#ecdcc5" stop-opacity=".45"/><stop offset="1" stop-color="#ecdcc5" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="316" cy="279" rx="281" ry="265" fill="url(#plate-wash)"/>
  <g fill="none" stroke="#bd6556" stroke-linecap="round">
    <path d="M140 381c-4 21-7 40 12 45s22-1 29 12" stroke="#863643" stroke-width="14"/>
    <path d="M140 381c-4 21-7 40 12 45s22-1 29 12" stroke-width="11"/>
    <path d="M142 390c-4 21-5 29 12 34s21 1 27 13" stroke="#ffc095" stroke-width="3"/>
  </g>
  <g fill="url(#ileum-light)" stroke="#90463c" stroke-width="1.4">
    <path d="M172 326C216 331 205 285 251 292L247 328C211 317 238 359 184 361Z"/>
    <path d="M251 292C268 294 261 330 247 328C231 325 233 291 251 292Z" fill="#efab83"/>
    <path d="M250 298C258 299 254 322 247 321C239 320 241 297 250 298Z" fill="#863641"/>
    <path d="M202 329Q224 322 231 306" fill="none" stroke="#ffe9bf" stroke-width="3"/>
  </g>
  <g fill="url(#lobule)" stroke="#af6639" stroke-width="1.15">
    ${fat.map(([x,y,a],i)=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(${.74+i%4*.09})" d="M0 -18C-1 -4 0 2 0 3C1 2 14 13 8 21C6 25-4 26-6 20C-15 21-14 9-10 6L-6-7Z"/>`).join('')}
  </g>
  <g data-hit="b-anus" fill="url(#rectal-light)" stroke="#843743" stroke-width="1.6">
    <path d="M300 463Q307 481 303 493Q319 502 336 493L332 459Z"/>
    <path d="M303 493Q319 488 336 493Q321 503 303 493" fill="#772e3b"/>
    <path d="M311 476L313 491M321 475L321 489M328 475L327 491" stroke="#f7b595"/>
  </g>
  <g data-hit="b-rectum" fill="url(#rectal-light)" stroke="#85353b" stroke-width="1.7">
    <path d="M303 396Q305 408 296 421C283 437 286 456 302 471Q317 481 333 471C350 452 349 434 339 419Q335 411 339 396Z"/>
    <path d="M294 430Q303 440 329 438Q308 444 295 435M336 452Q332 459 307 456Q326 464 337 454" fill="#ac5149" stroke="none" opacity=".6"/>
    <path d="M321 409Q311 423 311 430M309 448L310 453M312 461L314 467" stroke="#ffceae" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <path d="M332 411C335 425 346 436 337 452M302 428Q294 440 300 454" fill="none" stroke="#b64741" stroke-width="1.5"/>
  </g>
  <g data-hit="b-cecum">
    <path d="M131 369C119 418 198 424 197 365Z" fill="url(#serosa-light)" stroke="#843341" stroke-width="1.7"/>
    <path d="M134 368C145 382 165 383 191 376Q169 395 144 387Z" fill="#b84d40" opacity=".4"/>
    <path d="M168 367Q165 382 151 390" fill="none" stroke="#ffe0b4" opacity=".75" stroke-width="5"/>
    <path d="M142 390Q165 410 185 387" fill="none" stroke="#ff916c" stroke-width="2.5"/>
  </g>
  ${pouches()}`;
}


// An unfolded section through a peritoneum-covered part of the colon.
function wall(){
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const fat=repeat(33,i=>`<ellipse cx="${155+(i%11)*33+(i>10&&i<22?13:0)}" cy="${391+Math.floor(i/11)*22+3*Math.sin(i)}" rx="${16+i%3}" ry="${12+i%4}" fill="#fff0bd" stroke="#d5995c" stroke-width="1.3"/>`);
  return `<defs>
    <clipPath id="wall-edge"><path d="M141 54H504V466H141Z"/></clipPath>
    <g id="wall-crypt" fill="#fadfd6" stroke="#9f504b" stroke-width="1.15">
      <path d="M0 83L6 83V160C6 183 36 183 36 160V83H42V69H28V160Q21 172 14 160V69H0Z"/>
      <g fill="#693963" stroke="none">
        ${repeat(9,i=>`<ellipse cx="7.9" cy="${88+i*8.8}" rx="1.6" ry="2.9"/><ellipse cx="33.8" cy="${87+i*8.8}" rx="1.6" ry="2.9"/>`)}
        <ellipse cx="14" cy="171" rx="2.3" ry="1.7"/><ellipse cx="20" cy="174" rx="2.4" ry="1.6"/><ellipse cx="27" cy="172" rx="2.2" ry="1.6"/>
        <ellipse cx="11" cy="79" rx="2.1" ry="1.8"/><ellipse cx="31" cy="79" rx="2.1" ry="1.8"/>
      </g>
      <g fill="#fffdf1" stroke="#ca827a" stroke-width=".7">
        ${repeat(4,i=>`<ellipse cx="11.5" cy="${92+i*20}" rx="3" ry="4.2"/><ellipse cx="30.5" cy="${100+i*17}" rx="3.2" ry="4.2"/>`)}
      </g>
      <path d="M1 88L2 108M0 120L2 136M0 146L1 166" stroke-width="1.5"/>
    </g>
    <pattern id="muscle-cross" width="30" height="19" patternUnits="userSpaceOnUse">
      <rect width="30" height="19" fill="#ed8d7d"/>
      <ellipse cx="8" cy="8" rx="8" ry="7" fill="#ec9f8b" stroke="#b35c58"/>
      <ellipse cx="23" cy="13" rx="7" ry="6" fill="#f0ae97" stroke="#b35c58"/>
      <ellipse cx="9" cy="10" rx="2.6" ry="2" fill="#893f55"/>
    </pattern>
  </defs>
  <text x="321" y="42" text-anchor="middle" fill="#435769" class="inside-text">Lumen</text>
  <g clip-path="url(#wall-edge)">
    <g data-hit="b-fat">
      <rect x="141" y="369" width="363" height="83" fill="#f3ce7f"/>
      ${fat}
      <path d="M238 443Q240 401 273 395T317 368M289 390Q314 414 351 397T401 385" stroke="#b25845" stroke-width="4" fill="none"/>
      <path d="M277 400Q275 431 256 453" stroke="#677693" stroke-width="4" fill="none"/>
    </g>
    <g data-hit="b-muscle">
      <rect x="141" y="280" width="363" height="98" fill="#c76c66"/>
      <rect x="141" y="335" width="363" height="43" fill="url(#muscle-cross)"/>
      ${repeat(5,i=>`<path d="M130 ${284+i*10}q75 9 158 2T507 ${284+i*10}" fill="none" stroke="${i%2?'#ed9b8b':'#e48276'}" stroke-width="8"/>
        <path d="M${146+i*24} ${289+i*10}l21 -1m86 -3l25 1m50 -3l32 1" fill="none" stroke="#833e56" stroke-width="2.7" stroke-linecap="round"/>`)}
      <path d="M141 333H504" fill="none" stroke="#fbd5bc" stroke-width="5"/>
      <path d="M141 335H504M141 378H504" stroke="#914449" fill="none" stroke-width="2"/>
    </g>
    <g data-hit="b-submucosa" fill="#f7d6ba" stroke="#b4664d">
      <rect x="141" y="200" width="363" height="80"/>
      ${repeat(6,i=>`<path d="M137 ${209+i*12}Q215 ${237+i*8} 294 ${209+i*12}T513 ${211+i*12}" fill="none" opacity=".43"/>`)}
      <ellipse cx="252" cy="234" rx="22" ry="17" fill="#ad4946"/>
      <ellipse cx="252" cy="234" rx="15" ry="11" fill="#fff6e7"/>
      <path d="M289 238c8-10 36-8 45-3s13 15 1 18-46 5-47-5Z" fill="#75849a" stroke="#526481"/>
      <ellipse cx="312" cy="244" rx="19" ry="6" fill="#f3ecdf" stroke="none"/>
      <path d="M162 249Q192 221 221 241M356 254Q372 223 429 231T500 210" stroke-width="4" fill="none"/>
      <path d="M436 230Q438 253 486 264" stroke-width="3" fill="none"/>
    </g>
    <g data-hit="b-mucosa">
      <rect x="141" y="69" width="363" height="119" fill="#ecc0bb"/>
      ${repeat(9,i=>`<use x="${133+i*42}" href="#wall-crypt"/>`)}
      <rect x="141" y="186" width="363" height="14" fill="#a5515a"/>
      <path d="M141 192Q221 198 294 191T504 193" stroke="#eb9786" stroke-width="5" fill="none"/>
      ${repeat(28,i=>`<ellipse cx="${150+13*i}" cy="${182-i%3}" rx="2" ry="1.5" fill="#77445a"/>`)}
    </g>
    <g data-hit="b-serosa">
      <path d="M141 447H504V461H141Z" fill="#dca381" stroke="#93493e"/>
      <path d="M141 456H504" stroke="#715f69" stroke-width="4" stroke-linecap="round" stroke-dasharray="9 11"/>
      <path d="M141 462H504" stroke="#f9b28a" stroke-width="2"/>
    </g>
  </g>
  <text x="321" y="510" text-anchor="middle" fill="#435769" class="inside-text">Outer surface</text>`;
}

// The anterior fatty layer is thinner in this schematic midrectal slice.
function pelvis(){
  const ring='M183 270C173 145 242 98 317 98C392 98 469 144 459 266C451 368 400 435 318 435C235 435 193 393 183 270Z';
  const fat=Array.from({length:84},(_,i)=>{
    const x=192+41*(i%7)+(Math.floor(i/7)%2)*19,y=96+31*Math.floor(i/7);
    return `<ellipse cx="${x}" cy="${y}" rx="${21+Math.sin(i)*4}" ry="${17+Math.cos(i)*3}" fill="#f9dc9c" stroke="#dcb06a" stroke-width="1.9"/>`;
  }).join('');
  return `<defs><clipPath id="meso-fat"><path d="${ring}"/></clipPath></defs>
    <path d="M184 108Q320 22 456 111C534 167 494 367 411 429Q320 492 229 429C127 351 108 160 184 108Z" fill="#eee6d7"/>
    <text x="320" y="39" text-anchor="middle" fill="#435769" class="inside-text">Anterior</text>
    <g data-hit="b-mesorectum" clip-path="url(#meso-fat)">
      <path d="${ring}" fill="#eabd79"/>${fat}
      <g fill="none" stroke="#b6624e" stroke-width="4" stroke-linecap="round">
        <path d="M243 304Q223 373 277 387M237 343L214 333M252 371L240 406M404 199Q442 209 416 338M427 245L408 256M426 282L442 311"/>
        <path d="M307 300Q335 324 327 427M327 379Q370 378 380 337M335 375Q360 397 356 413" stroke="#6b7f95"/>
      </g>
      <ellipse cx="266" cy="328" rx="11" ry="8" fill="#a7544a"/><ellipse cx="276" cy="343" rx="7" ry="5" fill="#6a7296"/>
      <path d="M383 329c19 1 25 8 20 19s-18 8-19-1Q371 339 383 329Z" fill="#af935d" stroke="#997842" stroke-width="2"/>
    </g>
    <path data-hit="b-fascia" d="${ring}" fill="none" stroke="#506a7a" stroke-width="6"/>
    <g data-hit="b-rectum">
      <ellipse cx="318" cy="210" rx="89" ry="94" fill="#b65a58" stroke="#8b4548" stroke-width="2"/>
      <ellipse cx="318" cy="210" rx="75" ry="79" fill="#f2a180" stroke="#f0c695" stroke-width="8"/>
      <path d="M271 178Q299 189 300 156Q320 183 354 157Q337 184 367 200Q340 214 368 248Q323 229 321 259Q304 232 280 251Q291 225 261 214Q291 201 271 178Z" fill="#fbf1d5" stroke="#b15652" stroke-width="5"/>
    </g>
    <text x="320" y="510" text-anchor="middle" fill="#435769" class="inside-text">Posterior</text>`;
}


// A mark defines the text side and height, then the target within the plate.
const layers=[
  {id:'bowel',name:'Bowel',draw:colon,source:'b-anatomy',
    title:'Front view of the large bowel',caption:'The patient’s right is on your left. Most of the small bowel is omitted.',
    marks:[
      ['b-cecum','Cecum','left',352,165,365],
      ['b-ascending','Ascending colon','left',216,154,226],
      ['b-hepatic','Hepatic flexure','left',73,172,115],
      ['b-transverse','Transverse colon','center',39,317,155],
      ['b-splenic','Splenic flexure','right',52,465,78],
      ['b-descending','Descending colon','right',195,485,198],
      ['b-sigmoid','Sigmoid colon','right',339,443,380],
      ['b-rectum','Rectum','right',456,319,436],
      ['b-anus','Anus','left',493,319,493]
    ]},
  {id:'wall',name:'Bowel wall',draw:wall,source:'b-wall',
    title:'Colon wall from the lumen to the outer surface',caption:'A section with serosal covering. The outer surface varies by site.',
    marks:[
      ['b-mucosa','Mucosa','left',110,185,134],
      ['b-submucosa','Submucosa','right',220,394,243],
      ['b-muscle','Muscularis propria','left',302,251,311],
      ['b-fat','Fat','right',378,430,407],
      ['b-serosa','Serosa','left',456,212,456]
    ]},
  {id:'pelvis',name:'Pelvis',draw:pelvis,source:'b-pelvis',
    title:'Cross-section through the rectum and surrounding fat',caption:'A transverse slice below the peritoneal reflection. The front of the pelvis is at the top.',
    marks:[
      ['b-rectum','Rectum','left',169,257,187],
      ['b-mesorectum','Mesorectum','right',320,371,313],
      ['b-fascia','Mesorectal fascia','left',370,217,384]
    ]}
];
const casesOnMap=[
  ['b-ascending','Ascending colon','left',149,155,227,'A'],
  ['b-rectum','Rectum','right',426,320,438,'B']
];
function plate(layer,opening=false){
  const marks=opening?casesOnMap:layer.marks;
  const labels=marks.map(([id,name,side,level,x,y,badge])=>{
    const start=side==='left'?27:side==='right'?613:320;
    const guide=side==='center'?`M320 40L${x} ${y}`:`M${start} ${level}H${(start+x)/2}L${x} ${y}`;
    return `<g data-leader="${id}">
        <path d="${guide}" stroke="#fcfaf4" stroke-width="5"/>
        <path d="${guide}" stroke="currentColor" stroke-width="2"/>
        ${badge?`<circle cx="${x}" cy="${y}" r="27" fill="#fff9f2" fill-opacity=".34" stroke="currentColor" stroke-dasharray="4 4" stroke-width="2.5"/>`:''}
        <circle cx="${x}" cy="${y}" r="${badge?18:9}" fill="currentColor" stroke="#fff" stroke-width="3.3"/>
        ${badge?`<text x="${x}" y="${y+7}" text-anchor="middle" fill="#fff" font-size="22" font-family="Georgia,serif" font-weight="bold">${badge}</text>`:''}
      </g>`;
  });
  return `<svg viewBox="0 0 640 530" role="img" aria-label="${layer.title}. ${opening?'A marks the site of the removed ascending colon tumor. B marks the rectal primary.':layer.caption}">
      ${layer.draw()}
      ${labels.join('')}
    </svg>${marks.map(([id,name,side,level,,,badge])=>
      `<button type="button" class="anatomy-label ${side}" data-marker="${id}" ${badge?`aria-label="Case ${badge}, ${name}"`:''} aria-controls="${opening?'opening-copy':'site-result'}" style="top:${round(level/5.3)}%">
        ${name}</button>`).join('')}`;
}

function emphasize(container,id){
  $$('[data-marker]',container).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.marker===id)));
  $$('[data-leader]',container).forEach(el=>el.classList.toggle('active',el.dataset.leader===id));
}
function clickedMark(e){
  const el=e.target.closest('[data-marker],[data-leader],[data-hit]');
  return el&&(el.dataset.marker||el.dataset.leader||el.dataset.hit);
}

// Schematic immunohistochemistry fields. The surrounding stromal nuclei are
// the internal positive controls for the absent tumor-cell stain.
function stainField(i){
  const glands=[[50,68,-31],[157,106,29],[57,180,61]];
  const control=[[9,135],[107,124],[121,43],[112,21],[94,97],[160,182],[120,175],[99,140],[111,58],[135,164],[190,42],[34,134],[14,125]];
  return `<svg viewBox="0 0 222 222" aria-hidden="true">
    <defs><clipPath id="slide-${i}"><circle cx="111" cy="111" r="109"/></clipPath></defs>
    <g clip-path="url(#slide-${i})">
      <rect width="222" height="222" fill="#f4e0d4"/>
      <path d="M9 142Q138 79 95 11M2 107Q76 153 102 54M110 215Q100 130 190 169M90 203Q78 95 216 154" stroke="#e2c3bf" stroke-width="9" fill="none"/>
      ${glands.map(([x,y,a],j)=>`<g transform="translate(${x} ${y}) rotate(${a-i*7})">
        <ellipse rx="39" ry="54" fill="#d8d2dd" stroke="#ae9cb0"/>
        <ellipse rx="20" ry="31" fill="#fff9ed" stroke="#c3a6b3"/>
        ${Array.from({length:24},(_,k)=>{
          const rad=k*Math.PI/12,r=30+2*Math.cos(k+j+i);
          return `<ellipse transform="translate(${round(r*Math.cos(rad))} ${round(42*Math.sin(rad))}) rotate(${k*15+8*Math.cos(k)})" rx="${6+(k%3)}" ry="3.3" fill="${k%2?'#536494':'#485581'}"/>`;
        }).join('')}</g>`).join('')}
      ${control.map(([x,y],k)=>`<ellipse transform="translate(${x} ${y}) rotate(${k*13-19})" fill="#8d4925" stroke="#61361d" rx="6.5" ry="3.4"/>`).join('')}
    </g><circle cx="111" cy="111" r="109" fill="none" stroke="#a89b92" stroke-width="2.5"/>
  </svg>`;
}
function stainPair(){
  return `<div class="stain-pair">
    <div class="smallcap">Nuclear staining · Both cases</div>
    <div class="fields">${['MLH1','PMS2'].map((name,i)=>`<div>${stainField(i)}<b>${name}</b></div>`).join('')}</div>
    <div class="stain-key">
      <div><b>Tumor nuclei</b>Blue counterstain only</div>
      <div><b>Control nuclei</b>Brown stain retained</div>
    </div>
  </div>`;
}
function outcomePair(){
  return `<div class="outcome-pair">
    <div class="smallcap">Starting points for follow-up</div>
    <div data-timing="colon"><h3>A · Colon</h3>
      <ol><li>Surgery</li><li><strong>Start</strong>Randomization</li><li>Recurrence or death</li></ol>
    </div>
    <div data-timing="rectum"><h3>B · Rectum</h3>
      <ol><li>Last dose</li><li><strong>Start</strong>First subsequent assessment showing a complete clinical response</li><li>Response sustained for 12 months</li></ol>
    </div>
    <p>These different outcomes cannot rank the treatments. The intervals are schematic.</p>
  </div>`;
}

function vial(){
  return `<svg viewBox="0 0 184 122" aria-hidden="true">
    <path d="M21 85Q49 33 91 54T159 45" fill="none" stroke="#c4d8e2" stroke-width="4" stroke-dasharray="4 5"/>
    <g transform="rotate(32 54 60)">
      <rect x="32" y="12" width="42" height="96" rx="20" fill="#fffcf6" stroke="#154971" stroke-width="2.5"/>
      <path d="M37 47H69V87A16 16 0 0 1 37 87Z" fill="#e9aa5e"/>
      <path d="M37 68Q49 64 69 68V87A16 16 0 0 1 37 87Z" fill="#9d4536"/>
      <rect x="28" y="6" width="50" height="20" rx="3" fill="#214a78"/>
      <path d="M36 9V22M43 9V22M50 9V22M57 9V22M64 9V22M71 9V22" stroke="#a2c6d7" stroke-width="2.5"/>
    </g>
    <circle cx="132" cy="66" r="42" fill="#fff" stroke="#075d57" stroke-width="2.5"/>
    <g fill="none" stroke-width="3.7" stroke-linecap="round">
      <path d="M106 84Q118 35 135 60T158 45" stroke="#075d57"/>
      <path d="M110 91Q158 86 135 60T153 37" stroke="#b2512a"/>
      <path d="M117 89L109 77M126 86L113 67M136 81L118 58M151 42L154 54" stroke-width="2" stroke="#657586"/>
    </g>
  </svg>`;
}

// The same illustrations link relevant passages to the full interactive view.
function readingPlate(number){
  const miniature=draw=>`<svg viewBox="0 0 640 530" aria-hidden="true">${draw()}</svg>`;
  const figures=[
    [[1],()=>miniature(colon),'sites/b-ascending','Follow the bowel','Choose a landmark on the map, then switch to the bowel wall.'],
    [[4,5,6,19],()=>miniature(wall),'sites/b-submucosa','Trace the depth of invasion','Find the submucosa and compare it with the layers on either side.'],
    [[11,12,13],()=>stainField(0),'home/colon/stains','Check the internal controls','Compare the color of tumor nuclei with nearby noncancerous cells.'],
    [[14,17,18,22,23,33],vial,'labs/blood','Follow a series of blood tests','Compare the timing of each sample with scans and treatment.'],
    [[21],()=>miniature(colon),'home/colon/endpoint','Compare two trial endpoints','Find the start of follow-up in ATOMIC and AZUR-1.'],
    [[25,26,27,28,30],()=>miniature(pelvis),'labs/pelvis','Read a pelvic section','Find the rectum and its surrounding tissue in a fictional staging example.'],
    [[29],()=>stainField(1),'home/rectum/endpoint','Two tumors with the same stain pattern','Compare sustained clinical response with disease-free survival after surgery.']
  ];
  const entry=figures.find(([chapters])=>chapters.includes(number));
  if(!entry)return '';
  const [,draw,path,title,prompt]=entry;
  return `<figure class="reading-plate"><a href="#${path}">
    <span>${draw()}</span>
    <span><b>${title}</b>${prompt}</span>
    <span aria-hidden="true">→</span>
    </a></figure>`;
}

function reader({view,esc,cite,go,arrow,heading,sectionNav,picker,choose,browse,fields,limit,links,replace,byId,parts}){
const references=r=>`<div class="source-line">Sources ${cite(r.refs)}</div>`;
const openings=[
  {id:'colon',letter:'A',name:'Colon',site:'b-ascending',trial:'c-atomic',
    anatomy:'The surgeon removed a stage III tumor from the ascending colon. The specimen shows deficient DNA mismatch repair (dMMR). ',
    endpoint:'ATOMIC measured disease-free survival after colon surgery. The clock began at randomization and ran to recurrence or death.',
    detail:['labs/trials/c-atomic/c-azur-icr','Compare the trials']},
  {id:'rectum',letter:'B',name:'Rectum',site:'b-rectum',trial:'c-azur-icr',
    anatomy:'A locally advanced stage III rectal tumor remains in place. A biopsy shows deficient DNA mismatch repair (dMMR).',
    endpoint:'In AZUR-1, independent reviewers assessed whether a complete clinical response lasted 12 months. Clinical assessment alone cannot establish that all tumor cells are gone.',
    detail:['labs/response','Compare the assessments']}
];
function paths(){
  return `<section class="afterword">
      <div class="third-case">
        ${vial()}
        <div><span class="smallcap">A third fictional case</span><h2>A clue in the blood</h2>
          <p>A blood sample taken after EGFR treatment can reveal a possible resistance mechanism. The finding depends on which lesions release DNA into plasma.</p>
          ${links([['cases/e-escape','Follow the case'],['chapter/17','Read about resistance'],['labs/structures/5SX5/468','Inspect EGFR with panitumumab']])}
        </div>
      </div>
      <div class="course">
        <span class="smallcap">Contents</span>
        <h2>${D.chapters.length} chapters in ${parts.length} parts</h2>
        <div>${parts.map(([a,b,name],i)=>`<a href="#chapters/part-${i+1}"><span>${String(a).padStart(2,'0')}–${b}</span>${name}<b aria-hidden="true">→</b></a>`).join('')}</div>
      </div>
    </section>
    <nav class="first-links" aria-label="Further exploration">
      ${arrow('chapter/1','Start reading')+arrow('cases','All '+D.cases.length+' cases')+arrow('labs','Interactive labs')+arrow('actions','US regulatory decisions')+arrow('downloads','Print guide and data')}
    </nav>`;
}
function home(site,section){
  const stages=[['site','Site'],['stains','Stains'],['endpoint','Outcome']];
  const current=byId(openings,site)||openings[0];
  view.innerHTML=`<div class="atlas-front">
      <div class="opening-title">
        <div class="eyebrow review-date">Evidence through 28 December 2026</div>
        <h1>Colorectal <em>cancer</em></h1>
        <p>Mismatch repair deficiency links the tumors. Surgery changes the endpoint.</p>
        <div class="outcome-pair" role="group" aria-label="Trial endpoints">
          <section><h2>Colon · ATOMIC</h2>
            After resection, three-year disease-free survival was <strong>86.3% vs 76.2%</strong> with and without atezolizumab added to chemotherapy. Follow-up began at randomization (712 participants). ${cite(['c-41880612'])}</section>
          <section><h2>Rectum · AZUR-1</h2>
            With the primary in place, <strong>54 of 116</strong> met the central review endpoint after dostarlimab. Clinical complete response had to persist for 12 months from the first qualifying post-dose exam. ${cite(['c-azur-label','c-azur-notice'])}</section>
        </div>
      </div>
      <section class="opening-stage" aria-label="Two fictional cases">
        <div class="smallcap">Two fictional stage III cases</div>
        <div class="opening-controls">
          <div class="case-pair" role="group" aria-label="Fictional cases">
            ${openings.map(o=>`<button type="button" data-case="${o.id}" aria-controls="opening-copy"><span>${o.letter}</span>${o.name}</button>`).join('')}
          </div>
          <div role="group" class="stage-pair" aria-label="Compare findings">
            ${stages.map(([key,title])=>`<button type="button" data-opening="${key}" aria-controls="opening-copy plate-canvas">${title}</button>`).join('')}
          </div>
        </div>
      </section>
      <figure class="organ-plate">
        <div class="plate-title"><span class="smallcap" id="plate-title"></span>${arrow('sites','Explore anatomy')}</div>
        <div id="plate-canvas"></div>
        <figcaption id="plate-caption"></figcaption>
      </figure>
      <section id="opening-copy" aria-live="polite"></section>
    </div>
    <section class="specimen-comparison">
      <h2>Complete response with and without a specimen</h2>
      <div class="outcome-pair">
        <section><h3>NICHE-2 · Colon resection</h3>After nivolumab and ipilimumab, 75 of 111 evaluable patients had no viable tumor. The 105 major pathological responses include these 75 and another 30 with residual viable tumor of at most 10%. ${cite(['c-38838311'])}</section>
        <section><h3>MSK · Rectal surveillance</h3>All 49 rectal treatment completers had a clinical complete response to dostarlimab. At the 2025 report, 37 had sustained it for 12 months. Surveillance left no resection specimen to score. ${cite(['c-35660797','c-40293177'])}</section>
      </div>
      ${arrow('labs/trials/c-niche2/c-msk-rectal','Compare populations and follow-up')}
    </section>${paths()}`;
  const canvas=$('#plate-canvas'),caption=$('#plate-caption'),panel=$('#opening-copy');
  let showing,selected;
  function select(o,step,save){
    const row=byId(D.cases,'e-'+o.id),trial=byId(D.trials,o.trial);
    selected=o;
    document.title='CRC Atlas · Colorectal cancer · Benjamin Lewis';
    $$('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===o.id)));
    $$('[data-opening]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.opening===step)));
    if(showing!==step){
      showing=step;
      canvas.dataset.mode=step;
      const stains=step==='stains',site=step==='site';
      $('#plate-title').textContent=site?'01 · Primary sites':stains?'02 · Repair proteins':'03 · Study outcomes';
      canvas.innerHTML=site?plate(layers[0],true):stains?stainPair():outcomePair();
      caption.innerHTML=site?`<span>Front view · A shows the site before surgery.</span> ${cite(['b-anatomy'])}`:
        stains?'Illustrative stain patterns in two fictional specimens.':
          `<span>ATOMIC and AZUR-1 · Study definitions</span> ${cite(openings.flatMap(o=>byId(D.trials,o.trial).refs))}`;
    }
    emphasize(canvas,o.site);
    $$('[data-timing]',canvas).forEach(el=>el.classList.toggle('active',el.dataset.timing===o.id));
    const colon=o.id==='colon';
    const copy=step==='site'?o.anatomy:step==='endpoint'?o.endpoint:
      'Tumor nuclei lack MLH1 and PMS2 staining but retain MSH2 and MSH6. Nearby control cells stain for both missing proteins. This pattern supports deficient mismatch repair (dMMR). The stains alone cannot diagnose Lynch syndrome.';
    const evidence=step==='endpoint'?trial:step==='stains'?byId(D.assays,'b-mmr-ihc'):row;
    const dest=step==='endpoint'?o.detail:step==='stains'?['labs/diagnostics/b-specimen-controls','Check the controls']:['chapter/1','Start reading'];
    panel.innerHTML=`<h2>Fictional case ${o.letter} · ${colon?'After colon surgery':'Rectal tumor in place'}</h2>
      <p>${copy} ${cite(evidence.refs)}</p>
      <div class="start-links">${go('cases/'+row.id,'Follow case '+o.letter,'primary-button')+arrow(...dest)}</div>`;
    if(save)replace('home/'+o.id+(step==='site'?'':'/'+step));
  }
  $('.opening-controls').onclick=e=>{
    const button=e.target.closest('button');
    if(button?.dataset.case)select(byId(openings,button.dataset.case),showing,true);
    if(button?.dataset.opening)select(selected,button.dataset.opening,true);
  };
  canvas.onclick=e=>{
    const id=clickedMark(e),o=openings.find(o=>o.site===id);
    if(o)select(o,showing,true);
  };
  select(current,stages.some(([k])=>k===section)?section:'site',false);
}

function sites(id,plane){
  view.innerHTML=sectionNav('sites')+heading('Anatomy','Colon, rectum and bowel wall',
    'Choose a label on the figure or a landmark in the list. Compare the outer surface of the colon with the tissues around the rectum.')+
    `<div class="site-detail">
      <figure class="organ-plate">
        <div class="plate-tools" role="group" aria-label="Anatomical view">
          ${layers.map(l=>`<button type="button" data-layer="${l.id}" aria-controls="plate-canvas">${l.name}</button>`).join('')}
        </div>
        <div id="plate-canvas"></div><figcaption id="plate-caption"></figcaption>
      </figure>
      <div>${picker('sites-select','Landmark',choose(D.sites,r=>r.name,id))}
        <article id="site-result" aria-live="polite"></article>
      </div>
    </div>`;
  const menu=$('#sites-select'),canvas=$('#plate-canvas'),summary=$('#site-result');
  let active;
  function select(id,save,plane){
    const site=byId(D.sites,id)||D.sites[0];
    const valid=layers.filter(layer=>layer.marks.some(([key])=>key===site.id));
    const layer=byId(valid,plane)||valid[0];
    menu.value=site.id;
    if(active!==layer){
      active=layer;
      canvas.dataset.mode=layer.id;
      $$('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layer===layer.id)));
      canvas.innerHTML=plate(layer);
      $('#plate-caption').innerHTML=`<span>${layer.caption}</span> ${cite([layer.source])}`;
    }
    emphasize(canvas,site.id);
    const related=layer.id==='pelvis'?[['chapter/25','Read about pelvic MRI'],['labs/pelvis','Explore a pelvic section']]:
      layer.id==='wall'?[['chapter/5','Review invasion'],['specimens','Read a specimen']]:
      [['sites/b-mucosa','Look inside the bowel wall'],['sites/b-mesorectum','Compare the pelvis']];
    summary.dataset.record=site.id;
    summary.innerHTML=`<header><h2>${esc(site.name)}</h2><p>${esc(site.pattern)} ${cite(site.refs)}</p></header>
      ${fields(site,{clue:'Finding',comparison:'Comparison'})}${limit(site)}
      ${links([['chapter/1','Read about anatomy'],...related])}`;
    document.title=site.name+' · CRC Atlas · Benjamin Lewis';
    if(save)replace('sites/'+site.id+(layer===valid[0]?'':'/'+layer.id));
  }
  $('.plate-tools').onclick=e=>{
    const b=e.target.closest('[data-layer]');
    if(!b||b.dataset.layer===active.id)return;
    const layer=byId(layers,b.dataset.layer);
    select(layer.id==='pelvis'?'b-mesorectum':layer.marks[0][0],true,layer.id);
  };
  canvas.onclick=e=>{
    const key=clickedMark(e);
    if(key)select(key,true,active.id);
  };
  menu.onchange=()=>select(menu.value,true);
  select(id,false,plane);
}


function assays(id){
  browse({route:'assays',id,title:'Diagnostic tests and their limits',
    intro:'Check which material was tested, how the result was observed and which interpretations remain possible.',
    hint:'Test, stain or material',
    article:r=>`<div class="smallcap">Test and specimen</div><h2>${esc(r.name)}</h2>
      <p class="record-lead">${esc(r.material)}</p>${fields(r,{observation:'Observation',interpretation:'Interpretation'})}
      ${limit(r)}${references(r)}${links([['specimens','Read a specimen'],['subtypes','Compare tumor types'],
        ['labs/diagnostics','Diagnostic comparisons'],['chapter/14','Read about assays']])}`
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
    document.title=row.gene+' '+row.alteration+' · CRC Atlas · Benjamin Lewis';
    article.dataset.record=row.id;
    const related={
      APC:[['pathways/b-path-wnt','Explore WNT signaling'],['chapter/7','Read about APC']],
      KRAS:[['pathways/b-path-ras','Trace RAS signaling'],['chapter/34','Read about KRAS G12C']],
      NRAS:[['pathways/b-path-ras','Trace RAS signaling'],['chapter/33','Read about RAS and EGFR']],
      BRAF:[['pathways/b-path-braf','Trace RAF signaling'],['chapter/34','Read about BRAF V600E']],
      EGFR:[['pathways/b-path-egfr','Trace EGFR signaling'],['chapter/17','Review acquired resistance']],
      PIK3CA:[['pathways/b-path-pi3k','Follow PI3K signaling'],['chapter/10','Review key pathways']],
      MLH1:[['pathways/b-path-mmr','Explore mismatch repair'],['chapter/13','Resolve discordant stains']]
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
      'b-path-wnt':[['chapter/7','Read about APC'],['labs/structures/1TH1','View β-catenin with APC'],['labs/structures/1JPW','View β-catenin with TCF7L2'],['labs/signaling','Change the pathway inputs']],
      'b-path-ras':[['chapter/9','EGFR, RAS and BRAF'],['variants/b-kras-g12c','Locate KRAS G12C'],['labs/signaling','Change the pathway inputs']],
      'b-path-egfr':[['labs/structures/1YY9/468','Ser468 with cetuximab'],['labs/structures/5SX4/468','Ser468 with panitumumab'],['labs/structures/5SX5/468','Arg468 with panitumumab'],['cases/e-escape','Follow acquired resistance']],
      'b-path-braf':[['chapter/34','Review combination therapy'],['cases/e-braf','Follow the BRAF case']],
      'b-path-pi3k':[['chapter/10','Read about PI3K']],
      'b-path-mmr':[['chapter/11','Mismatch repair and proofreading'],['labs/diagnostics','Review repair stains']]
    }[r.id]||[];
    menu.value=r.id;
    $$('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.path===r.id)));
    document.title=r.name+' · CRC Atlas · Benjamin Lewis';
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
return {home,sites,assays,specimens,subtypes,variants,pathways};
}
return {reader,readingPlate};
})();
