function programCompare(left,right) {
  const a=programs[left] || programs.aspen, b=programs[right] && right!==a.id ? programs[right] :
    (a.id==='kyoto'?programs.blue:programs.kyoto);
  const selector=(p,alt,side)=>`<label>${side==='left'?'First':'Second'} program
    <select data-route>${D.programs.map(t=>{
      const other=t.id===alt.id?p.id:alt.id;
      return `<option value="programs/${side==='left'?t.id+'/'+other:other+'/'+t.id}" ${p.id===t.id?'selected':''}>${t.name}</option>`;
    }).join('')}</select></label>`;
  const compare=(x,y)=>`<div class="compare-row"><div>${x}</div><div>${y}</div></div>`;
  const initialStudy = p => {
    const s = studies[p.studies[0]];
    return `<a href="#trials/${s.id}">${s.name}</a> · ${p.region}<br>${s.design} ${cite(s.refs)}`;
  };
  const primary = p => {
    const s = studies[p.studies[0]];
    return `<b>${s.window}</b><br>${s.primary} ${cite(s.refs)}`;
  };
  const fields = [
    ['Cell product', p => p.product],
    ['Starting cells and donor', p => p.origin+' · '+p.donor],
    ['Initial study and program region', initialStudy],
    ['Primary assessment', primary],
    ['Immune treatment in the initial study', p => p.immune],
    ['Evidence to date', p => p.signal],
    ['What remains uncertain', p => p.limit]
  ];
  const japan = D.decisions.find(d=>d.id==='japan'), us = D.decisions.find(d=>d.id==='usa');
  return bar('Program comparison','Whose cells? Which study?','Choose two programs. Compare cell source, immune treatment and evidence without ranking outcomes across studies.')+`<div class="wrap">
    <div class="compare">${compare(selector(a,b,'left'),selector(b,a,'right'))}
    ${fields.map(([label,value])=>`<section><h2>${label}</h2>${compare(...[a,b].map(p=>`<span class="compact-name">${p.name}</span>${value(p)}`))}</section>`).join('')}
    <section><h2>Check the reports</h2>${compare(...[a,b].map(p=>cite(p.refs)+'<br>'+link('program/'+p.id,p.name)))}</section></div>
    <p>iPSC means induced pluripotent stem cell. hESC means human embryonic stem cell. ${cite(['nih'])}</p>
    ${note('Where does a decision apply?',`${us.date} · ${us.scope} ${cite(us.refs.slice(0,1))} ${[a,b].some(p=>p.id==='kyoto')?`<br>${japan.date} · Japan granted <a href="#case/kyoto/decision">conditional, time-limited authorization</a> for ${japan.product}. ${cite(japan.refs.slice(0,2))}`:''}`)}
    <section class="block"><h2>All program profiles</h2>${programRows()}</section>${link('lesson/P06','Read about donor relationships')}</div>`;
}

function trialCard(s) {
  return `<article class="trial-card">
    ${eyebrow(s.registry+' · '+s.version)}<h3><a href="#trials/${s.id}">${s.name}</a></h3>
    <div class="tagline"><span class="tag">${s.countType} · ${s.n}</span><span>${s.status}</span></div>
    <p>${s.design}</p><p><b>${s.window}</b> · ${s.primary} ${cite(s.refs.slice(0,1))}</p>
    ${link('trials/'+s.id,'Study details')}</article>`;
}

function profile(p) {
  const ordered = p.studies.map(k=>studies[k]);
  return bar(p.region+' · '+p.origin+' · '+p.donor,p.name,p.product+' · '+p.aliases,'programs','All programs')+
    `<div class="wrap"><div class="reader-grid"><article class="prose">
      <h2>Cell source and treatment</h2><p>${p.context} ${p.immune} ${cite(p.refs.slice(0,4))}</p>
      <h2>What has been reported?</h2><p>${p.signal} ${cite(p.refs)}</p>
      ${note('What remains uncertain',p.limit)}<h3>Ask the study team</h3><p>${p.question}</p></article>
      <aside class="rail"><h3>Study records</h3>${ordered.map(s=>`<p>${link('trials/'+s.id,s.name)}<small>${s.registry}</small></p>`).join('')}
      <hr>${link('lesson/'+p.lesson,'Read lesson '+p.lesson)}<br>${link('programs/'+p.id,'Compare programs')}</aside>
    </div>
    <section class="block top-rule"><h2>Follow the reports</h2><p>Ordered by publication or registry date. A report may describe an earlier visit.</p>
    <ol class="sequence">${D.timeline.filter(t=>t.program===p.id).map(t=>`<li><b>${t.date} · ${t.title}</b>${t.detail} ${cite(t.refs)}</li>`).join('')}</ol></section>
    ${p.id==='kyoto'?decisions():''}
    <section class="block"><h2>Explore the evidence</h2><div class="actions">${link('trials/'+ordered[0].id,'View the first study','btn')}
    ${p.id==='kyoto'?link('case/kyoto/group','Open the Kyoto case'):p.id==='blue'?link('case/diary/hi','Explore the diary'):p.id==='stem'?link('lab/E05','Read the safety reports'):link('lab/E07','Explore cell quality')}</div></section></div>`;
}

function number(m) {
  if (m.unit==='Ki') return 'Ki = '+m.value;
  const change=m.stat.toLowerCase().includes('change'), decimal=m.unit==='hours/day' || m.unit==='points';
  const value=decimal?Math.abs(m.value).toFixed(1):Math.abs(m.value);
  return (m.value<0?'−':change && m.value>0?'+':'')+value+(m.unit==='%'?'%':' '+m.unit);
}

function resultsTable(rows) {
  if(!rows.length) return note('Study design','No outcome estimates are included here for this record. Planned endpoints and enrollment targets describe the study design.');
  const groups=[...new Set(rows.map(m=>m.category))];
  const filter=groups.length>1 ? `<div class="split-head filters">
    <label>Filter observations by measure<select id="measure-filter"><option value="">All measures</option>${groups.map(group=>`<option>${group}</option>`).join('')}</select></label>
    <small id="measure-total" role="status">${rows.length} observations</small></div>` : '';
  return `${filter}<table class="evidence"><caption>Selected observations · SD means standard deviation. A dash means this summary gives no SD. Ranges give the reported minimum and maximum. Population counts refer to people.</caption>
    <thead><tr><th>Measure and role</th><th>When</th><th>Population</th><th>Result</th><th>Source</th></tr></thead>
    <tbody>${rows.map(m=>`<tr data-measure="${m.category}"><th scope="row">${m.metric}<small>${m.state} · ${m.role}</small></th>
    <td data-label="When">${m.visit}</td><td data-label="Population">${m.population}<small>${m.denominator===null?'Visit n unresolved':'n = '+m.denominator}</small></td>
    <td data-label="Result"><b>${number(m)}</b><small>${m.stat} · ${m.rangeLow===null?'SD '+(m.sd??'—'):'Range '+m.rangeLow+' to '+m.rangeHigh}</small></td><td data-label="Source">${m.locator} ${cite(m.refs)}</td></tr>`).join('')}</tbody></table>`;
}

function trials(s) {
  if(!s) return bar('Clinical studies','Trials and follow-up','Select a record for its design, revision date and available observations. Recruitment can change. Study targets and actual enrollment are labeled separately.')+
    `<div class="wrap">${link('case/diary/design','Compare the randomized designs','btn')}
    ${[...D.programs,{id:'context',name:'Related research'}].map(p=>`<section class="block"><h2>${p.name}</h2><div class="grid">${D.studies.filter(s=>s.program===p.id).map(trialCard).join('')}</div></section>`).join('')}</div>`;
  const p=programs[s.program], rows=D.outcomes.filter(m=>m.study===s.id);
  const others=D.studies.filter(x=>x.id!==s.id && x.program===s.program);
  return bar(s.registry+' · '+s.version,s.name,s.design,'trials','Study directory')+`<div class="wrap">
    <div class="facts">${[['Lead organization',s.sponsor],['Phase / type',s.phase],[s.countType,s.n],['Study status',s.status]].map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
    <div class="pair"><article><h2>Main question</h2><p>${s.primary} <b>${s.window}.</b> ${cite(s.refs)}</p><p>Masking · ${s.masking}</p></article>
    <article><h2>Reading the record</h2><p>${s.note} ${cite(s.refs)}</p><p class="small">${s.results}. Journal publications are tracked separately.</p></article></div>
    ${s.cohort==='exPDite original'?note('One group across two registrations','The extension follows the same twelve recipients. Some visit measures have fewer observations. '+cite(['poster','tabar'])):''}
    <section class="block"><h2>Reported observations</h2>${resultsTable(rows)}</section>
    <div class="actions">${p?link('program/'+p.id,p.name+' profile'):link('lesson/P11','Related studies')}${link('downloads','Download evidence tables')}</div>
    ${others.length?`<section class="block"><h2>Related records</h2>${others.map(t=>`<p>${link('trials/'+t.id,t.name+' · '+t.registry)}</p>`).join('')}</section>`:''}</div>`;
}
