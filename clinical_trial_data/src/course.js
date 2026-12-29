const destinations=['','patient','lineage','atlas/LB','atlas/AE','derive/ADSL','derive/ADLB','patient','mapping/LB','derive/ADLB','survival','safety','submission','code','markers','interview'];
const launchLab=n=>link('Open '+pages[destinations[n].split('/')[0]].title.toLowerCase()+' '+icon('arrow'),destinations[n],'btn mini');
const weakTopics=()=>modules.filter(m=>examResult(m.id).attempted&&examResult(m.id).score<80).sort((a,b)=>examResult(a.id).score-examResult(b.id).score);
const nextModule=()=>modules.find(m=>!state.done.includes(m.id))||weakTopics()[0]||null;
function moduleLine(m,shortForm=false) {
  const k=m.id,completed=state.done.includes(k),result=examResult(k);
  return `<div class="list-item"><span class="step ${completed?'done':''}">${completed?icon('check'):zero(k)}</span>
    <div class="grow">${link(h(m.title),'course/'+k,'')}<small>${shortForm?m.sections.length+' sections · '+(completed?'Complete':'Module '+k):h(m.summary)}</small></div>
    ${result.score==null?'':link(result.score+'%','quiz/'+k,'tag '+(result.score>=80?'good':'src'))}${link(shortForm?icon('right'):'Open '+icon('right'),'course/'+k,'btn ghost mini')}</div>`;
}
function noteDialog(r=route) {
  const prev=state.notes[r]||'';
  dialog('Notes · '+routeTitle(r),()=>`<p class="small muted">Personal notes stay in this browser unless you export them. Use fictional examples only.</p><textarea id="personalNote" rows="9" aria-label="Personal note" placeholder="What rule would you verify next?">${h(prev)}</textarea>`+
    spread(`<small>${canSave?'Stored locally':'Session only · export before closing'}</small>`+
    row((prev?btn('Delete note',()=>{if(confirm('Delete this note?')){delete state.notes[r];save();closeDlg();render();}},'btn danger'):'')+
      btn('Save note',()=>{const txt=$('personalNote').value.trim();if(txt)state.notes[r]=txt;else delete state.notes[r];save();closeDlg();render();toast('Note saved.');},'btn primary'))),()=>$('personalNote').focus());
}
function progressPanel(){
  const marks=state.bookmarks.map(r=>`<div class="list-item"><div class="grow">${link(h(routeTitle(r)),r,'')}</div>${ib('cross','Remove bookmark',()=>{changeIn(state.bookmarks,r);save();render();})}</div>`).join('');
  const notes=Object.entries(state.notes).map(([r,text])=>`<div class="list-item"><div class="grow">${link(h(routeTitle(r)),r,'')}<small>${h(text.slice(0,145))}${text.length>145?'…':''}</small></div>${ib('note','Edit note',()=>noteDialog(r))}</div>`).join('');
  return `<div class="duo">${box(head('Bookmarks',tag(String(state.bookmarks.length)))+(marks||'<p class="small muted">Use the bookmark in the toolbar to save a lesson, question or dataset.</p>'))}
    ${box(head('Personal notes',btn('Write note',()=>noteDialog(),'btn mini'))+(notes||'<p class="small muted">Keep a record of derivations, questions and decisions you want to revisit.</p>'))}</div>`+
    box(spread(`<div class="grow"><h3>Learning progress</h3><p class="small muted">${canSave?'Saved in this browser for this file. Export before moving or renaming it.':'Storage unavailable. Export your progress before closing this file.'}</p></div>`+
      row(btn(icon('download')+' Export',()=>download('CDISC_progress.json',JSON.stringify(state,null,2),'application/json'),'btn mini')+
      btn('Import',()=>$('importFile').click(),'btn mini')+btn('Reset progress',resetProgress,'btn mini danger')+
      `<input id="importFile" type="file" accept=".json,application/json" hidden data-change="${bind(importState)}">`)));
}
async function importState(el){
  const f=el.files[0];if(!f)return;
  try{
    const next=checkedState(JSON.parse(await f.text()));
    if(!confirm('Replace current learning progress, bookmarks and notes with the selected file?'))return;
    state=next;save();resetDeck(false);render();toast('Progress imported.');
  }catch{toast('Import failed. Choose a valid CDISC progress JSON file. Current progress was kept.');}
  finally{el.value='';}
}
function resetProgress(){
  if(!confirm('Reset all learning progress, quiz answers, notes, bookmarks and flashcard history in this file? Export first if you need a copy.'))return;
  state=fresh();qcState={};mode='all';topic='All';resetDeck(false);save();render();toast('Progress reset.');
}
function openDataStory(){
  dialog('Where the data come from',()=>hint('All 120 people and all clinical values in LUMEN-301 are generated locally. The trial does not exist. No patient records or private databases were used.','out')+
    `<p>An allocation schedule and participant-specific deterministic number streams produce a repeatable cohort. A few records were designed to teach harder cases, such as a wrong kit, a revised lab result and a no-call mutation assay. There is no calibrated treatment effect.</p>
    <p>The clinical criteria and data standards are published sources. Mapping choices, timing windows and the analysis plan are examples. ORBIT-21, MARROW-07 and the validation exercises are separate miniatures.</p>`+
    row(link('Trial details','patient')+link('Standards and sources','sources')+btn('Download practice files',practiceFile,'btn primary'))+refs(['oELN','cELN27','sGuide','sADGuide']));
}
pageMap.home=()=>{
  const next=nextModule(),cs=cardStats(),weak=weakTopics(),f=fits();
  const exams=[...modules.map(m=>m.id),0].map(examResult),taken=exams.reduce((a,x)=>a+x.attempted,0),right=exams.reduce((a,x)=>a+x.right,0);
  const started=state.done.length||taken||state.last!=='course/1'||cs.reviewed;
  const shortList=modules.slice(Math.min(12,(next?.id||1)-1),Math.min(12,(next?.id||1)-1)+3);
  const active=prefs.endpoint==='OS'?'Overall survival':Study.endpoints[prefs.endpoint];
  return titleBlock('Clinical data standards','CDISC masterclass','Follow a clinical observation from collection to analysis and learn how to defend every decision.',row(btn(icon('download')+' Field guide PDF',cheatFile,'btn')+link((started?'Resume':'Start course')+' '+icon('arrow'),state.last,'btn primary')))+
    metrics(metric('Course progress',state.done.length+'<span class="unit"> / 15</span>',meter(state.done.length,15),()=>go('course'))+
      metric('Quiz accuracy',taken?percent(right,taken,0):'—',taken?right+' correct of '+taken:'No attempts yet',()=>go('quiz'))+
      metric('Cards known',cs.known+'<span class="unit"> / '+cards.length+'</span>',cs.due?cs.due+' due now':'Spaced review',()=>go('cards'))+
      metric('Validation cases',state.validated.length+'<span class="unit"> / 9</span>','Corrected and checked',()=>go('validate')))+
    `<div class="split stretch">
      <section class="box flow">
       ${spread(row(`<span class="eyebrow" style="margin:0">LUMEN-301</span>`+btn('Synthetic trial '+icon('circle'),openDataStory,'tag src'))+link('Open simulator '+icon('arrow'),'survival','inline-link small'))}
       <div><h2>${h(active)} by treatment arm</h2><small>Acute myeloid leukemia · ${M.cohort.length} participants · ${prefs.population==='ITT'?'planned':'actual'} treatment</small></div>
       ${row(armLabel('Experimental')+armLabel('Control')+(showCensors?'<span class="legend">+ Censored</span>':''))}
       ${kmChart(f,true)}
       <div class="notice-line">${icon('circle')} Select a point to inspect the underlying analysis records.</div>
      </section>
      <section class="box flow">
        ${spread('<h2>Learning path</h2>'+link('All modules','course','inline-link small'))}
        ${next?`<div class="note out"><div class="eyebrow">Recommended · ${zero(next.id)}</div>${link(h(next.title)+' '+icon('arrow'),'course/'+next.id,'inline-link')}<p style="margin-top:7px">${h(next.objectives[0])}</p></div>`:
          hint('All modules complete. '+link('Take the final assessment','quiz/0','inline-link'),'out')}
        <div>${shortList.map(m=>moduleLine(m,true)).join('')}</div>
        <hr>${link(icon('route')+' Follow the 30-day plan','plan','inline-link small')}
      </section></div>`+
    box(head('Trace a result',link('All examples','lineage','inline-link small'))+
      `<div class="trio">${[['lab','From lab draw to change','Compare a corrected result with a pre-dose baseline.'],['marker','From FLT3 to survival','Inspect the assay and the participants in its subgroup.'],['ae','From episode to incidence','Explain why a person counts once for a term.']].map(([id,t,d])=>
        `<div>${link(h(t)+' '+icon('arrow'),'lineage/'+id,'inline-link')}<p class="small muted">${h(d)}</p></div>`).join('')}</div>`)+
    box(head('Topics to revisit',link('Assessments','quiz','inline-link small'))+
      (weak.length?weak.map(m=>moduleLine(m,true)).join(''):'<p class="small muted">'+(taken?'No attempted module is currently below 80%. Review missed final questions in the assessment.':'Check a module quiz to see topics below 80% accuracy here. This threshold is a learning aid.')+'</p>'))+
    progressPanel();
};
let stageIndex=0;
const lifeStages=[
 ['Raw inputs','src','Site and vendor','A source system records the observation. Preserve identity, precision and any corrections.','Vendor transfer and revision history','RAWLAB','RESULT','mapping/LB'],
 ['Collection','src','Data management','Define fields before capture. Use CDASH-informed questions and reconcile vendor data with specimen identities.','CRF design, edit checks and transfer specification','RAWEDC','AGE_YRS','mapping/DM'],
 ['SDTM','sd','Standards programmer','Apply test terminology, normalize units and retain the reported result. Order records deterministically.','Laboratory Test Results (LB) and mapping specification','LB','LBSTRESN','atlas/LB'],
 ['ADaM','ad','Statistical programmer','Choose the eligible baseline, attach analysis visits and flag the selected observation for each summary.','Laboratory analysis (ADLB) and derivation metadata','ADLB','CHG','derive/ADLB'],
 ['Statistics','out','Statistician','Filter the intended set and parameter. Verify the number of people contributing to each mean.','Unrounded grouped estimates and denominators','ADLB','ANL01FL','lineage/lab'],
 ['Reporting','out','Reporting programmer','Display the statistic with units, arm labels, population and missing-data notes. QC the result back to contributing rows.','Table, listing or figure (TFL)','ADLB','AVAL','lineage/lab'],
 ['Submission','reg','Regulatory operations','Assemble reviewed data, metadata, reviewer guides, outputs and supporting programs according to the applicable requirements.','Clinical Module 5 materials and validation resolutions','ADLB','PARAMCD','submission']
];
function lifecycle(){
  const [title,cl,who,what,asset,t,k,r]=lifeStages[stageIndex],trace=lineageFor('lab',M.patients['LUMEN-301-001']);
  const x=t==='RAWLAB'?trace?.source:t==='RAWEDC'?M.raw.RAWEDC[0]:t==='LB'?trace?.observed:trace?.analysis;
  const graph=`<div class="chart"><svg class="wide" viewBox="0 0 930 85" role="group" aria-label="Seven stages from input to regulatory submission">${lifeStages.map(([title,c],i)=>{
    const xx=i*133+3;
    return (i?`<path d="M${xx-17} 37h12l-4 -4m4 4l-4 4" stroke="var(--quiet)" fill="none"/>`:'')+
    arrowNode(xx,14,112,title,'Stage '+(i+1),c,()=>{stageIndex=i;$('lifecycle').innerHTML=lifecycle();},i===stageIndex);
  }).join('')}</svg></div>`;
  return graph+spread(row(tag(title,cl)+`<b>${h(who)}</b>`)+link('Explore this stage '+icon('arrow'),r,'inline-link small'))+
    `<p>${h(what)}</p><p><b>Deliverable</b> ${h(asset)}</p>`+
    (x?records([x],[k,...ordered(t).filter(f=>f!==k)].slice(0,8)):'')+
    (stageIndex===4||stageIndex===5?trace?hint(h(trace.label+' = '+trace.output+'. '+trace.formula),'out'):
      hint('No selected change is available under these settings. Reset the study in the derivation lab to reproduce the example.','src'):'')+
    `<p class="small muted">Collection design precedes data entry. This view starts from the incoming data to illustrate the handoffs. CDASH guides collection, ODM can carry operational data, and terminology and Define-XML describe values across stages. SEND serves nonclinical studies.</p>`;
}
function completeModule(n){
  changeIn(state.done,n);save();render();
  toast(state.done.includes(n)?'Module marked complete.':'Completion removed.');
}
function modulePicker(m){return combo('Module',m.id,modules.map(x=>[x.id,zero(x.id)+' · '+x.title]),v=>go('course/'+v),'wide','moduleChoice');}
pageMap.course=()=>{
  const m=moduleAt(arg);
  if(!m)return titleBlock('Library / 15 modules','Course modules','Read in order or open the workbench alongside a topic. Each module has a practical task, a scored check and examples in Python, R, Rust and Python + Rust.',link('30-day plan','plan','btn'))+
    box(head('Your course',tag(state.done.length+' / 15 complete','out'))+meter(state.done.length,15)+modules.map(x=>moduleLine(x)).join(''))+
    box(head('The clinical data lifecycle')+`<div class="flow" id="lifecycle">${lifecycle()}</div>`);
  const n=m.id,done=state.done.includes(n);
  const navigation=()=>row((n>1?link(icon('left')+' Previous','course/'+(n-1),'btn mini'):'')+
    btn(icon('check')+(done?' Completed':' Mark complete'),()=>completeModule(n),done?'btn mini good':'btn mini')+
    link(n===15?'Final assessment':'Next module '+icon('right'),n===15?'quiz/0':'course/'+(n+1),'btn mini primary'));
  return titleBlock('Module '+zero(n)+' of 15',m.title,h(m.summary),launchLab(n)+link('Column names','columns/'+({4:'EX',5:'ADSL',6:'ADLB',7:'RS',10:'ADTTE',11:'ADAE',14:'GF'}[n]||'DM'),'btn mini'))+
    box(`<div class="filterbar">${modulePicker(m)}${navigation()}</div>`+meter(n,15),'flow')+
    (n===2?box(head('Explore the handoffs')+`<div class="flow" id="lifecycle">${lifecycle()}</div>`):'')+
    box(head('Learning objectives',tag(m.sections.length+' sections'))+
      `<ol>${m.objectives.map(o=>'<li>'+annotated(o)+'</li>').join('')}</ol>`+
      detail('Jump to a section',m.sections.map((s,i)=>`<div>${btn(zero(i+1)+' · '+h(s.title),()=>$('lessonSec'+i).scrollIntoView(),'link')}</div>`).join('')),'flow')+
    `<article class="box prose">${m.sections.map((s,i)=>`<section id="lessonSec${i}" style="scroll-margin-top:80px">
       ${head(`<span class="muted">${zero(i+1)} </span>${h(s.title)}`,tag(s.kind,s.kind))}
       ${s.body.map(p=>'<p>'+annotated(p)+'</p>').join('')}${refs(s.refs)}</section>`).join('')}</article>`+
    box(head('Practice in the study',launchLab(n))+`<p>${annotated(m.exercise)}</p>`+detail('Run the example · Python, R, Rust or Python + Rust',langPair(m),true)+
      (n===10?link('Optional check · one event and one censor on day 118','code/operations','inline-link small'):'')+
      hint('<b>Takeaway</b> '+annotated(m.takeaway),'out')+
      spread(link('Take the module quiz','quiz/'+n,'btn primary')+navigation()),'flow');
};
