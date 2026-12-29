function renderPharmacologyLab(root,id,params,{D,cite,esc,link,opts,select,replace}) {
  const find = name => root.querySelector('#pharm-'+name);
  function save(...parts) {
    root.querySelector('.pharm-fallback')?.remove();
    replace(['lab',id,...parts].join('/'));
  }
  let invalid=false;
  function pick(index,values,fallback=values[0]) {
    if(values.includes(params[index])) return params[index];
    if(params[index]!==undefined) invalid=true;
    return fallback;
  }
  const field = (name,label,options,value) => select('pharm-'+name,label,opts(options,r=>r[0],r=>r[1],value));
  const legend = (a,b) => `<div class="pharm-key"><span>${a}</span><span>${b}</span></div>`;

  // Both panels share the same time axis convention. Each quantity has its own vertical scale.
  function plot(times,series,ticks,top,selected,points) {
    const x = t => 35+252*t/times.at(-1);
    const y = n => 131-115*n/top;
    const marker = (i,t,n,active) => {
      const size=active?5:3;
      return i ? `<rect x="${x(t)-size}" y="${y(n)-size}" width="${2*size}" height="${2*size}"/>` :
        `<circle cx="${x(t)}" cy="${y(n)}" r="${size}"/>`;
    };
    return `<svg class="pharm-plot" viewBox="0 0 304 160" aria-hidden="true">
      ${[top,top/2,0].map(n=>`<path stroke="var(--line)" d="M35 ${y(n)}H287"/>
        <text x="27" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('')}
      ${ticks.map(t=>`<text x="${x(t)}" y="151" text-anchor="middle">${t}</text>`).join('')}
      <path d="M${x(selected)} 5V135" stroke="var(--soft)" stroke-dasharray="2 3"/>
      ${series.map((s,i)=>`<g class="pharm-trace-${i}">
        <polyline points="${s.map((v,j)=>x(times[j])+','+y(v)).join(' ')}" fill="none" stroke-width="2.5" ${i?'stroke-dasharray="6 4"':''}/>
        ${s.map((n,j)=>times[j]===selected||points?marker(i,times[j],n,times[j]===selected):'').join('')}
      </g>`).join('')}
    </svg>`;
  }

  function washout() {
    const rates=['0.01','0.002','0.001','0.0005'];
    function integer(i,limit,initial) {
      if(/^\d+$/.test(params[i]) && +params[i]<=limit) return +params[i];
      if(params[i]!==undefined) invalid=true;
      return initial;
    }
    const slider = (name,label,unit,value,max) => `<label class="pharm-slider" for="pharm-${name}">
      <span>${label}</span><strong aria-hidden="true" id="pharm-${name}-read">${value} ${unit}</strong>
      <input type="range" id="pharm-${name}" min="0" max="${max}" step="1" value="${value}">
    </label>`;
    root.innerHTML=`<div class="pharm-binding">
      <div class="pharm-settings">
        <p class="pharm-heading">Synthetic experiment</p>
        <h3>One site, two ligands</h3>
        <p>Start each ligand at equilibrium in a separate sample. At minute zero, remove the free ligand. Bound molecules can leave but cannot rebind.</p>
        ${slider('time','Time since washout','min',integer(0,120,10),120)}
        ${slider('free','Free ligand before washout','nM',integer(1,50,10),50)}
        ${field('rate','Association rate of A (nM⁻¹ min⁻¹)',rates.map(r=>[r,r]),pick(2,rates))}
        <p class="quiet">B stays at 0.001 nM⁻¹ min⁻¹. Changing A also changes its dissociation rate so both equilibrium dissociation constants stay at 10 nM.</p>
      </div>
      <figure class="pharm-figure">
        <figcaption class="pharm-heading">Synthetic · occupied sites (%)</figcaption>
        ${legend('Ligand A','Ligand B')}
        <div id="pharm-curves"></div>
        <p class="pharm-axis">Minutes after washout</p>
        <div id="pharm-occupied" class="pharm-reading" role="status"></div>
      </figure>
    </div>
    <div id="pharm-rates"></div>
    <details><summary>Reproduce the washout calculation</summary>
      <p>Free concentration L is constant until washout. One ligand binds reversibly at one site. K<sub>d</sub> = k<sub>off</sub> / k<sub>on</sub>. The initial occupied fraction is θ(0) = L / (L + K<sub>d</sub>). At time t after washout, θ(t) = θ(0) × exp(−k<sub>off</sub> × t).</p>
      <p>Dissociation half-life is ln(2) / k<sub>off</sub>, the time for half the bound complexes to dissociate. Mean residence time is 1 / k<sub>off</sub>. This model omits ligand depletion, target turnover, covalent reactions and transport into cells. Occupancy alone cannot predict a clinical response. ${cite(['p36040645','p31030171'])}</p>
      <div id="pharm-trajectory"></div>
    </details>`;
    const time=find('time'), free=find('free'), rate=find('rate');
    const times=Array.from({length:121},(_,i)=>i);
    const ticks=[0,30,60,90,120];
    const row = (label,values) => `<tr><th scope="row">${label}</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`;
    const pct = n => n>0 && n<0.005 ? '&lt;0.01%' : n.toFixed(2)+'%';
    function draw() {
      const t=+time.value, l=+free.value, kd=10;
      const on=[+rate.value,0.001], off=on.map(k=>kd*k);
      const initial=100*l/(l+kd);
      const curves=off.map(k=>times.map(min=>initial*Math.exp(-k*min)));
      const at = minute => curves.map(c=>pct(c[minute]));
      const status = l===0?'With no ligand at the start, both samples remain unoccupied.':
        on[0]===on[1]?'Both rates match. The two curves coincide.':
        t===0?'Both samples start at the same occupancy. Move forward in time to see the difference.':
        `Ligand ${on[0]>on[1]?'B':'A'} leaves more slowly, so more sites remain occupied.`;
      for(const [node,unit] of [[time,'min'],[free,'nM']]) {
        const read=node.value+' '+unit;
        root.querySelector('#'+node.id+'-read').textContent=read;
        node.setAttribute('aria-valuetext',read);
      }
      find('curves').innerHTML=plot(times,curves,ticks,initial>50?100:50,t,false);
      find('occupied').innerHTML=`<strong>${t} min · A ${at(t)[0]} · B ${at(t)[1]}</strong><p>${status}</p>`;
      find('rates').innerHTML=`<table class="pharm-table"><caption>Synthetic · comparison at ${l} nM before washout</caption>
        <thead><tr><th scope="col">Quantity</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody>
        ${row('Association (nM⁻¹ min⁻¹)',on)}
        ${row('Dissociation (min⁻¹)',off)}
        ${row('Equilibrium K<sub>d</sub> (nM)',[kd,kd])}
        ${row('Half-life (min)',off.map(k=>(Math.LN2/k).toFixed(2)))}
        ${row('Mean residence (min)',off.map(k=>1/k))}
        ${row('Occupied at washout',at(0))}
        ${row('Occupied at '+t+' min',at(t))}
      </tbody></table>`;
      find('trajectory').innerHTML=`<table class="pharm-table"><caption>Synthetic · occupied sites at labeled times</caption>
        <thead><tr><th scope="col">Minutes</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
        <tbody>${[...new Set([...ticks,t])].sort((a,b)=>a-b).map(min=>row(min,at(min))).join('')}</tbody></table>`;
    }
    time.oninput=free.oninput=draw;
    time.onchange=free.onchange=rate.onchange=()=>{draw();save(time.value,free.value,rate.value);};
    draw();
  }

  function interventions() {
    const designs=[
      ['gefitinib','EGFR','kinase','The ATP pocket must be accessible inside the cell.'],
      ['lapatinib','EGFR','kinase','The kinase must be able to adopt the conformation that opens the adjacent cavity.'],
      ['osimertinib','EGFR','kinase','Covalent attachment requires an accessible Cys797 and suitable positioning.'],
      ['eai001','EGFR','kinase','The neighboring allosteric pocket must open in a compatible kinase conformation.'],
      ['quizartinib','FLT3','kinase','A compatible arrangement of the activation loop must expose a pocket beside the ATP site.'],
      ['sunitinib','KIT','kinase','Binding to KIT depends on kinase conformation. Removing a part of KIT leaves the other drug targets untested.'],
      ['cetuximab','EGFR','external','Domain III on the outer surface carries the antibody binding site, or epitope.'],
      ['amivantamab','EGFR','external','The EGFR arm requires a surface epitope. The MET arm has a separate target. The reported receptor removal also involved immune cells.'],
      ['tdxd','HER2','external','Direct delivery through HER2 needs surface binding, uptake and payload release. A neighboring cell can still encounter released drug.'],
      ['aflibercept','VEGFR2','ligand','A soluble ligand such as VEGF-A must be available to the trap. Its capture takes place outside the cell.']
    ].map(([key,receptor,site,need])=>({key,receptor,site,need,drug:D.drugs.find(d=>d.id==='t-drug-'+key)}));
    const domains=[['external','Remove the outer domain'],['intact','Keep both domains'],['kinase','Remove the kinase']];
    root.innerHTML=`<div class="pharm-selects">
      ${field('agent','Intervention',designs.map(d=>[d.key,d.drug.name]),pick(0,designs.map(d=>d.key)))}
      ${field('domain','Hypothetical receptor',domains,pick(1,domains.map(d=>d[0])))}
    </div>
    <div id="pharm-target"></div>
    <div id="pharm-assay"></div>`;
    const agent=find('agent'), domain=find('domain');
    function diagram({site,receptor}) {
      const external=domain.value==='external', kinase=domain.value==='kinase';
      const target=site==='external'?52:site==='kinase'?186:20;
      const lost=domain.value===site;
      const label=site==='ligand'?'Free ligand':lost?'Missing site':'Required site';
      const region=(absent,part)=>absent?`<g class="pharm-absent">${part}</g>`:part;
      return `<figure class="pharm-figure">
        <figcaption class="pharm-heading">Hypothetical · ${receptor}</figcaption>
        <svg class="pharm-map" viewBox="0 0 304 239" aria-hidden="true">
          <rect width="304" height="112" rx="6" fill="#f7fbf9"/>
          <rect y="128" width="304" height="111" rx="6" fill="#f3f6fb"/>
          <rect y="113" width="304" height="14" fill="#c4dfd9"/>
          ${Array.from({length:24},(_,j)=>`<path d="M${j*13+2} 115v10" stroke="#88bcb0" stroke-width="3" stroke-linecap="round"/>`).join('')}
          <g stroke="var(--teal)" stroke-width="2">
            ${region(external,`<path d="M152 114v-9q0-18-19-27l-4-16 17-20" fill="none"/>
              <rect x="130" y="33" width="30" height="23" rx="9" transform="rotate(-23 145 45)" fill="#98cec1"/>
              <rect x="118" y="56" width="23" height="26" rx="8" transform="rotate(-28 130 69)" fill="#d1e8e1"/>
              <rect x="134" y="80" width="24" height="22" rx="7" transform="rotate(-26 146 91)" fill="#98cec1"/>`)}
            <rect x="147" y="106" width="10" height="29" rx="4" fill="var(--teal)"/>
          </g>
          <g stroke="var(--blue)" stroke-width="2">
            ${region(kinase,`<path d="M152 135v15q0 6-5 15M145 208q-2 13 14 19" fill="none"/>
              <path d="M126 164q2-10 18-9l19 2q9 3 7 15l-7 8-32-1q-9-3-5-15z" fill="#9bb8ea"/>
              <path d="M132 181l27 8 9-2q9 15-6 23l-25 3q-21-12-5-32z" fill="#c3d6f2"/>`)}
          </g>
          ${site==='ligand'?'<path d="M151 10q8-5 12 4l4 9q-9 13-19 4l-3-6q-2-7 6-11" fill="#fdce91" stroke="var(--rust)" stroke-width="2"/>':''}
          <g fill="var(--soft)" font-size="13">
            <text x="10" y="26">Outside</text><text x="10" y="53">Outer</text><text x="10" y="69">domain</text>
            <path d="M66 63H111M66 186H113" stroke="var(--soft)"/>
            <text x="10" y="151">Inside</text><text x="10" y="190">Kinase</text>
          </g>
          <g stroke="var(--rust)" stroke-width="2.4">
            <path d="M175 ${target}h23" stroke-dasharray="${lost?'3 3':'none'}"/>
            ${lost?`<path d="M154 ${target-6}l12 12m-12 0l12-12"/>`:`<circle cx="160" cy="${target}" r="7" fill="#fff1d7"/>`}
          </g>
          <text fill="var(--rust)" font-size="13" font-weight="600" x="201" y="${target+4}">${label}</text>
        </svg>
        <p class="quiet">${domain.value==='intact'?'Both regions are present.':'A dashed outline marks the missing region.'} The membrane anchor remains. The marker shows the approximate region.</p>
      </figure>`;
    }
    function draw() {
      const design=designs.find(d=>d.key===agent.value);
      const {site,receptor,drug,need}=design;
      const intact=domain.value==='intact';
      const explanation=site==='ligand'?'The soluble ligand remains available in this example. The trap can capture it independently of the receptor.':
        site===domain.value?`Removing the ${site==='kinase'?'kinase':'outer domain'} removes this binding site on ${receptor}.`:
        `The ${site==='kinase'?'kinase':'outer domain'} remains a candidate binding site. The diagram cannot establish binding or sensitivity.`;
      const contrast=domain.value==='external' && receptor==='EGFR'?
        `<p>With the outer domain absent, cetuximab loses its epitope. The kinase still contains the region targeted by gefitinib. ${cite(['p15837620','p18227510'])}</p>`:'';
      find('target').innerHTML=`<div class="pharm-binding">
        ${diagram(design)}
        <div class="pharm-intervention">
          <p class="pharm-heading">${esc(drug.modality)}</p>
          <h3>${esc(drug.name)}</h3>
          <p>${esc(drug.mechanism)} ${cite(drug.refs)}</p>
          <div class="pharm-reading" role="status"><strong>${receptor} · ${intact?'both regions present':domain.value==='external'?'outer domain absent':'kinase absent'}</strong>
            <p>${explanation}</p><p>${esc(need)}</p></div>
          ${contrast}
        </div>
      </div>`;
      const rows=D.measurements.filter(m=>m.drugId===drug.id && m.unit!=='ratio');
      find('assay').innerHTML=`<div class="pharm-report">
        <p class="pharm-heading">Published study · ${esc(drug.name)}</p>
        <p class="quiet">The researchers used their own experimental system. The receptor edits above are hypothetical.</p>
        ${rows.length ? `<div class="pharm-measures">${rows.map(m=>`<div>
            <b>${esc(m.system)} · ${esc(m.metric)}</b>
            <strong>${esc(m.value)} ${esc(m.unit)}</strong>
            <p>${esc(m.conditions)} ${cite(m.refs)}</p>
          </div>`).join('')}</div>`:`<p>${esc(drug.assay)} ${cite(drug.refs)}</p>`}
        <p>${esc(drug.limitation)}</p>
        ${link('drugs/'+drug.id,'Inspect '+drug.name)}
      </div>`;
    }
    agent.onchange=domain.onchange=()=>{draw();save(agent.value,domain.value);};
    draw();
  }

  function exposure() {
    const times=[0,1,2,4,8];
    const totals=[[0,120,100,40,10],[0,60,100,90,50]];
    const free=totals.map((profile,i)=>profile.map(value=>value*[0.1,0.02][i]));
    const axes=[
      ['Total plasma','nM',120,totals],
      ['Free plasma','nM',12,free],
      ['Peripheral signal suppression','%',100,[[0,35,60,50,15],[0,8,20,25,18]]],
      ['Functional response','arbitrary units',24,[[0,2,12,22,9],[0,1,5,10,13]]]
    ];
    const answers=[['','Select an answer'],['a','Profile A'],['b','Profile B'],['unknown','Insufficient evidence']];
    const tracer=D.measurements.find(m=>m.id==='t-measure-osim-brain');
    const format = n => Number(n.toFixed(2));
    root.innerHTML=`<div class="pharm-selects">
        ${field('hour','Synthetic sample time',times.map(t=>[String(t),t+' h']),pick(0,times.map(String),'2'))}
        ${legend('Profile A · 10% free','Profile B · 2% free')}
      </div>
      <p class="quiet">These are fictional plasma samples, peripheral-cell phosphorylation measurements and functional observations. Multiply total plasma concentration by the free fraction for each profile. The signal and response are separate observations.</p>
      <div id="pharm-samples" class="pharm-samples"></div>
      <p id="pharm-comparison" class="pharm-reading" role="status"></p>
      <details><summary>See all simulated samples</summary>
        <p class="quiet">Each line connects the sampled times. The timing of events between observations is unknown. Suppression is relative to the starting signal.</p>
        <div class="pharm-tables">${axes.map(([name,unit,,series])=>`<table class="pharm-table"><caption>Synthetic · ${name} (${unit})</caption>
          <thead><tr><th scope="col">Time (h)</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
          <tbody>${times.map((t,i)=>`<tr><th scope="row">${t}</th><td>${format(series[0][i])}</td><td>${format(series[1][i])}</td></tr>`).join('')}</tbody></table>`).join('')}</div>
      </details>
      <div class="pharm-report">
        <p class="pharm-heading">Tissue exposure · unmeasured</p>
        ${field('tissue','Which profile has higher target occupancy in the brain?',answers,pick(1,answers.map(a=>a[0])))}
        <div id="pharm-answer" role="status"></div>
      </div>
      <details><summary>Compare with an actual brain imaging study</summary>
        <p>Researchers imaged carbon-11 osimertinib in ${esc(tracer.system.toLowerCase())}. ${esc(tracer.metric)} compares the areas under the two tracer curves. The mean ratio was <b>${esc(tracer.value)}</b>. ${esc(tracer.conditions)} ${cite(tracer.refs)}</p>
        <p>${esc(tracer.limitation)} This study is separate from the simulated profiles.</p>
        ${link('drugs/'+tracer.drugId,'Inspect osimertinib')}
      </details>`;
    const hour=find('hour'), tissue=find('tissue');
    function draw() {
      const t=+hour.value, j=times.indexOf(t);
      find('samples').innerHTML=axes.map(([name,unit,top,series])=>`<figure class="pharm-figure">
        <figcaption><span class="pharm-heading">Synthetic · <span class="pharm-unit">${unit}</span></span><b>${name}</b></figcaption>
        ${plot(times,series,times,top,t,true)}
        <p class="pharm-axis">Time (h)</p>
        <div class="pharm-sample">At ${t} h ${legend('A '+format(series[0][j]),'B '+format(series[1][j]))}</div>
      </figure>`).join('');
      const match=totals[0][j]===totals[1][j];
      const a=format(free[0][j]), b=format(free[1][j]);
      const conclusion=t===0?'The profiles share a baseline. Look again at 2 hours.':
        match?'The totals agree. Their different free fractions change the amount of unbound drug.':
        t===8?'Free plasma concentrations agree at this time, while measured suppression and response still differ.':
        t===4?'Profile B has the higher total concentration. A larger fraction of profile A is free, so it has the higher unbound concentration.':
        'The largest measured free concentration for A occurs before its largest functional response. These observations cannot identify the cause of the delay.';
      find('comparison').innerHTML=`<strong>${t} h · Free plasma A ${a} nM · B ${b} nM</strong>${conclusion}`;
      find('answer').innerHTML=tissue.value?`<p><strong>${tissue.value==='unknown'?'Correct.':'Insufficient evidence.'}</strong> The simulated profiles contain no brain measurements. Peripheral signaling and free plasma drug cannot establish local exposure or target binding in the brain. ${cite(['p31266753','p29174542'])}</p>`:'';
    }
    hour.onchange=tissue.onchange=()=>{draw();save(hour.value,...(tissue.value?[tissue.value]:[]));};
    draw();
  }

  function evidence() {
    const claims=[
      ['genotype','Genotype and progression','In advanced GIST treated with imatinib, did time to tumor progression differ across observed genotype groups?','c-s0033','The comparison groups were defined by genotype. Investigators randomized the imatinib dose.'],
      ['progression','Combination after imatinib','After progression on or intolerance to imatinib in advanced GIST, did adding bezuclastinib to sunitinib change progression-free survival?','c-peak','The random assignment compares two regimens. It cannot by itself establish an interaction between treatment and a specific mutation.'],
      ['symptoms','Mastocytosis symptoms','In symptomatic indolent systemic mastocytosis, did adding avapritinib to supportive care change patient-reported symptoms?','c-pioneer','The patient-reported score is the primary outcome. Tryptase and KIT allele burden are separate measurements.'],
      ['survival','Survival after chemotherapy','In lung cancer selected by positive MET staining after platinum therapy, did adding onartuzumab to erlotinib improve overall survival?','c-metlung','The trial can answer the question even if the result is negative. The comparison did not establish a survival benefit.'],
      ['untreated','Benefit versus no imatinib','For patients with a KIT exon 11 alteration, how much longer did imatinib delay progression compared with no imatinib?',null,'The genotype analysis included imatinib recipients. None of these studies supplies an untreated comparison for this question.'],
      ['ranking','Compare across diseases','Which treatment is most effective overall when symptom scores, time to progression and overall survival are combined across diseases?',null,'These analyses use different populations, comparators and outcomes. There is no common measure of benefit here that supports ranking the treatments.']
    ];
    const studies=['c-s0033','c-peak','c-pioneer','c-metlung'].map(key=>D.trials.find(t=>t.id===key));
    root.innerHTML=`<div class="pharm-selects">
        ${field('claim','Question to investigate',claims,pick(0,claims.map(c=>c[0])))}
        ${field('study','Study to inspect',studies.map(s=>[s.id,s.study.split(' · ')[0]]),pick(1,studies.map(s=>s.id)))}
      </div>
      <div id="pharm-context"></div>
      <fieldset class="pharm-decide">
        <legend>Can this study address the question?</legend>
        <button class="solid" type="button" id="pharm-match">Match this study</button>
        <button class="plain" type="button" id="pharm-insufficient">Insufficient evidence in all four</button>
        <p class="quiet">Inspect another study with the menu above. A study can be a match even when it finds no benefit.</p>
      </fieldset>
      <div id="pharm-grade" role="status"></div>`;
    const question=find('claim'), study=find('study'), grade=find('grade');
    const selected = () => studies.find(s=>s.id===study.value);
    const prompt = () => claims.find(c=>c[0]===question.value);
    function describe() {
      const s=selected();
      const context=[
        ['Disease',s.disease],['Setting',s.setting],['Biomarker',s.biomarker],['Allocation',s.design],
        ['Analysis population',s.population],['Outcome examined',s.endpoint+'. '+s.assessment],
        ['Follow-up or cutoff',s.cutoff],['Harms',s.safety]
      ];
      find('context').innerHTML=`<p class="pharm-prompt">${esc(prompt()[2])}</p>
        <div class="pharm-report">
          <p class="pharm-heading">Phase ${esc(s.phase)} · ${esc(s.registry)}</p>
          <h3>${esc(s.study)}</h3>
          <div class="pharm-arms"><div><b>Regimen</b>${esc(s.regimen)}</div><div><b>Comparator</b>${esc(s.comparator)}</div></div>
          <dl class="pharm-facts">${context.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
          <p class="quiet">Source record ${cite(s.refs)}</p>
        </div>`;
      grade.replaceChildren();
      grade.removeAttribute('data-correct');
    }
    function judge(action) {
      const s=selected(), [,,,answer,why]=prompt();
      const sufficient=action==='match';
      const correct=sufficient ? answer===s.id : answer===null;
      const outcome=correct ? sufficient?'Correct study.':'Correct. Evidence is insufficient.':
        sufficient?'This study cannot answer that question.':'One of the studies can answer it.';
      const match=studies.find(t=>t.id===answer);
      const hint=match && s!==match ? 'Compare '+match.study.split(' · ')[0]+' with the inspected study. ':'';
      const references=match?[...s.refs,...match.refs]:studies.flatMap(t=>t.refs);
      grade.dataset.correct=String(correct);
      grade.innerHTML=`<div class="pharm-reading">
          <strong>${outcome}</strong><p>${esc(hint+why)} ${cite(references)}</p>
        </div>
        <div class="pharm-report">
          <p class="pharm-heading">Inspected study · ${esc(s.study)}</p>
          <h3>${esc(s.endpoint)}</h3>
          <p>${esc(s.estimate)} ${cite(s.refs)}</p>
          <p>${esc(s.uncertainty)}</p>
          <p>${esc(s.limitation)}</p>
          ${link('trials/'+s.id,'Read the analysis')}
        </div>`;
    }
    study.onchange=question.onchange=()=>{describe();save(question.value,study.value);};
    for(const action of ['match','insufficient']) {
      find(action).onclick=()=>{judge(action);save(question.value,study.value,action);};
    }
    describe();
    const initial=pick(2,['match','insufficient'],'');
    if(initial) judge(initial);
  }

  if(id==='D1') washout();
  if(id==='D2') interventions();
  if(id==='D3') exposure();
  if(id==='D4') evidence();
  if(invalid) root.insertAdjacentHTML('afterbegin','<p class="quiet pharm-fallback">This link includes an unrecognized setting. The affected control shows its default.</p>');
}
