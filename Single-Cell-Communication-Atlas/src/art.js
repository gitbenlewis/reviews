/* Original schematic. Coordinates have no relationship to the dissociated cells. */
function signalPlate(step="send", cover=false) {
  let seed=103322;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  const round=v=>Math.round(v*10)/10;
  const send="M2 328 C46 284 44 281 69 226 C83 197 106 160 140 155 C178 149 192 150 229 119 C257 97 261 87 272 93 C276 105 251 131 247 162 C243 196 246 214 215 245 C184 277 155 279 141 322 Q133 346 120 360 Q108 366 110 347 C114 303 105 289 84 298 Q47 312 10 340 Q-3 345 2 328Z";
  const receive="M379 238 C383 195 405 196 425 160 C453 112 523 102 576 139 C607 160 649 196 643 255 C639 296 617 308 603 337 C577 386 504 382 454 355 C399 324 371 308 379 238Z";
  const stain=(cx,cy,w,h,n,ink)=>many(n,()=>{
    const x=round(cx+w*(rnd()-.5)),y=round(cy+h*(rnd()-.5)), r=round(.35+1.9*rnd()**3);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" opacity="${round(.11+rnd()*.43)}"/>`;
  });
  const nucleus=(x,y,w,h,angle,col,base)=>`<g transform="translate(${x} ${y}) rotate(${angle})">
    <ellipse rx="${w+6}" ry="${h+5}" stroke="${col}" fill="none" stroke-opacity=".5" stroke-dasharray="1 3.5"/>
    <ellipse rx="${w}" ry="${h}" fill="url(#${base})" stroke="${col}" stroke-width="1.7"/>
    <ellipse rx="${w-4}" ry="${h-4}" fill="none" stroke="#fff" stroke-opacity=".5"/>
    ${many(49,()=>{let a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*.83;
      return `<ellipse cx="${round(w*r*Math.cos(a))}" cy="${round(h*r*Math.sin(a))}" rx="${round(.8+rnd()*3.3)}" ry="${round(.7+rnd()*3)}" opacity="${round(.12+rnd()*.34)}" fill="${rnd()<.6?col:"#fff"}"/>`;})}
    <ellipse cx="${round(w*.35)}" cy="${round(-h*.15)}" rx="${w*.245}" ry="${h*.33}" fill="${col}" opacity=".54"/>
    </g>`;
  const particle=(x,y,size=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path d="M-6-2 Q-8-7-2-8 Q2-10 5-5 C12-6 12 4 6 5 C4 12-3 11-5 6 C-12 5-12-2-6-2Z" fill="url(#mol)" stroke="#bc4822" stroke-width="1.4"/><circle cx="-2" cy="-4" r="2.4" fill="#ffde96"/></g>`;
  const vesicles=(x,y,angle,stroke)=>`<g transform="translate(${x} ${y}) rotate(${angle})" stroke="${stroke}" stroke-opacity=".72" fill="none" stroke-linecap="round">${many(4,i=>`<path d="M${2*i} ${6*i} q22 10 41 -1" stroke-width="3.1"/>`)}<circle cx="-4" cy="8" r="3.5"/><circle cx="43" cy="26" r="3"/><circle cx="55" cy="14" r="2.5"/></g>`;
  const mito=(x,y,angle,col)=>`<g transform="translate(${x} ${y}) rotate(${angle})"><rect x="-13" y="-6" width="26" height="12" rx="6" fill="#fff" fill-opacity=".34" stroke="${col}" stroke-width="1.6"/><path d="M-9 1q3 -7 5 -1t5 -1t5 1l3 -2" stroke="${col}" fill="none" stroke-width="1.4"/></g>`;
  const guide=(d,x,y,title,sub,align="start",color="#263d42")=>`<g fill="${color}" font-family="Arial,sans-serif" text-anchor="${align}"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.2" opacity=".78"/><text x="${x}" y="${y}" font-size="16" font-weight="600">${title}</text><text x="${x}" y="${y+18}" font-size="13">${sub}</text></g>`;
  const focus={send:[188,193,35],bind:[367,244,41],read:[515,263,72],test:[301,211,40]}[step];
  return `<svg class="plate" role="img" aria-label="Hypothesis diagram. A fibroblast releases a candidate ligand, which reaches two receptor subunits on a malignant cell. The dotted path to the nucleus is a possible response." viewBox="${cover?'-17 -106 700 700':'-8 18 678 435'}" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <linearGradient id="fib" x2=".84" y2=".85"><stop stop-color="#237b77"/><stop offset=".33" stop-color="#75c4b1"/><stop offset=".65" stop-color="#b0decb"/><stop offset="1" stop-color="#3a9f8c"/></linearGradient>
  <linearGradient id="tum" x1="0" x2=".9" y2=".9"><stop stop-color="#9b89bd"/><stop offset=".42" stop-color="#e5d8ed"/><stop offset=".78" stop-color="#cbb2dc"/><stop offset="1" stop-color="#9582bd"/></linearGradient>
  ${[["na","#84caba","#278782","#105c60"],["nb","#ccb3de","#8c71b7","#553a81"],["mol","#ffc561","#f58c44","#df5d26"]].map(([id,a,b,c])=>`<radialGradient id="${id}" cx=".32" cy=".25" r=".85"><stop stop-color="${a}"/><stop offset=".63" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join("")}
  <clipPath id="insideS"><path d="${send}"/></clipPath><clipPath id="insideR"><path d="${receive}"/></clipPath>
  <pattern id="dotpaper" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".86" fill="#508579" opacity=".25"/></pattern>
  <radialGradient id="wash"><stop stop-color="#eeeadc"/><stop offset="1" stop-color="#fbfaf7"/></radialGradient>
  </defs>
  ${cover?'<rect x="-20" y="-110" width="710" height="710" fill="#e9ede2"/>':""}
  <ellipse cx="334" cy="224" rx="315" ry="185" fill="url(#dotpaper)"/>
  <g fill="none" stroke="#8daba1" opacity=".34" stroke-width="1"><path d="M32 254Q69 105 246 65M177 367Q358 450 445 386" stroke-dasharray="4 6"/><path d="M367 135Q464 22 601 113M656 298q-14 65-52 81"/></g>
  <g${cover?' transform="rotate(-18 335 218) translate(-37 -27) scale(1.09)"':""}>
  <path d="${send}" fill="url(#fib)" stroke="#126960" stroke-width="4"/>
  <g clip-path="url(#insideS)">
    ${many(13,i=>`<path d="M${-14+i*9} 346 Q85 ${172+9*i} 152 ${163+8*i} Q208 ${153+11*i} 277 83" fill="none" stroke="${i%2?"#fff":"#288c7c"}" opacity=".34" stroke-width="1.2"/>`)}
    ${stain(140,202,268,227,392,"#11685f")}
    ${nucleus(132,222,50,28,-38,"#115956","na")}
    ${mito(83,248,103,"#23726a")}${mito(193,237,-43,"#28796e")}${mito(212,164,-43,"#28796e")}
    ${vesicles(184,182,40,"#277969")}
    <path d="${send}" stroke="#fff" stroke-width="10" stroke-opacity=".42" fill="none"/>
    <path d="${send}" stroke="#136a63" stroke-width="2" fill="none"/>
    ${[[188,185],[186,208],[205,193],[222,178]].map(([x,y],i)=>particle(x,y,.64,52*i)).join("")}
  </g>
  <path d="${receive}" fill="url(#tum)" stroke="#574076" stroke-width="5"/>
  <g clip-path="url(#insideR)">
    ${stain(510,243,275,256,630,"#72518f")}
    ${many(9,i=>`<ellipse cx="513" cy="${244+i}" rx="${76+i*3}" ry="${66+i*2}" fill="none" opacity=".3" stroke="#9169a2" stroke-dasharray="${20+2*i} ${30+2*i}" transform="rotate(${i*7} 513 244)"/>`)}
    ${vesicles(455,183,-22,"#9376ab")}${vesicles(516,323,-20,"#9376ab")}
    ${mito(561,172,35,"#71518f")}${mito(471,335,37,"#71518f")}${mito(596,279,-59,"#71518f")}${mito(436,203,-46,"#71518f")}
    ${nucleus(519,248,62,58,14,"#493278","nb")}
    <path d="M483 248q15 -25 31 3t33 0M483 255q15 25 31 -3t33 0" stroke="#fff8e7" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${many(11,i=>{let y=Math.sin((i+1)*Math.PI/5.6)*12;return `<path d="M${485+i*5.8} ${round(252-y)} v${round(2*y)}" stroke="#f3dcad" stroke-width="1.5"/>`;})}
    <path d="${receive}" stroke="#fff" stroke-opacity=".55" fill="none" stroke-width="11"/><path d="${receive}" stroke="#604481" fill="none" stroke-width="2"/>
  </g>
  ${many(2,i=>`<g transform="translate(${380-i*3} ${229+23*i}) rotate(${i?-6:12})" stroke="${i?"#523173":"#8854a2"}" stroke-width="6" fill="none" stroke-linecap="round"><path d="M-26 -7 Q-25 2-14 0H11q6 0 10 7M-26 7Q-23 0-14 0"/><path d="M-2 -2v5" stroke-width="12"/></g>`)}
  ${[[241,210,1],[269,187,.84],[285,228,.86],[308,200,1.16],[325,253,.64],[340,218,.78],[352,239,1]].map(([x,y,k],i)=>particle(x,y,k,i*33)).join("")}
  <path d="M249 257q40 33 91 11M334 265l7 3-5 6" stroke="#bb542b" stroke-width="1.8" fill="none"/>
  <path d="M404 248L430 237 448 254 475 247" stroke="#503073" stroke-width="2.3" fill="none" stroke-dasharray="3 5"/>
  ${[[407,248],[429,237],[448,254]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#f7e8c8" stroke="#5a3a7b" stroke-width="2"/>`).join("")}
  ${cover?"":`<circle cx="${focus[0]}" cy="${focus[1]}" r="${focus[2]}" fill="none" stroke="#bc4f26" stroke-width="1.8" stroke-dasharray="4 4"/>
    ${guide("M120 160V110H60",58,79,"Fibroblast","Candidate sender","start","#11655e")}
    ${guide("M300 179V122",300,91,"TGFB2","Ligand","middle","#ad4521")}
    ${guide("M525 126V83H602",605,52,"Malignant cell","Receiver","end","#5a427c")}
    ${guide("M366 267V335H278",274,355,"TGFBR1 + TGFBR2","Receptor complex","start","#583f76")}
    ${guide("M555 271L587 309V395",615,414,"Gene program","Possible response","end","#583f76")}`}
  </g></svg>`;
}
