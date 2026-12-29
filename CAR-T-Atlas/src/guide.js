// All chapter text and illustrations come from the reader.
function makeGuide(){

  const sheets=[],used=new Set(),f=A.flow;
  const part=x=>'Part '+numerals[x]+' · '+A.parts[x-1].title;
  const add=(id,section,body,cls='')=>sheets.push({id,section,body,cls});
  const groups=(list,size)=>Array.from({length:Math.ceil(list.length/size)},(_,i)=>list.slice(i*size,i*size+size));
  const go=(id,text)=>`<a href="#${id}">${esc(text)}</a>`;
  const list=arr=>`<div class="lines">${arr.map(([id,t,num])=>`<div><a href="#${id}">${num?`<b>${num}</b>`:''}${esc(t)}</a><a href="#${id}" data-page="${id}"></a></div>`).join('')}</div>`;
  const title=(e,t)=>`<div class="eyebrow">${esc(e)}</div><h1>${esc(t)}</h1>`;
  const lead=t=>`<p class="lead">${esc(t)}</p>`;
  const prose=t=>`<p class="prose">${esc(t)}</p>`;
  const call=(t,v,limit=false)=>`<div class="call${limit?' amber':''}"><b>${esc(t)}</b> ${esc(v)}</div>`;
  const cite=ids=>`<div class="refs"><b>Sources</b> ${unique(ids).map(id=>{
    if(!srcMap.has(id))throw Error('Unknown citation '+id);
    used.add(id);return go('source-'+id,id);
  }).join(' ')}</div>`;
  const fig=c=>`<figure>${chapterPlate(c)}<figcaption><span class="tag">Plate ${pad(c.id)}</span>${esc(c.caption)}</figcaption></figure>`;
  const check=(q,i)=>`<div class="check"><p><b>${i+1}.</b> ${esc(q.question)}</p><div class="inline">${q.options.map((v,j)=>`<span><b>${'ABC'[j]}</b> ${esc(v)}</span>`).join('')}</div></div>`;
  const plainTable=(headers,rows)=>`<table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${esc(row[0])}</th>${row.slice(1).map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  add('cover','Cellular immunotherapy',title('Illustrated guide · Benjamin Lewis','CAR-T therapy')+lead('The patient journey, the technology and the evidence')+
    `${$('#cover').innerHTML}<div class="end"><span>40 chapters · 8 cases · 12 labs</span><span>29 December 2026</span></div>
    <p class="small">Systematic review in progress. The cover illustrates receptor recognition. It is a conceptual drawing.</p>`,'front');
  add('contents','Guide to the atlas',title('Reader’s guide','Contents')+
    lead('Start with Mina’s referral. Then use a case, an experimental design or a clinical question to choose your next chapter.')+
    list([['journey','A short path for patients and families'],['directory-1','Chapter directory'],['ch-1','Forty illustrated chapters'],['case-1','Eight case discussions'],['dimensions-1','Sixteen questions about a technology'],['multi','Five meanings of dual targeting'],['findings-1','Twelve key findings'],['intervals','When does the clock start?'],['evidence-1','Randomized comparisons'],['early','Myeloma and early risk'],['registry','Regulatory decisions by date'],['review','Methods, selection and uncertainty'],['direct','Direct comparisons, stopped trials and source checks'],['labs-1','Twelve evidence labs'],['exercise','Reproduce the calculations'],['answers-1','Question and case answer key'],['terms-1','Glossary'],['index-1','Linked sources']])+
    call('How to navigate.','Use section titles, page numbers and source IDs as links. Each page has a route back here. In the evidence index, a report title opens the source online.')+
    `<p class="note">Use the digital reader for the searchable inventory, individual study observations and screening records. This printable companion has a selection of the evidence.</p>`);
  add('journey','A short path for patients and families',title('Start here','What would happen next?')+
    lead('Mina is a fictional young adult whose leukemia has returned. She wants to understand what happens between a referral and the day someone receives CAR T cells.')+
    `<h3>First, what is the treatment?</h3>`+
    prose('T cells are part of the immune system. A chimeric antigen receptor, or CAR, helps a T cell recognize a specific feature on another cell. Some healthy cells can carry the same feature.')+
    fig(A.chapters[0])+
    `<h3>Who is in the headline number?</h3>`+
    prose('In the original ELIANA paper, 61 of 75 recipients had a remission within three months. Start at enrollment, and the count is 61 of 92. The 17 people who did not reach infusion help explain the difference. Neither fraction predicts what will happen to Mina.')+
    cite(A.chapters[0].refs.concat(['C1']))+
    `<h3>Questions to take to the care team</h3>`+
    `<p>What would happen while I wait? How many people in the study had a situation like mine? When did the researchers start counting? What follow-up, support and contact arrangements are available?</p>
    <p class="small">${go('ch-3','The wait')} · ${go('ch-21','What remission means')} · ${go('ch-31','Safety and follow-up')} · ${go('case-1','Mina’s case')}</p>`+
    call('Personal decisions.','This review cannot assess symptoms, choose a product or establish eligibility. Bring individual questions and the current local treatment information to your care team.',true));
  groups(A.parts,4).forEach((set,i)=>add('directory-'+(i+1),'Navigation',title('Course directory · '+(i+1)+' of 2',i?'Reading the evidence':'From the person to the product')+
    set.map(p=>`<h2>${esc(part(p.part))}</h2>${list(A.chapters.filter(c=>c.part===p.part).map(c=>['ch-'+c.id,c.title,pad(c.id)]))}`).join(''),'directory'));
  for(const c of A.chapters){
    add('ch-'+c.id,'Chapter '+pad(c.id)+'   /   Part '+numerals[c.part],title(part(c.part),c.title)+lead(c.lead)+prose(c.text)+fig(c)+prose(c.more)+
      `<p class="note"><b>Closer look.</b> ${esc(c.detail)}</p>`+
      call('Evidence limit.',c.limit,true)+cite(c.refs)+
      `<p class="small">${go('case-'+c.part,'Try the case')} · ${go('answers-'+c.part,'Check your answers')}</p>`+
      c.quiz.map(check).join(''),'lesson');
  }
  for(const c of A.cases){
    add('case-'+c.part,'Case '+numerals[c.part]+'   /   Fictional scenario',title(part(c.part),c.title)+lead(c.story)+
      `<h3>One reading</h3>${prose(c.current)}<h3>Another reading</h3>${prose(c.alt)}`+
      call('A defensible interpretation.',c.decision)+cite(c.refs)+`<h3>Test the claim</h3>`+c.quiz.map(check).join('')+
      `<p class="small section">${go('answers-'+c.part,'Read the answers')} · ${go('ch-'+(5*c.part-4),'Revisit this part')}</p>`,'case');
  }
  groups(A.axes,2).forEach((set,i)=>add('dimensions-'+(i+1),'Technology map · '+(i+1)+' of 8',title('Two questions about a design',set.map(a=>a.title).join(' / '))+
    set.map(a=>`<section class="feature"><div class="tag">Dimension ${pad(a.id)}</div><h2>${esc(a.question)}</h2>
    <p>${esc(a.summary)}</p><p>${esc(a.example)}</p>${call('Limit.',a.limit,true)}${cite(a.refs)}</section>`).join(''),'design'));

  add('multi','Comparing technologies',title('Worked comparison','What does “dual” count?')+
    lead('Start by counting antigens, then receptors, populations and planned administrations. These five strategies answer different questions.')+
    fig(A.chapters[12])+
    plainTable(['Example','Antigens','Receptors','Delivery'],multiDesigns.map(row=>[variants.get(row[0]).name,row[2],row[3],row[5]]))+
    `<p>A binding site is not necessarily a separate antigen. Two target names do not show that two receptors occur on every cell. A planned second infusion may never occur.</p>`+
    call('A change in denominator.',multiDesigns[4][6])+cite(multiDesigns.flatMap(x=>x[7])));
  groups(A.findings,2).forEach((set,i)=>add('findings-'+(i+1),'Findings · '+(i+1)+' of '+Math.ceil(A.findings.length/2),
    title('Interim review · read the source',set[0].group)+
    set.map(x=>`<section class="feature"><h2>${esc(x.title)}</h2>${prose(x.text)}${call('What this means.',x.meaning)}${cite(x.refs)}</section>`).join(''),'design'));
  add('intervals','Comparing evidence',title('The access question','When does the clock start?')+
    lead('Treatment may be discussed at referral, approved later and received much later. A short clock can leave out a long part of the journey.')+
    fig(A.chapters[18])+
    plainTable(['Cohort','Start','End','Median'],intervals.map(r=>[r[1],r[2],r[3],r[4]]))+
    prose('The UK evaluation used panel approval. In ELIANA enrollment occurred after the collected material had been accepted. ZUMA-7 measured delivery and BELINDA measured infusion. None of these rows supplies a matched comparison of manufacturing speed.')+
    call('Do not subtract the medians.','A person who never receives an infusion is missing from time-to-infusion summaries among recipients. A delivery date alone does not give the clinical wait.',true)+cite(intervals.map(r=>r[5])));
  const trials=unique(A.contrasts.map(r=>r.study));
  for(const [i,group] of groups(trials,2).entries()){
    add('evidence-'+(i+1),'Clinical evidence · '+(i+1)+' of 4',title('Randomized trials · selected outcomes',group.map(id=>studies.get(id).name).join(' and '))+
    group.map(id=>{
      const trial=studies.get(id),rows=A.contrasts.filter(r=>r.study===id);
      return `<section class="feature"><div class="tag">${esc(trial.disease)}</div><h2>${esc(trial.name)}</h2><p>${esc(trial.population)}</p>
      <p class="note">${esc(trial.intervention)} versus ${esc(trial.comparator)}</p>`+
      plainTable(['Endpoint','HR (95% CI)','Analysis'],rows.map(r=>[resultTitles[r.result],r.hr+' ('+r.low+'–'+r.high+')',r.estimate]))+
      rows.map(r=>`<p><b>${esc(r.result)}.</b> ${esc(r.reason)}</p>`).join('')+cite([...rows.map(r=>r.ref),...(id==='zuma-7'?['D5','D6']:[])])+'</section>';
    }).join('')+
    (group.length===1?`<h2 class="section">Reading the hazard ratios</h2>${prose('A hazard ratio below one favors a lower event rate for the cellular strategy under the stated model. Confidence intervals reflect model assumptions and sampling uncertainty. Read overall survival separately from progression or event-free survival. Switching-adjusted analyses use additional assumptions.')}`:'')+
    call('Interim comparison.','These are separate clinical questions. The atlas gives outcome definitions, sponsor disclosures and preliminary bias assessments. No pooled estimate or product ranking is justified.',true),'clinical');
  }
  add('early','Reading the evidence',title('Multiple myeloma','When did the early events occur?')+
    lead('Assigning someone to a CAR-T strategy starts a clock. Some people will become too unwell to receive the planned infusion.')+
    plainTable(earlyColumns,earlyEvents())+
    prose(earlyCaution)+cite(['C16','C18','C120'])+
    `<h3>The first eight weeks of CARTITUDE-4</h3>`+
    prose('All 22 early progressions or deaths in the cilta-cel group occurred before infusion. The trial kept participants in their assigned groups. Its primary test gave zero weight to events during those first eight weeks. A second analysis counted events across the full follow-up.')+
    plainTable(['Analysis of progression or death','Hazard ratio','95% confidence interval'],[['Weighted','0.26','0.18–0.38'],['Unweighted','0.40','0.29–0.55']])+cite(['C18'])+
    `<h3>What changed later?</h3>`+
    prose('The second interim survival analysis of CARTITUDE-4 favored assignment to cilta-cel. KarMMa-3 showed longer progression-free survival with ide-cel, but the interim overall survival comparison remained uncertain. Subsequent treatment complicates the interpretation.')+cite(['C14','C15','C19'])+
    call('Read each clock separately.','A later benefit can coexist with early risk. An analysis starting at infusion misses people who never reached that point.',true));
  add('registry','Product records',title('A worked regulatory history','One product, several decisions')+
    lead('Breyanzi is the trade name for lisocabtagene maraleucel. Follow the indication and jurisdiction as well as the date.')+
    ['R22','R23','R24','R25','R32','R12'].map(r=>{
      const d=A.decisions.find(x=>x.ref===r);
      return `<div class="def"><b>${esc(d.first)} · ${esc(d.country)} · ${esc(d.stage)}</b><p class="small">${esc(d.body)}</p>${cite([r])}</div>`;
    }).join('')+
    call('First authorization or later change?','For the EU summary, the date marks the first authorization. The scope shown includes later indications. Always consult the current local product information.',true));
  add('review','Interim systematic review',title('29 December 2026 · Local protocol','Which evidence is here?')+
    lead('Track A asks which CAR-T designs have been described or tested. Track B asks what happened to referred or treated people. A report can contribute to both.')+
    `<p>After exploratory reading we wrote an unregistered protocol. We searched PubMed, Europe PMC, ClinicalTrials.gov, the historical EU register, dissertations and citations. We also checked individual products, corrections, regional sources and official decisions.</p>`+
    plainTable(['Discovery step','Count'],[
      ['Retrieved occurrences across '+f.blocks+' blocks',count(f.hits)],['Distinct identifiers after repeat hits',count(f.identifiers)],['Indexed report keys after provisional DOI matching',count(f.indexed_report_keys)],['Additional keys from other routes',count(f.additional_report_keys)],['Report keys across all routes',count(f.report_keys)],['No eligibility decision',count(f.status.unreviewed)]])+
    `<p>The public archive retains strategies, amendments, records, full-text exclusions and unresolved items. A report key can refer to a registration, a paper, a notice or a source document. It does not identify an independent group of people.</p>`+
    `<h3>What has been screened?</h3><p>AI reviewers made separate initial decisions on ${count(f.priority)} priorities. They agreed on ${count(f.priority_agree)}. An additional ${count(f.title_screen.pairs)} pairs of title judgments guide later retrieval. The ${count(f.recovered)} recovered citations have their own log. Neither complete double extraction nor independent human review has been achieved.</p>`+
    call('Coverage is incomplete.','Many reports still await an eligibility decision. Commercial databases, non-English reports, proceedings, patents, full texts and unpublished outcomes remain gaps. We cannot establish that every design or study is represented.',true));
  add('synthesis','Reading the evidence',title('Synthesis without pooling','What can we conclude?')+
    lead('The clinical comparison is a strategy for a specific population. A receptor feature is just one of many differences between trials.')+
    plainTable(['Disposition','Report keys'],Object.entries(f.status).map(([k,n])=>[statusNames[k]||k,count(n)]))+
    `<p>Among the keys used for evidence, ${f.use.A} cover technology alone, ${f.use.B} clinical outcomes alone and ${f.use['A+B']} both. Selected abstracts contribute provisional evidence. A preliminary map entry indicates further assessment without a fully extracted profile.</p>
    <h3>Separate units</h3><p>${f.profiles} technology profiles include product versions, treatment sequences, disease settings, models and boundary comparisons. The ${f.clinical_profiles} clinical profiles contain ${f.outcomes} observations. Follow-up reports and subsets can share participants.</p>
    <h3>Read beyond the point estimate</h3><p>Check the assignment rule, missing participants, treatment changes, outcome definition and reporting plan. The review has preliminary assessments of these issues. Formal risk-of-bias assessment and certainty grading remain incomplete.</p>`+
    call('No combined effect.','Populations, comparators, time origins and endpoints differ. The review does not pool these estimates. An observational comparison can reflect who received a particular treatment.'));

  add('direct','Reading the evidence',title('Direct comparisons','What was randomized?')+
    lead('Read the assigned groups first. Then check who reached treatment and which part of care differed.')+
    `<h3>Two CD19 products in a small pilot</h3>`+
    plainTable(['Ho et al.','Group A','Group B'],[['Assigned','7','8'],['Infused','6','8'],['Complete remission at day 28 among infused people','5 of 6','8 of 8']])+
    prose('One participant in group A had no detectable marrow blasts before infusion. Leaving that person out changes the original comparison. The small groups differ by just a few observations.')+cite(['C135','C136'])+
    `<h3>Two trials of additional treatments</h3>`+
    prose('In the NKTR-255 trial, central review at six months identified complete responses in 8 of 11 assigned to active treatment and 2 of 4 assigned to placebo. Verify the paper’s analysis set against the registry. In the itacitinib study, 4 of 23 versus 13 of 23 developed at least moderate cytokine release syndrome within 14 days. The studies ask different questions about response and harm.')+cite(['C137','C138','C139','C140','C147'])+
    `<h3>When a clinician selected the product</h3>`+
    prose('Four-center and electronic-record analyses of large B-cell lymphoma compared products in routine care. Clinical reasons for selecting one treatment, missing information on disease burden and different definitions of toxicity could change the apparent differences.')+cite(['C130','C131'])+
    call('Look for a common comparison.','Two records may include people from the same hospitals. The reviews of the same product are not automatically independent.',true));
  add('stopped','Reading the evidence',title('Interpreting negative evidence','Why did a trial stop?')+
    lead('Toxicity, a low chance of meeting the study goal and loss of funding have different meanings for the next patient.')+
    `<h3>Toxicity and short responses</h3>`+
    prose('In the CD30 trial of 5F11-T cells, nine of 21 people responded. Five needed at least 30 days to recover from severe blood count suppression. Two developed life-threatening sepsis. Toxicity stopped the trial. In an earlier CEACAM5 trial, none of 14 recipients had an objective response and all four in the final cohort had respiratory toxicity.')+cite(['C151','C154'])+
    `<h3>A low chance of reaching a trial goal</h3>`+
    prose('The defibrotide study passed its first stopping check. With 20 evaluable participants, the authors judged the planned goal unlikely and closed enrollment. A statistical adjustment accounts for the earlier look at the data.')+
    plainTable(['Neurotoxicity by day 30','Result'],[['Any grade, observed','10 of 20 (50%)'],['Grade 3 or higher, observed','5 of 20 (25%)'],['No neurotoxicity, adjusted','51% (90% CI 36–66%)'],['Any grade, complement of adjusted estimate','49%']])+cite(['C152'])+
    `<h3>A funding decision</h3>`+
    prose('The intravenous cMET study lists a halt in funding. Among seven treated participants, four had stable disease and three had progression at day 25. The related intratumoral trial has a separate identifier.')+cite(['C156','C157','C158'])+
    call('Read the primary source.','Neither an early stop nor a registry status on its own tells us what happened to participants.',true));
  add('checks','Reading the evidence',title('Source comparison','Why do the numbers differ?')+
    lead('A second extraction reproduced all the hazard ratios and confidence limits in the seven-trial table. We also checked how the reports counted events.')+
    `<h3>ZUMA-7 · one event, two categories</h3>`+
    plainTable(['First events in the axi-cel group','Statistical review','Approval summary'],[['Progression','82','82'],['Stable disease by day 150','4','4'],['New treatment','9','11, including retreatment'],['Retreatment','2','Grouped above'],['Death','11','11'],['Total','108','108']])+
    prose('Both documents give 144 events in the comparison group. The more detailed classification accounts for the difference without changing the event-free survival estimate.')+cite(['C8','C9','D7'])+
    `<h3>When the same ratio has different precision</h3>`+
    prose('The earlier overall survival analysis after 153 deaths gave a hazard ratio of 0.730 (95% CI 0.530–1.007). The later published analysis after 177 deaths gave 0.73 (0.54–0.98). The registry fields match the earlier numbers. The later statistical boundary belongs to the later analysis.')+cite(['D5','D6','C10'])+
    `<h3>CARTITUDE-4 · early events affect the question</h3>`+
    prose('The weighted primary analysis assigned zero weight to the first eight weeks. It gave a progression-free survival hazard ratio of 0.26 (95% CI 0.18–0.38). The unweighted analysis gave 0.40 (0.29–0.55).')+cite(['C18'])+
    call('Preserve the analysis rule.','These reports evaluate treatment strategies. Neither estimate isolates what a particular receptor feature caused.'));
  const lessons=[
    ['Change the time origin.','Ten referrals, eight enrollments, seven collections and five infusions. The treatment fractions start at 50%, 62.5%, 71.4% or 100%, depending on entry. Among recipients the median waits from the first three milestones are 31, 27 and 25 days.','A recipient-only waiting time omits the people who never reached infusion.',[]],
    ['Hold the response count fixed.','The same 61 remissions yield 81.3% of 75 infused and 66.3% of 92 enrolled. The paper reports 81% (95% CI 71–89%) and 66% (56–76%). Of 17 absent at infusion, seven had product issues, seven died and three had an adverse event that prevented infusion. The US analysis has 52 of 63, or 83% (71–91%).','The two analyses concern overlapping groups. Do not combine their numerators.',['C1','R33']],
    ['Locate each region.','A binding region faces outward. A hinge connects it to a membrane anchor. CD3 zeta and the extra signal lie on the inside. In this example the latter is 4-1BB.','The picture does not measure how far the receptor reaches or how it moves.',['T4']],
    ['Count each kind of unit.','Read the five examples in the design comparison. Four address two targets. The example with two BCMA binders addresses one antigen. Two separate administrations also carry a risk that the second is never given.','Target count alone does not tell you how many cells carry each receptor.',['T1','D4','T13','T15','T16','T17']],
    ['Start from evidence stage.','In the reader choose an origin, such as autologous, then require a human study. Compare the list with one restricted to animal models. Open the cited field to check what was actually observed.','A count describes the entries reviewed. It cannot estimate the prevalence of a design in clinical use.',[]],
    ['Align both ends.','Compare the ELIANA enrollment clock with the ZUMA-7 delivery clock. Neither measures a patient’s journey from the first referral. None of the four clinical medians on the interval page shares both endpoints with another.','A missing interval differs from an inapplicable one.',['C1','C4','C9','C48','C24']],
    ['Keep stable disease constant.','A person with no response and no other event through day 70 can meet the TRANSFORM rule. The BELINDA scan window opens on day 71. ZUMA-7 counts best stable disease by day 150. A death on day 30 counts in all three.','An event definition is part of the comparison.',['C4','C9','C12']],
    ['Follow eight fictional responders.','At month 12, three of six people with known status remain in response. Kaplan–Meier uses each risk set. At months 2, 5 and 8 there is one event among eight, six and four at risk. Multiply 7/8 × 5/6 × 3/4 to obtain 54.6875%.','The two people who never responded have no response duration.',[]],
    ['Switch the unit of harm.','In the fictional eight-person data, by day 30 there are five episodes among four people. By day 100 there are eight episodes among five people. One person contributes two separate severe episodes.','A severe episode and a regulatory serious event are different classifications.',[]],
    ['Compare like with like.','Fictional visit means differ by 22.5 points. The paired change is 8 points among the five people who completed both visits. In ELIANA, 30 of 37 crossed the improvement threshold. Counting all missing changes as failures gives 30 of 50.','The missing responses are not known. A sensitivity analysis changes assumptions, not the underlying observations.',['S1']],
    ['Check a later decision.','The US accelerated follicular lymphoma indication in May 2024 changed to traditional approval in February 2026. Another decision in December 2025 addressed marginal zone lymphoma.','Always match the diagnosis to the relevant decision.',['R22','R24','R25']],
    ['Read the evidence trail.','BELINDA did not demonstrate event-free superiority. The 95% interval for the HR of 1.07 extended from 0.82 to 1.40. A separate receptor model shows how a change in a laboratory signal can differ from a change in immediate cell killing.','An uncertain superiority result does not establish equivalence. An experimental readout cannot predict a clinical event rate.',['C4','T48']]
  ];
  groups(lessons,2).forEach((set,i)=>add('labs-'+(i+1),'Evidence labs · '+(i+1)+' of 6',title('Exercises and worked interpretations','Labs '+pad(i*2+1)+' and '+pad(i*2+2))+
    set.map(([ask,answer,limit,ids],j)=>{
      const k=i*2+j,[label,action,tag,ch]=labData[k];
      return `<section class="feature"><div class="tag">${pad(k+1)} · ${esc(tag)}</div><h2>${esc(label)}</h2>
      <p class="question">${esc(action)}</p><p><b>${esc(ask)}</b> ${esc(answer)}</p>`+call('Interpretation.',limit)+
      (ids.length?cite(ids):'')+`<p class="small">${go('ch-'+ch,'Revisit chapter '+pad(ch))}</p></section>`;
    }).join(''),'labs'));
  add('exercise','Working with the archive',title('Six reproducible calculations','Try it with the tables')+
    lead('Extract the exercises ZIP. The first three tables describe published reports or designs. The last three contain separate fictional examples.')+
    plainTable(['Input table','Reproduce this result'],[
      ['remission.csv','61/75 differs from 61/92. The label counts 52 of 63.'],['reports.csv','Ten reports refer to four studies. Two reports use survey subgroups.'],['features.csv','Five selected examples have eleven memberships. A profile can belong to several categories.'],['flow.csv','Five fictional recipients reach infusion. Change the origin to see the median waiting time change.'],['km.csv','Fictional twelve-month estimates are 50% with known status and 54.6875% by Kaplan–Meier.'],['surveys.csv','Five fictional pairs improve by 8 points on average. The visit means differ by 22.5 points.']])+
    `<h3>Use the same input folder</h3><p>Run <code>python3 analysis.py</code> or <code>Rscript analysis.R</code>. For Rust and Python + Rust, follow the README setup and run either command below. Compare the output with <code>expected.tsv</code>.</p><p><code>cargo run --locked --manifest-path rust/Cargo.toml</code><br><code>python3 -B python_rust.py</code></p>`+
    call('Audit an example.','Match each report or technology ID to sources.csv. In the separate evidence archive, open report_links.csv and the study or technology tables to see where observations came from.')+
    cite(['C1','R33','T1','T13','T15','T16','T17']));
  for(const p of A.parts){
    const pack=[...A.chapters.filter(c=>c.part===p.part),A.cases[p.part-1]];
    add('answers-'+p.part,'Answer key · Part '+numerals[p.part],title('Check your reasoning',p.title)+pack.map(c=>`<section class="answer">
      ${go(c.id?'ch-'+c.id:'case-'+c.part,(c.id?pad(c.id):'Case')+' · '+c.title)}
      ${c.quiz.map((q,i)=>`<p><b>${i+1}${'ABC'[q.correct]}</b> ${esc(q.why)}</p>`).join('')}</section>`).join(''),'answers');
  }
  const terms=[...A.glossary].sort((a,b)=>a.term.localeCompare(b.term,'en'));
  groups(terms,8).forEach((rows,i)=>add('terms-'+(i+1),'Glossary',title('Glossary · '+pad(i+1),rows[0].term+' to '+rows.at(-1).term)+rows.map(g=>
    `<div class="def"><b>${esc(g.term)}</b> ${esc(g.meaning)} ${go('ch-'+g.chapter,'Ch. '+pad(g.chapter))}</div>`).join(''),'terms'));
  const refsSorted=Array.from(used,id=>srcMap.get(id)).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
  const grouped=[[]];
  let length=0;
  for(const item of refsSorted){
    const cost=item.title.length+item.locator.length+item.kind.length+item.author.length+128;
    if(length+cost>2240||grouped.at(-1).length>=7){grouped.push([]);length=0}
    grouped.at(-1).push(item);length+=cost;
  }
  grouped.forEach((set,i)=>add('index-'+(i+1),'Source index · '+(i+1)+' of '+grouped.length,title('Reports cited in this guide',set[0].id+' to '+set.at(-1).id)+
    set.map(s=>`<div id="source-${s.id}" class="reference"><div class="key">${s.id}</div><div>
    <a href="${esc(s.url)}">${esc(s.title)}</a>
    <p class="meta">${esc(s.author)} · ${esc(s.year)} · ${esc(s.kind)}${s.pmid?' · PMID '+s.pmid:''}</p>
    <p class="locator">${esc(s.locator)}</p></div></div>`).join(''),'references'));
  const numbers=new Map(sheets.map((x,i)=>[x.id,i+1]));
  document.title='CAR-T therapy · Illustrated guide';
  document.body.innerHTML=sheets.map(({id,section,body,cls},i)=>`<section class="paper ${cls}" id="${id}">
    <header class="top">${go('contents','CAR-T Atlas')}<span>${esc(section)}</span></header>
    <div class="area"><div class="copy">${body}</div></div>
    <footer class="bottom">${go('contents','Contents')}<span>Interim review · 29 December 2026</span><span>${i+1} / ${sheets.length}</span></footer></section>`).join('');
  for(const node of document.querySelectorAll('[data-page]'))node.textContent=numbers.get(node.dataset.page);
  for(const link of document.querySelectorAll('a[href^="#"]')){
    if(!document.getElementById(link.hash.slice(1)))throw Error('Broken guide link '+link.hash);
  }
  return sheets.length;
}
async function fitGuide(){
  await Promise.all([...document.images].map(i=>i.decode()));
  await document.fonts.ready;
  const stats=[];
  for(const p of document.querySelectorAll('.paper')){
    const frame=p.querySelector('.area'),block=p.querySelector('.copy');
    const allowed=frame.clientHeight-3;
    let size=parseFloat(getComputedStyle(block).fontSize);
    const height=()=>block.getBoundingClientRect().height;
    while(height()>allowed&&size>12){size-=.2;block.style.fontSize=size.toFixed(2)+'px';}
    stats.push({page:p.id,section:p.className.slice(6),px:+size.toFixed(1),used:+(height()/allowed).toFixed(2)});
    if(height()>allowed||block.scrollWidth>frame.clientWidth+1)throw Error('Overflow on '+p.id+' at '+size+'px '+height()+'/'+allowed+' widths '+block.scrollWidth+'/'+frame.clientWidth);
  }
  return stats;
}
