
const $=id=>document.getElementById(id)
const icons={
bio:'M3 13a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M8 11a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M15 16h1',
matrix:'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18M3 3l6 6M9 9l6 6M15 15l6 6',
risk:'M2 18h20M3 14l6-6 4 4 8-8M3 4v16',
cases:'M5 4H19V21H5ZM9 2H15V6H9ZM8 13l3 3 5-6',
book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
print:'M6 9V3H18V9M6 17H3V9H21V17H18M6 14H18V22H6ZM17 11.5H18',
branch:'M12 20V13L5 8V5M12 13L19 8V5 M3 3a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 3a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M10 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
nest:'M12 4V20M9 3a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M9 21a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
dna:'M3 3C17 4 7 20 21 21M3 21C4 7 20 17 21 3M8 5L5 8M16 19L19 16M12 7L17 12M7 12L12 17',
class:'M3 4H10V11H3ZM14 4H21V11H14ZM3 15H10V22H3ZM14 15H21V22H14Z',
trial:'M3 3V21H22M8 16V11M13 16V5M18 16V8'}
const icon=id=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[id]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
function plate(){
let z=103,rand=()=>((z=z*16807%2147483647)/2147483647),c=(x,y,r,f,o=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" opacity="'+o+'"/>'
let art='<defs><radialGradient id="red" cx=".47" cy=".43"><stop stop-color="#ffedea"/><stop offset=".44" stop-color="#fbb5b8"/><stop offset=".82" stop-color="#e88398"/><stop offset="1" stop-color="#c96889"/></radialGradient><radialGradient id="cy"><stop stop-color="#f9eeff"/><stop offset=".78" stop-color="#dac5f5"/><stop offset="1" stop-color="#b197dd"/></radialGradient><radialGradient id="nu" cx=".65" cy=".3"><stop stop-color="#b08dd4"/><stop offset="1" stop-color="#664199"/></radialGradient></defs>'
for(let i=0;i<190;i++)art+=c(rand()*640,rand()*260,rand()*2.4+.3,'#8060ad',rand()*.35)
for(let [x,y,r,a,s,o] of [[98,22,31,35,.78,.55],[155,154,24,-35,.69,.53],[75,220,33,-50,.81,.54],[242,12,36,30,.74,.85],[284,67,17,-20,.85,.61],[448,20,31,-28,.82,.91],[565,128,39,-42,.65,.9],[415,230,37,16,.85,.94],[289,236,31,-35,.8,.94],[228,178,18,25,.62,.88],[600,252,52,0,.9,.79],[610,37,31,52,.7,.64],[355,-9,21,-41,.63,.62]]){
art+='<g transform="translate('+x+' '+y+') rotate('+a+') scale(1 '+s+')" opacity="'+o+'">'+c(0,0,r,'url(#red)')+c(-r*.09,-r*.09,r*.46,'#fff1e4',.23)+'</g>'}
function cell(x,y,r,k){
let g='<g transform="translate('+x+' '+y+') scale('+r/80+')">'+c(0,0,80,'url(#cy)')+c(0,0,76,'#f3e7fd',.33)
for(let i=0;i<470;i++){let t=rand()*6.283,d=76*Math.sqrt(rand());g+=c(d*Math.cos(t),d*Math.sin(t),rand()*1.7+.35,rand()>.25?'#6543a2':'#bb4a88',rand()*.52)}
let shape=k?'M-53 2Q-57 -39 -19 -47T27 -25C29 -12 55 -24 57 5S34 48 14 41Q-3 36 0 17C1 3 -14 8 -16 21S-50 37 -53 2Z':'M-63 -10C-66 -44 -32 -67 1 -64S62 -41 57 -8S23 16 13 39S-46 52 -58 22Q-65 5 -63 -10Z'
g+='<clipPath id="clip'+k+'"><path d="'+shape+'"/></clipPath><g clip-path="url(#clip'+k+')"><path fill="url(#nu)" d="'+shape+'"/>'
for(let i=0;i<1400;i++)g+=c(rand()*130-65,rand()*130-65,rand()*3.5+.2,rand()>.32?'#412376':'#f3bafb',rand()*.32)
if(!k)g+=c(22,-26,11,'#e7d5f8',.5)+c(-27,8,8,'#dac3f4',.43)
return g+'</g></g>'}
art+=cell(205,82,44,1)+cell(496,187,55,2)+cell(353,125,87,0)
$('plate').innerHTML=art}
plate()
const refs=[
['MDS diagnosis, risk stratification and management','Garcia-Manero · Am J Hematol, 2026','42400116'],
['WHO 5th edition · Myeloid neoplasms','Khoury et al. · Leukemia, 2022','35732831'],
['International Consensus Classification','Arber et al. · Blood, 2022','35767897'],
['Molecular International Prognostic Scoring System','Bernard et al. · NEJM Evidence, 2022','38319256'],
['Convergent clonal evolution in MDS progression','Menssen et al. · Blood Cancer Discovery, 2022','35709710'],
['Single-cell genomics in AML · Technical limitations','Methods review · 2023','https://pmc.ncbi.nlm.nih.gov/articles/PMC10082362/'],
['Splicing across hematopoietic cell states · GoT-Splice','Single-cell multiomics · 2023','37582363'],
['TMEM14C and ABCB7 missplicing in ring sideroblasts','Clough et al. · Blood, 2022','34861039'],
['Functional mechanisms of MDS mutations','Mechanistic review · Splicing and epigenetics','https://pmc.ncbi.nlm.nih.gov/articles/PMC8370479/'],
['TP53 allelic state and genome stability','Bernard et al. · Nature Medicine, 2020','https://www.nature.com/articles/s41591-020-1008-z'],
['Lenalidomide-induced CK1α degradation','Krönke et al. · Nature, 2015','26131937'],
['COMMANDS · Primary analysis','Della Porta et al. · Lancet Haematology, 2024','39038479'],
['IMerge · Phase 3','Platzbecker et al. · Lancet, 2024','38048786'],
['MDS-004 · Lenalidomide in del(5q)','Fenaux et al. · Blood, 2011','21753188'],
['AZA-001 · Overall survival in higher-risk MDS','Fenaux et al. · Lancet Oncology, 2009','19230772'],
['AG120-C-001 · IDH1-mutant relapsed or refractory MDS','FDA approval summary · 2023','https://www.fda.gov/drugs/cancer-approvals/fda-approves-ivosidenib-myelodysplastic-syndromes'],
['Ivosidenib phase 1 substudy · Final results','Clinical study · 2024','38640348'],
['MDS treatment · Health professional PDQ','National Cancer Institute','https://www.cancer.gov/types/myeloproliferative/hp/myelodysplastic-treatment-pdq'],
['AML classification and blast thresholds','Blood · 2023','https://ashpublications.org/blood/article/141/23/2813/494409/How-I-treat-AML-incorporating-the-updated'],
['Behavior of 5-hydroxymethylcytosine in bisulfite sequencing','Analytical methods · 2010','20126651'],
['Comparing WHO and ICC classification in MDS','Clinical cohort · 2024','https://pmc.ncbi.nlm.nih.gov/articles/PMC11004131/']]
const url=i=>refs[i-1][2].startsWith('http')?refs[i-1][2]:'https://pubmed.ncbi.nlm.nih.gov/'+refs[i-1][2]+'/'
const cite=(...ids)=>ids.map(i=>`<a target="_blank" rel="noopener" class="cite" href="${url(i)}" title="${refs[i-1][0]}" aria-label="Reference ${i} · ${refs[i-1][0]}">[${i}]</a>`).join('')

function sources(){$('refs').showModal();$('refs').scrollTop=0}
$('refs').addEventListener('click',e=>{if(e.target===$('refs'))$('refs').close()})
const block=(title,body)=>`<div class="block"><h3>${title}</h3><p>${body}</p></div>`
const details=(t,p)=>`<details><summary>${t}</summary><p>${p}</p></details>`
const picks=(list,f,sel)=>`<div class="picks">${list.map((v,i)=>`<button aria-pressed="${i===sel}" data-act="${f}" data-n="${i}">${v}</button>`).join('')}</div>`
const heading=(t,p)=>`<h2>${t}</h2><p class="intro">${p}</p>`
let model=0,point=3,driver=0,trial=0,example=0
const samples=[[14,0,0],[38,6,0],[62,20,4],[80,36,20],[92,50,38]]
const colors=['#dcd9e6','#9878c9','#329f99','#ed826f']
function evolution(){
 $('main').innerHTML=`<div class="row title"><div>${heading('Clonal evolution','Choose T4 and switch between Branched and Nested. Which mutations occur in the same cell?')}</div>
 <div class="seg" aria-label="Clonal architecture"><button id="m0" data-act="setModel" data-n="0">${icon('branch')}Branched</button><button id="m1" data-act="setModel" data-n="1">${icon('nest')}Nested</button></div></div>
 <div class="card"><div class="split"><div class="pad">
 <div class="row"><h3>Marrow composition</h3><span class="tag">Simulated</span></div>
 <div id="co" aria-live="polite"></div><div class="legend" id="legend"></div>
 <div class="plot" role="img" id="plot" aria-label="Stacked cell fractions by sample. Select a time point below to read exact values."></div>
 <div id="points">${samples.map((_,i)=>`<button data-act="selectPoint" data-n="${i}" aria-label="Sample T${i}">T${i}</button>`).join('')}</div>
 <div class="small" style="text-align:center;margin-top:7px">Tap the chart or a time point</div></div>
 <div class="pad side" id="readout" aria-live="polite"></div></div>
 <div class="note"><b>Model assumptions</b> · Each mutation is heterozygous at a diploid locus. All cells contribute equal DNA. The curves interpolate five hypothetical samples. Cell fractions include differentiated progeny and cannot be read as blast percentages.</div></div>
 <div class="two"><div class="card"><div class="kicker">Single-cell DNA</div><h3>Do RUNX1 and NRAS coexist?</h3><p>In the branched model the mutations occupy separate descendants of a TET2-mutant ancestor. In the nested model every NRAS-mutant cell also carries RUNX1. A single-cell genotype matrix can distinguish the models if both loci are callable.</p><p class="small">Allelic dropout can hide co-occurrence. Doublets can create false co-occurrence. Check both before inferring a tree. ${cite(6)}</p></div>
 <div class="card"><div class="kicker">Paired human samples</div><h3>What changes at AML progression?</h3><p>Menssen and colleagues found signaling mutations in 44% of MDS samples and 60% of matched secondary AML samples across 43 pairs. Separate branches could acquire mutations in the same signaling pathway.</p><p class="small">The study selected patients who progressed. These proportions cannot estimate progression risk for an unselected MDS cohort. ${cite(5)}</p></div></div>
 ${details('Why a large clone can coexist with cytopenias','Competitive expansion of a hematopoietic stem or progenitor cell and successful terminal differentiation are distinct phenotypes. A highly cellular marrow may yield few mature erythrocytes, neutrophils or platelets, causing anemia, infections or bleeding. Clone size, blast burden and peripheral counts therefore measure different features of disease. '+cite(1,18))}
 ${details('How to calculate the cell fractions','Let T, R and N be the percentages of cells carrying TET2, RUNX1 and NRAS mutations. Each is twice the respective bulk variant allele frequency (VAF) under the assumptions above. In the branched model, TET2-only cells comprise T − R − N. In the nested model, TET2-only cells comprise T − R and TET2 + RUNX1 double mutants comprise R − N. Copy number changes, loss of heterozygosity or sample admixture can invalidate this shortcut.')}
 ${details('Where CHIP and CCUS fit','Clonal hematopoiesis of indeterminate potential (CHIP) lacks unexplained cytopenia. Clonal cytopenia of undetermined significance (CCUS) has persistent unexplained cytopenia without diagnostic MDS findings. Either may remain stable. A myeloid mutation alone rarely establishes MDS. '+cite(2,3))}`
 $('plot').onclick=e=>{let r=$('plot').getBoundingClientRect();selectPoint(Math.max(0,Math.min(4,Math.round((e.clientX-r.left)*4/r.width))))}
 setModel(model)
}
function fraction([t,r,n]){return [100-t,t-r-(model?0:n),r-(model?n:0),n]}
function setModel(i){model=i;[0,1].forEach(j=>$('m'+j).setAttribute('aria-pressed',i===j));selectPoint(point)}
function selectPoint(i){
 point=i
 const names=['No tracked variant','TET2 only','TET2 + RUNX1',model?'TET2 + RUNX1 + NRAS':'TET2 + NRAS']
 const dot=j=>'<i class="dot" style="background:'+colors[j]+'"></i>'
 $('legend').innerHTML=names.map((n,j)=>`<span class="key">${dot(j)}${n}</span>`).join('')
 const data=samples.map(fraction),bound=Array(5).fill(0)
 let svg=''
 for(let j=0;j<4;j++){
  const top=bound.slice()
  data.forEach((a,k)=>bound[k]+=a[j])
  let path='M0 '+top[0]
  for(let k=1;k<5;k++)path+=' C'+(k*100-55)+' '+top[k-1]+' '+(k*100-45)+' '+top[k]+' '+k*100+' '+top[k]
  path+=' L400 '+bound[4]
  for(let k=3;k>=0;k--)path+=' C'+(k*100+55)+' '+bound[k+1]+' '+(k*100+45)+' '+bound[k]+' '+k*100+' '+bound[k]
  svg+=`<path d="${path}Z" fill="${colors[j]}" stroke="white" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`
 }
 const ticks=[0,25,50,75,100]
 svg+=ticks.map(t=>`<path d="M0 ${t}H400" stroke="#34234a" stroke-opacity=".14" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`).join('')
 $('plot').innerHTML=ticks.map(t=>`<span class="tick" style="top:${100-t}%">${t}%</span>`).join('')+`<svg aria-hidden="true" viewBox="0 0 400 100" preserveAspectRatio="none">${svg}<path d="M${i*100} 0V100" stroke="#35234d" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`+
 [0,1,2].map(j=>data[i][j]&&data[i].slice(j+1).some(Boolean)?`<i style="position:absolute;width:11px;height:11px;border-radius:100%;background:#fff;border:2px solid #35234d;left:${25*i}%;top:${data[i].slice(0,j+1).reduce((a,b)=>a+b,0)}%;transform:translate(-50%,-50%)"></i>`:'').join('')
 Array.from($('points').children).forEach((b,j)=>{b.style.left=25*j+'%';b.setAttribute('aria-pressed',i===j)})
 const values=samples[i],n=values[2]
 $('co').textContent='T'+i+' · '+(model?n:0)+'% carry both RUNX1 and NRAS variants'
 $('readout').innerHTML=`<div class="row"><h3>Sample T${i}</h3><span class="kicker">${model?'Nested':'Branched'}</span></div>
 <div style="margin:9px 0 17px">${names.map((name,j)=>`<div class="metric"><span class="key">${dot(j)}${name}</span><b>${data[i][j]}%</b></div>`).join('')}</div>
 <h3 style="font-size:16px">Bulk variant allele frequency</h3>
 <div class="row" style="margin-top:8px">${values.map((v,j)=>`<div class="small">${['TET2','RUNX1','NRAS'][j]}<div class="big">${v/2}%</div></div>`).join('')}</div>
 <div class="insight" style="margin-top:12px;padding:12px 15px">${n?`<strong>${model?n:0}% of cells</strong> carry both RUNX1 and NRAS variants. The alternative model predicts ${model?0:n}% with identical bulk VAFs.`:'NRAS is absent at this time point. Select T2 or later to distinguish the two models.'}</div>`
}
const genes=[
['SF3B1','RNA splicing','Why does iron accumulate in erythroblasts?',['Altered 3′ splice sites','Less TMEM14C and ABCB7 protein','Mitochondrial iron retention'],
'Mutant SF3B1 alters branch point recognition. In an iPSC model of erythroid differentiation, missplicing changed the TMEM14C 5′ UTR and reduced translation efficiency. Restoring TMEM14C and ABCB7 together nearly eliminated ring sideroblasts. Restoring another misspliced gene, PPOX, did not. '+cite(8),
'GoT-Splice linked SF3B1 genotype to erythroid bias and stage-specific cryptic junction use in human samples. Some changes were detectable during clonal hematopoiesis, before overt MDS. '+cite(7),
'Compare junction usage within matched erythroid stages and donors. A 3′ gene-count matrix can miss a 5′ UTR event. Protein abundance and iron localization provide orthogonal readouts.',
'Low-blast SF3B1-mutant MDS is a genetically defined entity under specified criteria. Co-mutations modify the generally favorable prognosis. '+cite(2,3,4)],
['SRSF2','RNA splicing','How does a hotspot change exon choice?',['SRSF2 P95 mutation','Altered enhancer preference','Context-specific exon inclusion'],
'Wild-type SRSF2 recognizes both CCNG and GGNG exonic splicing enhancers. P95 substitutions shift that preference toward CCNG, changing exon inclusion. A simple loss-of-function model misses this change in specificity. '+cite(9),
'Inclusion of a premature-stop-containing EZH2 exon promotes nonsense-mediated decay. This connects a splice-factor lesion to altered chromatin regulation. '+cite(9),
'Stratify cassette exons by enhancer sequence and inspect changes in percent spliced in (ΔPSI). Nonsense-mediated decay can deplete the aberrant isoform, obscuring the original splicing event.',
'SRSF2 also occurs in chronic myelomonocytic leukemia. Persistent monocytosis warrants a separate MDS/MPN assessment. '+cite(3,9)],
['TET2','DNA modification','When does clonal fitness become disease?',['TET2 loss of function','Reduced 5mC oxidation','Altered progenitor fitness'],
'TET2 participates in the oxidation of 5-methylcytosine to 5-hydroxymethylcytosine and further oxidized products. Loss can alter differentiation and expand hematopoietic progenitors. '+cite(9),
'TET2 variants can occur in clonal hematopoiesis, CCUS and overt myeloid malignancy. A large TET2-mutant population can include differentiated cells. '+cite(2,3),
'Resolve the ancestral mutation and descendant lesions in individual cells. Compare lineage contributions across compartments. Standard bisulfite profiles combine 5mC and 5hmC, limiting direct inference about TET activity. '+cite(20),
'A TET2 mutation alone cannot distinguish a precursor state from MDS. Integrate blood counts, morphology, cytogenetics and co-mutations. '+cite(1,3)],
['del(5q)','Chromosomal deletion','Why can gene dosage confer drug sensitivity?',['Deletion of one CSNK1A1 copy','Lower CK1α reserve','Sensitivity to further CK1α loss'],
'Lenalidomide recruits CK1α to the CRL4–cereblon ubiquitin ligase. Reduced CSNK1A1 dosage in del(5q) cells increases sensitivity to further CK1α degradation, providing a mechanistic explanation for selective activity. '+cite(11),
'In MDS-004, prolonged red cell transfusion independence was more frequent in the lenalidomide arms than with placebo. Cytogenetic response was a distinct outcome. '+cite(14),
'Compare changes in blood counts with the proportion of del(5q) metaphases. Improved erythropoiesis and depletion of the cytogenetic clone can differ in timing and magnitude.',
'For the low-blast del(5q) entity, one additional cytogenetic abnormality is allowed except −7 or del(7q). Assess TP53 allelic state before assigning this category. '+cite(2,3),2],
['TP53','Genome integrity','Why does allelic state matter?',['Pathogenic TP53 variant','Second hit or allelic loss','Impaired p53 function'],
'Two pathogenic variants, a mutation with 17p deletion, or a mutation with copy-neutral loss of heterozygosity can indicate disruption of both alleles. Two unphased variants alone do not prove that they occupy opposite alleles in the same cells. '+cite(2,10),
'In a large MDS cohort, multi-hit status accounted for much of the association between TP53 mutations, genomic instability and poor outcomes. IPSS-M weights multi-hit TP53 heavily. '+cite(4,10),
'Integrate sequence variants with allele-specific copy number and B-allele frequencies. A normal total copy number can conceal copy-neutral loss of heterozygosity. VAF alone is ambiguous.',
'The WHO and ICC use different entity names and blast boundaries. Record the classification edition and the evidence used to infer allelic state. '+cite(2,3)],
['IDH1','Cancer metabolism','What makes a mutation actionable?',['Neomorphic IDH1 activity','D-2-hydroxyglutarate accumulation','Inhibition of α-KG-dependent enzymes'],
'Mutant IDH1 reduces α-ketoglutarate to D-2-hydroxyglutarate. The metabolite interferes with dioxygenases involved in DNA and histone modifications, contributing to impaired differentiation. '+cite(9),
'In the US, ivosidenib is approved for adults with relapsed or refractory MDS and a susceptible IDH1 mutation detected by an FDA-approved test. The pivotal evidence came from a small single-arm cohort. '+cite(16,17),
'Separate target engagement, such as a reduction in D-2-hydroxyglutarate, from restoration of differentiation, hematologic response and molecular clearance.',
'The evidence here applies to susceptible IDH1-mutated disease. IDH2-mutated MDS requires separate evidence. '+cite(16),4]]
function drivers(){
 $('main').innerHTML=heading('Molecular drivers','Select a lesion to connect its biochemical effect with a phenotype and an informative assay.')+picks(genes.map(g=>g[0]),'gene',driver)+'<div id="gene" aria-live="polite"></div>'
 gene(driver)
}
function pressed(i){document.querySelectorAll('.picks button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
function gene(i){
 driver=i;pressed(i)
 const [g,k,q,f,m,e,a,d,t]=genes[i]
 $('gene').innerHTML=`<div class="card split"><div class="pad"><div class="kicker">${g}　/　${k}</div><h3 class="serif" style="margin-top:12px">${q}</h3>
 <div class="flow">${f.map(v=>'<span>'+v+'</span>').join('<i>→</i>')}</div>
 <p>${m}</p>${block('Evidence',e)}</div>
 <div class="pad side"><div class="kicker">Study design</div>${block('What to measure',a)}<div class="insight"><b>Clinical interpretation</b>${d}</div>
 ${t!=null?`<button class="btn block" data-act="openStudy" data-n="${t}">Open trial evidence</button>`:''}</div></div>
 ${details('Interpreting multiomic data across patients','Use donors as biological replicates. Estimate genotype effects within matched cell states, then test whether lineage abundance shifts explain pooled differences. A missing transcript genotype is unassigned, especially at low expression. Surface phenotype and chromatin accessibility can help identify state, but neither establishes a somatic genotype. '+cite(6,7,9))}`
}
let bm=12,pb=1
const cases=['Blast thresholds','SF3B1 + RUNX1','Biallelic TP53','NPM1 mutation']
function classification(){
 $('main').innerHTML=heading('Classification at the MDS–AML boundary','Compare the 2022 WHO fifth edition with the 2022 International Consensus Classification (ICC) in four adult teaching examples. '+cite(2,3,19))+picks(cases,'showCase',example)+'<div id="demo"></div>'+ `
 <div class="two"><div class="card"><div class="kicker">Diagnostic workup</div><h3>Is there a myeloid neoplasm?</h3><p>Assess persistent unexplained cytopenias after excluding alternative causes. Integrate a peripheral smear, marrow aspirate and biopsy, conventional karyotype and a myeloid sequencing panel. Dysplasia generally requires ≥10% of cells in an assessed lineage. Some genetic entities have additional or alternative criteria. ${cite(1,2,3)}</p></div>
 <div class="card"><div class="kicker">Prognosis</div><h3>How aggressive is the disease?</h3><p>IPSS-M integrates hematologic variables, marrow blasts, cytogenetics and mutations in 31 genes. It reassigned 46% of patients relative to IPSS-R in the original study. The six risk categories estimate prognosis. They do not directly predict response to a particular drug. ${cite(4)}</p></div></div>`
 showCase(example)
}
function showCase(i){
 example=i;pressed(i)
 const range=(id,name,v)=>`<label class="block" style="display:block"><span class="row"><b>${name}</b><output id="${id}Val" class="big">${v}%</output></span><input class="range" type="range" min="0" max="25" step="1" id="${id}" value="${v}" data-input="blasts"></label>`
 const examples=[
 [range('bm','Marrow blasts',bm)+range('pb','Peripheral blood blasts',pb),'Assume persistent cytopenia, single-lineage dysplasia, a normal karyotype and no defining genetic lesion, Auer rods, fibrosis or hypoplasia. Blood blasts reflect a single measurement.'],
 ['SF3B1 K700E · VAF 28%<br>RUNX1 pathogenic variant · VAF 16%','2% marrow blasts, 0% blood blasts, anemia and single-lineage erythroid dysplasia. Normal karyotype. No other defining lesion.','MDS with low blasts and SF3B1 mutation','MDS, NOS with single-lineage dysplasia','ICC excludes RUNX1 co-mutation from its SF3B1 entity even when the SF3B1 VAF exceeds 10%. The WHO SF3B1 entity does not impose that exclusion.'],
 ['TP53 variant · VAF 44%<br>Deletion of the other TP53 allele','12% marrow blasts, 3% blood blasts, cytopenias, multilineage dysplasia and confirmed biallelic loss. No other AML-defining lesion.','MDS with biallelic TP53 inactivation','MDS/AML with mutated TP53','WHO retains its biallelic TP53 category below 20% blasts. ICC puts this case in its TP53-mutated MDS/AML category because the marrow blast count is 10–19%.'],
 ['Pathogenic NPM1 mutation<br>8% marrow blasts','New presentation with 1% blood blasts, cytopenia and dysplasia. Assume morphology and molecular findings support an NPM1-driven process. No prior MDS or other defining lesion.','AML with NPM1 mutation','MDS with excess blasts','WHO allows AML with NPM1 mutation without a fixed minimum blast count in the appropriate context. ICC requires ≥10% blasts for NPM1-defined AML. This difference can affect trial eligibility.']]
 let [a,b,w,c,r]=examples[i]
 $('demo').innerHTML=`<div class="card"><div class="split" style="grid-template-columns:1fr 1.65fr"><div class="pad"><div class="kicker">Illustrative case 0${i+1}</div>${i?'<h3 style="margin:15px 0">'+a+'</h3>':a}<p class="small">${b}</p></div><div class="pad side" id="result" aria-live="polite"></div></div><div class="note">These examples isolate selected classification rules. They omit diagnostic exclusions and rare entities and cannot classify an individual patient.</div></div>`
 if(i)compare(w,c,r);else boundaries()
}
function compare(w,c,r){$('result').innerHTML=`<div class="comparison"><div><div class="kicker">WHO 2022</div><h3>${w}</h3></div><div><div class="kicker">ICC 2022</div><h3>${c}</h3></div></div>`+block('Why these labels apply',r+' '+cite(2,3,...(example===3?[19]:example===1?[21]:[])))}
function boundaries(){
 bm=+$('bm').value;pb=+$('pb').value
 $('bmVal').textContent=bm+'%';$('pbVal').textContent=pb+'%'
 const high=Math.max(bm,pb),inc=bm>=5||pb>=2
 const w=high>=20?'AML':bm>=10||pb>=5?'MDS with increased blasts 2':inc?'MDS with increased blasts 1':'MDS with low blasts'
 const c=high>=20?'AML':high>=10?'MDS/AML':inc?'MDS with excess blasts':'MDS, NOS with single-lineage dysplasia'
 compare(w,c,high>=20?'At least one compartment has ≥20% blasts. Both frameworks meet the conventional AML threshold in this example. Additional information determines the AML subtype.':high>=10?'With 10–19% blasts in either compartment, ICC introduces an MDS/AML category. WHO retains MDS with increased blasts 2.':pb>=5?'With 5–9% blasts in blood, WHO already assigns MDS-IB2. ICC requires 10% in either compartment for MDS/AML.':inc?'Marrow blasts of 5–9% or blood blasts of 2–4% satisfy the thresholds for WHO MDS-IB1 and ICC MDS-EB.':'Here marrow blasts are below 5% and blood blasts below 2%. ICC also treats 1% peripheral blasts confirmed on two occasions as MDS with excess blasts.')
}
const trialsData=[
['COMMANDS','Luspatercept','Randomized phase 3 · Open label · n = 363','Transfusion-dependent, lower-risk MDS. No prior erythropoiesis-stimulating agent (ESA). Serum erythropoietin below 500 U/L.','Composite erythroid response','At least 12 weeks of red blood cell transfusion independence (RBC-TI) with a concurrent mean hemoglobin increase of ≥1.5 g/dL during weeks 1–24.',[['Luspatercept · 110/182',60],['Epoetin alfa · 63/181',35]],'Common risk difference +25.4 percentage points (95% CI 15.8–35.0).','Luspatercept promotes late erythroid maturation through TGF-β superfamily ligand trapping. The primary endpoint captures both hemoglobin improvement and reduced transfusion burden.','The primary analysis used an active comparator. The composite endpoint cannot establish eradication of the MDS clone or a survival benefit. Grade 3–4 hypertension occurred in 10% of luspatercept recipients.',[12]],
['IMerge','Imetelstat','Randomized phase 3 · Double blind · n = 178','Transfusion-dependent, lower-risk MDS after ESA failure, loss of response or ineligibility.','Red cell transfusion independence','No red cell transfusions for at least eight consecutive weeks during the trial.',[['Imetelstat · 47/118',40],['Placebo · 9/60',15]],'Rate difference +25 percentage points (95% CI 9.9–36.9).','Imetelstat inhibits telomerase by binding its RNA template. A sustained reduction in transfusion needs is clinically relevant, but requires separate evidence to link it to clone depletion.','Grade 3–4 neutropenia occurred in 68% versus 3%, and thrombocytopenia in 62% versus 8%. The endpoint window and prior ESA exposure differ from COMMANDS.',[13]],
['MDS-004','Lenalidomide','Randomized phase 3 · Double blind · n = 205','Transfusion-dependent del(5q) MDS classified as low or intermediate-1 risk by the original IPSS.','Durable transfusion independence','At least 26 weeks of red cell transfusion independence. Rates below are the published primary analysis.',[['Lenalidomide · 10 mg arm',56.1],['Lenalidomide · 5 mg arm',42.6],['Placebo',5.9]],'Both lenalidomide arms differed from placebo at p < 0.001.','CK1α degradation exploits reduced gene dosage in del(5q) cells. An erythroid response is measurable clinically, while cytogenetic response addresses the size of the abnormal clone.','Crossover was permitted after 16 weeks. Long-term survival differences are difficult to attribute to the initial treatment assignment.',[14,11]],
['AZA-001','Azacitidine','Randomized phase 3 · Open label · n = 358','Higher-risk disease by historical definitions. The control strategy included supportive care, low-dose cytarabine or intensive chemotherapy, selected before randomization.','Median overall survival','Survival in months from randomization in the intention-to-treat population.',[['Azacitidine · n = 179',24.5],['Conventional care · n = 179',15]],'Hazard ratio for death 0.58 (95% CI 0.43–0.77).','Azacitidine is a nucleoside analogue with RNA effects and DNA methyltransferase inhibition after incorporation into DNA. This trial directly evaluated survival.','Historical entry criteria included some patients who would now meet AML criteria. The control arm was heterogeneous. The hazard ratio uses time-to-event information beyond the two medians.',[15,18]],
['AG120-C-001','Ivosidenib','Single-arm phase 1 substudy · 18 efficacy-evaluable patients','Adults with relapsed or refractory MDS carrying a susceptible IDH1 mutation. Nineteen enrolled, 18 included in the efficacy analysis.','Complete or partial remission','Complete remission (CR) plus partial remission by 2006 International Working Group criteria. All seven responses were CR.',[['Ivosidenib · 7/18',38.9]],'CR + PR rate 38.9% (95% CI 17.3–64.3).','Inhibiting mutant IDH1 addresses the enzymatic source of D-2-hydroxyglutarate. The US approval requires a susceptible mutation detected by an FDA-approved test.','This small cohort lacked a concurrent control. Marrow CR was included in a broader response measure, so that percentage cannot be substituted for CR + PR. Differentiation syndrome was reported.',[16,17]]]
function trials(){
 $('main').innerHTML=heading('Trial evidence','Compare the study population, endpoint and effect estimate within each trial. Differences in eligibility and follow-up preclude ranking drugs by response rate.')+picks(trialsData.map(t=>t[0]),'study',trial)+'<div id="study" aria-live="polite"></div>'+details('Where transplantation fits','Allogeneic hematopoietic stem cell transplantation is the only established potentially curative approach. Eligibility depends on disease risk, fitness, comorbidities and donor availability. The selected drug trials above address distinct clinical questions. '+cite(1,18))+details('How to interpret these studies','These are selected primary analyses, not a comprehensive treatment algorithm. RBC transfusion independence measures supportive care needs. Remission incorporates disease response criteria. Overall survival captures deaths from any cause. Keep trial-specific time windows and denominators attached to each estimate.')
 study(trial)
}
function study(i){
 trial=i;pressed(i)
 let [name,drug,phase,pop,endpoint,definition,rows,effect,bio,limit,ids]=trialsData[i]
 $('study').innerHTML=`<div class="card"><div class="split"><div class="pad"><div class="kicker">${name}</div><h3 class="serif">${drug}</h3><p class="small">${phase}</p>${block(endpoint,definition)}
 <div class="block">${rows.map(([lab,v])=>`<div class="barline"><div class="row"><span>${lab}</span><b>${(i===3||i===6)?v.toFixed(i===6?2:1)+' mo':v+'%'}</b></div><div class="track"><div style="width:${(i===3||i===6)?v/30*100:v}%"></div></div></div>`).join('')}</div>
 <div class="small">Scale · 0–${(i===3||i===6)?'30 months':'100%'}</div><div class="insight">${effect} ${cite(...ids)}</div></div>
 <div class="pad side"><div class="kicker">Study population</div><p>${pop}</p>${block('Mechanism',bio)}${block('Interpretation',limit)}</div></div>
 <div class="note"><a target="_blank" rel="noopener" href="${url(ids[0])}">Open ${name} ${i===4?'FDA summary':i===6?'meeting abstract':'primary publication'}</a></div></div>`
}
refs.push(
 ['IPSS-M outcomes by risk group · Table 2','Bernard et al. · NEJM Evidence, 2022','https://evidence.nejm.org/doi/full/10.1056/EVIDoa2200008'],
 ['Real-world validation of IPSS-M','GenoMed4All · Journal of Clinical Oncology, 2023','36930857'],
 ['Inflammatory remodeling of marrow stroma in CHIP and MDS','Human tissue and functional studies · Nature Communications, 2025','41253811'],
 ['Stem cell architecture and treatment response in MDS','Ganan-Gomez et al. · Nature Medicine, 2022','35241842'],
 ['Granulo-monocytic differentiation and venetoclax resistance','Rodriguez-Sevilla et al. · Nature Communications, 2024','38499526'],
 ['U2AF1 sequence specificity and splicing','Leukemia · 2015','25311244'],
 ['Truncated ASXL1 and BAP1 hyperactivation','Human hematopoietic cell models · 2021','34186160'],
 ['Germline DDX41 and ineffective hematopoiesis','Mechanistic study · 2021','34473945'],
 ['Altered splicing with acquired DDX41 lesions','Experimental and patient data · 2026','42818088'],
 ['RUNX1 truncation and disrupted hematopoietic homeostasis','Murine study · 2012','22919028'],
 ['MEDALIST · Luspatercept in lower-risk MDS','Fenaux et al. · NEJM, 2020','31914241'],
 ['VERONA · Primary phase 3 analysis','Meeting abstract · 2025','https://www.sciencedirect.com/science/article/pii/S215226502502083X'],
 ['VERONA · Overall survival and subgroup analysis','Blood · ASH abstract, 2025','https://www.sciencedirect.com/science/article/pii/S0006497125028101'],
 ['Clonal contributions across six hematopoietic lineages','Targeted single-cell RNA sequencing · 2022','35578364'],
 ['Ineffective erythropoiesis over time','NHD13 mouse model · 2025','40369677']
)
genes.push(
 ['U2AF1','Splice acceptor recognition','Why resolve variants at the codon level?',['S34F substitution','Altered recognition at −3','Shifted junction usage'],
 'U2AF1 helps specify 3′ splice sites. S34F changes recognition of the nucleotide immediately upstream of the conserved AG, reducing preference for U relative to C. A gene-level mutation indicator pools alleles that may have different effects. '+cite(27),
 'Junction analyses in human progenitors identified context-dependent changes. Binding assays supported an altered RNA affinity model, and selected aberrant events were found in primary MDS samples. '+cite(27),
 'Compare splice-site sequence logos for events with increased and decreased inclusion. Match junctions by coverage and verify that a result survives donor-level analysis. Treat Q157 as a separate allelic class.',
 'Changes in exon choice do not establish that the affected protein drives disease. Prioritize events with protein-level evidence and a measurable differentiation phenotype.'],
 ['ASXL1','Chromatin regulation','Does truncation behave like gene deletion?',['C-terminal truncation','Enhanced BAP1 activity','Less H2AK119ub'],
 'Certain truncated ASXL1 proteins can increase activity of the ASXL1–BAP1 deubiquitinase complex. The resulting loss of histone H2A Lys119 monoubiquitination can alter transcription. '+cite(28),
 'In an overexpression model using human progenitors, truncated ASXL1 Y591X induced an MDS-like phenotype. Decreasing BAP1 partly rescued molecular and cellular abnormalities. The model does not resolve every patient allele. '+cite(28),
 'Separate truncating alleles from simple loss in the analysis. Ask whether H2AK119ub changes align with expression of AP-1 and EGR programs. Accessibility alone cannot identify a specific histone modification.',
 'This mechanistic observation is preclinical. Prognostic interpretation also depends on other mutations and the cytogenetic context. '+cite(4)],
 ['DDX41','Germline predisposition','Are the inherited and acquired lesions equivalent?',['Predisposition allele','Acquired helicase variant','Altered RNA processing'],
 'DDX41 is an RNA helicase implicated in several aspects of RNA metabolism. A documented pattern is a germline truncating variant followed by acquisition of a missense variant, often R525H, on the other allele. '+cite(29),
 'A 2026 study reported increased RNA binding by R525H and widespread splicing changes in experimental models. Patient CD34-positive cells with two lesions also showed altered processing, including a SEPTIN7 event. '+cite(30),
 'Distinguish germline-only, double-mutant and wild-type states. Concordance between altered RNA binding and altered splicing can prioritize candidate direct targets, although occupancy alone cannot establish causality.',
 'A marrow VAF near 50% raises a germline question but cannot establish constitutional origin. Confirmed germline status and somatic second hits belong in separate annotations. '+cite(2,3,29)],
 ['RUNX1','Transcriptional control','What survives a C-terminal truncation?',['Retained Runt domain','Altered transcriptional control','Lineage imbalance'],
 'RUNX1 integrates DNA binding with cofactor recruitment during hematopoiesis. Some C-terminal truncations preserve the DNA-binding Runt domain while removing regulatory regions. Different alleles can therefore produce distinct transcriptional phenotypes. '+cite(31),
 'In mice, expression of the isolated Runt domain expanded immature progenitors and biased differentiation toward myeloid output. The resulting expression program only partly overlapped with Runx1 deficiency. '+cite(31),
 'Relate domain position and allelic state to lineage-stratified expression. A larger myeloid compartment can increase a bulk myeloid signature even when expression within each cell type is unchanged.',
 'A RUNX1 co-mutation excludes the ICC SF3B1-defined MDS entity. The diagnosis example shows how the same molecular profile can receive a different WHO label. '+cite(3,21)])
trialsData.push(
 ['MEDALIST','Luspatercept','Randomized phase 3 · Double blind · n = 229','Lower-risk, transfusion-dependent disease with ring sideroblasts, after ESA failure, intolerance or a low likelihood of response.','Red cell transfusion independence','At least eight consecutive weeks free of red cell transfusions during weeks 1–24.',[['Luspatercept · n = 153',38],['Placebo · n = 76',13]],'25 percentage points between rounded rates (p < 0.001).','An erythroid maturation agent can increase effective red cell production despite the underlying clonal disorder. Over the first 24 weeks, 28% versus 8% reached the more stringent 12-week transfusion-free endpoint.','COMMANDS enrolled ESA-naive patients and included a hemoglobin requirement in its composite endpoint. The response percentages answer different questions.',[32]],
 ['VERONA','Venetoclax plus azacitidine','Randomized phase 3 · Meeting report · n = 509','Previously untreated intermediate and higher-risk MDS. Participants received azacitidine with either venetoclax or placebo.','Median overall survival','The primary analysis had 41.2 months of median follow-up. The trial did not show a statistically significant overall survival advantage.',[['Venetoclax + azacitidine · n = 256',22.18],['Placebo + azacitidine · n = 253',21.68]],'Hazard ratio 0.908 (95% CI 0.733–1.126), p = 0.38.','BCL-2 inhibition has a biologic rationale in certain progenitor states. Modified overall response was higher with venetoclax in this trial, yet the survival endpoint was negative.','These are conference results. A signal in a mechanistic study or subgroup needs prospective validation before it can guide selection. AZA-001 used a different population and comparator.',[33,34,25,26]])
const bios=[
 ['Erythroid','Anemia despite erythroid expansion','Erythroid progenitor','Erythroblast','Reticulocyte',
 'The marrow can accumulate erythroblasts even as the supply of new red cells falls. An expanded precursor pool may reflect slow maturation or intramedullary loss. Assess the reticulocyte response relative to the severity of anemia.',
 'An SF3B1-mutant erythroblast can contain iron-loaded mitochondria arranged around the nucleus. In a model of ring sideroblast formation, misspliced transcripts impaired mitochondrial iron handling. A 5′ UTR change in TMEM14C reduced translation, a defect that gene counts alone may miss.',
 'Compare genotyped cells within equivalent maturation stages. Match splice junction evidence to protein abundance, marrow iron morphology and peripheral output. A longitudinal mouse study also suggests that the pathways associated with ineffective erythropoiesis can shift with disease stage.',[7,8,36]],
 ['Myeloid','Neutrophil output and blast accumulation','Myeloid progenitor','Maturing granulocyte','Neutrophil',
 'Granulocytic dysplasia can produce hypogranular cells or abnormal nuclear segmentation, including pseudo-Pelger–Huët forms. Low absolute neutrophil counts can coexist with an expanded myeloid clone. Infection risk makes the loss of functional output clinically important.',
 'A myeloid-biased transcriptional program may accompany a shift in stem cell state. A longitudinal study of venetoclax resistance linked granulo-monocytic bias to a shift in survival dependence toward TNF-induced NF-κB signaling.',
 'Compare absolute counts, morphology and clone frequency within progenitors and mature cells. A change in relative abundance after treatment can reflect depletion of other populations. Use matched time points to separate clonal selection from plasticity.',[1,2,25,26]],
 ['Platelets','Platelet production and dysmegakaryopoiesis','Megakaryocytic progenitor','Megakaryocyte','Platelets',
 'Small megakaryocytes and hypolobated nuclei can signal abnormal maturation. Thrombocytopenia can cause bleeding, although some patients with del(5q) have preserved or elevated platelet counts.',
 'A DNA clone assay and a peripheral platelet count sample different biological levels. Platelets lack nuclei, while their marrow precursors undergo endomitosis and can be polyploid. A diploid variant-fraction model cannot simply be carried over to this compartment.',
 'Inspect the marrow biopsy alongside the aspirate. Large, fragile megakaryocytes can be underrepresented after dissociation. Compare histologic abundance with single-cell recovery before concluding that the lineage is depleted.',[1,2,3]],
 ['Niche','When the supporting tissue changes','Clonal hematopoiesis','Inflammatory stroma','Altered HSPC support',
 'The hematopoietic stem and progenitor cell (HSPC) niche includes mesenchymal, vascular and immune cells. A human study combining single-cell and anatomical measurements found loss of CXCL12-positive adipogenic stromal cells and expansion of inflammatory stromal cells in CHIP and MDS.',
 'Inflammatory mesenchymal cells retained some support functions. IFN-responsive T cells preferentially interacted with this compartment. In functional models, MDS blasts could further suppress support and promote inflammation.',
 'An aspirate may miss tissue-resident populations. Use spatial evidence to assess cellular proximity. Inferred ligand–receptor pairs alone cannot distinguish a direct interaction from two responses to shared inflammation.',[24]]]
let bioId=0
function biology(){
 $('main').innerHTML=heading('Why marrow output fails','MDS is a group of clonal myeloid cancers. Follow a lineage from marrow to blood, or examine the cells that maintain the marrow niche.')+picks(bios.map(v=>v[0]),'bioSelect',bioId)+'<div id="bioBox" aria-live="polite"></div>'+ `
 <div class="two"><div class="card"><div class="kicker">Stem cell state</div><h3>Which cells persist after treatment?</h3><p>Ganan-Gomez and colleagues identified two patterns of stem and progenitor organization in MDS. After hypomethylating therapy failed, the expanding compartment differed in its dependence on BCL-2 or NF-κB survival signaling. ${cite(25)}</p><p>Paired sampling can distinguish loss of a sensitive clone from persistence of a different cell state. Both mechanisms may operate in the same marrow. ${cite(26)}</p></div>
 <div class="card"><div class="kicker">Clinical translation</div><h3>What happened in a randomized trial?</h3><p>VERONA tested venetoclax with azacitidine in untreated intermediate and higher-risk MDS. The combination increased a response measure, but the primary analysis did not establish a survival advantage. ${cite(33,34)}</p><button class="btn block" data-act="openStudy" data-n="6">Examine VERONA</button></div></div>`
 bioSelect(bioId)
}
function bioSelect(i){
 bioId=i;pressed(i)
 const [line,q,a,b,c,first,second,third,refs]=bios[i]
 $('bioBox').innerHTML=`<div class="card split"><div class="pad"><div class="kicker">${line} biology</div><h3 class="serif">${q}</h3><div class="flow"><span>${a}</span><i>→</i><span>${b}</span><i>→</i><span>${c}</span></div><p>${first}</p>${block('Mechanistic evidence',second+' '+cite(...refs))}</div><div class="pad side"><div class="kicker">Experimental interpretation</div>${block('What could mislead you?',third)}<div class="insight"><b>Readout to prioritize</b>${['Maturation-stage composition, splice isoforms and reticulocyte output.','Absolute neutrophil counts alongside the genotype of maturing cells.','Platelet counts alongside megakaryocyte morphology and abundance.','Spatial colocalization paired with functional evidence of stromal support.'][i]}</div></div></div>`
}

refs.push(
 ['Morphology in low-grade MDS','American Journal of Clinical Pathology · 2020','https://academic.oup.com/ajcp/article/154/1/5/5847645'],
 ['Megakaryocyte ploidy and lineage commitment','Human single-cell study · 2021','33587817'],
 ['Single-cell clonal architecture in AML','Miles et al. · Nature, 2020','33087716'],
 ['Biological replication in single-cell differential expression','Squair et al. · Nature Communications, 2021','34584091'])
bios[1][8].push(37)
bios[2][8].push(37,38)
const assayList=[
 ['scDNA','Which variants occur together?','A cell-by-locus genotype matrix resolves joint genotypes. Report the fraction of cells with callable genotypes at both loci. Inspect alternate and total reads, allele balance and per-locus missingness before collapsing cells into clones.',
 'Doublets can falsely join sibling branches. Allelic dropout can split a true co-mutant clone. Use technical error estimates to check whether rare genotype patterns exceed background. The tree remains conditional on the loci assayed.',[5,6,39]],
 ['DNA + protein','Where does a clone differentiate?','Compare the distribution of immunophenotypes within each DNA-defined clone. Then invert the question and estimate the fraction of a cell compartment occupied by each clone.',
 'A rare clone concentrated in one cell state may still contribute little to that state overall. Analyze both denominators. Antigen abundance can change with therapy, making a fixed phenotype an unstable proxy for genotype.',[35,39]],
 ['RNA + genotype','Does a variant alter the state of a cell?','GoT-Splice links expressed variants to cell state, long-read RNA isoforms and surface phenotypes. In SF3B1-mutant progenitors, cryptic 3′ splice-site usage varied across erythroid maturation. An aggregate expression contrast can obscure these effects.',
 'Variant detection depends on expression. Keep unassigned cells separate. For paired mutant and wild-type comparisons, aggregate by donor, cell state and genotype, retain donor pairing in the model, and check the genotype call rate in each state.',[7,35,40]],
 ['Multiome','Which regulatory programs change?','Joint RNA and ATAC measurements can connect accessibility, transcription factor motifs and gene expression within a cell. Use a separately established genotype link for claims about specific clones. Compare cell-state frequencies and within-state regulatory changes separately.',
 'A motif score does not establish binding. A trajectory orders related states without proving ancestry. Compare inferred changes against independent DNA evidence and assess robustness across donors. Budget sequencing depth separately for chromatin and RNA.',[6,7,40]]]
let aId=0,scN=1000,scF=0.5,scQ=60
function slider(id,title,min,max,step,v,unit){
 return `<label class="slab"><span class="row"><b>${title}</b><output class="big" id="${id}Val">${v}${unit}</output></span><input type="range" class="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" data-input="rare"></label>`
}
function single(){
 $('main').innerHTML=heading('Single-cell analysis','How often would a rare clone escape detection? Change the sampling assumptions, then choose an assay for the biological question.')+`
 <div class="card split sim"><div class="pad"><div class="row"><h3>Sampling a rare clone</h3><span class="tag">Model</span></div>
 ${slider('scN','Cells sampled',100,10000,100,scN,'')}${slider('scF','True clone fraction',0.01,2,.01,scF,'%')}${slider('scQ','Genotype sensitivity',5,100,5,scQ,'%')}
 <button class="btn" data-act="resetSample">Reset example</button></div><div class="pad side" aria-live="polite" id="rareResults"></div></div>
 ${details('What the sampling model assumes','Each cell is drawn independently. A true clone member yields the defining genotype with probability q. With n cells and clone fraction f, the detectable count X follows a binomial distribution with parameters n and f × q. P(X ≥ 1) = 1 − (1 − fq)ⁿ. The second bar subtracts the probabilities of zero, one and two detections from one. The three-cell threshold illustrates sampling variability and has no validated clinical meaning. The model omits false positives, doublets, biased recovery and correlated dropout.')}
 <div class="sectiongap">${heading('Choose an assay','Start with the inference you need to make.')}</div>
 ${picks(assayList.map(a=>a[0]),'assay',aId)}<div id="assayResult"></div>
 ${details('From cell calls to a donor-level contrast','For each donor and time point, retain reference, alternate and missing genotypes. Store cell type, state and genotype separately. Check how missingness varies by lineage. For expression, sum counts within a donor × state × genotype stratum and compare paired groups where both are adequately represented. An increase in cell number improves measurement precision within a donor but cannot add independent human replicates. '+cite(40))}
 ${details('How bulk and single-cell data can disagree','If scDNA suggests 20% of sampled cells carry one heterozygous variant at a diploid locus, the corresponding expected VAF is 10%. A bulk result of 20% warrants an audit of copy number, allele-specific loss, cell enrichment and whether the two assays represented the same compartment. A sorted stem cell fraction and an unsorted marrow aspirate may both be internally consistent.')}`
 rare();assay(aId)
}
function assay(i){
 aId=i;pressed(i)
 const [name,title,approach,caveat,ids]=assayList[i]
 $('assayResult').innerHTML=`<div class="card split"><div class="pad"><div class="kicker">${name}</div><h3>${title}</h3><p>${approach} ${cite(...ids)}</p></div><div class="pad side"><h3>What can go wrong?</h3><p>${caveat}</p></div></div>`
}
function sampling(n,f,q){
 let p=f*q/10000,z=(1-p)**n,s=n*p/(1-p)
 return [n*p,1-z,Math.max(0,1-z*(1+s+s*(n-1)*p/(2*(1-p))))]
}
function rare(){
 scN=+$('scN').value;scF=+$('scF').value;scQ=+$('scQ').value
 $('scNVal').textContent=scN.toLocaleString('en-US');$('scFVal').textContent=scF.toFixed(2)+'%';$('scQVal').textContent=scQ+'%'
 let [e,one,three]=sampling(scN,scF,scQ)
 const pct=x=>x>.9995?'&gt;99.9%':x<.0005?'&lt;0.1%':(100*x).toFixed(1)+'%'
 $('rareResults').innerHTML=`<div class="kicker">Expected detectable cells</div><div class="serif" style="margin:8px 0 16px">${e.toFixed(e<.1?3:2)} of ${scN.toLocaleString('en-US')}</div>${[one,three].map((x,j)=>`<div class="barline"><div class="row"><span>${j?'At least 3 cells':'At least 1 cell'}</span><b>${pct(x)}</b></div><div class="track"><div style="width:${100*x}%"></div></div></div>`).join('')}
 <div class="insight"><b>${pct(1-one)} probability of missing the clone</b>Even with a true clone fraction of ${scF.toFixed(2)}%, an assay may recover no variant-positive cells. A single observed call still requires error assessment.</div>`
}
function resetSample(){$('scN').value=1000;$('scF').value=.5;$('scQ').value=60;rare()}
const cohorts=[
 ['Very low',381,10.6,9.7,[0,1.2,2.8],[2.2,7,15.9]],
 ['Low',889,6,5.9,[1.7,3.4,5.1],[8.5,16.2,29.5]],
 ['Moderate low',302,4.6,4.5,[4.9,8.8,11.4],[12,19.8,33.6]],
 ['Moderate high',281,2.8,2.3,[9.5,14,18.9],[18,31.1,51.1]],
 ['High',379,1.7,1.5,[14.3,21.2,29.2],[19.3,39.8,54.2]],
 ['Very high',469,1,.76,[28.2,38.6,42.8],[30.6,45.6,51.3]]]
let year=1,riskIndex=3
function risk(){
 $('main').innerHTML=heading('Molecular risk in MDS','Explore the published IPSS-M cohort of 2,701 patients. Select a follow-up interval and a risk group to compare two competing outcomes. '+cite(22))+`
 <div class="card"><div class="split"><div class="pad"><div class="row charttop"><h3>Cumulative incidence</h3><div class="seg" id="years">${[1,2,4].map((y,i)=>`<button data-act="horizon" data-n="${i}">${y} yr</button>`).join('')}</div></div>
 <div class="legend"><div class="key"><i class="dot" style="background:#8761bd"></i>AML transformation</div><div class="key"><i class="dot" style="background:#27938c"></i>Death without AML</div></div>
 <div id="riskBars">${cohorts.map(([name],i)=>`<button class="cohort" data-act="riskPick" data-n="${i}"><span>${name}</span><span class="rTrack"><span></span><span></span></span></button>`).join('')}</div>
 <p class="small" style="margin-top:14px">Each full-width track represents 100% of a risk group. Gray indicates neither event by that time.</p></div><div class="pad side" id="riskStudy" aria-live="polite"></div></div>
 <div class="note">Table 2 of the original IPSS-M study. These group-level estimates describe a historical cohort. They cannot assign an individual score or predict a specific patient's survival. ${cite(4,22)}</div></div>
 <div class="two"><div class="card"><div class="kicker">Competing risks</div><h3>What does an AML event mean?</h3><p>A person who dies before transformation can no longer experience the AML endpoint. Treating these deaths as simple censoring can inflate a progression estimate. A patient who transforms and later dies counts first in the AML segment.</p><p>Overall survival tracks death from any cause. Leukemia-free survival ends at AML transformation or death. The two medians need not match.</p></div>
 <div class="card"><div class="kicker">External validation</div><h3>Can IPSS-M predict response?</h3><p>Among 2,876 patients in GenoMed4All, survival discrimination improved over IPSS-R. The overall survival concordance index increased from 0.74 to 0.81. In high-risk patients receiving hypomethylating agents, the model did not separate the probability of an initial response. ${cite(23)}</p><p>A biomarker that stratifies prognosis can still fail to predict who benefits from a specific treatment.</p></div></div>
 ${details('What goes into the score?','The model integrates hemoglobin, platelet count, marrow blast percentage, cytogenetic risk and information from 31 genes. Particular attention goes to multi-hit TP53, FLT3 alterations, KMT2A partial tandem duplication and SF3B1 co-mutation patterns. A missing gene result should remain unknown. Calling it wild type can change the assigned risk. '+cite(4,22))}`
 horizon(year)
}
function horizon(j){
 year=j
 Array.from($('years').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===year))
 Array.from($('riskBars').children).forEach((b,k)=>{
 const row=cohorts[k],x=row[4][j],y=row[5][j]
 b.setAttribute('aria-label',row[0]+', AML '+x+'%, death without AML '+y+'%')
 const bars=b.children[1].children
 bars[0].style.width=x+'%';bars[1].style.width=y+'%'
 })
 riskPick(riskIndex)
}
function riskPick(i){
 riskIndex=i
 Array.from($('riskBars').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
 let [name,n,os,lfs,a,b]=cohorts[i],x=a[year],y=b[year]
 $('riskStudy').innerHTML=`<div class="kicker">IPSS-M · n = ${n}</div><h3 class="serif">${name} risk</h3><p>By year ${[1,2,4][year]}</p>
 ${[['AML transformation',x],['Death without AML',y],['Neither event',100-x-y]].map(([lab,v])=>`<div class="metric"><span>${lab}</span><b>${v.toFixed(1)}%</b></div>`).join('')}
 <div class="insight"><b>Median survival</b>Overall · ${os.toFixed(1)} years<br>Leukemia-free · ${lfs} years</div><p class="small">Medians summarize the full follow-up and stay fixed when you change the time horizon.</p>`
}

const questions=[
 ['Clone reconstruction','Two mutations each have a 15% bulk VAF in a diploid marrow. Both are heterozygous. Which conclusion follows?',[
 ['All carriers belong to one clone.','The variants could coexist in the same 30% of cells, but separate 30% populations also fit.'],
 ['Each mutation occurs in 30% of cells.','With one variant copy per carrier and two copies per cell, the carrier fraction is twice the VAF. The overlap can range from 0% to 30%.'],
 ['Exactly 60% of cells carry a mutation.','This assumes no overlap. The bulk data do not specify which cells carry both variants.']],1,[5,6]],
 ['Splice biology','SF3B1-mutant erythroblasts have less TMEM14C protein but little change in total mRNA. What would be most informative?',[
 ['Inspect the 5′ UTR isoforms and translation efficiency.','In a ring sideroblast model, 5′ UTR missplicing reduced translation. A gene-level count can conceal a switch between isoforms.'],
 ['Increase the depth of a 3′ gene-count matrix alone.','More counts at the 3′ end may still give no evidence about the altered 5′ UTR.'],
 ['Infer a mitochondrial DNA deletion.','TMEM14C is nuclear encoded. Reduced protein is insufficient evidence of mitochondrial genome loss.']],0,[7,8]],
 ['TP53 status','A pathogenic TP53 variant has 42% VAF and total copy number at 17p is two. What would clarify allelic status?',[
 ['Classify it as monoallelic because VAF is below 50%.','A subclone with copy-neutral loss of heterozygosity can yield a VAF below 50% in a mixed sample.'],
 ['Classify it as multi-hit because 42% is high.','A large heterozygous clone could also produce this VAF.'],
 ['Examine allele-specific copy number and look for a second variant.','Normal total copy number can conceal copy-neutral loss of heterozygosity. Integrate allelic imbalance with the sequence data.']],2,[2,10]],
 ['Blast thresholds','An adult has 7% marrow blasts and 6% peripheral blasts. Assume diagnostic dysplasia and cytopenia, no Auer rods, fibrosis, defining genetics or other exclusions. Which 2022 categories fit?',[
 ['WHO MDS-IB1 and ICC MDS-EB','WHO blood blast criteria already qualify this case for MDS-IB2.'],
 ['WHO MDS-IB2 and ICC MDS-EB','Blood blasts of 5–19% meet WHO MDS-IB2. ICC MDS/AML requires at least 10% in either compartment in this context.'],
 ['WHO AML and ICC MDS/AML','Neither compartment reaches 10% and the scenario excludes AML-defining lesions.']],1,[2,3]],
 ['Single-cell inference','A cohort has four paired donors and 80,000 cells. How should you assess a within-state expression difference between genotypes?',[
 ['Treat every cell as an independent biological replicate.','Cells from the same donor share biology and processing. Ignoring dependence can produce narrow uncertainty intervals.'],
 ['Pool across all donors before estimating the effect.','Pooling erases patient-to-patient differences and can let one high-yield sample dominate.'],
 ['Aggregate within donor, state and genotype, then model the pairing.','This preserves the four donor-level comparisons. Check cell numbers and genotype missingness. Four donors still limit precision.']],2,[40]],
 ['Trial endpoints','A randomized combination improves a response measure while the overall survival hazard ratio is 0.908 with a 95% CI of 0.733–1.126. Which interpretation is justified?',[
 ['The primary survival analysis did not establish a benefit.','The interval includes one. A response signal can motivate a mechanistic question without demonstrating longer survival.'],
 ['The regimen extends median survival by 9.2%.','The hazard ratio compares event hazards. It cannot be read as a percentage change in median survival.'],
 ['The two arms are equivalent.','A nonsignificant superiority result does not establish equivalence. That requires a prespecified margin and suitable design.']],0,[33,34]],
 ['Risk modeling','A prognostic model discriminates overall survival well. Does it identify who will respond to a hypomethylating agent?',[
 ['Yes, because survival and response are interchangeable.','Initial response, duration of response and overall survival are distinct endpoints.'],
 ['That needs separate validation against response data.','In the GenoMed4All analysis, IPSS-M stratified outcomes but did not discriminate initial HMA response in the high-risk subgroup.'],
 ['Yes, whenever the score includes genomic variables.','Including genes can improve prognosis without establishing a treatment-specific effect.']],1,[23]],
 ['Peripheral cytopenia','In an illustrative adult, an isolated TET2 mutation accompanies persistent unexplained anemia. There is no diagnostic dysplasia, elevated blast count, defining cytogenetic lesion or other myeloid neoplasm. Which category fits if the clone meets clonal hematopoiesis criteria?',[
 ['CCUS','Clonal cytopenia of undetermined significance describes unexplained persistent cytopenia with qualifying clonality and no diagnostic myeloid neoplasm.'],
 ['CHIP','CHIP requires the absence of unexplained cytopenia.'],
 ['TET2-defined MDS','An isolated TET2 mutation does not define MDS.']],0,[2,3]]]
let questionId=0,answers=[]
function quiz(){
 $('main').innerHTML=heading('Case practice','Work through eight research and classification questions. Each choice has an explanation and links to the evidence.')+'<div class="picks quiznums">'+questions.map((q,j)=>`<button aria-label="Case ${j+1}" data-act="question" data-n="${j}">${j+1}</button>`).join('')+'</div><div id="quizBody"></div>'
 question(questionId)
}
function question(i){
 questionId=i;pressed(i)
 const [topic,ask,options,correct,ids]=questions[i],ans=answers[i],done=ans!==undefined,ok=ans===correct
 const count=answers.filter(Number.isInteger).length,hits=answers.reduce((a,v,k)=>a+(v===questions[k][3]?1:0),0)
 $('quizBody').innerHTML=`<div class="card split sim"><div class="pad"><div class="kicker">${topic}</div><h3 style="margin:14px 0">${ask}</h3>${options.map(([opt],j)=>`<button data-act="answer" data-n="${j}" class="answer ${done&&correct===j?'good':done&&ans===j?'miss':''}" ${done?'disabled':''}><b>${'ABC'[j]}</b> ${opt}</button>`).join('')}</div>
 <div class="pad side" aria-live="polite"><div class="row"><b>${count} of 8 answered</b><span class="tag">${hits} correct</span></div><div class="track" style="margin:12px 0 20px"><div style="width:${count*12.5}%"></div></div>
 ${done?`<h3>${ok?'Correct':'Best answer · '+ 'ABC'[correct]}</h3><p>${options[ans][1]}</p>${ok?'':'<p>'+options[correct][1]+'</p>'}<p>${cite(...ids)}</p>${count<8?'<button class="btn primary block" data-act="advance">Next unanswered case</button>':'<div class="insight"><b>Complete · '+hits+' of 8 correct</b>Select a case above to review your reasoning.</div>'}`: '<p>Choose an answer to reveal the reasoning. You can revisit completed cases by number.</p>'}
 ${count?'<button class="reset" data-act="restart">Restart practice</button>':''}</div></div>`
}
function answer(i){if(answers[questionId]!==undefined)return;answers[questionId]=i;question(questionId);if(window.innerWidth<=760)$('quizBody').querySelector('.side').scrollIntoView({block:'nearest'})}
function advance(){let i=questionId;do i=(i+1)%questions.length;while(i!==questionId&&answers[i]!==undefined);question(i);toContent()}
function restart(){answers=[];question(0);toContent()}
function openStudy(i){trial=i;jump(3)}
const topics=['clones','drivers','diagnosis','trials','biology','single-cell','risk','cases']
const order=[0,4,1,5,2,6,3,7]
function toContent(){window.scrollTo(0,Math.round(document.querySelector('.hero').getBoundingClientRect().bottom+window.scrollY))}
function jump(i){go(i);if(location.hash!=='#'+topics[i]){try{history.pushState(null,'','#'+topics[i])}catch{}}toContent()}
function byHash(){let i=topics.indexOf(location.hash.slice(1));go(i<0?0:i);if(i>=0)toContent();else window.scrollTo(0,0)}
function go(i){
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',order[j]===i))
 ;[evolution,drivers,classification,trials,biology,single,risk,quiz][i]()
 const next=order[(order.indexOf(i)+1)%order.length]
 $('main').insertAdjacentHTML('beforeend',`<div class="next"><button data-act="up">Back to top</button><button class="btn" data-act="jump" data-n="${next}">Next · ${['Clonal evolution','Molecular drivers','Diagnosis','Trial evidence','Marrow biology','Single-cell analysis','Risk groups','Case practice'][next]}</button></div>`)
}
const actions={jump,setModel,selectPoint,openStudy,showCase,study,gene,bioSelect,assay,horizon,riskPick,question,answer,advance,restart,resetSample,sources,close:()=>$('refs').close(),print:()=>window.print(),up:()=>window.scrollTo(0,0)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return
 const fn=actions[b.dataset.act];if(fn)fn(Number(b.dataset.n))
})
document.addEventListener('input',e=>{
 if(e.target.dataset.input==='rare')rare()
 if(e.target.dataset.input==='blasts')boundaries()
})
window.addEventListener('popstate',byHash)


$('bibli').innerHTML=`<p class="small">Citation inventory reviewed 22 December 2026. The December 2026 edition does not report a literature cutoff. Selected sources include laboratory studies, patient cohorts, clinical trials, classification criteria, reviews and regulatory summaries.</p>`+refs.map(([name,journal],i)=>`<a target="_blank" rel="noopener" href="${url(i+1)}">${String(i+1).padStart(2,'0')}　<b>${name}</b><small>${journal}</small></a>`).join('')
byHash()
