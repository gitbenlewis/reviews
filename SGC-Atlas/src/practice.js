function practiceIndex(kind){
  const labs=kind==='labs', items=labs?D.exercises:D.cases;
  return (labs?intro('Practice','Reproducible labs','Explore the evidence, change a condition and check your interpretation. Compare Python, R, Rust and Python + Rust on the same tables.'):
    intro('Practice','Case walkthroughs','Follow a report or examine a published claim. Each case has three decisions with explanations and links to the underlying evidence.'))+
   `<div class="cards">${items.map((r,i)=>`<a class="card" href="#${kind}/${r.id}"><span class="tag">${labs?r.id:'Case '+(i+1)} · ${fmt(r.origin)}</span>
    <h3>${fmt(labs?r.title:r.name)} ${arrow}</h3><p>${fmt(labs?r.prompt:r.lead)}</p></a>`).join('')}</div>
   <div class="actions">${labs?fileLink('SGC-examples.zip','All scripts and inputs'):anchor('labs','Reproducible labs','btn')}${anchor('chapters','Chapter index')}</div>`;
}
function cases(id,state){
  if(!id)return practiceIndex('cases');
  const c=get('cases',id), steps=D.steps.filter(r=>r.caseId===id), r=steps.find(q=>String(q.step)===(state||'1'));
  if(!c||!r)return missing();
  const base='cases/'+id+'/', last=r===steps.at(-1);
  return intro(c.origin,c.name,c.lead,'cases','Cases')+
    `<div class="tabs">${steps.map(q=>chip(base+q.step,q.step+' · '+q.title,r===q)).join('')}</div>
     <div class="reading"><article class="panel"><div class="tag">Step ${r.step} of ${steps.length}</div>
      <h2>${fmt(r.title)}</h2><p class="lead">${fmt(r.story)} ${cite(r.sources)}</p>${quiz(r)}${caseExtra(r.id)}
      ${last?`<details><summary>Case conclusion and limit</summary><p>${fmt(c.takeaway)}</p><p>${fmt(c.limit)} ${cite([...new Set(steps.flatMap(s=>s.sources.split(' ')))].join(' '))}</p></details>`:''}
      <div class="actions">${last?anchor('cases','All cases','btn'):anchor(base+(r.step+1),'Continue','btn')}
       ${r.step>1?anchor(base+(r.step-1),'Previous step'):''}</div></article>
     <aside class="rail"><div class="tag">Explore this finding</div>${anchor(r.route,routeLabel(r.route))}
     ${anchor('chapter/'+c.chapter,get('chapters',c.chapter).title)}
     <a class="textlink" href="#cases/${id}/1" data-restart>Restart case ${arrow}</a></aside></div>`;
}
function routeLabel(route){
  const [name,id]=route.split('/');
  return ({chapter:get('chapters',id)?.title,labs:get('exercises',id)?.title,types:'Compare tissue patterns',
    glands:'Find the gland',studies:'Compare study populations',hras:'Compare the two reports',downloads:'Open the downloads'})[name];
}
function labTable(title,headers,records){
  return `<div class="scrolltable" tabindex="0" role="region" aria-label="${esc(title)}"><table><caption>${esc(title)}</caption>
  <thead><tr>${headers.map(s=>`<th scope="col">${esc(s)}</th>`).join('')}</tr></thead>
  <tbody>${records.map(r=>`<tr>${r.map((s,i)=>i?`<td data-label="${esc(headers[i])}">${fmt(s)}</td>`:`<th scope="row">${fmt(s)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function flow(items){
  return `<ol class="flow">${items.map(([n,title,desc])=>`<li><strong>${esc(n)}</strong><div><b>${esc(title)}</b><p>${esc(desc)}</p></div></li>`).join('')}</ol>`;
}
function exercise(id,state){
  if(!id)return practiceIndex('labs');
  const r=get('exercises',id);
  if(!r)return missing();
  const route='labs/'+id, idx=D.exercises.indexOf(r);
  return intro(id+' · '+r.origin,r.title,r.prompt,'labs','Labs')+
    labView(id,state,route)+
    `<div class="labfoot"><div><div class="tag line">Interpretation</div><p>${fmt(r.interpretation)} ${cite(r.sources)}</p>
    ${anchor('chapter/'+r.chapter,get('chapters',r.chapter).title)}</div>
    <aside><div class="tag">Reproduce ${id}</div><p class="small">Run python3 ${id}.py or Rscript ${id}.R inside the extracted folder.</p>
    <details><summary>Expected result · ${esc(r.origin)}</summary><p class="expected">${esc(r.expected)}</p></details>
    <div class="actions">${fileLink('SGC-examples.zip','Scripts + inputs')}${r.inputs.split(' ').map(t=>fileLink(t+'.csv',t+'.csv')).join('')}</div></aside></div>
    <details><summary>Compare the code and results</summary><example-code exercise="${id}"></example-code></details>
    <div class="between">${anchor(route,'Reset exercise')}
     ${idx+1<D.exercises.length?anchor('labs/'+D.exercises[idx+1].id,'Next · '+D.exercises[idx+1].title):anchor('labs','All exercises')}</div>`;
}
function labView(id,state,route){
  const switches=(items,content)=>{
    const key=items.some(([k])=>k===state)?state:items[0][0];
    return `<section class="panel"><div class="switch" aria-label="Choose a scenario" role="group">${items.map(([k,s])=>chip(route+'/'+k,s,k===key)).join('')}</div>
     <div class="labresult" role="status">${content(key)}</div></section>`;
  };
  const result=(label,detail)=>`<h2>${fmt(label)}</h2><p>${fmt(detail)}</p>`;
  if(id==='X01')return overviewCount(state,route);
  if(id==='X02')return switches([['first','Initial records'],['repeat','Add repeat biopsy']],key=>{
    const sample=key==='first'?D.specimens.filter(r=>r.phase!=='Repeat biopsy at recurrence'):D.specimens;
    const people=new Set(sample.map(r=>r.person)), known=new Set(sample.map(r=>r.primary).filter(s=>s!=='Unknown'));
    const unknown=new Set(sample.filter(r=>r.primary==='Unknown').map(r=>r.person));
    return result(`${people.size} people · ${sample.length} specimens`,`${known.size} known primary sites. Unknown primary in ${unknown.size} person. Each row follows a specimen.`)+
     labTable('Simulated specimen history',['Specimen','Person','Primary','Sampled','Procedure'],sample.map(r=>[r.id,r.person,r.primary,r.sampled,r.phase]));
  });
  if(id==='X03')return switches([['rna','Initial RNA failed in T1'],['repeat','Repeat RNA adequate']],key=>{
    const calls=D.testing.map(r=>r[key]), positive='ETV6::NTRK3', n=calls.filter(s=>s===positive).length;
    const d=n+calls.filter(s=>s==='Negative').length;
    return result(`${n}/${d} conclusive RNA results confirm the fusion`,
      ['Negative','Failed','Not tested','Unresolved'].map(s=>s+' '+calls.filter(x=>x===s).length).join(' · '))+
      labTable('Simulated results · one specimen per row',['ID','DNA panel','IHC','Break-apart FISH','RNA'],D.testing.map(r=>[r.id,r.dna,r.ihc,r.fish,r[key]]))+
      '<p class="small">IHC measures protein staining. FISH uses probes to look for a rearrangement. The RNA column tests the named fusion. T1 can have a negative DNA panel result and a positive RNA result.</p>';
  });
  if(id==='X04')return switches([['early','Through month 18'],['late','Include month 24']],key=>{
    const visits=D.visits.filter(v=>key==='late'||v.month<=18),last=visits.filter(v=>v.distant!=='Missing').at(-1);
    return result(last.distant==='Clear'?`Censored at month ${last.month}`:`Detected at month ${last.month}`,'Months since surgery. Postoperative radiation preceded these assessments. Censoring ends observation at the last documented disease assessment when no event has been seen.')+
      labTable('Simulated follow-up · missing means no observation',['Month','Local site','Distant disease','Function'],visits.map(r=>[r.month,r.local,r.distant,r.function]));
  });
  if(id==='X05')return switches([['pfs','Six-month PFS'],['orr','Objective response']],key=>{
    const records=D.accOutcomes.filter(r=>(r.endpoint==='ORR')===(key==='orr'));
    return result(records.map(r=>r.arm+' '+r.percent+'%').join(' · '),key==='pfs'?'Published time-to-event estimates in randomized groups.':'Objective response rate in the axitinib group. No observation-arm ORR is supplied in this exercise.')+
      bars(records.map(r=>[r.arm+' · '+r.endpoint,r.percent]))+
      `<p>${fmt(get('studies','acc').population)} ${cite('acc')}</p>${anchor('studies/acc/key','Read the study design')}`;
  });
  if(id==='X06'){
    const groups=[
      ['mut','All EMC','mut','emc','HRAS-mutant cases among all cases'],
      ['q','Q61R in mutants','q61r','mut','Q61R among HRAS-mutant cases'],
      ['all','Q61R in all','q61r','emc','Q61R among all EMC'],
      ['new','De novo','denovom','denovo','HRAS-mutant cases among de novo tumors'],
      ['pa','Prior adenoma','expam','expa','HRAS-mutant cases arising in pleomorphic adenoma'],
      ['empty','Empty selection',null,null,'No cases selected']
    ];
    return switches(groups,key=>{
      const [,,n,d,label]=groups.find(g=>g[0]===key);
      return `<div class="ratioRow">${ring(n?count(n):0,d?count(d):0,label)}</div>`+
       `<p>${key==='empty'?'There is no denominator. This filter illustrates an empty selection, not a new cohort.':key==='pa'?'No mutant tumors were observed in this small stratum.':'Origin and variant are different ways of grouping these tumors.'} ${cite('emc')}</p>`;
    });
  }
  if(id==='X07')return switches([['study','Published SDC'],['h','Simulated · HRAS first'],['p','Simulated · PIK3CA first']],key=>{
    if(key==='study')return `<div class="ratioRow">${ring(count('sdcp'),count('sdcm'),'HRAS-mutant samples also had a PIK3CA alteration')}</div>
       <p>The reverse denominator is unavailable in this extracted subset. ${cite('sdc')}</p>`;
    const first=key==='h'?'hras':'pik3ca', n=D.profiles.filter(s=>s.hras&&s.pik3ca).length,d=D.profiles.filter(s=>s[first]).length;
    return result(`Simulated · ${n}/${d} (${pct(n,d)})`,`Both findings among samples with a positive ${first.toUpperCase()} call. All specimens have both tests.`)+
      labTable('Simulated samples · 1 present, 0 absent',['Sample','HRAS','PIK3CA'],D.profiles.map(r=>[r.id,r.hras,r.pik3ca]));
  });
  if(id==='X08')return switches([['A','Diploid'],['B','Three copies'],['C','Zero depth']],key=>{
    const r=get('reads',key);
    return `<div class="ratioRow">${ring(r.variant,r.depth,'informative reads support the variant')}</div>`+
      rows([['Simulated tissue',`${r.purity}% tumor cells · ${r.copies} local copies per tumor cell`],
        ['Idealized model','Assume one variant copy per tumor cell and two normal copies per non-tumor cell. Expected DNA fraction = purity / (purity × local copies + (1 − purity) × 2).'],
        ['Observed read fraction',r.depth?`${r.variant} ÷ ${r.depth} = ${pct(r.variant,r.depth)}. Sampling may deviate from the model.`:'No informative reads. A model expectation cannot replace a missing measurement.']]);
  });
  if(id==='X09')return switches([['treated','All treated'],['eval','Scan evaluable'],['combine','Combine PR and SD']],key=>{
    const d=count('eval');
    if(key==='treated')return flow([
      [count('tip'),'Treated',`${count('protocol')} on protocol + ${count('access')} through individual access`],
      [d,'Evaluable',`${count('ne')} excluded from central response assessment due to bone-only disease`],
      [count('pr'),'Partial response',`Of the other evaluable participants, ${count('sd')} had stable disease and ${count('pd')} had progressive disease.`]
    ])+`<p>Response denominator · ${d} evaluable. ${cite('hanna')}</p>`;
    if(key==='eval')return tipSummary();
    const combined=count('pr')+count('sd');
    return result(`${combined}/${d} · ${pct(combined,d)}`,`PR + SD combines two distinct outcomes. The objective response fraction remains ${count('pr')}/${d} (${pct(count('pr'),d)}).`);
  });
  return switches([['all','All tumors'],['mut','HRAS-mutant'],['selected','Table 4'],['future','Proposed study']],key=>{
    const plan=get('evidence','plan');
    if(key==='future')return result(plan.date+' · '+plan.kind,plan.detail)+note('No observed denominator',plan.limit,plan.sources);
    const items=key==='selected'?[
      [count('fitb'),'Selected for clinical benefit','HRAS-mutant solid tumors'],
      [count('fits'),'Salivary cases in this selection',`${count('fitpr')} partial response + ${count('fitsd')} stable disease`]
    ]:[
      [count(key==='all'?'fit':'fith'),'Treated',key==='all'?'All monotherapy participants':'HRAS-mutant tumors across sites'],
      [count(key==='all'?'fite':'fithe'),'Evaluable','Mixed primary sites']
    ];
    return flow(items)+note('SGC objective response rate unavailable',key==='selected'?'This table selected cases after observing benefit. It cannot provide the denominator for efficacy.':'These counts span different tumor sites. They cannot serve as the denominator for salivary cases alone.','fit');
  });
}
function bars(items){
  return `<div class="bars">${items.map(([s,v])=>`<div><b>${esc(s)} · ${v}%</b><div><span style="width:${v}%"></span></div></div>`).join('')}</div>`;
}

function caseExtra(id){
  const variants={
    'fusion-2':['Change the RNA evidence','RNA fails quality control','A later adequate test detects ETV6::NTRK3',
      'The partner is indeterminate. Only the break-apart finding is available.',
      'The later specimen supplies a named expressed fusion. Keep the earlier failed result on record.','trktest who'],
    'allele-2':['Compare the two EMC origin strata','De novo EMC','EMC arising in pleomorphic adenoma',
      `${count('denovom')}/${count('denovo')} de novo cases in the series had an HRAS mutation.`,
      `${count('expam')}/${count('expa')} cases with this precursor had an HRAS mutation. The series is too small to rule out future cases.`,'emc'],
    'duct-1':['Change the copy-number evidence','Amplification test missing','Separate assay reports amplification',
      'AR staining is reported, but the copy-number question remains open. HER2 IHC 2+ does not establish amplification.',
      'An amplification result adds a separate observation. The protein score remains 2+. Assess each study definition independently.','ar her2 herTest fher'],
    'site-3':['Change the evidence of origin','Site still uncertain','Minor gland origin established',
      'Preserve unknown origin. A parotid sampling site alone cannot establish a salivary primary.',
      'A known primary helps select a staging framework. Review the edition and extent descriptors before comparing stage groups.','parnodes v9 ajcc']
  };
  const v=variants[id];
  if(!v)return '';
  return `<details class="experiment"><summary>${v[0]}</summary>
    <fieldset><legend>${id==='allele-2'?'Published pathology series · independent of the fictional case':'Alternative fictional records'}</legend>
    ${v.slice(1,3).map((s,i)=>`<label><input type="radio" name="contrast" data-contrast="${i}" ${i?'':'checked'}>${esc(s)}</label>`).join('')}</fieldset>
    <div role="status">${v.slice(3,5).map((s,i)=>`<p ${i?'hidden':''}>${esc(s)} ${cite(v[5])}</p>`).join('')}</div></details>`;
}
