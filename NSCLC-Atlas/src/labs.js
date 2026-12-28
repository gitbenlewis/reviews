const labs=[
  ['rna','Which samples count?','Reproduce the RNA sequencing yields.','rna'],
  ['anatomy','From lobe to biopsy','Identify the anatomical site and read a limited tissue sample.','aero morph'],
  ['landscape','Two tumor series','Compare event definitions within each histology.','luad lusc'],
  ['oncoprint','Which samples overlap?','Select a gene pair and inspect the evaluable tumors.','camp'],
  ['structure','Inside the EGFR kinase','Rotate three experimental models and measure contacts.','2ITY 2ITZ 2ITO tk cc'],
  ['signals','Routes through a cell','Follow a receptor, a downstream switch and a checkpoint.','growth pd switch'],
  ['purity','One fraction, two mixtures','Vary tumor purity, clone size and copy number.','purity'],
  ['mixture','Cells or donors?','Weight synthetic expression and cell counts.','sc cells'],
  ['biomarkers','Two assay scores','Change stained cells and sequenced territory separately.','tps tmb'],
  ['liquid','A blood draw can miss','Change the number of independent molecules sampled.','sample'],
  ['landmark','Which condition comes first?','Rebuild the TRACERx postoperative table.','mrd'],
  ['survival','Construct a survival curve','Step through events, tied times and censoring.','km'],
  ['timeline','The missing interval','Align sites, tests and progression over time.','res plasma']
].map(([id,title,desc,sources])=>({id,title,desc,sources}));
function labView(id,args){
  const lab=get(labs,id);
  if(!lab)return titleBlock('Interactive labs','Test a definition or change one assumption. Each lab identifies whether it uses a study, an experimental structure or a teaching model.')+
    `<div class="row">${button('cases','Five cases')}${button('exercises','Python and R')}${button('targets','Target index')}</div><div class="grid">${labs.map((l,i)=>jump('labs/'+l.id,l.title,l.desc,chapterId(i+1))).join('')}</div>`;
  return titleBlock(lab.title,lab.desc,crumb(link('labs','Labs'),chapterId(labs.indexOf(lab)+1)))+labBody(id,args);
}
const labMenu=(id,items,code)=>`<div class="row tabs">${items.map(([value,label])=>
  link('labs/'+id+'/'+value,label,'btn'+(value===code?' primary':''))).join('')}</div>`;
const labEnd=(c,ex,refs)=>`<div class="next row"><div>${chapterLink(c)} &nbsp; ${ref(refs)}</div>${ex?button('exercises/'+ex,'Exercise '+ex+' →'):button('labs','More labs')}</div>`;
const wrapTable=(caption,header,rows)=>`<div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption>${esc(caption)}</caption>
<thead><tr>${header.map(k=>'<th scope="col">'+esc(k)+'</th>').join('')}</tr></thead>
<tbody>${rows.map(row=>'<tr>'+row.map((v,i)=>i?'<td>'+esc(v)+'</td>':'<th scope="row">'+esc(v)+'</th>').join('')+'</tr>').join('')}</tbody></table></div>`;
const range=(id,label,value,min,max,unit='',step=1)=>`<label class="slider" for="${id}">${esc(label)}<output id="${id}Out">${value}${unit}</output></label>
  <input type="range" id="${id}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${value}">`;
const reset='<button type="button" id="resetLab">Reset example</button>';
const live='<div id="calculation" aria-live="polite"></div>';
const obs=k=>D.observations.filter(r=>+r.lab===k);
const value=id=>+document.getElementById(id).value;
function labBody(id,args){
  const key=args[0];
  switch(id){
    case 'anatomy':return anatomy(key);
    case 'landscape':return landscape(key);
    case 'structure':return structure(args);
    case 'signals':return signals(key);
    case 'landmark':return landmark(key);
    case 'timeline':return timeline(key);
    case 'survival':return survival(key);
    case 'oncoprint':return oncoprint();
    case 'purity':return pair(panel(eyebrow('Synthetic specimen')+
      range('pur','Tumor cells',12,1,100,'%')+range('carrier','Tumor cells carrying variant',100,1,100,'%')+range('copies','Total copies per tumor cell',2,1,8)+range('mutant','Mutant copies per carrier',1,1,2)+
      '<div class="row"><button id="subclone">Small subclone</button>'+reset+'</div>'),panel(live))+labEnd('05',4,'purity');
    case 'biomarkers':return pair(panel(eyebrow('Synthetic measurements')+
      range('stained','Stained tumor cells of 200',40,0,200)+range('immune','Stained immune cells',15,0,100)+range('mutations','Qualifying mutations',8,0,40)+range('territory','Evaluable territory',.8,.2,2,' Mb',.1)+reset),panel(live))+labEnd('20',0,'tps pdl tmb');
    case 'liquid':return pair(panel(eyebrow('Illustrative sampling model')+range('prob','Mutant molecule fraction',.5,0,3,'%',.1)+
      range('draw','Independent molecules',100,10,2000,'',10)+reset),panel(live))+labEnd('29',9,'sample plasma');
    case 'mixture':return pair(panel(eyebrow('Synthetic mixtures')+
      range('rnaShare','Tumor share of bulk RNA',80,0,100,'%')+range('recovery','Relative recovery for donor B',1,1,10,'×')+reset+
      '<p class="sub">The two controls vary separate mixtures. Recovery scales both the cell count and the number of cells of interest in donor B.</p>'),panel(live))+labEnd('18',7,'cells sc')+button('exercises/6','Bulk expression exercise');
    default:return jump('labs','Choose a lab');
  }
}
function anatomy(key='airway'){
  const mode=['airway','biopsy','squamous'].includes(key)?key:'airway';
  const head=labMenu('anatomy',[['airway','Anatomy'],['biopsy','Gland formation'],['squamous','Keratinization']],mode);
  if(mode==='airway')return head+pair(panel(D.lung+'<small>Anterior view · R marks the person’s right. The orange focus is fictional.</small>'),
    panel(eyebrow('From large airways to alveoli')+field('Trachea','The central air column divides into two main bronchi. The right lung has three lobes and the left has two.')+
      field('Periphery','Small airways lead to alveolar spaces. A core can bring normal lung, tumor and supporting tissue into one specimen.')+
      field('In the tube','The highlighted site gives anatomical context. Look at the tissue before inferring a histologic pattern.')+button('labs/anatomy/biopsy','See a schematic core →',true)))+labEnd('01',0,'aero air');
  const gland=mode==='biopsy';
  let tissue='';
  function ring(cx,cy,r,count,length,thickness,offset){
    return Array.from({length:count},(_,i)=>{
      const angle=i*360/count+offset;
      const dy=-r+Math.sin(i*71)*1.8;
      return `<g transform="translate(${cx} ${cy}) rotate(${angle})"><ellipse cy="${dy}" rx="${thickness}" ry="${length}" fill="#e7acb6" stroke="#aa637a" stroke-width=".85"/><ellipse cy="${dy-2}" rx="${thickness*.55}" ry="${length*.5}" fill="#603f69"/></g>`;
    }).join('');
  }
  if(gland){
    for(const [x,y,r] of [[95,96,48],[268,80,42],[195,220,56],[358,194,38],[18,250,42]]){
      tissue+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8e8"/>`+ring(x,y,r,Math.round(r*.36),24,10,24);
    }
  }else{
    for(const [x,y] of [[122,114],[332,218],[329,-39],[36,315]]){
      tissue+=ring(x,y,99,31,18,11,25)+ring(x,y,70,26,15,10,12)+ring(x,y,46,21,11,8,8);
      for(let r=36;r>=6;r-=6)tissue+=`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.84}" fill="#f4b186" stroke="#b75850" stroke-width="2"/>`;
    }
  }
  return head+pair(panel(`<svg viewBox="0 0 400 290" role="img" aria-label="${gland?'Glands outlined by cells around pale open spaces':'Cell nests surrounding concentric keratin'}"><rect width="400" height="290" fill="#f3dbe1"/>${tissue}</svg>
    <small>Original teaching schematic · stylized cells, no scale. This is not a histology slide.</small>`),
    panel(eyebrow('Fictional biopsy')+'<h2>'+(gland?'An open lumen':'A dense center')+'</h2>'+
      (gland?'<p>Look for a ring of tumor cells around a light cavity. Gland formation supports adenocarcinoma. An empty space alone could be a normal structure, so the lining cells matter.</p>':
      '<p>Trace the nested cells toward the orange whorl of keratin. Keratinization supports squamous differentiation. Poorly differentiated tumors may lack this pattern in a small sample.</p>')+
      '<p class="note">Read morphology with the clinical context and appropriate stains. A diagram cannot establish a diagnosis.</p>'+button('cases/squamous','Try a limited sample'))) + labEnd('03',0,'morph path');
}
function landscape(key='driver'){
  const menu=[['driver','Adenocarcinoma · drivers'],['all','Adenocarcinoma · broader calls'],['squamous','Squamous carcinoma']];
  const data=D.landscape.filter(r=>key==='squamous'?r.sources==='lusc':key==='all'?r.sources==='luad'&&r.positive==='':r.positive!=='');
  return labMenu('landscape',menu,key)+pair(panel(eyebrow('TCGA · '+data[0].cohort_size+' tumors')+
    data.map(r=>{
      const exact=r.positive!=='', p=exact?100*r.positive/r.cohort_size:r.reported_percent;
      return distribution(r.feature,exact?r.positive+' / '+r.cohort_size+' · '+p.toFixed(1)+'%':p+'%',p,key==='squamous'?r.definition:'');
    }).join('')+'<small>Bars run from 0% to 100%. '+(key==='all'||key==='squamous'?'Rounded values as reported.':'Percentages recalculated from reported counts.')+'</small>'),
    panel(eyebrow('Read the definition')+(key==='squamous'?
      '<h2>Pathway or gene?</h2><p>TP53 is the initial automated mutation estimate. Additional manual review flagged potential calls. The other rows summarize groups of genes with distinct event definitions.</p><p>One tumor can appear in several rows. A pathway alteration may include a copy change.</p>':
      '<h2>What makes a driver?</h2><p>Compare EGFR in the two views of the same resected adenocarcinoma series. A count of 26 cancer-associated events yields about 11%. A broader mutation definition gave 14%.</p><p>Both values use the publication’s definitions. Neither is a contemporary estimate for every stage or population.</p>')+
      '<p class="note">These are independent histology series. No joint profiles were reconstructed from these margins.</p>'+download('landscape.csv')))+labEnd('08',1,key==='squamous'?'lusc':'luad');
}
function oncoprint(){
  const genes=Object.keys(D.profiles[0]).slice(2).map(g=>[g,g]);
  return `<div class="filters">${dropdown('hist','Histology',[['all','Both'],['Adenocarcinoma','Adenocarcinoma'],['Squamous','Squamous carcinoma']],'all')}${dropdown('geneA','First gene',genes,'KRAS')}${dropdown('geneB','Second gene',genes,'TP53')}${reset}</div>
  ${live}${labEnd('17',2,'camp co')}`;
}
function matrix(){
  const [hist,a,b]=['hist','geneA','geneB'].map(id=>document.getElementById(id).value);
  const rows=D.profiles.filter(x=>hist==='all'||x.histology===hist);
  const measured=rows.filter(r=>r[a]!=='NA'&&r[b]!=='NA');
  const counts=['11','10','01','00'].map(k=>measured.filter(r=>r[a]+r[b]===k).length);
  const genes=Object.keys(rows[0]).slice(2);
  return `<div class="panel"><p class="eyebrow">Synthetic profiles · A for adenocarcinoma, S for squamous</p>
  <div class="scroll" tabindex="0" role="region" aria-label="Scrollable synthetic profile matrix"><table class="onco"><caption>+ Positive &nbsp; · &nbsp; − Measured negative &nbsp; · &nbsp; ? Unavailable</caption>
  <thead><tr><th>Gene</th>${rows.map(r=>'<th scope="col">'+r.sample+'</th>').join('')}</tr></thead>
  <tbody>${genes.map(g=>`<tr class="${[a,b].includes(g)?'pick':''}"><th scope="row">${g}</th>${rows.map(r=>`<td class="call${r[g]}">${({'0':'−','1':'+',NA:'?'})[r[g]]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`+
  (a===b?'<p class="note">Choose two distinct genes to count joint calls.</p>':pair(panel(eyebrow('Joint coverage')+
    `<h2>${measured.length} of ${rows.length} evaluable</h2><p>Both positive · <b>${pct(counts[0],measured.length)}</b></p>
    <p>${measured.length?'Only columns with both genes measured enter this calculation.':'Neither a positive nor a negative frequency can be calculated without a jointly measured sample.'}</p>`),
    panel(wrapTable('Synthetic counts',[a+' / '+b,b+' +',b+' −'],[[a+' +',counts[0],counts[1]],[a+' −',counts[2],counts[3]]]))));
}
function signals(key='ras'){
  const pathways={
    ras:['MAPK signaling',['EGFR','RAS–GTP','RAF','MEK','ERK'],'Follow the signal from a receptor kinase to a cascade of downstream kinases. KRAS G12C supplies a cysteine for a state-dependent inhibitor. A BRAF V600E trial tests another point in the cascade.','KRAS','growth switch braf'],
    pi3k:['PI3K signaling',['Receptor kinase','PI3K','PIP3','AKT'],'PI3K generates a lipid signal at the membrane. PTEN can remove that signal. A PIK3CA alteration and loss of PTEN therefore affect different steps. A sequencing result does not measure net pathway flux.','PTEN','growth lusc'],
    immune:['Immune checkpoint',['Cell with PD-L1','PD-1 on T cell','Inhibitory signaling','Reduced T-cell activity'],'The ligand and receptor sit on interacting cells. Blocking the inhibitory interaction can release a brake, but the T cell still needs antigen recognition. This branch represents inhibition rather than a proliferative kinase cascade.','PD-1','pd pd1'],
    bypass:['Bypass at progression',['MET copy gain','Potential extra signaling','Persistent output'],'Increased MET copies may provide an alternative route when EGFR is inhibited. A paired change is evidence to investigate, not a direct measurement of signal activity. Consider lesion site and assay sensitivity.','MET','res elios']
  };
  const [title,nodes,note,target,refs]=Object.hasOwn(pathways,key)?pathways[key]:pathways.ras;
  return labMenu('signals',Object.entries(pathways).map(([id,row])=>[id,row[0]]),key)+pair(
    panel('<div class="cascade">'+nodes.map(n=>'<span>'+n+'</span>').join('<i aria-hidden="true">↓</i>')+'</div>'),
    panel(eyebrow('Conceptual pathway')+'<h2>'+title+'</h2><p>'+note+'</p><p class="sub">Arrows trace the argument. They omit intermediate steps, feedback and rates.</p>'+button(target==='PD-1'?'chapter/19':'targets/'+target,'Explore '+target)))+
    labEnd(key==='immune'?'19':key==='bypass'?'28':'10',0,refs);
}
function landmark(key='ppv'){
  const r=id=>get(D.landmark,id);
  const positive=r('detected').numerator, total=r('eligible').numerator, event=r('relapse').numerator, both=r('ppv').numerator;
  const result=r(key)||r('ppv');
  return labMenu('landmark',[['ppv','Among positive tests'],['sensitivity','Among relapses'],['detected','Among all evaluable people']],key)+
    pair(panel(eyebrow('TRACERx · postoperative plasma')+
      wrapTable('Reconstructed from reported counts',['Test','Relapse','No relapse','Total'],[
        ['Detected',both,positive-both,positive],['Undetected',event-both,total-event-positive+both,total-positive],['Total',event,total-event,total]])+
      '<p>At least one plasma sample within 120 days of surgery before adjuvant therapy or relapse. The study included four incomplete resections in the relapse definition.</p>'+download('landmark.csv')),
      panel(eyebrow(result.measure)+'<strong class="metric">'+pct(result.numerator,result.denominator)+'</strong><h3>'+result.numerator+' / '+result.denominator+'</h3><p>The same 25 people had both detection and relapse. The question determines which group belongs below the line.</p><p class="note">A total of 108 of 131 with postoperative plasma were eligible. Estimates reflect this study and observation window.</p>'))+labEnd('29',0,'mrd');
}
function timeline(k='0'){
  const rows=obs(10),i=Math.max(0,rows.findIndex(r=>r.a===k)),r=rows[i],step=D.steps.filter(s=>s.route==='progression')[[0,1,1,2,3][i]];
  return labMenu('timeline',rows.map(o=>[o.a,'Month '+o.a]),k)+pair(
    panel(eyebrow('Synthetic observation')+'<h2>'+r.item+'</h2>'+field('Baseline variant',r.b)+field('Locus',r.c)+field('Context',step.finding)),
    panel(eyebrow('What can be inferred?')+'<p>'+step.answer+'</p>'+button('cases/progression','Open full case')))+labEnd('28',10,step.sources);
}
function survival(key='7'){
  const rows=obs(8),last=Number(key);
  let previous=1,path='M45,20',points='',shown=[];
  const x=t=>45+t*44,y=s=>20+(1-s)*206;
  for(const day of [...new Set(rows.map(o=>+o.a))].sort((a,b)=>a-b)){
    if(day>last)break;
    const n=rows.filter(o=>+o.a>=day).length, at=rows.filter(o=>+o.a===day),d=at.filter(o=>+o.b).length;
    const s=previous*(1-d/n);
    path+=' H'+x(day)+' V'+y(s);
    if(at.length>d)points+=`<path d="M${x(day)-6} ${y(s)}h12m-6 -6v12" stroke="#ad4622" stroke-width="3"/>`;
    shown.push([day,n,d,at.length-d,s.toFixed(4)]);
    previous=s;
  }
  return labMenu('survival',['2','4','5','7','9'].map(d=>[d,'Day '+d]),key)+pair(
    panel(eyebrow('Synthetic survival · six people')+
      `<svg class="chart" viewBox="0 0 465 268" role="img" aria-label="Step plot of the survival fractions in the accompanying risk table">
      ${[0,.5,1].map(p=>`<text x="8" y="${y(p)+5}">${p}</text><path d="M45 ${y(p)}H447" stroke="#c2d4cc"/>`).join('')}
      ${[0,2,4,5,7,9].map(d=>`<text text-anchor="middle" x="${x(d)}" y="250">${d}</text>`).join('')}
      <path d="${path}" stroke="#00685d" stroke-width="4" fill="none"/>${points}</svg>
      <p class="sub">Fraction surviving by day. A cross marks censoring. At day 2 one death and one censoring share the same time.</p>`),
    panel(wrapTable('At risk just before each time',['Day','Risk','Deaths','Censored','Survival'],shown)+
    '<p>At each event multiply the previous survival by one minus the number of deaths divided by the risk set. Remove tied censoring after counting deaths. No extrapolation follows the last observation.</p>'))+labEnd('30',8,'km');
}
function calculate(id){
  if(id==='oncoprint')return matrix();
  if(id==='purity'){
    const copies=value('copies'),input=document.querySelector('#mutant');
    input.max=copies;
    const p=value('pur')/100,f=value('carrier')/100,m=value('mutant'),v=p*f*m/(p*copies+2*(1-p));
    return eyebrow('Expected variant allele fraction')+`<strong class="metric">${pct(v,1)}</strong>
      ${distribution('Mutant copies per 100 cells',(100*p*f*m).toFixed(1),100*v)}
      ${field('Total copies',((p*copies+2*(1-p))*100).toFixed(1)+' per 100 cells')}
      <p>Divide mutant copies by all copies. Normal cells contribute two copies each. Tumor cells share the selected total copy number. The carrier fraction is measured within the tumor compartment.</p>
      <div class="note">Compare 12% tumor cells with every tumor cell carrying the variant to 60% tumor cells with one carrier in five. Both give 6% at one mutant copy and two total copies per tumor cell.</div>`;
  }
  if(id==='biomarkers'){
    const s=value('stained'),n=value('mutations'),mb=value('territory');
    return eyebrow('Tumor proportion score')+`<strong class="metric">${pct(s,200)}</strong>
      <p>${s} stained tumor cells / 200 viable tumor cells. The ${value('immune')} stained immune cells are excluded from this score.</p>
      ${field('Mutation burden','<b>'+(n/mb).toFixed(1)+' mutations/Mb</b><br>'+n+' mutations / '+mb.toFixed(1)+' evaluable megabases')}
      <p class="note">Independent arithmetic examples with no clinical threshold. A real coverage change could also change the numerator.</p>`;
  }
  if(id==='liquid'){
    const p=value('prob')/100,n=value('draw'),miss=(1-p)**n;
    return eyebrow('Probability of drawing zero mutant molecules')+`<strong class="metric">${miss>0&&miss<.0005?'&lt;0.1%':pct(miss,1)}</strong>
      ${distribution('Zero mutant draws','',100*miss,'',true)}
      ${distribution('At least one','',100*(1-miss))}
      <p>Each of ${n} independent molecules has a ${(p*100).toFixed(1)}% chance of carrying the alteration. Multiply the chance of a miss, ${(1-p).toFixed(3)}, by itself ${n} times.</p>
      <p class="note">The model assumes random sampling and perfect detection of a sampled mutant. Reads can duplicate molecules. The result is not an assay sensitivity estimate.</p>`;
  }
  if(id==='mixture'){
    const p=value('rnaShare')/100, k=value('recovery'),data=obs(7).map((r,i)=>[r.item,+r.a*(i===1?k:1),+r.b*(i===1?k:1)]);
    const a=data.reduce((z,r)=>z+r[1],0),b=data.reduce((z,r)=>z+r[2],0),mean=data.reduce((z,r)=>z+r[1]/r[2],0)/data.length;
    return eyebrow('Linear expression score')+`<h2>${(10*p+2*(1-p)).toFixed(1)} units</h2>
      <p>Tumor RNA contributes ${Math.round(100*p)}% at 10 units. Stroma contributes the rest at 2 units. Neither component changed expression.</p>
      ${wrapTable('Separate cell recovery experiment',['Donor','Of interest','Captured'],data)}
      ${distribution('Pooled · '+a+' / '+b,pct(a,b),a*100/b)}
      ${distribution('Equal donor weight',pct(mean,1),100*mean,'',true)}
      <small>Only the pooled result changes when donor B contributes more cells in the same proportions.</small>`;
  }
}
function bindLab(id,args){
  if(id==='structure')return bindStructure(args);
  const output=document.querySelector('#calculation');
  if(!output)return;
  const inputs=[...main.querySelectorAll('input[type=range],select')];
  const initial=inputs.map(el=>el.value);
  function restore(values){
    inputs.forEach((el,i)=>{
      if(el.tagName==='SELECT'){
        if([...el.options].some(o=>o.value===values[i]))el.value=values[i];
      }else if(values[i] && Number.isFinite(Number(values[i]))){
        if(el.id==='mutant')el.max=value('copies');
        el.value=values[i];
      }
    });
  }
  function remember(){
    const values=inputs.map(el=>el.value);
    const key=values.every((x,i)=>x===initial[i])?'':'/'+values.join(',');
    const path='labs/'+id+key;
    history.replaceState(null,'','#'+path);
    main.dataset.route=path;
    main.querySelectorAll('.cite').forEach(a=>a.hash=a.hash.split('/').slice(0,2).join('/')+'/'+path);
  }
  function refresh(){
    output.innerHTML=calculate(id);
    main.querySelectorAll('input[type=range]').forEach(input=>{
      document.getElementById(input.id+'Out').textContent=input.value+input.dataset.unit;
    });
  }
  inputs.forEach(el=>{
    el.oninput=refresh;
    el.onchange=remember;
  });
  document.querySelector('#resetLab').onclick=()=>{
    restore(initial);
    refresh();
    remember();
  };
  if(id==='purity'){
    document.querySelector('#subclone').onclick=()=>{
      restore([60,20,2,1]);
      refresh();
      remember();
    };
  }
  if(args[0])restore(args[0].split(','));
  refresh();
}
