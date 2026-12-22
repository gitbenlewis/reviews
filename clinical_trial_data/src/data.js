const AD_SPECS={
  ADSL:['Subject level','One row per subject','DM DS EX EC GF SC','Define the population spine and treatment history. Retain randomized nonstarters.','Check unique keys, first and last positive doses and assignment discrepancies before every one-to-many join.'],
  ADAE:['OCCDS','One row per collected episode or segment','AE EX ADSL','Count participants affected by a term, grade or seriousness. A linked worsening can contribute a new emergent segment.','Reconcile both event rows and distinct people. Inspect partial dates, worsening and the last inclusive day.'],
  ADLB:['BDS','One laboratory parameter per subject and collection','LB EX ADSL','Use selected baseline, change, visit flags and a derived worst grade for shifts or longitudinal summaries.','Allow at most one baseline per subject and parameter. Recompute changes, ties and denominators after standardizing units.'],
  ADVS:['BDS','One vital sign per subject and assessment','VS EX ADSL','Estimate weight or temperature change at an analysis visit. Retain repeated assessments for review.','Compare each unit and timing attribute before using the same baseline rule across tests.'],
  ADRS:['BDS','One assessment or one derived binary endpoint per subject and parameter','RS DS ADSL','Separate visit observations from day-60 remission classifications. Include everyone in the prespecified denominator.','Compare the earliest qualifying assessment with the landmark. Use distinct response and complete remission parameters.'],
  ADEX:['BDS example','One exposure duration per positive-dose interval','EX EC ADSL','Summarize time exposed. An interval duration is an analysis parameter, independent of dose strength.','Check start ≤ end and calculate the union of intervals before summing durations.'],
  ADCM:['OCCDS example','One course of medication per person and drug record','CM EX ADSL','Classify a start before treatment independently from overlap. Identify subsequent therapy for outcome strategies.','Check end dates and unknown ends. A start before treatment need not imply use during treatment.'],
  ADTTE:['Time-to-event BDS','One row per eligible subject and endpoint','DS DM SS RS CM PR LB VS EX ADSL','Estimate a distribution using the origin, selected event or censor date and reason for each endpoint.','Verify qualification, inclusivity, tied dates, reason precedence, data cutoff and participant counts.']
};
const rawNames={RAWEDC:'Enrollment form',RAWDISP:'Disposition log',RAWDOSE:'Treatment administrations',RAWLAB:'Lab vendor',RAWVITAL:'Vital signs form',RAWAE:'Adverse event form',RAWBIO:'Molecular report',RAWRESP:'Response adjudication',RAWMED:'Medication history',RAWPROC:'Procedure log',RAWSTATUS:'Survival follow-up'};
const mainFields={
 ADSL:'USUBJID TRT01P TRT01A ITTFL SAFFL FLT3 RANDDT TRTSDT TRTEDT DTHDT AGE SEX NPM1 CYTORISK',
 ADTTE:'USUBJID PARAMCD STARTDT ADT AVAL CNSR EVNTDESC SRCSEQ SRCDOM SRCVAR TRT01P',
 ADLB:'USUBJID PARAMCD ADT ADY AVISIT AVAL ABLFL BASE CHG PCHG ANL01FL ATOXGR WORSTFL SRCSEQ',
 ADVS:'USUBJID PARAMCD ADT ADY AVISIT AVAL ABLFL BASE CHG PCHG ANL01FL SRCSEQ',
 ADAE:'USUBJID AESEQ AEDECOD AESTDTC ASTDT ASTDTF AETOXGR AESER TRTEMFL',
 ADRS:'USUBJID PARAMCD ADT AVALC ANL01FL SRCSEQ', ADCM:'USUBJID CMTRT CMCAT ASTDT AENDT PREFL ONTRTFL',
 ADEX:'USUBJID EXTRT ADT AENDT AVAL EXDOSE EXDOSU',
 LB:'USUBJID LBSEQ LBTESTCD LBDTC LBORRES LBORRESU LBSTRESN LBSTRESU LBDY LBTPT',
 GF:'USUBJID GFSEQ GFSYM GFTESTCD GFTSTDTL GFSTRESC GFSTAT GFDTC',
 AE:'USUBJID AESEQ AETERM AEDECOD AESTDTC AEENDTC AETOXGR AESEV AESER'
};
const derivedSet=new Set('RANDDT TRT01P TRT01A TRTSDT TRTEDT ITTFL SAFFL DTHDT FLT3 NPM1 CYTORISK PARAM PARAMCD AVAL AVALC ADT ADY AVISIT AVISITN ABLFL BASE CHG PCHG ANL01FL ATOXGR BTOXGR WORSTFL TRTEMFL ASTDT ASTDTF AENDT ASTDY CNSR STARTDT EVNTDESC SRCDOM SRCVAR SRCSEQ PREFL ONTRTFL'.split(' '));
const fieldsFor=name=>Object.keys(M.tables[name]?.[0]||{});
function ordered(name){return [...new Set([...(mainFields[name]||'').split(' ').filter(k=>fieldsFor(name).includes(k)),...fieldsFor(name)])];}
const adNames={ADSL:'Subject-level analysis',ADAE:'Adverse event analysis',ADLB:'Laboratory analysis',ADVS:'Vital signs analysis',ADRS:'Disease response analysis',ADEX:'Exposure analysis',ADCM:'Concomitant medication analysis',ADTTE:'Time-to-event analysis'};
const tableName=t=>rawNames[t]||domainBy(t)?.title||adNames[t]||t;
const rawGrain={
 RAWEDC:'One enrollment form per participant.',RAWDISP:'One milestone, reason and date per participant event.',
 RAWDOSE:'One collected administration interval, including missed doses.',RAWLAB:'One laboratory result revision per specimen and analyte.',
 RAWVITAL:'One visit measurement form with weight and temperature.',RAWAE:'One reported event episode or change in grade.',
 RAWBIO:'One issued molecular result per specimen and target.',RAWRESP:'One response assessment with supporting findings.',
 RAWMED:'One course of medication.',RAWPROC:'One procedure occurrence.',RAWSTATUS:'One dated status check per participant.'
};
const examplesByTable={
 RAWEDC:'AGE_YRS PLAN DIAGNOSIS',RAWDISP:'EVENT REASON YEAR',RAWDOSE:'KIT TABLETS START',RAWLAB:'ANALYTE RESULT UNIT REV',
 RAWVITAL:'WEIGHT_KG TEMP_C',RAWAE:'TERM ONSET GRADE',RAWBIO:'SPECIMEN GENE CALL QC',RAWRESP:'ASSESSED READOUT ADEQUATE',
 RAWMED:'PRODUCT PURPOSE START',RAWPROC:'PROCEDURE DATE',RAWSTATUS:'CONTACT STATE',
 DM:'AGE SEX ARM ACTARM',AE:'AETERM AESEV AESER AESTDTC',CM:'CMTRT CMCAT CMSTDTC',EX:'EXTRT EXDOSE EXSTDTC EXENDTC',
 EC:'ECTRT ECOCCUR ECDOSE',DS:'DSDECOD DSSTDTC',LB:'LBTESTCD LBORRES LBSTRESN LBSTRESU',VS:'VSTESTCD VSSTRESN VSDTC',
 RS:'RSCAT RSSTRESC RSDTC',GF:'GFREFID GFSYM GFSTRESC GFSTAT',SS:'SSSTRESC SSDTC',PR:'PRTRT PRSTDTC',SC:'SCTEST SCSTRESC',
 ADSL:'TRT01P TRT01A ITTFL SAFFL',ADAE:'AESEQ ASTDT TRTEMFL',ADLB:'AVAL BASE CHG ANL01FL',ADVS:'PARAMCD AVISIT AVAL CHG',
 ADRS:'PARAMCD AVALC ADT',ADEX:'EXTRT EXDOSE AVAL',ADCM:'CMTRT PREFL ONTRTFL',ADTTE:'PARAMCD STARTDT AVAL CNSR'
};
const grainFor=t=>domainBy(t)?.grain||AD_SPECS[t]?.[1]||rawGrain[t];
function datasetKey(layer='sd') {
  dialog('What is in each table?',()=>`<p>Each table stores a different kind of record. Read the name alongside what a row means. Select a code to open the table or a field to see its definition and example values.</p>`+
    tabs([['src','Source transfers'],['sd','SDTM observations'],['ad','ADaM analyses'],['other','Other domain examples']],layer,v=>{layer=v;drawDialog();})+
    hint(({src:'The RAW names belong to this fictional study. A correction can create two rows for one result.',
      sd:'DM has one record per participant. EX and DS can each have many. Match the relevant records before joining them to avoid multiplying rows.',
      other:'These independent examples illustrate additional SDTM domains and relationships. Choose a code to open its guide.',
      ad:'AD denotes analysis data. ADSL holds one row per participant. The other names are conventions used in this course. BDS organizes parameters and OCCDS organizes occurrences.'})[layer],layer)+
    table(['Table','What one row represents','Example fields'],layer==='other'?domains.filter(d=>!M.sdtm[d.id]).map(d=>[
      link(h(d.id),'atlas/'+d.id,'tag sd')+'<br><b>'+h(d.title)+'</b>',h(d.grain),row(Object.keys(d.vars).filter(k=>!['DOMAIN','STUDYID','USUBJID'].includes(k)).slice(0,3).map(k=>variableBtn(d.id,k,true)).join(''),'tools')
    ]):Object.keys(examplesByTable).filter(t=>groupOf(t)===layer).map(t=>[
      btn(t,()=>jumpTable(t),'tag '+layer)+'<br><b>'+h(tableName(t))+'</b><br>'+link('Example for 001','columns/'+t,'inline-link'),h(grainFor(t)),
      row(examplesByTable[t].split(' ').map(k=>variableBtn(t,k)).join(''),'tools')]))+
    row(link('All domain guides','atlas')+link('Column names for 001','columns')+btn('Field guide PDF',cheatFile,'btn')));
}
const keyButton=layer=>btn(icon('book')+' Table names',()=>datasetKey(layer),'btn mini');
const meta=r=>M.meta.get(r);
const recordID=r=>r?.USUBJID||r?.ID;
const recordKey=r=>{const k=meta(r)?.name;return r.ROWID||[short(r.USUBJID),r.PARAMCD,r[k+'SEQ']!=null?'#'+r[k+'SEQ']:r.SRCSEQ!=null?'src '+r.SRCSEQ:null].filter(Boolean).join(' / ');};
const important=r=>{const n=meta(r)?.name;return ({DM:'DTHDTC',DS:'DSSTDTC',GF:'GFSTRESC',LB:'LBSTRESN',AE:'AESTDTC',EX:'EXDOSE',RS:'RSSTRESC',SS:'SSDTC',PR:'PRSTDTC',CM:'CMSTDTC',SC:'SCSTRESC',VS:'VSSTRESN',ADSL:'SAFFL',ADAE:'TRTEMFL',ADRS:'AVALC',ADCM:'ONTRTFL',RAWBIO:'CALL',RAWLAB:'RESULT',RAWAE:'ONSET',RAWDISP:'EVENT',RAWRESP:'READOUT',RAWDOSE:'TABLETS',RAWSTATUS:'CONTACT'})[n]||('AVAL'in r?'AVAL':Object.keys(r).at(-1));};
// The domain atlas contains other studies. Keep their doses, dates and rules out of the live trial.
const trialText={
  AGE:'Age supplied by the site at enrollment, in years.',
  ARMNRS:'Reason for a missing arm. In this trial an assigned nonstarter has no actual arm.',
  AESEV:'Reported intensity for this segment. A worsening can create a second segment in the same episode.',
  EXLNKID:'The administered interval links to ECLNKID and the dose log ROWID.',
  EXDOSU:'Unit for EXDOSE. This study records the number of tablets per administration.',
  ECLNKID:'The administration identifier matches RAWDOSE.ROWID. A positive interval has a matching EXLNKID.',
  ECOCCUR:'Y records a dose given and N a missed interval in this trial.',
  ECENDTC:'End date reported for this administration interval.',
  RSSTRESC:'Response category under the study’s European LeukemiaNet 2022 rules.',
  GFDY:'Specimen collection day relative to the study reference date in DM.'
};
function definition(t,k,example=false) {
  const d=domainBy(t)?.vars[k];
  const note=!example&&fieldsFor(t).includes(k)&&trialText[k];
  if(d) return note?[d[0],d[1],note]:d;
  const more=D.variables[k];
  if(more)return [more[0],groupOf(t)==='ad'?'Analysis':'Source',more[1]];
  const original=domains.find(x=>x.vars[k]);
  if(original)return [original.vars[k][0],'From '+original.id,note||original.vars[k][2]];
  const vals=M.tables[t]?.map(r=>r[k]).filter(v=>v!=null)??[];
  const label=k.replaceAll('_',' ').toLowerCase();
  return [typeof vals[0]==='number'?'Num':'Char',groupOf(t)==='src'?'Source':'Study field',(rawNames[t]||t)+' field for '+label+'. '+(D.trial.mapping[t]?.fields[k]?.length?'Mapped from '+D.trial.mapping[t].fields[k].join(', ')+'.':'Inspect its source values and mapping context.')];
}
const variableBtn=(t,k,example=false)=>btn(h(k),()=>variable(t,k,example),'link mono',k+' · '+fieldLabel(k,example)+' · '+definition(t,k,example)[2]);
function variable(t,k,example=false) {
  const d=domainBy(t),inTrial=fieldsFor(t).includes(k),useExample=example||!inTrial;
  const [type,core,def]=definition(t,k,useExample);
  const rows=useExample?d?.rows||[]:M.tables[t],date=DAYS.has(k);
  const sets=[...new Set(rows.map(r=>r[k]))],missing=rows.filter(r=>r[k]==null||r[k]==='').length;
  const examples=[...new Map(rows.map(r=>[r[k],r])).values()].slice(0,6);
  dialog(t+' · '+k,()=>row(tag(type,'sd')+tag(core,'ad')+tag(layerLabel[groupOf(t)],groupOf(t)))+
    fieldHeading(k,useExample)+`<p>${h(def)}</p>`+(!useExample?guideExample(t,k):'')+(date?hint('ADaM dates here are integers counting days since 1960-01-01. Tables display the calendar date and CSV exports preserve the number.'):'')+
    (d?.vars[k]?hint(h(D.domains.coreNote),'sd'):'')+
    `<h3>${useExample?'Separate domain example':'LUMEN-301 records'}</h3>${useExample&&M.tables[t]&&!inTrial?hint('The trial excerpt omits this column. The examples below come from a separate teaching case.','src'):''}<p class="small muted">${rows.length} rows · ${sets.filter(s=>s!=null&&s!=='').length} distinct nonblank values · ${missing} missing</p>`+
    table(['Record',k,...(date?['Stored value']:[])],examples.map((r,i)=>[meta(r)?recordBtn(r,k):h(r.USUBJID||r.STUDYID||String(i+1)),h(value(k,r[k])),...(date?[h(pretty(r[k]))]:[])]))+
    (d?refs(d.refs):'')+row((inTrial?link('Explore '+t,'datasets/'+t):'')+(useExample&&inTrial?btn('Show trial values',()=>variable(t,k)):'')+(d?link('Domain guide','atlas/'+t):'')));
}
function recordBtn(r,field=null,label=null,cls='link mono'){
  if(!r||!meta(r))return '—';
  const m=meta(r);
  return btn(h(label??m.name+' '+recordKey(r)),()=>inspect(r,field||important(r)),cls,'Trace '+m.name+' '+recordKey(r)+(field?' · '+field:''));
}
function mappingInputs(r,field) {
  const {name,parents}=meta(r),mapping=D.trial.mapping[name];
  if(!mapping)return [];
  const fields=mapping.fields[field]||[], inputs=[];
  const add=(a,k)=>{if(a&&Object.hasOwn(a,k)&&!inputs.some(([b,f])=>a===b&&f===k))inputs.push([a,k]);};
  const doses=parents.filter(a=>meta(a).name==='RAWDOSE');
  if(name==='DM'){
    for(const k of fields){
      if(['KIT','TABLETS','START','END'].includes(k))add(k==='END'?doses.at(-1):doses[0],k);
      else if(['EVENT','YEAR','MONTH','DAY'].includes(k))add(parents.find(a=>meta(a).name==='RAWDISP'),k);
      else add(parents[0],k);
    }
    return inputs;
  }
  // The mapper puts the actual observation first, followed by historical revisions and the reference dose.
  const obs=parents[0],dayField=field.endsWith('DY');
  for(const k of fields){
    if(name==='VS'&&((k==='TEMP_C'&&r.VSTESTCD!=='TEMP')||(k==='WEIGHT_KG'&&r.VSTESTCD!=='WEIGHT')))continue;
    if(k==='START'&&dayField){
      if(['CM','EC','EX'].includes(name)&&field.endsWith('STDY'))add(obs,k);
      add(doses.find(a=>+a.TABLETS>0&&a.START===M.patients[r.USUBJID].s.DM[0].RFSTDTC),k);
    }else add(obs,k);
  }
  return inputs;
}
function mappedValues(r,field) {
  return mappingInputs(r,field).map(([a,k])=>h(a.ROWID)+' · '+h(k)+' = '+h(pretty(a[k])));
}
function rootsOf(r) {
  const seen=new Set(),out=[];
  function visit(x){if(!x||seen.has(x))return;seen.add(x);const m=meta(x);if(!m)return;if(m.parents.length)m.parents.forEach(visit);else out.push(x);}
  visit(r);return out;
}
function childrenOf(r) {
  return Object.values({...M.sdtm,...M.adam}).flatMap(rows=>rows.filter(x=>meta(x).parents.includes(r)));
}
function sourceTable(parents) {
  return table(['Input record','Selected evidence','Layer'],parents.map(a=>[recordBtn(a),h(summaryRecord(a)),tag(layerLabel[groupOf(meta(a).name)],groupOf(meta(a).name))]));
}
function summaryRecord(r) {
  const name=meta(r).name, k=important(r);
  const names=({DM:['ARM','ACTARM','DTHDTC'],EX:['EXTRT','EXSTDTC','EXENDTC'],DS:['DSDECOD','DSSTDTC'],LB:['LBTESTCD','LBDTC','LBSTRESN'],GF:['GFSYM','GFSTRESC'],AE:['AEDECOD','AESTDTC','AETOXGR'],RS:['RSDTC','RSSTRESC'],ADSL:['TRT01P','TRT01A','FLT3'],ADTTE:['PARAMCD','AVAL','CNSR'],SS:['SSDTC','SSSTRESC'],RAWLAB:['REV','DRAW','RESULT','UNIT'],RAWDISP:['EVENT','YEAR','MONTH','DAY'],RAWBIO:['GENE','CALL','QC'],RAWRESP:['ASSESSED','READOUT']})[name]||[k];
  return names.map(f=>f+' '+value(f,r[f])).join(' · ');
}
function inspect(r,field=important(r)) {
  const {name,parents,detail:desc,why}=meta(r),type=groupOf(name),id=recordID(r);
  dialog(name+' · '+recordKey(r),()=>{
    const rules=D.trial.mapping[name],up=rootsOf(r),derived=why?.[field],original=mappedValues(r,field);
    const direct=parents.find(x=>Object.hasOwn(x,field)&&x[field]===r[field]);
    const context=derived|| (direct?'Carry '+meta(direct).name+'.'+field+' from '+recordKey(direct)+'.':desc);
    const next=type==='ad'&&name!=='ADSL'?[]:childrenOf(r);
    return spread(row(tag(layerLabel[type],type)+variableBtn(name,field)+`<span class="metric">${h(value(field,r[field]))}</span>`)+
      row(btn('Patient '+short(id),()=>setPerson(id),'btn mini')+btn('Open dataset',()=>jumpTable(name,id),'btn mini')))+
      `<p>${h(definition(name,field)[2])}</p>`+hint(h(context)+(derived&&derived!==desc?'<br>'+h(desc):''),type)+
      (original.length?`<div class="small mono">${original.join('<br>')}</div>`:'')+
      (rules?detail('Mapping rules',rules.rules.map(v=>'<p>'+h(v)+'</p>').join(''),type==='sd'&&original.length>0):'')+
      (type==='ad'?`<div class="small muted">${h(ruleCaption(name))}</div>`:'')+
      (parents.length?`<h3>Contributing records</h3>`+sourceTable(parents):'')+
      (type==='ad'?detail('All source records in this chain · '+up.length,sourceTable(up)):'')+
      (next.length?detail('Downstream uses · '+next.length,sourceTable(next),type==='src'):'')+
      detail('Full record · select another field',table(['Variable','Value','Meaning'],Object.entries(r).map(([k,v])=>[variableBtn(name,k),recordBtn(r,k,value(k,v)),h(definition(name,k)[2])])),!parents.length);
  });
}
function ruleCaption(n){
  return n==='ADTTE'?'Cutoff '+prefs.cutoff+' · transplant '+prefs.transplant+' · subsequent therapy '+prefs.therapy+' · missing visit '+prefs.gap+' · censor '+prefs.censor:
    n==='ADAE'?'Last dose + '+prefs.aeDays+' days · partial onset '+prefs.partial+' · worsening '+(prefs.worsening?'included':'excluded'):
    n==='ADLB'||n==='ADVS'?'Baseline '+prefs.baseline+' · window ±'+prefs.window+' days · '+prefs.tie+' tie break':
    n==='ADRS'?'Response window through trial day 60 · '+prefs.response+' response rule':'Full trial extract · study-specific derivation';
}
function records(rows,fields,options={}) {
  if(!rows.length)return '<div class="empty">No matching records.</div>';
  const name=options.name||meta(rows[0])?.name;
  return `<div class="scroll" tabindex="0"><table class="records"><thead><tr>${fields.map(k=>`<th scope="col" ${options.sort?.k===k?'aria-sort="'+(options.sort.dir===1?'ascending':'descending')+'"':''}><div>${variableBtn(name,k,!!options.name)}${options.onSort?btn(options.sort.k===k?(options.sort.dir===1?'↑':'↓'):'↕',()=>options.onSort(k),'sort','Sort '+k):''}</div></th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr>${fields.map(k=>{
    const v=r[k],txt=h(value(k,v)),flag=options.isSelected?.(r,k);
    const cls=flag?'chosen':v==null||v===''?'missing':groupOf(name)==='ad'&&derivedSet.has(k)?'derived':'';
    const click=options.onCell?()=>options.onCell(r,k,i):meta(r)?()=>inspect(r,k):()=>variable(name,k,true);
    return `<td class="${cls}">${btn(txt,click,'',''+k+' = '+pretty(v)+(DAYS.has(k)&&v!=null?' · '+value(k,v):''))}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const newGrid=t=>({t,q:'',col:'*',id:'',offset:0,sort:{k:'',dir:1},fields:ordered(t),size:12,missing:false});
let grid=newGrid('ADLB');
function jumpTable(t,id='',col='*',q='') {
  grid={...newGrid(t),id,col,q};go('datasets/'+t);
}
function filteredRows(){
  const {t,q,col,id,sort,missing}=grid,query=q.trim().toLowerCase(),fields=col==='*'?fieldsFor(t):[col];
  const a=M.tables[t].filter(r=>(!id||recordID(r)===id)&&(!missing||fields.some(k=>r[k]==null||r[k]===''))&&(!query||fields.some(k=>String(r[k]??'').toLowerCase().includes(query)||value(k,r[k]).toLowerCase().includes(query))));
  if(sort.k)a.sort((x,y)=>{
    const u=x[sort.k],v=y[sort.k];
    if(u==null||v==null)return u==null?(v==null?0:1):-1;
    return sort.dir*(typeof u==='number'&&typeof v==='number'?u-v:String(u).localeCompare(String(v),'en',{numeric:true}));
  });
  return a;
}
function gridContent(){
  const rows=filteredRows(),{t,size}=grid;
  grid.offset=Math.min(grid.offset,Math.max(0,Math.ceil(rows.length/size)-1)*size);
  const offset=grid.offset;
  const pageNum=Math.floor(offset/size)+1,last=Math.max(1,Math.ceil(rows.length/size));
  const move=to=>{grid.offset=to;refreshGrid();};
  return spread(`<span class="small muted">${rows.length?offset+1:0}–${Math.min(offset+size,rows.length)} of ${fmt(rows.length)} rows · ${grid.fields.length} columns</span>`+
    row(tag('Derived','ad')+'<span class="small missing"> Missing </span>'+btn(icon('download')+' CSV',()=>exportCSV(t,rows,grid.fields),'btn mini','Download filtered CSV')))+
    records(rows.slice(offset,offset+size),grid.fields,{sort:grid.sort,onSort:k=>{grid.sort={k,dir:grid.sort.k===k?-grid.sort.dir:1};grid.offset=0;refreshGrid();}})+
    spread(`<span class="small muted">Select a name for its definition, ↕ to sort, or a value for its sources. Dates display as ISO.</span>`+
    row((offset?btn('Previous',()=>move(Math.max(0,offset-size)),'btn mini'):'')+`<span class="small">${pageNum} / ${last}</span>`+
      (pageNum<last?btn('Next',()=>move(offset+size),'btn mini'):'')));
}
function refreshGrid(){const x=$('gridResults'),old=x.querySelector('.scroll')?.scrollLeft||0;x.innerHTML=gridContent();if(x.querySelector('.scroll'))x.querySelector('.scroll').scrollLeft=old;}
function columnsDialog(){
  const fields=ordered(grid.t), chosen=new Set(grid.fields);
  dialog('Visible columns',()=>`<p class="small muted">The CSV includes the displayed columns in their current order.</p>`+
    row(btn('All',()=>{chosen.clear();fields.forEach(f=>chosen.add(f));drawDialog();},'btn mini')+btn('Key columns',()=>{chosen.clear();fields.slice(0,8).forEach(f=>chosen.add(f));drawDialog();},'btn mini'))+
    `<div class="trio">${fields.map(f=>toggle(f,chosen.has(f),v=>v?chosen.add(f):chosen.delete(f))).join('')}</div>`+
    btn('Apply columns',()=>{if(!chosen.size){$('columnError').textContent='Select at least one column.';return;}grid.fields=fields.filter(f=>chosen.has(f));closeDlg();refreshGrid();},'btn primary')+'<span id="columnError" role="alert"></span>');
}
pageMap.datasets=()=>{
  if(arg&&Object.hasOwn(M.tables,arg)&&arg!==grid.t)grid=newGrid(arg);
  const t=grid.t,d=domainBy(t),ad=AD_SPECS[t],stage=groupOf(t);
  const set=patch=>{Object.assign(grid,patch,{offset:0});refreshGrid();};
  return titleBlock('Clinical data / '+layerLabel[stage],'Dataset explorer','Inspect a fictional record, then follow its contributors across layers.',keyButton(stage)+columnLink(t)+btn('Columns',columnsDialog)+btn('Clear filters',()=>{grid=newGrid(t);render();}))+
    box(`<div class="filterbar">${combo('Dataset',t,Object.keys(M.tables).map(k=>[k,k+' · '+tableName(k)+' ('+fmt(M.tables[k].length)+')']),v=>jumpTable(v,grid.id),'wide','datasetSelect')}
    ${combo('Participant',grid.id,[['','All participants'],...M.adam.ADSL.map(a=>[a.USUBJID,a.USUBJID])],v=>set({id:v}),'','dataPatient')}
    ${combo('Search column',grid.col,[['*','Any column'],...fieldsFor(t)],v=>set({col:v}),'','gridColumn')}
    ${input('Search values',grid.q,v=>set({q:v}),'type="search" id="gridQuery" placeholder="Text, number or date"',true,'wide')}</div>`+
    spread(row(tag(t,stage)+`<b>${h(tableName(t))}</b><small>${h(grainFor(t))}</small>`)+toggle('Contains missing',grid.missing,v=>set({missing:v})))+
    `<div id="gridResults" class="flow">${gridContent()}</div>`,'flow')+
    (ad?box(head(t+' analysis specification',link('Work through it','derive/'+t,'btn mini'))+`<p>${h(ad[3])}</p><p><b>Check</b> ${h(ad[4])}</p>`+row(ad[2].split(' ').map(k=>link(k,'datasets/'+k,'pill')).join('')),'flow'):
      d?row(link('Read '+t+' guidance','atlas/'+t)+link('Inspect source mapping','mapping/'+t)):hint('Fictional source transfer. No participant information was downloaded or imported.','src'));
};

function arrowNode(x,y,w,label,subtext,kind,fn,selected=false){
  const c='var(--'+kind+')';
  return `<g ${svgRun(fn,'Open '+label)}><rect x="${x}" y="${y}" width="${w}" height="47" rx="6" fill="var(--${kind}-bg)" stroke="${c}" stroke-width="${selected?2.4:1}"/><text x="${x+w/2}" y="${y+19}" text-anchor="middle" style="fill:${c};font-size:14px;font-weight:650">${h(label)}</text><text x="${x+w/2}" y="${y+35}" text-anchor="middle" style="fill:${c};font-size:11.5px">${h(subtext)}</text></g>`;
}
function relationMap(t) {
  const d=domainBy(t),spec=AD_SPECS[t],rawName=D.trial.mapping[t]?.source;
  const direct=spec?spec[2].split(' '):rawName?[rawName]:[];
  const related=d?.joins||[];
  const potential={TU:['ADRS'],TR:['ADRS'],FA:['ADAE'],DD:['ADTTE'],SE:['ADSL'],SV:['ADLB','ADVS'],MH:['ADSL'],EG:['ADEG'],PE:['ADPE'],TA:['ADSL'],TI:['ADSL'],TS:['ADSL'],TV:['ADLB','ADVS'],TE:['ADSL'],RELREC:['ADRS'],'SUPP--':['ADAE']};
  const targets=Object.keys(AD_SPECS).filter(k=>AD_SPECS[k][2].split(' ').includes(t));
  const down=targets.length?targets:(potential[t]||[]);
  const upstream=direct.length?direct:related.slice(0,3);
  const downstream=down.length?down:['Result'];
  const height=Math.max(142,60*Math.max(upstream.length,downstream.length)+3),y=height/2-23;
  const nodeRoute=n=>n.startsWith('RAW')?go('datasets/'+n):n==='Result'||n==='ADEG'||n==='ADPE'?dialog('Analysis use',`<p>${h(d?.analysis||spec?.[3])}</p>`):go('atlas/'+n);
  function column(nodes,x,left) {
    return nodes.map((n,i)=>{
      const yy=(height-nodes.length*60)/2+6+i*60, cl=n==='Result'?'out':groupOf(n);
      const sub=n==='Result'?'Report':cl==='src'?'Transfer':cl==='sd'?'Tabulation':targets.includes(n)?'Analysis':'Possible use';
      return `<path d="M${left?x+180:x} ${yy+23.5} C${left?235:455} ${yy+23.5} ${left?235:455} ${y+23.5} ${left?265:425} ${y+23.5}" fill="none" stroke="var(--quiet)" stroke-dasharray="${left&&!direct.length?'4 4':'none'}" ${left&&direct.length?'marker-end="url(#arr)"':left?'':'marker-start="url(#arr)"'}/>`+arrowNode(x,yy,180,n,sub,cl,()=>nodeRoute(n));
    }).join('');
  }
  return `<div class="chart"><svg class="wide" viewBox="0 0 690 ${height}" role="group" aria-label="Dataset relationships"><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="var(--quiet)"/></marker></defs>${column(upstream,8,true)}${column(downstream,502,false)}${arrowNode(265,y,160,t,'Selected',groupOf(t),()=>M.tables[t]?jumpTable(t):variable(t,Object.keys(d.vars)[0]),true)}</svg></div>`+
    `<p class="small muted">${direct.length?'Left to right · selected source context, focus dataset and analysis uses.':'Dashed lines show related domains. Right-hand examples are possible analysis uses.'} Select a node to navigate. The graph shows teaching relationships, including indirect ones. Check each derivation for actual input rows.</p>`;
}
function adSpecView(t){
  const spec=AD_SPECS[t],r=selected().analysis[t]?.[0]||M.adam[t][0],parents=meta(r).parents;
  return box(head(t+' · '+adNames[t]+' · '+spec[0],row(link('Full dataset','datasets/'+t,'btn mini')+link('Worked example','derive/'+t,'btn mini primary')))+
    `<p><b>Grain</b> ${h(spec[1])}</p><p>${h(spec[3])}</p>`+hint(h(spec[4]),'ad')+
    detail('Inspect a derivation · '+recordKey(r),sourceTable(parents)+hint(h(meta(r).detail),'ad')+records([r],ordered(t)),true)+
    detail('Variables and types',table(['Column','Type','Meaning'],ordered(t).map(k=>[variableBtn(t,k),h(definition(t,k)[0]),h(definition(t,k)[2])])),true)+
    refs(['aAdam','aTte']),'flow');
}
pageMap.atlas=()=>{
  const t=domainBy(arg)||Object.hasOwn(AD_SPECS,arg)?arg:'LB',d=domainBy(t);
  const grouped=[...new Set(domains.map(x=>x.cls))].map(c=>[c,domains.filter(x=>x.cls===c).map(x=>x.id)]);
  grouped.push(['Analysis',Object.keys(AD_SPECS)]);
  const nav=grouped.map(([c,set])=>`<div><span class="caption">${h(c)}</span>${row(set.map(k=>`<a class="pill mono${k===t?' selected':''}" href="#atlas/${h(k)}" title="${h(tableName(k)+' · '+grainFor(k))}">${h(k)}</a>`).join(''),'tools')}</div>`).join('');
  return titleBlock('Standards / reference','Domain atlas','Choose an SDTM domain or an ADaM dataset to inspect its grain, variables and relationships.',keyButton(groupOf(t))+(M.tables[t]?columnLink(t):'')+link('Version guide','sources','btn mini'))+
    `<div class="asidegrid">${box(nav,'tight flow')}<div class="flow">${!d?adSpecView(t):
    box(spread(row(tag(d.id,'sd')+tag(d.cls))+ (M.sdtm[t]?link('Open trial rows','datasets/'+t,'btn mini'):''))+
      `<h2>${h(d.title)}</h2><p><b>Grain</b> ${h(d.grain)}</p><p>${annotated(d.purpose)}</p>`+
      hint('<b>Common error</b> '+h(d.pitfall),'src')+`<p><b>Check</b> ${h(d.check)}</p><p><b>Analysis use</b> ${h(d.analysis)}</p>`,'flow')}
    ${box(head('Dataset relationships')+relationMap(t)+(d?row(d.joins.map(k=>link(k,'atlas/'+k,'pill')).join('')):''),'flow')}
    ${d?box(head('Example records',tag('Separate teaching case','src'))+records(d.rows,Object.keys(d.vars),{name:t})+
      hint(h(D.domains.coreNote),'sd')+head('Selected variable reference')+table(['Variable','Type','Core','Meaning'],Object.entries(d.vars).map(([k,[type,core,def]])=>[variableBtn(t,k,true),type,tag(core,core==='Req'?'sd':''),'<b>'+h(fieldLabel(k,true))+'</b><br>'+h(def)]))+refs(d.refs),'flow'):''}
    </div></div>`;
};
let mapIx=0,mapField='',mapSource='',mapRawField='',mapContext='';
function resetMapping(){mapIx=0;mapField='';mapSource='';mapRawField='';}
pageMap.mapping=()=>{
  const domain=Object.hasOwn(D.trial.mapping,arg)?arg:'LB',mapping=D.trial.mapping[domain];
  if(mapContext!==domain+state.person){resetMapping();mapContext=domain+state.person;}
  const rows=selected().s[domain]||[],x=rows[mapIx]||rows[0];
  const all=Object.keys(D.trial.mapping);
  const picker=box(`<div class="filterbar">${combo('Transformation',domain,all.map(t=>[t,D.trial.mapping[t].source+' → '+t]),t=>{resetMapping();go('mapping/'+t);},'wide','mapDomain')}${patientPick(resetMapping)}
   ${rows.length?combo('Target record',rows.indexOf(x),rows.map((r,i)=>[i,recordKey(r)+' · '+summaryRecord(r)]),v=>{mapIx=+v;mapSource='';mapRawField='';render();},'wide','mapRow'):''}</div>`);
  let result='';
  if(x) {
    const parents=meta(x).parents;
    if(!Object.hasOwn(x,mapField))mapField=important(x);
    const inputs=mappingInputs(x,mapField);
    const from=[...new Set(inputs.map(([,k])=>k))];
    const focused=parents.find(r=>r.ROWID===mapSource)||inputs[0]?.[0]||parents[0];
    const source=meta(focused).name;
    const rawRows=parents.filter(r=>meta(r).name===source);
    const hot=mapRawField?Object.keys(mapping.fields).filter(f=>mappingInputs(x,f).some(([r,k])=>r===focused&&k===mapRawField)):[mapField];
    const rawK=mapRawField?[mapRawField]:from;
    const moveFirst=(arr,fs)=>[...new Set([...arr.filter(k=>fs.includes(k)),...fs])];
    const rawFields=moveFirst(['ROWID',...rawK],fieldsFor(source)),toFields=moveFirst([domain+'SEQ',...hot],fieldsFor(domain));
    const targetRecords=rows.slice(Math.max(0,rows.indexOf(x)-1),rows.indexOf(x)+3);
    const setTarget=(r,k)=>{mapIx=rows.indexOf(r);mapField=k;mapRawField='';mapSource='';render();};
    const setRaw=(r,k)=>{
      let target=x;
      if(domain==='VS'&&['TEMP_C','WEIGHT_KG'].includes(k)){
        target=rows.find(v=>meta(v).parents.includes(r)&&v.VSTESTCD===(k==='TEMP_C'?'TEMP':'WEIGHT'))||x;
        mapIx=rows.indexOf(target);
      }
      mapRawField=k;mapSource=r.ROWID;
      mapField=Object.keys(mapping.fields).find(f=>mappingInputs(target,f).some(([a,key])=>a===r&&key===k))||important(target);
      render();
    };
    const sources=[...new Set(parents.map(r=>meta(r).name))];
    result=`<div class="duo stretch">${box(head(tag('Source','src')+' '+source)+
      (sources.length>1?row(sources.map(s=>btn(h(s),()=>{mapSource=parents.find(r=>meta(r).name===s).ROWID;mapRawField='';render();},'pill '+(s===source?'selected':''))).join('')):'')+
      records(rawRows,rawFields,{isSelected:(r,k)=>mapRawField?k===mapRawField&&r===focused:inputs.some(([a,key])=>a===r&&key===k),onCell:setRaw})+
      `<p class="small muted">${source==='RAWLAB'&&rawRows.length>1?'Only revision '+parents[0].REV+' supplies the result. Earlier revisions remain visible for review.':'Highlighted cells supply the selected field. The first positive dose provides the reference date for study days.'}</p>`,'flow')}
    ${box(head(tag('SDTM','sd')+' '+domain)+records(targetRecords,toFields,{isSelected:(r,k)=>r===x&&hot.includes(k),onCell:setTarget})+
    '<p class="small muted">Selected row and neighboring records. Choose a different target cell to see its inputs.</p>','flow')}</div>`+
    box(spread(row(`<b>${h(mapRawField||from.join(' + ')||'Assigned constant')} → ${h(hot.join(', ')||'No direct target')}</b>`)+recordBtn(x,mapField,'Trace this record','btn mini'))+
      (hot.length?table(['Field','Evidence','Mapped value'],hot.map(k=>[variableBtn(domain,k),mappedValues(x,k).join('<br>')||'Study constant or derived from context',h(value(k,x[k]))])):hint(source==='RAWLAB'&&focused!==parents[0]?'This earlier revision is superseded. It contributes no current result.':'This field has no direct target in the selected record. It can still support reconciliation.','src')),'flow');
  }else result=hint('This participant has no '+h(domain)+' observation. Try participant 001, or use the absence to check the population rule.','src')+btn('Use participant 001',()=>{state.person='LUMEN-301-001';resetMapping();save();render();});
  return titleBlock('Data preparation / live mapping','Source to SDTM','Select a cell in either table. Linked fields move to the left and are highlighted. The source and target keep separate record keys.',link('Python first','code','btn mini'))+picker+result+
    box(head('Mapping specification',link('Inspect '+domain,'atlas/'+domain,'btn mini'))+
      `<ol>${mapping.rules.map(r=>'<li>'+annotated(r)+'</li>').join('')}</ol>`+
      detail('Field-level crosswalk',table(['Target','Source fields','Meaning'],Object.entries(mapping.fields).map(([k,a])=>[variableBtn(domain,k),h(a.join(' + ')||'Assignment'),h(definition(domain,k)[2])])))+
      detail('Reconciliation log',M.issues.map(v=>`<p>${h(v)}</p>`).join('')),'flow');
};
const lineageChoices=[['lab','Laboratory change'],['marker','FLT3 and survival'],['os','Overall survival'],['ae','Adverse events'],['response','Remission rate']];
function lineageFor(choice,person=selected()) {
  const {a,s,analysis:ad}=person;
  let analysis,observed,source,k,field,srcField,formula,label,output,contributors=[];
  if(choice==='lab'){
    analysis=ad.ADLB?.find(r=>r.PARAMCD==='NEUT'&&r.AVISITN===29&&r.ANL01FL&&r.CHG!=null)||
      ad.ADLB?.find(r=>r.ANL01FL&&r.CHG!=null);
    if(!analysis)return null;
    observed=s.LB.find(r=>r.LBSEQ===analysis.SRCSEQ);
    k='CHG';field='LBSTRESN';srcField='RESULT';
    contributors=M.adam.ADLB.filter(r=>r.PARAMCD===analysis.PARAMCD&&r.AVISITN===analysis.AVISITN&&r.CHG!=null&&r.ANL01FL==='Y'&&r.TRT01A===a.TRT01A&&r.SAFFL==='Y');
    const sum=contributors.reduce((n,r)=>n+r.CHG,0);
    label=analysis.AVISIT+' mean change';output=fmt(sum/contributors.length,4);
    formula=analysis.PARAMCD+' · '+a.TRT01A+' actual, safety set. Sum of selected changes '+fmt(sum,5)+' / '+contributors.length+' nonmissing values.';
  } else if(choice==='os'||choice==='marker'){
    const marker=choice==='marker';
    k=marker?'FLT3':'AVAL';analysis=marker?a:ad.ADTTE.find(r=>r.PARAMCD==='OS');
    if(!analysis)return null;
    field=marker?'GFSTRESC':analysis.SRCVAR;
    observed=marker?s.GF.find(r=>r.GFSYM==='FLT3'):meta(analysis).parents[0];srcField=marker?'CALL':({SSDTC:'CONTACT',LBDTC:'DRAW',VSDTC:'OBSERVED',EXSTDTC:'START',EXENDTC:'END',PRSTDTC:'DATE',CMSTDTC:'START',RSDTC:'ASSESSED'})[field]||null;
    contributors=M.adam.ADTTE.filter(r=>r.PARAMCD==='OS'&&r.TRT01P===a.TRT01P&&(!marker||M.patients[r.USUBJID].a.FLT3===a.FLT3));
    const fit=Stats.km(contributors),at=Math.min(365,fit.last),step=Stats.at(fit,at);
    label='Survival at day '+at;output=percent(step?.S??1,1);
    formula=(marker?'FLT3-ITD '+a.FLT3+', ':'')+a.TRT01P+' planned · '+fit.N+' participants. Multiply each (1 − deaths / at risk) through day '+at+'. '+fit.steps.filter(x=>x.time<=at&&x.d).length+' event times.';
  }else if(choice==='ae'){
    analysis=ad.ADAE?.find(r=>r.TRTEMFL==='Y');if(!analysis)return null;
    k='TRTEMFL';field='AESTDTC';srcField='ONSET';observed=s.AE.find(r=>r.AESEQ===analysis.SRCSEQ);
    const st=Study.safety(M,r=>r.AEDECOD===analysis.AEDECOD)[a.TRT01A];
    contributors=st.rows;label='Term incidence';output=percent(st.n,st.N);
    formula=analysis.AEDECOD+' · '+a.TRT01A+' actual. '+st.rows.length+' emergent episodes → '+st.n+' distinct people / '+st.N+' treated.';
  }else{
    analysis=ad.ADRS.find(r=>r.PARAMCD==='RESP');observed=s.RS.find(r=>r.RSSEQ===analysis.SRCSEQ);
    k='AVALC';
    if(observed){field='RSSTRESC';srcField='READOUT';}
    else{
      // No RS record exists. Use DS to trace denominator membership, without inventing a response.
      observed=s.DS.find(r=>r.DSDECOD==='RANDOMIZED');field='DSDECOD';srcField='EVENT';
    }
    contributors=M.adam.ADRS.filter(r=>r.PARAMCD==='RESP'&&r.TRT01P===a.TRT01P&&r.ITTFL==='Y');
    const count=contributors.filter(r=>r.AVALC==='Y').length;
    label='Day-60 remission';output=percent(count,contributors.length);
    formula=a.TRT01P+' planned · '+count+' qualifying remissions / '+contributors.length+' randomized. Non-evaluable counts as no for this rate.';
    if(!analysis.SRCSEQ)formula+=' No induction assessment was recorded for this participant. DS confirms randomization and inclusion in the denominator. ADRS records N under the missing-response rule. There is no RS result to cite.';
  }
  const sources=meta(observed).parents;
  source=srcField?sources.find(r=>Object.hasOwn(r,srcField))||sources[0]:sources.find(r=>r.EVENT==='Died')||sources[0];
  if(choice==='lab')source=sources.filter(r=>r.RESULT!=null).sort((x,y)=>y.REV-x.REV)[0]||source;
  return {source,observed,analysis,k,field,srcField:srcField||important(source),formula,label,output,contributors};
}
function contributionDialog(title,rows,formula,fields=null) {
  dialog(title,()=>{
    const name=rows.length?meta(rows[0]).name:null;
    return hint(h(formula),'out')+spread(`<b>${rows.length} contributing rows</b>`+btn('Export CSV',()=>exportCSV(name||'records',rows),'btn mini'))+
      records(rows,fields||(name?ordered(name).slice(0,9):[]));
  });
}
pageMap.lineage=()=>{
  const current=lineageChoices.some(([k])=>k===arg)?arg:'lab',x=lineageFor(current);
  const top=titleBlock('Traceability / live calculation','Data lineage','Select any stage to open its evidence. Start at the result to work backward, or change the participant to trace a different observation.')+
    box(`<div class="filterbar">${patientPick()}${combo('Trace a result',current,lineageChoices,k=>go('lineage/'+k),'wide','lineageChoice')}${link('Change assumptions','derive/'+({lab:'ADLB',os:'ADTTE',marker:'ADTTE',response:'ADRS',ae:'ADAE'})[current],'btn')}</div>`);
  if(!x)return top+hint('No qualifying record for this participant. Keep that absence distinct from a zero.','src')+btn('Follow participant 001',()=>setPerson('LUMEN-301-001',route));
  const {source,observed,analysis,k,field,srcField,formula,label,output,contributors}=x;
  const list=[[source,srcField],[observed,field],[analysis,k]];
  if(current==='response'&&!analysis.SRCSEQ)list.splice(2,0,[selected().a,'ITTFL']);
  const forSurvival=current==='marker'||current==='os';
  if(current==='marker')list.push([selected().analysis.ADTTE.find(r=>r.PARAMCD==='OS'),'AVAL']);
  const results=()=>contributionDialog(label,contributors,formula,({lab:['USUBJID','PARAMCD','AVISIT','AVAL','BASE','CHG','PCHG','ANL01FL','SRCSEQ'],
    response:['USUBJID','TRT01P','PARAMCD','AVALC','ADT','SRCDOM','SRCSEQ'],ae:['USUBJID','TRT01A','AEDECOD','AESEQ','AESTDTC','ASTDT','TRTEMFL']})[current]);
  const nodes=list.map(([r,f])=>[meta(r).name,f+' · '+value(f,r[f]),groupOf(meta(r).name),()=>inspect(r,f)]);
  nodes.push([label,output,'out',results]);
  const map=`<div class="chart"><svg class="wide" viewBox="0 0 ${nodes.length*225-16} 83" role="group" aria-label="Trace linked stages">${nodes.map(([t,subtxt,cl,fn],i)=>`<text x="${i*225+101}" y="13" text-anchor="middle">${layerLabel[cl]}</text>${i?`<path d="M${i*225-21} 49h14m-6 -5l6 5-6 5" stroke="var(--quiet)" fill="none"/>`:''}${arrowNode(2+i*225,25,199,t,subtxt.length>29?subtxt.slice(0,28)+'…':subtxt,cl,fn)}`).join('')}</svg></div>`;
  return top+box(map)+box(spread(row(tag('Statistical result','out')+`<h2>${h(label)} · ${h(output)}</h2>`)+btn('Inspect contributors',results,'btn primary'))+
    `<p>${h(formula)}</p>`+(forSurvival?row(btn('Inspect risk sets',()=>openOS(current==='marker'?selected().a.FLT3:'all'),'inline-link')+
      btn('Show survival calculation',()=>survivalLedger(contributors),'btn mini')):'')+
    (current==='marker'?hint('ADSL.FLT3 selects the subgroup. Join by STUDYID and USUBJID to the OS row in ADTTE. The event date comes from clinical follow-up, independent of the assay.','sd'):'')+
    hint(h(meta(analysis).why?.[k]||meta(analysis).detail),'ad'),'flow')+
    list.reverse().map(([r,f])=>box(head(meta(r).name+' · '+tableName(meta(r).name)+' · '+recordKey(r),recordBtn(r,f,'Trace '+f,'btn mini'))+
    records([r],[f,...ordered(meta(r).name).filter(z=>z!==f)].slice(0,10))+
    `<p class="small muted">${h(meta(r).detail)}</p>`,'flow')).join('');
};
