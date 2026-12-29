// Original schematics. The artwork uses a fixed seed so print and disk agree.
function plasmaPlate(){
  let seed=109;
  function u(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const dots=Array.from({length:310},()=>{
    const x=(u()*656).toFixed(1),y=(u()*454).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${(.32+u()*1.45).toFixed(2)}" opacity="${(.08+u()*.27).toFixed(2)}"/>`;
  }).join('');
  const cell=(x,y,a,s,sy)=>`<use href="#disc" transform="translate(${x} ${y}) rotate(${a}) scale(${s} ${sy})"/>`;
  function strand(x,y,a,s,turns,color){
    let steps=turns*18;
    let p=(i,sign)=>[i*7.5,(Math.cos(i*Math.PI/9)*sign*26).toFixed(2)];
    const base=Array.from({length:steps+1},(_,i)=>{
      const [x,y]=p(i,1);
      return `<path d="M${x} ${y} V${-y}" stroke="${i%3===0?'#bd682f':'#43797c'}" stroke-width="4.4" opacity=".88"/>`;
    }).join('');
    let ribbons='';
    for(let start=0;start<steps;start+=9){
      const front=start%18===0?1:-1;
      for(let sign of [-front,front]){
        const points=Array.from({length:10},(_,i)=>p(start+i,sign).join(',')).join(' ');
        const shade=front===sign?'#0b535a':'#763c33';
        const light=front===sign?'#90d7ca':'#ffcf91';
        ribbons+=`<polyline points="${points}" stroke="${shade}" stroke-width="12"/>
          <polyline points="${points}" stroke="${color==='target'?(front===sign?'#168487':'#d48641'):'#609898'}" stroke-width="8"/>
          <polyline points="${points}" stroke="${color==='target'?light:'#ace0d7'}" transform="translate(0 -2)" opacity=".85" stroke-width="2.6"/>`;
      }
    }
    return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" stroke-linecap="round" stroke-linejoin="round" fill="none">${base}${ribbons}</g>`;
  }
  return `<svg viewBox="0 0 656 454" xmlns="http://www.w3.org/2000/svg" class="plate" role="img" aria-label="Artist’s view of short DNA fragments among red blood cells. A highlighted strand represents a signal of interest.">
  <defs>
    <linearGradient id="plasma" x2=".88" y2="1"><stop stop-color="#f6dcd0"/><stop offset=".43" stop-color="#ffeedc"/><stop offset="1" stop-color="#f0c9be"/></linearGradient>
    <radialGradient id="rim" cx=".48" cy=".38" r=".66"><stop stop-color="#731429"/><stop offset=".3" stop-color="#a22531"/><stop offset=".53" stop-color="#de514d"/><stop offset=".69" stop-color="#f57566"/><stop offset=".82" stop-color="#bf293a"/><stop offset=".93" stop-color="#8d1530"/><stop offset="1" stop-color="#61132b"/></radialGradient>
    <linearGradient id="dimple" x2=".15" y2="1"><stop stop-color="#6f1126" stop-opacity=".75"/><stop offset=".6" stop-color="#a42536"/><stop offset="1" stop-color="#ef6253" stop-opacity=".3"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="3.5"/></filter>
    <filter id="shadow" x="-.3" y="-.5" width="1.7" height="2"><feDropShadow dx="3.5" dy="7" stdDeviation="5" flood-color="#761931" flood-opacity=".19"/></filter>
    <pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".65" fill="#751a29" opacity=".23"/><circle cx="6" cy="6" r=".9" fill="#ffe5bc" opacity=".26"/></pattern>
    <g id="disc">
     <ellipse rx="96" ry="69" cy="6" fill="#701329"/><ellipse rx="96" ry="68" fill="url(#rim)" stroke="#a12e34" stroke-width="1.4"/>
     <ellipse rx="51" ry="32.5" cy="-6" fill="url(#dimple)" filter="url(#soft)"/>
     <ellipse rx="95" ry="67" fill="url(#grain)"/>
     <path d="M-85 -16 C-70 -61 12 -75 61 -42" stroke="#ffba93" stroke-width="7" opacity=".63" filter="url(#soft)" fill="none"/>
     <path d="M-90 -14 C-70 -62 15 -80 66 -46 M-37 11 Q-1 35 42 11" stroke="#ffc6a0" opacity=".55" stroke-width="2" fill="none"/>
     <path d="M-82 20 C-46 76 49 67 83 22" fill="none" stroke="#8b0d27" opacity=".45" stroke-width="2"/>
    </g>
  </defs>
  <path fill="url(#plasma)" d="M0 0h656v454H0z"/>
  <g fill="none" stroke="#af5741" opacity=".28" stroke-width=".9">
   ${Array.from({length:15},(_,i)=>`<path d="M-20 ${180+i*5} C110 ${215+i*6},400 ${540-i*13},710 ${170-i*7}"/>`).join('')}
  </g>
  <g fill="#85402d">${dots}</g>
  <g opacity=".47" filter="url(#soft)">${cell(407,26,26,.54,.45)}${cell(222,394,-17,.59,.35)}${cell(609,260,-42,.39,.21)}</g>
  <g opacity=".76">${strand(72,266,-59,.47,2,'background')}${strand(236,62,19,.36,2,'background')}${strand(319,421,-21,.48,3,'background')}</g>
  <g filter="url(#shadow)">
    ${cell(78,50,-28,1.28,1.31)}${cell(28,208,21,.44,.3)}${cell(594,81,39,1.14,.77)}${cell(102,403,-36,1.16,.75)}${cell(604,422,23,1.15,1.29)}
    ${strand(145,310,-26,1.01,3,'target')}
  </g>
  <g fill="none" stroke="#305c55" stroke-width="1.3">
    <circle cx="360" cy="204" r="60" stroke-dasharray="3 5"/>
    <path d="M408 241l48 46h94"/><circle cx="408" cy="241" r="3.5" fill="#305c55"/>
  </g>
  <text x="548" y="313" text-anchor="end" font-family="Georgia,serif" font-style="italic" font-size="22" fill="#204c48">DNA fragment</text>
  </svg>`;
}
function barChart(data){
  return `<div class="bar-chart" aria-hidden="true">${data.map(([name,n],i)=>`<div><span>${E(name)}</span><span class="rail"><i style="width:${100*n}%"></i></span><b>${pct(n)}</b></div>`).join('')}</div>`;
}
function timeline(items,scan,first){
  const x=t=>35+t/270*442;
  const markers=items.map(([day,state])=>{
    let shape='<circle r="7" fill="#fffaf2" stroke="#164c50" stroke-width="2.5"/>';
    if(state==='detected')shape='<circle r="8" fill="#922841"/><circle r="3" fill="white"/>';
    if(state==='not_collected')shape='<circle r="8" fill="white" stroke="#555" stroke-width="2.4" stroke-dasharray="3 3"/>';
    if(state==='failed')shape='<path d="M-6 -6L6 6M-6 6L6 -6" stroke-width="3" stroke="#952840"/>';
    return `<g transform="translate(${x(day)} 82)">${shape}<text y="-40">Day ${day}</text><text y="-20">${state==='not_collected'?'Missing':E(labelState[state])}</text></g>`;
  }).join('');
  const labelX=Math.abs(x(first)-x(scan))<70?Math.max(x(first),x(scan))+48:(x(first)+x(scan))/2;
  const gap=scan===first?'Same day':Math.abs(scan-first)+' days';
  return `<svg class="time-chart" viewBox="0 0 512 202" aria-hidden="true">
  <path d="M35 82H477M35 135H477" stroke="#a0aeaa" stroke-width="1.5"/>
  <g font-size="14" text-anchor="middle" fill="#253d3b">${markers}
  <path d="M${x(first)} 91V108H${x(scan)}V127" stroke="#912a43" fill="none" stroke-width="1.8" stroke-dasharray="4 3"/>
  <text x="${labelX}" y="103" fill="#912a43" font-weight="bold">${gap}</text>
  <g transform="translate(${x(scan)} 135)"><path d="M0 -9L9 0 0 9 -9 0Z" fill="#164c50"/><text y="28">Day ${scan}</text><text y="47" x="${scan>230?-23:0}">Positive scan</text></g>
  </g></svg>`;
}
function samplingTree(n,p,zero,one,many){
  const leaf=(y,label,num)=>`<text x="353" y="${y}" font-size="15">${E(label)}</text><text x="522" y="${y}" text-anchor="end" font-weight="bold" font-size="17">${pct(num)}</text>`;
  return `<svg class="tree" viewBox="0 0 540 166" aria-label="Branching probabilities for zero, exactly one, or at least two targets" role="img">
    <g stroke="#708784" stroke-width="1.6" fill="none"><path d="M140 83H171V26H331M171 83V119H200M293 119H314V87H331M314 119V146H331"/></g>
    <g fill="#193f3e"><text x="13" y="78" font-size="16" font-weight="bold">N = ${fmt(n)}</text><text x="13" y="101" font-size="16">p = ${p}</text>
    <text x="246" y="114" text-anchor="middle" font-size="15">Any target</text><text x="246" y="135" text-anchor="middle" font-size="16" font-weight="bold">${pct(1-zero)}</text>
    ${[26,87,146].map(y=>`<circle cx="337" cy="${y}" r="5" fill="${y===26?'#8f2941':'#16645d'}"/>`).join('')}
    ${leaf(31,'None',zero)}${leaf(92,'One',one)}${leaf(151,'Two or more',many)}</g>
  </svg>`;
}
