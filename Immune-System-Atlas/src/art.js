// Original diagrams. Shapes are symbolic and their sizes are not comparable.
const circle = (x,y,r,fill,edge='none',w=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="${w}"/>`;
const path = (d,stroke='#164f4b',width=2,fill='none') => `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
const group = (shape,x,y,k=1,r=0) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${r} 50 50)">${shape}</g>`;
const repeat = (n,fn)=> Array.from({length:n},(_,i)=>fn(i)).join('');
const pine='#125855', wave='#298d89', light='#9fdbcd', deep='#264d73', rust='#9f522a', gold='#ebb44e', apricot='#f8d6a5', red='#ab4942', rose='#e99280';
const ray = (n,shape)=>repeat(n,i=>`<g transform="rotate(${i*360/n} 50 50)">${shape}</g>`);
const yShape = (color=rust) => path('M50 83V49L24 19M50 49L76 19',color,10)+path('M30 32L18 19M70 32L82 19',gold,5);
const specks = (n,color,r=1.6) => repeat(n,i=>{
  const a=2.4*i, t=Math.sqrt((i+.5)/n)*32;
  return circle(50+t*Math.cos(a),50+t*Math.sin(a),r,color);
});
function cellBody(type) {
  const cellColors={
    dendritic:[light,pine,deep],macrophage:['#a7dad1',pine,'#368381'],
    neutrophil:['#cbdde9',deep,'#5c5690'],eosinophil:['#ffccbb',red,'#764b75'],
    mast:['#e0cbea','#784680','#6f5480'],nk:['#b1d8de','#315d86','#3f7595'],
    bcell:['#f8d2a1',rust,'#bc6939'],helper:[apricot,rust,'#d77a35'],
    plasma:['#edd1be','#9b563a','#864c65'],treg:['#ebd6ae','#855833','#9f6350'],
    tcell:['#ffe3a4','#986225','#c98523']
  };
  const [base,line,core]=cellColors[type];
  let body=circle(50,50,37,base,line,1.8)+circle(50,50,33,'none',line,.55);
  let nucleus=circle(48,49,25,core,line,1.3)+path('M32 39Q44 23 60 32','#ffffff80',1.7);
  if(type==='dendritic'){
    body=path('M38 30 Q37 22 25 8 Q40 16 46 28 Q55 26 59 5 Q65 20 58 31 Q72 35 87 14 L80 34 L96 36 Q73 41 74 51 Q75 60 95 63 L76 67 L81 85 Q65 64 57 76 L48 97 L44 80 Q32 70 14 87 Q25 70 26 61 L4 60 Q32 49 17 38 L5 23 Q24 33 38 30Z',line,1.65,base)+path('M27 41Q43 47 25 71 M66 40Q51 58 78 62 M43 30L46 39',line,1.2);
    nucleus=path('M49 34C69 33 72 56 59 56Q49 53 47 65C31 76 25 37 49 34Z',pine,1,core);
  }
  if(type==='macrophage') {
    body=path('M21 28Q11 11 32 15Q42 4 63 16Q72 22 77 19Q91 22 82 30Q64 34 75 47Q81 55 88 43Q98 64 75 76Q64 91 54 84Q29 93 23 76Q2 75 16 54Q4 36 21 28Z',line,2,base);
    nucleus=path('M34 29C49 17 65 27 58 39Q35 41 48 57C58 82 7 65 34 29Z',line,1.2,core)+circle(67,63,9,'#d7edda',wave)+circle(68,62,4,red);
  }
  if(type==='neutrophil'||type==='eosinophil'){
    nucleus=path(type==='neutrophil'?'M32 41Q56 17 68 44Q71 68 51 67':'M35 46Q48 67 64 51',core,6)+circle(33,42,13,core)+circle(66,45,13,core)+(type==='neutrophil'?circle(46,67,12,core):'');
  }
  if(type==='mast'||type==='nk') nucleus=circle(40,50,18,core)+specks(28,type==='nk'?pine:'#743e7f',2.6);
  if(type==='plasma') nucleus=circle(34,58,16,core)+repeat(5,i=>path(`M${42+i*4} ${21+i*2}Q${80+i*3} 48 ${51+i*3} ${79-i}`,line,1.7));
  if(type==='bcell') body+=ray(9,group(yShape(line),41,-2,.18));
  if(type==='tcell'||type==='helper'||type==='treg') body+=ray(type==='tcell'?20:12,path('M48 14L48 8M52 14L52 8',line,1.6));
  if(type==='helper') body+=circle(82,78,8,wave)+circle(91,66,4,wave);
  if(type==='treg') body+=circle(79,75,11,pine)+path('M73 75H85','#fff',3);
  const dots=type==='eosinophil'?specks(48,red,1.75):specks(29,line,1.1);
  return body+`<g opacity=".45">${dots}</g>`+nucleus+`<g opacity=".24">${specks(43,'#fff',.9)}</g>`;
}
function epithelial(n=4,dx=3,dy=31,width=23,height=41) {
  return repeat(n,i=>{
    const x=dx+i*width, y=dy+2*Math.cos(i*4);
    return `<rect x="${x}" y="${y}" width="${width-1}" height="${height}" rx="6" stroke="${pine}" fill="${i%3===0?'#a6d9c8':'#c3e4dc'}" stroke-width="1.2"/>`+
      repeat(5,k=>path(`M${x+3+k*width/5} ${y+1}q5 -8 1 -14`,wave,1.5))+
      `<ellipse cx="${x+width/2}" cy="${y+height*.65}" rx="${width*.25}" ry="${height*.21}" fill="${wave}"/>`;
  })+path(`M${dx} ${dy+height+5}h${n*width}`,pine,2);
}
const erythrocyte=`<ellipse cx="50" cy="50" rx="30" ry="20" fill="${rose}" stroke="${red}" stroke-width="2"/><ellipse cx="50" cy="50" rx="16" ry="8" fill="#fbcaba" stroke="${red}" stroke-width="1.5"/>`;
const anatomy = {
  airway:()=>path('M47 38C31 15 13 46 9 77Q10 95 41 78Q49 74 47 38ZM53 38C69 15 87 46 91 77Q89 95 59 78Q51 74 53 38Z',pine,2,light)+path('M50 9V39L29 56M50 39L71 56',pine,7)+path('M27 55L21 72M33 53L38 68M69 55L65 68M72 55L82 68',pine,3)+path('M50 9V39L29 56M50 39L71 56','#f5e5ce',2.5),
  epithelial:()=>epithelial(),
  skin:()=>path('M7 28Q24 23 43 28T93 28V71H7Z',rust,1.8,apricot)+path('M7 35Q22 45 39 36T68 38T93 37',red,6)+path('M13 56Q22 62 38 55T64 57T89 54',rust,1.8)+repeat(4,i=>circle(19+20*i,70,10,gold,rust,1.4))+path('M61 54Q63 36 52 12',pine,3),
  gut:()=>path('M27 75Q10 72 16 53V31Q12 15 30 18H73Q87 15 83 29L86 63Q84 78 70 75Q50 71 53 91',red,15)+path('M27 75Q10 72 16 53V31Q12 15 30 18H73Q87 15 83 29L86 63Q84 78 70 75Q50 71 53 91',rose,11)+path('M30 54V36Q30 28 38 32H62Q74 39 62 43H43Q34 47 43 52H61Q78 58 61 63H38',rust,6),
  blood:()=>group(erythrocyte,-12,-10,.87,-24)+group(erythrocyte,35,6,.72,33)+group(erythrocyte,7,27,1,-15),
  marrow:()=>group(path('M38 28C12 17 37 -3 49 13C69 -1 84 19 62 28V72C82 85 64 101 50 88C35 104 14 82 38 71Z',rust,2,'#fee8ba')+path('M48 25V76M54 25V76',rose,4)+repeat(7,i=>circle(48+i%2*5,31+i*6,2,red)),0,0,1,35),
  thymus:()=>path('M48 75Q35 98 17 78Q9 59 21 44C7 29 36 10 44 29Q54 46 48 75ZM52 75Q65 98 83 78Q91 59 79 44C93 29 64 10 56 29Q46 46 52 75Z',red,2,rose)+repeat(3,i=>path(`M24 ${41+i*14}l13 6 M76 ${41+i*14}l-13 6`,red,2)),
  node:()=>path('M4 32L24 38M11 70L28 61M44 6V28M60 47L94 62',wave,4)+path('M68 22C30 -3 -3 46 30 79Q50 96 69 78Q80 69 66 56Q56 49 73 41Q81 33 68 22Z',pine,2,light)+repeat(6,i=>circle(49-23*Math.sin(i*.63),49-25*Math.cos(i*.63),6,wave,pine,1))+path('M56 32Q32 50 55 69',pine,2),
  spleen:()=>path('M71 20C34 -1 7 40 22 77Q36 96 55 78Q57 59 77 46Q92 34 71 20Z','#874063',2,'#ca7a8d')+path('M46 46Q67 49 83 71M39 59Q69 60 78 81',red,4)+repeat(5,i=>circle(32+i%3*11,30+10*i,4,'#fce2c3')),
  lymph:()=>path('M15 4Q17 45 50 51T83 95 M85 8Q87 38 52 52',wave,5)+group(anatomy.node(),17,16,.7),
  thyroid:()=>path('M44 9V92M57 9V92','#719ca0',5)+repeat(12,i=>path('M41 '+(11+i*7)+'h19',pine,1.1))+path('M45 50C42 34 31 5 19 19C8 32 10 59 24 76Q42 95 46 66H55Q67 94 80 72C99 37 80 0 68 21Q60 31 55 48Z',red,2,rose)+path('M22 29Q17 54 33 69 M74 31Q80 57 68 68','#fbcfaf',4),
  liver:()=>path('M6 51C5 30 17 21 37 20Q64 21 94 37Q89 51 65 55L50 65Q31 70 12 83Q5 67 6 51Z','#793d3e',2,'#b85f52')+path('M55 26Q51 43 57 58M11 48Q16 28 34 27','#ebaa81',3)+path('M35 59Q34 75 42 72Q48 70 42 57Z',pine,1.3,wave),
  organ:()=>path('M63 12C40 4 9 29 16 64Q22 94 47 86Q62 81 55 63Q48 44 72 43Q94 23 63 12Z',red,2,rose)+path('M56 35Q70 49 86 45M46 52Q62 52 79 69V88',rust,4),
  placenta:()=>circle(50,48,37,'#efb9ad',red,2)+path('M79 92Q88 66 52 46L42 24M54 47L74 31M52 46L29 55M45 50L45 69M29 55L24 38M60 45L70 51M38 49L39 34M52 46L63 71',red,3),
  heart:()=>path('M49 89Q10 57 12 38Q14 11 37 26L44 6L56 11L51 29Q75 9 88 37Q96 63 49 89Z',red,2,rose)+path('M42 38Q47 62 69 68M53 54L41 75M56 42L69 25',red,3)
};
const patterns = {
  virus:()=>ray(13,path('M50 20V10',deep,2.4)+circle(50,9,4,gold,deep,1.8))+circle(50,50,30,'#a5c3d7',deep,2)+circle(50,50,23,'#6a9ab2',deep,1.2)+path('M36 58Q41 25 45 47T61 46T63 58',apricot,3),
  basophil:()=>circle(50,50,37,'#d9d6ed','#4b4275',1.8)+path('M27 34Q39 13 52 40Q74 27 71 55Q65 77 45 61Q26 67 27 34Z','#675482',1,'#776698')+specks(34,'#423e73',3.9),
  capsule:()=>circle(50,50,43,'#ecddbb',rust,1.6)+circle(50,50,36,apricot,rust,1.2)+circle(50,50,28,light,pine,2)+path('M29 43Q54 29 41 47T63 58T54 34',pine,3),
  rna:()=>path('M15 76C20 34 64 93 57 43Q53 11 74 20Q86 24 73 42Q55 51 71 76',pine,4)+path('M22 61L15 48M33 60L31 43M44 62L48 76M56 55L40 49M59 33L73 29M66 64L83 59M69 75L82 80',rust,3),
  microbe:()=>group(path('M34 39C34 17 65 17 65 39V62C65 84 34 84 34 62Z',pine,2,light)+path('M51 79Q68 95 76 70M35 47l-9 -5M35 58l-8 5M65 48l8 -5M65 59l8 4',pine,2)+path('M43 39Q60 41 47 52T56 65',wave,4),-24,12,1,-25)+group(path('M34 39C34 17 65 17 65 39V62C65 84 34 84 34 62Z',pine,2,light)+circle(51,46,6,wave)+circle(45,61,4,wave),24,-11,.89,33),
  pollen:()=>ray(16,path('M43 21L50 8L57 21',rust,1.5,gold))+circle(50,50,33,gold,rust,2)+circle(50,50,25,apricot,rust,1.5)+specks(18,rust,2.3),
  fungus:()=>path('M12 90Q54 61 48 20M43 50L24 35M52 88L69 33M62 59L80 47',rust,5)+[[48,18],[73,26],[80,46],[25,35]].map(([x,y])=>circle(x,y,10,apricot,rust,2)+circle(x+6,y-9,5,gold,rust,1.5)).join(''),
  worm:()=>path('M12 29C32 -8 94 80 55 83S4 43 47 50S94 30 82 18',rust,11)+path('M12 29C32 -8 94 80 55 83S4 43 47 50S94 30 82 18',apricot,7),
  tissue:()=>repeat(3,i=>repeat(3,j=>group(path('M27 20L73 15L93 65L55 91L13 74L6 39Z',wave,4,light)+circle(50,51,21,wave),6+i*28,5+j*29,.31,(j+i)*14))),
  injury:()=>path('M7 34H37L52 61L63 34H93V78H7Z',rust,2,apricot)+path('M7 35H37L52 63L63 35H93',red,5)+path('M50 37Q38 31 50 11Q63 32 50 37Z',red,2,rose),
  antibody:()=>yShape(pine)+path('M18 18L27 29M82 18L73 29',rust,5),
  complement:()=>ray(10,path('M51 11Q65 9 58 23L54 34Q35 36 44 10Z',pine,1.5,light))+circle(50,50,16,'#fef3cf',wave,2),
  cytokine:()=>repeat(8,i=>circle(18+i%3*27+6*Math.sin(i),22+Math.floor(i/3)*27,5+i%4,[gold,wave,rose][i%3],pine,1.3)),
  receptor:()=>path('M8 66H92M8 76H92',wave,4)+path('M38 87V50Q21 47 25 27L36 29Q50 50 64 29L75 27Q76 47 57 50V87',pine,2,light)+circle(50,23,13,gold,rust,2),
  mhc:()=>path('M10 85H90M47 85V63M60 85V60',pine,4)+path('M20 29L30 26Q42 57 70 26L82 28L72 54Q51 80 28 54Z',pine,2,light)+path('M19 15Q24 28 37 24T62 20T87 15',rust,7)+repeat(4,i=>circle(29+i*15,19-i,3.5,gold)),
  dna:()=>group(repeat(10,i=>path(`M${50-19*Math.cos(i*.58)} ${8+i*9}H${50+19*Math.cos(i*.58)}`,wave,2.7))+path('M30 7C30 40 70 25 70 50S30 72 30 93',pine,5)+path('M70 7C70 40 30 25 30 50S70 72 70 93',rust,5),0,0,1,32),
  nucleus:()=>circle(50,50,40,light,pine,2)+circle(48,49,30,'#98b5c6',deep,2)+circle(42,44,9,deep)+specks(25,deep,1.8),
  molecule:()=>path('M20 66L45 46L38 20M45 46L73 70M45 46L77 26',pine,5)+[[20,66],[45,46],[38,20],[73,70],[77,26]].map(([x,y],i)=>circle(x,y,i===1?15:9,[wave,apricot,gold,light,rose][i],pine,1.6)).join(''),
  shield:()=>path('M50 8L84 22Q86 72 50 92Q14 72 16 22Z',pine,2,light)+path('M34 48L46 61L67 34',pine,6),
  time:()=>circle(50,50,38,'#fff5de',pine,3)+ray(12,path('M50 15V22',pine,2))+path('M50 30V52L68 66',rust,5),
  memoryB:()=>group(cellBody('bcell'),-3,0,.92)+group(patterns.time(),49,47,.55),
  mait:()=>cellBody('tcell')+group(patterns.mhc(),50,51,.48),
  memory:()=>group(cellBody('tcell'),-3,0,.92)+group(patterns.time(),49,47,.55),
  vaccine:()=>group(path('M35 24H65V70L50 80L35 70Z',pine,2,light)+path('M50 80V99M50 24V7M32 7H68M24 24H76',pine,4)+repeat(4,i=>path(`M37 ${35+8*i}h12`,wave,2)),0,0,1,43),
  tumor:()=>[[9,11],[40,7],[13,43],[47,42],[28,24]].map(([x,y],i)=>group(path('M8 34Q20 9 40 17Q81 -5 92 35Q108 75 73 87Q53 101 28 85Q2 74 8 34Z',red,4,i%2?rose:'#f5b8ac')+circle(54,45,27,'#a95169'),x,y,.48,i*12)).join(''),
  test:()=>group(path('M34 14H66V76Q50 99 34 76Z',deep,2,'#e5f3f7')+path('M38 41H62V74Q50 92 38 74Z',red,1,rose)+path('M30 14H70',deep,7),0,0,1,22),
  chart:()=>path('M12 11V84H91',pine,3)+repeat(4,i=>path(`M${27+i*18} 78v-${[28,44,59,30][i]}`,[wave,gold,pine,rust][i],11)),
  assay:()=>path('M12 10V84H90',pine,2.5)+repeat(28,i=>circle((i%2?62:30)+13*Math.cos(i*3.68), (i%2?32:61)+13*Math.sin(i*2.5),3,i%2?wave:rust))
};
const artCache = new Map();
function art(key) {
  if(!artCache.has(key)) artCache.set(key,(anatomy[key]||patterns[key]||(()=>cellBody(key)))());
  return artCache.get(key);
}
function icon(key, cls='glyph') {
  return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 100 100">${art(key)}</svg>`;
}
function plate(keys,caption='',arrows=true) {
  return `<svg class="plate" viewBox="0 0 440 126" aria-hidden="true">
    ${keys.map((k,i)=>group(art(k),18+i*150,8,1.08)).join('')}
    ${repeat(arrows?keys.length-1:0,i=>group(path('M3 50H77M62 35L78 50L62 65',pine,4),132+150*i,44,.36))}
  </svg>${caption?`<p class="caption">${esc(caption)}</p>`:''}`;
}
function airwayScene(which) {
  const recall=which===2, pollen=which===3;
  const intro=recall?'Antibody in mucus':pollen?'Pollen at the surface':'Viral particles';
  const lower=recall?'Memory T cell':pollen?'Mast cell with IgE':'Dendritic cell';
  const leader=(x,y,x2,y2,text)=>path(`M${x} ${y}H${x2-14}L${x2} ${y2}`,pine,1)+circle(x,y,2.5,pine)+`<text x="${x2+6}" y="${y2+4}" font-size="14" fill="${pine}">${text}</text>`;
  return `<svg class="scene" viewBox="0 0 470 287" role="img" aria-label="Airway cross section. ${intro} above the epithelium. ${lower} below.">
    <path d="M6 87Q90 63 176 88T310 85V150H6Z" fill="#d5ede7"/>
    <path d="M6 161H310V259Q188 276 6 257Z" fill="#f8e9cd"/>
    ${group(epithelial(10,5,108,30,49),0,0)}
    ${group(art(pollen?'pollen':'virus'),21,20,.56,-10)}
    ${group(art(pollen?'pollen':'virus'),154,37,.45,24)}
    ${group(art(pollen?'pollen':'virus'),224,9,.57)}
    ${group(art(recall?'memory':pollen?'mast':'dendritic'),106,158,1.12)}
    <path d="M6 179Q57 192 100 245L81 261Q46 231 6 227Z" fill="#f7d1bf" stroke="#bf7770" stroke-width="1.3"/>
    ${group(erythrocyte,0,175,.75,16)}
    ${group(erythrocyte,28,202,.6,-25)}
    ${recall?repeat(6,i=>group(yShape(),55+i*40,57+13*Math.cos(i*3),.38,i*26-40)):''}
    ${pollen?repeat(5,i=>group(yShape(),105+25*i,168-16*Math.sin(i*.78),.29,-65+i*30)):''}
    ${leader(recall?228:258,recall?71:42,323,37,intro)}
    ${leader(282,130,323,119,'Airway lining')}
    ${leader(183,211,323,212,lower)}
  </svg>`;
}
