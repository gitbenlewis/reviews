'use strict';
const parts=['Recognizing the problem','Susceptibility and timing','Mechanisms of injury','Systemic disease','Organ-specific disease','Vessels and nervous system','Reading measurements','Evaluating intervention'];
const normalized=text=>String(text).normalize('NFKD').replace(/[\u0300-\u036f'’.-]/g,'').toLowerCase().trim();
const matches=(text,q)=>normalized(q).split(/\s+/).every(word=>word.length===0|| (word.length<=2?normalized(text).split(/[^a-z0-9]+/).includes(word):normalized(text).includes(word)));
const mechanismNames=[...new Set(D.profiles.map(p=>p.mechanism))].sort();
function course(){
  return `<div class="crumb">The guided course</div><h1>How autoimmunity works</h1><p class="deck">Follow the evidence from a single antibody to an entire clinical study. Choose a lesson, or start at the beginning.</p>
    <div class="actions">${go('lesson/1','Start lesson 1 →','btn')}${go('glossary','Look up a term')}</div>
    <div class="two">${parts.map((p,i)=>`<section class="unit"><div class="eyebrow">Part ${pad(i+1)}</div><h2>${p}</h2>${D.lessons.slice(i*5,i*5+5).map(l=>`<a class="lesson-link" href="#lesson/${l.id}"><b>${pad(l.id)}</b>${l.title}</a>`).join('')}</section>`).join('')}</div>`;
}
function lesson(id){
  const l=D.lessons.find(v=>v.id===+id);
  if(!l)return missing();
  return `<div class="crumb">${go('course','Lessons')} / ${parts[Math.floor((l.id-1)/5)]} / ${pad(l.id)} of ${D.lessons.length}</div>
    <h1>${l.title}</h1><p class="deck">${l.body} ${cite(l.refs)}</p>
    <div class="reading lesson"><aside><strong>Follow this question</strong>${profileLinks(l.profiles)}${go('case/'+l.lab,'Open investigation  →','btn')}${go('glossary','Glossary')}${go('course','Course contents')}</aside>
    <section>${pathway(l)}<h2>Read the evidence</h2><p>${l.example} ${cite(l.refs)}</p>
    <h3>What remains uncertain?</h3><p>${l.limit} ${cite(l.refs)}</p><h2>Check your reasoning</h2>
    ${l.qs.map(q=>check(q.statement,['True','False'],q.answer?0:1,q.why)).join('')}</section></div>
    <div class="turn">${l.id===1?go('course','← Lessons'):go('lesson/'+(l.id-1),'← Previous lesson')}${l.id===D.lessons.length?go('labs','Explore investigations →','btn'):go('lesson/'+(l.id+1),'Next lesson →','btn')}</div>`;
}
function organMap(selected){
  // Front view for navigation only. Every label has a matching select option.
  const points=[
    ['brain',178,34,14,24],['ear',158,51,14,67],['thyroid',185,92,14,110],['lung',161,150,14,153],['liver',158,193,14,196],['kidney',162,231,14,239],['gut',182,262,14,282],
    ['blood',99,304,14,325],['nerve',166,374,14,389],['joint',156,407,14,455],
    ['eye',203,48,364,32],['gland',200,71,364,85],['skin',252,137,364,135],['muscle',267,201,364,186],['pancreas',198,205,364,238],['adrenal',209,211,364,287],['pregnancy',195,302,364,338],['vessel',222,402,364,400]];
  const titles={liver:'Liver',skin:'Skin',brain:'Brain',ear:'Ear',gland:'Mouth',joint:'Joint',eye:'Eye',nerve:'Nerve',gut:'Gut',vessel:'Vessel',adrenal:'Adrenal',lung:'Lung',kidney:'Kidney'};
  let body=path('M184 12C149 12 151 53 163 70Q173 83 168 92L132 107Q111 111 108 154L93 242L76 298Q71 323 93 327L110 302L113 273L138 169L143 235L132 286L137 400L145 483L122 505Q117 517 146 514L175 512L179 412L189 327L197 412L204 512L235 514Q260 517 257 505L234 483L242 400L247 286L236 235L241 169L266 273L269 302L286 327Q308 323 303 298L286 242L271 154Q268 111 247 107L211 92Q206 83 216 70C228 53 230 12 194 12Z','#dae9de','#73a49a',1.6);
  for(const [name,x,y,s] of [['brain',190,34,.48],['thyroid',190,91,.28],['lung',190,145,1.03],['liver',176,189,.56],['pancreas',196,206,.62],['kidney',190,232,.74],['gut',190,267,.57],['joint',157,405,.33],['joint',222,405,.33]]){
    body+=group(`translate(${x-50*s} ${y-50*s}) scale(${s})`,organIcon(name));
  }
  body+=path('M186 291 Q166 333 158 466 M204 291 Q219 350 224 469','none',C.red,2);
  for(const [key,x,y,tx,ty] of points){
    const left=tx<100,cur=key===selected,c=cur?C.rust:C.teal,t=titles[key]||organs[key];
    const cx=left?12:291;
    body+=`<a href="#diseases/${key}" aria-label="Explore ${organs[key]}" ${cur?'aria-current="true"':''}>`+
      path(`M${x} ${y}L${left?107:277} ${ty}H${left?88:291}`,'none',c,cur?2.5:1.1)+
      circle(x,y,cur?6:3.4,c,'stroke="white" stroke-width="1.3"')+
      `<rect x="${cx-6}" y="${ty-17}" width="84" height="34" rx="9" fill="${cur?'#ffe2c7':'#faf9f4'}"/>`+
      tag(tx,ty+5,t,left?'start':'end',14)+'</a>';
  }
  return `<svg viewBox="0 0 380 528" class="bodymap" aria-label="Choose an organ. Symbolic front view. The list offers the same options.">${body}</svg>`;
}
function cards(items){
  return items.map(p=>`<a href="#profile/${p.id}" class="pcard">${icon(p.organs[0])}<div><b>${p.name}</b><small>${p.mechanism}</small></div><span aria-hidden="true">↗</span></a>`).join('');
}
function mapPage(key,m){
  const tissue=Object.hasOwn(organs,key)?key:'all';
  const by=mechanismNames[+m]||'';
  return `<div class="crumb">Disease atlas</div><h1>Explore by organ</h1>
    <p class="deck">Select a site on the map or use the lists to narrow the profiles. The map includes selected sites of involvement. Its markers are navigation aids.</p>
    <div class="actions">${go('directory','Wider disease index →')}${go('boundaries','Where the boundaries matter')}${go('compare','Compare two diseases')}</div>
    <section class="mapgrid"><div>${organMap(tissue)}</div><div>
    <div class="filterset"><label>Organ or site<select id="site"><option value="all">All sites</option>${Object.entries(organs).map(([id,x])=>`<option value="${id}" ${tissue===id?'selected':''}>${x}</option>`).join('')}</select></label>
    <label>Mechanism<select id="mechanism"><option value="all">All mechanisms</option>${mechanismNames.map((x,i)=>`<option value="${i}" ${x===by?'selected':''}>${x}</option>`).join('')}</select></label></div>
    <label class="finder">Find a profile<input id="diseaseFilter" type="search" placeholder="Try AQP4, Sjögren or platelets"></label>
    <div class="pair summary"><strong id="found" aria-live="polite"></strong>${go('diseases','Reset filters')}</div>
    <div id="profiles"></div></div></section>
    <p class="note">A profile can have several sites. Each has one main mechanism here to help you browse. Other mechanisms may contribute. ${cite(['spectrum','path'])}</p>
    ${check('Does one disease affecting skin and kidney count twice in a count of people?',['Yes','No'],1,'The sites describe different manifestations in the same person. Count people separately from organs.')}`;
}
function updateCards(){
  const input=document.getElementById('diseaseFilter');
  if(!input)return;
  const site=document.getElementById('site').value,method=mechanismNames[+document.getElementById('mechanism').value];
  const items=D.profiles.filter(p=>(site==='all'||p.organs.includes(site))&&(!method||method===p.mechanism)&&matches([p.name,p.aliases,p.target,p.organs.map(k=>organs[k]),p.mechanism].join(' '),input.value)).sort((a,b)=>a.name.localeCompare(b.name));
  document.getElementById('profiles').innerHTML=cards(items)||`<p>No matching profile. Change a filter or try the ${go('directory','wider index')}.</p>`;
  document.getElementById('found').textContent=`${items.length} of ${D.profiles.length} profiles`;
}
