const labData=[
 ['Access from referral to infusion','The starting population affects the fraction reaching infusion and the median wait in this fictional cohort.','Fictional data',1],
 ['Remission in ELIANA','The ELIANA paper reports 61 remissions. The US label uses a separate analysis of the same trial.','Leukemia trial',3],
 ['CD19 receptor domains','Trace a CD19-directed receptor from the binding region to the inside of the cell.','CD19 recognition',7],
 ['Strategies for multiple targeting','Five reported designs use different combinations of binding domains, targets, receptors, cell populations and infusions.','Technology',13],
 ['Cell source, expression and route','Combine evidence stage, cell source, expression and route. Inspect each matched profile before counting it as a distinct design.','Evidence map',18],
 ['Reported waiting times','Choose a time interval. Identify reports that use both of your endpoints.','Access and logistics',19],
 ['Three definitions of an event','Move a fictional assessment across the follow-up windows of three randomized lymphoma trials.','Fictional scenario',22],
 ['Response duration and censoring','Change the follow-up month to see what happens when some fictional responders leave observation.','Fictional data',24],
 ['Safety events and affected people','A person may experience several episodes. The observation window affects both counts.','Fictional data',31],
 ['Missing quality-of-life scores','Compare available questionnaire scores with paired responses. Then examine a published missing-data analysis.','Fictional data and ELIANA',35],
 ['Changes in approved indications','Read the dates, jurisdictions and approval pathways behind the same product name.','Regulatory records',40],
 ['Source records and review decisions','Trace a trial result, a model finding or a secondary analysis through the selection log to the original source.','Review methods',40]
];
function labList(){
  return head('Clinical and technology comparisons','Twelve evidence labs','Study populations, response definitions and observation windows affect the interpretation of a result. Fictional examples appear separately from published studies.')+
    deck(labData.map(([title,info,tag],i)=>['lab/'+(i+1),pad(i+1)+' / '+tag,title,info,'Open lab']));
}
function lab(id,q){
  const meta=labData[id-1];
  const exercise=({1:4,2:1,5:3,8:5,10:6,12:2})[id];
  if(!meta)return missing();
  return crumb('labs','All labs',link('chapter/'+meta[3],'Related chapter →'))+head(`Lab ${pad(id)} · ${meta[2]}`,meta[0],meta[1])+
   `<div class="labframe" id="experiment">${labBody(id,q)}</div>
    ${exercise?`<details class="listed"><summary>Code and calculation</summary>
    <p>The code uses the fixed example data in the ZIP. Changes to this lab stay in the browser.</p>
    <example-code exercise="${exercise}">${link('downloads','Get the programs and inputs')}</example-code></details>`:''}
    <nav class="pager">${id>1?link('lab/'+(id-1),'← '+labData[id-2][0]):link('labs','← All labs')}${id<labData.length?button('lab/'+(id+1),labData[id][0]+' →'):button('downloads','Get the evidence →')}</nav>`;
}
function labBody(id,q){
  const fn=[queueLab,()=>remission(q.group,false),receptorLab,targetsLab,mapLab,timesLab,clockLab,responseLab,safetyLab,surveyLab,labelLab,auditLab][id-1];
  return fn(q);
}
function changeLab(b){
  const key=b.dataset.labKey, val=b.dataset.value, home=b.closest('#home-demo');
  patch({[key]:val});
  const {q,id}=state(),parent=home||$('#experiment');
  parent.innerHTML=home?remission(val,true):labBody(+id,q);
  const next=$$('[data-lab-key]',parent).find(x=>x.dataset.labKey===key&&x.dataset.value===val);
  next?.focus({preventScroll:true});
  $('#live').textContent=$('[data-summary]',parent)?.textContent||next?.textContent+' selected';
}
function choices(key,title,items,active){
  return `<div class="choices" role="group" aria-label="${esc(title)}">${items.map(([k,v])=>`<button type="button" class="chip" data-lab-key="${key}" data-value="${esc(k)}" aria-pressed="${String(active)===String(k)}">${esc(v)}</button>`).join('')}</div>`;
}
const pick=(val,items)=>items.find(a=>String(a[0])===String(val))||items[0];
const percent=(n,N,d=1)=>N?((100*n/N).toFixed(d)+'%'):'Unknown';
function big(label,n,explanation){
  return `<div data-summary><div class="minor">${esc(label)}</div><div class="bigvalue">${esc(n)}</div><p>${esc(explanation)}</p></div>`;
}
function queueLab(q){
  const rows=A.lessonData.flow, events=[['referral','Referral'],['enrollment','Enrollment'],['collection','Collection'],['infusion','Infusion']];
  const [start,name]=pick(q.start,events);
  const eligible=rows.filter(r=>r[start]),treated=eligible.filter(r=>r.infusion);
  const days=treated.map(r=>+r.infusion-+r[start]).sort((a,b)=>a-b);
  const k=Math.floor(days.length/2);
  const median=days.length%2?days[k]:(days[k-1]+days[k])/2;
  return choices('start','Count from',events,start)+
    `<div class="layout"><div>${big('Infused from '+name.toLowerCase(),percent(days.length,eligible.length),`${days.length} of ${eligible.length} people. ${rows.length-eligible.length} of the original referrals fall outside this starting group.`)}
    <p>The median wait among the five recipients is <b>${median} days</b>. ${start==='infusion'?'Starting at infusion removes the waiting period by definition.':'A person without an infusion has no observed time to infusion. Their wait is missing from the median.'}</p></div>
    ${tip('Ten fictional referrals','Letters identify invented people. A dash means a milestone was never observed. The data do not establish why the person left the pathway.')}</div>`+
    table('Days from fictional referral',['ID',...events.map(x=>x[1]),'Included from '+name.toLowerCase()],rows.map(r=>[r.fictional_id,...events.map(([x])=>r[x]||'—'),r[start]?(r.infusion?'Yes, infused':'Yes, no infusion'):'Outside']),true);
}
function remission(value,compact){
  const groups=[['infused','Infused'],['enrolled','Enrolled']];
  groups.push(['label','US label']);
  const [mode,title]=pick(value,groups);
  const rec=A.lessonData.remission.find(r=>r.population===mode);
  const published=studies.get('eliana').outcomes.find(o=>o.ref===rec.source&&o.type==='benefit'&&o.n===+rec.n&&o.N===+rec.N);
  const n=+rec.n,N=+rec.N, label=mode==='label', max=label?63:92, treated=label?63:75;
  const unknownCount=label?0:8;
  const bunch=Array.from({length:max},(_,i)=>`<i class="${i<n?'response':i<treated-unknownCount?'other':i<treated?'unknown':i<N?'miss':'out'}"></i>`).join('');
  const key=[['response',n+' remissions'],['other',(treated-n-unknownCount)+(label?' without remission':' no response')]];
  if(unknownCount)key.push(['unknown',unknownCount+' response unknown']);
  if(!label)key.push([N===75?'out':'miss','17 not infused · '+(N===75?'outside':'inside')+' denominator']);
  const words=label?'The US label’s efficacy analysis follows 88 enrollees, 68 treated and 63 evaluable. The groups overlap with the paper, but the response count and the denominator both change.':mode==='enrolled'?
    'The 17 people who did not receive cells now enter the denominator. None add to the count of remissions after treatment.':'Only people who received cells enter this calculation. Seventeen other enrolled participants did not reach infusion.';
  return `<div class="pair"><div class="vcenter">${choices('group','Choose denominator',groups,mode)}
    ${big(`${title} · within three months`,percent(n,N),`${n} of ${N} people. ${words}`)}
    <p class="small">Published estimate <strong>${esc(published.result)}</strong> · ${esc(published.interval)}. The confidence interval describes uncertainty around the estimate.</p>
    <p class="small">${label?reportLink('R33','US prescribing information · section 14.1, Table 11'):reportLink('C1','Figure 1 and Efficacy')} ${sourceLink(rec.source)}</p>
    ${mode==='enrolled'?'<p class="small">Table S3 includes all 17 who did not reach infusion in the enrolled analysis. They are distinct from the eight infused participants with unknown response.</p>':''}</div>
    <figure class="wash"><div class="dots" aria-hidden="true">${bunch}</div><div class="dotsKey">${key.map(([k,v])=>`<span><i class="${k}"></i>${v}</span>`).join('')}</div>
    ${caption('Each dot represents one person.',label?'The label uses a separate analysis.':'Complete remission includes incomplete blood count recovery.')}</figure></div>`+
    (compact?'':`<p class="long">In the original paper, 45 complete remissions plus 16 with incomplete blood count recovery give 61. A remission at any point in the window does not establish how long it lasted. The displayed percentages use fractions rounded to one decimal place.</p>
    ${table('Keep the two analyses separate',['Source','Screened','Enrolled','Infused','Analysis','Remissions'],
     [[sourceLink('C1'),'107','92','75','75 infused or 92 enrolled','61'],[sourceLink('R33'),'107','88','68','63 evaluable','52']],true)}
    ${table('Original publication · primary reason for each noninfusion',['Reason','People','Source'],[['Product-related issue',7,sourceLink('C1')],['Death while waiting',7,sourceLink('C1')],['Adverse event preventing infusion',3,sourceLink('C1')],['All noninfusions',17,'92 − 75']])}
    <p class="small">${sourceLink('C1')} and ${external(srcMap.get('C1').materials[0].url,'supplementary Table S3')} report both populations. Response was unknown for eight infused participants, including two who died before assessment and one who proceeded to transplantation with an unconfirmed remission.</p>
    <h3>Longer follow-up in the same trial</h3>
    <p>The expanded cohort included 97 enrollees and 79 recipients. Of these recipients, 65 had a remission within three months. A five-year analysis followed these 65 early responders separately from all 70 eventual responders. These reports extend the original observation and cannot count as independent replications.</p>
    <p class="small">${reportLink('C2','Patient characteristics and remission')} · ${reportLink('C3','Figure 1A–B')}</p>
    <p>${link('study/eliana','ELIANA outcomes and follow-up →')}</p>`);
}
function receptorLab(q){
  const items=[['0','Binding region','An antibody fragment recognizes CD19 on the outside of a target cell. CD19 can also occur on healthy B cells.','The diagram cannot tell how many molecules are needed for a particular cell to respond.'],
    ['1','Hinge','A connecting region joins the outer recognition element to the membrane. The example product uses a CD8-derived segment.','A schematic gives no measurement of reach or clinical advantage.'],
    ['2','Anchor','The transmembrane region crosses the T-cell membrane, keeping the receptor in place.','The label identifies the region. It does not quantify receptor motion or clustering on an individual cell.'],
    ['3','Signals','CD3 zeta participates in activation. The 4-1BB region supplies an additional signal. Both are inside the T cell.','A domain name cannot establish whether a person will have a durable response.']];
  const [part,name,desc,limit]=pick(q.part,items);
  return choices('part','Receptor region',items,part)+`<div class="pair"><figure class="exhibit">${receptorDrawing(+part)}${caption('Tisagenlecleucel','Relative sizes and orientation are illustrative.')}</figure>
   <article data-summary><div class="kicker">Region ${+part+1} of four</div><h2>${name}</h2><p>${desc}</p>${tip('What remains unknown',limit,'cut')}${refs(['T4'])}${link('variant/v-tisa-cel','Read the product profile →')}</article></div>`;
}
const multiDesigns=[
 ['v-cilta-cel','Two binders','BCMA','One with two binding regions','One product','One course','Two BCMA-binding domains recognize distinct features of a single antigen. The drawing does not assert that both bind the same BCMA molecule at once.',['T1','D4']],
 ['v-loop','Two targets','CD19 and CD22','One dual-specific receptor','One product','One infusion strategy','Two specificities share a single receptor design. Recognition can differ by target. Listing both targets does not demonstrate equal activity.',['T15']],
 ['v-auto3','Two receptors','CD19 and CD22','Two distinct receptors','One product','One treatment strategy','Two receptor types are expressed within the product. The count of designs does not tell us the fraction of individual cells expressing both.',['T13']],
 ['v-pool','Two populations','CD19 and CD22','One specificity per population','Two populations together','One combined treatment','The target-specific groups were prepared separately and given together. Two populations are different from two receptors on every cell.',['T16','T190']],
 ['v-sequential','Two visits','CD19 then CD22','Separate receptor products','Two intended products','Two planned infusions','Of 81 who received the first infusion, 79 received both. The primary analysis of 62 included two who missed the second infusion. Keep the intended sequence separate from receipt.',['T17']]
];
function targetsLab(q){
  const row=pick(q.design,multiDesigns),[id,tag,antigens,receptor,population,course,read,ids]=row;
  const name=variants.get(id).name;
  return choices('design','Reported structure or sequence',multiDesigns,id)+`<div class="pair"><div data-summary><div class="kicker">${esc(tag)}</div><h2>${esc(name)}</h2><p>${esc(read)}</p>${refs(ids)}${link('variant/'+id,'Inspect this profile →')}</div>
   <figure class="exhibit">${drawMulti(multiDesigns.indexOf(row))}${caption('Counting units','A symbol denotes a specificity or product class. Cell and administration counts are conceptual.')}</figure></div>
   <p class="long">An epitope is a specific feature recognized on an antigen. Only the BCMA example here establishes two binding regions against a single antigen. An exact count of mapped epitopes for the other products is unavailable in these extractions.</p>`+
    table('Five meanings of dual targeting',['Example','Antigens','Receptors','Cell populations','Course'],multiDesigns.map(x=>[link('variant/'+x[0],variants.get(x[0]).name),...x.slice(2,6)]),true);
}
function mapLab(q){

  return `<p>Filter the map below. An empty feature means the chosen property has not been extracted for that version. A treatment series may contain more than one design. The results count profiles, including explicitly marked comparison technologies.</p>
   <p class="small">${link('audit?status=pending','Inspect unresolved reports')} · ${link('audit?status=unreviewed','View outstanding screening')} · ${link('dimensions','Read the definitions')}</p>${techFilters(q)}`;
}
const intervals=[
 ['eliana','ELIANA','Enrollment','Infusion','45 days','C1','A recipient had to reach enrollment first.'],
 ['zuma-7','ZUMA-7','Collection','Delivery','18 days','C9','Delivery occurs before clinical use.'],
 ['belinda','BELINDA','Collection','Infusion','52 days','C4','The interval includes time beyond manufacture.'],
 ['uk-national','UK service','Panel approval','Infusion','57 days','C48','Approval follows referral and review.'],
 ['eso-t01','ESO-T01','No ex vivo collection','In vivo generation','Inapplicable','C24','There is no patient-specific ex vivo CAR-T lot to deliver in this approach.']
];
function timesLab(q){
  const starts=['Collection','Enrollment','Panel approval','Release'].map(s=>[s,s]);
  const ends=['Infusion','Delivery','Release'].map(s=>[s,s]);
  const a=pick(q.from,starts)[0],b=pick(q.to,ends)[0],hits=intervals.filter(r=>r[2]===a&&r[3]===b);
  return `<div class="minor">Start</div>${choices('from','Starting event',starts,a)}<div class="minor">End</div>${choices('to','End event',ends,b)}
    <div data-summary>${tip(a+' → '+b,a===b?'Both ends are the same milestone. Pick two different events.':a==='Release'&&b==='Delivery'?'No matching interval was extracted. A delivery delay cannot be calculated by subtracting unrelated medians.':hits.length?`${hits[0][1]} reports a median of ${hits[0][4]} for this interval. ${hits[0][6]} No second row matches both endpoints.`:'No matching interval in these examples. Missing information is not a wait of zero days.')}</div>`+
    table('Examples · medians from different populations',['Report','Origin','End','Interval match','Source'],intervals.map(row=>[link('study/'+row[0],row[1]),row[2],row[3],hits.includes(row)?'<strong>Yes · '+row[4]+'</strong>':row[4]==='Inapplicable'?row[4]:'No',sourceLink(row[5])]),true)+
    `<p>Cell collection here means leukapheresis, the procedure used to obtain white blood cells. Release and delivery are separate milestones. The in vivo approach does not have a patient-specific ex vivo manufacturing interval. ${sourceLink('C24')}</p>
    <details><summary>Read the original intervals separately</summary>${intervals.map(r=>`<p><strong>${r[1]}</strong> · ${r[2]} → ${r[3]} · ${r[4]}. ${r[6]} ${sourceLink(r[5])}</p>`).join('')}</details>`;
}
function clockLab(q){
  const scenario=[['stable','Stable disease only'],['death','Death on day 30']];
  const times=[[42,'Week 6'],[63,'Week 9'],[70,'Day 70'],[71,'Day 71'],[84,'Week 12'],[150,'Day 150']];
  const day=pick(q.day||'70',times)[0], death=pick(q.event,scenario)[0]==='death';
  const rows=[
    ['zuma-7','ZUMA-7',150,'Stable disease as the best response by day 150. A new lymphoma treatment can count earlier.','102 of 179 controls later received cellular immunotherapy outside the protocol.',['C8','C9','C10']],
    ['transform','TRANSFORM',63,'No complete or partial response by week nine. The protocol also counts selected new treatments.','Of 61 controls approved to switch, 57 received liso-cel. Another received a nonconforming product.',['C12','C13']],
    ['belinda','BELINDA',71,'Stable or progressive disease on an eligible scan starting day 71, the opening of the planned week-12 window.','81 of 160 controls received tisa-cel by cutoff, including ten after transplant.',['C4','C5']]
  ];
  const answers=rows.map(([id,name,at,rule,,ids])=>[link('study/'+id,name),death?'Death counts':day>=at?'Rule reached':'Too early for this rule',rule,refs(ids,'')]);
  return choices('event','Fictional event',scenario,death?'death':'stable')+choices('day','Day after assignment',times,day)+
   `<div data-summary>${tip('Fictional course through day '+day,death?'A death on day 30 counts in all three trials. This event precedes each scheduled response deadline.':`Assume a patient remains alive with stable disease at every required assessment. There is no progression, treatment change or response. By day ${day}, ${rows.filter(x=>day>=x[2]).length} of the three definitions have reached their response criterion.`)}</div>
   ${table('Event eligibility under each rule. Exact event dates depend on trial definitions.',['Trial','By this day','Response rule','Evidence'],answers,true)}
   <h3>Treatment switching and survival</h3><p>A later switch can change survival under the assigned strategy. It does not rerandomize anyone. Those who can switch may differ from those who cannot.</p>
   ${rows.map(([id,name,,,text,ids])=>`<p><b>${name}</b> · ${text} ${sourceLink(ids[id==='belinda'?0:ids.length-1])}</p>`).join('')}
   ${link('synthesis?result=EFS','Read event-free survival comparisons →')}`;
}
function kmSeries(limit){
  const raw=A.lessonData.km, times=unique(raw.map(x=>+x.months)).sort((a,b)=>a-b);
  const group=raw.filter(x=>+x.months>=limit||x.status==='event');
  const known=group.filter(x=>+x.months>limit||+x.months===limit&&x.status==='censored');
  let left=raw.length,estimate=1;
  const series=[];
  for(const t of times){
    if(t>limit)break;
    const ties=raw.filter(x=>+x.months===t),d=ties.filter(x=>x.status==='event').length;
    estimate*=1-d/left;
    series.push([t,left,d,ties.length-d,estimate]);
    left-=ties.length;
  }
  return {denom:group.length,n:known.length,estimate,series,left};
}
function responseLab(q){
  const times=[3,5,8,12,14].map(m=>[m,'Month '+m]);
  const m=pick(q.month||'12',times)[0];
  const {denom,n,estimate,series}=kmSeries(m);
  return choices('month','Months from response',times,m)+
    `<p>Imagine ten people received therapy and eight responded. These eight fictional records start at first response. The two without a response have no duration of response. A censor mark means observation ended without a recorded loss of response.</p>
    <div class="halves" data-summary><div class="wash">${big('Known status',percent(n,denom),`${n} of ${denom} with known status remain in response through month ${m}. Earlier censoring leaves ${8-denom} with unknown status.`)}</div>
    <div class="panel">${big('Kaplan–Meier',percent(estimate,1,2),`Estimated probability of remaining in response through month ${m} using each observed interval.`)}</div></div>
    <div class="halves long"><figure>${kmChart(series,m)}${caption('Fictional follow-up','A step down marks loss of response. A tick marks censoring. Exact numbers appear in the table.')}</figure>
    <div><h3>Why the estimates differ</h3><p>Kaplan–Meier starts at 100%. At each event time, multiply the previous estimate by the proportion still in response among those at risk. A censored person contributes until observation ends. People censored at an event time remain at risk for that event.</p>
    <p>We assume people who leave observation have comparable future risk to those still observed. Losses related to illness can break this assumption. Neither estimate measures the initial chance of responding.</p></div></div>`+
    table('Fictional risk sets through month '+m,['Month','At risk just before','Events','Censored','Still responding, estimated'],series.map(x=>[...x.slice(0,4),percent(x[4],1,2)]),true)+
    `<p>${link('downloads','Compare the survival calculations →')}</p>`;
}
function safetyLab(q){
  const unit=pick(q.unit,[['people'],['episodes']])[0];
  const min=pick(q.grade,[[1],[3]])[0],windowDay=pick(q.window,[[30],[100]])[0];
  const events=[['A',2,1],['A',15,2],['B',6,3],['C',42,3],['D',28,2],['D',67,3],['D',80,3],['E',13,1]];
  const counted=r=>r[1]<=windowDay&&r[2]>=min;
  const hits=events.filter(counted);
  const people=unique(hits.map(r=>r[0])).length;
  return `<p>Eight fictional recipients, A through H, have complete follow-up through day 100. Each row is a distinct episode in one invented safety category. Three recipients have no reported episode. Here “severe” means grade 3 or above on the same fictional scale.</p>
    <div class="halves"><div>
    ${choices('unit','Counting unit',[['people','People affected'],['episodes','Episodes']],unit)}
    ${choices('grade','Minimum grade',[[1,'Any grade'],[3,'Grade 3 or higher']],min)}
    ${choices('window','Observation window',[[30,'Through day 30'],[100,'Through day 100']],windowDay)}</div>
    <div class="wash">${big((min===3?'Severe':'All')+' · day '+windowDay,unit==='people'?percent(people,8):hits.length+' episodes',unit==='people'?`${people} of 8 people had at least one qualifying episode. Each person contributes once.`:`${hits.length} episodes occurred in ${people} people. An episode count is not a percentage of people.`)}</div></div>
    ${table('Simulated episodes',['Recipient','Day','Grade','Meets both criteria'],events.map(r=>[...r,counted(r)?'<strong>Yes</strong>':'No']))}
    ${tip('Before comparing studies','Different grading systems, ascertainment periods, treated groups and coding conventions can defeat a comparison. A clinical severity grade and the regulatory category “serious” answer different questions.','cut')}
    <p>${link('study/grading-agreement','See what happened when the same charts were graded again →')}</p>`;
}
function surveyLab(q){
  const mode=pick(q.survey,[['paired'],['available'],['observed'],['sensitivity']])[0];
  const rows=A.lessonData.surveys, mean=x=>x.reduce((sum,v)=>sum+v,0)/x.length;
  const complete=rows.filter(r=>r.baseline&&r.month3);
  const changes=complete.map(r=>+r.month3-+r.baseline);
  const before=rows.filter(r=>r.baseline).map(r=>+r.baseline),after=rows.filter(r=>r.month3).map(r=>+r.month3);
  const controls=choices('survey','Survey analysis',[['paired','Paired scores'],['available','Available scores'],['observed','ELIANA · observed'],['sensitivity','ELIANA · sensitivity']],mode);
  if(['observed','sensitivity'].includes(mode)){
    const available=mode==='observed',denom=available?37:50;
    return controls+`<div class="halves"><div>${big('ELIANA · PedsQL at month three',percent(30,denom),`30 of ${denom} reached the improvement threshold. ${available?'The analysis uses 37 usable measurements of change.':'The published sensitivity calculation counts 13 missing changes as below threshold.'}`)}${refs(['S1'])}</div>
    <figure class="exhibit">${chapterPlate(A.chapters[4])}${caption('Patient-reported outcome','The missing responses could have had different outcomes from those observed.')}</figure></div>
    ${table('Threshold analysis · Pediatric Quality of Life Inventory',['Baseline responses','Reached threshold','Below threshold','Missing change'],[[50,30,7,13]])}
    <p>These are reported outcomes within a subgroup of a single-arm trial. Neither assumption reveals the missing answers or separates treatment effects from changes over time. ${link('study/eliana?type=experience','See the survey observations →')}</p>`;
  }
  const paired=mode==='paired',delta=paired?mean(changes):mean(after)-mean(before);
  return controls+`<div class="pair"><div>${big('Fictional questionnaire',`+${delta.toFixed(1)} points`,paired?`Average change among ${changes.length} people with both scores. Results for people missing either visit remain unknown.`:`Mean at month three (${mean(after).toFixed(1)}, n = ${after.length}) minus baseline (${mean(before).toFixed(1)}, n = ${before.length}). The two groups differ.`)}</div>
  ${tip('Missing paired measurements','Two lower baseline scores lack follow-up. A high month-three score lacks a baseline. Counting everyone available at each visit mixes change in scores with change in who answered.')}</div>`+
  table('Simulated scores · a dash means missing',['Person','Baseline','Month three','Paired change'],rows.map(r=>[r.fictional_id,r.baseline||'—',r.month3||'—',complete.includes(r)?String(+r.month3-+r.baseline):'—']));
}
function labelLab(q){
  const records=['R22','R23','R24','R25','R32','R12'].map(ref=>A.decisions.find(d=>d.ref===ref));
  const items=records.map(d=>[d.ref,(d.country==='United States'?'US ':'EU ')+d.first]);
  const ref=pick(q.notice,items)[0],d=records.find(d=>d.ref===ref);
  const what={R22:'This is the original US follicular lymphoma decision. Follow it to February 2026 to check the pathway.',R23:'This action concerns a different disease and specifies prior exposure to a BTK inhibitor.',R24:'This decision adds marginal zone lymphoma. It does not change the earlier follicular lymphoma pathway.',R25:'The conversion concerns follicular lymphoma alone. The 2024 news release still describes its original pathway.',R32:'A revision can change a warning or limitation without adding a new indication.',R12:'This date is the first EU authorization. The summary includes later indications and cannot establish which uses were in place on that first date.'};
  return `<p>Follow one product, <b>Breyanzi (lisocabtagene maraleucel)</b>. Choose a dated US action or open the EU product summary. Compare the name of the disease and any prior treatment requirements.</p>`+
    choices('notice','Jurisdiction and action',items,ref)+`<div class="pair"><div data-summary><span class="kicker">${esc(d.country)} · ${esc(d.first)}</span><h2>${esc(d.stage)}</h2><p>${esc(d.body)}</p>${refs([d.ref])}</div>
    ${tip('Decision and date',what[ref])}</div>
    ${table('Selected actions and summary dates',['Region','Date','Record','Source'],records.map(r=>[r.country,r.first,r.stage,sourceLink(r.ref)]),true)}
    <p>Each authority defines its own setting. This history cannot determine an individual’s eligibility. ${link('decisions?brand=Breyanzi','See all dated Breyanzi entries →')}</p>`;
}
function auditLab(q){
  const options=[['C4','Negative primary result'],['T48','Experimental comparison'],['S1','Survey subgroup']];
  const id=pick(q.trace,options)[0],a=auditsForSource(id);
  const trails={
    C4:['BELINDA','The reported event-free survival hazard ratio was 1.07 (95% CI 0.82–1.40). A superiority claim failed. Equivalence was not demonstrated.','study/belinda','Check assignment and endpoints','variant/v-tisa-cel','Identify the treatment','synthesis?trial=belinda','Read the result-level appraisal'],
    T48:['Inhibitory receptors','In this experimental comparison a lower signal did not ensure protection from immediate cell killing. A readout in a cell model cannot quantify patient harm.','variant/v-icar-btla','Read the model profile','dimension/8','Compare conditional logic','technology?stage=Cell%20model','Find other cell models'],
    S1:['ELIANA quality of life','The subgroup comes from the same trial. Thirty improvements among 37 measured changes and 30 among 50 baseline respondents describe different assumptions about the same missing responses.','study/eliana?type=experience','Inspect the survey analysis','variant/v-tisa-cel','Identify the product','lab/10?survey=observed','Revisit missing answers']
  };
  const t=trails[id];
  return choices('trace','Evidence trail',options,id)+`<div class="layout"><div data-summary><div class="kicker">${esc(a.key)} · ${esc(statusNames[a.status])}</div><h2>${esc(t[0])}</h2><p class="lead">${esc(t[1])}</p>${refs([id])}<p class="small">${esc(srcMap.get(id).locator)}</p></div><aside class="panel">
    ${listline('review','01','Start with '+count(A.flow.report_keys)+' report keys')}
    ${listline('audit?q='+a.key,'02','Open this screening entry')}
    ${listline(t[2],'03',t[3])}${listline(t[4],'04',t[5])}${listline(t[6],'05',t[7])}</aside></div>
    ${tip('Check the unit','One report may contribute to more than one question. A report count is neither the number of trials nor the number of participants. The archive links each source ID to its report key and every extracted observation to a population.')}`;
}
