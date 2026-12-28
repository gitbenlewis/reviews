function dots(n,filled) {
  return `<div class="dots" role="img" aria-label="${filled} of ${n}">${Array.from({length:n},(_,i)=>`<i class="${i<filled?'filled':''}"></i>`).join('')}</div>`;
}

function kyotoCase(tab) {
  const items=[['group','01 · Who was assessed?'],['measures','02 · What changed?'],['decision','03 · What did Japan approve?']];
  const active=items.find(r=>r[0]===tab) || items[0];
  let view='', tail='';
  if(active[0]==='group') {
    view=`<div class="pair case-body"><article><h2>Follow the seven recipients</h2>
      <p>The public summary describes seven people treated and four with improved symptoms. ${cite(['apda'])} The clinical paper separates safety follow-up from the group used to assess movement.</p>
      <ol class="sequence"><li><b>Before surgery</b>One registered participant withdrew before treatment and another entered.</li>
      <li><b>Seven received grafts</b>Everyone treated contributed to safety. The first person had procedures eight months apart.</li>
      <li><b>Six entered the efficacy analysis</b>These six had both sides treated at the same time. ${cite(['kyoto','jstudy'])}</li></ol>
      </article><div class="instrument">
      ${eyebrow('Kyoto · Motor exam · Month 24')}<h2>Which group belongs here?</h2>
      <p>Four people improved on the OFF exam, when medication benefit was reduced. Which group did the researchers assess?</p>
      <div class="segments"><button data-count="ky_graft" aria-pressed="false">All treated</button><button data-count="ky_eval" aria-pressed="true">Efficacy group</button></div>
      <div id="count-display" aria-live="polite">${denominator('ky_eval')}</div>${cite(['kyoto','pmda'])}</div></div>
      ${note('One group, two examinations','Five of the same six improved on the ON exam, when medication was helping. The two counts overlap. Adding them would count some people twice. '+cite(['kyoto']))}`;
    tail=link('case/kyoto/measures','Next · Read the measures','btn');
  } else if (active[0]==='measures') {
    view=`<div class="case-body"><h2>Two exams and a scan</h2>
      <p>Six people contributed to the movement analysis at month 24. A lower Part III score means the clinician saw fewer signs of movement difficulty. The PET scan measures a biological signal. ${cite(['kyoto','scale'])}</p>
      <div class="tiles">${['ky_off_pts','ky_on_pts','ky_pet'].map(id=>{
        const m=measures[id];
        return `<div><small>${m.metric} · ${m.state}</small><strong>${number(m)}</strong><p>${m.stat} · ${m.locator} ${cite(m.refs)}</p></div>`;
      }).join('')}</div>
      <div class="pair"><article><h3>Daily function</h3><p>At 24 months the authors saw no apparent average improvement in diary ON/OFF time or PDQ-39 quality of life. Individual results varied. Medication changes were limited unless clinically necessary. ${cite(['kyoto','pdq'])}</p></article>
      <article><h3>Biological activity</h3><p>The fluorodopa PET result describes the putamen, averaging the two sides for each person. It cannot tell us a percentage improvement in movement or how many cells survived. ${cite(['kyoto'])}</p>${link('lab/E06','Check the PET arithmetic')}</article></div>
      ${note('Safety window','All seven recipients contributed to the safety record. The report describes 73 events, 72 mild and one moderate, with no serious events in the reported period. A small study cannot rule out rare harms. '+cite(['kyoto']))}
      ${link('trials/kyotopilot','See the study record')}</div>`;
    tail=link('case/kyoto/decision','Next · Check the decision','btn');
  } else {
    view=`<div class="case-body"><h2>One product, one jurisdiction</h2>${decisions()}
      ${note('A new study has its own clock','The postmarketing registry lists a target of 35 participants and an OFF motor exam endpoint at week 96. These are planned values. Surveillance of patients treated under the authorization is a separate obligation. '+cite(['jpost','pmda']))}
      <h3>Ask the study team</h3><p>Which decision applies where I live, and what evidence is still being collected?</p>
      ${link('trials/japanpm','Open the postmarketing study')}</div>`;
    tail=link('lab/E08','Check your understanding','btn');
  }
  return bar('Case 01 · Kyoto','Four improved. Out of how many?','Trace the claim from the original study to a decision in Japan.')+
    `<div class="wrap">${tabs(items.map(([k,v])=>['case/kyoto/'+k,v]),'case/kyoto/'+active[0],'Kyoto case steps')}${view}<div class="stepper">${back('program/kyoto','Kyoto profile')}${tail}</div></div>`;
}

function denominator(key) {
  const right=key==='ky_eval', n=measures[key].value, k=measures.ky_off.value;
  return `${dots(n,k)}<strong class="big">${k} of ${n}${right?` <small>${(100*k/n).toFixed(1)}%</small>`:''}</strong>
   <p>${right?'This is the reported analysis group. Four people had a lower OFF motor score at month 24. The percentage is descriptive.':'This counts the safety population. The person with staged procedures was outside the efficacy group. Including them here would change the question.'}</p>`;
}

function decisions() {
  return `<div class="pair decisions">${D.decisions.map(d=>`<article>${eyebrow(d.territory+' · '+d.date)}<h3>${d.action}</h3>
    <b>${d.product} · ${d.authority}</b><p>${d.scope} ${cite(d.refs.slice(0,2))}</p>
    ${d.id==='japan'?`<p class="term">${d.term} <small>authorization period</small></p>`:''}
    <p>${d.conditions} ${cite(d.refs)}</p><p class="small">${d.limit}</p></article>`).join('')}</div>`;
}

function diaryCase(tab) {
  const active = ['lo','hi','design'].includes(tab)?tab:'hi';
  const selector=tabs([['case/diary/lo','Lower-dose cohort'],['case/diary/hi','Higher-dose cohort'],['case/diary/design','Randomized designs']],'case/diary/'+active,'Home diary views');
  const start = bar('Case 02 · Everyday movement','How much useful ON time?','A diary can add up time with good medication response, including periods when involuntary movements are present but do not interfere. '+cite(['diary','tabar']))+`<div class="wrap">${selector}`;
  if(active==='design') return start+`<div class="case-body"><h2>Two trials, each with its own control</h2>
   <p>Both phase 3 registries specify ON time without troublesome dyskinesia. Neither listed posted results at this review. Each compares its treatment with its own sham group.</p>
   <div class="pair">${['inspire','expdite2'].map(id=>trialCard(studies[id])).join('')}</div>
   ${note('What the clock starts from','An initial assessment in INSPIRE-PD Part A can precede randomization. The month 18 question is in Part B. Week 78 in exPDite-2 belongs to another study. Directly ranking the products would require a suitable comparison. '+cite(['NCT08001721','NCT06944522']))}</div>
   <div class="stepper">${back('case/diary/hi','Back to diary')}${link('lab/E08','Read the right clock','btn')}</div></div>`;
  const visits=['0','6','12',''].map(k=>measures['br_t'+active+k]), diff=measures['br_d'+active];
  const upper=active==='hi', n=diff.denominator;
  return start+`<div class="case-body pair diary"><div>
    ${eyebrow('exPDite · Figure 2'+(upper?'d':'c')+' · n = '+n)}
    <h2>Mean hours a day</h2><p>Adjusted ON time without troublesome dyskinesia. Select a visit for the published mean and standard deviation (SD).</p>
    <div class="bars" role="group" aria-label="Select a diary visit">${visits.map((m,i)=>`<button data-visit="${m.id}" aria-pressed="${i===3}" aria-label="${m.visit}, ${m.value.toFixed(1)} hours">
      <b>${m.value.toFixed(1)}</b><span style="height:${m.value/16*100}%"></span><small>${i===0?'Start':i*6+' mo'}</small></button>`).join('')}</div>
    <div class="visit" id="visit" role="status">${visitReadout(visits[3])}</div>
    <p class="small">Bars start at zero. A month is labeled “mo”. Source ${cite(['tabar'])}</p></div>
    <div class="instrument">${eyebrow('Month 18 · '+(upper?'Higher':'Lower')+'-dose group')}<h2>Reported mean change</h2>
      <strong class="big">${number(diff)}</strong><p>SD ${diff.sd} hours · ${n} participants ${cite(['tabar'])}</p>
      <p>${upper?'13.6 minus 10.9 hours gives the same change as the reported estimate for this group. Six people contributed OFF exams at month 18, but all seven contributed diaries.':'12.3 minus 12.0 gives 0.3 hours using rounded values. The authors report +0.2 hours. Keep their estimate. Rounding can change a difference calculated from displayed means.'}</p>
      ${link('lab/E03','Try the diary exercise')}</div></div>
    ${note('What the diary cannot answer','Both groups knew they had received cells. A change from baseline cannot separate the graft’s effect from expectation, changes in care or natural variation. Results do not establish that a higher dose works better. '+cite(['tabar','placebo']))}
    <h3>Ask the study team</h3><p>How many participants completed a diary at each visit, and how did you handle missing entries?</p>
    <div class="stepper">${back('program/blue','BlueRock profile')}${link('case/diary/design','See randomized designs','btn')}</div></div>`;
}
function visitReadout(m) {
  return `<strong>${m.visit}</strong> · ${m.value.toFixed(1)} h/day · SD ${m.sd.toFixed(1)} h · n = ${m.denominator}`;
}
