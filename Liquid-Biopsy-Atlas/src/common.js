'use strict';
const $ = query => document.querySelector(query);
const D = JSON.parse($('#atlas-data').textContent);
const blobs = JSON.parse($('#downloads-data').textContent);
const E = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt = n => Number(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2,'0');
const pct = n => n === 0 || n === 1 ? (n*100)+'%' : n<.00005?'≤0.01%':n>.99995?'≥99.99%':(n*100).toFixed(2)+'%';
const uniq = arr => [...new Set(arr)];
const byID = (rows,id) => rows.find(r=>String(r.id)===String(id));
const source = id => byID(D.sources,id);
const study = id => D.studies.find(r=>r.study_id===id);
const design = {strategy:'Strategy trial',selected:'Biomarker-selected trial',cohort:'Observational cohort'};
const routes = [['home','Overview'],['lessons','Topics'],['labs','Analyses'],['studies','Studies'],['cases','Cases'],['library','Library']];
const arrow = '<span aria-hidden="true" class="arrow">→</span>';
const back = '<span aria-hidden="true">←</span>';
const refIDs = ids => Array.isArray(ids) ? ids : (ids || '').split('|').filter(Boolean);
function refs(ids){
  return uniq(refIDs(ids)).map(id=>{
    const s=source(id);
    return `<a class="ref" aria-label="Source ${D.sources.indexOf(s)+1}, ${E(s.authors)}" title="${E(s.title)}" href="#source/${s.id}">[${D.sources.indexOf(s)+1}]</a>`;
  }).join(' ');
}
const refline = ids=>`<div class="citeline">Sources ${refs(ids)}</div>`;
const eyeline = text=>`<div class="eyeline">${E(text)}</div>`;
const intro = (category,title,text)=>`<div class="intro">${eyeline(category)}<h1>${E(title)}</h1>${text?`<p class="lede">${E(text)}</p>`:''}</div>`;
const linkButton=(to,label,kind='primary')=>`<a class="btn ${kind}" href="#${E(to)}">${E(label)} ${arrow}</a>`;
const weakLink=(to,label)=>`<a class="textlink" href="#${E(to)}">${E(label)} ${arrow}</a>`;
const unitOf = lesson => D.units[lesson.unit-1];
const typeLabel = (value,kind='')=>`<span class="label ${kind}">${E(value)}</span>`;
const sepHead=(opening,title,suffix='')=>`<div class="section-head"><div>${opening?eyeline(opening):''}<h2>${E(title)}</h2></div>${suffix}</div>`;
const crumb=(url,label,tail)=>`<div class="crumb"><a href="#${url}">${back} ${E(label)}</a> <span> / </span> ${E(tail)}</div>`;
const callout=(title,body,kind='')=>`<aside class="callout ${kind}"><h3>${E(title)}</h3><p>${E(body)}</p></aside>`;
const note = (label,body)=>`<div class="note"><strong>${E(label)}</strong> ${E(body)}</div>`;
const dl = entries=>`<dl class="facts">${entries.map(([k,v])=>`<div><dt>${E(k)}</dt><dd>${E(v||'Unavailable')}</dd></div>`).join('')}</dl>`;
function table(title,headers,rows,extra=''){
  return `<div class="table-wrap ${headers.length>2?'multi':''} ${extra}" role="region" aria-label="${E(title)}" tabindex="0"><table><caption>${E(title)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${E(row[0])}</th>${row.slice(1).map((v,i)=>`<td><span class="mobile-key" aria-hidden="true">${E(headers[i+1])}</span>${E(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function pager(before,after){
  return `<nav class="pager" aria-label="Continue">${before?`<a href="#${before[0]}">${back} ${E(before[1])}</a>`:'<span></span>'}${after?weakLink(...after):''}</nav>`;
}
function selectField(key,label,pairs,value){
  return `<label class="ctrl"><span>${E(label)}</span><select data-key="${key}">${pairs.map(([v,l])=>`<option value="${E(v)}" ${String(v)===String(value)?'selected':''}>${E(l)}</option>`).join('')}</select></label>`;
}
function pills(key,label,pairs,value){
  return `<fieldset class="ctrl"><legend>${E(label)}</legend><div class="pills">${pairs.map(([v,l])=>`<button type="button" data-key="${key}" data-value="${E(v)}" aria-pressed="${String(v)===String(value)}">${E(l)}</button>`).join('')}</div></fieldset>`;
}
function nextTo(heading,text,href,action){
  return `<aside class="adjacent">${eyeline(heading)}<p>${E(text)}</p>${weakLink(href,action)}</aside>`;
}
function infoSource(s){
  const n=D.sources.indexOf(s)+1;
  return `<article class="citation" id="source-${E(s.id)}"><div class="cite-id">[${n}]</div><div><h3>${E(s.title)}</h3><p>${E(s.authors)} · ${E(s.venue)} · ${E(s.year)}</p><p>${E(s.locator)}</p><p><b>${E(s.access)}.</b> ${E(s.note)}</p><div class="out-links"><a href="${E(s.url)}" target="_blank" rel="noopener noreferrer">Original source ↗</a>${s.doi?`<a href="https://doi.org/${E(s.doi)}" rel="noopener noreferrer" target="_blank">DOI ${E(s.doi)}</a>`:''}</div></div></article>`;
}

function paper(id,caption){
  const record=source(id);
  return `<a class="paper-link" href="${E(record.url)}" target="_blank" rel="noopener noreferrer">${E(caption||record.title)} ↗</a>`;
}
function evidencePoint(id){
  const s=source(id);
  return `<p class="evidence-point">${paper(id)} · ${E(s.locator)}</p>`;
}
function contrast(guide=false){
  const d=study('dynamic2'),m=study('imvigor011');
  const endpoint=id=>D.results.find(r=>r.result_id===id);
  const a=endpoint('dynamic2-rfs'),b=endpoint('imvigor011-dfs');
  const action=s=>guide?`<a href="#study-${s.study_id}">Study population →</a>`:weakLink('lab/8?study='+s.study_id+'&group=random','Assignment and outcomes');
  return `<div class="studies-contrast">
    <section><h2>DYNAMIC · Stage II colon cancer</h2>
      <p><strong>${fmt(d.screened)} enrolled</strong> · ${fmt(d.randomized)} assigned before test results · ${fmt(d.analysis_n)} in the analysis</p>
      <p>At two years, recurrence-free survival was ${E(a.value)} with guidance and ${E(a.comparator_value)} with standard care. The 95% interval for guided minus standard (−4.1 to +6.2 percentage points) cleared the −8.5-point margin.</p>
      <p class="evidence-point">${paper('dynamic2-2022','Tie et al. · Results and Fig. 2')} · ${action(d)}</p></section>
    <section><h2>IMvigor011 · Bladder cancer</h2>
      <p><strong>${fmt(m.screened)} in surveillance</strong> · 379 positive · ${fmt(m.randomized)} eligible and assigned after detection</p>
      <p>Median disease-free survival was ${E(b.value)} with atezolizumab and ${E(b.comparator_value)} with placebo. The hazard ratio was 0.64 (95% interval 0.47 to 0.87). Both arms tested positive.</p>
      <p class="evidence-point">${paper('imvigor-reg','Registry · Participant flow')} · ${paper('imvigor-fda','FDA · Table 32')} · ${action(m)}</p></section>
    </div>`;
}
function endpointSource(r){
  if(r.result_id==='imvigor011-safety')return 'imvigor-reg';
  if(r.result_id.startsWith('imvigor011-neg'))return 'imvigor-observation';
  if(r.study_id==='imvigor011')return 'imvigor-fda';
  if(r.result_id==='dynamic3-exposure')return 'dynamic3-tab2';
  if(r.result_id==='dynamic3-toxicity')return 'dynamic3-tab3';
  if(r.study_id==='dynamic3')return 'dynamic3-fig2';
  return r.report_id;
}
function studySources(s){
  const ids={dynamic2:['dynamic2-2022'],dynamic3:['dynamic3-fig1','dynamic3-fig2'],
    altair:['altair-2026'],imvigor011:['imvigor-reg','imvigor-fda'],tie2016:['tie-2016']};
  return ids[s.study_id].map(evidencePoint).join('');
}
function endpointBasis(){
  return `<p class="evidence-point">${paper('dynamic3-fig1','Figure 1')} separates the 968 tested participants from the 961 in the survival analyses. The ${paper('dynamic3-reporting','reporting summary, p. 3')} counts recurrence or death from any cause after assignment and censors at last follow-up. The ${paper('dynamic3-sap','analysis plan, pp. 62–63')} agrees. The earlier protocol on p. 47 would have censored deaths from other causes.</p>`;
}
