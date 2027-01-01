function makeBook(){
  const sheets=[];
  const page=(id,section,title,body,sectionStart=false)=>sheets.push({id,section,title,body,sectionStart});
  const split=(arr,n)=>seq(Math.ceil(arr.length/n),i=>arr.slice(n*i,n*(i+1)));
  const prompt=text=>`<p class="summary">${safe(text)}</p>`;
  const link=(target,text)=>`<a href="#${target}">${safe(text)}</a>`;
  const toLesson=n=>link('lesson-'+num(n),'Method · '+lessons[n-1].title);
  const toLab=n=>link('lab-'+num(n),D.labs[n-1].title);
  const toEx=n=>link('exercise-'+num(n),'Code · E'+num(n));
  const bar=items=>`<div class="jumpbar">${items.join('')}</div>`;
  const row=(k,label)=>{
    const i=sheets.findIndex(s=>s.id===k);
    if(i<0)throw Error('Missing contents item '+k);
    return `<a href="#${k}" class="contents"><span>${safe(label||sheets[i].title)}</span><b>${i+1}</b></a>`;
  };
  const equations=[
    ['Projection and QR',18,19],['Variance and reconstruction',25,27],
    ['Minimum norm and ridge',28,31],['Gradients and predictive error',32,48]
  ];
  const equationKey=id=>'calculation-'+num(equations.find(([,a,b])=>a===id||b===id)[1]);
  const initial=pca();
  page('cover','Reference guide',D.title,
    `<div class="cover-credit"><strong>Benjamin Lewis</strong> · <a href="https://gitbenlewis.github.io/reviews/">Scientific reviews</a> · <a href="https://gitbenlewis.github.io/reviews/#methodology">Methods &amp; sources</a><br>Methods review · Evidence through 29 December 2026</div>
    ${prompt('One projection, two orientations')}
    ${bothPlots(initial,0)}<p>Paired sign changes in scores and loadings preserve both distances and fitted values. The same four samples can support both plots.</p>
    <div class="panel"><strong>A held-out pair of airway samples</strong>
    <p>${link('airway-03','Six training runs')} put 79.21% of their variation on the first axis. ${link('airway-04','Refitting with N061011')} changes the share to 72.57% of the variation in all eight runs.</p></div>
    <p class="caption">The four profiles above are invented. The Wine and airway studies use public observations.</p>`,true);
  page('contents','Navigation','Contents','');
  page('directory','Navigation','Analyses and code','');
  page('start','Principal components','The four sample profiles',
    `${prompt('Expression measurements and metadata have distinct roles.')}${teachingTable()}
    <p>A, B and C are continuous expression values in arbitrary units. Condition and batch are metadata reserved for a different question. Each sample occupies one row. Transposing the matrix would exchange the roles of samples and features.</p>
    ${projectionArt()}${formula(['μ = (10, 10, 4),  S1 − μ = (2, −2, 1)','v₁ = (1, −1, 0)ᵀ/√2,  S1 score = 2√2','Retain PC1 and restore μ → (12, 8, 4)'])}
    <p>Multiply a sample row by a unit loading to obtain its coordinate along that direction. PC1 recovers A and B. PC2 also recovers the deviation in C. ${cites([1,2,6])}</p>`,true);
  page('mirror','Principal components','Invariants under reflection',
    `${scoreTable(initial,0)}${restoreTable(initial)}
    ${formula(['XcᵀXc = [[16, −16, 0], [−16, 16, 0], [0, 0, 4]]','σ² = (32, 4, 0). Sample covariance divides by 3.','First share = 32/36 = 8/9. Rank-one squared error = 4.'])}
    <p>A paired sign flip leaves both the product and every distance unchanged. Flipping just the score breaks reconstruction. Triple C before recentering and its energy becomes 36. The first share is now 9/17. At multiplier √8 the two energies tie. ${cites([2,6,8])}</p>
    ${note('Estimable effects','The two design columns match. The intercept and slopes (12, −4, 0) and (12, −1, −3) both reproduce A. Only the sum of the slopes is identifiable.')}
    ${bar([toLesson(17),toLab(10),toLab(15)])}`);
  page('notation','Field key','Read the symbols',
    `${table('Conventions used throughout',['Symbol','Read as','Check'],[
      ['n × p','Observations by features','Label both axes'],
      ['Xᵢⱼ, Xᵀ','Row i, column j and transpose','Equations start at 1'],
      ['1, I','All ones, identity','Choose matching sizes'],
      ['μ, Xc','Feature means, centered matrix','Column sums vanish'],
      ['uᵀv, ‖v‖₂','Dot product, length','Length squared = vᵀv'],
      ['A ⊙ B, AB','Entrywise product, matrix product','Match axes by ID'],
      ['V, T=XcV','Unit loadings, scores','One score row per sample'],
      ['σ, λ','Singular value, eigenvalue','Gram eigenvalues = σ²'],
      ['β, e','Coefficients, observed minus fitted','Inspect residuals'],
      ['ε, τ','Machine epsilon, rank cutoff','Check near-zero values']
    ],'words')}
    ${note('A calculus bridge','A derivative measures how a small change to one input changes an output. Approximate the slope by comparing values just above and below the current input. A gradient gathers these slopes for all parameters.')}
    <p>Read Σ as a diagonal matrix in the SVD and as addition when it prefixes a sum over entries. The letter D can refer to a design matrix or to graph degrees. The surrounding dimensions tell you which. ${cites([1,2,30])}</p>
    ${bar([toLesson(1),toLesson(32),link('reference-01','Troubleshooting')])}`);
  for(const p of D.lessons){
    for(const l of p.lessons){
      page('lesson-'+num(l.id),p.title,l.title,
        `${prompt(l.summary)}<div class="shape">${safe(l.shape)}</div>
        ${l.id===1?'':`<p>${safe(l.idea)}</p>`}${formula(l.work)}<p>${safe(l.read)}</p>
        ${l.id===1?`<div class="small"><strong>Notation</strong> ${safe(l.idea)}</div>`:''}
        <div class="small"><strong>Derivation</strong> &nbsp;${safe(l.derive)}</div>
        <div class="warning"><p>${safe(l.trap)}</p></div>
        <p>${safe(l.comparison)}</p><div>${cites(l.refs)}</div>
        ${bar([...(l.solution?[link(equationKey(l.id),'Worked equations')]:[]),toLab(l.lab),toEx(p.part)])}`,l===p.lessons[0]);
    }
  }
  for(const l of D.labs){
    const state=specDefaults(l.id),engine=engines[l.id],snap=engine(state);
    const inputs=specs[l.id].filter(c=>!(c.key==='angle'&&l.id>=10)).map(c=>{
      const v=c.items?c.items.find(([key])=>key===c.initial)[1]:c.box?c.initial?'yes':'no':c.initial;
      return `${safe(c.name)} = ${safe(v)}`;
    }).join(' · ');
    const template=document.createElement('template');
    template.innerHTML=snap.body;
    for(const d of $$('details',template.content))d.remove();
    if(l.id===20){
      $('.formula',template.content).remove();
      $('.scroll:last-of-type',template.content)?.remove();
    }
    if(l.id===10){
      const original=$$('.scroll',template.content).find(el=>$('caption',el).textContent.startsWith('Reconstructed'));
      original.outerHTML='<p class="small"><a href="#mirror">Compare all restored values in the opening puzzle.</a></p>';
    }
    for(const d of $$('[tabindex]',template.content))d.removeAttribute('tabindex');
    page('lab-'+num(l.id),D.lessons[Math.floor((l.id-1)/2)].title,l.title,
      `<p>${safe(l.task)}</p>
      <p class="inputs"><strong>Starting values</strong> &nbsp;${inputs}</p>
      <div class="${snap.warning?'warning':'tip'}">${safe(snap.summary)}</div>
      ${template.innerHTML}<div>${cites(lessons[l.lesson-1].refs)}</div>
      ${bar([toLesson(l.lesson),toEx(Math.ceil(l.id/2)),l.id===13?link('ridge-fit','Ridge equations'):link('directory','All analyses')])}`,l.id===1);
  }
  caseSheets(page,prompt,bar,toEx,toLab);
  for(const e of D.exercises){
    const k='E'+num(e.id),values=result.exercises[k];
    page('exercise-'+num(e.id),'Python and R / '+k,e.title,
      `${prompt(e.task)}
      <h2>Run from the extracted directory</h2>${code('python3 -B examples/atlas.py '+k+'\nRscript --vanilla examples/atlas.R '+k)}
      ${table('Reference values · compare at full precision',['Quantity','Value'],Object.entries(values).map(([key,v])=>[key,Math.abs(v)<1e-8&&v!==0?sci(v):fmt(v,8)]))}
      <p>${safe(e.result)}</p>${note('Interpretation',e.why)}
      ${e.id===10?bar([link('wine-01','Wine audit'),link('airway-01','Airway audit')]):bar([toLab(e.id*2-1),toLab(e.id*2),link('reproduce','Software and tolerances')])}`,e.id===1);
  }
  split(D.reference,6).forEach((group,i)=>page('reference-'+num(i+1),'Symbols and symptoms','Troubleshooting '+(i+1),
    group.map(g=>`<section class="refentry"><h2>${safe(g.term)} · ${safe(g.symptom)}</h2><p>${safe(g.meaning)} ${toLesson(g.lesson)} · ${toLab(g.lab)}</p></section>`).join(''),i===0));
  page('reproduce','Methods','Reproduce the calculations',
    `<p>Use the accompanying code ZIP. Keep data and examples beside each other. The HTML needs no server. The optional command below also checks a Rust program compiled by a Python caller.</p>
    ${code('python3 -B examples/check.py\npython3 -B examples/check.py --rust')}
    <p>Tested with Python 3.12.16, NumPy 2.3.5, R 4.5.3 and rustc 1.101.0. The R examples use base functions. The optional original data extraction used SummarizedExperiment 1.40.0.</p>
    ${note('Numerical comparison','Use double precision. Keep σ above max(n,p) ε σ₁. Compare outputs with absolute and relative tolerances 10⁻⁸. For the sensitive QR example E04, use absolute 5×10⁻⁷ and relative 2×10⁻⁷. Compare projections and reconstruction before individual signs.')}
    <p>Ordinary tables round to four decimal places, percentages to two. Exercise summaries include extra precision. The reference file keeps ten significant digits. This teaching atlas has no systematic literature cutoff. Sources were checked 29 December 2026.</p>
    <h2>Rights and transformations</h2>${attribution()}`,true);
  [D.sources.slice(0,6),D.sources.slice(6,12),D.sources.slice(12,18),...split(D.sources.slice(18),5)].forEach((group,i)=>page('sources-'+num(i+1),'References','Sources '+group[0].id+'–'+group.at(-1).id,
    group.map(s=>sourceEntry(s).replace('</article>',`<p class="caption">${safe(s.url)}</p></article>`)).join(''),i===0));
  for(const [title,a,b] of equations){
    const body=[a,b].map(id=>{
      const l=lessons[id-1];
      return `<article class="proof"><h2>${safe(l.solution.title)}</h2>
        ${equationSteps(l.solution.steps)}
        <div class="caption">${toLesson(id)}　${cites(l.refs)} ${id===31?link('ridge-fit','Two slopes →'):''}</div>
        </article>`;
    }).join('');
    page(equationKey(a),'Worked equations',title,body,a===18);
  }
  page('ridge-fit','Worked equations','Two slopes and an unpenalized intercept',
    `<p>Four training rows have response (6.5, 1.5, 3.5, 0.5) and predictors x and x + 0.2z. Here x = (1, −1, 1, −1) and z = (1, 1, −1, −1). Compare the unpenalized solution with λ = 4.</p>
    ${[0,4].map(lambda=>`<article class="proof"><h2>λ = ${lambda}</h2>${equationSteps(ridgeSystem(ridgeFit(lambda),lambda))}</article>`).join('')}
    <div class="caption">${toLab(13)}　${link(equationKey(31),'One slope')}　${cites(lessons[30].refs)}</div>`);
  sheets[1].body=`${prompt('Matrices, models and their applications')}
    <p>The same matrix operations underlie prediction from chemical measurements and paired comparisons in expression data. Each topic links to a figure and a reproducible calculation.</p>
    ${row('start','Principal components and notation')}${D.lessons.map(p=>row('lesson-'+num(p.lessons[0].id),p.title)).join('')}
    ${row('directory','Analyses and code')}${row('wine-01','UCI Wine')}${row('airway-01','Paired airway expression')}
    ${row('reference-01','Symbols and troubleshooting')}
    ${row('reproduce','Reproduction and attribution')}${row('sources-01','Numbered references')}${row(equationKey(18),'Worked equations')}`;
  sheets[2].body=`<p>The figures use the initial values from the interactive reader. The code archive supplies matching Python and R programs.</p>`+
    D.lessons.map(p=>`<div class="entry"><strong>${p.title}</strong>
      <div>${D.labs.filter(l=>Math.ceil(l.id/2)===p.part).map(l=>link('lab-'+num(l.id),l.title)).join(' · ')}</div>
      <div>${link('exercise-'+num(p.part),'E'+num(p.part)+' '+D.exercises[p.part-1].title)}</div></div>`).join('');
  return printLayout(sheets);
}

function caseSheets(page,prompt,bar,toEx,toLab){
  const w=wcase;
  page('wine-01','Case study / Wine','Three components preserve the same two errors',
    `${prompt('Cultivar classification uses 13 chemical measurements.')}
    <p>Both classifiers miss W062 and W119 among 36 test wines. S. Aeberhard and M. Forina measured 178 wines from three cultivars. Exclude the class label, row ID and fold. Retain all 13 measurements in source order. ${cites([15])}</p>
    ${table('Saved stratification · shuffle each class with seed 1701',['Cultivar','Training','Test'],[1,2,3].map((j,i)=>[j,[47,57,38][i],w.truth.filter(t=>t===j).length]))}
    <p>Within each class, set aside roughly one fifth for testing. Assign the remaining rows to five validation folds in rotation. Fit feature means, sample standard deviations, PCA and class centroids inside each fold. Keep the test set separate throughout selection. ${cites([8,14,16])}</p>
    ${table('Check one training feature · alcohol',['Fold','Fit n','Validation n','Mean','Sample SD'],w.validation.map(f=>[f.fold,f.fit,f.held,fmt(f.mean[0]),fmt(f.sd[0])]))}
    ${note('Freeze the rule','Use unweighted Euclidean distance to the three class means. Tied distances go to the lower class number. Pool validation predictions, then average the three class recalls. Among ranks 1–12 pick the smallest tied maximum. Keep majority and full-feature predictions as baselines.')}
    ${bar([toLab(19),toEx(10)])}`,true);
  page('wine-02','Case study / Wine','Rank selection on training data',
    `<p>Each training observation contributes one out-of-fold prediction per candidate. Recall for a cultivar is the fraction of that cultivar correctly labeled. Balanced accuracy gives each cultivar the same weight. ${cites([17])}</p>
     ${wineValidation()}${note('Decision',`Select rank ${w.chosen}. Refit on ${w.train.length} training rows. The leading ${w.chosen} directions explain ${pct(sum(w.model.shares.slice(0,w.chosen)))} of standardized training variation. The selection criterion was predictive performance.`)}
     <p>The held-out comparison uses a fixed rank and fixed training transforms. A tie on this split cannot establish a general advantage for compression.</p>`);
  page('wine-03','Case study / Wine','Held-out performance',
    `${confusion('pca')}${confusion('full')}${confusion('majority')}${wineAudit()}
    ${note('Majority baseline','Always predicting cultivar 2 produces recalls 0, 1 and 0. Their mean is one third. Neither the class counts nor the fitted centroids may be chosen from the test rows.')}`);
  page('airway-01','Case study / Airway','Paired airway expression',
    `${prompt('PC1 explains 79.21% of training variation in six runs. Refitting on all eight gives 72.57% of a different total.')}<p>Use Bioconductor airway 1.34.0, the original gene-level count object from GSE52778. Match assay columns by run to the SRA and GEO sample records. Retain one untreated and one dexamethasone observation per primary cell line. Exclude albuterol, the alternate gse object and the Salmon examples. ${cites([18,19,20,21,32,33])}</p>
    ${airwayTable()}
    <p>Select the first 32 genes in package order without inspecting response or variability. Retain observed zeros. For each run, divide by its assigned total across all 63,677 genes, multiply by one million and add one before taking log₂.</p>
    ${formula(['ENSG00000000003 in SRR1039508','log₂(1 + 10⁶ × 679 / 20637971) ≈ 5.0832'])}
    ${note('Descriptive and transfer analyses','Use all pairs to describe within-line differences. For a transfer exercise, keep the complete N061011 pair outside the fitted PCA. The run-specific denominator uses only that run.')}
    ${bar([toLab(15),toLab(16),toEx(8)])}`,true);
  page('airway-02','Case study / Airway','The paired shift',
    `<p>For each gene, fit the ordinary least-squares design ~ cell + dex. The intercept belongs to untreated N61311. Three indicators allow other baseline levels. One treatment coefficient captures the common shift. ${cites([22])}</p>
    ${matrix('Design rank 5',bio.design,bio.samples.map(r=>r.run),['Intercept',...bio.lines.slice(1),'trt'],'Run')}
    ${pairTable(0)}${formula(['Mean of four differences = '+fmt(mean(bio.differences.map(d=>d[0])),6),'Fitted dex term = '+fmt(bio.contrast[0],6)])}
    <p>In this balanced, equally weighted fit the two answers agree. Comparing the second gene, ENSG00000000005, shows a recorded zero in every run. Its transformed coordinate is constant. It cannot be standardized by its own sample SD.</p>`);
  for(const [i,set] of ['transfer','exploratory'].entries()){
    const t=document.createElement('template');
    t.innerHTML=airwayScores(set);
    $('details',t.content).remove();
    $('h3',t.content).remove();
    page('airway-0'+(3+i),'Case study / Airway',i?'Refitting includes N061011':'Projection of the held-out pair',
      `${t.innerHTML}${i?note('Evidence boundary','The fixed panel and its transformation support an exploratory summary. No differential-expression test was run. This comparison cannot estimate patient benefit.','warning'):
        note('A sign change','Reversing PC1 and its loading changes −0.9315 to +0.9315 for SRR1039521. The fitted profile and radius of 1.587932 stay fixed.')}
      <p>${cites([6,8,14,19])}</p>`);
  }
}
function printLayout(sheets){
  document.body.innerHTML=sheets.map(({id,section,title,body},i)=>`<section class="sheet" id="${id}">
    <div class="running"><strong>Linear Algebra Atlas</strong><span>${safe(section)}</span></div>
    <div class="paper"><h1>${safe(title)}</h1>${body}</div>
    <div class="folio"><a href="#contents">Contents</a><span>29 December 2026 &nbsp; · &nbsp; ${i+1} / ${sheets.length}</span></div>
    </section>`).join('');
  for(const el of $$('a[href^="#"]')){
    const target=el.getAttribute('href').slice(1);
    if(!document.getElementById(target))throw Error('Unresolved print link '+target);
  }
  const errors=[];
  const stats=$$('.sheet').map((el,i)=>{
    const paper=$('.paper',el);
    let px=18;
    const fits=()=>paper.scrollHeight<=paper.clientHeight+1&&paper.scrollWidth<=paper.clientWidth+1;
    while(!fits()&&px>14){
      px-=.25;
      paper.style.fontSize=px+'px';
    }
    if(!fits())errors.push([el.id,paper.scrollHeight,paper.scrollWidth]);
    const fill=Math.round(100*(paper.lastElementChild.getBoundingClientRect().bottom-paper.getBoundingClientRect().top)/paper.offsetHeight);
    return {id:el.id,px,fill,sectionStart:sheets[i].sectionStart};
  });
  if(errors.length)throw Error('Oversized guide pages '+JSON.stringify(errors));
  return stats;
}
