const coGroup = name=>D.oracle.groups.find(g=>g.cluster===name);
const lineages = [
 ['Ery','Erythroid','#bd4d2c','#ff946a'],['MEP','MEP','#976325','#ffca70'],['Mk','Megakaryocyte','#685391','#d5aeed'],
 ['GMP','GMP','#16716b','#78d9c5'],['GMPl','GMPl','#28714c','#badd91'],['Gran','Granulocyte','#265c92','#83c8fa'],['Mo','Monocyte','#904475','#f4acc9']
];
const lineage = g=>lineages.find(l=>g.cluster.split('_')[0]===l[0]);
const colorWeight = w=>w>=0?'#00766a':'#cf542e';
const polar = (i,n,r)=>[320+1.18*r*Math.cos(i*2*Math.PI/n-.42),241+r*Math.sin(i*2*Math.PI/n-.42)];
const point = p=>p.map(x=>x.toFixed(1)).join(' ');
function rose(name){
  const g=coGroup(name), terms=g.factors.Gata1.targets, N=terms.length;
  const places = Array(N).fill(null), nodes=new Map(), tips=[];
  terms.slice(0,6).forEach((t,i)=>{places[Math.round(i*N/6)]=t;});
  let extra=6;
  places.forEach((t,i)=>{
    if (!t)t=places[i]=terms[extra++];
    const r=terms.indexOf(t)<6?155:100+((i*31)%61);
    nodes.set(t.gene,polar(i,N,r));
  });
  const neighbors = uniq(g.context.map(c=>c[0])).filter(g=>!nodes.has(g));
  neighbors.forEach((n,i)=>nodes.set(n,polar(i+.4,neighbors.length,178+(i*29)%53)));
  let draw=`<defs><radialGradient id="glow"><stop stop-color="#ebcca4" stop-opacity=".35"/><stop offset=".45" stop-color="#bcdccc" stop-opacity=".15"/><stop offset="1" stop-color="#e1efdd" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="320" cy="241" rx="305" ry="237" fill="url(#glow)"/>`;
  [67,143,213].forEach(r=>draw+=`<ellipse cx="320" cy="241" rx="${1.18*r}" ry="${r}" fill="none" stroke="#8eaaa1" stroke-dasharray="2 6" opacity=".52"/>`);
  for(let i=0;i<120;i++)draw+=`<path d="M${point(polar(i,120,226))} L${point(polar(i,120,i%5?229:234))}" stroke="#9db5aa" stroke-width="${i%5?.7:1.4}"/>`;
  g.context.forEach(([a,b,w])=>{
    const p=nodes.get(a),q=nodes.get(b);
    const bend=p.map((v,j)=>(v+q[j])*.42+[51,39][j]);
    draw+=`<path d="M${point(p)} Q${point(bend)} ${point(q)}" stroke="${w>0?'#417972':'#c78162'}" stroke-width=".96" opacity=".21" fill="none"/>`;
  });
  neighbors.forEach((n,i)=>{
    const [x,y]=nodes.get(n);
    draw+=`<circle cx="${x}" cy="${y}" r="${2+(i*11%5)*.55}" fill="#92aba1" stroke="#f8f7f2" stroke-width="1.4"/>`;
  });
  places.forEach((t,i)=>{
    const end=nodes.get(t.gene),col=colorWeight(t.weight),j=terms.indexOf(t);
    const ctrl=polar(i+.052*N,N,70);
    draw+=`<path d="M320 241 Q${point(ctrl)} ${point(end)}" stroke="${col}" stroke-width="${j<6?2.6:1.3}" opacity="${j<6?.94:.62}" fill="none" ${t.weight<0?'stroke-dasharray="4 3"':''}/>`;
    if(j<6){
      const [x,y]=end, dest=polar(i,N,191), side=x<320?-1:1;
      let dx=dest[0]+side*12,dy=dest[1]+(dest[1]<230?-7:7);
      tips.push(`<path d="M${x} ${y} L${dx} ${dy} h${side*12}" stroke="${col}" stroke-width="1.6" fill="none"/>`+
        labelSVG(dx+side*15,dy+6,t.gene,'#163e3c',18,side>0?'start':'end','style="font-weight:600;paint-order:stroke;stroke:#f8f7f2;stroke-width:7px;stroke-linejoin:round"'));
    }
  });
  places.forEach(t=>{
    const [x,y]=nodes.get(t.gene),j=terms.indexOf(t),r=j<6?11:Math.min(8,4+65*Math.abs(t.weight));
    draw+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${colorWeight(t.weight)}" stroke="#fffef7" stroke-width="2"><title>Gata1 → ${t.gene} · ${sign(t.weight,4)}</title></circle>`;
  });
  draw+=tips.join('')+`<circle cx="320" cy="241" r="59" fill="#fbf8ee" stroke="#0d5853" stroke-width="1.2"/><circle cx="320" cy="241" r="53" fill="#0b4542"/>`
    +labelSVG(320,244,'Gata1','#fff9ed',28,'middle','style="font-family:Georgia,serif;font-style:italic"')+labelSVG(320,263,name,'#c1e6d7',13,'middle','letter-spacing="1"');
  return SVG(640,488,`Gata1 in ${name}. ${N} retained targets. ${g.factors.Gata1.positive} positive coefficients. ${g.context.length} other incoming links in the background.`,draw,'rose');
}
function mapArt(dark=false) {
  const c=dark?'#d9eee3':'#284b4b', g=coGroup(ui.cluster);
  const ordered=[...D.oracle.groups.filter(o=>o!==g),g];
  let mark='';
  for(const group of ordered){
    const l=lineage(group), f=group.factors[ui.factor], selected=group===g&&!dark;
    let fill=l[dark?3:2];
    if(!dark&&ui.metric!=='lineage'){
      const v=ui.metric==='detected'?f.detected/group.n:ui.metric==='time'?group.time:f.outgoing/Math.max(...D.oracle.groups.map(d=>d.factors[ui.factor].outgoing),1);
      fill=`hsl(${171-161*v},${35+44*v}%,${80-46*v}%)`;
    }
    mark+=`<g fill="${fill}" opacity="${dark||selected?1:.7}" ${dark?'':`class="selectable" data-key="cluster" data-val="${group.cluster}"`}><title>${group.cluster} · ${group.n} cells · ${f.outgoing} fitted targets</title>`;
    for(const [x,y,n] of group.bins)mark+=`<circle cx="${63+2.18*x}" cy="${394-2.18*y}" r="${(1.64*Math.sqrt(n)+(selected?.75:0)).toFixed(2)}" ${selected?'stroke="#092f36" stroke-width="0.65"':''}/>`;
    mark+='</g>';
  }
  if(!dark){
    const center=[0,1].map(i=>g.bins.reduce((sum,row)=>sum+row[i]*row[2],0)/g.n);
    mark+=`<circle cx="${63+2.18*center[0]}" cy="${394-2.18*center[1]}" r="30" stroke="#102e33" stroke-width="1.8" stroke-dasharray="5 4" fill="none" pointer-events="none"/>`;
  }
  const labels=[['MEP',76,120,21,96],['Mk',128,83,98,32],['GMP',210,101,203,23],['Monocytes',360,65,361,24],['Granulocytes',368,225,386,303],['Erythroid',178,345,93,400]];
  labels.forEach(([title,a,b,x,y])=>{
    mark+=`<path d="M${a} ${b}L${x} ${y+(y<b?7:-16)}" stroke="${c}" opacity=".75" stroke-width="1.1" pointer-events="none"/>`+labelSVG(x,y,title,c,15,x<40?'start':x>370?'end':'middle',`style="paint-order:stroke;stroke:${dark?'#103e40':'#fffefa'};stroke-width:4px;stroke-linejoin:round" pointer-events="none"`);
  });
  return SVG(477,425,'Binned positions of mouse blood cells in the published force-directed layout. Cell groups form several branches.',mark,'map');
}
function stamp(name){
  let s='';
  const c=['#17695c','#c75835','#966931','#685792','#659583'];
  const circle=(x,y,r,i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c[i%c.length]}" stroke="#fffefa" stroke-width="1.5"/>`;
  const path=(d,i=0,w=2)=>`<path d="${d}" fill="none" stroke="${c[i]}" stroke-width="${w}" stroke-linecap="round"/>`;
  if(name==='cells'){
    for(let i=0;i<110;i++){
      const k=i%3;
      s+=circle([55,135,199][k]+Math.sin(i*1.75)*Math.sqrt(i)*3.9,[56,31,60][k]+Math.cos(i*1.75)*Math.sqrt(i)*2.4,3+(i%4)*.64,k);
    }
  } else if(name==='helix'||name==='bridge'){
    const y=(x,h)=>45+Math.sin(x*.045)*h*28;
    for(let i=7;i<=238;i+=7)s+=path(`M${i} ${y(i,1)}L${i} ${y(i,-1)}`,4,1.8);
    for(const h of [1,-1])s+=path(Array.from({length:231},(_,j)=>(j?'L':'M')+(j+7)+' '+y(j+7,h)).join(' '),h>0?1:0,4);
    if(name==='bridge')s+=path('M44 18 Q115 -20 186 21',3,3)+circle(44,18,9,3)+circle(186,21,9,3);
  } else if(name==='wave'){
    s+=path('M7 76H238',4,1);
    for(let k=0;k<2;k++)s+=path(Array.from({length:227},(_,j)=>(j?'L':'M')+(7+j)+' '+(74-[42,111,180].reduce((v,m)=>v+(k?39:60)*Math.exp(-(((j-m-16*k)/(k?21:11))**2)),0))).join(' '),k,3.3);
  } else if(name==='matrix'){
    for(let i=0;i<7;i++)for(let j=0;j<7;j++)s+=`<rect x="${57+i*19}" y="${3+j*12}" width="17" height="10" fill="${i>3===j>3?c[0]:c[1]}" opacity="${.18+.8/(1+Math.abs(i-j)*.36)}"/>`;
  } else if(name==='rank'){
    for(let i=0;i<5;i++)s+=path(`M47 ${11+i*16}h${146-23*i}`,i%2,8)+circle(29,11+i*16,5,i%2);
  } else{
    for(let i=0;i<9;i++){
      const x=120+101*Math.cos(.698*i),y=44+34*Math.sin(.698*i);
      s+=path(`M120 44L${x} ${y}`,i%2,1.6)+circle(x,y,7,i%2);
    }
    s+=circle(120,44,16,0);
  }
  const label={bridge:'Two sites on a DNA helix connected by an arc',helix:'DNA double helix'};
  return SVG(244,90,label[name]||name+' schematic',s,'tilesvg');
}

function topicArt(id) {
 const plate=(title,drawing,caption='')=>`<figure class="lessonArt">${SVG(360,178,title,drawing)}${caption?`<figcaption>${html(caption)}</figcaption>`:''}</figure>`;
 if(id==='M04'){
   const proteins=['GATA1','TAL1'].map((name,i)=>{
     const x=113+134*i, ink=inks[i];
     return `<rect x="${x-45}" y="37" width="90" height="42" rx="21" fill="${ink}"/>${labelSVG(x,63,name,'white',17)}
       <path d="M${x} 79V99" stroke="${ink}" stroke-width="2" stroke-dasharray="3 3"/>`;
   }).join('');
   return plate('GATA1 and TAL1 occupancy at the erythroid BCL11A enhancer',
     labelSVG(180,19,'Chromosome 2 · erythroid DNA')+proteins+
     `<path d="M12 106H348 M12 116H348" stroke="#365651" stroke-width="2"/>
       <rect x="63" y="99" width="234" height="24" rx="4" fill="#f4c888" stroke="#905719" stroke-width="1.5"/>
       <path d="M180 123V136" stroke="#365651"/>`+labelSVG(180,154,'BCL11A enhancer',inks[0],18),
     'The two markers locate the factors at the same enhancer. Their spacing is schematic and simultaneous binding is unresolved.');
 }
 if(id==='M05'){
   return plate('Enhancer DNA in cis on chromosome 2 and in trans at the globin genes on chromosome 11',
     `<path d="M20 46H340M20 148H340" stroke="#486e68" stroke-width="3"/>
       <rect x="45" y="36" width="90" height="21" rx="3" fill="#f4c888"/>
       <rect x="222" y="36" width="95" height="21" rx="3" fill="#a2d8ce"/>
       <rect x="201" y="137" width="132" height="21" rx="3" fill="#a2d8ce"/>`+
     labelSVG(58,20,'Chr 2 DNA')+labelSVG(88,51,'Enhancer')+labelSVG(180,34,'cis')+labelSVG(269,51,'BCL11A')+
     `<path d="M269 57V78M269 105V131M254 131H284" fill="none" stroke="#365651" stroke-width="2"/>`+
     labelSVG(267,97,'BCL11A protein',inks[0],16)+labelSVG(224,121,'trans')+labelSVG(78,140,'Chr 11 DNA')+labelSVG(267,153,'HBG promoters'));
 }
 if(id==='S02'){
   return plate('Three directed models with common nodes X, Y and Z',
     [['Chain','X → Y → Z'],['Fork','X ← Y → Z'],['Collider','X → Y ← Z']].map(([name,links],i)=>{
       const y=39+56*i;
       return labelSVG(20,y,name,'#123b3b',16,'start')+labelSVG(222,y,links,inks[0],21);
     }).join(''),'Conditioning on Y has different effects in the three models.');
 }
 return '';
}
