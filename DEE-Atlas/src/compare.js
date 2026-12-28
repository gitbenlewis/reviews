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
  return `<section class="experiment" aria-label="Infantile spasms study">${section('Study 01   /   ICISS', 'What changed after the spasms stopped?', link('studies/iciss', 'Study record'))}
    <p class="intro">The International Collaborative Infantile Spasms Study randomized 377 infants to hormonal treatment with vigabatrin or hormonal treatment alone. Change the outcome to follow the evidence. ${cite('iciss follow')}</p>
    ${tabs(route, view, all, 'ICISS outcome')}
    <div class="experimentbody"><div><h3>${heading}</h3><p class="caption">${method}</p>${rows}</div>
    <div class="reading"><span class="kicker">How to read it</span><h3>${take}</h3><p>${detail} ${cite(refs)}</p></div></div>
    <div class="strip">${link('cases/spasms/1', 'Work through the case')}${link('labs/'+(view === 'early'||view === 'safety'?'X06':'X07'), 'Check the arithmetic')}</div></section>`;
}
function cohorts(view = 'all') {
  const solved = view === 'solved', fresh = view === 'new';
  const a = solved ? 'solved' : 'eim', b = fresh ? 'kNew' : 'kAll', c = fresh ? 'kNewE' : 'ke';
  const group = (label, q, n, d, source, description, alt) =>
    `<article class="group ${alt?'orange':''}"><p class="kicker">${label}</p><h3>${q}</h3>
    <div class="groupmetric"><strong>${percent(n, d)}%</strong><span>${value(n)} of ${value(d)} people</span></div>
    <div class="tiles" aria-hidden="true">${Array.from({length:value(d)},(_,i)=>`<i class="${i<value(n)?'on':''}"></i>`).join('')}</div>
    <p>${description} ${cite(source)}</p></article>`;
  return `<section class="experiment">${section('Two different starting groups', 'Which group did the study start with?')}
    <p class="intro">Epilepsy of infancy with migrating focal seizures (EIMFS) is a syndrome. <i>KCNT1</i> is one possible genetic cause. Select a narrower group to see what changes.</p>
    ${tabs('kcnt1/cohorts',solved?'solved':fresh?'new':'all',[['all','Full cohorts'],['solved','Genetically explained EIMFS'],['new','New KCNT1 cases']],'Cohort selection')}
    <div class="cohorts">${group('Start with EIMFS', 'How many had a KCNT1 cause?', 'ek', a, 'burgess',
      solved ? 'The 36 remain in the numerator. The denominator now includes only the 93 people with a genetic explanation.' :
      'Burgess and colleagues enrolled people from 128 families. A genetic cause was found in 93, across 23 genes. Ten had SCN2A findings.',false)}
    ${group('Start with KCNT1', 'How many had EIMFS?', c, b, 'bonardi',
      fresh ? 'Bonardi and colleagues separated 66 previously unpublished cases from the 182 already in the literature.' :
      'The remaining groups were other DEEs (37), sleep-related hypermotor epilepsy (53) and other presentations (6). The series includes earlier reports.',true)}</div>
    <p class="caption">One square per person, grouped by category. Shading shows the numerator. These separate series may overlap. They cannot estimate population prevalence or an individual’s future.</p>
    <div class="strip">${link('chapter/K01','Read the cohort lesson')}${link('labs/X08','Reproduce the fractions')}</div></section>`;
}
