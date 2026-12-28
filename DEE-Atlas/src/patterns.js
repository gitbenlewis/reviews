const strip = (...items) => `<div class="strip">${items.join('')}</div>`;
function eventPanel(id='within') {
  const row = D.events.find(e=>e.id===id)||D.events[0];
  const picture = {
    within: ['Independent region A','Then region B','Single seizure'],
    spread: ['One focus','Propagation','One continuous origin'],
    between: ['First seizure','Later seizure','Separate episodes'],
    interictal: ['Discharges in A','Discharges in B','Between seizures']
  }[row.id];
  return `<section id="event-panel" class="experiment">${section('EEG concepts', 'What happened within one event?')}
    <p class="intro">Read from left to right. These are conceptual relationships. They contain no invented waveforms, patient traces or time measurements.</p>
    ${tabs('patterns/migration',row.id,D.events.map(e=>[e.id,e.label]),'Event comparison')}
    <div class="experimentbody"><div>
    <div class="eventdiagram ${row.id}" aria-hidden="true"><div>${picture[2]}</div>
    <div><span>Region A</span><i>${picture[0]}</i></div>
    <div><span>Region B</span><i>${picture[1]}</i></div>
    <div>Earlier<span></span>Later</div></div></div>
    <div class="reading"><span class="kicker">${row.scale}</span><h3>${row.label}</h3><p>${copy(row.pattern)} ${copy(row.interpretation)} ${cite(row.refs)}</p></div></div>
    <details class="eventtext"><summary>Read the sequence as a table</summary>
    <table><caption>${row.label} · ${picture[2]}</caption>
    <thead><tr><th scope="col">Region</th><th scope="col">Order in the diagram</th></tr></thead>
    <tbody><tr><th scope="row">A · Earlier</th><td>${picture[0]}</td></tr>
    <tr><th scope="row">B · Later</th><td>${picture[1]}</td></tr></tbody></table>
    <p>${copy(row.pattern)} ${cite(row.refs)}</p></details>
    ${strip(link('chapter/K02','Read about EIMFS'),link('cases/migration/1','Inspect the EEG study'))}</section>`;
}
function patternPage(view, sub) {
  const p = D.patterns.find(o=>o.id===view)||D.patterns[0];
  const other = D.patterns.find(o=>o.id===sub && o!==p) || D.patterns.find(o=>o.id===(p.id==='lgs'?'spasms':'lgs'));
  const event = p.id==='migration' && !D.patterns.some(o=>o.id===sub);
  const cols = [['age','Age at onset'], ['seizures','Seizure pattern'],['eeg','EEG'],['development','Development'],['caution','Important context']];
  const rows = event ? [p] : [p,other];
  return titleBlock(crumb('chapters','DEE course')+' / Patterns', 'Syndromes side by side',
    'Use age as context. The ranges mix formal criteria and typical presentations, as labeled. These summaries cannot diagnose an individual.') +
    tabs('patterns',p.id,D.patterns.map(o=>[o.id,o.label]),'Primary syndrome')+
    (event ? eventPanel(sub) : '')+
    `<div class="selector"><h2>${copy(p.title)}</h2><label>Compare with
      <select id="compare" data-pattern="${p.id}">${p.id==='migration'?'<option value="">Event sequence</option>':''}
      ${D.patterns.filter(o=>o!==p).map(o=>`<option value="${o.id}" ${!event&&o===other?'selected':''}>${o.label}</option>`).join('')}</select></label></div>
    <table class="pattern"><thead><tr><th scope="col">Feature</th>${rows.map(o=>`<th scope="col">${o.label} ${cite(o.refs)}</th>`).join('')}</tr></thead>
    <tbody>${cols.map(([k,t])=>`<tr><th scope="row">${t}</th>${rows.map(o=>`<td>${copy(o[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`+
    strip(...rows.map(o=>link('chapter/'+o.lesson,o.label+' lesson')),link('patterns/migration','Event sequence'));
}
main.addEventListener('change',e=>{
  if(e.target.id==='compare') location.hash='patterns/'+e.target.dataset.pattern+(e.target.value?'/'+e.target.value:'');
});
function timeTracks() {
  return `<section class="timeblock">${section('ICISS   /   One study, two clocks','From enrollment to 18 months')}
    <p class="intro">The first visit uses time since entry. The later visit uses age. Read down each column or follow a domain across the study.</p>
    <table class="timeline"><thead><tr><th scope="col">Domain</th>${D.tracks.map(t=>`<th scope="col">${t.label}<span>${t.clock}</span>${cite(t.refs)}</th>`).join('')}</tr></thead>
    <tbody>${[['seizures','Seizures'],['eeg','EEG'],['development','Development'],['treatment','Treatment']].map(([k,tag])=>
      `<tr><th scope="row">${tag}</th>${D.tracks.map(t=>`<td data-label="${t.label}">${copy(t[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="caption">Combination treatment is listed first in both reports. ${cite('iciss follow')}</p></section>`;
}
