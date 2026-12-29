const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>Array.from(el.querySelectorAll(s));
const A = JSON.parse($('#data').textContent);
const srcMap = new Map(A.sources.map(x=>[x.id,x]));
const variants = new Map(A.variants.map(x=>[x.id,x]));
const studies = new Map(A.studies.map(x=>[x.id,x]));
const main=$('main'), modal=$('#modal'), inside=$('#inside');
const numerals=['','I','II','III','IV','V','VI','VII','VIII'];
const pad=x=>String(x).padStart(2,'0');
const count=x=>Number(x).toLocaleString('en-US');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unique=x=>Array.from(new Set(x));
const norm=x=>String(x).toLocaleLowerCase('en').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2010-\u2015_/-]+/g,' ').trim();
const matches=(s,q)=>norm(q).split(/\s+/).every(t=>norm(s).includes(t));
const fmtTitle=x=>x?.title||x?.name||'';
const labelType={benefit:'Clinical outcomes',harm:'Harms',access:'Access',experience:'Patient experience','follow-up':'Follow-up'};
const pages={findings:'Review findings',titles:'Title triage',coverage:'Coverage table',lineage:'Related versions',planned:'Awaiting results',direct:'Direct comparisons',course:'Course',technology:'Technology',studies:'Studies',labs:'Labs',review:'Review',glossary:'Glossary',sources:'Sources',downloads:'Downloads',registry:'Trial registry',decisions:'Regulatory timeline',audit:'Screening records',synthesis:'Synthesis',diseases:'Conditions'};
const opts=(rows,active)=>rows.map(x=>{const [v,n]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(v)===String(active)?'selected':''}>${esc(n)}</option>`}).join('');
const current = (page,id='')=>[page,id].filter(Boolean).join('/');
function state(){
  const [path,q]=location.hash.slice(1).split('?');
  const [page,id]=path.split('/');
  return {page:page||'home',id:id||'',q:Object.fromEntries(new URLSearchParams(q))};
}
function url(path,params={}){
  const q=new URLSearchParams();
  Object.entries(params).forEach(([k,v])=>{if(v!==''&&v!==null&&v!==undefined)q.set(k,v)});
  return '#'+path+(q.size?'?'+q:'');
}
function patch(patch,replace=true){
  const {page,id,q}=state();
  const to=url(current(page,id),{...q,...patch});
  if(replace)history.replaceState(null,'',to);
  else location.hash=to;
}
function link(path,label,cls='link'){return `<a class="${cls}" href="#${esc(path)}">${esc(label)}</a>`}
function button(path,label,alt=false){return link(path,label,'action'+(alt?' alt':''))}
function external(address,text){
  return `<a href="${esc(address)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
}
function field(name,label,values,value='',all=''){
  return `<label class="field">${esc(label)}<select name="${name}">${opts(all?[['',all],...values]:values,value)}</select></label>`;
}
function findField(q,label='Search',placeholder='Enter a phrase or ID'){
  return `<label class="field query">${esc(label)}<input name="q" type="search" autocomplete="off" value="${esc(q||'')}" placeholder="${esc(placeholder)}"></label>`;
}
function filters(inner){return `<form class="filters" data-filters>${inner}<button class="link" type="reset">Clear all</button></form><div data-results></div>`}
function tip(title,text,style='wash'){return `<aside class="${style}"><div class="kicker">${esc(title)}</div><p>${esc(text)}</p></aside>`}
function sourceLink(id){
  const s=srcMap.get(id);
  return `<button class="ref" type="button" title="${esc(s?.title||id)}" aria-label="${esc(id+' · '+s?.title)}" data-ref="${id}">${id}<span aria-hidden="true">↗</span></button>`;
}
function refs(ids,label='Sources'){
  const list=unique(ids.filter(Boolean));
  return list.length?`<div class="refs">${label?`<span class="minor">${esc(label)}</span>`:''}${list.map(sourceLink).join('')}</div>`:'';
}
function caption(label,description){return `<figcaption><span class="kicker">${esc(label)}</span> ${esc(description)}</figcaption>`}
function table(title,head,rows,wide=false,cls=''){
  return `<div class="hscroll"${wide?` tabindex="0" role="region" aria-label="${esc(title)}"`:''}><table class="${cls} ${wide?'wide':''}"><caption>${esc(title)}</caption><thead><tr>${head.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function listline(path,num,label,active=false){
  return `<a class="linerow"${active?' aria-current="page"':''} href="#${esc(path)}"><span>${esc(num)}</span><span>${esc(label)}</span><span aria-hidden="true">→</span></a>`;
}
function heading(title,right=''){return `<div class="heading"><h2>${esc(title)}</h2>${right}</div>`}
function stats(items){return `<div class="numbers">${items.map(([x,y])=>`<div><span class="number">${esc(x)}</span><span class="minor">${esc(y)}</span></div>`).join('')}</div>`}
function head(tag,title,lead=''){return `<header class="pagehead"><div class="eyebrow">${esc(tag)}</div><h1>${esc(title)}</h1>${lead?`<p class="lead">${esc(lead)}</p>`:''}</header>`}
function crumb(path,label,extra=''){return `<div class="crumb">${link(path,'← '+label)}${extra}</div>`}
function deck(items){return `<div class="thirds">${items.map(([path,tag,title,description,cta])=>`<a class="card" href="#${esc(path)}"><span class="kicker">${esc(tag)}</span><h3>${esc(title)}</h3><p>${esc(description)}</p><span class="link">${esc(cta)} →</span></a>`).join('')}</div>`}
function tabs(active,items){return `<div class="tabs">${items.map(([path,label])=>`<a class="pill" href="#${esc(path)}"${active===path?' aria-current="page"':''}>${esc(label)}</a>`).join('')}</div>`}
function refNav(active){return tabs(active,[['review','Methods'],['findings','Findings'],['synthesis','Trial results'],['direct','Other comparisons'],['audit','Screening'],['titles','Title triage'],['sources','Sources'],['downloads','Downloads']])}
function clinicalNav(active){return tabs(active,[['studies','Study profiles'],['diseases','By condition'],['synthesis','Seven randomized trials'],['direct','Other comparisons'],['decisions','Regulatory timeline'],['registry','Registry search'],['planned','Awaiting results']])}
function noHits(path){return `<div class="empty">No matches for these filters. ${link(path,'Show all')}</div>`}
function pageSlice(rows,draw,noun,n=12){
  const {q,page,id}=state(),max=Math.max(Math.ceil(rows.length/n),1);
  const ix=Math.max(1,Math.min(max,Math.floor(Number(q.p))||1));
  const path=current(page,id);
  if(!rows.length)return noHits(path);
  const go=(i,text)=>`<a class="chip" href="${esc(url(path,{...q,p:i}))}">${text}</a>`;
  const row=rows.slice((ix-1)*n,ix*n);
  const controls=max>1?`<div class="row">${ix>1?go(ix-1,'← Previous'):''}<span class="small">Page ${ix} of ${max}</span>${ix<max?go(ix+1,'Next →'):''}</div>`:'';
  return `<div class="spread"><strong>${count(rows.length)} ${esc(noun)}</strong>${controls}</div>${draw(row)}${controls?`<div class="spread long">${controls}</div>`:''}`;
}
function details(rows){return `<dl>${rows.map(([name,value])=>`<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`}
function quiz(list){
  return list.map((q,i)=>`<section class="quiz" data-choice="${i}"><p class="minor">Question ${i+1}</p><p class="question" id="q${i}">${esc(q.question)}</p><div role="group" aria-labelledby="q${i}" class="options">${q.options.map((x,k)=>`<button type="button" data-answer="${k}" aria-pressed="false"><span class="cap">${'ABC'[k]}</span>${esc(x)}</button>`).join('')}</div><div class="feedback" role="status"></div></section>`).join('');
}
function home(){
  return `<section class="hero">
  <div><div class="eyebrow">Cellular immunotherapy</div><h1>CAR-T therapy</h1>
  <p class="dek">How does a living cell become a treatment? Follow a patient through care, look inside the receptor and read the evidence behind each claim.</p>
  <div class="actions">${button('chapter/1','Follow a patient →')}${link('technology','Compare technologies')}</div>
  <div class="status"><span>${link('review','Systematic review in progress')}<br>Evidence checked 29 December 2026</span></div></div>
  <figure class="plate">${$('#cover').innerHTML}${caption('Fig. 01','A CAR on a T cell meets its target. Conceptual illustration.')}</figure></section>
  <section class="section">${heading('61 remissions. Out of how many?',link('lab/2','Explore the ELIANA trial →'))}<div id="home-demo">${remission(state().q.group,true)}</div></section>
  <section class="section">${heading('Choose your path',link('glossary','Open glossary →'))}
  ${deck([['course','01 / Learn','Inside CAR-T','Read forty illustrated chapters, from referral and recognition to relapse and immune tolerance.','Browse the course'],['technology','02 / Compare','One name, many designs','See how cell source, recognition, signaling and delivery vary across the technology map.','Open the map'],['studies','03 / Interpret','What the studies found','Follow a result to the original report. Check who was included, what changed and what remains uncertain.','Read the studies']])}</section>
  <section class="section pair"><div>${headSmall('The evidence desk','Audit a result')}<p>Why do two trials tell different stories? Inspect the analysis window, look at a missing survey or trace a regulatory change.</p><div class="actions">${button('labs','Try the 12 labs →')}${link('downloads','Guide, data and code')}</div></div><div class="lines">${listline('findings','01','Read twelve key findings')}${listline('synthesis','02','Compare seven randomized trials')}${listline('decisions','03','Follow a product through time')}${listline('registry','04','Search trial registrations')}${listline('review','05','Check coverage and gaps')}</div></section>`;
}
function headSmall(tag,title){return `<div class="eyebrow">${esc(tag)}</div><h2>${esc(title)}</h2>`}
function course(){
  return head('Eight parts · 40 chapters','From cell to patient','Start at referral or choose a question. Each part ends with a case. All patients in the teaching stories are fictional.')+
  `<div class="partgrid">${A.parts.map(p=>`<section class="panel"><span class="kicker">Part ${numerals[p.part]}</span><h3>${link('chapter/'+(p.part*5-4),p.title,'itemTitle')}</h3><p class="small">${esc(p.description)}</p><div class="lines">${partLines(p.part)}</div>${link('case/'+p.part,'Case · '+A.cases[p.part-1].title+' →')}</section>`).join('')}</div>`;
}
const partLines=(part,id)=>A.chapters.filter(c=>c.part===part).map(c=>listline('chapter/'+c.id,pad(c.id),c.title,c.id===id)).join('');
function chapter(c){
  if(!c)return missing();
  const part=A.parts[c.part-1], prev=A.chapters[c.id-2], next=A.chapters[c.id];
  return crumb('course','Course',link('glossary','Glossary'))+head(`Chapter ${pad(c.id)} · ${part.title}`,c.title)+
  `<article class="layout"><div><div class="reading"><p class="lead">${esc(c.lead)}</p><p>${esc(c.text)}</p><p>${esc(c.more)}</p>
  <details><summary>Take a closer look</summary><p>${esc(c.detail)}</p></details>${tip('What remains uncertain',c.limit,'cut')}</div>
  ${refs(c.refs)}<div class="actions">${button(c.route,activityTitle(c.route)+' →',true)}</div></div>
  <aside><figure class="exhibit">${chapterPlate(c)}${caption('Plate '+pad(c.id),c.caption)}${plateData(c.id)}</figure>
  <details class="long"><summary>In this part</summary>${partLines(c.part,c.id)}${link('case/'+c.part,'Read the case →')}</details></aside></article>
  <section class="section">${heading('Check your understanding','<span class="small">Choose an answer for feedback.</span>')}<div class="halves">${quiz(c.quiz)}</div></section>
  <nav class="pager" aria-label="Continue reading">${prev?link('chapter/'+prev.id,'← '+prev.title):link('course','← All chapters')}${c.id%5===0?button('case/'+c.part,'Read the case →'):button('chapter/'+next.id,next.title+' →')}</nav>`;
}
function activityTitle(path){
  const page=path.split('/')[0].split('?')[0];
  return ({lab:'Try the lab',study:'Inspect the study',case:'Read the case',technology:'Explore the design'})[page]||'Explore';
}
function casePage(c){
  if(!c)return missing();
  const paths=[2,3,4,6,7,8,9,12], next=A.chapters[c.part*5];
  return crumb('course','Course',link('chapter/'+(5*c.part),'Last chapter in this part'))+
  head('Teaching case '+numerals[c.part]+' · Fictional scenario',c.title,c.story)+
  `<div class="layout"><div class="reading"><p>${esc(c.current)}</p><p>${esc(c.alt)}</p>${tip('A defensible interpretation',c.decision)}</div><aside class="panel"><div class="kicker">Related reading</div>${partLines(c.part)}${refs(c.refs)}</aside></div>
  <div class="halves">${quiz(c.quiz)}</div><nav class="pager" aria-label="More from the course">${link('lab/'+paths[c.part-1],'Try the related lab →')}${next?button('chapter/'+next.id,'Next part →'):button('review','Review the evidence →')}</nav>`;
}
const artsByAxis = id=>unique(A.variants.flatMap(v=>v.features.filter(f=>f.axis===id).map(f=>f.term))).sort((a,b)=>a.localeCompare(b,'en'));
const variantOpts=A.variants.map(v=>[v.id,v.name]).sort((a,b)=>a[1].localeCompare(b[1],'en'));
const stageTag=v=>`<span class="tag ${/model|comparison|protocol|disclosure|production/i.test(v.stage)?'warn':''}">${esc(v.stage)}</span>`;
const alpha=xs=>unique(xs).sort((a,b)=>a.localeCompare(b,'en'));
const variantStudies=new Map(A.variants.map(v=>[v.id,unique(A.crosswalk.filter(r=>r.variant===v.id).map(r=>r.study))]));
const brandOf=new Map(A.variants.map(v=>{
  const terms=[v.name,...v.aliases].map(norm);
  return [v.id,A.decisions.find(d=>terms.includes(norm(d.generic))||terms.includes(norm(d.brand)))?.brand];
}));
function officialLinks(ids){
  const brands=unique(ids.map(id=>brandOf.get(id)).filter(Boolean));
  return brands.length?`<div class="panel"><div class="kicker">Regulatory history</div>${brands.map(b=>listline('decisions?brand='+encodeURIComponent(b),'·',b)).join('')}<p class="small">Follow the product name to dated decisions. An earlier trial version, combination or use can differ from an approved indication.</p></div>`:'';
}
const coverageRows=coverageIndex();
const featureTerms=A.axes.map(a=>[a,artsByAxis(a.id)]);
function techFilters(q){
  const options=featureTerms.map(([a,terms])=>`<optgroup label="${esc(a.title)}">${opts(terms.map(t=>[a.id+':'+t,t]),q.feature)}</optgroup>`).join('');
  return filters(findField(q.q,'Find a design','BCMA, AUTO3, tisa-cel…')+field('stage','Evidence stage',alpha(A.variants.map(v=>v.stage)),q.stage,'All stages')+
   field('axis','Dimension',A.axes.map(x=>[x.id,x.title]),q.axis,'All dimensions')+
   field('coverage','Selected dimension',[['missing','No feature extracted']],q.coverage,'Has reported features')+
   `<label class="field">Exact feature<select name="feature"><option value="">Any feature</option>${options}</select></label>`+
   field('origin','Cell source',artsByAxis(1),q.origin,'All sources')+field('expression','Expression or transfer',artsByAxis(11),q.expression,'All formats')+
   field('logic','Recognition pattern',[[7,'Multiple targeting'],[8,'Conditional control'],[9,'Modularity or safety'],[10,'Added functions']],q.logic,'Any pattern')+
   field('site','Cell generation',artsByAxis(13),q.site,'Any setting')+field('delivery','Clinical delivery',artsByAxis(15),q.delivery,'Any reported detail')+
   field('linked','Study profile',[['yes','Linked to a study'],['no','No study linked']],q.linked,'Any link'));
}
function termIndex(a,vs){
  const section=artsByAxis(a.id).map(t=>{
    const rows=vs.filter(v=>v.features.some(f=>f.axis===a.id&&f.term===t)),n=rows.filter(v=>variantStudies.get(v.id).length).length;
    return [link('technology?feature='+encodeURIComponent(a.id+':'+t),t),count(rows.length),count(n)];
  });
  return `<section class="section">${heading('Every reported term',link('technology?axis='+a.id+'&coverage=missing','Inspect the '+(A.variants.length-vs.length)+' profiles with no entry →'))}
  <p class="small">Select a term to open all matching profiles. A profile can have several terms. A linked study may concern another outcome or a related version. These counts describe the map and cannot measure how often a design is used.</p>
  ${table(a.title+' · terms in alphabetical order',['Feature','Profiles','With a linked study'],section)}</section>`;
}
function tech(q){
  return head('Technology map','How CAR-T designs differ','Start with the cell, follow the receptor or compare two reported designs. Each row represents a documented configuration, process or course of treatment.')+
   techTabs('technology')+
   `<p class="small long">${A.flow.profiles} profiles include ${A.flow.stages['Boundary comparison']} related technologies shown for context. Counts include related products and revisions. They do not measure use or effectiveness.</p>
   ${techFilters(q)}`;
}
function techList(q){
  const axis=A.axes.find(a=>String(a.id)===q.axis);
  const data=A.variants.filter(v=>{
    const has=(id,val)=>!val||v.features.some(f=>f.axis===id&&f.term===val);
    return (!q.stage||v.stage===q.stage)&&(!axis||v.features.some(f=>f.axis===axis.id)===(q.coverage!=='missing'))&&(!q.feature||v.features.some(f=>f.axis+':'+f.term===q.feature))&&(!q.linked||Boolean(variantStudies.get(v.id).length)===(q.linked==='yes'))&&has(1,q.origin)&&has(11,q.expression)&&has(13,q.site)&&has(15,q.delivery)
      &&(!q.logic||v.features.some(f=>f.axis===+q.logic))&&(!q.q||matches([v.name,v.stage,v.id,v.target,v.indication,v.origin,v.aliases,v.format,v.features.map(f=>f.term),v.refs].flat().join(' '),q.q));
  });
  return (!axis&&q.coverage==='missing'?tip('Choose a dimension','Select a dimension to see which profiles lack an extracted value.'):'')+(axis?`<section class="wash"><span class="kicker">Dimension ${pad(axis.id)}</span><h3>${esc(axis.question)}</h3><p>${esc(axis.summary)}</p>${q.coverage==='missing'?'<p>These profiles lack an entry for this dimension. No conclusion about the underlying technology follows from a blank.</p>':''}${link('dimension/'+axis.id,'Evidence and limitations →')}</section>`:'')+
    pageSlice(data,rows=>`<div class="resultGrid">${rows.map(v=>`<article class="card"><div>${stageTag(v)}</div><h3>${link('variant/'+v.id,v.name,'itemTitle')}</h3><div class="small">${esc(v.target)} · ${esc(v.origin)}</div><p>${esc(v.change)}</p>
    <div class="cardend row">${link('variant/'+v.id,'Profile →')}${link('compare?left='+v.id,'Compare')}</div></article>`).join('')}</div>`,'profiles');
}
function dimensions(){
  return head('Anatomy of the technology map','Sixteen questions','Each question names one property. A single profile can contribute to several answers.')+techTabs('dimensions')+
  `<div class="resultGrid">${A.axes.map(a=>`<a class="card" href="#dimension/${a.id}"><span class="kicker">Dimension ${pad(a.id)}</span><h3>${esc(a.title)}</h3><p>${esc(a.question)}</p><span class="link">${A.variants.filter(v=>v.features.some(f=>f.axis===a.id)).length} profiles →</span></a>`).join('')}</div>`;
}
function dimension(a){
  if(!a)return missing();
  const vs=A.variants.filter(v=>v.features.some(f=>f.axis===a.id));
  return crumb('dimensions','All dimensions')+head('Dimension '+pad(a.id),a.title,a.question)+`<div class="layout"><div class="reading"><p>${esc(a.summary)}</p><p>${esc(a.example)}</p>${tip('Evidence limit',a.limit,'cut')}${refs(a.refs)}</div><aside class="panel"><h3>Explore reported examples</h3>${vs.slice(0,6).map(v=>listline('variant/'+v.id,'·',v.name)).join('')}${link('technology?axis='+a.id,'All '+vs.length+' profiles →')}</aside></div>${termIndex(a,vs)}
  <nav class="pager">${a.id>1?link('dimension/'+(a.id-1),'← Previous dimension'):link('technology','← Technology map')}${a.id<A.axes.length?button('dimension/'+(a.id+1),'Next dimension →'):button('compare','Compare profiles →')}</nav>`;
}
function features(v,id){
  const f=v.features.filter(f=>f.axis===id);
  const status=A.contexts[v.id].status[id];
  return f.length?f.map(f=>`<p><strong>${esc(f.term)}</strong> ${esc(f.note)} ${sourceLink(f.ref)}</p>`).join(''):`<span class="small">${esc(status||'Not extracted for this profile')}</span>`;
}
function featureGrid(vs){
  return table('Reported features by dimension',['Dimension',...vs.map(v=>esc(v.name))],
  A.axes.map(x=>[link('dimension/'+x.id,pad(x.id)+' · '+x.title,'itemTitle'),...vs.map(v=>features(v,x.id))]),vs.length>1,'matrix');
}
function studyLinks(ids,title='Linked study profiles'){
  return ids.length?`<div class="panel"><div class="kicker">${esc(title)}</div>${unique(ids).map(id=>listline('study/'+id,'·',studies.get(id)?.name||id)).join('')}</div>`:'';
}
function variant(v){
  if(!v)return missing();
  const s=variantStudies.get(v.id);
  return crumb('technology','Technology map',link('compare?left='+v.id,'Compare this profile →'))+head(v.stage,v.name,v.change)+
  `<div class="layout"><div><div class="reading"><h3>What was intended?</h3><p>${esc(v.purpose)}</p><h3 class="long">What was observed?</h3><p>${esc(v.observed)}</p>${tip('Where the evidence stops',v.limit,'cut')}</div>
  ${refs(v.refs)}${technologyChecks(v.id)}</div><aside class="stack"><div class="panel">${details([['Clinical or experimental setting',v.indication],['Target',v.target],['Cell origin',v.origin],['Recognition format',v.format],['Names and search terms',v.aliases.join(' · ')||'No further names extracted'],['Profile ID',v.id]])}</div>${studyLinks(s)}${officialLinks([v.id])}${versionsFor(v.id)}</aside></div>
  <section class="section">${heading('Read the profile',link('dimensions','Definitions of the 16 dimensions →'))}<p class="small">A missing feature means the review has not extracted it for this version. It does not establish absence.</p>${featureGrid([v])}</section>`;
}
function compare(q){
  let first=variants.get(q.left)||variants.get('v-loop');
  let second=variants.get(q.right)||variants.get('v-auto3');
  if(first===second&&!q.right)second=variants.get('v-pool');
  return crumb('technology','Technology map')+head('Comparison','Read two designs side by side','Check what each source documents. Studies of different populations cannot tell us which feature caused a difference in outcomes.')+
   filters(field('left','First profile',variantOpts,first.id)+field('right','Second profile',variantOpts,second.id));
}
function compared(q){
  const vs=['left','right'].map(name=>variants.get($(`[name="${name}"]`).value));
  if(vs[0]===vs[1])return tip('Same profile','Choose two different profiles for a comparison.');
  return `<div class="halves">${vs.map(v=>`<div class="card">${stageTag(v)}<h3>${link('variant/'+v.id,v.name,'itemTitle')}</h3><p>${esc(v.change)}</p><p class="small">${esc(v.limit)}</p>${refs(v.refs)}</div>`).join('')}</div>
  <p class="small long">Missing entries indicate gaps in extraction. Check each source before interpreting a difference.</p>${featureGrid(vs)}`;
}
function studyCard(s){
  return `<article class="card"><div class="kicker">${esc(s.disease)}</div><h3>${link('study/'+s.id,s.name,'itemTitle')}</h3><p>${esc(s.summary)}</p><div class="small">${esc(s.registry)}</div>
   <div class="cardend">${link('study/'+s.id,'Read '+s.outcomes.length+' observations →')}</div></article>`;
}
function studyBrowser(q){
  return head('Clinical evidence','Study profiles','Inspect the comparison, the people behind each result and the limits of the evidence. Updates to one study stay together.')+clinicalNav('studies')+
    `<p class="small">${A.studies.length} profiles have reported outcomes. ${link('planned','View '+A.pending.length+' selected registrations awaiting results →')}</p><div class="long">${filters(findField(q.q,'Search studies','Trial, therapy, indication, NCT…')+field('disease','Condition',alpha(A.studies.map(s=>s.disease)),q.disease,'All conditions')+field('type','Outcome reported',Object.entries(labelType),q.type,'All outcomes'))}</div>`;
}
function studyList(q){
  const rows=A.studies.filter(s=>(!q.disease||s.disease===q.disease)&&(!q.type||s.outcomes.some(o=>o.type===q.type))&&(!q.q||matches([s.id,s.name,s.population,s.registry,s.disease,s.intervention,s.design,s.summary,s.refs,s.outcomes.map(o=>o.measure)].flat().join(' '),q.q)));
  return pageSlice(rows,arr=>`<div class="resultGrid">${arr.map(studyCard).join('')}</div>`,'study profiles',9);
}
function diseases(){
  return head('Clinical evidence','Conditions','Each group follows the source population. Similar disease names can describe different stages or eligibility criteria.')+clinicalNav('diseases')+
  `<div class="grid long">${alpha(A.studies.map(s=>s.disease)).map(name=>`<section class="panel"><h3>${esc(name)}</h3><div>${A.studies.filter(s=>s.disease===name).map(s=>listline('study/'+s.id,'·',s.name)).join('')}</div></section>`).join('')}</div>`;
}
function outcome(o){
  const fraction=o.n!=null&&o.N!=null?`${o.n} / ${o.N}`:o.N!=null?`N = ${o.N}`:o.n!=null?`n = ${o.n}`:'';
  return `<article class="panel" id="${o.id}"><div class="citehead"><span class="minor">${esc(labelType[o.type])}</span>${sourceLink(o.ref)}</div>
  <h3>${esc(o.measure)}</h3><div class="spread"><span class="report">${esc(o.result)}</span>${fraction?`<span class="tag cool">${esc(fraction)}</span>`:''}</div>
  <div class="small">${esc(o.interval)}</div>
  ${details([['Analysis population',o.group],['Window',o.time],['Time origin',o.origin],['Data cutoff or follow-up',o.cutoff]])}
  <p class="small">${esc(o.note)}</p>${link('study/'+o.id.slice(0,-4)+'?outcome='+o.id,'Link to this result','small')}</article>`;
}
function study(s,q){
  if(!s)return missing();
  const choices=unique(s.outcomes.map(o=>o.type)).map(k=>[k,labelType[k]]);
  const v=A.crosswalk.filter(a=>a.study===s.id);
  const app=A.appraisal.filter(a=>a.study===s.id);
  const comparisons=A.appraisals.filter(x=>x.study===s.id);
  const updates=(A.updates||[]).filter(a=>s.refs.includes(a.ref));
  const extra=(A.expanded||[]).filter(a=>(a.study.match(/NCT\d{8}/g)||[]).some(code=>s.registry.includes(code))||a.study.startsWith(s.name+' ·'));
  return crumb('studies','Study profiles',link('diseases','All conditions'))+head(s.disease,s.name,s.summary)+
  `<div class="layout"><div>${details([['Design',s.design],['Participants',s.population],['Treatment or exposure',s.intervention],['Comparator',s.comparator],['Study identifiers',s.registry]])}${refs(s.refs)}
  ${updates.length?`<details class="listed"><summary>Funding and source updates</summary>${updates.map(updateLine).join('')}</details>`:''}
  ${comparisons.map(x=>directResult(x,q.bias)).join('')}
  ${extra.length?`<details class="listed"><summary>Related reports</summary><p class="small">A shared trial name or registry ID can indicate an extension, subgroup or mixed analysis. Individual participants may overlap.</p>${extra.map(extraLine).join('')}</details>`:''}</div>
  <aside><div class="cut" style="margin-top:0"><strong>Interpretation</strong><p>${esc(s.limits)}</p></div><details class="listed" ${q.bias?'open':''}><summary>Bias and confidence</summary><p>${esc(s.bias)}</p><p>${esc(s.confidence)}</p><p class="small">Initial narrative judgment. Formal assessment pending.</p></details>
  ${app.length?`<div class="listed">${link('synthesis?trial='+s.id,'Read the outcome appraisals →')}</div>`:''}
  ${v.map(a=>listline('variant/'+a.variant,'↗',variants.get(a.variant).name+' · '+a.relationship)).join('')}${officialLinks(v.map(x=>x.variant))}</aside></div>
  <section class="section">${heading('Reported results',link('audit?q='+s.refs[0],'Check the source trail →'))}
  <p class="small">Use the analysis group and window on each result. Counts can refer to different people, events or visits. Missing counts stay blank. A reported percentage need not be a simple fraction.</p>
  ${filters(findField(q.q,'Find an observation','Measure or population…')+field('type','Outcome',choices,q.type,'All outcomes')+field('ref','Publication',unique(s.outcomes.map(x=>x.ref)).map(r=>[r,r+' · '+srcMap.get(r).year]),q.ref,'All reports')+
  (q.outcome?`<input type="hidden" name="outcome" value="${esc(q.outcome)}">`:''))}</section>`;
}
function observations(s,q){
  const rows=s.outcomes.filter(o=>(!q.type||o.type===q.type)&&(!q.ref||o.ref===q.ref)&&(!q.outcome||o.id===q.outcome)&&(!q.q||matches(Object.values(o).join(' '),q.q)));
  return (q.outcome?`<p>${link('study/'+s.id,'Show all results in '+s.name)}</p>`:'')+pageSlice(rows,arr=>`<div class="halves">${arr.map(outcome).join('')}</div>`,'observations',8);
}
const registryRows=A.registry.map(row=>Object.fromEntries(A.registryFields.map((k,i)=>[k,row[i]])));
const registrySignals=alpha(registryRows.flatMap(r=>r.signals.split(' | ')).filter(Boolean));
const trialNotes=new Map(A.registryReview.map(x=>[x.id,x]));
const registered=new Map();
for(const s of A.studies)for(const code of s.registry.match(/NCT\d{8}/g)||[]){
  if(!registered.has(code))registered.set(code,[]);
  registered.get(code).push(s);
}
const readable=x=>x.replaceAll('_',' ').toLowerCase().replace(/^./,c=>c.toUpperCase());
function registryNote(a){
  return `<details class="listed"><summary>${esc(a.design)} · ${esc(a.results)}</summary>
    <p>${esc(a.comparison)}</p><p>${esc(a.summary)}</p><p class="small">${esc(a.limit)}</p>
    <p class="fine">${external(a.url,a.locator)} · ${esc(a.batch)}</p></details>`;
}
function planned(){
  const {id}=state();
  const rows=A.pending.filter(s=>!id||s.id===id);
  if(!rows.length)return missing();
  return head('Registry follow-up','Awaiting results','These selected registrations describe planned comparisons. Enrollment does not establish how many people received treatment, completed follow-up or benefited.')+clinicalNav('planned')+
    (id?`<p>${link('planned','← All selected registrations')}</p>`:'')+
    rows.map(s=>`<article class="section"><span class="kicker">${esc(s.disease)}</span>
      <h2>${link('planned/'+s.id,s.name,'itemTitle')}</h2><div class="layout"><div>${details([['Design',s.design],['Population',s.population],['Intervention',s.intervention],['Comparison',s.comparator]])}
      <p>${esc(s.summary)}</p>${refs(s.refs)}<p>${link('registry?q='+s.registry,'Inspect '+s.registry+' →')}</p></div>
      <aside>${tip('What is known',s.limits)}${tip('What to check when results appear',s.bias+' '+s.confidence,'cut')}</aside></div></article>`).join('');
}
function registry(q){
  return head('ClinicalTrials.gov · 29 December 2026','Look up a trial record','Check the registration, its last update and any linked reports. The search includes unrelated matches, studies without results and studies that never opened.')+clinicalNav('registry')+
  `<p class="small long">All ${count(registryRows.length)} unique registrations from the broad search are available. A text match or design keyword can be wrong. Open the official record for the full intervention, eligibility and posting history. No recruitment or availability check is implied.</p><p class="small">${link('registry?checked=all',A.registryReview.length+' records checked')} · ${link('registry?posted=Posted+results',A.registryReview.filter(r=>r.results==='Posted results').length+' with posted results in that subset')} · The posting status was checked only in this selected group. A paper may exist even if results were never posted here.</p>`+
  filters(findField(q.q,'Registry, condition or country','NCT, leukemia, Japan…')+field('match','Search field',[['direct','Title or intervention mention'],['intervention','Intervention mentions CAR-T'],['title','Title mention only'],['other','Other query hits']],q.match,'All fields')+
  field('allocation','Registry allocation',alpha(registryRows.map(r=>r.allocation).filter(Boolean)).map(k=>[k,k==='NA'?'Not applicable':readable(k)]),q.allocation,'Any allocation')+field('status','Last reported status',alpha(registryRows.map(r=>r.status)).map(k=>[k,readable(k)]),q.status,'All statuses')+
  field('signal','Keywords',registrySignals,q.signal,'Any keyword')+field('checked','Review assessment',[['all','Records checked'],...alpha(A.registryReview.map(r=>r.design))],q.checked,'All search hits')+field('posted','Results posted',alpha(A.registryReview.map(r=>r.results)),q.posted,'Any or unchecked')+field('linked','Link to study profile',[['yes','Identifier in a study profile']],q.linked,'Any link'));
}
function registryList(q){
  const rows=registryRows.filter(r=>(!q.checked||(q.checked==='all'?trialNotes.has(r.id):trialNotes.get(r.id)?.design===q.checked))&&(!q.posted||trialNotes.get(r.id)?.results===q.posted)&&(!q.match||(q.match==='direct'?r.match!=='other':r.match===q.match))&&(!q.linked||registered.has(r.id))&&(!q.status||r.status===q.status)&&(!q.allocation||r.allocation===q.allocation)&&(!q.signal||r.signals.split(' | ').includes(q.signal))&&(!q.q||matches([...Object.values(r),...Object.values(trialNotes.get(r.id)||{})].join(' '),q.q)));
  return pageSlice(rows,arr=>`<ul class="boxlist">${arr.map(r=>{
    const s=registered.get(r.id)||[],audit=trialNotes.get(r.id);
    return `<li><div class="citehead"><strong>${external('https://clinicaltrials.gov/study/'+r.id,r.id)}</strong><span class="tag">${esc(readable(r.status))}</span></div>
    ${A.pending.filter(x=>x.registry===r.id).map(x=>`<p>${link('planned/'+x.id,x.name+' · awaiting results →')}</p>`).join('')}
    <p>${esc(r.conditions||'Condition unavailable')}</p><div class="small">${esc([r.design,r.phase,r.allocation,r.model,r.countries].filter(Boolean).join(' · '))}</div>
    <div class="fine">First posted ${esc(r.posted||'unknown')} · Record updated ${esc(r.updated||'unknown')} · Match in ${esc(r.match==='other'?'broad query only':r.match)}</div>
    ${r.signals?`<div class="fine">Keyword signals · ${esc(r.signals)}</div>`:''}
    ${audit?registryNote(audit):''}
    ${s.length?`<div class="actions">${s.map(x=>link('study/'+x.id,x.name+' →')).join('')}</div>`:''}</li>`;
  }).join('')}</ul>`,'registrations',15);
}
function decisions(q){
  return head('Dated official sources','Regulatory timeline','Find a decision in its jurisdiction. A product’s first approval date and the date a particular indication was added can be years apart.')+clinicalNav('decisions')+
  `<p class="small long">The product summaries use their initial dates and may describe later indications as of the review date. Selected indication changes, warnings and label revisions have their own dates. Month-only dates lack a verified day. Regional coverage is partial. Check the current local label before using any information.</p>`+
  filters(findField(q.q,'Find an indication or term','Follicular lymphoma, safety…')+field('country','Jurisdiction',alpha(A.decisions.map(d=>d.country)),q.country,'All jurisdictions')+
    field('brand','Product or group',alpha(A.decisions.map(d=>d.brand)),q.brand,'All products')+
    field('order','Date order',[['','Most recent first'],['earliest','Earliest first']],q.order));
}
function decisionList(q){
  const profile=[...brandOf].find(([id,b])=>b&&b===q.brand)?.[0];
  const rows=A.decisions.filter(d=>(!q.country||d.country===q.country)&&(!q.brand||d.brand===q.brand)&&(!q.q||matches(Object.values(d).join(' '),q.q))).sort((a,b)=>a.first.localeCompare(b.first)*(q.order==='earliest'?1:-1));
  return (profile?`<p>${link('variant/'+profile,variants.get(profile).name+' · open technology profile →')}</p>`:'')+pageSlice(rows,arr=>`<div class="stack">${arr.map(d=>`<section class="panel"><div class="spread"><div class="kicker">${esc(d.country)} · ${esc(d.first)}</div>${sourceLink(d.ref)}</div>
   <h3>${esc(d.brand)} · ${esc(d.stage)}</h3><div class="small">${esc(d.generic)} · ${esc(d.target)}</div><p>${esc(d.body)}</p></section>`).join('')}</div>`,'summaries and actions',10);
}
function updateLine(u){
  return `<div class="listed"><span class="kicker">${esc(u.ref)}</span><p>${esc(u.observation)}</p><p class="small">${esc(u.limits)}</p><p class="small">${external(u.url,u.locator)}</p></div>`;
}
function extraLine(u){
  return `<div class="listed"><span class="kicker">${esc(u.study||u.report)} · ${esc(u.decision)}</span><p>${esc(u.finding||u.reason)}</p><p class="small">${esc(u.limitations)}</p><p class="small">${u.url?external(u.url,u.locator||u.report):esc(u.locator)}</p></div>`;
}
const resultTitles={EFS:'Event-free survival',PFS:'Progression-free survival',OS:'Overall survival'};
const appKeys=[['assignment','Allocation'],['deviations','Departures and switching'],['missing','Missing results'],['measurement','How events were measured'],['reporting','Reporting and prespecification'],['precision','Size and precision'],['transfer','Applicability'],['overlap','Related reports'],['limitations','Unresolved information'],['locator','Source location']];
function directResult(r,open=false){
  const keys=[['confounding','Other explanations'],['selection','Selection'],['classification','Exposure and group'],...appKeys.filter(([k])=>!['assignment','precision','transfer','limitations'].includes(k))];
  return `<details class="listed" ${open?'open':''}><summary>${esc(r.result)}</summary><p><strong>${esc(r.overall)}</strong></p>${details(keys.map(([k,n])=>[n,r[k]]))}${refs([r.ref])}</details>`;
}
function direct(){
  const questions=[
    ['What if only one part of the strategy changes?',['ho-2021','mitsuyasu-hiv','nktr-255'],'Check what was randomized. In the small CD19 pilot, assignment and receipt differ. In the HIV and adjunct trials, both groups received modified T cells. A difference would concern the additional treatment.'],
    ['Can routine care compare products?',['four-center-lbcl','trinetx-lbcl','austria-myeloma','luo-btki'],'Adjustment can address measured differences. It cannot recover unrecorded treatment preferences, timing, selection or later care. Some patients also appear in other trial reports.'],
    ['What else changes the comparison?',unique(A.appraisals.map(x=>x.study)).filter(k=>!['ho-2021','mitsuyasu-hiv','nktr-255','four-center-lbcl','trinetx-lbcl','austria-myeloma','luo-btki'].includes(k)),'A comparison can concern a separate part of a trial or the addition of another treatment. Check the allocation and observation windows.']
  ];
  return head('Clinical evidence','Other direct comparisons','Small randomized studies and observational cohorts can address questions about individual products, added treatments and delayed effects. Their assumptions differ.')+clinicalNav('direct')+
    questions.filter(([,items])=>items.length).map(([title,items,note])=>`<section class="section"><h2>${esc(title)}</h2><p>${esc(note)}</p>
    ${items.map(k=>{
      const trial=studies.get(k);
      return `<article class="contrast"><span class="kicker">${esc(trial.disease)}</span><h3>${link('study/'+k,trial.name,'itemTitle')}</h3>
      <div class="halves"><div><p class="small">${esc(trial.design)}</p><p>${esc(trial.summary)}</p>${refs(trial.refs)}${link('study/'+k,'Inspect individual results →')}</div>
      <div>${A.appraisals.filter(x=>x.study===k).map(x=>directResult(x)).join('')}</div></div></article>`;
    }).join('')}</section>`).join('')+tip('Limits of these assessments','These notes cover specific results. They are preliminary assessments of bias and cannot establish product superiority. Use the study profiles for the full set of outcomes and their denominators.');
}
function earlyEvents(){
  const contrasts=[
    ['karmma-3','C16','First 9 months','Death from any cause'],
    ['cartitude-4','C18','First 8 weeks','Progression or death'],
    ['cartitude-4','C120','First 10 months','Death from any cause']
  ];
  return contrasts.map(([sid,ref,time,event])=>{
    const s=studies.get(sid);
    const groups=s.outcomes.filter(x=>x.ref===ref&&x.origin==='Randomization'&&x.time===time&&x.N&&/^(Deaths (within|in the)|Progression or death within)/.test(x.measure));
    return [s.name,time,event,...groups.map(x=>`${x.n} of ${x.N}`)];
  });
}
const earlyColumns=['Trial','From assignment','Event','CAR-T strategy','Control'];
const earlyCaution='These windows start at randomization. They include people who died or progressed before infusion. The two CARTITUDE-4 rows can include the same people. Counts of deaths from all causes cannot tell us which deaths a product caused.';
function synthesis(q){
  return head('Synthesis without pooling','Seven randomized comparisons','What changed when a patient was assigned to a treatment strategy? Read survival separately from disease control. Open each result to see how the study counted events and handled later treatment.')+refNav('synthesis')+
  `<div class="reading long"><p>In early relapsed or refractory large B-cell lymphoma, ZUMA-7 and TRANSFORM showed longer event-free survival under their trial definitions. BELINDA did not show superiority. The trials differed in who could enroll, treatment while waiting, crossover and when disease that had not improved counted as an event. ${link('lab/7','Compare their clocks →')}</p>
  ${refs(['C8','C12','C4'])}<p>In myeloma, both KarMMa-3 and CARTITUDE-4 favored the cell strategy for progression-free survival. Survival after assignment raises separate questions about early deaths, subsequent treatment and time weighting. Gastric cancer and transplant-ineligible lymphoma each have their own comparison here.</p>${refs(['C14','C15','C18','C19','C33','C51'])}
  ${table('Early events by randomized group',earlyColumns,earlyEvents())}<p>${earlyCaution}</p><p>In CARTITUDE-4 all 22 early events in the cilta-cel group occurred before infusion. The primary test assigned zero weight to events in the first eight weeks. An unweighted analysis also favored the cell strategy over longer follow-up.</p>${refs(['C16','C18','C120'])}
  ${tip('How to read these numbers','A hazard ratio (HR) below 1 indicates a lower estimated event rate over time for the cell strategy. The 95% confidence interval describes uncertainty under the analysis assumptions. It does not show the percentage who benefited. A switching adjustment estimates a hypothetical comparison.')}
  <p class="small">These are selected results. The support statements are preliminary judgments from the evidence reviewed. Formal risk-of-bias assessments and GRADE certainty ratings remain incomplete. Comparing the sizes of ratios across trials cannot rank products.</p></div>`+
  filters(field('trial','Trial',unique(A.contrasts.map(r=>r.study)).map(id=>[id,studies.get(id).name]),q.trial,'All trials')+
    field('result','Outcome',Object.entries(resultTitles),q.result,'All outcomes'));
}
function synthesisList(q){
  const rows=A.contrasts.filter(r=>(!q.trial||r.study===q.trial)&&(!q.result||r.result===q.result));
  if(!rows.length)return noHits('synthesis');
  return table('Reported estimates · separate populations and analyses',['Trial','Outcome','HR (95% CI)','Analysis','Report'],rows.map(r=>[link('study/'+r.study,studies.get(r.study).name,'itemTitle'),esc(r.result),`${r.hr} (${r.low}–${r.high})`,esc(r.estimate),sourceLink(r.ref)]),true)+
    rows.map(r=>{
      const s=studies.get(r.study),v=A.appraisal.find(a=>a.study===r.study&&a.result===r.result);
      const u=(A.updates||[]).find(a=>a.ref===r.ref);
      const checked=A.comparison_checks.find(a=>a.study===r.study&&a.result===r.result);
      return `<section class="contrast"><div class="kicker">${esc(s.name)} · ${esc(s.disease)}</div><h3>${resultTitles[r.result]} ${sourceLink(r.ref)}${r.ref==='C10'?sourceLink('D5')+sourceLink('D6'):r.ref==='C8'?sourceLink('C9')+sourceLink('D7'):''}</h3>
      <div class="halves"><div><p><b>HR ${r.hr}</b> (95% CI ${r.low}–${r.high}) · ${esc(r.estimate)}</p><div class="small">${esc(s.population)}</div><p class="small">${esc(s.intervention)} versus ${esc(s.comparator)}</p>${link('study/'+s.id,'Full study profile →')}</div>
      <div><p><strong>${esc(r.confidence)}.</strong> ${esc(r.reason)}</p><p>${esc(v.overall)}</p></div></div>
      <details class="long"><summary>Evidence assessment and source locations</summary>${details(appKeys.map(([k,n])=>[n,v[k]]))}${u?updateLine(u):''}</details>
      <details class="long"><summary>Check against a second extraction</summary><p>${esc(checked.resolution)}</p><p class="small">A separate AI reviewer extracted this estimate and interval before comparing tables. The two assessments of certainty are preliminary.</p>${details([['Analysis',checked.analysis],['Assigned population',checked.assignment],['Missing data',checked.missingness],['Measurement',checked.ascertainment],['Reporting',checked.reporting],['Potential interests',checked.conflicts],['Reviewer’s judgment',checked.certainty+' · '+checked.reason],['Location',checked.locator]])}${external(checked.source,'Open the report')}</details></section>`;
    }).join('');
}
const routeNames={A:'Technology',B:'Clinical evidence','A+B':'Both tracks',context:'Context only',exclude:'Exclude',awaiting:'Awaiting information'};
const statusNames={'registry audit':'Registration checked',used:'Evidence in use',context:'Background or context',mapped:'Preliminary map only',retrieve:'Retrieval queue',pending:'Information pending','full-text exclusion':'Excluded at full text','initial exclusion':'Initial exclusion','notice hold':'Notice requires review',unreviewed:'No decision'};
const sourceLabels={pubmed:'PubMed',epmc:'Europe PMC',ctgov:'ClinicalTrials.gov',euctr:'EU Clinical Trials Register',theses:'OpenAlex dissertations',references:'Backward references',citations:'Forward citations'};
function findings(q){
  const groups=unique(A.findings.map(x=>x.group));
  return head('Interim systematic review','What the reports show','Start with a question. Each reading connects a finding to the people or cells studied, a limitation and a way to examine the evidence.')+refNav('findings')+
    `<p class="small long">For comparative effects and confidence intervals, see ${link('synthesis','the randomized results')}. For eligibility, full-text gaps and the search date, see ${link('review','the review methods')}.</p>`+
    filters(field('group','Question area',groups,q.group,'All areas')+findField(q.q,'Search findings','Toxicity, transplant, delivery…'));
}
function findingsList(q){
  const hits=A.findings.filter(x=>(!q.group||x.group===q.group)&&(!q.q||matches([x.title,x.text,x.meaning,x.refs,x.group].join(' '),q.q)));
  if(!hits.length)return noHits('findings');
  return `<div class="spread"><strong>${hits.length} readings</strong></div>`+unique(hits.map(x=>x.group)).map(group=>
     `<section class="section"><h2>${esc(group)}</h2><div class="halves">${hits.filter(x=>x.group===group).map(x=>
        `<article class="card"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${tip('What this means',x.meaning)}${refs(x.refs)}<div class="actions">${x.links.map(([path,label])=>link(path,label+' →')).join('')}</div></article>`).join('')}</div></section>`).join('');
}
function review(){
  const f=A.flow;
  const rail=[[f.hits,'Search occurrences'],[f.identifiers,'Unique identifiers'],[f.indexed_report_keys,'Indexed report keys'],[f.report_keys,'Keys after other searches']];
  const routes=Object.keys(f.status);
  return head('Methods · 29 December 2026','How the review works','We ask two questions. What forms of CAR-T therapy have researchers described or tested? What happens to people referred for or treated with them? The two evidence sets overlap.')+refNav('review')+
    `<section class="layout long"><div><h2>Screening is in progress</h2>
    <p class="lead">${count(f.status.unreviewed)} of ${count(f.report_keys)} report keys have no eligibility decision. This is an interim systematic review. The selection still favors familiar trials and designs with available reports.</p>
    <p>We searched without a disease, age, language or positive-result restriction. Track A describes identifiable technologies, including experimental models. Track B follows clinical populations. One paper can inform both. An early signal can justify further review without establishing clinical benefit.</p>
    <p>The local protocol was written after exploratory reading and before formal selection. It is unregistered. AI reviewers screened records in separate passes. They assessed titles and available abstracts in a clinical subset and routed additional titles separately. No independent human review or complete double extraction has taken place.</p></div>
    <aside><div class="panel"><div class="kicker">Inspect the evidence</div>${listline('lab/12','01','Audit a claim')}${listline('audit','02','Read screening decisions')}${listline('synthesis','03','Check randomized results')}${listline('downloads','04','Download protocol, searches and tables')}</div></aside></section>
    <section class="section">${heading('From a search to a report',link('audit','Open screening log →'))}
    <div class="rail">${rail.map(([n,title])=>`<div><span class="number">${count(n)}</span><span class="small">${title}</span></div>`).join('')}</div>
    <p>${count(f.repeated_occurrences)} occurrences repeated an identifier. We provisionally linked ${count(f.doi_index_pairs)} preprint and journal index pairs by a unique DOI and added ${f.additional_report_keys} other report keys. A key can represent an article, a regulatory document, a registration or an unresolved citation. It does not identify a unique study.</p>
    ${table('Current disposition of report keys',['Disposition','Indexed','Additional','Combined'],[
      ...routes.map(r=>[link('audit?status='+encodeURIComponent(r),statusNames[r]||r),count(f.by_origin.indexed[r]),count(f.by_origin.additional[r]),count(f.status[r])]),
      ['All keys',count(f.indexed_report_keys),count(f.additional_report_keys),count(f.report_keys)]])}
    <p>Evidence in use includes ${f.use.A} keys for technology alone, ${f.use.B} for clinical evidence alone and ${f.use['A+B']} for both. These are evidence sources used to date, including abstracts. They are not final full-text inclusions. A related paper can describe a different subgroup, time point or outcome in the same trial.</p></section>
    <section class="section">${heading('What has been checked')}
    <div class="halves"><div><h3>Two passes on a priority subset</h3><p>The first ${f.priority_groups['Initial priority sample']} records covered ELIANA, three large B-cell lymphoma trials and randomized reports. An enriched index supplied ${f.priority_groups['Enriched trial search']} further trial candidates. The next screen added ${count(f.priority_groups['Additional clinical studies']||0)} indexed clinical, comparative or multicenter reports. Two separate AI passes agreed on ${count(f.priority_agree)} of ${count(f.priority)} initial routes. The review log keeps both explanations and the resolution for each disagreement. Some records had only a title.</p>
    <p>${f.independent_checks} separate source checks covered selected results, evidence locations and patient groups. ${f.expanded?`Another ${f.expanded} records underwent further assessment. The preliminary map keeps these separate from fully extracted results.`:''}</p>
    ${link('audit?paired=yes','See paired records →')}</div>
    <div><h3>Where the conclusions stop</h3><p>Search coverage differs across languages, meeting archives, patent systems, commercial indexes and national trial registries. Missing papers, unpublished findings or later corrections could change conclusions. Keyword signals and registration alone never establish eligibility.</p>
    <p>We describe comparisons separately. Differences in disease, prior therapy, time origin and crossover prevent a straightforward pooled estimate. Result-level judgments are preliminary. Formal risk-of-bias tools and certainty grading are unfinished.</p>${link('synthesis','Read outcome appraisals →')}</div></div>
    <p class="long">A separate title screen covers ${count(f.title_screen.pairs)} other records. It prioritizes follow-up and leaves eligibility open. We recovered ${f.recovered} references that arrived without titles. ${link('titles','Compare the title routes →')}</p>
    <details class="long"><summary>What the searches returned</summary>
    ${table('Identifiers by platform · overlapping sets',['Source','Distinct identifiers'],Object.entries(f.platform_unique).map(([name,n])=>[esc(sourceLabels[name]||name),count(n)]))}
    ${A.searches.map(s=>`<details class="listed"><summary>${esc(s.id)} · ${count(s.exported)} retrieved</summary><p class="small">${esc(s.date)} · ${count(s.reported)} reported · ${count(s.distinct_in_block)} distinct</p><p class="mono">${esc(s.query)}</p><p class="fine">${esc(s.endpoint)}</p></details>`).join('')}</details>
    <details class="listed"><summary>Second search and record checks</summary><p>We repeated all ${A.refresh.length} search blocks on the same UTC date. Two Europe PMC blocks returned repeated identifiers on the first pass. One block also recovered a record already present in other queries. The combined set of identifiers was unchanged. See refresh.csv for the comparison.</p><p>The subset of ${A.registryReview.length} registration checks includes planned studies, withdrawn trials and ambiguous registry entries. ${link('registry?checked=all','Inspect the checked records →')}</p></details>
    <details class="listed"><summary>Coverage and access limits</summary>${A.access.map(x=>`<p class="small"><strong>${esc(x.source)}</strong> · ${esc(x.status)} ${esc(x.examples)}</p>`).join('')}</details>
    <details class="listed"><summary>Exclusions after full-text review</summary>${A.exclusions.map(x=>`<p>${external(x.url,'PMID '+x.pmid)} · <b>${esc(x.reason)}</b>. ${esc(x.scope)}</p><p class="fine">${esc(x.locator)}</p>`).join('')}</details>
    <p>${link('downloads','Download the review archive →')} for the protocol, amendments, source terms, exact searches, rationale and complete identifier lists.</p></section>`;
}
const pri=new Map(A.priority.map(r=>[r.record,r]));
const auditByKey=new Map(A.audit.map(r=>[r.key,r]));
const extraByKey=new Map((A.expanded||[]).map(r=>[r.report,r]));
const auditsForSource=id=>auditByKey.get(srcMap.get(id)?.report);
const statusOpts=Object.keys(A.flow.status).map(k=>[k,statusNames[k]||k]);
const titleRoutes=Object.entries(A.flow.title_screen.codebook);
const routedKeys=Object.keys(A.titleCodes);
function titleSummary(k){
  const codes=A.titleCodes[k];
  if(!codes)return '';
  const labels=A.flow.title_screen.codebook;
  return `<p class="small"><b>Title triage</b> · ${codes[0]} and ${codes[1]} → ${esc(labels[codes[2]])}. ${link('titles?q='+encodeURIComponent(k),'Inspect routes')}</p>`;
}
function titles(q){
  const f=A.flow,t=f.title_screen;
  return head('Search methods','What did the title suggest?','Two AI passes read the same title separately. The first pass and second pass appear side by side. A title can move a report up the reading list. It cannot establish treatment, outcomes or final eligibility.')+refNav('titles')+
    `<p class="long">Of ${count(t.pairs)} records, the two passes chose the same route for ${count(t.agreed)}. Either pass can flag a possible primary study. Other differences stay open for review. Trial titles included available intervention names. The frozen queues are a way to divide the work, not a classification of the evidence.</p>`+
    table('Initial routes by title queue',['Queue',...titleRoutes.map(([k])=>k),'Disagreements'],Object.entries(t.queues).map(([name,r])=>[esc(readable(name)),...titleRoutes.map(([k])=>count(r[k]||0)),count(r.split||0)]).concat([['Total',...titleRoutes.map(([k])=>count(t.routes[k])),count(t.pairs-t.agreed)]]))+
    `<p class="small">${titleRoutes.map(([k,label])=>`<b>${k}</b> · ${esc(label)}`).join(' &nbsp; ')}</p>
    <p class="small long">This table excludes ${count(f.priority)} records in the ${link('audit?paired=yes','paired clinical screen')} and ${count(f.recovered)} ${link('audit?paired=recovered','recovered citations')}. ${f.index_unrouted?count(f.index_unrouted)+' more keys await both title passes.':'Every indexed key belongs to one of the three sets.'} The linked status can change as further evidence is read. Consult the original document for its title and text.</p>`+
    filters(findField(q.q,'Report ID','PMID, NCT number or key')+
      field('vote','Route after both passes',titleRoutes,q.vote,'All routes')+
      field('match','Agreement',[['same','Same route'],['split','Different routes']],q.match,'Either')+
      field('status','Current disposition',statusOpts,q.status,'All records'));
}
function titleList(q){
  const term=q.q?.trim().toLowerCase();
  const rows=routedKeys.filter(k=>{
    const c=A.titleCodes[k];
    return (!q.vote||c[2]===q.vote)&&(!q.match||(q.match==='same')===(c[0]===c[1]))&&(!q.status||q.status===(auditByKey.get(k)?.status||'unreviewed'))&&
      (!term||[k,...(A.overlap[k]||[])].some(id=>id.toLowerCase().includes(term)));
  });
  return pageSlice(rows,arr=>table('Title routing and subsequent assessment',['Source key','First','Second','Title route','Current status'],arr.map(k=>{
    const x=auditByKey.get(k), mixed=A.titleCodes[k],status=x?.status||'unreviewed';
    return [external(x?.url||unresolvedAddress(k),k),mixed[0],mixed[1],esc(A.flow.title_screen.codebook[mixed[2]]),link('audit?status='+encodeURIComponent(status)+'&q='+encodeURIComponent(k),statusNames[status])];
  }),true),'title records',20);
}
function audit(q){
  return head('Selection log','Follow a report','Find a record by source ID, PMID or study. Compare the two initial passes where available, then check which study, product or source note uses the result.')+refNav('audit')+
  `<p class="small long">The default list shows records with a documented status. Select “No decision” to inspect the remaining keys. All identifiers and occurrence links are in the archive. A report may contribute background even when excluded from a therapy analysis.</p>`+
  filters(findField(q.q,'Source, report or term','C4, 29385370, BELINDA…')+
    field('status','Disposition',statusOpts,q.status,'All with a status')+
    field('paired','Initial decisions',[['yes','Two reviews'],['no','Without paired screen'],['disagree','Initial disagreement'],['recovered','Recovered citations']],q.paired,'Any review')+
    field('track','Evidence used for',Object.entries(routeNames).slice(0,3),q.track,'All tracks'));
}
function unresolvedAddress(id){
  const [k,n]=id.split(':');
  return ({NCT:`https://clinicaltrials.gov/study/${n}`,MED:`https://pubmed.ncbi.nlm.nih.gov/${n}/`,OA:`https://openalex.org/${n}`,PMC:`https://pmc.ncbi.nlm.nih.gov/articles/${n}/`,EUCTR:`https://www.clinicaltrialsregister.eu/ctr-search/search?query=${n}`,UNRESOLVED:''})[k]??`https://europepmc.org/article/${k}/${n}`;
}
function auditRecord(x){
  const p=pri.get(x.key), extra=extraByKey.get(x.key), recovered=A.recovery.find(r=>r.report===x.key);
  const checks=A.checks.filter(c=>c.pmid?'MED:'+c.pmid===x.key:c.url===x.url);
  const witness=(A.updates||[]).filter(u=>u.ref==='PMID '+x.key.slice(4)||x.refs.includes(u.ref));
  const split=(A.overlap[x.key]||[]).join(' / ');
  return `<li><div class="citehead"><strong>${x.url?external(x.url,x.key):esc(x.key)}</strong><span class="tag ${x.status==='used'?'':'cool'}">${esc(statusNames[x.status]||x.status)}</span></div>
    <p class="fine">${esc(readable(x.origin))}${split?' · '+esc(split):''}${x.tracks?' · Used for '+esc(routeNames[x.tracks]):''}</p>
    ${x.refs.length?`<h3>${esc(srcMap.get(x.refs[0]).title)}</h3>`:''}
    ${titleSummary(x.key)}
    ${recovered?`<p class="small">Recovered title · ${esc(recovered.description)}. The identifier preserves the original search record. ${esc(recovered.locator)}</p>`:''}
    <p>${esc(x.basis)}</p>${refs(x.refs)}${x.notices?`<p class="small"><b>Article links</b> · ${esc(x.notices)}</p>`:''}
    ${p?`<details><summary>Two initial decisions · ${p.reviewer1===p.reviewer2?'agreement':'reconciled disagreement'}</summary><p>${esc(p.stage)}</p>${details([['First · '+p.reviewer1,p.reason1],['Second · '+p.reviewer2,p.reason2],['Reconciled · '+p.reconciled,p.decision_basis]])}</details>`:''}
    ${trialNotes.has(x.key.slice(4))?registryNote(trialNotes.get(x.key.slice(4))):''}
    ${extra?`<details><summary>Additional assessment</summary>${extraLine(extra)}</details>`:''}
    ${checks.map(r=>`<details><summary>Separate source check · ${esc(r.study)}</summary><p>${esc(r.findings)}</p><p class="small">${esc(r.basis)} · ${esc(r.locator)}</p></details>`).join('')}
    ${witness.length?`<details><summary>Later source checks</summary>${witness.map(updateLine).join('')}</details>`:''}
    ${x.studies.length||x.variants.length?`<div class="actions">${x.studies.map(id=>link('study/'+id,studies.get(id).name)).join('')}${x.variants.map(id=>link('variant/'+id,variants.get(id).name)).join('')}</div>`:''}</li>`;
}
function auditList(q){
  if(q.status==='unreviewed'){
    const list=q.track||q.paired&&q.paired!=='no'?[]:A.backlog.filter(x=>!q.q||matches([x,...(A.overlap[x]||[])].join(' '),q.q));
    return pageSlice(list,arr=>`<ul class="boxlist">${arr.map(k=>`<li>${unresolvedAddress(k)?external(unresolvedAddress(k),k):esc(k)} · No decision${titleSummary(k)}</li>`).join('')}</ul>`,'unreviewed keys',24);
  }
  let rows=A.audit.filter(x=>{
    const p=pri.get(x.key), extra=extraByKey.get(x.key), recovered=A.recovery.find(r=>r.report===x.key);
    return (!q.status||x.status===q.status)&&(!q.paired||(q.paired==='recovered'?recovered:q.paired==='disagree'?p&&p.reviewer1!==p.reviewer2:(q.paired==='yes')===!!p))&&(!q.track||q.track===x.tracks)&&
      (!q.q||matches([x.key,x.refs,x.basis,x.studies,x.variants,x.refs.map(r=>srcMap.get(r).title),x.notices,recovered?.description,p?.study1,p?.study2,extra?.study,A.overlap[x.key]].flat().join(' '),q.q));
  });
  if(q.q)rows=exactFirst(rows,q.q,x=>[x.key,...x.refs,x.key.split(':')[1]]);
  return pageSlice(rows,arr=>`<ul class="boxlist">${arr.map(auditRecord).join('')}</ul>`,'report keys',10);
}
function exactFirst(rows,term,fields){
  const key=norm(term),pts=x=>fields(x).some(s=>norm(s)===key)?1:0;
  return [...rows].sort((a,b)=>pts(b)-pts(a));
}
function technologyChecks(id){
  const rows=A.technology_audit.filter(x=>x.variant===id);
  if(!rows.length)return tip('Review status','This supplementary profile still awaits a separate check. Each extracted feature identifies its source.');
  return `<details class="listed long"><summary>Independent source checks</summary>
   <p class="small">A second AI reviewer checked the following observations. The scope of each check is limited to the cited passage.</p>
   ${rows.map(r=>`<div class="listed"><span class="kicker">Dimension ${pad(r.axis)}</span> ${sourceLink(r.ref)}<p>${esc(r.verified)}</p><p class="small">${esc(r.locator)}</p>${r.issue?`<p class="small">${esc(r.issue)}</p>`:''}</div>`).join('')}</details>`;
}
const sourceTypes={T:'Technology',C:'Clinical literature',R:'Regulatory material',G:'Background reading',S:'Clinical supplements',D:'Related reports and notices'};
function sources(q){
  return head('Reference library','Sources and locators','Select an ID to see where to look in a report and what the review took from it. One article can have multiple locators for different questions.')+refNav('sources')+
   `<p class="small long">${A.flow.source_locators} citations point to ${A.flow.unique_cited} distinct report keys. The screening log also covers extra registrations, reports and exclusions.</p>`+
   filters(findField(q.q,'Title, author, PMID or ID','ELIANA, C8, FDA…')+field('family','Collection',Object.entries(sourceTypes),q.family,'All collections')+
     field('track','Use in review',Object.entries(routeNames).slice(0,4),q.track,'Any purpose')+field('year','Source year',alpha(A.sources.map(s=>String(s.year))).reverse(),q.year,'All years'));
}
function sourceList(q){
  let rows=A.sources.filter(s=>(!q.family||s.id[0]===q.family)&&(!q.track||s.eligibility===q.track)&&(!q.year||String(s.year)===q.year)&&(!q.q||matches(Object.values(s).join(' '),q.q)));
  if(q.q)rows=exactFirst(rows,q.q,s=>[s.id,s.pmid,s.report]);
  return pageSlice(rows,arr=>`<ul class="boxlist">${arr.map(s=>`<li><div class="citehead">${sourceLink(s.id)}<span class="small">${esc(s.kind)}</span></div>
  <h3>${esc(s.title)}</h3><p class="small">${esc(s.author)} · ${esc(s.year)}${s.pmid?' · PMID '+esc(s.pmid):''}</p><p>${esc(s.locator)}</p>
  <div class="row">${external(s.url,'Visit source')}${link('audit?q='+s.report,'Selection record')}</div></li>`).join('')}</ul>`,'citations');
}
function openDialog(html,focus){
  inside.innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $(focus||'#close',modal).focus({preventScroll:true});
}
function showRef(id){
  const s=srcMap.get(id);
  if(!s)return;
  const a=auditsForSource(id);
  const notes=A.updates.filter(x=>a.refs.includes(x.ref)||x.ref==='PMID '+s.pmid);
  const places=[...a.studies.map(k=>['study/'+k,studies.get(k).name]),...a.variants.map(k=>['variant/'+k,variants.get(k).name])];
  openDialog(`<div class="kicker">${esc(s.id)} · ${esc(routeNames[s.eligibility])}</div><h2 id="modalHeading">${esc(s.title)}</h2>
    <p class="small">${esc(s.author)} · ${esc(s.year)} · ${esc(s.kind)}${s.pmid?' · PMID '+esc(s.pmid):''}</p>
    <div class="wash"><strong>Where to look</strong><p>${esc(s.locator)}</p></div><p>${esc(s.reason)}</p>
    ${a.notices?`<p class="small"><b>Indexed article links</b> · ${esc(a.notices)}</p>`:''}
    <p>${external(s.url,'Open original source')}</p>
    ${notes.map(updateLine).join('')}
    ${places.length?`<details class="listed"><summary>Linked study and technology profiles</summary>${places.map(([p,n])=>listline(p,'·',n)).join('')}</details>`:''}
    <p>${link('audit?q='+s.report,'Screening record →')}</p><div class="fine">Checked 29 December 2026 · The original publisher’s access conditions apply.</div>`);
}
function glossary(q){
  return head('Quick reference','Terms in plain language','Follow the chapter link for an example. Use the search above the list to find a term or abbreviation.')+
    filters(findField(q.q,'Term or definition','CRS, progression, antigen…'));
}
function glossaryList(q){
  const rows=A.glossary.filter(g=>!q.q||matches(g.term+' '+g.meaning,q.q)).sort((a,b)=>a.term.localeCompare(b.term,'en'));
  return pageSlice(rows,arr=>`<div class="halves">${arr.map(g=>`<article class="card"><h3>${esc(g.term)}</h3><p>${esc(g.meaning)}</p>${link('chapter/'+g.chapter,'Chapter '+pad(g.chapter)+' →')}</article>`).join('')}</div>`,'definitions',20);
}
function downloads(){
  const panels=[['guide','PDF','Illustrated guide','A patient path, illustrated chapters, cases, answer keys and an evidence digest. The PDF sits beside the reader in the atlas folder.'],
  ['evidence','ZIP','Review archive','Protocol, amendments, reproducible searches, screening log, evidence tables, bias judgments and data dictionary.'],
  ['examples','ZIP','Analysis exercises','Six examples in Python, R, Rust and Python + Rust with input tables, source locations and answers.']];
  return head('Offline resources','Guide, data and code','The reader contains both archives. After saving the guide, you can take the whole course offline. Source websites still require a connection.')+refNav('downloads')+
    `<div class="thirds long">${panels.map(([id,type,name,info])=>`<article class="card"><div class="kicker">${type}${id==='guide'?'':' · '+(A.downloads[id].size/1048576).toFixed(2)+' MB'}</div><h3>${name}</h3><p>${info}</p><div class="cardend">${id==='guide'?`<a class="action" href="${A.guide}">Open guide ↗</a>`:`<a class="action" data-download="${id}" download href="${A.downloads[id].file}">Download ZIP ↓</a>`}</div></article>`).join('')}</div>
    <section class="section layout"><div><h2>Work with the data</h2>
    <p>Start with the README in either ZIP. The review archive contains original summaries and factual identifiers. Individual trial datasets and restricted texts are excluded. The simulated examples are marked throughout.</p>
    <p>Extract the examples ZIP. Python 3.10+ and base R work directly. For Rust and Python + Rust, use the setup in the README first. Each program reads the included tables.</p>
    <example-code><a class="action" data-download="examples" download href="${A.downloads.examples.file}">Download code and inputs ↓</a></example-code>
    <p class="small">Each ZIP contains SHA256SUMS.txt to verify its contents. The guide and this reader reflect the interim review on 29 December 2026.</p></div>
    <aside class="stack">${Object.entries(A.downloads).map(([k,r])=>`<div class="panel"><div class="kicker">SHA-256 · ${esc(k)}</div><p class="mono small">${esc(r.hash)}</p></div>`).join('')}</aside></section>`;
}
function saveBundle(k){
  const archive=A.downloads[k];
  const bin=atob($('#'+k).textContent.trim()), bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const blob=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
  const a=document.createElement('a');
  a.href=blob;a.download=archive.file.split('/').pop();document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(blob),60000);
}
let directory;
function searchIndex(){
  if(directory)return directory;
  directory=[];
  const add=(path,group,label,content)=>directory.push({path,group,label,name:norm(label),text:norm([group,label,content].join(' '))});
  for(const [k,v] of Object.entries(pages))add(k,'Section',v,k==='downloads'?'Exercises Python R Rust PyO3 Cargo Python + Rust':'');
  for(const s of A.chapters)add('chapter/'+s.id,'Chapter '+pad(s.id),s.title,[s.text,s.lead,s.more,s.detail,s.limit].join(' '));
  for(const s of A.cases)add('case/'+s.part,'Case '+numerals[s.part],s.title,s.story);
  for(const [i,s] of labData.entries())add('lab/'+(i+1),'Lab '+pad(i+1),s[0],s[1]);
  for(const x of A.findings)add('findings?q='+encodeURIComponent(x.title),'Finding',x.title,[x.group,x.text,x.meaning].join(' '));
  for(const s of A.pending)add('planned/'+s.id,'Awaiting results',s.name,[s.registry,s.disease,s.intervention,s.comparator].join(' '));
  for(const s of A.studies)add('study/'+s.id,'Study',s.name,[s.registry,s.id,s.summary,s.disease,s.intervention,...s.outcomes.map(o=>o.measure)].join(' '));
  for(const s of A.variants)add('variant/'+s.id,'Technology',s.name,[s.id,s.origin,s.indication,s.stage,s.target,s.aliases,s.features.map(f=>f.term)].join(' '));
  for(const s of A.axes)add('dimension/'+s.id,'Dimension',s.title,s.summary);
  for(const g of A.glossary)add('glossary?q='+encodeURIComponent(g.term),'Definition',g.term,g.meaning);
  for(const s of A.sources)add('sources?q='+s.id,'Source',s.id+' · '+s.title,[s.author,s.pmid,s.kind].join(' '));
  for(const d of A.decisions)add('decisions?q='+d.ref,'Decision',d.brand+' · '+d.stage+' · '+d.country,[d.first,d.generic,d.body].join(' '));
  return directory;
}
function answerSearch(query){
  const el=$('#answers'), label=norm(query),tokens=label.split(/\s+/);
  if(!label){
    el.innerHTML=`<p class="small">Try a term or identifier</p>${[['study/eliana','Trial','ELIANA'],['lab/4','Lab','Multiple targets'],['technology?axis=11','Design','Expression'],['glossary?q=survival','Glossary','Survival terms'],['review','Review','Screening methods']].map(x=>listline(...x)).join('')}`;
    return;
  }
  const rows=searchIndex().filter(r=>tokens.every(t=>r.text.includes(t)));
  const score=r=>r.name===label?4:r.name.startsWith(label+' ')?3:r.name.includes(label)?2:r.text.includes(label)?1:0;
  rows.sort((a,b)=>score(b)-score(a));
  const items=rows.slice(0,24).map(r=>listline(r.path,r.group,r.label)).join('');
  el.innerHTML=`<p role="status" class="small">${rows.length>24?'Showing 24 of ':''}${rows.length} matches</p>${items}${listline('registry?q='+encodeURIComponent(query),'Lookup','Search trial registrations')}${listline('audit?q='+encodeURIComponent(query),'Lookup','Search screening records')}${listline('titles?q='+encodeURIComponent(query),'Lookup','Search title triage by ID')}`;
}
function searchDialog(){
  openDialog(`<h2 id="modalHeading">Search the atlas</h2><label class="field">Term, abbreviation or ID<input type="search" id="lookup" placeholder="Trial, product, mechanism, PMID…" autocomplete="off"></label><div id="answers"></div>`,'#lookup');
  answerSearch('');
}
function missing(){return head('Navigation','Page unavailable','This address does not match a page in this edition.')+button('home','Return home')}
function renderResults(q){
  const el=$('[data-results]',main);
  if(!el)return;
  const {page,id}=state();
  const handler={coverage:coverageTable,technology:techList,studies:studyList,study:q=>observations(studies.get(id),q),registry:registryList,compare:compared,decisions:decisionList,glossary:glossaryList,audit:auditList,findings:findingsList,titles:titleList,sources:sourceList,synthesis:synthesisList,lab:techList}[page];
  el.innerHTML=handler(q);
  $('#live').textContent=$('.spread strong',el)?.textContent||$('.empty',el)?.textContent||'Results updated';
}
function route(){
  const {page,id,q}=state();
  if(modal.open)modal.close();
  const view={home,course,chapter:()=>chapter(A.chapters[Number(id)-1]),case:()=>casePage(A.cases[Number(id)-1]),
    technology:tech,coverage,lineage,dimensions,dimension:()=>dimension(A.axes[Number(id)-1]),variant:()=>variant(variants.get(id)),compare,
    studies:studyBrowser,diseases,direct,planned,study:()=>study(studies.get(id),q),registry,decisions,synthesis,review,findings,audit,titles,sources,downloads,glossary,
    labs:labList,lab:()=>lab(Number(id),q)};
  main.innerHTML=Object.hasOwn(view,page)?view[page](q):missing();
  renderResults(q);
  const section={chapter:'course',case:'course',dimension:'technology',dimensions:'technology',compare:'technology',variant:'technology',
    coverage:'technology',lineage:'technology',study:'studies',planned:'studies',direct:'studies',diseases:'studies',decisions:'studies',registry:'studies',lab:'labs',audit:'review',titles:'review',findings:'review',synthesis:'review',sources:'review'}[page]||page;
  for(const a of $$('.mast nav a')){
    if(a.getAttribute('href')==='#'+section)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=($('h1',main)?.textContent||'CAR-T therapy')+' · CAR-T Atlas';
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function changeFilters(form){
  const {page,id}=state();
  const q=Object.fromEntries(new FormData(form));
  history.replaceState(null,'',url(current(page,id),q));
  renderResults(q);
}
function chooseAnswer(el){
  const group=el.closest('[data-choice]'),{page,id}=state();
  const question=(page==='case'?A.cases:A.chapters)[Number(id)-1].quiz[Number(group.dataset.choice)];
  const ok=+el.dataset.answer===question.correct;
  for(const b of $$('[data-answer]',group)){
    b.setAttribute('aria-pressed',String(b===el));b.classList.toggle('correct',ok&&b===el);
  }
  $('.feedback',group).innerHTML=`<span class="${ok?'good':'again'}">${ok?'Correct.':'Look again.'}</span> ${esc(question.why)}`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('a,button');
  if(!b)return;
  if(b.matches('.skip')){e.preventDefault();main.focus();return}
  if(b.matches('.mapCell')){showCoverage(b);return}
  if(b.dataset.ref){showRef(b.dataset.ref);return}
  if(b.hasAttribute('data-open-search')){searchDialog();return}
  if(b.id==='close'){modal.close();return}
  if(b.dataset.download){e.preventDefault();saveBundle(b.dataset.download);return}
  if(b.dataset.answer!=null){chooseAnswer(b);return}
  if(b.dataset.labKey){changeLab(b);return}
  if(b.getAttribute('href')?.startsWith('#')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
    if(modal.open)modal.close();
    if(b.hash===location.hash){e.preventDefault();route()}
  }
});
document.addEventListener('reset',e=>{
  if(!e.target.hasAttribute('data-filters'))return;
  e.preventDefault();
  const {page,id}=state();
  history.replaceState(null,'',url(current(page,id)));
  route();$('form[data-filters] :is(input,select)')?.focus();
});
document.addEventListener('submit',e=>{
  if(e.target.hasAttribute('data-filters')){e.preventDefault();changeFilters(e.target)}
});
document.addEventListener('input',e=>{
  if(e.target.id==='lookup'){answerSearch(e.target.value);return}
  if(e.target.closest('[data-filters]'))changeFilters(e.target.form);
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!modal.open&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('input,select,textarea,button,[contenteditable]')){
    e.preventDefault();searchDialog();
  }
  if(e.key==='Enter'&&e.target.id==='lookup'){e.preventDefault();$('#answers a')?.click()}
});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
});
window.addEventListener('hashchange',route);
route();
