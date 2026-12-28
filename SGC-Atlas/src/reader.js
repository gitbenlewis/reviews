const moduleTitle=c=>c.id[0]==='H'?'HRAS focus':Number(c.id.slice(1))<=7?'Anatomy & diagnosis':Number(c.id.slice(1))<=14?'Tumor families':Number(c.id.slice(1))<=20?'Testing & local care':'Advanced disease';
function contents(chapters){
  return `<div class="toc">${chapters.map(c=>`<a href="#chapter/${c.id}"><span class="index">${c.id}</span><span><b>${fmt(c.title)}</b><small>${fmt(c.lead)}</small></span>${arrow}</a>`).join('')}</div>`;
}
function chapterList(){
  return intro('Reading guide','Chapters','Read in order or choose a question. The final section follows HRAS from pathology to clinical studies.')+
    [...new Set(D.chapters.map(moduleTitle))].map(m=>`<section class="group"><h2>${esc(m)}</h2>${contents(D.chapters.filter(c=>moduleTitle(c)===m))}</section>`).join('');
}
function quiz(q){
  return `<div class="question" data-question="${q.id}"><h3>${fmt(q.ask)}</h3><div class="options">${['a','b'].map(k=>`<button data-answer="${k}" aria-pressed="false"><span>${k.toUpperCase()}</span>${fmt(q[k])}</button>`).join('')}</div><div role="status" class="feedback"></div></div>`;
}
function questions(id){
  return `<section class="checks"><div class="tag line">Check your understanding</div>${D.questions.filter(q=>q.chapter===id).map(quiz).join('')}</section>`;
}
function answer(button){
  const row=button.closest('.question'), q=get('questions',row.dataset.question)||get('steps',row.dataset.question);
  for(const b of row.querySelectorAll('button'))b.setAttribute('aria-pressed',String(button===b));
  const right=q.answer===button.dataset.answer;
  row.querySelector('.feedback').innerHTML=`<p><strong>${right?'Correct.':'Look again.'}</strong> ${fmt(q.explain)} ${cite(q.sources)}</p>`;
}
function chapter(id,state){
  const c=get('chapters',id);
  if(!c)return missing();
  const i=D.chapters.indexOf(c), group=moduleTitle(c), hr=id[0]==='H';
  const figure=chapterFigure(c,state);
  const neighbor=(d,label)=>d?anchor('chapter/'+d.id,label+' · '+d.title):anchor('chapters','All chapters');
  return intro(hr?id+' · Molecular evidence':id+' · '+group,c.title,c.lead,hr?'hras':'chapters',hr?'HRAS focus':'Chapters')+
   `<div class="reading"><article class="copy">
    <p>${fmt(c.body)} ${cite(c.sources)}</p><p>${fmt(c.detail)}</p>
    <div class="worked"><div class="tag">Worked interpretation</div><p>${fmt(c.example)} ${cite(c.sources)}</p></div>
    ${note('Keep in mind',c.caution)}
    </article><aside class="rail"><div class="tag">In this section</div>
    ${D.chapters.filter(r=>moduleTitle(r)===group).map(r=>`<a href="#chapter/${r.id}" ${r===c?'aria-current="page"':''}><span>${r.id}</span> ${fmt(r.title)}</a>`).join('')}
    ${anchor(c.next,c.link,'btn')}<button class="textlink print" data-print>Print chapter</button></aside></div>
    ${figure}${questions(id)}
    <div class="between">${neighbor(D.chapters[i-1],'Previous')}${neighbor(D.chapters[i+1],'Next')}</div>`;
}
function chapterFigure(c,state){
  if(c.id==='G15')return `<div class="actions">${anchor('assays','Explore the five assay methods','btn')}${anchor('hras','HRAS evidence')}</div>`;
  if(c.id==='G03')return overviewCount(state,'chapter/G03');
  if(c.id==='H05')return mechanism(state,'chapter/H05');
  if(c.id==='H08')return timeline();
  if(c.id==='H06')return tipSummary();
  if(['H02','G11','G12','H03'].includes(c.id))return twoReports(['H03','G11'].includes(c.id)?'sdc':'emc');
  if(['G04','G09','G18'].includes(c.id))return nervePlate();
  if(c.id==='G01')return ductsPlate();
  return '';
}
const options=(records,id,key='name')=>records.map(r=>`<option value="${r.id}" ${id===r.id?'selected':''}>${esc(r[key])}</option>`).join('');
function pairedSelect(table,a,b,label,key='name'){
  return `<div class="pair" data-pair="${label}">${[a,b].map((id,i)=>`<label>${i?'Compare with':'First selection'}<select id="select${i}">${options(D[table],id,key)}</select></label>`).join('')}</div>`;
}
function compareTable(a,b,fields,title='name'){
 return `<div class="compare"><table><caption class="sr">${esc(a[title])} compared with ${esc(b[title])}</caption><thead><tr><th scope="col">Feature</th>${[a,b].map(r=>`<th scope="col">${esc(r[title])}</th>`).join('')}</tr></thead>
  <tbody>${fields.map(([key,label])=>`<tr><th scope="row">${esc(label)}</th>${[a,b].map(r=>`<td>${fmt(r[key])}</td>`).join('')}</tr>`).join('')}
  <tr><th scope="row">Sources</th>${[a,b].map(r=>`<td>${cite(r.sources)}</td>`).join('')}</tr></tbody></table></div>`;
}
function types(id,other){
  const a=get('histology',id||'emc');
  if(!a)return missing();
  const pairs={acc:'accc',accc:'sc',sc:'accc',emc:'sdc',sdc:'emc',myo:'emc',cxpa:'sdc',mec:'sc',pac:'acc',ccc:'emc',bca:'idc',idc:'sdc'};
  const b=get('histology',other&&other!==id?other:pairs[a.id]||'sdc');
  if(!b)return missing();
  return intro('Pathology','Compare tumor types','Compare a pattern, its closest diagnostic questions and the boundaries of each test. Sites are illustrative and overlap.')+
   pairedSelect('histology',a.id,b.id,'types')+
   compareTable(a,b,[['short','Abbreviation'],['sites','Sites'],['pattern','Morphology'],['context','Interpretation'],['tests','Molecular clues'],['caveat','Limit'],['course','Disease course']])+
   `<div class="actions">${[...new Set([a.chapter,b.chapter])].map(ch=>anchor('chapter/'+ch,get('chapters',ch).title,'ghost')).join('')}
   ${[a.id,b.id].some(x=>['sdc','emc'].includes(x))?anchor('hras','HRAS focus','btn'):''}</div>
   <section class="block"> ${section('Index','All profiles','assays','Biomarker index')}${filterBox('Find a tumor type')}<div class="directory" id="records">${D.histology.map(r=>anchor('types/'+r.id,r.name+' ('+r.short+')')).join('')}</div></section>`;
}
function glands(id='parotid'){
  const r=get('sites',id);
  if(!r)return missing();
  return intro('Anatomy','Where does the tumor arise?','Select a gland to examine the structures nearby and the questions they raise.')+
    `<div class="tabs">${D.sites.map(s=>chip('glands/'+s.id,s.name,s===r)).join('')}</div>
    <section class="sitegrid"><figure class="anatomy">${D.plate.replace('href="#glands/'+id+'" class="maplink"','href="#glands/'+id+'" class="maplink selected"')}
    <figcaption>Schematic lateral view · labels mark selected sites ${cite('site anat image')}</figcaption></figure><div class="panel">
    <div class="tag">${esc(r.location)}</div><h2>${esc(r.name)}</h2>
    <p>${fmt(r.anatomy)} ${cite(r.sources)}</p>${rows([['Look for',r.assess],['Example',r.example]])}
    ${anchor('chapter/'+r.related,'Read the related chapter')}</div></section>`+ductsPlate()+nervePlate();
}
function ductsPlate(){
  const cells=Array.from({length:11},(_,i)=>{
    const angle=49+i*26;
    return `<g transform="rotate(${angle} 93 86)"><path d="M109 82L153 72Q168 86 153 100L109 90Z" fill="#e7aa91" stroke="#ac654f"/><circle cx="145" cy="86" r="5.5" fill="#955162"/></g>`;
  }).join('');
  return `<section class="panel split"><figure><svg viewBox="0 0 360 172" role="img" aria-label="Radial secretory cells line a central cavity continuous with the duct">
  <path d="M106 53H333V119H106" fill="#bee0cd" stroke="#40846c"/><path d="M99 76H334V96H99" fill="#fff" stroke="#40846c"/>
  ${Array.from({length:8},(_,i)=>`<path d="M${157+i*22} 53v23m0 20v23" stroke="#40846c"/>`).join('')}
  ${cells}<path d="M86 86H315l-8-6m8 6-8 6" stroke="#126157" fill="none" stroke-width="2"/></svg>
  <figcaption>Secretory unit and duct · simplified section ${cite('site anat')}</figcaption></figure>
  <div><div class="tag">From tissue to function</div><h2>Where saliva begins</h2><p>Secretory cells form a cluster called an acinus. The cells surround a tiny space, the lumen. Saliva moves into a duct and then toward the mouth. Histology uses the arrangement of cells around spaces as one clue to differentiation. ${cite('site anc')}</p>${anchor('types/accc/sc','Compare two patterns')}</div></section>`;
}
function nervePlate(){
  return `<section class="panel split"><figure><svg viewBox="0 0 400 210" role="img" aria-label="A nerve in cross-section with adjacent tumor cells, then an extended route along a nerve toward the skull base">
   <g fill="#f8e5bd" stroke="#996d34"><circle cx="73" cy="99" r="50"/><circle cx="73" cy="99" r="40" fill="#fff2cf"/>
   ${[[-12,-13],[15,-10],[0,16]].map(([x,y])=>`<circle cx="${73+x}" cy="${99+y}" r="12"/>`).join('')}
   <path d="M176 147Q202 83 271 94T370 43L386 53Q351 126 275 112T191 157Z"/></g>
   <g fill="#b64e36" stroke="#8b3523">${Array.from({length:10},(_,i)=>`<circle cx="${73+47*Math.cos(i*.22-1.3)}" cy="${99+47*Math.sin(i*.22-1.3)}" r="6"/>
   <circle cx="${189+14*i}" cy="${144-10*i+Math.sin(i*.6+3)*23}" r="6"/>`).join('')}</g>
   <path d="M235 65Q325 91 360 28l-12 4m12-4 2 12" stroke="#147662" stroke-width="2" fill="none"/>
   <g font-family="Arial,sans-serif" font-size="15" text-anchor="middle" fill="#163c36"><text x="74" y="188">Microscopy</text><text x="276" y="188">Anatomic route</text></g></svg>
   <figcaption>Rust circles represent tumor cells. Gold marks nerve tissue. Schematic only. ${cite('asco image')}</figcaption></figure>
   <div><div class="tag">Two scales</div><h2>Following a nerve</h2>
   <p>On a slide, a pathologist can identify tumor around or within a nerve. Imaging may show more extensive spread along a nerve toward the skull base. A microscopic focus can fall below imaging resolution. ${cite('asco esmo esmoErr')}</p>${anchor('cases/nerve','Follow the case')}</div></section>`;
}
