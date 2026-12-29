'use strict';
const organs={adrenal:'Adrenal glands',blood:'Blood',vessel:'Blood vessels',brain:'Brain & spinal cord',ear:'Ears',eye:'Eyes',gut:'Digestive tract',gland:'Salivary glands & mouth',joint:'Joints',kidney:'Kidneys',liver:'Liver & bile ducts',lung:'Lungs',muscle:'Muscle',nerve:'Peripheral nerves',pancreas:'Pancreas',pregnancy:'Pregnancy',skin:'Skin & hair',thyroid:'Thyroid'};
const diagramLabels={...organs,immune:'Immune regulation',people:'Study population',gene:'Genetics'};
function organIcon(type){
  const leaf=(d)=>path(d,C.jade,C.ink,2.2),stem=d=>path(d,'none',C.ink,2),orange=d=>path(d,'#ffc38a','#ad532e',2);
  const lines=d=>path(d,'none',C.teal,1.6);
  switch(type){
    case 'immune':return circle(47,48,34,C.jade,'stroke="#155251" stroke-width="2"')+nucleus(44,49,1.43)+series(9,i=>group(`rotate(${i*40} 47 48)`,stem('M47 14V8L42 4M47 8L52 4')));
    case 'people':return series(3,i=>group(`translate(${[22,78,50][i]} ${[31,31,40][i]})`,circle(0,0,12,i===2?C.gold:C.jade,'stroke="#155251" stroke-width="2"')+(i===2?orange:leaf)('M-18 42V33Q-18 14 0 14T18 33V42Z')));
    case 'gene':return series(9,i=>{const x=Math.cos(i*Math.PI/4)*25;return path(`M${50-x} ${10+i*10}h${x*2}`,'none',i%2?C.gold:C.leaf,3)})+path('M25 10C25 30 75 30 75 50S25 70 25 90','none',C.ink,4)+path('M75 10C75 30 25 30 25 50S75 70 75 90','none',C.teal,4);
    case 'thyroid':return leaf('M45 44Q39 11 19 11 Q3 36 22 77Q38 93 43 63H57 Q62 93 78 77 Q97 36 81 11 Q61 11 55 44Z')+series(5,k=>lines(`M${45-k*3} ${29+k*8}l-14 -5 M${55+k*3} ${29+k*8}l14 -5`))+orange('M46 72h8v12h-8Z');
    case 'eye':return leaf('M4 50Q45 -9 96 50Q50 109 4 50Z')+circle(50,50,21,'#fff4d0','stroke="#105151" stroke-width="2"')+nucleus(50,50,.8);
    case 'brain':return leaf('M49 15Q32 0 24 17Q7 19 12 35Q-2 51 12 66Q9 81 24 80Q35 96 49 82Q66 97 76 80Q96 76 88 62Q101 46 87 34Q90 16 71 14Q60 3 49 15Z')+stem('M49 15V82')+series(2,i=>group(i?'translate(98 0) scale(-1 1)':'',lines('M24 17q-2 17 12 13t13 12 M12 35q17 3 15 14T13 66 M24 80q-2 -12 13 -14T40 46 M49 73q-13 -3 -15 12')));
    case 'kidney':case 'adrenal':return series(2,i=>group(i?'translate(100 2) scale(-1 1)':'',leaf('M38 23C5 -3 -7 77 24 77Q41 78 33 62T40 40Q47 34 38 23Z')+stem('M30 52Q45 49 44 85M33 48L47 39')+lines('M16 34Q6 51 18 64')+(type==='adrenal'?orange('M10 25Q20 2 41 12L38 17Q27 12 10 25Z'):'')));
    case 'lung':return series(2,i=>group(i?'translate(100 0) scale(-1 1)':'',leaf('M42 24C24 8 4 58 9 83Q12 91 39 77Q46 76 45 57Z')+lines('M34 49L19 51M32 49L30 68M26 58L17 66')))+stem('M50 5V35L26 58M50 35L74 58');
    case 'blood':return series(4,i=>group(`translate(${[30,77,27,61][i]} ${[20,37,63,78][i]}) rotate(${[30,-50,-32,12][i]})`,orange('M-20 0C-20 -18 20 -18 20 0S-20 18 -20 0Z')+path('M-10 -2 Q0 7 10 -2','none',C.red,3)))+nucleus(51,42,.86);
    case 'vessel':return leaf('M22 92Q45 46 4 21L18 8Q38 23 47 34L74 3L91 16Q52 39 48 92Z')+stem('M35 91Q54 48 12 14 M45 51L81 10')+circle(41,52,10,C.gold);
    case 'nerve':return series(6,i=>group(`rotate(${i*60} 39 39)`,stem('M39 39L18 22L13 5M18 22L3 24')))+circle(39,39,17,C.jade,'stroke="#154342" stroke-width="2"')+nucleus(39,39,.55)+stem('M49 50L80 81L94 83M79 80L82 94')+series(3,i=>path(`M${55+i*8} ${56+i*8}l4 4`,'none',C.gold,8));
    case 'skin':return leaf('M8 31 Q28 21 48 31 T92 31V76H8Z')+orange('M8 31Q28 21 48 31T92 31V40Q70 50 48 40T8 40Z')+series(4,i=>stem(`M${24+17*i} 61q3 -30 -13 -46`)+circle(24+17*i,61,4,C.teal));
    case 'joint':return leaf('M25 5L31 29Q12 46 28 47L67 42Q80 40 65 23L59 3Z')+leaf('M26 97L30 74Q12 58 31 55L70 51Q83 53 67 72L62 94Z')+path('M28 51L69 46','none',C.red,4)+series(4,k=>lines(`M${35+k*6} 78v15`));
    case 'liver':return leaf('M9 35C17 14 56 25 89 30Q95 42 73 49Q62 60 45 57Q23 77 12 74Q5 60 9 35Z')+stem('M48 27Q45 57 63 75M43 48L54 44')+orange('M42 51Q25 68 42 71Q54 70 42 51Z');
    case 'gut':return path('M36 79V33 Q36 22 65 29L65 43H49V59H70V76L83 70V22Q83 12 61 16L19 16V80Q19 86 51 85L51 95','none',C.ink,13)+path('M36 79V33 Q36 22 65 29L65 43H49V59H70V76L83 70V22Q83 12 61 16L19 16V80Q19 86 51 85L51 95','none',C.jade,9);
    case 'pancreas':return orange('M11 49C5 81 28 83 38 66Q41 53 59 54Q87 49 93 25Q87 12 62 29Q19 29 11 49Z')+stem('M21 64Q25 44 47 46L79 31')+series(6,i=>lines(`M${32+i*8} ${49-i*2}l6 -11`));
    case 'muscle':return leaf('M4 74Q18 60 28 35 Q34 19 71 19L87 6L96 16Q79 32 72 56Q68 70 31 68L9 87Z')+series(5,k=>lines(`M${20+k*6} 65Q${35+k*5} 37 ${63+k*4} 23`));
    case 'ear':return leaf('M18 31C13 -5 93 -5 80 44Q71 52 60 76Q43 108 28 70L32 54Z')+stem('M31 34C27 11 82 16 61 42L52 52Q35 66 44 74M27 47Q48 36 42 27');
    case 'pregnancy':return leaf('M50 90Q-2 55 18 21Q30 6 50 24Q70 6 82 21Q102 55 50 90Z')+circle(52,48,16,C.gold);
    default:return series(6,i=>group(`rotate(${i*60} 50 45)`,circle(50,23,16,C.jade,'stroke="#264b4b" stroke-width="2"')+nucleus(50,21,.45)))+stem('M50 42L50 95');
  }
}
function icon(type){return svg(diagramLabels[type],organIcon(type),100,100,'organ')}
function pathway(l){
  return `<figure class="process"><div>${icon(l.organ)}<span>Figure ${pad(l.id)} · ${diagramLabels[l.organ]}</span></div><ol>${l.steps.map(s=>`<li>${s}</li>`).join('')}</ol><figcaption>Concept map · Read from left to right, or top to bottom on a small screen. ${cite(l.refs)}</figcaption></figure>`;
}
