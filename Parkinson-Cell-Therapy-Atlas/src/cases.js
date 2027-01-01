function dots(n,filled) {
  return `<div class="dots" role="img" aria-label="${filled} of ${n}">${Array.from({length:n},(_,i)=>`<i class="${i<filled?'filled':''}"></i>`).join('')}</div>`;
}

function kyotoCase(tab) {
  const items=[['group','Study population'],['measures','Outcomes'],['decision','Japan’s decision']];
  const active=items.find(r=>r[0]===tab) || items[0];
  let view='', tail='';
  if(active[0]==='group') {
    view=`<div class="pair case-body"><article><h2>Seven graft recipients</h2>
      <p><a href="${sources.kyoto.url}#Fig1">Sawamoto et al., Figure 1</a> separates everyone who received cells from the six people assessed for a change in movement. The <a href="${sources.apda.url}">public summary</a> gives the total treated alongside the improvement count. ${cite(['kyoto','apda'])}</p>
      <ol class="sequence"><li><b>Before surgery</b>One registered participant was excluded after a COVID-19 infection. Another enrolled.</li>
      <li><b>Seven received grafts</b>Everyone treated contributed to safety. The first person had procedures eight months apart.</li>
      <li><b>Six entered the efficacy analysis</b>These six had both sides treated at the same time. ${cite(['kyoto','jstudy'])}</li></ol>
      </article><div class="instrument">
      ${eyebrow('Kyoto · Motor exam · Month 24')}<h2>Motor examination groups</h2>
      <p>Four of six had lower motor scores after more than 12 hours off medication. The study was open label and had no comparison group. <a href="${sources.kyoto.url}#Fig2">Figure 2c–d</a></p>
      <div class="segments"><button data-count="ky_graft" aria-pressed="false">All treated</button><button data-count="ky_eval" aria-pressed="true">Efficacy group</button></div>
      <div id="count-display" aria-live="polite">${denominator('ky_eval')}</div>${cite(['kyoto','pmda'])}</div></div>
      ${note('One group, two examinations','Five of the same six improved on the ON exam, when medication was helping. The two counts overlap. Adding them would count some people twice. '+cite(['kyoto']))}`;
    tail=link('case/kyoto/measures','Clinical and imaging outcomes','btn');
  } else if (active[0]==='measures') {
    view=`<div class="case-body"><h2>Two exams and a scan</h2>
      <p>After 24 months, four of six people improved OFF medication and five of the same six improved ON medication. Lower MDS-UPDRS Part III scores indicate fewer motor signs. A PET scan measures how the brain handles a tracer. With no concurrent control, these changes cannot establish treatment benefit. ${cite(['kyoto','scale'])}</p>
      <div class="tiles">${['ky_off_pts','ky_on_pts','ky_pet'].map(id=>{
        const m=measures[id];
        return `<div><small>${m.metric} · ${m.state}</small><strong>${number(m)}</strong><p>${m.stat} · ${measureSource(m)}</p></div>`;
      }).join('')}</div>
      <h3>How the mean can conceal a worse score</h3>
      <p>From the preoperative assessment at second registration to month 24, individual OFF scores changed by −11, −5, −32, +5, +3 and −17 points. The mean fell by 9.5 points while two people scored worse. ON medication, the changes were −3, −9, −11, −2, +7 and −8 points, averaging −4.3. These are changes within people. <a href="${sources.kyoto.url}#Fig2">Figure 2c–f</a> · <a href="${sources.pmda.url}#page=31">PMDA Table 19</a> · <a href="${sources.pmda.url}#page=35">Table 21</a> ${cite(['pmda'])}</p>
      <div class="pair"><article><h3>Daily function</h3><p>At 24 months the authors saw no apparent average improvement in diary ON/OFF time or PDQ-39 quality of life. Individual results varied. The trial generally kept medication doses stable unless a change was clinically necessary. <a href="${sources.kyoto.url}#Fig8">Extended Data Figure 5</a> ${cite(['kyoto','pdq'])}</p></article>
      <article><h3>Biological activity</h3><p>The first person plotted in <a href="${sources.kyoto.url}#Fig3">Figure 3a–b</a> had a small fall in fluorodopa uptake yet improved by 11 points OFF. Uptake measures tracer handling in the putamen. It cannot count surviving graft cells or predict an individual’s movement. ${cite(['kyoto'])}</p>${link('lab/E06','Two estimates of PET change')}</article></div>
      <h3>Two ways to summarize the same scans</h3>
      <p>Using the <a href="${sources.kyoto.url}#Fig3">Figure 3a source data</a>, average the left and right sides for each participant. The six individual percentage changes average +44.7%. Comparing the unrounded group means (0.003178 to 0.0043295) gives +36.2% because higher starting values carry more weight. The rounded means in the article give +34.4%. None of these percentages describes symptom improvement. ${cite(['kyoto'])}</p>
      ${note('Involuntary movements and adverse events',`All seven recipients experienced adverse events. Investigators recorded 72 mild events and one moderate episode of dyskinesia, which they judged unlikely to be related to cell transplantation or tacrolimus. No serious events were reported. Separately, dyskinesia scores rose in six of seven recipients. Event reports and a repeated symptom scale measure different aspects of safety. Rare harms remain uncertain. <a href="${sources.kyoto.url}#Sec6">Safety results</a> · Supplementary Table 2 and Extended Data Table 2. ${cite(['kyoto'])}`)}
      ${link('trials/kyotopilot','See the study record')}</div>`;
    tail=link('case/kyoto/decision','Japan’s decision','btn');
  } else {
    view=`<div class="case-body"><h2>One product, one jurisdiction</h2>${decisions()}
      ${note('Postmarketing follow-up','The postmarketing registry lists a target of 35 participants and an OFF motor exam endpoint at week 96. These are planned values. Surveillance of patients treated under the authorization is a separate obligation. '+cite(['jpost','pmda']))}
      ${link('trials/japanpm','Open the postmarketing study')}</div>`;
    tail=link('lab/E08','Authorization and trial windows','btn');
  }
  return bar('Kyoto University','Movement after grafting in Kyoto','The Kyoto study tracked safety in seven people. Six had both sides treated in one operation and entered the motor analysis.')+
    `<div class="wrap">${tabs(items.map(([k,v])=>['case/kyoto/'+k,v]),'case/kyoto/'+active[0],'Kyoto study')}${view}<div class="stepper">${back('program/kyoto','Kyoto profile')}${tail}</div></div>`;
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
  const start = bar('exPDite · Everyday movement','Useful ON time at home','A diary can add up time with good medication response, including periods when involuntary movements are present but do not interfere. '+cite(['diary','tabar']))+`<div class="wrap">${selector}`;
  if(active==='design') return start+`<div class="case-body"><h2>Two trials, each with its own control</h2>
   <p>Both phase 3 registries specify ON time without troublesome dyskinesia. Neither listed posted results at this review. Each compares its treatment with its own sham group.</p>
   <div class="pair">${['inspire','expdite2'].map(id=>trialCard(studies[id])).join('')}</div>
   ${note('Timing of assessments','An initial assessment in INSPIRE-PD Part A can precede randomization. The month 18 endpoint belongs to Part B. Week 78 in exPDite-2 belongs to another study. Directly ranking the products would require a suitable comparison. '+cite(['NCT08001721','NCT06944522']))}</div>
   <div class="stepper">${back('case/diary/hi','Back to diary')}${link('lab/E08','Authorization and trial windows','btn')}</div></div>`;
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
      ${link('lab/E03','Change in useful ON time')}</div></div>
    ${note('Limits of the open-label study','Both groups knew they had received cells. A change from baseline cannot separate the graft’s effect from expectation, changes in care or natural variation. Results do not establish that a higher dose works better. '+cite(['tabar','placebo']))}
    <p>The number of complete diaries and the handling of missing entries affect comparisons between visits.</p>
    <div class="stepper">${back('program/blue','BlueRock profile')}${link('case/diary/design','See randomized designs','btn')}</div></div>`;
}
function visitReadout(m) {
  return `<strong>${m.visit}</strong> · ${m.value.toFixed(1)} h/day · SD ${m.sd.toFixed(1)} h · n = ${m.denominator}`;
}
