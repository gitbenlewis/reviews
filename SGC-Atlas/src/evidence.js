function registryGroup(identifiers){
  const records=D.registries.filter(r=>identifiers.has(r.id));
  if(!records.length)return '';
  return `<details class="register"><summary>Parent trial records and lead sponsors</summary>
    <p>Status and sponsor belong to each dated registry snapshot. A study-wide status cannot determine whether a particular cohort accepts participants.</p>
    ${records.map(r=>`<p><b>${r.id} · ${esc(r.sponsor)}</b> ${cite(r.sources)}<br>${esc(r.title)}<br><span class="small">${r.posted} · ${r.status.replaceAll('_',' ')}</span></p>`).join('')}</details>`;
}
function studyList(id='ar',other){
  const a=get('studies',id);
  const pair={ar:'her2',her2:'adc',adc:'her2',key:'cap',cap:'key',tip:'fit',fit:'tip',ho:'tip',trk:'adc',acc:'key'};
  const b=get('studies',other&&other!==id?other:pair[id]);
  if(!a||!b)return missing();
  const ids=new Set([a,b].flatMap(r=>r.registry.split(' ')));
  const boundary=ids.has('UMIN000009437') && a.registry===b.registry?
    'Both reports share UMIN000009437. Selection differed by biomarker. The reported groups cannot be added to count unique patients or compared as randomized arms.':
    ids.has('NCT02383927') && a.registry===b.registry?
    'These publications share a registry number. The salivary and squamous populations differ. Keep the high-VAF threshold with the squamous study.':
    [a.id,b.id].includes('fit')?
    'The FIT-001 poster covers multiple tumor types. Its selected benefit table cannot supply an overall salivary response rate.':
    [a.id,b.id].includes('acc')?
    'The randomized comparison is within the ACC study. Its six-month survival estimate and another report’s response fraction have different meanings.':
    'Study populations, selection tests and previous treatment differ. The two columns cannot estimate the relative effect of these treatments.';
  return intro('Clinical evidence','Read two reports together','Compare the question, population and endpoint first. Numbers belong to the report and cutoff shown.')+
    pairedSelect('studies',a.id,b.id,'studies')+
    note('Comparison limit',boundary,[...new Set((a.sources+' '+b.sources).split(' '))].join(' '))+
    compareTable(a,b,[['registry','Study ID'],['design','Design'],['population','Population'],['selection','Selection'],['assessment','Endpoint'],['result','Finding'],['safety','Safety'],['time','Follow-up'],['limit','What to avoid']])+
    registryGroup(ids)+
    [a,b].map(reportGraphic).join('')+
    `<div class="actions">${anchor('actions','Dated US decisions','ghost')}${anchor('glossary','Outcome definitions','ghost')}${anchor('hras','HRAS evidence','ghost')}</div>
    <section class="block">${section('Report index','All study reports')}
      <div class="directory">${D.studies.map(r=>anchor('studies/'+r.id,r.name)).join('')}</div>
    </section>`;
}
function actionList(){
  return intro('Source history','Dated US decisions','Examples of tumor-agnostic regulatory actions. These records are historical summaries. Consult the current official prescribing information for complete indications and safety requirements.')+
    D.actions.map(a=>`<article class="panel"><div class="tag">${a.date} · ${a.jurisdiction} · ${a.type}</div>
      <h2>${esc(a.drug)}</h2>${rows([['Molecular criterion',a.target],['Population',a.population],['Interpretation',a.limit]])}
      <p>Action and label edition ${cite(a.sources)}</p></article>`).join('')+
    note('Development plans','Announcements about future studies are listed separately from FDA actions. See the development record in the HRAS section.','kura sec')+
    anchor('chapter/H07','Read about darlifarnib');
}
function terms(id){
  const selected=get('terms',id);
  if(id&&!selected)return missing();
  return intro('Reference','Glossary','Look up a study endpoint, pathology term or abbreviation. Select a numbered citation to check the underlying source.')+
    `<div class="tabs">${anchor('types','Tumor abbreviations','ghost')}${anchor('studies','Clinical evidence','ghost')}</div>`+
    (selected?note(selected.term,selected.meaning,selected.sources):'')+filterBox('Find a term')+
    `<div id="records" class="words">${D.terms.map(r=>`<article><h3>${esc(r.term)}</h3><p>${esc(r.meaning)} ${cite(r.sources)}</p></article>`).join('')}</div>`;
}
function filterBox(name){
  return `<div class="filter"><input id="filter" type="search" aria-label="${name}" placeholder="${name}"><button data-clear>Clear</button><span class="small" id="resultCount" role="status"></span></div>`;
}
function filterRecords(){
  const needle=clean(document.getElementById('filter').value);
  let countShown=0;
  for(const [i,el] of Array.from(document.getElementById('records').children).entries()){
    const hay=el.textContent+(el.classList.contains('source')?' '+D.sources[i].url:'');
    el.hidden=!clean(hay).includes(needle);
    if(!el.hidden)countShown++;
  }
  document.getElementById('resultCount').textContent=countShown?countShown+' shown':'No matches';
}
const clean=s=>s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');

function mechanism(mode='base',route='hras/mechanism'){
  const blocked=mode==='block';
  const membrane=Array.from({length:28},(_,i)=>{
    const x=11+i*18.4;
    return `<path stroke="#7db29b" stroke-width="2.7" d="M${x-3} 46v12l-2 5m8-17v15m-6 21V70m6 12V67"/>
      <g fill="#338877"><circle cx="${x}" cy="41" r="6"/><circle cx="${x}" cy="87" r="6"/></g>`;
  }).join('');
  function protein(x,name,alt){
    const up=!blocked||alt,cy=up?165:224;
    return `<g transform="translate(${x} ${cy})">
    ${up?`<path d="M-4 -24L-14 -48L-4 -60L-14 -77L-6 -91L-16 -104" fill="none" stroke="${blocked?'#8d4b7c':'#bd582e'}" stroke-width="6" stroke-linejoin="round"/>`:''}
    <path transform="scale(1.12 1)" d="M-50 0Q-53 -32 -21 -32Q-5 -50 20 -33Q54 -30 53 2Q48 36 11 31Q-27 45 -48 17Z" fill="#16675e" stroke="#0c554e" stroke-width="2"/>
    <text y="5" font-weight="700" font-size="14" fill="#fff">${name}</text>
    <text y="59" font-size="15" fill="#254441">${!up?'Reduced attachment':blocked?'Alternative lipid':'Farnesyl group'}</text>
    </g>`;
  }
  return `<section class="panel split"><div>
   <div class="switch">${chip(route+'/base','Usual processing',!blocked)}${chip(route+'/block','Block FTase',blocked)}</div>
   <svg viewBox="0 0 520 309" role="img" aria-label="${blocked?'HRAS membrane association falls. KRAS and NRAS can retain an alternative lipid.':'Farnesyl groups support membrane association of all three RAS isoforms.'}">
    <g text-anchor="middle" font-family="Arial,sans-serif"><text x="260" y="19" font-size="15" fill="#254441">Cell membrane</text>${membrane}${protein(123,'HRAS',false)}${protein(379,'KRAS / NRAS',true)}</g>
   </svg><p class="small">Selected processing steps in cell models ${cite('whyte ras')}</p>
  </div><div aria-live="polite"><div class="tag">Farnesyltransferase (FTase)</div>
   <h2>${blocked?'Two paths after inhibition':'A lipid helps anchor RAS'}</h2>
   <p>${blocked?'In the cited cell systems, HRAS lost efficient lipid attachment. KRAS and NRAS could use geranylgeranyltransferase I to attach another lipid. This is a possible bypass.':'FTase attaches a farnesyl group at the protein’s tail. It is an early step toward membrane localization. Additional processing and targeting signals also matter.'} ${cite('whyte ras')}</p>
   <p>Protein location and GDP/GTP switching are distinct. Enzyme inhibition can affect proteins other than RAS. A drug response cannot be predicted from this diagram. ${cite('cycle rheb')}</p>
   ${anchor('chapter/H05','Explore the mechanism')}</div></section>`;
}
function timeline(){
  return `<section class="sequence">${D.evidence.map(r=>`<article>
    <div class="tag">${esc(r.date)} <span>·</span> ${esc(r.kind)}</div><h3>${esc(r.name)}</h3>
    <p>${esc(r.detail)} ${esc(r.limit)} ${cite(r.sources)}</p>
    ${r.id==='plan'?anchor('chapter/H08','Audit a forecast'):anchor('studies/'+r.id,'Inspect the study')}</article>`).join('')}</section>`;
}
function hras(id='emc',mode){
  const focus=id==='mechanism'?'mechanism':id==='evidence'?'evidence':'reports';
  const body={reports:()=>twoReports(id),mechanism:()=>mechanism(mode),evidence:()=>timeline()};
  return intro('Molecular focus','*HRAS*-mutant salivary gland cancer','A variant can shed light on tumor identity, signaling or trial selection. Each question needs different evidence.')+
    `<div class="tabs">${chip('hras/emc','Two tumors',focus==='reports')}${chip('hras/mechanism','Mechanism',focus==='mechanism')}${chip('hras/evidence','Evidence timeline',focus==='evidence')}</div>`+
    body[focus]()+
    `<div class="actions">${anchor('studies/tip/fit','Tipifarnib and darlifarnib','btn')}${anchor('labs/X10','Read the selected table','ghost')}</div>
    <section class="block">${section('Molecular evidence','*HRAS* in salivary tumors')}${contents(D.chapters.filter(c=>c.id.startsWith('H')))}</section>
    <p class="small">Optional background online &nbsp; <a href="https://gitbenlewis.github.io/reviews/Ras-atlas/" target="_blank" rel="noopener">RAS atlas ↗</a> &nbsp; · &nbsp; <a href="https://gitbenlewis.github.io/reviews/FTI-Atlas/" target="_blank" rel="noopener">Farnesyltransferase inhibitors ↗</a></p>`;
}

function reportGraphic(r){
  if(r.id==='acc'){
    const pfs=D.accOutcomes.filter(x=>x.endpoint==='6-month PFS');
    return `<section class="panel"><div class="tag">Within the randomized study · ACC</div>
     <h2>Progression-free at six months</h2>${bars(pfs.map(x=>[x.arm,x.percent]))}
     <p>Both estimates come from this one comparison. The reported axitinib response rate of ${get('accOutcomes','axr').percent}% answers a separate question. ${cite('acc')}</p>
     ${anchor('labs/X05','Compare the endpoints')}</section>`;
  }
  if(r.id==='tip')return `<section class="panel"><div class="tag">Tipifarnib · Salivary study only</div><h2>From treatment to assessment</h2>
    ${flow([[count('tip'),'Treated',`${count('protocol')} enrolled + ${count('access')} through individual access`],
     [count('eval'),'Response evaluable',`${count('ne')} with bone-only disease could not be assessed`],
     [count('pr'),'Partial response',`${count('sd')} stable and ${count('pd')} progressive among the other evaluable participants`]])}
    <p>Different analyses used overlapping sets. ${count('tq')} of ${count('tip')} treated people had p.Q61R, ${count('vafset')} were evaluable for the variant fraction analysis and ${count('adjust')} needed a dose change because of toxicity. ${cite('hanna')}</p>
    ${anchor('labs/X09','Reconcile the response groups')}</section>`;
  if(r.id==='fit')return `<section class="panel"><div class="tag">Darlifarnib · Monotherapy · 15 Aug 2025</div><h2>Selection of cases in Table 4</h2>
    ${flow([[count('fith'),'HRAS-mutant tumors treated',`Across tumor sites, within ${count('fit')} treated participants`],
      [count('fithe'),'Response evaluable','Within HRAS-mutant tumors'],
      [count('fitb'),'Selected for clinical benefit','A condition based on outcome'],
      [count('fits'),'Salivary rows in that selection','The full salivary denominator remains unknown']])}
    <p>Table 4 cannot establish an SGC response rate. ${cite('fit')}</p>
    ${anchor('labs/X10','Audit the table')}</section>`;
  return '';
}
