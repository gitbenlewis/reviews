function circuit(which){
 const blood=which==='blood', nodes=D.nodes.filter(n=>n.graph===which);
 const edges=D.edges.filter(e=>nodes.some(n=>n.id===e.source)), key=blood?'bclEdge':'pEdge';
 const choice=byId(edges,ui[key])||edges[0],n=id=>byId(nodes,id);
 const coords=blood?[[88,55],[280,55],[472,55],[472,216],[280,216],[88,216]]:[[92,133],[288,45],[475,45],[288,218],[475,218]];
 const paths=blood?['M152 55H212','M347 55H405','M472 79V190','M400 216H353','M207 216H154']:['M108 110Q133 44 219 45','M357 45H400','M475 69C475 146 385 128 165 133','M108 156Q132 216 217 218','M356 218H405'];
 const signs={positive:'+',negative:'−',unknown:'?'};
 let vis='';
 if(ui.graphMode==='graph'){
   const mk='tip-'+which;
   vis=`<defs><marker id="${mk}" orient="auto" refX="8" refY="4" markerWidth="6" markerHeight="6" viewBox="0 0 8 8"><path d="M0 0L8 4 0 8" fill="#17655f"/></marker><marker id="bar-${mk}" orient="auto" refX="2" refY="6" markerWidth="5" markerHeight="6" viewBox="0 0 5 12"><path d="M2 0V12" stroke="#b14620" stroke-width="2"/></marker></defs>`;
   edges.forEach((e,i)=>{
     const negative=e.sign==='negative';
     vis+=`<g data-key="${key}" data-val="${e.id}" style="cursor:pointer"><path d="${paths[i]}" stroke="transparent" stroke-width="22" fill="none"/><path d="${paths[i]}" stroke="${negative?'#b14620':'#17655f'}" stroke-width="${e===choice?4:2.6}" marker-end="url(#${negative?'bar-':''}${mk})" fill="none" ${e.sign==='unknown'?'stroke-dasharray="6 4"':''}/></g>`;
   });
   nodes.forEach((o,i)=>{
     const [x,y]=coords[i],active=[choice.source,choice.target].includes(o.id);
     vis+=`<rect x="${x-64}" y="${y-23}" width="128" height="46" rx="${o.type==='Protein'?23:7}" stroke="${active?'#0a5753':'#99b3a9'}" stroke-width="1.8" fill="${active?'#0a5753':'#ebf1ec'}"/>`+
       labelSVG(x,y+5,o.name,active?'white':'#163f3b',15)+labelSVG(x,y+39,o.type,'#496363',13);
   });
   vis+=labelSVG(blood?255:326,blood?143:161,blood?'Chromosome 2 above · chromosome 11 below the protein':'MDM2 promotes p53 turnover','#a4421e',14.4);
   vis=SVG(562,277,blood?'GATA1 and TAL1 through BCL11A to gamma-globin repression':'p53 and MDM2 feedback and downstream p21 arm',vis)+
     '<p class="small">An arrow shows a forward step. A bar marks repression or loss. A dashed line marks occupancy. Select an edge for its evidence.</p>';
 } else if(ui.graphMode==='matrix'){
   vis=table(['From ↓ / to →',...nodes.map(o=>o.name)],nodes.map(o=>[o.name,...nodes.map(t=>{
     const e=edges.find(r=>r.source===o.id&&r.target===t.id);
     return e?`<button class="chip" data-key="${key}" data-val="${e.id}" aria-label="${e.id} · ${e.sign}" aria-pressed="${choice.id===e.id}">${signs[e.sign]}</button>`:'·';
   })]),'Signed directed adjacency matrix')+'<p class="small">Rows are sources. Columns are targets. A dot means this small diagram omits the link. A question mark means its sign is unspecified.</p>';
 } else {
   vis=table(['Link','Source','Relation','Target','Sign'],edges.map(e=>[`<button class="link" data-key="${key}" data-val="${e.id}">${e.id}</button>`,n(e.source).name,e.relation,n(e.target).name,e.sign]),'Circuit edges',edges.indexOf(choice));
 }
 return `<div class="workspace">${panel('One circuit, three views',tabs('graphMode',[['graph','Diagram'],['matrix','Matrix'],['list','Edge list']],'Circuit format')+vis)}
 ${panel('Inspect a link',`<div class="controls">${field(key,'Source → target',edges.map(e=>[e.id,e.id+' · '+n(e.source).name+' → '+n(e.target).name]))}</div>
 ${tag(choice.relation+' · '+choice.sign)}<p class="mt">${html(choice.claim)}</p><p class="small">${html(choice.observation)}</p>${refs(choice.refs)}
 ${details('About these nodes',`<p>${n(choice.source).detail}</p><p>${n(choice.target).detail}</p>`)}`)}</div>`;
}
function globinPage(part){
 const choices=[['circuit','Two loci'],['motif','Motif sites'],['footprint','Footprint'],['expression','Two readouts'],['stages','Maturation']];
 const mode=findKey(choices,part,'circuit');
 let body='';
 if(mode==='circuit')body=circuit('blood')+`<div class="pair mt">${info('A1 · Five samples',`The enhancer variant rs1427407 and the allelic binding measurement are on chromosome 2. Five primary erythroblast samples were informative for binding. GATA1 and TAL1 occupancy differed between alleles. ${cites([1])}`)}
 ${info('A1 · Three samples',`Expression was measured using the linked marker rs7569946 in three informative samples. The allele linked to lower HbF had 1.7 times as much BCL11A RNA. This is an allelic expression ratio. ${cites([1])}`,true)}</div>`;
 if(mode==='motif'){
   const m=byId(D.evidence,'motif'), inside=ui.motifs==='inside';
   const dots=Array.from({length:m.denominator},(_,i)=>`<rect x="${14+60*(i%7)}" y="${13+37*Math.floor(i/7)}" width="48" height="24" rx="5" fill="${i<m.value?'#087163':inside?'#f4f4ee':'#ccdcd5'}"/>`).join('');
   body=`<div class="pair">${panel('A2 · A motif is a possible site',tabs('motifs',[['all','All motifs'],['inside','Inside peaks']],'Motif display')+
    SVG(434,199,'12 of 35 sites overlap peaks. Cells are sorted counts, not genomic coordinates.',dots)+
    stats([[inside?m.value:m.denominator,inside?'inside peaks':'motif occurrences'],[pct(m.value,m.denominator),'inside peaks']])+
    '<p>Each rectangle counts one TGACCA occurrence. Teal sites fall within CUT&amp;RUN peaks. The display groups the sites by evidence, without assigning genomic positions.</p>'+refs([2]))}
    <div class="stack">${info('Follow the promoter','A recognition sequence indicates where a protein could bind. A regional peak adds evidence for nearby binding. A local footprint asks whether the exact motif is protected. HBG1 and HBG2 are separate promoters with closely related sequences. '+cites([2]))}
    ${quiz('motifs','What is the denominator of 34.3%?',['All expressed genes','Motif occurrences in this locus','Cells with BCL11A expression'],1,'The paper counts 12 sites inside peaks among 35 motif occurrences in its chosen locus.',[2])}</div></div>`;
 }
 if(mode==='footprint'){
   const rows=['WT','D3'].map(k=>byId(D.evidence,k));
   body=`<div class="pair">${panel('A3 · Inside the motif',`<p>The original study counted cuts in a defined γ-globin promoter window, positions −146 to −67. Compare the fraction inside the distal motif.</p>
   ${rows.map(e=>track(e.id==='WT'?'Wild type':'Clone D3',e.value/e.denominator/.12,pct(e.value,e.denominator,2),e.id==='WT'?inks[0]:inks[1])).join('')}
   <p class="small">Common scale from 0 to 12% of cuts in the window.</p>
   ${table(['Context','Inside motif','In window','Fraction'],rows.map(o=>[o.context,o.value,o.denominator,pct(o.value,o.denominator,2)]),'CUT&RUN cleavage counts')}
   <p>More cutting inside the motif indicates a loss of local protection in D3. A cut is a molecular event, not an independent biological replicate. ${cites([2])}</p>`)}
   <div class="stack">${info('Why the peak looks stronger','The regional signal appears stronger in clone D3 even as protection at the altered motif weakens. The authors discuss increased accessibility and changes in chromatin contacts as possible explanations. The local and regional observations concern different scales. '+cites([2]),true)}
   ${quiz('footprint','Which observation is closest to the proposed binding site?',['The fraction of cuts inside the precise motif','The whole regional peak height'],0,'A footprint uses the pattern within the motif. The surrounding peak integrates signal across a larger interval.',[2])}</div></div>`;
 }
 if(mode==='expression'){
   body=`<div class="pair">${[['hbf','Flow cytometry','Cells positive for fetal hemoglobin'],['hbg','RNA measurement','γ-globin share of β-like globin RNA']].map(([id,t,what],i)=>{
    const o=byId(D.evidence,id);
    return panel(t,tag('A4 · Clone D3')+stats([[o.value+'%',what]])+track('Fraction',o.value/100,o.value+'%',inks[i])+`<p>Denominator: ${o.population.toLowerCase()}. ${o.meaning} ${cites(o.refs)}</p>`);
   }).join('')}</div><div class="mt">${quiz('readouts','Can we subtract 77 from 97 to estimate a treatment effect?',['Yes, it is a 20-point improvement.','No, the underlying quantities differ.'],1,'One value counts positive cells, the other measures a pool of transcripts. These are measurements in one experimental clone.',[2])}</div>`;
 }
 if(mode==='stages'){
  const rows=D.erythroid.filter(x=>x.gene===ui.stageGene);
  body=`<div class="workspace">${panel('Adult erythroid maturation',field('stageGene','Gene',uniq(D.erythroid.map(r=>r.gene)))+
   lineChart(rows.map(r=>r.stage),[{label:ui.stageGene,values:rows.map(r=>r.logCPM),color:inks[0]}],-1,'Mean log₂(1 + CPM)')+
   '<p>For each RNA library divide counts by the library sum, multiply by one million and take log₂(1 + CPM). Average repeat libraries within each donor and stage, then average donors equally.</p>'+refs([3,4]))}
   ${panel('Who contributes?',table(['Stage','RNA profiles','Donors','Mean'],rows.map(r=>[r.stage,r.profiles,r.donors,fmt(r.logCPM,3)]),'Sorted cell populations')+
    `<p>The eight sorted stages represent adult maturation. These 28 paired RNA and accessibility profiles come from three donors, with two or three contributing to each stage. The study matches populations across assays. It cannot establish a fetal-to-adult effect. ${cites([3,4,5])}</p>`)}</div>`;
 }
 const next=choices[choices.findIndex(r=>r[0]===mode)+1];
 return caseHead('globin')+steps('case/globin',choices,mode)+body+`<div class="tools">${next?link('case/globin/'+next[0],'Next · '+next[1],'button'):link('case/p53','Next case · p53','button')}${link('lab/'+(mode==='motif'?'E01':mode==='stages'?'E05':'E02'),'Try an exercise')}${link('lesson/M05','How enhancers find targets')}</div>`;
}

function lineChart(xs,series,index,unit,axis,byHour=false){
 const max=Math.max(...series.flatMap(d=>d.values),.01)*1.07;
 const isTime=xs.every(Number.isFinite);
 const X=i=>56+449*(isTime?(xs[i]-xs[0])/(xs.at(-1)-xs[0]):i/(xs.length-1));
 const Y=y=>245-202*y/max;
 let art=labelSVG(12,18,unit,'#35565a',15,'start');
 for(let i=0;i<=4;i++){
  const v=max*i/4,y=Y(v);
  art+=`<path d="M56 ${y}H505" stroke="#d4ded6"/>`+labelSVG(46,y+5,fmt(v,max<24?1:0),'#466361',13,'end');
 }
 xs.forEach((x,i)=>{if(byHour?x%2===0:xs.length<10||i%2===0||i===xs.length-1)art+=labelSVG(X(i),268,x,'#35555a',13);});
 if(index>=0)art+=`<path d="M${X(index)} 38 V245" stroke="#9d542c" stroke-width="1.5" stroke-dasharray="3 4"/>`;
 series.forEach(s=>{
  const measured=s.values.flatMap((y,i)=>y==null?[]:[[i,y]]);
  art+=`<path d="${measured.map(([i,y],j)=>(j?'L':'M')+X(i)+' '+Y(y)).join(' ')}" stroke="${s.color}" stroke-width="2.5" fill="none"/>`+
   measured.map(([i,y])=>`<circle cx="${X(i)}" cy="${Y(y)}" fill="${s.color}" stroke="#fff" stroke-width="1.1" r="${index===i?6.5:4}"><title>${s.label} · ${xs[i]} · ${fmt(y,2)}</title></circle>`).join('');
 });
 return SVG(533,283,series.map(s=>s.label).join(' and ')+' · '+unit,art,'chart')+`<div class="legend">${series.map(s=>dot(s.color,s.label)).join('')}<span>${axis||(isTime?'Hours from exposure':'Sorted population')}</span></div>`;
}
function pulsePage(part){
 const modes=[['series','RNA response'],['binding','Binding and RNA'],['circuit','Feedback'],['decay','Decay model'],['logic','Logic gates']];
 const mode=findKey(modes,part,'series');
 let body;
 if(mode==='series'){
  const genes=uniq(D.p53.map(x=>x.gene)),series=[ui.viewGene,ui.viewGene2].map((gene,i)=>{
   const rows=D.p53.filter(r=>r.gene===gene);
   return {label:gene,values:rows.map(r=>r.mean),rows,color:inks[i]};
  });
  const times=series[0].rows.map(r=>r.hour),p=times.indexOf(+ui.time);
  body=`<div class="controls">${field('viewGene','First RNA',genes)}${field('viewGene2','Compare with',genes.filter(g=>g!==ui.viewGene))}${field('time','Hours',times)}</div>
  <div class="workspace">${panel('MCF7 · RNA after irradiation',lineChart(times,series,p,'Mean abundance · FPKM')+
   `<p class="small mt">Mean of two matched series from the public file, excluding p53 knockdown and Nutlin. Straight lines connect samples. No samples are plotted between 12 and 24 h. FPKM adjusts for transcript length and library size. ${cites([6,7])}</p>`)}
  <div class="stack">${panel('At '+ui.time+' hours',stats(series.map(s=>[fmt(s.values[p],2),s.label+' · FPKM']))+
  series.map(s=>`<p>${s.label} reaches its highest observed mean at ${times[s.values.indexOf(Math.max(...s.values))]} h. At the selected time it is ${fmt(s.values[p]/s.values[0],2)} times its own baseline.</p>`).join('')+refs([7]))}
  ${info('One cell or a population?','Each time point combines cells. Live imaging can show separate p53 pulses in individual cells. A population average may flatten peaks that occur at different times. TP53 RNA is not the protein input used by the published model. '+cites([6,8,17]),true)}</div></div>
  ${link('case/p53/binding','Compare binding with RNA at each hour')}
  ${details('Inspect both replicate series',table(['Hour',...series.flatMap(s=>[s.label+' 1',s.label+' 2',s.label+' mean'])],times.map((t,i)=>[t,...series.flatMap(s=>[s.rows[i].rep1,s.rows[i].rep2,fmt(s.rows[i].mean,3)])]),'RNA data in FPKM',p))}`;
 }else if(mode==='binding')body=matchedP53();
 else if(mode==='circuit')body=circuit('pulse')+`<div class="mt">${info('Loop sign','Two positive steps followed by a negative return yield negative feedback. Delay, gain and turnover matter. The sign alone cannot predict oscillations. '+cites([8,48,50]))}</div>`;
 else if(mode==='decay'){
  const k=+ui.periods;
  body=`<div class="pair">${panel('An input and a loss term',`<pre>dm/dt = kₚ u(t − τ) − k_d m</pre><p>Let m be transcript abundance, u a normalized protein input, τ the lag in hours, kₚ production per hour at unit input and k_d the first-order loss rate in inverse hours.</p>
   <p>The study used a one-hour lag. For CDKN1A the reported fit was R² = 0.92. That value describes agreement within the fitted series. The equation above explains the mechanism, without refitting those parameters. ${cites([6])}</p>`)}
   ${panel('Switch off production',`<p>If production falls to zero and the loss rate stays positive, each half-life leaves half the remaining RNA.</p>
   <div class="mt">${field('periods','Elapsed half-lives',[0,1,2,3,4,5])}</div>${stats([[fmt(100*2**-k,3).replace(/\.?0+$/,'')+'%','remaining fraction']])}
   ${track('Remaining',2**-k,'1 / '+(2**k))}<p>Half-life = ln(2) / k_d for continuous decay. This example is separate from the measured RNA series.</p>`)}</div>${lossStudy()}`;
 }else{
  const a=+ui.gateA,b=+ui.gateB,gate=ui.gate,logic=(i,j)=>gate==='and'?i*j:Math.max(i,j),values=[['1','On'],['0','Off']];
  body=`<div class="pair">${panel('Two inputs, one promoter',`<p>Choose a logic rule and two inputs for an idealized promoter. In a feed-forward circuit, one input can arrive through a slower intermediate.</p>${tabs('gate',[['and','AND'],['or','OR']],'Input logic')}
  <div class="controls">${field('gateA','Direct input',values)}${field('gateB','Delayed input',values)}</div>${info('Predicted output · '+(logic(a,b)?'on':'off'),gate==='and'?'Both inputs must be active. A delayed second input can postpone activation.':'One input suffices. A lingering second input can delay shutoff.')}${refs([48,49])}`)}
   ${panel('Truth table',table(['Direct','Delayed','Output'],[[0,0],[0,1],[1,0],[1,1]].map(([i,j])=>[i,j,logic(i,j)]),'Gate output',2*a+b)+'<p>The model ignores graded affinity, noise and kinetics. A real enhancer needs measurements to distinguish these possibilities.</p>')}</div>`;
 }
 return caseHead('p53')+steps('case/p53',modes,mode)+body+anchors('S04','E04');
}

function lossStudy(){
 const h=Number(ui.lossTime),hours=Array.from({length:13},(_,i)=>i);
 const series=D.decay.map((r,i)=>({label:r.gene,color:inks[i],values:hours.map(t=>100*(1-r.kd)**t)}));
 return `<div class="homeblock"><h2>Four fits, one common input</h2><p class="lead mt">What would remain if production stopped? Start each RNA at 100% and apply the published hourly loss term. These curves are calculated scenarios. ${cites([6,91])}</p></div>
 <div class="pair mt">${panel('Hourly model',`<div class="controls">${field('lossTime','Hours without new production',hours)}</div>${lineChart(hours,series,h,'RNA remaining · %','Hours without production')}
 ${table(['Gene','Remaining at '+h+' h','Half-time'],D.decay.map((r,i)=>[r.gene,fmt(series[i].values[h],2)+'%',fmt(Math.log(.5)/Math.log(1-r.kd),2)+' h']),'Zero-input calculations')}`)}
 ${panel('Use the right time step',`<pre>m(t) = (1 − k_d)m(t − 1)
     + kₚ u(t − 1)</pre>
 <p>The published calculation updates the amount once per hour. When the protein input u is zero, each step retains 1 − k_d. The interpolated half-time is ln(0.5) / ln(1 − k_d) hours for 0 &lt; k_d &lt; 1.</p>
 ${table(['Gene','kₚ','k_d','Fit R²'],D.decay.map(r=>[r.gene,fmt(r.kp,4),fmt(r.kd,5),fmt(r.r2,4)]),'Hafner supplementary parameters')}
 <p>kₚ multiplies the authors’ normalized protein input. Under zero input only k_d changes the fraction remaining. The same numeric k_d in a continuous formula gives a different curve. ${cites([6,91])}</p>`)}</div>`;
}


function matchedP53(){
 const peaks=D.binding.filter(r=>r.hour===0).sort((a,b)=>a.gene.localeCompare(b.gene)||a.row-b.row);
 const peak=peaks.find(r=>r.row===+ui.peak),gene=peak.gene;
 const chip=D.binding.filter(r=>r.row===peak.row),pulse=D.p53.filter(r=>r.gene===gene&&r.hour<=12);
 const sustained=D.sustained.filter(r=>r.gene===gene),fit=D.decay.find(r=>r.gene===gene);
 const times=uniq([...chip,...pulse,...sustained].map(r=>r.hour)).sort((a,b)=>a-b);
 const columns=[[chip,'chip','p53 ChIP',inks[0]],[chip,'control','Input control',inks[2]],
  [pulse,'mean','Pulsed condition',inks[0]],[sustained,'fpkm','Sustained condition',inks[1]]];
 const lines=columns.map(([rows,key,label,color])=>({label,color,values:times.map(t=>rows.find(r=>r.hour===t)?.[key]??null)}));
 const mark=times.indexOf(Number(ui.sampleTime));
 const shown=v=>v==null?'—':fmt(v,2);
 const choose=`<div class="controls">${field('peak','Peak by nearest gene',peaks.map(r=>[r.row,r.gene+' · row '+r.row]))}
 ${field('sampleTime','Hour from exposure',times)}</div>`;
 const chart=(start,unit)=>lineChart(times,lines.slice(start,start+2),mark,unit,'Hours from exposure',true);
 const tableRows=times.map((h,i)=>[`<button class="link" data-key="sampleTime" data-val="${h}">${h}</button>`,...lines.map(s=>shown(s.values[i]))]);
 const scale=tabs('p53Scale',[['population','Population'],['cell','Live single cells']],'Evidence scale');
 const summary=ui.p53Scale==='population'?
  `<p>Each point averages material from many cells. Cells can pulse at different times. A damped population average can hide repeated pulses in individual cells. The ChIP and RNA assays sampled separate material under the same pulsed condition. ${cites([6,7,8])}</p>`:
  `<p><b>Lahav et al., 2004.</b> Fluorescent p53 and MDM2 reporters revealed discrete pulses in single cells. Different cells produced different numbers of pulses. ${cites([8])}</p>
  <p><b>Hafner et al., 2020.</b> Live imaging showed that bursts of CDKN1A transcription tracked p53 pulses while p21 protein accumulated in steps. The two plots here still show population assays from the 2017 study. ${cites([17])}</p>`;
 return choose+`<div class="workspace"><div class="stack">
 ${panel('p53 binding · pulsed condition',chart(0,'Normalized reads')+
  `<p class="small mt">${peak.chrom} · ${fmt(peak.start)}–${fmt(peak.end)} · hg19 · ${gene}. The authors assigned this peak by proximity. ChIP measures enrichment of DNA associated with p53. Input is the background DNA control. These are normalized read counts before background subtraction. ${cites([6,92])}</p>`)}
 ${panel(gene+' RNA · two conditions',chart(2,'RNA abundance · FPKM')+
  `<p class="small mt">The pulsed series averages the two complete RNA replicates. The sustained series uses the authors’ reported values under irradiation with Nutlin. Each condition has its own baseline. Only the pulsed condition has a matching binding series here. ${cites([6,7,93])}</p>`)}
 </div><div class="stack">
 ${panel('At '+ui.sampleTime+' h',table(['Signal','Value','Unit'],lines.map((s,i)=>[s.label,shown(s.values[mark]),i<2?'Normalized reads':'FPKM']),'Selected time point')+
  `<p>The dashed marker is shared across plots. Dots mark observations. Connecting lines guide the eye. A dash indicates that this series has no observation here. The selected pulsed RNA replicates exclude extra single samples at 2.5 and 7.5 h. ${cites([7,92,93])}</p>`)}
 ${panel('How well did the model predict the second condition?',stats([[fmt(fit.r2,3),'R² · original fit'],[fmt(sustained[0].r2,3),'R² · new condition']])+
  `<p>The authors fitted production and loss under pulsed p53. They reused those parameters with a sustained protein input to predict RNA. The reported R² values describe different response series. Both RNA curves here show measurements. ${cites([6,91,93])}</p>`)}
 ${panel('What changes at single-cell resolution?',scale+summary)}
 ${info('Follow the readout','A ChIP peak, the protein signal that drives the model, mature RNA and p21 protein each report a different step. A nearby peak alone cannot prove regulation. '+cites([6,17]),true)}
 </div></div>
 ${details('Compare every sampled time',table(['Hour','p53 ChIP','Input','Pulsed RNA','Sustained RNA'],tableRows,'Normalized ChIP and input reads and RNA in FPKM',mark)+
  '<p>Choose an hour in the table to move the marker. Missing values stay blank in the exported data. These series stop at 12 h for comparison. The paired pulsed RNA data also contain a 24 h sample.</p>')}
 <div class="tools">${link('case/p53/decay','Inspect the fitted loss term','button')+link('case/p53/series','See both RNA replicates')}</div>`;
}
