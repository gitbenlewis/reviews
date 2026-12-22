function highlight(code) {
  const re=/\/\*[\s\S]*?\*\/|#[^\n]*|"""[\s\S]*?"""|"(?:\\.|[^"\n])*"|'(?:\\.|[^'\n])*'|\b(?:def|return|lambda|function|from|as|import|if|elif|else|for|in|and|or|not|assert|raise|class|True|False|None|pd|print|library|filter|mutate|group_by|summarise|select|left_join|proc|data|run|set|quit|by|then|where|when|merge|infile|input|output|length|retain|do|end|select|over|order|partition|with)\b|\b\d+\.?\d*\b/gi;
  let pos=0,html='';
  for(const m of code.matchAll(re)){
    const v=m[0],cls=/^(#|\/)/.test(v)?'c':/^['"]/.test(v)?'s':/^\d/.test(v)?'n':'k';
    html+=h(code.slice(pos,m.index))+`<span class="tok-${cls}">${h(v)}</span>`;
    pos=m.index+v.length;
  }
  return html+h(code.slice(pos));
}
const nameOfLang={py:'Python / pandas',R:'R · compact',sas:'SAS'};
function snippet(sources,stem,full=null,label='Run locally from the extracted practice folder. The browser only displays this code.'){
  const id='snippet'+(++serial);
  const build=k=>{
    const filename=stem+'.'+k,text=full?.[k]||sources[k];
    return tabs(Object.keys(sources).map(lang=>[lang,nameOfLang[lang]]),k,v=>{$(id).innerHTML=build(v);})+
    spread(`<span class="small muted">${h(k==='sas'?'SAS reference code · reviewed, not executed.':label)}</span>`+
      btn(icon('download')+' '+h(filename),()=>download(filename,text),'btn mini'))+
    `<pre tabindex="0"><code>${highlight(sources[k])}</code></pre>`;
  };
  return `<div id="${id}" class="flow">${build('py')}</div>`;
}
function analysisCode(n){
  const all={py:D.scripts['analysis.py'],R:D.scripts['analysis.R']},parts={};
  for(const [k,source] of Object.entries(all)){
    const key='# '+n+' |',start=source.indexOf(key);
    parts[k]=source.slice(start).split(/\n# (?:AD[A-Z]+|Biomarkers|ORR) \|/)[0].trim();
  }
  return snippet(parts,'analysis',all,'Excerpt from the default analysis. Download the full script for setup and inputs.');
}
function binaryDownload(name,key,type){
  const bytes=Uint8Array.from(atob(D[key]),ch=>ch.charCodeAt(0));
  download(name,bytes,type);
}
const practiceFile=()=>binaryDownload('CDISC_Practice_Files.zip','pack','application/zip');
const cheatFile=()=>binaryDownload('CDISC_Cheat_Sheet.pdf','pdf','application/pdf');
function langPair(m) {return snippet({py:m.python,R:m.r},'lesson_'+zero(m.id));}
let codeSet='worked',lessonCode=1;
pageMap.code=()=>{
  const file=ext=>D.scripts[codeSet+'.'+ext];
  return titleBlock('Programming / companion files','Python-first programming','Run the examples from the extracted practice folder. The interactive calculations in this page use the local JavaScript engine.',btn(icon('download')+' Practice files',practiceFile,'btn primary'))+
    box(tabs([['worked','Source → LB → ADLB and OS'],['analysis','Eight analysis datasets'],['lesson','Lesson scripts']],codeSet,k=>{codeSet=k;render();})+
      (codeSet==='lesson'?combo('Lesson',lessonCode,modules.map(m=>[m.id,zero(m.id)+' · '+m.title]),v=>{lessonCode=+v;render();})+langPair(moduleAt(lessonCode)):
        `<p>${codeSet==='worked'?'Read the same vendor files, resolve revisions, map units, choose baseline and compare survival. The six section numbers match across languages.':'Summarize safety, windowed lab and vital results, exposure intervals, response rates and survival. Python leads each example. The R file shows concise companion operations.'}</p>`+
        snippet({py:file('py'),R:file('R'),...(file('sas')?{sas:file('sas')}:{})},codeSet)),'flow')+
    box(head('Running the practice files')+`<ol><li>Extract the ZIP. Keep <code>data/</code> and <code>examples/</code> together.</li><li>From that directory, use <code>python examples/worked.py</code> with Python 3.10+ and pandas. Use <code>python examples/analysis.py</code> for the second walkthrough.</li><li>For compact companion results, use <code>Rscript --vanilla examples/worked.R</code> and <code>Rscript --vanilla examples/analysis.R</code> with dplyr and survival.</li><li>Compare default CSVs with the original settings. Scenario edits live only in the open browser until you export a filtered table.</li></ol>`+hint('The examples read fictional data. Package releases below are dated research notes. An installed version still requires local qualification.','src'),'flow')+
    box(head('Programming ecosystem',tag('22 Dec 2026','reg'))+
    D.programming.tools.map((t,i)=>detail(h(t.name),`<p>${annotated(t.role)}</p><p><b>Release evidence</b> ${h(t.maintenance)}</p>`+hint(h(t.caution),'src')+refs(t.refs),i<2)).join('')+
    '<hr>'+D.programming.notes.map(n=>detail(h(n.title),'<p>'+annotated(n.body)+'</p>'+refs(n.refs))).join(''),'flow');
};
let dictionaryFilter='',dictionaryGroup='All',dictPage=0;
function glossaryHits(){
  const q=dictionaryFilter.trim().toLowerCase();
  const list=glossary.filter(([t,d,c])=>(dictionaryGroup==='All'||c===dictionaryGroup)&&(t+' '+d).toLowerCase().includes(q))
    .sort((a,b)=>(q?(b[0].toLowerCase().startsWith(q)?1:0)-(a[0].toLowerCase().startsWith(q)?1:0):0)||a[0].localeCompare(b[0],'en'));
  const part=list.slice(dictPage*36,(dictPage+1)*36);
  const move=d=>{dictPage+=d;$('terms').innerHTML=glossaryHits();$('terms').scrollIntoView({block:'start'});};
  return spread(`<span class="small muted">${list.length} definitions · page ${dictPage+1} of ${Math.max(1,Math.ceil(list.length/36))}</span>`+row((dictPage>0?btn('Previous',()=>move(-1),'btn mini'):'')+((dictPage+1)*36<list.length?btn('Next',()=>move(1),'btn mini'):'')))+
    table(['Term','Meaning','Topic'],part.map(([t,d,c])=>[btn(h(t),()=>termModal(t),'link'),h(d),tag(c)]));
}
pageMap.glossary=()=>{
  const refresh=()=>{dictPage=0;$('terms').innerHTML=glossaryHits();};
  return titleBlock('Reference / definitions','Clinical data glossary',glossary.length+' searchable terms, variable names and conventions. Dotted terms in lessons open a definition without leaving the page.')+
    box(`<div class="filterbar">${input('Search terms and meanings',dictionaryFilter,v=>{dictionaryFilter=v;refresh();},'type="search" id="dictQuery" placeholder="Try censoring, ADSL or FLT3"',true,'wide')}${combo('Topic',dictionaryGroup,['All',...new Set(glossary.map(x=>x[2]))],v=>{dictionaryGroup=v;refresh();},'','dictTopic')}
    ${btn('Clear',()=>{dictionaryFilter='';dictionaryGroup='All';dictPage=0;render();},'btn')}</div><div id="terms" class="flow" style="scroll-margin-top:76px">${glossaryHits()}</div>`,'flow');
};
const fdaDates=[
 ['ADaM 2.1','Ongoing','17 Dec 2016 [1] / 17 Dec 2017 [2]','Model. See the IG rows separately.'],
 ['ADaMIG 1.1','2 Oct 2017','15 Mar 2019 [1] / 15 Mar 2020 [2]','No end shown in row 8.'],
 ['ADaMIG 1.2 / 1.3','18 Jul 2022','15 Mar 2024','Shared Catalog row 9. This example uses 1.3.'],
 ['SDTM 1.4 / SDTMIG 3.2','18 Aug 2015','15 Mar 2018 [1] / 15 Mar 2019 [2]','Support and requirement end shown as 13 Dec 2023. See footnote 12 about study start.'],
 ['SDTM 1.7 / SDTMIG 3.3','7 Jul 2020','15 Mar 2022 [1] / 15 Mar 2023 [2]','No end shown in rows 28–29.'],
 ['SDTM 2.0 / SDTMIG 3.4','13 Dec 2023','15 Mar 2025','Rows 33–34. LUMEN-301 starts within the support window.'],
 ['Define-XML 2.0','7 Aug 2013','17 Dec 2016 [1] / 17 Dec 2017 [2]','Row 37. Check context before selecting an older schema.'],
 ['Define-XML 2.1','7 Jul 2020','15 Mar 2022 [1] / 15 Mar 2023 [2]','Row 38. Model and schema package identifiers differ.'],
 ['SAS XPORT v5','Ongoing','17 Dec 2016 [1] / 17 Dec 2017 [2]','Clinical and nonclinical transport row 51. A CSV is a teaching convenience.']
];
const sourceItems=Object.entries(D.sources).filter(([k,r],i,all)=>all.findIndex(([,x])=>x[1]===r[1])===i);
function sourceList(q='') {
  const matches=sourceItems.filter(([k,r])=>r.join(' ').toLowerCase().includes(q.toLowerCase()));
  return `<small>${matches.length} unique links. Opening a cited document requires internet access.</small>`+
    matches.map(([k,entry])=>`<div class="list-item"><div class="grow">${ref(k)}<small>${h(entry[2])}</small></div></div>`).join('');
}
pageMap.sources=()=>titleBlock('Standards / regulatory context','Standards and sources','Research snapshot · 22 December 2026. The local explanations work offline. Publisher links open only when you choose them.')+
    box(head('Version compatibility',tag('Published standards','sd'))+
      hint('The CDISC model, implementation guide, controlled terminology and rule package have separate versions. The main teaching stack uses SDTM 2.0 with SDTMIG 3.4 and ADaM 2.1 with ADaMIG 1.3. The excerpts deliberately omit fields and do not claim conformance.','sd')+
      table(['Standard','Edition and pairing','Use','Authority'],D.standards.versions.map(([s,v,n,k])=>[h(s),h(v),h(n),ref(k)]))+
      D.standards.notes.map(n=>detail(h(n.title),'<p>'+annotated(n.body)+'</p>'+refs(n.refs))).join(''),'flow')+
    box(head('FDA applicability',tag('US · CDER / CBER','reg'))+
      `<p>Selected clinical-study rows from the December 2026 Data Standards Catalog v11.1. Read the October 2026 Study Data Technical Conformance Guide alongside the applicable guidance, statutes, regulations and current rules. A CDISC core designation and a regulatory obligation answer different questions.</p>`+
      table(['Standard or pair','Support begins','Requirement begins','Interpretation'],fdaDates)+
      `<p class="small">[1] NDAs, ANDAs and certain BLAs. [2] Certain INDs. Check the standardized study data guidance, section II.A. For covered submissions, apply the dates to study start under the applicable rules. A blank end date means no end was established in this edition. Where multiple options are supported, the Catalog allows selection or discussion with the review division.</p>`+
      hint('Worked decision · The earliest consent among enrolled participants was 22 December 2024 (DM.RFICDTC). Use that date for the clinical study start in TS (SSTDTC). Randomization began 1 January 2025. SDTMIG 3.4 support began in 2023. A requirement start date in 2025 alone does not remove support for every other version. Confirm the precise use, center and study date. Record the version choice and query any ambiguity.','reg')+
      refs(['cCatalog','cTCG','cReq','cRules','aFR']),'flow')+
    box(head('Evidence and study assumptions')+`<p>Clinical records come from local deterministic simulation. Terminology-like labels are synthetic. The case prespecifies ELN 2022. A later edition and FDA disease guidance are separate references. No participant data or controlled dictionary was imported.</p>`+
      refs(['oELN','cELN27','oAML','cPilot','cLicense'])+
      input('Filter bibliography','',v=>$('sourceRows').innerHTML=sourceList(v),'type="search" placeholder="Publisher, standard or concept"',true)+`<div id="sourceRows">${sourceList()}</div>`,'flow');
let sheetIndex=0;
function oneSheet(s,i) {
  return `<section class="box sheet flow"><div class="eyebrow">Quick reference · ${zero(i+1)} / ${D.learning.sheets.length}</div><h2>${h(s.title)}</h2><p>${h(s.lead)}</p>${table(s.headers.map(h),s.rows.map(r=>r.map(h)))}${s.notes.map(t=>'<p class="small">'+h(t)+'</p>').join('')}${refs(s.refs)}</section>`;
}
pageMap.sheets=()=>`<div class="noprint">${titleBlock('Reference / printable','Quick-reference sheets','Print one topic or the complete set. The PDF starts with a three-page summary followed by 32 complete example records.',row(btn(icon('download')+' Field guide PDF',cheatFile)+btn(icon('print')+' Print',()=>window.print(),'btn primary')))}</div>`+
    `<div class="filterbar noprint">${combo('Reference',sheetIndex,[...D.learning.sheets.map((s,i)=>[i,zero(i+1)+' · '+s.title]),[-1,'All ten sheets']],v=>{sheetIndex=+v;render();},'wide','sheetSelect')}</div>
    <div class="flow">${D.learning.sheets.map((s,i)=>sheetIndex===-1||sheetIndex===i?oneSheet(s,i):'').join('')}</div>`;
pageMap.plan=()=>titleBlock('Guided study / 30 days','Thirty days of clinical data practice','Work for about 30–45 minutes per day. Each task has an outcome you can demonstrate. Use the original study settings for numerical checkpoints.',link('Course modules','course','btn'))+
  box(spread(`<h2>${state.plan.length} of 30 days complete</h2>`+btn(icon('print')+' Print plan',()=>window.print(),'btn mini'))+meter(state.plan.length,30))+
  D.learning.plan.map(([title,mod,activity,accept,r],i)=>box(spread(row(`<span class="step ${state.plan.includes(i+1)?'done':''}">${zero(i+1)}</span><h3>${h(title)}</h3>`)+
    toggle('Complete',state.plan.includes(i+1),()=>{changeIn(state.plan,i+1);save();render();}))+
    `<p>${h(activity)}</p><p class="small"><b>Checkpoint</b> ${h(accept)}</p>`+
    row(link('Open task '+icon('arrow'),r,'btn mini')+link('Module '+mod,'course/'+mod,'inline-link small')),'flow')).join('');
