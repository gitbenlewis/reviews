// The print edition uses the same joins as the reader and spells out the default lab states.
const sheetList=[];
const groupPages=(rows,n)=>Array.from({length:Math.ceil(rows.length/n)},(_,i)=>rows.slice(i*n,(i+1)*n));
function sheet(id,tag,title,html,style=''){
  sheetList.push({id,tag,title,html,style});
}
function guideIntro(){
  sheet('cover','Reference guide','Liquid biopsy &amp; MRD',`<div class="cover-copy">
    <div class="cover-credit"><strong>Benjamin Lewis</strong> · <a href="https://gitbenlewis.github.io/reviews/">Scientific reviews</a> · <a href="https://gitbenlewis.github.io/reviews/#methodology">Methods &amp; sources</a><br>Targeted clinical review · Evidence through 29 December 2026</div>
    <h1>Liquid biopsy <em>&amp; MRD</em></h1>
    <figure class="molecules">${plasmaPlate()}<figcaption>Cell-free DNA · schematic</figcaption></figure>
    <p class="deck">A trial can assign a strategy before a test result or a treatment after detection. The point of randomization changes the comparison.</p>
    ${contrast(true)}
    <p class="cover-end">The 357 persistently negative participants were followed without randomization. They do not form the placebo group. ${refs(['imvigor011-2025','imvigor-observation'])}</p>
    <p class="fine">Each trial has its own cancer setting and outcome. Their estimates cannot rank treatments across studies. <a href="#start">Contents and methods →</a></p></div>`,'cover');
  sheet('start','Review scope','Specimens, timing and evidence',`
    <p class="deck">A liquid biopsy looks for biological material in a fluid. Cell-free DNA (cfDNA) circulates as fragments. The tumor-derived portion is circulating tumor DNA (ctDNA). ${refs(['nci-biopsy','nci-ctdna'])}</p>
    <p>Measurable residual disease (MRD) depends on the method, marker, specimen and time. It can involve molecular or cellular evidence. This guide uses clinical data for study interpretation and fictional data for calculations. ${refs(['nci-mrd','eln'])}</p>
    <div id="contents"></div>
    ${observation('Clinical interpretation','A signal in a specimen, an association with recurrence and a treatment effect require different comparisons.')}
    <p class="fine">This review of selected studies cannot interpret personal results or recommend care. Numbered links lead to the source register. Online source links need an internet connection.</p>`);
  D.units.forEach(u=>{
    const lessons=D.lessons.filter(l=>l.unit===u.id);
    sheet('unit-'+u.id,'Review  /  Biomarker studies',E(u.title),
      `<p class="deck">${E(u.summary)}</p>${lessons.map(l=>`<section class="idea"><h3>${E(l.title)}</h3>
      <p>${E(l.idea)} ${refs(l.refs)}</p></section>`).join('')}
      <div class="prompt"><b>Related analysis</b> ${E(byID(D.labs,u.lab).title)}</div>`);
  });
}
function guideModels(){
  const {zero,one,many}=ideal(1000,.001);
  sheet('sample','Sampling  /  Fictional','Count independent templates',`
    <p class="deck">Suppose a draw contains exactly 1,000 independent templates. Each has a 0.001 probability of carrying the target.</p>
    <p>Let X be the number of templates carrying the target. The binomial model counts independent opportunities. The expected count N × p equals one. An individual draw may have none.</p>
    ${samplingTree(1000,.001,zero,one,many)}
    <p class="fine">Each label gives a probability for the original draw. Zero, one and two or more divide the possible counts. The two branches on the right add up to the chance of any target, apart from rounding.</p>
    ${table('Sampling probabilities',['Event','Calculation','Probability'],[
      ['No target','(1 − p)ᴺ',pct(zero)],['Exactly one','Np(1 − p)ᴺ⁻¹ for N ≥ 1',pct(one)],['At least one','1 − P(X = 0)',pct(1-zero)],['At least two','1 − P(X = 0) − P(X = 1)',pct(many)]])}
    <h3>Twenty reads per template</h3><p>With one, five or twenty reads per original, the totals are 1,000, 5,000 or 20,000. All three refer to the same 1,000 independent templates. The chance of no target stays at ${pct(zero)}.</p>
    ${note('Boundary.','At zero templates the probability of zero targets is one. There is no specimen interpretation. Recovery, background error and actual assay validation lie outside the model.')}
    <p class="fine">Measurement definitions and assay context ${refs(['limits','imvigor-fda'])}. These probabilities are invented teaching values.</p>`);
  sheet('origin','Attribution  /  Fictional','Potential signal sources',`
    <p class="deck">A signal is present in plasma. Four different comparison records can change the interpretation without changing that observation.</p>
    ${table('Comparison specimens',['Scenario','Tumor','White blood cells'],D.teaching.origins.map(o=>[o.title,o.tumor,o.blood]))}
    ${D.teaching.origins.map(o=>`<section class="idea"><h3>${E(o.title)}</h3><p><b>${E(o.meaning)}</b> ${E(o.reason)}</p></section>`).join('')}
    <p class="fine">A clone is a population of cells descended from a common ancestor. A change shared by some white blood cells can contribute to a plasma signal. The scenarios are fictional. Matched-specimen evidence ${refs(['origin'])}.</p>`);
  sheet('time','Fictional','One person, two clocks',`
    <p class="deck">P01 had an undetected plasma result on day 30 after surgery. Day 90 passed without a collection.</p>
    ${timeline([[30,'undetected'],[90,'not_collected'],[150,'detected']],210,150)}
    <p class="fine">Open circle · undetected. Dashed ring · no sample. Filled ring · detected. Diamond · positive imaging. Other scan visits are omitted. All days are measured from surgery.</p>
    ${table('Change just one visit',['Day 90 scenario','First molecular detection','First positive scan','Interval'],[
      ['Not collected','Day 150','Day 210','60 days'],['Failed test','Day 150','Day 210','60 days'],['Undetected','Day 150','Day 210','60 days'],['Detected','Day 90','Day 210','120 days']])}
    <h3>Three distinct observation states</h3><p>A missed visit supplies no specimen. A failed test supplies no usable call despite a collection. An undetected result comes from an evaluable test. Only the last one supports a negative observation at day 90.</p>
    ${observation('Earlier detection alone cannot show benefit','Replace day 210 with a positive scan on day 120 and keep the original draws. Imaging now comes first by 30 days. Altering the observation schedule cannot tell us how long anyone lived.')}
    <p class="fine">For the time-bias concept and an example of serial observation see ${refs(['lead-bias','cosmos'])}.</p>`);
  const [base,low,partial]=D.teaching.populations;
  sheet('values','Fictional','Rebuild predictive values',`
    <p class="deck">Fix a one-year horizon. Count people with or without recurrence by the reference assessment before calculating ratios.</p>
    ${table('Independent populations · counts of people',['Scenario','Test','Recurrence','No recurrence','Unknown'],[base,low,partial].flatMap(p=>[
      [p.label,'Positive',fmt(p.tp),fmt(p.fp),fmt(p.unknownPositive)],[p.label,'Negative',fmt(p.fn),fmt(p.tn),fmt(p.unknownNegative)]]))}
    ${table('Complete follow-up',['Total','Positive predictive value (PPV)','Negative predictive value (NPV)'],[base,low].map(p=>[fmt(p.total),`${p.tp} / ${fmt(p.tp+p.fp)} = ${pct(p.tp/(p.tp+p.fp))}`,`${fmt(p.tn)} / ${fmt(p.tn+p.fn)} = ${pct(p.tn/(p.tn+p.fn))}`]))}
    <p>Among positives, PPV is the fraction with recurrence. Among negatives, NPV is the fraction free of recurrence. In the complete examples sensitivity is 80% and specificity is 95%. At lower recurrence, false positives account for more of the positive tests.</p>
    <h3>Missing one-year outcomes</h3>
    <p>In the third group of 1,000, only 830 of 875 negatives are confirmed event-free. The bounds are 830/875 to 855/875, or 94.86% to 97.71%. Excluding unresolved people could introduce bias. ${refs(['censor'])}</p>
    ${observation('Two different denominators','In the first group, 20/875 = 2.29% of people with negative results had an event. The 36.77% sampling miss concerns draws of independent templates with a fixed target probability.')}`);
  const r30=landmarkRows(30),r150=landmarkRows(150);
  sheet('landmark','Fictional','Rebuild the risk set',`
    <p class="deck">A landmark is a prespecified starting point. Include people still observed, alive and free of recurrence through that day. Then ask whether a valid draw exists.</p>
    ${table('Fictional plasma draws · days after surgery',['ID','Day 30','Day 150','Last observation'],r30.map((r,i)=>[r.id,r.status,r150[i].status,r.end]))}
    ${table('The denominator changes',['Day','Eligible','Evaluable','Detected'],[r30,r150].map((rows,i)=>[i?150:30,...['eligible','valid','hit'].map(k=>rows.filter(r=>r[k]).length)]))}
    <h3>Audit the missing information</h3><p>P04 fails testing on day 30. The second visit on day 90 has a detectable signal below reliable quantification. Neither the later result nor day 150 can repair the failed draw. P05 lacks a collection on day 150.</p>
    <p>P02 leaves follow-up on day 180, so one-year status is unknown. P07 dies before recorded recurrence, which precludes that event. Excluding a death from the landmark risk set does not settle how to analyze competing events over time. ${refs(['competing','censor'])}</p>
    ${note('Avoid using the future.','P01’s first observed detection is on day 150. Assigning “ever positive” at day 30 uses later observations and changes the opportunities for classification.')} ${refs(['guarantee'])}`);
}
function guideEvidence(){
  for(const [id,title,list] of [['plasma','Three uses of plasma DNA',D.assays.slice(0,3)],['aml','Two AML measurements',D.assays.slice(3)]]){
    sheet(id,'Definitions  /  Published definitions',title,
      (id==='aml'?`<p class="deck">Acute myeloid leukemia (AML) illustrates how method and compartment change the meaning of residual disease.</p>`:'')+
      list.map(a=>`<section class="definition"><h3>${E(a.setting)}</h3>
        <p class="small-h">${E(a.assay_version)} · ${E(a.specimen)} · ${E(a.window)}</p>
        <p>${E(a.signal)}. ${E(a.measurement.replace(/\.?$/,'.'))} ${E(a.definition)} ${refs(a.source_ids)}</p>
        <p><b>Unit</b> · ${E(a.unit)}. ${E(a.validation_context)}</p></section>`).join('')+
      (id==='aml'?note('Historical records.','Keep historical study definitions with their analyses. The ELN–DAVID 2025 update appeared in 2026 and describes its own marker-specific framework. A transcript ratio and a cellular proportion cannot share a cutoff.'):''));
  }
  sheet('groups','Study designs','Randomized populations',`
    <p class="deck">Ask what triggered assignment. A selected-positive trial cannot by itself establish the effect of offering screening to everyone.</p>
    ${table('People by study-specific group',['Study','Entry','Assay group','Randomized','Analysis'],D.studies.map(s=>[s.name,...[s.screened,s.assay_evaluable,s.randomized,s.analysis_n].map(fmt)]))}
    <p class="fine">Read across only with the study notes below and on the next pages. Columns may overlap, run in a different order or apply to just one arm. Entry includes the parent study for ALTAIR.</p>
    ${D.studies.map(s=>`<section class="mini"><h3><a href="#study-${s.study_id}">${E(s.name)}</a> · ${design[s.design]}</h3><p>${E(s.assay_note)} ${refs(s.source_ids)}</p></section>`).join('')}
    ${note('Interpretation.','Enrollment, assignment, treatment and follow-up are different events. Do not subtract one column from another without checking the population.') }`);
  sheet('worksheet','Clinical evidence','Interpreting endpoints',`
    <p class="deck">The results that follow apply to specific groups, interventions and time windows. The same trial can contribute several distinct estimates.</p>
    ${[['Comparison','A treatment contrast, a testing strategy and a comparison of marker groups estimate different effects.'],['Eligibility and assignment','The specimen, testing window and entry criteria determine who could join the trial. Randomization may occur before testing or only after a positive result.'],['Denominator','An assignment analysis includes the specified randomized population. Safety analyses can be restricted to treated participants. A follow-up report can reuse participants.'],['Endpoint and time','The event definition and starting date determine the endpoint. The cutoff and time horizon establish the period covered.'],['Estimate and uncertainty','The reference group and effect scale give direction to the comparison. Noninferiority requires a prespecified margin.'],['Clinical interpretation','Observed harms, missing outcomes and the scope of the population limit what an estimate can support.']].map(([k,v])=>`<section class="idea"><h3>${k}</h3><p>${v}</p></section>`).join('')}
    <p class="fine">A dash marks an unavailable or inapplicable count. Survival estimates and medians cannot reconstruct event counts. The evidence ZIP contains the result IDs and methods.</p>`);
  D.studies.forEach(s=>{
    const rows=D.results.filter(r=>r.study_id===s.study_id);
    sheet('study-'+s.study_id,''+design[s.design],E(s.name),`
      <p class="deck">${E(s.question)}</p><p class="small-h">${E(s.setting)} · ${E(s.registry||'Observational cohort')}</p>
      <p><b>Eligibility</b> · ${E(s.eligibility)}</p><p><b>Sampling</b> · ${E(s.sampling)}</p>
      ${participantFlow(s,s.design==='cohort'?'analysis':'random')}
      ${s.design==='cohort'?'':`<p><b>Assigned comparison</b> · ${E(s.arm)} versus ${E(s.comparator)}.</p>`}
      ${observation('Scope of inference',s.limitation)}${s.study_id==='dynamic3'?endpointBasis():''}
      <p class="fine">Reports and source locators ${refs(s.source_ids)}. See the linked outcomes on the following pages.</p>`);
    const pairs=groupPages(rows,2);
    pairs.forEach((pair,index)=>{
      sheet(s.study_id+'-result-'+index,`Outcomes ${index+1} of ${pairs.length}`,E(s.name),
        pair.map(r=>`<section class="endpoint"><h3>${E(r.endpoint)}</h3>
        <p class="small-h">${E(r.report)} &nbsp; / &nbsp; ${E(r.result_id)}</p>
        <p><b>${E(r.population)}</b> · ${E(r.horizon)}<br>Cutoff · ${E(r.cutoff)} &nbsp; / &nbsp; ${E(r.follow_up)}</p>
        ${table('Reported outcomes',['Group','Numerator','Group size','Result'],resultRows(r))}
        <p>${E(r.estimate)}. ${E(r.interval)}.${r.margin?' <b>Margin</b> · '+E(r.margin)+'.':''}</p>
        <p><b>${E(r.interpretation)}</b> ${E(r.limitation)}</p>
        <p class="fine">${paper(endpointSource(r),r.locator)} ${refs(r.source_ids)}</p></section>`).join('')+
        '<p class="fine">Dashes mark missing or inapplicable counts. The same study can appear on several pages.</p>','outcomes');
    });
  });
}
function guidePractice(){
  const cases=D.cases.cases;
  sheet('cases','Fictional records and clinical evidence','Case studies',cases.map(c=>`<section class="idea">
      <h3>${E(c.title)}</h3><p>${E(c.story)}</p>
      <p><b>${E(c.finding)}</b> ${refs(c.refs)}</p></section>`).join('')+
      '<p class="fine">The first two examples use fictional measurements. The third draws on published clinical studies.</p>');
  sheet('answers','Case studies  /  Interpretation','From evidence to inference',cases.map(c=>`<section class="idea">
    <h3>${E(c.title)}</h3><p>${E(c.interpretation)}</p><p>${E(c.key)} ${refs(c.refs)}</p></section>`).join(''));
  const c=D.cases.capstone;
  sheet('capstone','Integrated case study  /  Fictional',c.title,`<p class="deck">Unsupported claim · “${E(c.claim)}”</p>
    ${c.parts.map(p=>`<section class="mini"><h3>${E(p.label)}</h3>
    <p><b>${E(p.finding)}</b> ${E(p.explain)}</p></section>`).join('')}
    ${observation('Interpretation',c.conclusion)}<p class="fine">Time bias and comparative designs ${refs(c.refs)}</p>`);
  sheet('code','Examples  /  Fictional data','Reproducible calculations',`
    <p class="deck">The examples ZIP contains independent Python, R and Rust solutions plus a Python interface to the Rust functions.</p>
    <p>The archive includes runnable examples with their inputs, expected.tsv and instructions. The clinical trials are separate from these exercises.</p>
    ${D.exercises.map(x=>`<section class="mini"><h3>${pad(x.id)} · ${E(x.title)}</h3><p>${E(x.expected)} ${E(x.try)}</p></section>`).join('')}
    <p class="fine">The code example uses fictional participant counts. The clinical study tables use the populations in the published reports.</p>`);
}
function guideReference(){
  groupPages(D.glossary,12).forEach((entries,i)=>{
    sheet('glossary-'+i,'Reference  /  Terms','Glossary',`<div class="glossary">${entries.map(g=>`<div><b>${E(g.term)}</b> · ${E(g.definition)} <a href="#unit-${byID(D.lessons,g.lesson).unit}">${E(byID(D.units,byID(D.lessons,g.lesson).unit).title)}</a></div>`).join('')}</div>`);
  });
  sheet('methods','Scope and limitations','How we read the reports',`
    <p class="deck">This review addresses detection, prognosis and clinical utility. The search cutoff was 29 December 2026 UTC.</p>
    <h3>Selection</h3><p>We used PubMed and Europe PMC searches, named trials, registry entries, regulatory records, professional guidance and primary reports. We retained prospective studies, analytical examples and randomized comparisons that expose distinct decisions. This selection does not exhaust the literature or support a pooled estimate.</p>
    <h3>Interpretation</h3><p>We compared populations, measurement windows, intended use, reference outcomes and actions. We kept report versions separate and linked them to a single study. Selection, treatment after testing, censoring and competing events can change the interpretation. There was no duplicate systematic screening or formal certainty assessment.</p>
    <h3>What remains uncertain</h3><p>The DYNAMIC-III slides give different dates for the positive and negative groups. Neither establishes the journal cutoff. The five-year DYNAMIC mortality hazard ratio’s reference arm was unclear. Read the labeled survival percentages for direction. ${refs(['dynamic3-2025','dynamic3-fig1','dynamic3-fig2','dynamic3-asco-slide','dynamic3-esmo-slide','dynamic2-2025'])}</p>
    <p>The FDA drug-development guidance and the 2026 US regulatory decision have different purposes. Specific authorizations do not establish a general rule for other cancers, specimens or tests. ${refs(['fda-guidance','fda-action','fda-label'])}</p>
    ${note('To audit a claim.','The evidence archive contains the search log, clinical review notes, dictionary and source records. Compare the result ID with its report, analysis population and source locator. Check subsequent corrections before reuse.')}
    <p class="fine">Original illustrations and invented teaching data accompany summaries of public evidence. The cited sources retain their own rights. The source register records access levels and titles with links to the originals.</p>`);
  const lists=[D.sources.slice(0,5),D.sources.slice(5,10),...groupPages(D.sources.slice(10),4)];
  lists.forEach((sources,i)=>{
    sheet('refs-'+i,'Reference  /  Evidence through 29 December 2026','Source register',sources.map(s=>{
      const tag='['+(D.sources.indexOf(s)+1)+']';
      const identifier=s.doi?'DOI '+s.doi:s.url.replace(/^https?:\/\//,'');
      return `<article id="ref-${s.id}" class="source"><div>${tag}</div><div>
      <h3><a href="${E(s.url)}">${E(s.title)}</a></h3>
      <p>${E(s.authors)} · ${E(s.venue)} · ${s.year}</p>
      <p><b>${E(s.locator)}</b> · ${E(s.access)}. ${E(s.note)}</p>
      <a class="fine" href="${E(s.url)}">${E(identifier).replaceAll('/','/<wbr>')}</a></div></article>`;
    }).join(''),'sources');
  });
}
function makeGuide(){
  guideIntro();guideModels();guideEvidence();guidePractice();guideReference();
  document.title='Liquid biopsy and measurable residual disease | Reference guide | Benjamin Lewis';
  document.body.innerHTML=sheetList.map(({id,tag,title,html,style},i)=>`<section class="sheet ${style}" id="${id}">
      <header><a href="#start">Liquid biopsy &amp; MRD</a><span>${E(tag)}</span></header>
      <div class="paper">${i?'<h2>'+title+'</h2>':''}${html}</div>
      <footer><span>Benjamin Lewis &nbsp; / &nbsp; Reference guide</span><span>${pad(i+1)} &nbsp; / &nbsp; ${sheetList.length}</span></footer></section>`).join('');
  document.querySelectorAll('a.ref').forEach(a=>a.setAttribute('href','#ref-'+a.hash.slice('#source/'.length)));
  const contents=[['unit-1','Review','Specimens, timing, study design and inference'],['sample','Sampling','Sampling, repeated reads and attribution'],['time','Timing','Timing, predictive values and landmarks'],['plasma','Definitions','Plasma and leukemia measurements'],['groups','Trials','Assignment, endpoints and clinical reports'],['cases','Case studies','Examples and interpretation'],['code','Examples','Fictional inputs and expected results'],['glossary-0','Glossary','Definitions and related topics'],['methods','Methods','Selection, rights and limitations'],['refs-0','Sources','Access levels and source locations']];
  $('#contents').innerHTML=contents.map(([id,k,v])=>`<a href="#${id}"><b>${k}</b><span>${v}</span><b>${pad(sheetList.findIndex(s=>s.id===id)+1)}</b></a>`).join('');
  for(const a of document.querySelectorAll('a[href^="#"]')){
    if(!document.getElementById(a.hash.slice(1)))throw Error('Unknown destination '+a.hash);
  }
  return sheetList.length;
}
function fitGuide(){
  return [...document.querySelectorAll('.sheet')].map((p,i)=>{
    const paper=p.querySelector('.paper');
    const end=p.querySelector('footer').getBoundingClientRect().top;
    let size=18;
    while(size>=13.75){
      paper.style.fontSize=size+'px';
      if(paper.getBoundingClientRect().bottom<end-9)break;
      size-=.25;
    }
    if(size<13.75||paper.scrollWidth>paper.clientWidth+1||p.scrollHeight>p.clientHeight+1)throw Error('Page does not fit: '+p.id+' ('+paper.scrollHeight+' px)');
    return {id:p.id,page:i+1,px:size,used:Math.round(paper.offsetHeight/(end-paper.getBoundingClientRect().top)*100)};
  });
}
