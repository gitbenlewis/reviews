'use strict';
const number=n=>n.toLocaleString('en-US');
const pct=(n,d)=>`${(100*n/d).toFixed(1)}%`;
const wrapStudy=(title,body)=>`<section class="plot"><h3>${title}</h3>${body}</section>`;
function table(head,rows,label){
  return `<div class="scroll" role="region" tabindex="0" aria-label="${escapeHTML(label)}"><table><caption>${escapeHTML(label)}</caption><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((t,i)=>i?`<td>${t??'Unreported'}</td>`:`<th scope="row">${t}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function safety(trial){
  const data=D.harms.filter(x=>x.study===trial);
  return `<section class="safety"><h3>Who was assessed for harm?</h3>
  ${table(['Event','Group','Affected','Window'],data.map(x=>[x.event,x.arm,`${x.affected}/${x.exposed}`,x.window]),trial+' · safety observations')}
  <p>People with the specified event are counted within the exposed group. Events can have several causes. A zero means none observed within this sample and window. ${cite([...new Set(data.flatMap(d=>d.refs))])}</p></section>`;
}
function investigations(){
  return `<div class="crumb">Investigations</div><h1>Read the evidence</h1><p class="deck">Change one thing at a time. Start with a target, a tissue or a study. Each investigation ends with a question you can check against the source.</p>
    <section class="two labindex">${D.labs.map((l,i)=>`<a href="#case/${l.id}" class="labcard">${icon(l.organ)}<div><div class="eyebrow">Investigation ${pad(i+1)}</div><h3>${l.title}</h3><p>${l.intro}</p></div></a>`).join('')}</section>`;
}
function kidneyArt(key){
  const rand=ink(90);
  const tissue=series(7,i=>{
    const a=360*i/7;
    const loop='M-4 -12C-53 -24 -56 -111 -6 -119C50 -128 53 -33 8 -11';
    let g=path(loop,'#15414a','#6ea2a0',7)+path(loop,'none','#397777',4);
    if(key==='linear'||key==='overlap')g+=path(loop,'none','#d6fc8d',4);
    else {
      const coordinates=Array.from({length:24},(_,j)=>{const t=j*6.28/24;return [39*Math.sin(t),-68+51*Math.cos(t)]});
      g+=coordinates.map(([x,y])=>rand()<(key==='granular'?.72:.04)?circle(x+rand()*5-2,y+rand()*5-2,rand()*3.8+1.6,'#d6fc8d'):'').join('');
    }
    return group(`rotate(${a})`,g);
  });
  return svg('Schematic glomerular capillary loops. '+({granular:'Green deposits in patches.',linear:'A smooth green line follows the walls.',sparse:'Very few green deposits.',overlap:'Anti-GBM linear signal with additional ANCA detected in blood.'})[key],
    `<rect width="500" height="312" rx="24" fill="#123940"/>`+series(130,()=>circle(30+rand()*440,20+rand()*272,rand()*2,'#69aa9f','opacity=".25"'))+
    group('translate(250 156)',circle(0,0,142,'none','stroke="#447774" stroke-width="1.4"')+tissue+circle(0,0,21,'#1d5257')),500,312);
}
function gutArt(key){
  const i=['gluten','serum','bowel','rash'].indexOf(key);
  const cloud=(x,y)=>series(7,j=>circle(x+j*17,y+Math.sin(j)*13,8,j%2?C.rust:C.gold));
  const villi=short=>series(6,j=>{
    const x=20+j*33,h=short?18+j%2*12:83-j%2*15;
    return path(`M${x} 124q3 -${h} 16 -${h}t17 ${h}`,C.jade,C.teal,2);
  })+path('M20 124H218V161H20Z',C.jade,C.teal,1);
  const art=[cloud(186,66)+path('M172 101L196 136H274L298 101L335 126L304 185H164L135 126Z',C.jade)+tag(235,220,'Peptide display','middle',19),
    antibody(200,97,.75,165)+antibody(302,103,.75,203)+circle(250,170,23,C.leaf)+tag(250,229,'Antibody and enzyme','middle',19),
    group('translate(0 24)',villi(false))+group('translate(250 24)',villi(true))+tag(115,224,'Taller villi','middle',19)+tag(370,224,'Shortened villi','middle',19),
    path('M25 75H475V133Q440 173 392 133T308 133T224 133T140 133T25 133Z','#f4cd9f')+series(4,j=>series(7,k=>circle(64+85*j+k*7,152+6*Math.sin(k*3),3.5,C.teal)))+tag(250,221,'IgA near the skin junction','middle',19)];
  return svg('Celiac disease schematic · '+['gluten peptide presentation','antibody binding to an enzyme','a comparison of villus height','granular deposits in skin'][i],art[i],500,250);
}
function targetArt(key){
  const steps=[['b-cells','B cell'],['plasma','Plasma cell'],['igg','IgG'],['complement','Effector']];
  const core=steps.map(([k,name],i)=>{
    const x=65+122*i;
    let item= i<2?circle(0,0,32,i?C.jade:'#a4c4d2','stroke="#174345" stroke-width="2"')+nucleus(i?-10:0,0,i?.9:1.25):
      i===2?antibody(0,0,.4,15):series(6,n=>circle(22*Math.sin(n*1.047),22*Math.cos(n*1.047),10,C.gold,'stroke="#8b462d"'));
    return group(`translate(${x} 78)`,(i<3?path('M39 0H78L70 -7M78 0L70 7','none',C.teal,2):'')+item+(k===key?circle(0,0,42,'none','stroke="#af4b21" stroke-width="4"'):'')+tag(0,81,name,'middle',17));
  }).join('');
  return svg('B cell development, antibody secretion and one route to tissue injury. Current focus '+key,core,500,184);
}
function panelDescription(p){
  if(!p.result)return p.body;
  const r=p.result;
  return `${p.body} ${r.active} of ${r.activeTotal} taking efgartigimod and ${r.control} of ${r.controlTotal} taking placebo met the response criteria. The reported odds ratio was ${r.odds} (95% CI ${r.low} to ${r.high}).`;
}
function panelCase(id,key){
  const rows=D.panels.filter(x=>x.caseId===id),p=rows.find(x=>x.id===key)||rows[0];
  const illustration=({kidney:kidneyArt,gut:gutArt,targets:targetArt})[id];
  const label={kidney:'Green marks show detected immune material. The pattern is schematic and does not grade injury.',gut:'Schematic comparison. Sizes and quantities are illustrative.',targets:'One possible antibody pathway. Cytokines and clinical measures extend beyond this chain.'}[id];
  const extra=id==='targets'&&p.id==='trial'?safety('ADAPT'):'';
  return choose(rows.map(x=>[x.id,x.tab]),p.id,'case/'+id)+
    `<div class="spread"><figure class="artbox">${illustration(p.id)}<figcaption>${label} ${cite(p.refs)}</figcaption></figure>
    <section><div class="eyebrow">${p.tab}</div><h2>${p.title}</h2><p>${panelDescription(p)}</p><p>${p.limit} ${cite(p.refs)}</p></section></div>`+extra;
}
function diabetesCase(key){
  const selected=key==='protect',i=selected?4:(key==='rates'?2:0),d=D.diabetes[i];
  const before=table(['Measure','Teplizumab','Placebo'],D.diabetes.slice(0,3).map(v=>[v.measure,`${v.active} ${v.unit}`,`${v.control} ${v.unit}`]),'TN-10 · initial report');
  const detail=[
    `<h2>Who reached diagnosis?</h2><p>Among relatives at high risk, ${d.active}/${d.activeTotal} (${pct(d.active,d.activeTotal)}) and ${d.control}/${d.controlTotal} (${pct(d.control,d.controlTotal)}) developed clinical diabetes. The adjusted hazard ratio was ${d.effect} (95% CI ${d.low}–${d.high}). This time-to-event comparison uses the follow-up available for each person. ${cite(['tn'])}</p><p>These are the original trial results. The difference between medians is not the delay every person experiences.</p>`,
    `<h2>Which unit belongs here?</h2><p>The publication reports annualized rates of 14.9% and 35.9% per year. A registry field labels 43 and 72 as diagnoses per 100 participant-years. Those two numbers also match the rounded fractions of participants diagnosed during follow-up. ${cite(['tn','tnreg'])}</p><p>We preserve both records and flag the unit conflict. A rate needs time at risk. Dividing two head counts cannot supply it.</p>`,
    `<h2>What was preserved?</h2><p>PROTECT enrolled children and adolescents with recently diagnosed type 1 diabetes. Stimulated C-peptide reflects insulin made by the body. The publication reported a least-squares difference of 0.13 pmol/mL (95% CI 0.09–0.17) at week 78. Key secondary measures of glucose control and insulin use did not differ significantly. ${cite(['protect'])}</p><p>The registry specifies a log-transformed quantity. Keep its scale attached to the estimate. AUC denotes area under the response curve.</p>`];
  return choose([['events','TN-10 · Time to diagnosis'],['rates','Check the units'],['protect','PROTECT · After diagnosis']],selected?'protect':i===2?'rates':'events','case/tn10')+
   `<div class="spread">${wrapStudy(selected?'After clinical diagnosis':'Before clinical diagnosis',selected?
    table(['Group','People','Change'],[['Teplizumab',217,d.active],['Placebo',111,d.control]],'Week 78 · ln(AUC + 1) change')+`<p>Registry difference ${d.effect} (95% CI ${d.low} to ${d.high}) ${cite(['proreg'])}</p>`:before+`<p>Randomized groups of 44 and 32. ${cite(['tn'])}</p>`)}
    <div>${detail[selected?2:i===2?1:0]}</div></div>`+safety(d.study)+
    `<details><summary>How does the US label differ from the original trial?</summary><p>The 2026 US label describes delaying stage 3 onset for people aged one year or older with stage 2 disease. A separate accelerated approval concerns slowing the decline of insulin production at ages 8–17 with recently diagnosed stage 3 disease. It is based on a marker of insulin secretion. Confirmation of clinical benefit matters. The label includes serious risks, including viral reactivation. These are dated regulatory statements, not an eligibility assessment. ${cite(['tz'])}</p></details>`;
}

function burden(key){
  const i=key==='us'?1:0,p=D.population[i],overlap=key==='overlap';
  return choose([['uk','UK study'],['us','US study'],['overlap','Co-occurrence']],overlap?'overlap':i?'us':'uk','case/population')+
    (overlap?`<div class="spread">${wrapStudy('After childhood-onset type 1 diabetes',table(['Subsequent diagnosis','Rate ratio','95% CI'],D.cooccurrence.map(v=>[v.outcome,v.ratio,`${v.low}–${v.high}`]),'UK · incidence rate ratios'))}
      <div><h2>Two diagnoses can belong to one person</h2><p>The UK analysis compared the incidence of a second condition after the first diagnosis with its incidence in the general population, adjusting for age and sex. Each number is a ratio of rates, not a percentage. ${cite(['conrad'])}</p><p>People with one diagnosis may also be tested more often. The study cannot isolate a single shared cause. In the US study, 34% of those estimated to have autoimmune disease had more than one diagnosis. ${cite(['abend'])}</p></div></div>`:
      `<div class="spread"><div class="plot"><div class="eyebrow">${p.country} · ${p.start} to ${p.end}</div><div class="big">${p.percent}%</div><h3>${i?'Estimated national prevalence':'Population affected over the period'}</h3><div class="values"><div><small>Study population</small><strong>${number(p.people)}</strong></div><div><small>Conditions</small><strong>${p.conditions}</strong></div></div><p>${p.uncertainty} ${cite(p.refs)}</p></div>
      <div><h2>${p.method}</h2><p>${p.definition} ${cite(p.refs)}</p><p>Switch countries and check what changed. The two estimates reflect different case lists, health systems, time spans and sampling methods. They cannot rank countries by underlying risk.</p></div></div>`);
}
function anaStudy(){
  const a=D.nhanes[0];
  return `<h3>How was the ANA estimate calculated?</h3>
   <p>NHANES sampled the US population aged 12 and older in 1999–2004. At a serum dilution of 1 in 80, the investigators assessed staining by indirect immunofluorescence. ${cite(['satoh'])}</p>
   ${table(['Age','Positive / tested','Crude','Weighted','95% CI (weighted)'],D.nhanes.map(t=>[t.ages,`${t.positive} / ${number(t.tested)}`,pct(t.positive,t.tested),`${t.weighted}%`,`${t.low}–${t.high}%`]),'Overall and selected ages · Table 1')}
   <p>${a.positive} ÷ ${number(a.tested)} gives ${pct(a.positive,a.tested)}. Survey weights account for the sampling design. The population estimate of ${a.weighted}% describes antibody positivity. It does not estimate lupus prevalence. The age rows are a subset of the overall sample. ${cite(['satoh','ana'])}</p>`;
}
function bloodStudy(key){
  const items=D.arrays,total=items.reduce((s,x)=>s+x.arrays,0);
  const panels={
    people:`<h2>${items[0].people} participants with lupus</h2><p>The same participant could contribute several samples over up to four years. A second visit is still information about the same person. The paper reports a model that accounts for repeated observations. ${cite(['ped','blood'])}</p><p>Expression linked to interferon was common. A pattern linked to antibody-secreting precursors called plasmablasts was associated with disease activity. Recounting samples cannot reproduce those associations.</p>`,
    arrays:`<h2>${total} array records</h2><p>The healthy comparison contributes 48 samples plus 24 technical repeats. That explains the 72 healthy records in the deposit. The technical repeats supported assessment of batch effects. ${cite(['blood'])}</p><p>Whole blood was measured by microarray. Sample counts alone do not establish the number of unique healthy donors or the composition of the blood.</p>`,
    tissue:`<h2>A different study, a different tissue</h2><p>In a separate kidney study of lupus nephritis, investigators described 21 leukocyte subsets using single-cell analysis. A subset is a cell group, not a count of people. ${cite(['kidney'])}</p><p>The blood and kidney papers cannot be paired by patient or visit. A blood expression association does not locate the responsible cells inside a kidney.</p>`};
  return choose([['people','Participants'],['arrays','Array records'],['tissue','Kidney study']],Object.hasOwn(panels,key)?key:'people','case/blood')+
    `<div class="spread">${wrapStudy('GSE65391 · Whole blood',items.map(x=>`<div class="pair"><span>${x.group}</span><b>${x.arrays}</b></div><div class="track"><span style="width:${100*x.arrays/total}%"></span></div>`).join('')+`<p>Share of ${total} arrays, including technical repeats. ${cite(['blood'])}</p>`)}
    <div>${Object.hasOwn(panels,key)?panels[key]:panels.people}</div></div>`;
}
function gridPlot(){
  const g=D.synovium.grid,max=Math.max(...g.map(t=>t[2])),n=g.reduce((s,r)=>s+r[2],0);
  const xy=[0,1].map(i=>g.map(t=>t[i])),xmin=Math.min(...xy[0]),ymax=Math.max(...xy[1]);
  const xspan=Math.max(...xy[0])-xmin+1,yspan=ymax-Math.min(...xy[1])+1;
  const size=Math.min(420/xspan,282/yspan),offset=(500-size*xspan)/2;
  const rects=g.map(([x,y,m])=>`<rect x="${offset+size*(x-xmin)}" y="${12+size*(ymax-y)}" width="${size-1}" height="${size-1}" rx="2" fill="#096059" opacity="${.08+.92*Math.sqrt(m/max)}"><title>${x}, ${y} · ${m} cells</title></rect>`).join('');
  return `<figure>${svg('Pooled synovial T-cell projection. Shading gives the square root of relative cell count within each bin. No cell subtype labels.',rects+tag(250,325,'UMAP 1 →','middle',16)+group('translate(20 160) rotate(-90)',tag(0,0,'UMAP 2 →','middle',16)),500,340)}
    <figcaption>${number(n)} cells · ${g.length} occupied unit squares. Darker tiles contain more cells, up to ${max}. Color intensity follows the square root of count. Empty positions are blank. ${cite(['joint'])}</figcaption></figure>`;
}
function synovium(key){
  const pages={
    cells:`<h2>One square, many cells</h2><p>Each tile combines cells in the same one-unit square of a two-dimensional expression projection. There is no spatial unit such as a micrometer. Rotating this map would not change the biology. ${cite(['joint'])}</p><p>Only aggregate bin counts travel with this reader. A dense tile means many captured cells in that bin. It cannot establish how common they are in living tissue.</p>`,
    source:`<h2>Look for reused material</h2>${table(['Origin','Cells'],Object.entries(D.synovium.sources).map(([k,n])=>[k,number(n)]),'Pooled T-cell workbook')}<p>Four new source labels and an earlier Accelerating Medicines Partnership (AMP) collection contribute to the map. The earlier report included multiple cell types and methods. Never add these two publications as independent cohorts. ${cite(['joint','amp'])}</p>`,
    types:`<h2>Where are the cell labels?</h2><p>The linked study describes many synovial CD8 T cells expressing granzyme K with comparatively little granzyme B or perforin. It also examined cytokine production using other assays. ${cite(['granzyme'])}</p><p>The coordinate workbook contains no subtype label. We cannot assign a particular colored square to those cells. Identifying a phenotype requires independent markers or verified annotations. ${cite(['joint'])}</p>`};
  return choose([['cells','Recovered cells'],['source','Sample origin'],['types','CD8 phenotype']],Object.hasOwn(pages,key)?key:'cells','case/joint')+
   `<div class="spread"><div class="plot">${gridPlot()}</div><div>${Object.hasOwn(pages,key)?pages[key]:pages.cells}</div></div>
   <details><summary>Accessible data table · occupied squares</summary><p>Coordinates are the lower edges of bins. The x and y positions each span one UMAP unit.</p>${table(['UMAP 1','UMAP 2','Cells'],D.synovium.grid,'GSE202375 · pooled counts')}</details>`;
}
function genetics(key){
  const single=key==='single',ins=key==='ins',rows=D.genetics.slice(ins?2:0,ins?3:2);
  return choose([['stat','STAT4 · two diseases'],['ins','INS · diabetes'],['single','A single-gene comparison']],single?'single':ins?'ins':'stat','case/genes')+
    (single?`<div class="spread">${wrapStudy('AIRE and central tolerance','<p>AIRE helps display tissue proteins during T-cell development. Disease-causing variants can disrupt selection and lead to autoimmunity affecting several organs. '+cite(['aps1'])+'</p>')}
      ${wrapStudy('FOXP3 and peripheral control','<p>FOXP3 is essential to the program of regulatory T cells. Disruption in IPEX can affect control after immune cells leave their site of development. '+cite(['ipex'])+'</p>')}</div>
      <p class="note">These rare disorders help explain a molecular checkpoint. The associated variants in the other views provide a different kind of evidence.</p>`:
    `<div class="spread"><section class="plot"><span class="eyebrow">${rows[0].study}</span><h3>${rows[0].marker} · ${rows[0].gene}</h3>
      ${table(['Phenotype','Allele','Odds ratio','95% CI'],rows.map(g=>[g.condition,g.allele,g.odds,`${g.low}–${g.high}`]),'Within-study comparisons')}
      <p>${rows[0].mapping} ${cite(ins?['build','ins']:['statfull'])}</p></section>
      <section><h2>${ins?'A different study and phenotype':'The same marker in two studies of disease'}</h2>
      ${rows.map(r=>`<p>${r.population} ${cite(r.refs)}</p>`).join('')}
      <p>${ins?'The catalog maps this marker near insulin-related genes. A diabetes association alone cannot establish specificity to that disease or a particular cell mechanism.':'The T allele at the STAT4 locus was more frequent in cases than controls. A marker can travel with another variant that affects expression or protein function. Signaling through STAT proteins gives a hypothesis to test.'} ${cite(ins?['gwas']:['stat','jak'])}</p>
      <p>These are odds ratios from different comparisons. No variants have been aligned across strands, traits or genome assemblies for pooling.</p></section></div>`);
}
function cellStudy(key){
  const isSeries=key==='series',name=isSeries?'Case series':'CASTLE';
  const rows=D.cells.filter(x=>x.study===name);
  return choose([['series','Case series · 2024'],['castle','CASTLE · phase 1/2a']],isSeries?'series':'castle','case/cart')+
   `<div class="spread">${wrapStudy(name,table(['Group','Outcome','Met / assessed'],rows.map(r=>[r.disease,r.outcome,r.met+'/'+r.eligible]),rows[0].followUp))}
    <div><h2>${isSeries?'What changed during follow-up?':'One protocol, three outcomes'}</h2>
      <p>${isSeries?'The investigators described 15 people with severe disease after conditioning and CD19 CAR T cells. Lupus remission, major response in myositis and a lower systemic sclerosis activity score have different meanings. Follow-up varied from four to 29 months.':'In 24 people with treatment-refractory disease, early safety was primary. Clinical endpoints at week 24 were secondary. No progression of interstitial lung disease does not imply that fibrosis disappeared.'} ${cite(rows[0].refs)}</p>
      <p>DORIS is a lupus remission definition. EUSTAR measures systemic sclerosis activity. The American College of Rheumatology (ACR) response categories here concern myositis. Neither report included a randomized comparator.</p>
      <p>Do not add participants across reports or pool disease-specific results. These public summaries do not resolve every possible participant overlap. ${cite(['series','castle'])}</p></div></div>`+safety(name)+
      `<p>${isSeries?'The series also describes a grade 1 neurologic toxicity event and a pneumonia requiring hospitalization.':'CASTLE reported 17 people with grade 1 cytokine release syndrome and one with grade 2. No higher grade was observed.'} Absence of a rare harm in a small cohort cannot establish long-term safety. ${cite(rows[0].refs)}</p>`;
}

function investigation(id,key){
  if(id==='map')return mapPage();
  if(id==='ana')return studyHead(1,'Does a positive test mean disease?','The study measured antibody recognition in a population.')+anaStudy()+go('exercise/2','Python & R · Survey estimates')+onward('case/antibody/ana','Read the assay');
  const l=D.labs.find(x=>x.id===id);
  if(!l)return missing();
  const i=D.labs.indexOf(l);
  const cases={population:burden,blood:bloodStudy,joint:synovium,genes:genetics,cart:cellStudy,tn10:diabetesCase};
  const panel=()=>cases[id]?cases[id](key):panelCase(id,key);
  let body=id==='antibody'?antibodyCase(key):id==='tulip'?tulipCase(key)+safety((D.tulip[+key]||D.tulip[0]).trial):studyHead(i+1,l.title,l.intro)+panel();
  if(l.check)body+=check(l.check.prompt,l.check.options,l.check.correct,l.check.answer);
  if(id==='tulip')body+=onward('case/tn10','Follow a diabetes trial');
  const next=D.labs[i+1];
  return body+`<div class="study-end">${profileLinks(l.profiles)}<div class="turn">${go('labs','← Investigations')}${l.exercise?go('exercise/'+l.exercise,'Python & R · '+pad(l.exercise)):''}${next&&id!=='antibody'&&id!=='tulip'?go('case/'+next.id,next.title+' →','btn'):''}</div></div>`;
}
