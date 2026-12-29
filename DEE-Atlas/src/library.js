function download(name, label) {
  return `<button class="download" data-download="${name}">${esc(label)}<span aria-hidden="true">↓</span></button>`;
}
function safetyLinks() {
  return `<div class="safety"><h3>Time-sensitive concerns</h3>
    <p>For an emergency, contact local emergency services. See the <a href="${sources.cdc.url}" target="_blank" rel="noopener">CDC first aid guide</a> for US guidance. For suspected infantile spasms in a child under two, UK NICE guidance calls for urgent specialist guidance and referral within 24 hours. ${cite('cdc niceUrgent')}</p></div>`;
}
function libraryPage() {
  const group = [
    ['DEE-reference-guide.pdf','PDF guide','Read the course, diagrams, worked answers and linked references on paper or offline.'],
    ['DEE-evidence.zip','Evidence tables','Open the public measurements, studies and course tables as CSV, with the field dictionary and bibliography.'],
    ['DEE-examples.zip','Worked examples','Run Python, R, Rust or Python + Rust for each lab with the included public data and check the expected results.']
  ];
  return titleBlock('Library','Downloads and references','Save resources directly from this reader. The files are embedded, so the downloads work without a connection.')+
  `<div class="grid resources">${group.map(([name,label,summary])=>`<section class="card"><small>${name.endsWith('.pdf')?'Document':'Archive'} · ${Math.round(D.downloads[name].length*.75/1024)} KB</small><h3>${label}</h3><p>${summary}</p>${download(name,'Download '+name.split('.').pop().toUpperCase())}</section>`).join('')}</div>
  ${strip(link('sources','Source index'),link('glossary','Glossary'),link('about','Methods and scope'))}
  ${section('Individual files','Data tables')}
  <div class="tables">${Object.keys(D.downloads).filter(name=>name.endsWith('.csv')).sort().map(name=>download(name,name)).join('')}</div>`;
}
function aboutPage() {
  return `<article class="narrow">${titleBlock('Methods','How to read this atlas','Selected public evidence reviewed through 28 December 2026. A clinical education resource for readers, families and researchers.')}
    ${safetyLinks()}
    <h2>Who is represented?</h2><p>The general course covers developmental and epileptic encephalopathies (DEEs) and selected related conditions. The gene section also includes presentations outside DEE. Trial enrollment terms remain tied to their original papers. Definitions follow ILAE sources, with the neonatal framework kept distinct. ${cite('ilae types newborn infant child')}</p>
    <h2>Public data and selection</h2><p>This focused educational review uses published group observations, public clinical classifications, official guidance and labels, trial registries and clearly marked preliminary reports. We used publicly accessible abstracts where full articles were unavailable. Cases follow the named sources. The reader contains no invented patients, private records or diagnostic recordings. Illustrations explain concepts.</p>
    <h2>Reading numbers</h2><p>Reports can share participants. Estimates stay tied to each source, date and unit of analysis. When a source gives rounded percentages we retain their precision. Exercises use published counts when available. A missing value is unknown. A confidence interval marked 95% reflects the method used by that study.</p>
    <h2>Limits</h2><p>This is a selected review without a formal pooled analysis or independent clinical guideline assessment. The content cannot assign a diagnosis, classify an individual’s variant, predict prognosis or select care. Registry designs and recruitment can change. Consult the current public record and treating specialists.</p>
    <h2>Using the reader</h2><p>Choose a numbered citation to read its location. Press Escape to return. Use the slash key to search and Enter to open the first match. Links preserve the selected topic or question. Answers stay on the current page. This reader collects no patient information and sends no analytics.</p>
    ${strip(link('library','Get the files'),link('sources','Review sources'))}</article>`;
}
function resourcesPage(kind, id) {
  if(kind==='glossary') {
    const row = D.glossary.find(g=>g.id===id);
    return titleBlock('Library','Glossary','Terms used across the clinical course and KCNT1 section.')+
      (row?note(esc(row.term),row.meaning,row.refs)+link('glossary','All terms'):'')+
      `<dl class="definitions">${D.glossary.filter(g=>g!==row).map(g=>`<div><dt>${esc(g.term)}</dt><dd>${copy(g.meaning)} ${cite(g.refs)}</dd></div>`).join('')}</dl>`;
  }
  return titleBlock('Library','Public sources','Numbers match the reader, evidence download and guide. Open a source to check the study location. Internet access is required for external sites.')+
    `<div class="refgrid">${D.sources.map(s=>reference(s)).join('')}</div>`;
}
const searchBox = $('#search'), field = $('#term');
const alias = {
  G01:'DEE developmental epileptic encephalopathies definition',
  G07:'EIDEE Ohtahara early myoclonic KCNQ2',G09:'IESS West syndrome infantile epileptic spasms hypsarrhythmia',
  G10:'Dravet SCN1A',G11:'LGS Lennox Gastaut',G12:'DEE SWAS ESES CSWS spike wave sleep',
  G13:'EMAtS Doose',G17:'STXBP1 SCN2A SCN8A CDKL5 KCNQ2 ALDH7A1',
  K02:'EIMFS MMPSI migrating focal',K03:'ADNFLE ADSHE SHE',K05:'p.Arg474His R474H c.1421G>A 39595 NM_020822.3',
  K06:'KNa1.1 Slack Slo2.2',K11:'S230815 ASO KANDLE',K12:'KYRON JZP6979 ABS-1230 Actio Jazz'
};
const normalize = text => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const bestMatch = {
  eimfs:'chapter/K02', kcnt1:'kcnt1', kna11:'chapter/K06', r474h:'chapter/K05', parg474his:'chapter/K05',
  abs1230:'studies/kyron', she:'chapter/K03', dee:'chapter/G01', iess:'chapter/G09', lgs:'chapter/G11',
  scn1a:'chapter/G10', scn2a:'chapter/G17', deeswas:'chapter/G12', iciss:'iciss/early'
};
const searchIndex = [
  ['KCNT1-related epilepsy','Gene focus','kcnt1','KCNT1 epilepsy'],
  ['Syndrome comparison','Tool','patterns','seizure EEG diagnosis'],
  ['Study timeline','Tool','iciss/early','ICISS spasms 18 months'],
  ['Downloads and data','Library','library','PDF reference guide CSV ZIP python R scripts'],
  ['Safety and methods','About','about','safety urgent guidance emergency first aid'],
  ...D.studies.map(s=>[s.title,'Study · '+s.code,'studies/'+s.id,s.code+' '+s.topic+' '+s.population]),
  ...D.lessons.map(l=>[l.title,l.id+' · Lesson','chapter/'+l.id,(alias[l.id]||'')+' '+l.lead+' '+l.body+' '+l.interpretation]),
  ...D.cases.map(c=>[c.title,'Case','cases/'+c.id+'/1',c.origin]),
  ...D.labs.map(l=>[l.title,l.id+' · Lab','labs/'+l.id,l.tag+' '+l.intro+' Python R Rust PyO3 Cargo Python + Rust']),
  ...D.glossary.map(g=>[g.term,'Glossary','glossary/'+g.id,g.meaning]),
  ...D.sources.map(s=>[s.title,'Source '+numbers[s.id],'source-'+numbers[s.id],s.author+' '+s.doi+' '+s.pmid+' '+s.locator])
].map(([title,tag,href,more])=>({title,tag,href,front:normalize(title+' '+tag),index:normalize(title+' '+tag+' '+more)}));
function search() {
  const q = field.value.trim(), match = words(q).map(normalize).filter(Boolean);
  const preferred = bestMatch[normalize(q)];
  const score = item => item.href===preferred ? 2 : Number(match.every(m=>item.front.includes(m)));
  const hits = !q ? searchIndex.slice(0,5) : !match.length ? [] : searchIndex.filter(item=>match.every(m=>item.index.includes(m)))
    .sort((a,b)=>score(b)-score(a));
  $('#results').innerHTML = `<p class="caption" role="status">${!q?'Quick links':hits.length?hits.length+' matches':'No matches. Try a syndrome, gene, variant or trial name.'}</p>`+
    hits.map(item=>`<a class="rowlink" href="#${item.href}"><small>${esc(item.tag)}</small><span>${esc(item.title)}</span><span aria-hidden="true">›</span></a>`).join('');
}
function openSearch() {
  closeMenu();
  field.value='';
  search();
  searchBox.showModal();
  field.focus();
}
field.oninput=search;
field.onkeydown=e=>{if(e.key==='Enter')$('#results a')?.click();};
