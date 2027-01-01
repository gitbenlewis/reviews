function bar(label, v, detail, max = 100, alt = false) {
  return `<div class="bar ${alt ? 'accent' : ''}"><div><span>${label}</span><strong>${detail}</strong></div>
    <div class="track" aria-hidden="true"><i style="width:${v * 100 / max}%"></i></div></div>`;
}
const fraction = (name, top, base, alt = false) =>
  bar(name, percent(top, base), `${value(top)}/${value(base)} · ${percent(top, base)}%`, 100, alt);
function iciss(view, route) {
  const all = [
    ['early', 'Days 14–42'], ['development', '18 months'], ['epilepsy', 'Seizures'], ['safety', 'Safety'], ['response', 'By response']
  ];
  if (!all.some(([id]) => id === view)) view = 'early';
  const [heading, method, rows, take, detail, refs] = {
    early: ['No witnessed spasms', 'Caregiver diary · Days 14 through 42 inclusive',
      fraction('Combination', 'stopA', 'icA') + fraction('Hormonal alone', 'stopB', 'icB', true),
      '15.0 percentage points', 'The absolute advantage for combination treatment was 15.0 points (95% CI 5.1 to 24.9). The diary can establish what was witnessed during this interval. EEG-only activity could escape it.', 'iciss'],
    development: ['Adaptive behavior', 'Mean Vineland composite · Age 18 months · 181 infants per group',
      bar('Combination', value('scoreA'), '73.9 points') + bar('Hormonal alone', value('scoreB'), '72.7 points', 100, true),
      'A different outcome', 'The mean difference for hormonal alone minus combination was −1.2 points (95% CI −4.9 to 2.6, p = 0.55). The study did not establish improved development or equivalence. The chart shows a 0–100 point window of the wider scale.', 'follow'],
    epilepsy: ['Epilepsy at assessment', 'Reported seizures in the preceding 28 days · Age 18 months',
      fraction('Combination', 'yesA', 'eA') + fraction('Hormonal alone', 'yesB', 'eB', true),
      '358 contributed here', 'This endpoint used 180 and 178 infants. Four fewer observations contributed than to the developmental comparison. Coding missing observations as seizure-free would change the result. Reported difference 0.8 percentage points (95% CI −8.8 to 10.4).', 'follow'],
    safety: ['Serious reactions', 'Infants with a serious reaction requiring hospitalization · Initial report',
      fraction('Combination', 'saA', 'icA') + fraction('Hormonal alone', 'saB', 'icB', true),
      '33 infants hospitalized', 'These are counts of affected infants with serious adverse reactions during the initial study. They do not measure all side effects. Similar observed proportions cannot prove equal safety.', 'iciss'],
    response: ['Grouping by early control', 'Mean Vineland composite · Age 18 months · Both treatment arms',
      bar('Early control', value('achieve'), '79.1 points') + bar('No early control', value('persist'), '63.2 points', 100, true),
      'Association after treatment', 'The reported difference was 15.9 points (95% CI 12.4 to 19.5). Early response was observed after assignment. Responders may differ in their underlying conditions, so this is an association. Axis shown from 0 to 100 points.', 'follow']
  }[view];
  return `<section class="experiment" aria-label="Infantile spasms study">${section('Study 01   /   ICISS', 'Spasm control and development in ICISS', link('studies/iciss', 'Study record'))}
    <p class="intro">The International Collaborative Infantile Spasms Study randomized 377 infants to hormonal treatment with vigabatrin or hormonal treatment alone. Change the outcome to follow the evidence. ${cite('iciss follow')}</p>
    ${tabs(route, view, all, 'ICISS outcome')}
    <div class="experimentbody"><div><h3>${heading}</h3><p class="caption">${method}</p>${rows}</div>
    <div class="reading"><h3>${take}</h3><p>${detail} ${cite(refs)}</p></div></div>
    <div class="strip">${link('cases/spasms/1', 'Read the case')}${link('labs/'+(view === 'early'||view === 'safety'?'X06':'X07'), 'Worked calculation')}</div></section>`;
}
function cohorts(view = 'all') {
  const solved = view === 'solved', fresh = view === 'new';
  const a = solved ? 'solved' : 'eim', b = fresh ? 'kNew' : 'kAll', c = fresh ? 'kNewE' : 'ke';
  const group = (label, q, n, d, source, description, alt) =>
    `<article class="group ${alt?'orange':''}"><p class="kicker">${label}</p><h3>${q}</h3>
    <div class="groupmetric"><strong>${percent(n, d)}%</strong><span>${value(n)} of ${value(d)} people</span></div>
    <div class="tiles" aria-hidden="true">${Array.from({length:value(d)},(_,i)=>`<i class="${i<value(n)?'on':''}"></i>`).join('')}</div>
    <p>${description} ${cite(source)}</p></article>`;
  return `<section class="experiment">
    <p class="intro">In epilepsy of infancy with migrating focal seizures (EIMFS), a seizure can move between hemispheres. A change in <i>KCNT1</i> can cause this syndrome or a different form of epilepsy.</p>${cohortTable()}<p class="intro">The 36 people in the first row also appear in the second. The narrower group excludes 42 people without a genetic explanation.</p>
    ${tabs('kcnt1/cohorts',solved?'solved':fresh?'new':'all',[['all','Full cohorts'],['solved','Genetically explained EIMFS'],['new','New KCNT1 cases']],'Cohort selection')}
    <div class="cohorts">${group('Start with EIMFS', 'KCNT1-related cases', 'ek', a, 'burgess',
      solved ? 'The 36 remain in the numerator. The denominator now includes only the 93 people with a genetic explanation.' :
      'Investigators found a cause in 93 people across 23 genes. Ten had SCN2A findings. The 135 participants came from 128 families.',false)}
    ${group('Start with KCNT1', 'EIMFS cases', c, b, 'bonardi',
      fresh ? 'Bonardi and colleagues separated 66 previously unpublished cases from the 182 already in the literature.' :
      'The remaining groups were other DEEs (37), sleep-related hypermotor epilepsy (53) and other presentations (6). The series includes earlier reports.',true)}</div>
    <p class="caption">One square per person. Shaded squares show who had the finding named above each grid.</p>
    <div class="two splittext"><div><h3>Starting with the seizure pattern</h3>
      <p><a href="${sources.burgess.url}">Burgess et al., Participants and phenotyping</a> required onset before six months and migration between hemispheres observed clinically or on an electroencephalogram (EEG). These were international referrals. Fifty-five of 135 had appeared in earlier reports. Testing varied by center. ${cite('burgess')}</p>
      <p>In the <i>KCNT1</i> subgroup, age at assessment ranged from two months to 16 years. People observed at very different ages have had different opportunities to develop a feature. The <a href="${sources.burgessFix.url}">2020 correction</a> addresses reference numbering. ${cite('burgess burgessFix')}</p></div>
    <div><h3>Starting with a genetic finding</h3>
      <p><a href="${sources.bonardi.url}">Bonardi et al., Methods and Figure 1</a> used a compatible clinical presentation and supporting variant evidence for the new cases. Their EIMFS definition included onset within six months, migration on EEG and progressive developmental delay. ${cite('bonardi')}</p>
      <p>Of 66 previously unpublished cases, 33 had EIMFS. By subtraction, the published series contributed 119 of 182. Together they give 152 of 248. The authors checked for duplicate reports within their review. Families could still overlap with the Burgess series. ${cite('bonardi burgess')}</p></div></div>
    <p>The <a href="${sources.eimfs.url}">ILAE diagnostic criteria</a> allow onset before 12 months and flag onset between six and 12 months for closer assessment. The studies used narrower definitions. Pooling their fractions would mix entry criteria. Neither series measures population prevalence or penetrance, the chance that someone carrying a variant will develop the condition. ${cite('eimfs burgess bonardi')}</p>
    <div class="strip">${link('chapter/K01','Cohort selection')}${link('labs/X08','Reproduce the fractions')}</div></section>`;
}
