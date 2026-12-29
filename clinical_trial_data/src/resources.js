function highlight(code) {
  const re=/\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"""[\s\S]*?"""|"(?:\\.|[^"\n])*"|'(?:\\.|[^'\n])*'|\b(?:fn|mut|let|pub|impl|enum|struct|use|match|Some|Ok|Err|def|return|lambda|function|from|as|import|if|elif|else|for|in|and|or|not|assert|raise|class|True|False|None|pd|print|library|filter|mutate|group_by|summarise|select|left_join|proc|data|run|set|quit|by|then|where|when|merge|infile|input|output|length|retain|do|end|select|over|order|partition|with)\b|\b\d+\.?\d*\b/gi;
  let pos=0,html='';
  for(const m of code.matchAll(re)){
    const v=m[0],cls=/^(#|\/)/.test(v)?'c':/^['"]/.test(v)?'s':/^\d/.test(v)?'n':'k';
    html+=h(code.slice(pos,m.index))+`<span class="tok-${cls}">${h(v)}</span>`;
    pos=m.index+v.length;
  }
  return html+h(code.slice(pos));
}
const nameOfLang={py:'Python / pandas',R:'R · compact',sas:'SAS',rs:'Rust',py_rs:'Python + Rust'};
const nativeSetup=[
  'python3 -m venv .venv','source .venv/bin/activate','python3 -m pip install maturin==1.10.2',
  'cd examples/rust/bindings','maturin develop --release --locked','cd ../../..'
].join('\n');
const codeBlock=source=>`<pre tabindex="0"><code>${highlight(source)}</code></pre>`;
function copySource(text,label='Copy code'){
  return btn(label,async()=>{
    try{await navigator.clipboard.writeText(text);toast('Copied.');}
    catch{
      dialog('Copy to clipboard',`<p>Select the text and use the copy command on your device.</p><textarea id="manualCopy" rows="8" readonly>${h(text)}</textarea>`,()=>$('manualCopy').select());
    }
  },'btn mini');
}
function nativeSource(name){
  const [file,start,end]=D.native.functions[name];
  const body=D.native.files[file].split('\n').slice(start,end).join('\n');
  return {file,body};
}
function sourcePanel(file,body,downloadBody){
  const filename=file.split('/').at(-1);
  return spread(`<span class="small muted">${h(file)}</span>`+row(copySource(body)+
    btn(icon('download')+' '+h(filename),()=>download(filename,downloadBody),'btn mini')))+codeBlock(body);
}
function setupInstructions(python){
  return `<p>Install current stable Rust and Cargo. The first build may download crates. From the extracted folder containing <code>examples/</code> and <code>data/</code>, run the command above. Standalone Rust needs no interpreter.</p>`+
    (python?`<p>First build the PyO3 extension with Python 3.10 or later and maturin. In a macOS or Linux shell outside Conda, run these steps once. Rebuild after editing Rust.</p>`+
      row(copySource(nativeSetup,'Copy setup'))+codeBlock(nativeSetup)+
      `<p>On Windows create the environment with <code>py -m venv .venv</code>, activate it with <code>.venv\\Scripts\\Activate.ps1</code> in PowerShell and use <code>python</code> for the Python commands.</p>`:'')+
    `<p>For an offline build, prepare the tools first and run <code>cargo fetch --locked --manifest-path examples/rust/Cargo.toml</code> while connected. Add <code>--offline</code> to subsequent Cargo and maturin commands. See <code>examples/README.md</code> in the ZIP.</p>`;
}
function snippet(sources,stem,full=null,part=stem){
  const id='snippet'+(++serial), native=D.native, unit=native.units[stem];
  const [expected,support]=native.checks[part],helpers=support.split(' ').filter(Boolean);
  const options=[...Object.keys(sources),'rs','py_rs'].map(lang=>[lang,nameOfLang[lang]]);
  const build=k=>{
    const rust=k==='rs'||k==='py_rs', bridge=k==='py_rs';
    const directory=stem.startsWith('lesson_')?'lessons/':stem.startsWith('exercise_')?'exercises/':'';
    const command=k==='py'?`python3 -B examples/${directory}${stem}.py`:k==='R'?`Rscript --vanilla examples/${directory}${stem}.R`:
      k==='rs'?`cargo run --locked --manifest-path examples/rust/Cargo.toml -- ${stem}`:bridge?`python3 -B examples/python_rust.py ${stem}`:'';
    const language=tabs(options,k,v=>{
      $(id).innerHTML=build(v);
      $(id).querySelector('.tabs .active').focus({preventScroll:true});
    });
    const run=command?spread(`<code>${h(command)}</code>`+row(copySource(command,'Copy command')+
      btn('Complete ZIP',practiceFile,'btn mini'))):hint('SAS reference code received static review only.','src');
    let content;
    if(rust){
      const focus=part===stem?unit.function:helpers[0];
      const core=nativeSource(focus);
      const rustPanel=sourcePanel(core.file,core.body,native.files[core.file]);
      const related=helpers.filter(name=>name!==focus).map(name=>{
        const src=nativeSource(name);
        return detail('Rust function · '+h(name),sourcePanel(src.file,src.body,native.files[src.file]));
      }).join('');
      const source=bridge?`<p class="small">Python reads CSV rows into a dictionary of tables. The compiled <code>reviews_clinical.${h(unit.function)}</code> function checks and analyzes that batch. Python receives section, group, measure, number or text, unit and precision.</p>`+
        sourcePanel('python_rust.py','import reviews_clinical as native\n\n'+unit.call,native.files['python_rust.py'])+
        detail('CSV loader in Python',codeBlock(native.loader))+
        detail('PyO3 registration and error handling',codeBlock(native.files['rust/bindings/src/lib.rs']))+
        `<h3>Rust calculation · ${h(focus)}</h3>`:'';
      content=detail(bridge?'Build the Python extension':'Set up standalone Rust',setupInstructions(bridge))+
        `<p class="small muted">Inputs · ${h(unit.inputs)}. These excerpts use the complete project in the ZIP. Each source button saves its full file.</p>`+
        source+rustPanel+related;
    }else{
      const label=full?'Read this section in context. The download contains the full script.':'Extract the practice ZIP, then run this file from the folder containing data/ and examples/.';
      content=`<p class="small muted">${h(label)}</p>`+sourcePanel(stem+'.'+k,sources[k],full?.[k]||sources[k]);
    }
    return language+hint('<b>Check the original settings</b> '+h(expected),'out')+run+content;
  };
  return `<div id="${id}" class="flow program" data-example="${h(stem)}">${build(options[0][0])}</div>`;
}
function analysisCode(n){
  const all={py:D.scripts['analysis.py'],R:D.scripts['analysis.R']},parts={};
  for(const [k,source] of Object.entries(all)){
    const key='# '+n+' |',start=source.indexOf(key);
    parts[k]=source.slice(start).split(/\n# (?:AD[A-Z]+|Biomarkers|ORR) \|/)[0].trim();
  }
  return snippet(parts,'analysis',all,n);
}
function binaryDownload(name,key,type){
  const bytes=Uint8Array.from(atob(D[key]),ch=>ch.charCodeAt(0));
  download(name,bytes,type);
}
const practiceFile=()=>binaryDownload('CDISC_Practice_Files.zip','pack','application/zip');
const cheatFile=()=>binaryDownload('CDISC_Cheat_Sheet.pdf','pdf','application/pdf');
function langPair(m) {return snippet({py:m.python,R:m.r},'lesson_'+zero(m.id));}
let lessonCode=1;
pageMap.code=()=>{
  const topics=[['worked','Source → LB → ADLB and OS'],['analysis','Eight analysis datasets'],['lesson','Lesson scripts'],['day29','Field guide · day 29'],['operations','Operations and survival']];
  const codeSet=topics.some(([key])=>key===arg)?arg:'worked';
  const file=ext=>D.scripts[codeSet+'.'+ext];
  const descriptions={
    worked:'Resolve laboratory revisions, map units, choose baseline and compare survival. The six section numbers match across languages.',
    analysis:'Summarize safety, windowed lab and vital results, exposure intervals, response rates and survival. Keep the final solid-tumor panel separate from LUMEN-301.',
    day29:'Field guide page 2 groups day-29 neutrophil changes by actual treatment. Check the keys and count only measured changes.',
    operations:'Check identifiers, dates and reshaped vital signs from CSV. Inspect a tied event and censor in the control arm. Compare planned-arm survival using the log-rank test and a one-variable Cox model with Breslow ties.'
  };
  const source=codeSet==='lesson'?combo('Lesson',lessonCode,modules.map(m=>[m.id,zero(m.id)+' · '+m.title]),v=>{lessonCode=+v;render();})+langPair(moduleAt(lessonCode)):
    `<p>${descriptions[codeSet]}</p>`+snippet(file('py')?{py:file('py'),R:file('R'),...(file('sas')?{sas:file('sas')}:{})}:{},codeSet);
  return titleBlock('Programming / companion files','Reproduce a clinical result','Run these examples on your computer. The browser displays the source and uses JavaScript for its own calculations.',btn(icon('download')+' Practice files',practiceFile,'btn primary'))+
    box(tabs(topics,codeSet,k=>go('code/'+k))+source,'flow program-menu')+
    box(head('Running the practice files')+`<ol><li>Extract the ZIP. Keep <code>data/</code> and <code>examples/</code> together. Run commands from their parent folder.</li><li>Python 3.10+ with pandas runs <code>python3 -B examples/worked.py</code> and <code>python3 -B examples/analysis.py</code>. R with dplyr and survival runs <code>Rscript --vanilla examples/worked.R</code> and <code>Rscript --vanilla examples/analysis.R</code>.</li><li>Choose Rust or Python + Rust for setup, the exact command and source excerpts. Each CSV result keeps full precision in <code>value</code> and rounds in <code>display</code>. A blank value displays as NA. Read the unit before interpreting it.</li><li>Compare the default CSVs with the original settings. Browser edits remain local until you export a table.</li></ol>`+
    row(link('Programming question 1','interview/111','btn mini')+link('Survival simulator','survival','btn mini')+btn('Field guide PDF',cheatFile,'btn mini'))+
    hint('The examples read fictional data. Package releases below are dated research notes. An installed version still requires local qualification.','src'),'flow')+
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
  return `<section class="box sheet flow"><div class="eyebrow">Quick reference · ${zero(i+1)} / ${D.learning.sheets.length}</div><h2>${h(s.title)}</h2><p>${h(s.lead)}</p>${table(s.headers.map(h),s.rows.map(r=>r.map(h)),s.headers.includes('Rust')?'language-sheet':'')}${s.headers.includes('Rust')?link('Run the CSV and survival checks · #code/operations','code/operations','inline-link small'):''}${s.notes.map(t=>'<p class="small">'+h(t)+'</p>').join('')}${refs(s.refs)}</section>`;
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
