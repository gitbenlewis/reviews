// Each plate uses local coordinates. Labels and counts are retained as text.
const navy='#163553',blue='#225991',teal='#086260',rust='#aa4226',amber='#eda740',ivory='#fffdf6',aqua='#b9dfd5',ice='#c8dfef',sand='#f4d7aa';
const colors=[teal,blue,rust,navy,'#806124'];
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const path=(d,stroke=navy,width=2,fill='none',dash='')=>`<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const box=(x,y,w,h,fill,stroke='none',r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
const dot=(x,y,r,fill=teal,line='none',width=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${width}"/>`;
const word=(x,y,s,size=17,fill=navy,anchor='middle',weight=550)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`;
const glyph=(x,y,s,child,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${child}</g>`;
function arrow(x,y,x2,y2,c=navy,width=2.3){
  return path(`M${x} ${y} L${x2} ${y2}`,c,width)+glyph(x2,y2,1,path('M-8 -5 L0 0 -8 5',c,width),Math.atan2(y2-y,x2-x)*180/Math.PI);
}
function plate(title,inner,h=270){
  return `<svg viewBox="0 0 480 ${h}" role="img" class="illustration" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(title)}"><title>${esc(title)}</title>${inner}</svg>`;
}
const branch=(x,y,size=1,c=rust,angle=0)=>glyph(x,y,size,path('M-11 -15 L0 -4 11 -15 M0 -4 V13',c,4),angle);
const antigen=(x,y,size=1,c=rust,angle=0)=>glyph(x,y,size,path('M0 -2 V13',c,3)+box(-6,-12,12,13,c,c,4),angle);
function cell(x,y,r,color=blue,surface=0){
  const wash=color===teal?aqua:color===rust?'#f2c4af':ice;
  const granules=repeat(19,i=>{
    const radial=31+(i*17%12),theta=i*2.39996;
    return dot(Math.round(Math.sin(theta)*radial),Math.round(Math.cos(theta)*radial),1.2+i%3*.72,i%4===0?ivory:color);
  });
  const core=path('M-26 -8 C-16 -33 16 -29 23 -14 S9 0 18 14 C27 28 -15 34 -24 18 Q-33 4 -26 -8Z',color,2,color)+
    path('M-21 -5 Q-14 -25 5 -20',ivory,2)+dot(-10,5,6,wash)+dot(6,17,3,wash);
  const marks=repeat(surface,i=>glyph(0,0,1,antigen(0,-59,.93,rust),i*360/surface+10));
  return glyph(x,y,r/50,dot(0,0,49,wash,color,2.4)+dot(0,0,45,'none',ivory,2)+core+granules+marks);
}
function person(x,y,size=1,c=navy){
  return glyph(x,y,size,dot(0,-19,11,c)+path('M-19 12 Q-19 -3 -9 -3 H9 Q19 -3 19 12 V16 H-19Z',c,2,c));
}
function membrane(x,y,w){
  const n=Math.floor(w/12);
  return glyph(x,y,1,box(0,-12,w,24,ice,'none',1)+repeat(n,i=>{
    const cx=6+i*w/n;
    return path(`M${cx-2} -10 v20 M${cx+2} -10 v20`,'#6e9bb3',1.4)+dot(cx,-11,4,blue)+dot(cx,11,4,blue);
  }));
}
function receptorDrawing(active=-1){
  const items=['Binding region','Hinge','Anchor','Signals'];
  let s=box(8,146,464,116,'#e4edf2','none',12)+word(31,28,'Outside',15,teal,'start')+
    word(31,244,'T cell',15,blue,'start')+membrane(15,143,450);
  const y=[54,98,143,212],cs=items.map((_,i)=>active<0||active===i?[teal,rust,navy,blue][i]:'#80919d');
  s+=path('M172 59 V77 M172 116 V130 M172 157 V224',navy,4);
  s+=glyph(157,51,1,box(-11,-24,22,48,aqua,cs[0],10),-19)+glyph(187,51,1,box(-11,-24,22,48,aqua,cs[0],10),19);
  s+=path('M172 73 Q154 80 172 91 T172 106 Q164 115 172 125',cs[1],6)+box(161,122,22,44,amber,cs[2],9)+box(157,174,30,28,aqua,cs[3],7)+box(160,209,24,38,ice,cs[3],7);
  s+=word(138,194,'4-1BB',16,blue,'end')+word(138,227,'CD3ζ',16,blue,'end');
  s+=items.map((title,i)=>path(`M${i===0?206:190} ${y[i]} H257`,cs[i],2)+dot(257,y[i],3.4,cs[i])+
    box(264,y[i]-18,197,36,active===i?navy:ivory,active===i?navy:'none',6)+word(277,y[i]+6,(i+1)+'  '+title,17,active===i?ivory:navy,'start')).join('');
  return plate('Receptor regions. Outside binding and hinge, a membrane anchor and intracellular 4-1BB and CD3 zeta.',s);
}
function drawMulti(k){
  const title=['Two sites on one antigen','Two antigens, one receptor','Two receptors in one product','Two groups together','Two planned treatments'][k];
  const single=(x,c)=>cell(x,154,37)+branch(x,103,.97,c);
  let s=word(240,27,title,20);
  if(k===0||k===1){
    s+=cell(240,174,41)+path('M240 137 V109 M208 88 L240 112 272 88',navy,4)+branch(206,77,.85,teal)+branch(274,77,.85,k===0?teal:rust);
    s+=word(240,249,k===0?'Two BCMA binders':'CD19 and CD22 specificities',17,navy);
    s+=word(139,66,k===0?'BCMA':'CD19',16,teal)+word(341,66,k===0?'BCMA':'CD22',16,k===0?teal:rust);
  }else if(k===2){
    s+=cell(240,157,51)+branch(200,99,1.25,teal,-30)+branch(280,99,1.25,rust,30)+word(155,66,'CD19',16,teal)+word(325,66,'CD22',16,rust)+word(240,249,'One cellular product',17);
  }else{
    if(k===3)s+=box(55,49,370,170,'none',teal,40);
    s+=single(143,teal)+single(337,rust)+word(143,77,'CD19',16,teal)+word(337,77,'CD22',16,rust);
    s+=k===3?word(240,155,'+',38):arrow(199,150,279,150);
    s+=word(240,249,k===3?'Administered together':'First course, then second',17);
  }
  return plate(title,s);
}
function kmChart(series,limit){
  const x=t=>58+394*t/15,y=s=>222-s*190;
  let content=[0,.25,.5,.75,1].map(s=>path(`M58 ${y(s)} H452`,'#c3cbd0',1)+word(48,y(s)+5,s*100+'%',14,navy,'end')).join('');
  content+=path('M58 24 V222 H453',navy)+[0,3,6,9,12,15].map(t=>word(x(t),244,t,15)).join('')+word(256,269,'Months after first response',15);
  let curve='M58 32',marks='';
  for(const [t,,d,c,est] of series){
    curve+=` H${x(t)} V${y(est)}`;
    if(c)marks+=path(`M${x(t)} ${y(est)-7} v14`,rust,3);
  }
  content+=path(curve+` H${x(limit)}`,teal,3.5)+path(`M${x(limit)} 25 V222`,navy,1.1,'none','4 5')+marks;
  return plate('Fictional Kaplan–Meier estimate through month '+limit+'. See the risk set table.',content,280);
}
const quantitativePlates={
  2:['UK service',['Submitted',432],['Approved',404],['Infused',300]],
  3:['ELIANA · noninfusions',['Product issues',7],['Deaths',7],['Adverse events',3]],
  4:['ZUMA-7',['Assigned',180],['Collected',178],['Conditioned',172],['Infused',170],['Conforming product',168]],
  5:['ELIANA · 50 baseline responses',['Reached threshold',30],['Below threshold',7],['Missing change',13]],
  21:['ELIANA · 75 infused',['Complete remission',45],['Incomplete count recovery',16],['Others',14]],
  23:['TRANSCEND · marginal zone lymphoma',['Collections',77],['Recipients',67],['Evaluable',66],['Responses',63]],
  24:['ZUMA-2',['Treated',68],['Responders',60]],
  26:['iMMagine-1',['Article efficacy set',117],['FDA efficacy set',113]],
  28:['KarMMa',['Treated',128],['Deep responses',42],['Residual disease negative',33]],
  29:['CARTITUDE-1',['Enrolled',113],['Infused',97],['Long remissions',32]],
  30:['ELIANA',['Early responders',65]],
  31:['CRS across grading scales',['Charts',102],['CRS by at least one scale',85],['Same grade across scales',21]],
  35:['Enterocolitis',['Evaluable',53],['Met criteria',41],['Cases in window',39],['Exposed in window',1308]],
  38:['CASTLE',['Lupus',9,10],['Lung stability',9,9],['Muscle response',4,5]],
  39:['STEADFAST',['Donors',13],['Recipients',13],['Treated',8],['Controls',3],['Withdrawals',2]]
};
function plateData(id){
  const alternatives={
    14:['Intended response to two signals',['Cues','Either','Both','A with B veto'],[['A','On','Off','On'],['B','On','Off','Off'],['A and B','On','On','Off'],['Neither','Off','Off','Off']]],
    22:['Stable disease as an event',['Trial','Assessment'],[['TRANSFORM','Week 9'],['BELINDA','Week 12, scan window opens day 71'],['ZUMA-7','Day 150']]],
    27:['Number of previous treatment lines',['Trial','Eligible range'],[['CARTITUDE-4','1–3'],['KarMMa-3','2–4']]]
  };
  if(alternatives[id])return `<details><summary>${esc(alternatives[id][0])}</summary>${table(...alternatives[id])}</details>`;
  const rows=quantitativePlates[id];
  return rows?`<details><summary>${esc(rows[0])} · counts</summary>${table(rows[0],id===38?['Endpoint','Met','Total']:['Group','Count'],rows.slice(1))}</details>`:'';
}
function barPlate(id){
  const [title,...rows]=quantitativePlates[id];
  const max=rows[0][1],pace=197/rows.length;
  let s=word(24,28,title,19,navy,'start');
  for(const [i,[name,n]] of rows.entries()){
    const y=54+pace*(i+.45);
    s+=word(24,y+5,name,16,navy,'start')+box(189,y-10,207,20,ivory,'none',3)+box(189,y-10,n*207/max,20,colors[i],'none',3)+word(452,y+6,n,19,colors[i],'end',650);
  }
  return s;
}
function dotPlate(id){
  const [title,...rows]=quantitativePlates[id];
  const cols=id===3?6:id===21?10:8, step=id===3?38:id===21?22:26;
  let s=word(20,30,title,19,navy,'start');
  let k=0;
  rows.forEach(([label,n],j)=>{
    for(let i=0;i<n;i++){
      const x=26+k%cols*step,y=60+(id===3?30:0)+Math.floor(k/cols)*step;
      s+=j===0?dot(x,y,step*.35,teal):j===1?dot(x,y,step*.35,ivory,blue,2):box(x-step*.31,y-step*.31,step*.62,step*.62,rust,'none',2);
      k++;
    }
    const y=74+72*j;
    s+=word(264,y,n,26,colors[j],'start',650)+word(264,y+23,id===21?['CR','CRi','Other outcomes'][j]:label,16,navy,'start');
  });
  return s;
}
function nesteGroup(id){
  const [title,...rows]=quantitativePlates[id];
  let s=word(240,27,title,19);
  rows.forEach(([name,n],i)=>{
    const cy=146+i*28,r=106-28*i;
    s+=dot(133,cy,r,[ice,aqua,sand][i],colors[i],2);
  });
  for(let i=0;i<3;i++){
    const y=63+i*67;
    s+=path(`M${135+i*10} ${y} H258`,colors[i],1.7)+dot(135+i*10,y,3.5,colors[i])+
      word(268,y+5,rows[i][1],24,colors[i],'start',650)+word(268,y+27,rows[i][0],rows[i][0].length>20?14:16,navy,'start');
  }
  return s;
}
function stagePlate(items){
  const pace=456/items.length;
  return items.map(([name,image],i)=>{
    const x=12+(i+.5)*pace;
    return (i?path(`M${x-pace/2} 23 v213`,'#c8bdab',1.5,'none','2 7'):'')+
      glyph(x,123,1,image)+word(x,252,name,Math.min(17,(pace-8)/name.length*1.7));
  }).join('');
}
function chapterPlate(c){
  const l=c.labels,n=c.id;
  let s='';
  const chip=(x,y,txt,w=128,fill=ice,ink=navy)=>box(x-w/2,y-20,w,40,fill,'none',8)+word(x,y+6,txt,16,ink);
  const captionRow=(labels,y=233)=>labels.map((a,i)=>word((i+.5)*480/labels.length,y,a,16)).join('');
  const dotted=(x,y,w)=>path(`M${x} ${y} h${w}`,'#748a93',1.6,'none','3 6');
  const clock=(x,y,hand,c1)=>glyph(x,y,1,dot(0,0,39,ivory,c1,2.5)+repeat(12,i=>glyph(0,0,1,path('M0 -34 v4',c1,1.6),30*i))+path('M0 -25 V0',c1,3)+glyph(0,0,1,path('M0 0 V-19',c1,4),hand)+dot(0,0,3,c1));
  switch(n){
    case 1:
      s=path('M27 189 V35 M27 189 H456',navy,2)+path('M32 175 C103 176 129 32 208 39 S299 168 452 158',teal,3.5);
      s+=cell(50,145,14)+cell(177,95,17)+cell(214,88,17)+cell(205,129,17)+cell(246,113,17)+cell(399,122,14)+cell(429,111,14);
      s+=captionRow(l,217)+word(240,252,'Time after infusion  →',16,teal);break;
    case 2:case 4:case 23:s=barPlate(n);break;
    case 3:case 5:case 21:s=dotPlate(n);break;
    case 6:
      s=membrane(20,160,198)+membrane(260,160,198)+path('M240 27 v169','#c8bdab',1.5,'none','3 7');
      s+=antigen(119,121,2.2,rust)+branch(119,71,1.7,teal,180)+path('M119 49 V22',teal,5);
      s+=path('M361 146 V114 Q334 114 332 87 M361 114 Q390 112 391 87',blue,9)+path('M344 90 h35',rust,8)+branch(361,59,1.6,teal,180)+path('M361 38 V22',teal,5);
      s+=captionRow(l,212)+word(240,249,'Outside of the target cell',16,teal);break;
    case 7:return receptorDrawing();
    case 8:
      s=cell(120,125,66,blue,7)+cell(360,125,68,teal,7)+captionRow(l,247)+word(240,33,'CD19',17,rust)+path('M214 33 l-36 19 M266 33 l35 19',rust,1.6);break;
    case 9:
      s=cell(75,120,42,blue)+arrow(128,120,169,120)+cell(240,120,49,teal,5)+cell(400,120,47,rust,5);
      s+=branch(211,37,.65,blue,18)+branch(258,31,.7,blue,-30)+branch(181,58,.65,blue,-35);
      s+=path('M289 53 L327 31 366 55',rust,1.5)+word(327,22,'BCMA',16,rust)+captionRow(l,228);break;
    case 10:
      s=cell(83,125,42,teal,5)+path('M146 126 H190 V62 H245 M190 126 V197 H245',navy,2.2)+arrow(233,62,252,62)+arrow(233,197,252,197);
      s+=cell(307,62,30,blue,6)+cell(307,197,30,blue)+word(84,220,l[0],16)+word(357,60,'Marker',16,navy,'start')+word(357,81,'retained',16,navy,'start')+word(357,203,l[2],16,navy,'start');break;
    case 11:
      s=path('M240 24 v216','#b3ad9d',1.6,'none','4 7');
      for(const [i,x] of [120,360].entries()){
        s+=cell(x,56,39,teal)+cell(x,179,39,blue);
        s+=i?branch(x,111,1.35,teal,180)+antigen(x,135,1.32,rust):antigen(x,102,1.32,rust,180)+branch(x,131,1.32,blue);
      }
      s+=captionRow(l,256);break;
    case 12:
      s=repeat(3,i=>{
        const x=80+160*i;
        return branch(x,49,1.7,teal)+membrane(x-64,89,128)+path(`M${x} 69 v${69+i*30}`,navy,5)+
          repeat(i,j=>box(x-19,111+j*30,38,24,j?sand:aqua,navy,5))+
          box(x-19,111+i*30,38,34,blue,navy,5)+word(x,135+i*30,'ζ',24,ivory);
      })+captionRow(['Activation','+ one signal','+ two signals'],253);break;
    case 13:
      s=repeat(5,i=>{
        const y=30+52*i;
        const single=(x,c2)=>dot(x,y,13,ice,blue)+branch(x,y-17,.47,c2);
        let g=i<2?dot(73,y+3,13,ice,blue)+path(`M73 ${y-10} l-10 -6 m10 6 l10 -6`,navy,2)+dot(62,y-15,5,teal)+dot(84,y-15,5,i===0?teal:rust):i===2?dot(73,y,14,ice,blue)+branch(64,y-13,.53,teal,-30)+branch(82,y-13,.53,rust,30):single(43,teal)+single(102,rust)+(i===3?word(73,y+3,'+',20):arrow(64,y,81,y));
        return g+word(153,y+5,l[i],16,navy,'start')+word(461,y+5,['1 target','2 targets','1 product','Together','In sequence'][i],15,teal,'end')+(i<4?dotted(18,y+23,444):'');
      });break;
    case 14:
      s=word(99,35,'Cues present',16)+['Either','Both','A, veto B'].map((h,i)=>word(222+i*101,35,h,16)).join('');
      s+=[['A',1,0,1],['B',1,0,0],['A + B',1,1,0],['Neither',0,0,0]].map(([name,...row],i)=>{
        const y=76+i*50;
        return word(98,y+5,name,17)+row.map((on,j)=>chip(222+j*101,y,on?'On':'Off',79,on?teal:ivory,on?ivory:navy)).join('');
      }).join('');break;
    case 15:s=stagePlate([
      [l[0],cell(0,12,52)+path('M-6 -58 l21 24 -11 3 13 24 -31 -29 12 -1 Z',rust,1.4,amber)],
      [l[1],cell(-8,36,45)+repeat(6,i=>dot(-30+i*12,-25-i*9,i%2?5:7,rust))],
      [l[2],cell(-24,35,38)+cell(26,-46,33,teal)+arrow(-18,-11,3,-31,rust)] ]);break;
    case 16:
      s=person(78,63,1.2)+person(78,195,1.2,teal)+word(82,110,'Patient',17)+word(82,242,'Donor',17);
      s+=arrow(118,59,186,59)+arrow(118,190,186,190)+cell(223,59,28)+cell(223,190,28,teal);
      s+=arrow(265,60,367,117)+arrow(265,190,367,134)+person(411,132,1.4)+word(410,182,l[2],16)+word(222,128,'Collection',15,blue);break;
    case 17:
      s=box(12,21,334,197,'none',teal,24)+word(179,58,'T-cell lineages',18,teal);
      s+=cell(69,124,35)+cell(178,124,35,teal)+cell(285,124,35)+cell(413,124,35,rust);
      s+=word(69,193,'Conventional',14)+word(178,193,'iNKT',16)+word(285,193,'γδ T',16)+word(413,193,'NK',16)+word(412,214,'comparison',14);break;
    case 18:
      s=cell(75,52,25)+dot(35,46,7,rust)+arrow(39,45,55,48)+
        path('M28 133 H124 M28 133 V100',navy,1.4)+path('M34 109 q36 28 83 21',teal,3)+path('M34 109 H116',blue,2,'none','4 5')+
        path('M35 189 Q57 161 78 189 T121 189 M35 189 Q57 217 78 189 T121 189',blue,3.5)+dot(81,188,6,rust);
      s+=l.map((title,i)=>word(160,48+i*73,title,18,navy,'start',650)+word(160,71+i*73,['Material delivered','Duration of expression','Additional modifications'][i],16,teal,'start')).join('');break;
    case 19:
      s=repeat(4,i=>{const x=60+i*120;return (i===3?person(x,100,1.6,teal):i===0?cell(x,100,34):i===1?box(x-25,66,50,70,aqua,teal)+path(`M${x-12} 99 l9 9 16 -18`,teal,4):box(x-32,81,64,39,ice,blue)+path(`M${x-31} 91 h62 M${x} 82 v36`,blue,2))+(i<3?arrow(x+39,99,x+79,99):'')+word(x,173,l[i],16)});
      s+=path('M180 191 v12 h120 v-12',rust,2)+word(240,233,'A released lot can still be in transit.',16,rust);break;
    case 20:
      s=word(94,33,'Outside the body',16)+word(363,33,'Inside the body',16)+path('M220 14 v236',teal,1.6,'none','4 6')+
        cell(92,85,27)+branch(92,51,.64,teal)+arrow(138,85,303,85)+cell(356,85,27)+branch(356,51,.64,teal)+
        word(92,136,l[0],15)+dot(91,192,17,sand,rust)+dot(91,192,6,rust)+arrow(138,192,287,192)+dot(310,192,8,rust)+cell(368,192,28)+branch(368,157,.68,teal)+word(92,245,l[1],15)+word(368,245,l[2],15);break;
  }
  if(n>21&&!s)s=clinicalPlate(n,l,clock,chip,captionRow);
  return plate(c.caption,s);
}
function clinicalPlate(n,l,clock,chip,captionRow){
  let s='';
  const timeline=(y,from,to,start,stop,c=navy)=>word(20,y+4,start,16,c,'start')+arrow(from,y,to,y,c)+word(to+13,y+4,stop,15,c,'start');
  switch(n){
    case 22:
      s=word(239,30,'Stable disease alone',20)+[63,84,150].map((day,i)=>{
        const y=78+i*65,x=160+day*1.55;
        return word(14,y+4,['TRANSFORM','BELINDA','ZUMA-7'][i],16,navy,'start')+path(`M160 ${y} H393`,'#c5cbd0',3)+path(`M160 ${y} H${x}`,colors[i],4)+dot(x,y,7,colors[i])+word(x,y-14,l[i],16,colors[i]);
      }).join('')+word(241,253,'BELINDA scan window opens on day 71.',16);break;
    case 24:
      s=word(240,31,'ZUMA-2 · follow-up',20)+clock(78,111,100,blue)+clock(310,111,190,teal);
      s+=word(138,106,l[0],17,blue,'start')+word(138,128,'Infusion',15,navy,'start')+word(360,106,'60 people',16,teal,'start')+word(360,128,'Response',15,navy,'start');
      s+=timeline(190,148,306,'Survival','All treated',blue)+timeline(231,238,306,'Time in response','Responders',teal);break;
    case 25:
      s=person(54,68,1.25)+word(103,72,'One person across three stages',19,navy,'start')+
        arrow(75,164,392,164)+[75,240,405].map((x,i)=>dot(x,164,21,colors[i])+word(x,171,i+1,19,ivory)).join('')+captionRow(l,222);break;
    case 26:
      s=word(240,35,'iMMagine-1',21)+path('M240 52 V74 M119 99 V74 H361 V99',navy,2)+
        box(18,104,202,126,ice,blue,12)+box(260,104,202,126,aqua,teal,12)+
        word(119,140,'Report',17)+word(119,197,'117',47,blue)+word(361,140,'FDA analysis',17)+word(361,197,'113',47,teal);break;
    case 27:
      s=word(240,34,'Prior treatment lines',20)+repeat(4,i=>word(201+i*72,80,i+1,17));
      s+=['CARTITUDE-4','KarMMa-3'].map((t,i)=>word(15,129+66*i,t,17,navy,'start')+repeat(4,j=>{
        const active=i<=j&&j<i+3;
        return dot(201+72*j,123+66*i,21,active?colors[i]:ivory,colors[i])+word(201+72*j,129+66*i,active?'✓':'–',20,active?ivory:navy);
      })).join('')+word(240,251,'Eligibility also depends on earlier drugs.',16);break;
    case 28:case 29:case 31:s=nesteGroup(n);break;
    case 30:
      s=word(240,26,'65 early responders',20)+word(90,69,'Response',16)+word(262,69,'Transplant',16)+word(410,69,'Later event',16);
      s+=path('M90 85 v116 M262 85 v116 M410 85 v116','#9fa8ae',1.6,'none','5 5')+
        path('M90 111 H262',teal,4)+path('M262 100 v22',teal,4)+dot(90,111,6,teal)+word(330,116,'Censor',16,teal);
      s+=path('M90 191 H410',blue,4)+dot(90,191,6,blue)+dot(410,191,8,blue)+word(171,176,'Continue',16,blue)+word(240,249,'Same people, different follow-up rules',16);break;
    case 32:
      s=box(17,25,446,218,ice,blue,28)+word(240,65,'Reported neurologic events',20)+
        box(43,86,178,123,ivory,teal,26)+word(132,138,'ICANS',24,teal)+word(132,167,'Defined syndrome',15)+word(343,127,'Other events',18)+word(343,155,'and causes',17)+word(343,183,'need review',16);break;
    case 33:
      s=path('M40 39 V207 H451',navy,2)+path('M53 68 C99 69 108 185 154 185 S212 72 253 70 H439',teal,4)+path('M53 68 C99 69 108 185 154 185 H332 C388 184 401 94 441 92',rust,3,'none','6 6');
      s+=word(321,53,l[0],16,teal)+word(265,151,l[1],16,rust)+word(243,244,'Time  →   ·   Fictional blood counts',16);break;
    case 34:
      s=word(240,28,'Recovery can differ by measure',19)+repeat(3,i=>{
        const y=97+i*63;
        return word(12,y-9,l[i],16,navy,'start')+path(`M135 ${y} h320`,'#b3bbbc',1.4)+path(`M140 ${y-39} q22 42 49 35 h${30+i*72} q30 0 47 -19 T453 ${y-32}`,colors[i],3);
      })+word(241,262,'Illustrative time course  →',15);break;
    case 35:
      s=word(117,35,'Case review',19)+word(359,35,'Exposure window',19)+path('M238 18 v222','#bfbbb2',1.5)+chip(117,96,l[0],187,ice)+arrow(117,122,117,163)+chip(117,190,l[1],187,aqua)+word(359,93,l[2],18,teal)+path('M281 130 H435',teal,2.2)+word(359,173,l[3],18,navy)+word(240,254,'Different denominators',16);break;
    case 36:
      s=repeat(3,i=>repeat(3,j=>dot(39+j*40,78+i*40,16,[ice,sand,aqua,amber][(i*5+j*3)%4],navy,1)))+arrow(148,117,189,117)+box(204,69,76,94,ivory,teal);
      s+=repeat(3,i=>path(`M215 ${92+24*i} l6 5 10 -13`,teal,2.3)+path(`M240 ${91+24*i} h27`,blue,2));
      s+=path('M295 117 H347 V70 H406 M347 117 V165 H406',navy,2.2)+dot(410,70,16,teal)+dot(410,165,16,blue)+captionRow(l,235);break;
    case 37:
      s=word(12,49,'Circulation',17,navy,'start')+path('M148 23 Q217 35 287 21 T459 35 M148 64 Q217 76 287 62 T459 76',rust,3)+
        cell(185,48,14)+cell(245,47,14)+cell(394,47,14)+arrow(292,42,342,42,rust);
      s+=word(12,146,'Local site',17,navy,'start')+box(150,101,126,83,aqua,teal,36)+cell(209,147,24)+arrow(294,148,340,148)+person(375,156,1,teal)+person(432,156,1,teal);
      s+=word(328,233,'Selected follow-up',17,teal);break;
    case 38:
      s=word(240,26,'Three disease-specific endpoints',19)+[[9,10],[9,9],[4,5]].map(([a,b],i)=>{
        const y=82+i*69;
        return word(13,y+5,['Lupus remission','Stable lung disease','Muscle response'][i],15,navy,'start')+repeat(b,k=>dot(182+22*k,y,8,k<a?colors[i]:ivory,colors[i]))+word(467,y+6,`${a}/${b}`,17,colors[i],'end',650);
      }).join('');break;
    case 39:
      s=chip(119,48,l[0],176,ice)+chip(353,48,l[1],183,aqua)+path('M353 70 V96 H172 V118 M353 96 V118',navy)+chip(354,142,'2 withdrew',154,sand)+chip(172,142,'11 assessed',160,aqua);
      s+=path('M172 164 V189 H88 V209 M172 189 H259 V209',navy)+chip(88,230,l[2],140,ice)+chip(259,230,l[3],140,ice);break;
    case 40:
      s=repeat(4,i=>{
        const x=[117,360,360,117][i],y=[66,66,207,207][i];
        return box(x-83,y-45,166,90,[ice,aqua,sand,ivory][i],colors[i],12)+word(x,y-7,'0'+(i+1),17,colors[i])+word(x,y+21,l[i],17);
      })+arrow(209,66,265,66)+arrow(360,120,360,152)+arrow(266,207,209,207);break;
  }
  return s;
}
