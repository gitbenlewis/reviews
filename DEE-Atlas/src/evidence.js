const kMenu = (key) => tabs('kcnt1', key,
  [['overview','Overview'],['phenotypes','Presentations'],['cohorts','Cohorts'],['mechanism','Channel biology'],['evidence','Treatment evidence'],['course','All topics']], 'KCNT1 topics');
function backgroundLinks() {
  return strip(link('chapter/G04','Read an EEG'),link('chapter/G08','Migration'),link('chapter/G16','Variant evidence'),
    link('chapter/G21','Counting seizures'),link('chapter/G22','Developmental scores'));
}
function kPage(view = 'overview', detail) {
  const head = smallHead(crumb('kcnt1','KCNT1')+' / '+esc({phenotypes:'Presentations',cohorts:'Cohorts',mechanism:'Channel biology',evidence:'Treatment evidence',course:'Topics'}[view]||'Overview'));
  const top = title => head + `<h1 class="secondary">${title}</h1>`+kMenu(view);
  if(view==='cohorts') return top('KCNT1 and migrating seizures')+cohorts(detail);
  if(view==='course') return top('KCNT1 topics')+courseList(true)+backgroundLinks();
  if(view==='phenotypes') return top('The spectrum of epilepsy')+
    `<div class="two splittext"><div><h2>Migrating focal seizures</h2><p>In epilepsy of infancy with migrating focal seizures (EIMFS), independent brain regions can become involved in sequence during one seizure. The onset criterion is under 12 months. Development can slow or regress. ${cite('eimfs eimfsEEG')}</p>
    ${link('patterns/migration','See the event sequence')}</div><div><h2>Sleep-related attacks</h2><p>Sleep-related hypermotor epilepsy (SHE) involves brief characteristic motor attacks, often in clusters. Familial and sporadic presentations occur. Nocturnal events without the characteristic motor pattern need separate consideration. ${cite('she gene family')}</p>
    ${link('cases/family/1','Read the family study')}</div></div>
    <div class="experimentbody"><div><h3>In the combined KCNT1 series</h3><p class="caption">248 people · One phenotype group per person ${cite('bonardi')}</p>
    ${fraction('EIMFS','ke','kAll')}${fraction('Other DEE','kOther','kAll',true)}${fraction('SHE','kShe','kAll')}${fraction('Other','kElse','kAll',true)}</div>
    <div class="reading"><p class="kicker">Behind the groups</p><h3>More than two presentations</h3>
    <p>Spasms can occur in the wider spectrum. The authors also described other focal presentations. The series began with a genetic association. It included 182 previously published observations and 66 new ones. ${cite('bonardi')}</p>
    ${link('labs/X09','Reconcile the counts')}</div></div>`+strip(link('chapter/K03','Clinical features'),link('patterns/migration/she','Compare EIMFS and SHE'));
  if(view==='mechanism') return top('Inside the potassium channel')+mechanism(detail);
  if(view==='evidence') return top('Treatment evidence')+kyron(detail)+studyList('KCNT1');
  return `<div class="feature khero"><div>${smallHead('Gene focus')}<h1><i>KCNT1</i>-related epilepsy</h1>
    <p class="lead">One potassium channel, several epilepsy presentations. Start with migrating seizures in infancy, compare sleep-related attacks or follow a treatment claim back to its study.</p>
    <div class="actions">${go('chapter/K01','Cohort selection')}${go('kcnt1/evidence','Treatment evidence','outline')}</div>
    <p class="caption">The spectrum extends beyond DEE. ${cite('gene bonardi')}</p></div>${channelArt()}</div>${kMenu('overview')}${cohorts()}
    ${section('Clinical review','From phenotype to evidence',link('kcnt1/mechanism','Explore the channel'))}${courseList(true)}${backgroundLinks()}`;
}
function mechanism(view = 'channel') {
  const options = {
    channel:['Channel','A gate controlled by sodium','Inside the neuron, sodium helps activate KNa1.1, also called Slack or Slo2.2. Potassium passes through the channel. Some disease-associated variants increase current magnitude or change sensitivity to sodium. The arrow illustrates outward current under suitable conditions.','current structure','chapter/K06'],
    neurons:['Cells','Direction of firing changes by cell model','In human stem-cell-derived neurons carrying P924L, firing increased. In a mouse model, a class of inhibitory interneurons showed reduced repetitive firing. Species, cell type and variant context travel with each finding.','human mouse','chapter/K07'],
    variant:['Variant','p.Arg474His or R474H','The versioned transcript NM_020822.3:c.1421G>A anchors the DNA name. ClinVar record VCV000039595.71 summarized pathogenic or likely pathogenic submissions with no conflicts. A review of classification does not predict a treatment response.','arg acmg','chapter/K05'],
    clinical:['People','Clinical outcomes and safety signals','In a report on two children with p.Arg474His, both had seizure improvement and both developed ventricular enlargement or hydrocephalus. The small uncontrolled report cannot establish treatment efficacy, the cause of the safety observation or risk for another program.','aso','studies/rna']
  };
  const key=Object.hasOwn(options,view)?view:'channel';
  const [,title,body,refs,to]=options[key];
  return `<div class="two model">${channelArt()}<div>${tabs('kcnt1/mechanism',key,Object.entries(options).map(([k,o])=>[k,o[0]]),'Evidence level')}
  <h2>${title}</h2><p>${body} ${cite(refs)}</p>${link(to,key==='clinical'?'RNA study':copy(lessons[to.slice(8)].title))}</div></div>`+
  note('What the model can tell us','In a functional study of 36 variants, gain of function predominated among pathogenic findings. Each result describes a property in an assay. Neither direction of current nor location in the gene alone establishes clinical significance.','current clingen');
}
function kyron(view = 'frequency') {
  const options = {
    frequency:['Frequency','96.9%','Pooled reduction','Sponsor-reported reduction in seizure frequency (95% CI 93.9 to 98.4). The public summary does not contain all observations needed to reconstruct the model.'],
    people:['People','11 of 11','At least 50% reduction','Two of 11 had no countable seizures during their available observation period. Observation length differed. This cannot establish sustained seizure freedom.'],
    days:['Days','15% to 89%','Proportion of seizure-free days','The rounded values differ by 74 percentage points. The number of observed days for each participant cannot be recovered from them.'],
    safety:['Adverse events','22 in 9 people','Treatment-emergent events','An event can occur after exposure without being attributed to it. Several events can occur in one person. One event of mild somnolence was judged related.']
  };
  const key=Object.hasOwn(options,view)?view:'frequency';
  const [,amount,label,words]=options[key];
  return `<section class="kyron">${section('Preliminary   /   Sponsor report   /   4 Dec 2026', 'KYRON · One study, four measures',link('studies/kyron','Study record'))}
    <p class="intro">JZP6979, formerly ABS-1230, is an investigational KCNT1 inhibitor. The first 11 participants in open-label Part 1 also took other antiseizure medicines. Four completed 12 weeks, four had at least six weeks and three had at least three weeks. ${cite('jazz')}</p>
    ${tabs('kcnt1/evidence',key,Object.entries(options).map(([k,v])=>[k,v[0]]),'KYRON measure')}
    <div class="experimentbody"><div><strong class="bigstat">${amount}</strong><h3>${label}</h3><p>${words} ${cite('jazz')}</p></div>
    <div class="reading"><p class="kicker">Safety and uncertainty</p><h3>22 events in nine participants</h3>
    <p>The sponsor judged one mild somnolence event related. The uncontrolled observations cannot establish the effect versus placebo or long-term safety. ${cite('jazz NCT07600736')}</p>${link('labs/X12','Audit the numbers')}</div></div>
    <div class="sequence"><div><small>17 Nov 2026 · Abstract 2.48</small><h3>First four</h3><p>Caregivers logged countable motor seizures for 28 baseline days and six treatment weeks. A pooled negative-binomial model for event counts estimated about a 90% reduction in rate. Healthy volunteers and an expanded-access infant were separate. ${cite('aes NCT07156201')}</p></div>
    <div><small>4 Dec 2026 · Sponsor report</small><h3>First eleven</h3><p>The early reports may overlap. Retain both dates and analysis windows without adding the samples. Part 1 centers on safety and tolerability. ${cite('aes jazz')}</p></div>
    <div><small>14 Dec 2026 · Registry</small><h3>Controlled comparison</h3><p>The protocol compares diary-recorded motor seizures per 28 days against placebo. No results were posted in the reviewed record. Part 3 extends safety follow-up. ${cite('NCT07600736')}</p></div></div></section>`;
}
function studyList(group='all') {
  return section('Read the study design',group==='KCNT1'?'KCNT1 study records':'Study records')+
  `<div class="studylist">${D.studies.filter(s=>group==='all'||s.group===group).map(s=>`<a href="#studies/${s.id}">
    <span><small>${s.topic}</small><strong>${s.title}</strong></span><span>${s.design}<em>${s.code}</em></span><span>${s.date}</span><b aria-hidden="true">↗</b></a>`).join('')}</div>`;
}
function studiesPage(view) {
  const s = D.studies.find(o=>o.id===view);
  if(s) return `<section class="narrow study">${smallHead(crumb('studies','Studies'),s.group)}
    <p class="kicker">${s.design}</p><h1>${s.title}</h1><p class="caption">${s.code} · ${s.date} ${cite(s.refs)}</p>
    ${[['population','Study population'],['endpoint','Endpoint and time window']].map(([k,h])=>`<h2>${h}</h2><p>${copy(s[k])}</p>`).join('')}
    <div class="studyreading"><div><h3>Findings</h3><p>${copy(s.result)}</p></div>
    <div><h3>Safety</h3><p>${copy(s.safety)} ${cite(s.refs)}</p></div></div>
    ${note('Limits of the evidence',s.caution,s.refs)}
    ${['dravet','lgs'].includes(s.id)?labelNote():''}
    ${strip(link('studies','All studies'),go(s.tool,'Explore further'))}${printRefs(s.refs)}</section>`;
  const key = ['DEE','KCNT1'].includes(view)?view:'all';
  return titleBlock('Evidence','Studies and trial designs','Read population, endpoint, safety and follow-up together. A protocol describes a question. Observed results appear only where an identified public report supplies them.')+
    tabs('studies',key,[['all','All studies'],['DEE','General DEE'],['KCNT1','KCNT1']],'Study group')+studyList(key)+labelNote();
}
function labelNote(){
  return note('US label · Epidiolex · May 2026','The US cannabidiol oral solution label covers seizures associated with Dravet syndrome, Lennox-Gastaut syndrome or tuberous sclerosis complex from age one. It warns about liver injury and sedation, among other risks. The indication is specific to product, condition and age. KCNT1 status alone does not establish that indication.','label');
}
