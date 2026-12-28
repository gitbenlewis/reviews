'use strict';
const D = JSON.parse(document.querySelector('#data').textContent);
const main = document.querySelector('main');
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const get = (rows,id) => rows.find(item => item.id===id);
const num = n => n.toLocaleString('en-US');
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : 'Undefined';
const link = (path,label,cls='') => `<a class="${cls}" href="#${esc(path)}">${esc(label)}</a>`;
const button = (path,label,primary=false) => link(path,label,primary?'btn primary':'btn');
const crumb = (...parts) => `<div class="crumb">${link('home','Atlas')} / ${parts.join(' / ')}</div>`;
const route = () => location.hash.slice(1) || 'home';
const ref = ids => ids.split(' ').map(id => {
  const index = D.sources.findIndex(s => s.id===id);
  const origin = route().startsWith('sources/') ? '' : '/'+route();
  return `<a class="cite" title="${esc(D.sources[index].title)}" href="#sources/${id}${esc(origin)}">[${index+1}]</a>`;
}).join(' ');
const external = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const download = name => `<a class="btn" download="${esc(name)}" href="data:${D.files[name].type};base64,${D.files[name].bytes}">${esc(name)} ↓</a>`;
function sourceCard(id,origin) {
  const s=get(D.sources,id);
  return `${crumb(link('sources','Sources'),s.kind)}
    <h1>${esc(s.title)}</h1><p class="lead">${esc(s.author)} · ${esc(s.venue)} · ${s.year}</p>
    <p><b>Read</b> · ${esc(s.locator)}</p><p>${external(s.url,'Open original source')}</p>
    <div class="row">${origin?button(origin,'← Return to figure or text',true):''}${button('sources','All sources')}</div>`;
}
function questions(chapter) {
  return `<section><h2>Check your reasoning</h2><div class="pair">${D.questions.filter(q=>q.chapter===chapter).map((q,i)=>
    `<div class="panel quiz" data-question="${q.id}"><p class="eyebrow">Question 0${i+1}</p><h3>${esc(q.prompt)}</h3>
    <div class="row">${((Number(chapter)+i)%2?['wrong','right']:['right','wrong']).map(key=>
      `<button data-choice="${key}">${esc(q[key])}</button>`).join('')}</div>
    <div class="feedback" role="status"></div></div>`).join('')}</div></section>`;
}
main.addEventListener('click',e=>{
  const choice=e.target.closest('[data-choice]');
  if(!choice)return;
  const el=choice.closest('.quiz'), q=get(D.questions,el.dataset.question);
  el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===choice));
  el.querySelector('.feedback').innerHTML=`<strong>${choice.dataset.choice==='right'?'Correct.':'Look again.'}</strong> ${esc(q.why)} ${ref(q.sources)}`;
});
function rna(selected='attempted') {
  const row=id=>get(D.flow,id), n=row('positive').count;
  const passed=selected==='successful', d=row(passed?'successful':'attempted').count;
  return `${crumb(link('labs','Labs'),'01 · Assay yield')}
    <h1>Which samples count?</h1>
    <p class="lead">A DNA panel found no known driver. What did sequencing the RNA add? Follow the lung adenocarcinomas in the study by Benayed and colleagues. ${ref('rna')}</p>
    <section class="pair">
      <div class="panel"><p class="eyebrow">Choose a denominator</p>
        <div class="row" role="group" aria-label="Denominator">${['attempted','successful'].map((k,i)=>`<button data-rna="${k}" aria-pressed="${selected===k}">${['All attempts','Successful tests'][i]}</button>`).join('')}</div>
        <div aria-live="polite"><strong class="metric">${pct(n,d)}</strong><h3>${n} / ${d} · ${passed?'per successful test':'per attempt'}</h3>
        <p>${passed?'This recalculation asks how often an interpretable RNA result revealed a driver. Remove the 22 coverage failures from the denominator.':'The authors reported 14% in the abstract. This calculation keeps the 22 coverage failures in the workload and rounds to one decimal place.'}</p></div>
        <div class="note">A failed test leaves the tumor status unknown. Neither fraction estimates sensitivity or the prevalence in all lung cancers. ${ref('rna')}</div>
        <div class="row"><button data-rna="reset">Reset</button>${download('flow.csv')}</div>
      </div>
      <div class="panel"><p class="eyebrow">Specimens · relative to initial series</p>
        ${D.flow.map(r=>`<div class="barline ${r.id===selected?'selected':''}"><span>${r.label}</span><b>${num(r.count)}</b><span class="rail"><i style="width:${r.count*100/D.flow[0].count}%"></i></span><small>${r.meaning}</small></div>`).join('')}
        <small>Reported counts · Figures 2 and 3A ${ref('rna')}</small></div></section>${questions('07')}`;
}
main.addEventListener('click',e=>{
  if(!e.target.dataset.rna)return;
  const key=e.target.dataset.rna==='reset'?'attempted':e.target.dataset.rna;
  history.replaceState(null,'','#labs/rna/'+key);
  main.innerHTML=rna(key);
  main.dataset.route=route();
  main.querySelector('[data-rna="'+key+'"]').focus({preventScroll:true});
});
