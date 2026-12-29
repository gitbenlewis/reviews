'use strict';
const C={ink:'#123f43',teal:'#087b77',leaf:'#4ea59b',jade:'#97d5be',rust:'#bf542c',gold:'#ee944e',red:'#c8614a',rose:'#ec9c88',paper:'#faf9f4',sand:'#f4eddf'};
function series(n,fn){return Array.from({length:n},(_,i)=>fn(i)).join('')}
function group(transform,body,attrs=''){return `<g transform="${transform}" ${attrs}>${body}</g>`}
function circle(x,y,r,fill,attrs=''){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`}
function path(d,fill='none',stroke=C.ink,width=1.5,attrs=''){return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${attrs}/>`}
function svg(title,body,w=640,h=425,cls=''){return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHTML(title)}" xmlns="http://www.w3.org/2000/svg"><title>${escapeHTML(title)}</title>${body}</svg>`}
function tag(x,y,value,anchor='start',size=14){return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" fill="${C.ink}" font-size="${size}" text-anchor="${anchor}" font-weight="600">${escapeHTML(value)}</text>`}
function ink(seed){
  let s=seed;
  return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
}
// Decorative stipples are deterministic. Diagram positions are schematic.
function antibody(x,y,scale=1,angle=0,faint=false){
  const piece=(dx,dy,w,h,tilt,light=false)=>group(`translate(${dx} ${dy}) rotate(${tilt})`,
    `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${w*.46}" fill="${light?'#ffcc88':'#f18a54'}" stroke="#923d23" stroke-width="1.7"/>`+
    path(`M${-w*.26} ${-h*.29}v${h*.52}`,'none','#fff0bc',2.5)+
    series(6,i=>path(`M${w*.23} ${-h*.24+i*h*.092}l${w*.16} -2`,'none','#b74b26',.95)));
  const half=path('M7 15 Q8 0 14 -5 L22 -15 M7 38V48 M31 -30L49 -49 M47 -17L61 -30','none','#8e482d',3)+
    path('M24 -14L36 -3','none','#9e4c2d',2)+piece(9,25,16,32,0)+piece(9,60,17,33,-1)+piece(27,-21,17,38,44)+piece(54,-49,17,36,43)+piece(43,-10,14,34,44,true)+piece(69,-36,14,37,42,true);
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,path('M-11 4H11 M-10 9H10','none','#9e4c2d',2)+half+group('scale(-1 1)',half),`opacity="${faint?.36:1}"`);
}
function nucleus(x,y,s,tone=0){
  const r=ink(Math.round(100*x+20*y+235*s+tone*99));
  return group(`translate(${x} ${y}) scale(${s})`,circle(0,0,16,tone?'#b95e4a':'#19615f','stroke="#154743" stroke-width="1.3"')+
    path('M-14 -1Q-9 -19 6 -12','none','#caece1',1.4)+series(24,()=>{const u=r()*6.28,v=r()*13;return circle(Math.cos(u)*v,Math.sin(u)*v,r()*1.5+.3,r()>.5?'#0c4147':'#a8ded3','opacity=".65"')})+circle(4,-1,3.6,'#e5b070'));
}
function wash(id){
  const r=ink(912);
  return `<defs><radialGradient id="${id}wash"><stop stop-color="#c5e5d8"/><stop offset=".75" stop-color="#dbede3"/><stop offset="1" stop-color="#eaf0e5" stop-opacity="0"/></radialGradient><linearGradient id="${id}cell" x1="0" x2=".5" y1="0" y2="1"><stop stop-color="#d1f1df"/><stop offset=".64" stop-color="#70b8aa"/><stop offset="1" stop-color="#2d8a80"/></linearGradient><clipPath id="${id}clip"><rect x="12" y="2" width="616" height="404" rx="152"/></clipPath></defs>`+
   `<ellipse cx="322" cy="216" rx="303" ry="232" fill="url(#${id}wash)"/>`+
   series(200,()=>{const u=r()*6.283,v=Math.sqrt(r());return circle(317+267*v*Math.cos(u),215+183*v*Math.sin(u),r()**4*3+.48,r()>.19?'#408b78':'#b67837',`opacity="${r()*.4+.09}"`)});
}
function leader(x,y,tx,ty,label,align='start'){
  const end=tx+(align==='end'?-1:1)*(label.length*9+11);
  return path(`M${x} ${y}L${(x+end)*.5} ${ty-5}H${end}`,'none',C.ink,1.2)+circle(x,y,3.5,C.ink,'stroke="#fff" stroke-width="1.2"')+tag(tx,ty,label,align,17).replace('<text ', '<text paint-order="stroke" stroke="#faf9f4" stroke-width="5" stroke-linejoin="round" ');
}
function follicle(id,inflamed=false){
  const r=ink(63);
  const cell=i=>group(`translate(304 611) rotate(${i*11}) translate(0 -358)`,
    path('M-33 4 Q-41 -26 -35 -51 C-33 -64 -9 -56 5 -61 C16 -64 44 -63 39 -42 L31 13 Q3 30 -33 4',`url(#${id}cell)`,C.ink,1.65)+
    path('M-31 -29Q-32 -54 -19 -54L12 -57','none','#edf7df',3)+
    series(26,()=>circle(r()*54-26,r()*49-45,r()*1.7+.45,r()>.5?'#e9ebad':'#347b71','opacity=".68"'))+
    nucleus(3+r()*8,-21+r()*8,1.05+r()*.18)+
    series(9,k=>path(`M${-25+k*6} ${11+5*Math.sin(k*.36)}l${r()*4-2} ${r()*9+3}`,'none',C.ink,1.45)));
  const receptor=(x,y,a)=>group(`translate(${x} ${y}) rotate(${a})`,path('M-5 13V-8 Q-28 -30 -14 -42 L-4 -33 Q0 -19 7 -33 L15 -42 Q27 -28 6 -7 V13Z','#358d83',C.ink,2)+path('M1 10V-7','none','#bce8d0',2.5));
  const lymphocytes=[[212,125],[310,122],[255,160],[354,155],[295,187],[391,184]].map(([x,y],i)=>
    group(`translate(${x} ${y})`,circle(0,0,25,'#a8bfd1','stroke="#1e4a62" stroke-width="2"')+nucleus(-2,0,1.06,i%2))).join('');
  return `<g clip-path="url(#${id}clip)">`+circle(304,611,360,'#fde4bf')+
    series(110,()=>circle(44+r()*523,258+Math.abs(r()-.5)*215+34,r()*2.6+.5,'#cf9054','opacity=".48"'))+
    series(7,i=>path(`M70 ${321+i*13} Q240 ${212+i*18} 552 ${341+i*12}`,'none','#d5a361',1,'opacity=".42"'))+
    series(11,i=>cell(i-5))+
    group('translate(304 611)',[-45,-28,-12,18,34,49].map(k=>group(`rotate(${k})`,receptor(0,-414,0))).join(''))+
    (inflamed?lymphocytes:receptor(305,194,0)+antibody(208,63,.4,39,true)+antibody(475,132,.49,-15,true)+antibody(133,134,.38,15,true)+antibody(345,81,1.05,161))+
    series(6,k=>circle(255+k*11,288+14*Math.sin(k*.93),4.5,C.gold,'stroke="#943b23" stroke-width="1.3"'))+'</g>'+
    (inflamed?leader(312,109,589,56,'Immune cells','end'):leader(339,85,26,35,'Antibody')+leader(318,174,609,167,'Receptor','end'))+leader(215,214,14,185,'Thyroid cell')+leader(372,340,606,396,'Follicle','end');
}
function junction(id,musk=false){
  const r=ink(733);
  let top=path('M227 -16Q259 64 163 80 C83 96 85 152 161 154 Q311 175 441 154 C535 134 479 87 389 79 Q306 69 330 -18Z','#f5cc95','#855138',2);
  top+=series(12,k=>{const x=150+k*26,y=100+Math.sin(k*1.6)*16;return circle(x,y,11,'#fcf1cf','stroke="#a3613f" stroke-width="1.6"')+series(6,()=>circle(x-6+12*r(),y-5+10*r(),1.9,C.rust))});
  let edge='M40 295Q68 265 88 268';
  for(let i=0;i<9;i++)edge+=' q19 -6 25 0 q7 4 4 48 q-3 32 9 29 q10 0 8 -30 q-3 -43 9 -47';
  edge+=' Q610 282 622 295 V430H40Z';
  const sites=musk?[73,103,131,210,401,423,527,560,585]:Array.from({length:9},(_,i)=>101+i*55);
  let tile=path(edge,`url(#${id}cell)`,C.ink,2.4)+sites.map(x=>group(`translate(${x} 268)`,path('M-7 8V-8L-13 -20L-4 -26L0 -17L5 -26L13 -21L7 -8V8Z','#197b73',C.ink))).join('');
  tile+=series(4,k=>path(`M74 ${358+10*k} Q280 ${378+10*k} 563 ${348+10*k}`,'none','#126b6d',2));
  const binding=musk?path('M293 285V230Q276 219 294 210Q318 216 305 232L306 285Z','#8f5283',C.ink,2)+antibody(322,199,.33,185):
    antibody(267,194,.7,140)+antibody(405,203,.5,176)+antibody(181,212,.55,176);
  return `<g clip-path="url(#${id}clip)">`+top+circle(416,189,3,C.rust)+series(38,()=>circle(131+314*r(),167+72*r(),1.2+2.4*r(),C.rust))+tile+binding+'</g>'+
   leader(210,98,15,50,'Nerve')+leader(416,189,627,58,'Transmitter','end')+(musk?leader(300,243,12,185,'MuSK')+leader(423,251,614,210,'AChR','end'):leader(176,210,12,197,'Antibody')+leader(431,273,626,222,'Receptor','end'))+leader(247,359,15,398,'Muscle');
}
function assay(id){
  const r=ink(280);
  return `<g clip-path="url(#${id}clip)">`+circle(320,210,181,C.paper,'stroke="#28645e" stroke-width="1.3"')+
   circle(320,210,173,'#0d4043')+series(3,j=>series([1,6,12][j],i=>{
     const a=i*Math.PI*2/[1,6,12][j]+j*.3;
     return group(`translate(${320+67*j*Math.cos(a)} ${210+67*j*Math.sin(a)}) rotate(${i*42})`,
      path('M-27 -5 Q-26 -33 0 -29 T34 -3 Q26 27 1 30 T-27 -5Z','#165350','#35746c',1.2)+circle(0,0,19,'#2e786d')+series(44,()=>{const b=r()*6.28,d=Math.sqrt(r())*18;return circle(d*Math.cos(b),d*Math.sin(b),1.1+r()*1.8,'#b8f68d',`opacity="${r()*.55+.43}"`)}));
   }))+'</g>'+leader(272,100,16,65,'Nucleus')+leader(414,271,618,349,'Staining','end');
}
function plate(key,id='hero'){
  const label={hashimoto:'Immune cells next to thyroid follicle cells in Hashimoto’s thyroiditis.',musk:'An antibody binds MuSK. Acetylcholine receptors are less concentrated opposite the nerve.',thyroid:'A stimulating antibody binds to a receptor on a thyroid follicle cell.',nerve:'Antibodies at the muscle surface can impair signaling across the nerve–muscle junction.',ana:'Schematic fluorescent staining of nuclei on a laboratory slide. This is not a patient image.'};
  return svg(label[key],wash(id)+({thyroid:follicle,hashimoto:follicle,nerve:junction,musk:junction,ana:assay}[key])(id, key==='musk'||key==='hashimoto'),640,425,'plate');
}
