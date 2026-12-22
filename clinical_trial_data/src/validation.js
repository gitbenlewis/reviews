/* Isolated practice fixtures. Their expected results are derived from the evidence supplied in each exercise. */
const challenges=[
 ['AE','Two raw event IDs were collected on different days and ordered by onset. Sequence starts at 1 with no gaps for this exercise.',[
 {USUBJID:'T-01',AESEQ:'1',AETERM:'Chills',AESTDTC:'2025-01-05'},{USUBJID:'T-01',AESEQ:'1',AETERM:'Fatigue',AESTDTC:'2025-01-07'}],[[1,'AESEQ','2']],
 'Duplicate key','Compare STUDYID, USUBJID and AESEQ within this study. Different source episodes require distinct record identifiers.','A duplicate key makes a source sequence ambiguous. Keep both events, regenerate sequence by the specified order and update downstream pointers.'],
 ['DM','The frozen two-row source reports Female, then Male. The study uses the SEX submission values F and M for those responses.',[
 {USUBJID:'T-01',SEX:'Female'},{USUBJID:'T-02',SEX:'M'}],[[0,'SEX','F']],
 'Invalid terminology','Check the submission value instead of the form display text.','Translate Female to F through the verified codelist. Do not infer missing sex. A free-text label can split one category into two.'],
 ['EX','The administration log confirms one uninterrupted 7-day course beginning 2025-03-10. Both endpoints count.',[
 {USUBJID:'T-03',EXSEQ:'1',EXSTDTC:'2025-03-10',EXENDTC:'2025-03-06'}],[[0,'EXENDTC','2025-03-16']],
 'Inconsistent dates','Duration = end − start + 1. Use the confirmed log to determine which field needs correction.','An end before start corrupts exposure duration and the safety window. Correct the end to 16 March with the reconciled evidence and document the query.'],
 ['ADLB','First dose 2025-05-10. Choose the latest nonmissing result strictly before dosing. Exactly one Y is allowed. Clear the other flag to an empty string.',[
 {USUBJID:'T-04',PARAMCD:'NEUT',ADT:'2025-05-06',AVAL:'1.3',ABLFL:'Y'},
 {USUBJID:'T-04',PARAMCD:'NEUT',ADT:'2025-05-09',AVAL:'0.9',ABLFL:''}],[[0,'ABLFL',''],[1,'ABLFL','Y']],
 'Incorrect baseline flag','Both records are eligible. Only one is the latest.','Select 9 May. This changes BASE from 1.3 to 0.9. Recreate CHG, PCHG, shifts and every result based on that baseline.'],
 ['LB','The DM reference date is 2025-04-10. Use the SDTM study-day convention.',[
 {USUBJID:'T-05',LBDTC:'2025-04-09',LBDY:'-1'},{USUBJID:'T-05',LBDTC:'2025-04-10',LBDY:'0'}],[[1,'LBDY','1']],
 'Study day zero','Subtract the reference date and add 1 for dates on or after the reference.','Day 1 is the reference date. Day −1 is the prior day. An off-by-one error can reclassify an assessment across a visit boundary.'],
 ['VS','The transfer audit verifies that source VITAL-006 belongs to T-06. Retain the full participant prefix and leading zero.',[
 {USUBJID:'',VSSEQ:'1',VSTESTCD:'WEIGHT',VSSTRESN:'78'}],[[0,'USUBJID','T-06']],
 'Missing required identifier','The correct participant comes from the source crosswalk. Do not borrow the neighboring ID.','A missing USUBJID breaks the subject join. Restore T-06 from the verified mapping, then check uniqueness and downstream counts.'],
 ['ADTTE','Confirmed death is 2025-02-10, before the 2025-03-01 cutoff. The two dates and AVAL below have been verified. Event = 0, censor = 1.',[
 {USUBJID:'T-07',PARAMCD:'OS',STARTDT:'2025-01-01',ADT:'2025-02-10',AVAL:'41',CNSR:'1'}],[[0,'CNSR','0']],
 'Incorrect censoring','Distinguish a date of death from a last-known-alive date.','Set CNSR to 0. Calling a documented death censored removes an event from the survival step. Confirm status coding again when passing it to statistical software.'],
 ['ADSL','The subject was randomized. The reconciled EC log says no product was taken. The safety population requires a positive dose.',[
 {USUBJID:'T-08',ITTFL:'Y',SAFFL:'Y',TRTSDT:''}],[[0,'SAFFL','N']],
 'Incorrect population flag','Test randomized status and actual exposure independently.','Keep ITTFL = Y and set SAFFL = N. Excluding a randomized nonstarter can bias efficacy, while including them in the exposure denominator dilutes safety incidence.'],
 ['ADLB','The correct source is T-09, LBSEQ 5, LBSTRESN 1.32. LBSEQ 6 is a platelet result. One record is traced here.',[
 {USUBJID:'T-09',PARAMCD:'NEUT',AVAL:'1.32',SRCDOM:'LB',SRCVAR:'LBSTRESN',SRCSEQ:'6'}],[[0,'SRCSEQ','5']],
 'Broken traceability','Resolve the pointer using subject, domain, sequence and test, then compare the value.','Set SRCSEQ to 5 and verify all source pointers after resequencing. A correct value pointing at an unrelated assay is still a review defect.']
];
let qcIndex=0,qcState={};
const qcWork=i=>qcState[i]??=( {rows:structuredClone(challenges[i][2]),verified:false,message:'',hint:false} );
function validationCase(i){
  const [name,evidence,broken,fixes,issue,hintText,explanation]=challenges[i],q=qcWork(i),keys=Object.keys(broken[0]);
  const expected=structuredClone(broken);
  fixes.forEach(([r,k,v])=>expected[r][k]=v);
  const refresh=()=>{$('qcExercise').innerHTML=validationCase(i);};
  const validate=()=>{
    const errors=q.rows.reduce((n,r,j)=>n+keys.filter(k=>r[k]!==expected[j][k]).length,0);
    q.verified=!errors;
    if(q.verified&&!state.validated.includes(i+1)){
      state.validated.push(i+1);save();
      const pill=document.querySelector('#main a[href="#validate/'+(i+1)+'"]');
      pill.textContent='✓ '+pill.textContent;
    }
    q.message=errors?errors+' cell'+(errors>1?'s are':' is')+' inconsistent with the evidence. '+hintText:explanation;
    refresh();
  };
  return spread(row(tag(name,'sd')+tag('Exercise '+(i+1)+' / '+challenges.length)+tag('Isolated copy','src'))+btn('Reset case',()=>{delete qcState[i];refresh();},'btn mini'))+
    `<h2>Reconcile this ${name} excerpt</h2>`+hint(h(evidence),'neutral')+
    table(keys,q.rows.map((r,j)=>keys.map(k=>`<input style="min-width:${Math.max(74,Math.max(broken[j][k].length,k.length)*9+28)}px" aria-label="Row ${j+1} ${k}" value="${h(r[k])}" data-input="${bind(el=>{r[k]=el.value.trim();q.verified=false;q.message='';$('qcStatus').innerHTML='';$('qcNext').hidden=true;})}">`)))+
    row(btn('Check corrections',validate,'btn primary')+btn('Diagnose',()=>{q.hint=true;refresh();},'btn')+btn('Download this copy',()=>exportCSV('exercise_'+(i+1)+'_'+name,q.rows),'btn mini'))+
    (q.hint&&!q.verified?hint('<b>'+h(issue)+'</b> '+h(hintText),'src'):'')+
    `<div id="qcStatus" role="status">${q.message?hint('<b>'+(q.verified?'Correction verified':'Try again')+'</b> '+h(q.message),q.verified?'good':'bad'):''}</div>`+
    '<div id="qcNext">'+(q.verified?btn(i+1<challenges.length?'Next exercise':'Review submission files',()=>{if(i+1<challenges.length)go('validate/'+(i+2));else go('submission');},'btn primary'):'')+'</div>'+
    detail('How to document a real finding','<p>Record the issued rule and version, affected keys, evidence, clinical impact, owner, correction or justified exception, validation rerun and reviewer-guide location. This exercise uses teaching checks with a supplied answer key. It does not run a regulatory rules engine.</p>');
}
pageMap.validate=()=>{
  qcIndex=challenges[+arg-1]?+arg-1:0;
  return titleBlock('Quality control / sandbox','Validation lab','Correct the inconsistent cells using the evidence supplied. Blank means an empty field. Edits here never affect the trial. History records cases you have solved.')+
    row(challenges.map(([k],i)=>link((state.validated.includes(i+1)?'✓ ':'')+(i+1)+' · '+k,'validate/'+(i+1),'pill '+(i===qcIndex?'selected':''))).join(''),'tools')+
    `<section id="qcExercise" class="box flow">${validationCase(qcIndex)}</section>`+
    box(head('Classify the finding before fixing it')+table(['Layer','Typical issue','Investigation'],[
      ['Structure','Required identifier absent','Inspect guide edition, data type and transport metadata.'],
      ['Meaning','Two contradictory death dates','Reconcile event evidence. Document an adjudication trail.'],
      ['Derivation','Wrong analysis flag','Trace to the SAP and independently reproduce the row selection.'],
      ['Reviewability','A valid program has an unexplained exception','Assess impact and provide representative keys in the appropriate reviewer guide.']
    ])+refs(['cRules','cTCG','cP21']),'flow');
};
const packageItems=[
 ['Study context','protocol.pdf','Study protocol','Adults with acute myeloid leukemia, two assigned arms and independent disease assessments. Compare planned treatment, schedule and follow-up against the tabulations.'],
 ['Study context','sap.pdf','Statistical analysis plan','Reconstruct overall survival by randomized arm, using reconciled death and documented follow-up. Review each secondary endpoint separately.'],
 ['Study context','csr.pdf','Clinical study report','A result in the report should trace to an output program, a selected analysis cohort, documented derivations and the original observations.'],
 ['Tabulations','acrf.pdf','Annotated case report form','Form AE, item 01 → AE.AETERM. Onset → AE.AESTDTC. The local coding workflow supplies AEDECOD. Central laboratory transfers need a separate mapping description.'],
 ['Tabulations','dm.xpt','Demographics','Review a single observation per participant, assignment versus actual exposure, trial dates and death precision.','DM'],
 ['Tabulations','lb.xpt','Laboratory test results','Compare LBORRES with standardized numeric values and inspect results with missing numeric values.','LB'],
 ['Tabulations','ts.xpt','Trial summary','A reviewer can use trial-level parameters such as study start date to determine applicable requirements. The independent domain miniature supplies example metadata.'],
 ['Tabulations','define.xml','Tabulation metadata','For LB.LBSTRESN describe its numeric type, test-specific units, conversion method, origin and any value-level distinctions.'],
 ['Tabulations','csdrg.pdf','Clinical Study Data Reviewer’s Guide','Explain transformations, omissions, cross-domain links and meaningful unresolved findings. In this case one participant received the opposite kit. Preserve and explain both arms.'],
 ['Analysis','adsl.xpt','Subject-level analysis','Account for each randomized person and all nonstarters. Reconcile actual treatment against first exposure.','ADSL'],
 ['Analysis','adtte.xpt','Time-to-event analysis','Review endpoint-specific start dates, events, censoring reasons and observation cutoffs.','ADTTE'],
 ['Analysis','define.xml','Analysis metadata','Describe PARAMCD-specific algorithms, endpoint origins, censor conventions, methods, source links and the analysis date format.'],
 ['Analysis','adrg.pdf','Analysis Data Reviewer’s Guide','Point the reviewer to the analysis populations and programs. Explain why duration of response can include a late complete remission even though the day-60 flag is N.'],
 ['Analysis','programs','Program documentation','Identify the programming language, versions, inputs, dependencies, execution order and output targets. The local examples demonstrate selected transformations only.']
];
pageMap.submission=()=>{
  const i=packageItems[+arg]?+arg:10,[section,file,title,text,t]=packageItems[i];
  const menu=['Study context','Tabulations','Analysis'].map(group=>`<div class="flow"><b>${group}</b><div>${packageItems.map(([g,f],j)=>g!==group?'':`<div style="margin-block:3px">${link(icon('file')+h(f),'submission/'+j,'btn mini mono '+(i===j?'primary':'ghost'))}</div>`).join('')}</div></div>`).join('');
  let view='';
  if(t)view=records(M.tables[t].slice(0,5),ordered(t).slice(0,9))+btn('Explore '+t,()=>jumpTable(t),'btn mini');
  else if(file==='ts.xpt')view=link('Inspect trial summary records','atlas/TS');
  else if(file==='programs')view=link('Open programming examples','code');
  else if(file==='define.xml'){
    const ana=section==='Analysis',sd=ana?'ADTTE':'LB',v=ana?'AVAL':'LBSTRESN';
    view=table(['Metadata property','Teaching value'],[
      ['Dataset / variable',variableBtn(sd,v)],['Type','Numeric in the dataset'],['Condition',ana?'PARAMCD = OS':'LBTESTCD = NEUT'],
      ['Origin','Derived'],['Method',ana?'Event or censor date − randomization date + 1':'For cells/µL divide by 1,000. Preserve the original result string.'],
      ['Lineage',ana?'DS, DM, SS, ADSL and date evidence':'Vendor accession, analyte, revision, result and unit']
    ])+'<p class="small muted">Human-readable metadata excerpt. A real Define-XML document needs resolvable identifiers, dataset references and validation against the selected schema.</p>'+refs(['sDefine']);
  }else if(i===1)view=studyNote(3,true);
  else if(i===2)view=link('Trace a statistical output','lineage/os');
  else if(i===0)view=studyNote(0,true);
  else if(i===3)view=link('Trace form inputs','mapping/AE');
  else view=hint('Example exception log · Subject 003, assignment discrepancy. Confirm kit administration with the source owner. Retain planned control and actual experimental. Reconcile analysis sets, rerun checks and explain the impact.','reg');
  return titleBlock('Regulatory review / FDA','Simulated submission','Explore selected clinical Module 5 materials by purpose. This is a logical review map, not a physical eCTD hierarchy or a package of regulatory files.',link('Diagnose errors','validate','btn'))+
    `<div class="asidegrid">${box(menu,'flow')}${box(row(tag('Module 5','reg')+tag(section)+tag(file,'sd'))+`<h2>${h(title)}</h2><p>${h(text)}</p>`+view+hint('All previews are educational. Dataset views display local rows and no XPT, XML or reviewer-guide file is being submitted.','src'),'flow')}</div>`+
    box(head('Before packaging')+`<ol><li>Confirm application, review center, study start date, supported standards and exchange format. Freeze terminology and rule versions.</li><li>Check XPORT v5 constraints, lengths, labels, missing values and read-back. Confirm metadata, annotations and program references agree with the files.</li><li>Separate technical rejection criteria from conformance findings and clinical inconsistencies. Investigate each material exception.</li><li>Reconcile independently programmed outputs with the report. Include traceability, reviewed explanations and the exact eCTD version’s required tags or document types.</li></ol>`+refs(['cTCG','cCatalog','cECTD','cPHUSE','cRules']),'flow');
};
