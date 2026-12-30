// A single hash preserves a lab, its active comparison and its numerical controls.
function pick(key,list,initial=Object.keys(list)[0]) {
  const value=params.get(key);
  return Object.hasOwn(list,value)&&value!==null?value:initial;
}
function choices(key,title,list,initial) {
  const current=pick(key,list,initial);
  return `<fieldset class="switch"><legend>${esc(title)}</legend><div class="flow">${Object.entries(list).map(([v,label])=>`<button type="button" aria-pressed="${current===v}" data-key="${key}" data-val="${esc(v)}">${esc(label)}</button>`).join('')}</div></fieldset>`;
}
function selectOne(key,title,list,initial) {
  const current=pick(key,list,initial);
  return `<label class="select">${esc(title)}<select data-key="${key}">${Object.entries(list).map(([v,label])=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`;
}
const labPair=(figure,text)=>`<div class="labPair"><div>${figure}</div><div>${text}</div></div>`;
const labeled=(title,text)=>`<h3>${esc(title)}</h3><p>${esc(text)}</p>`;
const hint=t=>`<p class="hint">${esc(t)}</p>`;
const fmt=(v,places=2)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:places});
const pct=v=>fmt(v*100)+'%';
function bodyMap(site) {
  const sites={airway:[128,121,'Airway'],skin:[68,152,'Skin'],gut:[158,201,'Intestine'],blood:[204,161,'Blood']};
  const [x,y,label]=sites[site];
  return `<svg viewBox="0 0 346 326" class="bodyMap" role="img" aria-label="Schematic locations of skin, lung, intestine, lymph nodes and spleen. Selected site is ${label}.">
    ${path('M118 74Q95 48 110 21Q127 1 151 17Q167 36 148 73L189 85Q204 92 209 127L229 233Q237 254 219 258Q211 260 208 237L179 145L176 202Q198 234 180 309H148L133 242L116 309H84Q67 231 88 202L85 143L57 237Q53 263 41 256Q31 252 35 235L55 124Q59 93 78 83Z','#75aba2',1.5,'#e4efe6')}
    ${group(art('airway'),92,74,.81)}${group(art('gut'),94,155,.76)}${group(art('spleen'),152,141,.31)}
    ${group(erythrocyte,190,151,.26,25)}
    ${path('M130 90L98 108L79 115L129 163L111 194M150 194L129 163L157 124',wave,1.8)}
    ${[[98,108],[79,115],[129,163],[111,194],[157,124]].map(([cx,cy])=>circle(cx,cy,4.7,wave,pine,1)).join('')}
    ${path('M80 115L45 87H9M169 151L230 135H264',pine,1)}
    <g font-size="13.5" fill="${pine}"><text x="5" y="80">Node</text><text x="270" y="139">Spleen</text></g>
    ${circle(x,y,14,'none',rust,2.5)}${path(`M${x+14} ${y}L231 ${y+(site==='airway'?-25:27)}H261`,rust,1.4)}
    <text x="266" y="${y+(site==='airway'?-21:31)}" fill="${rust}" font-weight="600" font-size="14">${label}</text>
  </svg>`;
}
function geography(){
  const sites={airway:'Airway',skin:'Skin',gut:'Intestine',blood:'Blood'};
  const tracks={cell:'Dendritic cell',antigen:'Free antigen',antibody:'Antibody'};
  const site=pick('site',sites),track=pick('track',tracks),blood=site==='blood';
  const nodeName={airway:'a node draining the lung',skin:'a regional lymph node',gut:'a mesenteric lymph node',blood:'the spleen'}[site];
  const paths={
    cell:blood?['A resident presenter','Splenic dendritic cells can present material acquired from circulating blood. A migrating skin cell is unnecessary for this route.']:[
      'A cell carries information','A migratory dendritic cell collects material, enters a lymphatic vessel and reaches '+nodeName+'. There it can display peptides to T cells.'],
    antigen:blood?['Blood enters the spleen','Blood carries soluble antigen to the spleen. Local cells can capture the material, which can also be recognized by B cells.']:['A molecule travels independently','Some soluble antigen can arrive in '+nodeName+' with lymph, independently of a migrating dendritic cell. Which cells can reach it depends in part on its size and form.'],
    antibody:['The return trip',{airway:'Plasma cells near the mucosa can supply polymeric IgA. Epithelial transport releases secretory IgA at the airway surface.',gut:'Intestinal plasma cells can release IgA into tissue beneath the surface. Epithelial cells transport it into the lumen.',skin:'Circulating IgG can enter the tissue fluid, particularly as vascular permeability changes at an inflamed site.',blood:'Long-lived plasma cells, including cells in bone marrow, supply circulating antibody. Blood then distributes it to other sites.'}[site]]
  };
  const end=track==='antibody';
  return choices('site','Where is the encounter?',sites)+choices('track','What will you trace?',tracks)+
    labPair(bodyMap(site),tag('One possible route')+plate(end?['plasma','antibody',site]:[site,track==='cell'?'dendritic':'molecule',blood?'spleen':'node'])+labeled(...paths[track])+hint(end?'Plasma cell → antibody → site':sites[site]+' → '+(blood?'blood filtration':'lymphatic drainage')+' → '+nodeName));
}
function timeline(){
  const times={before:'Before',arrival:'Arrival',later:'Following days',after:'After control'},selected=pick('phase',times);
  const events=[
    ['First encounter','airway','The barrier and local sentinels are present. Assume no relevant pre-existing memory.','Mucus and epithelial defenses act. Infection can elicit interferons and activate other cells.','Selected lymphocytes expand. Some effectors arrive at the tissue while innate defenses continue.','Many effectors disappear. Some memory cells and plasma cells can persist as the lining recovers.'],
    ['Repeat encounter','memory','Some matching antibody and resident memory cells are already in position.','Antibody can intercept particles. Tissue memory can respond rapidly while innate sensing still occurs.','New output from activated memory cells can add to the earlier response. A shorter illness is possible.','The memory pool can change again. Exposure alone tells us little about the resulting level of protection.'],
    ['Passive antibody','antibody','Matching antibody was transferred from another source. Assume no matching memory cells in the recipient.','Transferred antibody may bind its target immediately. Effect depends on dose, site and match.','The transferred antibody cannot expand. A genuine infection could independently prime the recipient’s cells.','Without replenishment, borrowed antibody wanes. Transfer alone does not leave recipient memory clones.']
  ];
  const idx=Object.keys(times).indexOf(selected)+2;
  const mode={encounters:'Three histories',decay:'Worked antibody model'};
  let html=choices('mode','Compare',mode);
  if(pick('mode',mode)==='encounters')
    return html+choices('phase','Moment in the story',times)+`<div class="three">${events.map(row=>`<div>${icon(row[1])}${labeled(row[0],row[idx])}</div>`).join('')}</div>`;
  const rows=D.inputs.decay, days=Object.fromEntries(rows.map(r=>[r.day,'Day '+r.day]));
  const d=pick('day',days,'40'),r=rows.find(v=>v.day===d);
  const original=+r.initial_au * 2**(-d/r.half_life_days);
  const added=+d<+r.recall_day?0:+r.recall_au*2**(-(d-r.recall_day)/r.half_life_days);
  return html+tag('Simulated signal · Arbitrary units')+choices('day','Choose a day',days,'40')+bars([['Original amount',original],['Recall contribution',added],['Combined signal',original+added]],80)+hint(D.exercises[4].method+' '+D.exercises[4].limit);
}
function compareCells(){
  const list=Object.fromEntries(D.cells.map(c=>[c.icon,c.name]));
  const a=pick('first',list,'nk'), b=pick('second',list,'tcell');
  return `<div class="twocol">${selectOne('first','First cell',list,'nk')}${selectOne('second','Compare with',list,'tcell')}</div>`+
    (a===b?hint('You chose the same cell twice. Select another partner to compare functions.'):'')+
    `<div class="twocol profiles">${[a,b].map(k=>`<article>${cellDetails(D.cells.find(c=>c.icon===k))}${link('cell/'+k,'Follow this cell')}</article>`).join('')}</div>`;
}
function complementLab(){
  const routes={classical:'Classical',lectin:'Lectin',alternative:'Alternative'};
  const triggers={classical:['antibody','Clusters of suitable bound antibodies can recruit the C1 complex. Some other recognition molecules can also start this route.'],lectin:['microbe','Lectins can bind repeating carbohydrate patterns and recruit associated enzymes.'],alternative:['molecule','Low-level C3 turnover can seed activation. Surfaces with limited control allow amplification of deposited C3b.']};
  const outcomes={coat:'Tag a surface',signal:'Recruit cells',terminal:'Affect a membrane'};
  const effects={coat:['macrophage','C3b and its processed forms coat a surface. Complement receptors help phagocytes recognize and take up tagged material.'],signal:['neutrophil','Cleavage releases C3a. Later C5 cleavage also generates C5a, a powerful signal that can help recruit neutrophils.'],terminal:['complement','C5 cleavage can supply C5b. Assembly with C6 through C9 can form pores in susceptible membranes. Host regulators including CD59 limit assembly.']};
  const r=pick('entry',routes),t=pick('effect',outcomes);
  return choices('entry','Entry route',routes)+choices('effect','Follow an outcome',outcomes)+
    sequence([[triggers[r][0],routes[r],triggers[r][1]],['molecule','C3 cleavage',(r==='alternative'?'C3bBb':'The classical and lectin C3 convertase')+' splits C3 into C3a and C3b. Additional C3b can amplify the cascade or support formation of C5 convertases.'],[effects[t][0],outcomes[t],effects[t][1]]]);
}
function sequence(rows){
  return `<div class="sequence">${rows.map(([key,title,text],i)=>`<div>${icon(key)}${tag(pad(i+1))}${labeled(title,text)}</div>`).join('')}</div>`;
}
const chainColors=['#1c706c','#3d6e99','#ba532e','#94703c','#744b82'];
function structure(){
  const options={'1FDL':'Antibody fragment · 1FDL','1AO7':'T cell receptor · 1AO7'};
  const code=pick('model',options), m=D.structures.find(v=>v.code===code);
  const angle=Math.round(Math.max(-180,Math.min(180,Number(params.get('angle'))||0)));
  const focus={all:'Whole complex',...Object.fromEntries(m.chains.map(c=>[c.key,c.key+' · '+c.label]))};
  const selected=pick('chain',focus);
  const notes=code==='1FDL'?['An antibody grips a protein','Two chains make up the mouse antibody fragment. Follow the heavy and light chains to the end where their variable regions contact hen egg-white lysozyme. The rest of the antibody, including its Fc region, is outside this construct.']:['A peptide sits between partners','The alpha and beta chains of the human T cell receptor meet a short viral Tax peptide displayed by human HLA-A2. The receptor recognizes the combined surface. Only extracellular fragments are shown. The receptor alpha chain is particularly incomplete.'];
  return choices('model','Recognition partners',options)+labPair(
    `<canvas id="trace" width="880" height="680" data-code="${code}" data-chain="${selected}" role="img" aria-label="Observed alpha-carbon traces of ${options[code]}. Chain identities and coordinate coverage are in the table below."></canvas>
    <label class="turn">Rotate <input aria-label="Rotation in degrees" type="range" min="-180" max="180" step="1" id="angle" value="${angle}"><output id="degrees" for="angle">${angle}°</output></label>`,
    labeled(...notes)+selectOne('chain','Highlight a chain',focus)+`<div class="legend">${m.chains.map((c,i)=>`<span><i style="background:${chainColors[i]}"></i>${c.key} · ${esc(c.label)}</span>`).join('')}</div>`)+
    table(['Chain','Observed ranges','Cα positions','Unresolved residues'],m.chains.map(c=>[c.key+' · '+c.label,c.segments.map(s=>s.first+'–'+s.last).join(', '),c.count,c.missing.length]),'PDB '+code+' · X-ray diffraction · '+m.resolution.toFixed(2)+' Å')+
    hint('Ranges use the deposited author numbering and can include insertion codes or numbering jumps. Unresolved counts come from the deposition’s missing-residue list. The viewer breaks the backbone wherever the gap exceeds 4.5 Å. Colors identify chains. Depth shading is illustrative.');
}
function drawTrace(){
  const surface=$('#trace');
  if(!surface)return;
  const model=D.structures.find(v=>v.code===surface.dataset.code);
  const ctx=surface.getContext('2d'), selected=surface.dataset.chain;
  const deg=Number($('#angle').value), a=deg*Math.PI/180;
  $('#degrees').value=deg+'°';
  const coords=model.chains.flatMap(c=>c.segments.flatMap(s=>s.points));
  const center=[0,1,2].map(i=>coords.reduce((acc,v)=>acc+v[i],0)/coords.length);
  const radius=Math.max(...coords.map(pt=>Math.hypot(...pt.map((v,i)=>v-center[i]))));
  const scale=324/radius;
  const project=pt=>{
    const [x,y,z]=pt.map((v,i)=>v-center[i]);
    const p=x*Math.cos(a)+z*Math.sin(a),q=z*Math.cos(a)-x*Math.sin(a);
    return [440+p*scale,340-(.866*y+.5*q)*scale,(.866*q-.5*y)/radius];
  };
  const links=[];
  model.chains.forEach((c,i)=>c.segments.forEach(seg=>{
    let prev;
    for(const raw of seg.points){
      const pt=project(raw);
      if(prev)links.push({a:prev,b:pt,z:(pt[2]+prev[2])/2,key:c.key,color:chainColors[i]});
      prev=pt;
    }
  }));
  ctx.clearRect(0,0,880,680);ctx.lineCap='round';
  for(const edge of links.sort((a,b)=>a.z-b.z)){
    ctx.globalAlpha=(selected==='all'||selected===edge.key)?1:.13;
    ctx.beginPath();ctx.moveTo(edge.a[0],edge.a[1]);ctx.lineTo(edge.b[0],edge.b[1]);
    const width=(selected===edge.key?14:9)+2*edge.z;
    ctx.strokeStyle='#19383c';ctx.lineWidth=width+2;ctx.stroke();
    ctx.strokeStyle=edge.color;ctx.lineWidth=width;ctx.stroke();
    ctx.strokeStyle=`rgba(255,255,255,${.18+.13*edge.z})`;ctx.lineWidth=width*.42;ctx.stroke();
  }
  ctx.globalAlpha=1;
}
function nodeMeeting(){
  const display={match:'Matching peptide–MHC II',other:'Different peptide'};
  const help={on:'Available',off:'Absent'};
  const destination={b:'B cell in a follicle',m:'Macrophage in tissue'};
  const match=pick('display',display)==='match', supported=pick('help',help)==='on', follicle=pick('partner',destination)==='b', active=match&&supported;
  return choices('display','Recognition by this CD4 T cell',display)+choices('help','Co-stimulation on the dendritic cell',help)+choices('partner','Potential partner after priming',destination)+
    sequence([['dendritic','Present',match?'The T cell receptor can recognize the displayed complex.':'The presented peptide does not fit this receptor in our example.'],['helper',active?'A possible start':'A missing signal',!match?'Co-stimulation cannot replace specific recognition. Another T cell might recognize this display.':supported?'Recognition and co-stimulation support priming. Cytokines, contact and tissue context influence the response that follows.':'Recognition without adequate co-stimulation may lead to poor activation or unresponsiveness.'],[follicle?'bcell':'macrophage',active?'A possible partnership':'Still uncertain',!active?'There is no basis here to assume this new T cell can help the partner. Other immune responses can still occur.':follicle?'A follicular helper descendant can provide CD40 ligand and cytokines when a B cell presents a linked peptide. This can support selection and class switching.':'In the appropriate setting a type 1 helper descendant can release interferon gamma and promote antimicrobial activity in a macrophage.']]);
}
function classes(){
  const types={g:'IgG',a:'IgA',e:'IgE'};
  const info={g:['blood','In circulation','Many human IgG antibodies can engage Fc receptors on phagocytes. Some subclasses efficiently recruit complement when arranged on a surface.'],a:['epithelial','At a mucosal barrier','Polymeric IgA can move across epithelium and enter secretions. There it can help keep a bound target away from the lining.'],e:['mast','On a tissue sentinel','IgE can bind tightly to a mast cell. An allergen that bridges adjacent bound molecules can prompt mediator release.']};
  const modes={class:'Hold the binding region fixed',affinity:'Compare different binding regions'};
  const key=pick('isotype',types),step=pick('change',modes), [artKey,where,action]=info[key];
  const change=step==='affinity';
  const drawing=(arm,leg)=>path('M50 85V49L23 19M50 49L77 19',leg,10)+path('M20 16L34 32M80 16L66 32',arm,12)+circle(15,10,7,gold,rust,1.5)+circle(85,10,7,gold,rust,1.5);
  const constant={g:deep,a:pine,e:'#804b86'}[key];
  return choices('change','Compare two mechanisms',modes)+choices('isotype',change?'Both molecules have this class':'Class of the second molecule',types)+labPair(
    `<svg viewBox="0 0 245 115" class="pairs" role="img" aria-label="${change?'Same class with different binding regions':'Same binding tips with a selected constant region'}">${group(drawing(rust,change?constant:'#94703c'),9,10)}${group(drawing(change?wave:rust,constant),139,10)}</svg>`+hint(change?'Binding tips differ. Constant region stays fixed.':'Same binding tips. The reference at left is a simplified IgM unit. The second is '+types[key]+'.'),
    labeled(change?'Affinity maturation':'Class switching',change?'Mutation and selection can change the strength of binding. A change in the tips need not improve binding. The class alone cannot tell us the affinity.':'A B cell can retain the variable region while changing the heavy-chain constant region. Partners and locations can change as a result.')+
    `<div class="withIcon">${icon(artKey)}${labeled(where,action)}</div>`)+hint('A single Y represents a binding unit. The diagram omits additional subunits and transport components of secreted IgM and IgA.');
}
function wound(){
  const settings={clean:'Sterile injury',microbe:'Local infection'}, times={early:'First signals',arrival:'Recruited cells',repair:'Repair'};
  const infection=pick('wound',settings)==='microbe',when=pick('step',times);
  const a={early:['injury','Local damage','Disrupted cells release signals sensed by neighboring cells. Blood vessels change their permeability.', 'Microbial patterns can also activate tissue sentinels and complement.'],arrival:['neutrophil','Arrival from blood','Recruited neutrophils and monocytes enter the injured region. Cells remove debris.', 'Tagged microbes can be engulfed. A persistent stimulus may prolong recruitment.'],repair:['macrophage','Recovery','Macrophages take up dying cells and help move the tissue toward repair. Epithelial cells restore the surface.', 'If microbes persist, clearance and injury can continue as repair begins.']}[when];
  return choices('wound','What happened?',settings)+choices('step','Stage',times)+
    labPair(plate([infection?'microbe':'injury',a[0],when==='repair'?'skin':'tissue']),labeled(a[1],a[2]+' '+(infection?a[3]:'These processes can occur without a living microbe.')));
}
function allergy(){
  const states={well:'Walker A',sens:'Walker B',sym:'Walker C',gut:'A meal'};
  const key=pick('story',states);
  const rows={well:['Pollen','No specific IgE detected','No symptoms reported','Many exposures are uneventful. This observation alone cannot tell us how the response was limited.'],sens:['Pollen','Specific IgE detected','No symptoms reported','The result supports sensitization. It does not establish illness during exposure.'],sym:['Pollen','Specific IgE detected','Itching and sneezing with exposure','A pattern compatible with IgE-mediated allergy. Bridging IgE on mast cells can release histamine. Other causes of symptoms still require consideration.'],gut:['Food proteins','No test supplied','No symptoms reported','Barrier functions, secretory IgA and regulatory cells can coexist with antigen sampling. Absence of symptoms alone does not prove a particular mechanism.']}[key];
  const reveal={history:'Exposure alone',test:'Add IgE result',all:'Add symptoms'};
  const level=pick('reveal',reveal,'history'),count=Object.keys(reveal).indexOf(level)+1;
  return choices('story','Situation',states)+choices('reveal','Available evidence',reveal,'history')+
    labPair(key==='gut'?plate(['gut','epithelial','treg']):key==='well'||count<2?plate(['pollen','epithelial','airway']):airwayScene(3),
      table(['Observation','Reported'],['Exposure','IgE','Symptoms'].slice(0,count).map((t,i)=>[t,rows[i]]))+
      labeled('Interpretation',count===3?rows[3]:count===1?'Exposure alone does not tell us about sensitization or symptoms.':key==='gut'?'There is no assay result here.':rows[1]+'. The history of symptoms is still hidden.'));
}
function bars(rows,max,suffix=''){
  return `<div class="bars">${rows.map(([name,value])=>`<div><span>${esc(name)}</span><strong>${value===null?'Unmeasured':fmt(value)+suffix}</strong><div class="track"><i style="width:${value===null?0:100*value/max}%"></i></div></div>`).join('')}</div>`;
}
const rowVal=(study,id)=>study.rows.find(r=>r.id===id).value;
function published(labId){
  const studies=D.studies.filter(s=>s.lab===labId), opts=Object.fromEntries(studies.map(s=>[s.id,s.title]));
  const s=studies.find(s=>s.id===pick('study',opts)),v=id=>rowVal(s,id);
  let h=studies.length>1?selectOne('study','Study population',opts):'';
  h+=tag('Published human data');
  if(labId===10){
    const sites={blood:'Blood',lung:'Lung',node:'Lymph node'},k=pick('sample',sites);
    const people=v('hca-'+k+'-donors'), specimens=v('hca-'+k+'-specimens');
    h+=choices('sample','Tissue in the archive',sites)+
      labPair(bars([['Donors contributing',people],['Specimens',specimens]],21),labeled(sites[k],`The archive includes ${specimens} specimens from ${people} of the ${v('tissue-donors')} donors here. ${specimens>people?'At least one donor contributed multiple specimens.':'These counts describe specimens before cell-level filtering.'} A person can also contribute to other sites.`));
  }else if(labId===11){
    const types={rna:'RNA',atac:'Chromatin accessibility'},key=pick('assay',types);
    const data=s.rows.filter(r=>r.id.startsWith('age-'+key+'-')).map(r=>[r.label.split(' · ').at(-1),r.value]);
    h+=choices('assay','Published assay',types)+labPair(bars(data,40),labeled(v('age-'+key)+' people', key==='rna'?'The seven groups use different people across age ranges. The study compares blood cells at different ages.':'This measurement was made in a smaller subset with four reported age groups. These categories do not line up one to one with the RNA groups.')+hint('Bar lengths show people. The study notes explain an inconsistency in the source counts.'));
  }else if(s.id==='vaccine'){
    const types={flu:'Inactivated influenza',yf:'Yellow fever'},k=pick('product',types);
    h+=choices('product','Published comparison',types)+labPair(bars([['Initial group',v('vaccine-'+k)],['Day 1 B cell estimate (RNA)',v('vaccine-'+k+'-rna')],['Paired antibody results',v('vaccine-'+k+'-antibody')]],v('vaccine-'+k)),
      labeled(types[k]+' participants','The B cell bar counts people with an RNA-based estimate relative to baseline. Each measure uses its own subset. The totals alone do not tell us which individuals contributed to every measurement. An antibody response is not a count of prevented illnesses.'));
  }else{
    const opts={tiv:'Inactivated',laiv:'Live attenuated'},k=pick('arm',opts);
    const n=v('resource-'+k+'-pairs'),res=v('resource-'+k+'-response');
    h+=choices('arm','SDY269 study arm',opts)+labPair(bars([['Paired plasma results',n],['Met response definition',res]],n),labeled(opts[k]+' influenza vaccine',`In this study arm, ${res} of ${n} paired results met the study’s antibody response definition. No clinical comparison follows from these numbers.`));
  }
  return h+studyBlock(s);
}
function tissues(){
  const sites={Blood:'Blood',Lung:'Lung','Lymph node':'Lymph node'}, types={b_cells:'B cells',t_cells:'T cells'};
  const site=pick('tissue',sites),key=pick('type',types);
  const selected=D.inputs.tissue.filter(x=>x.tissue===site), measured=selected.filter(x=>x.status==='measured');
  const people=new Map();
  let num=0,total=0;
  for(const r of measured){
    const p=people.get(r.donor)||[0,0];
    p[0]+=Number(r[key]);p[1]+=Number(r.total);people.set(r.donor,p);
    num+=Number(r[key]);total+=Number(r.total);
  }
  const donors=Array.from(people.entries());
  const perDonor=donors.reduce((sum,[,a])=>sum+a[0]/a[1],0)/donors.length;
  return choices('tissue','Tissue',sites)+choices('type','Cell class',types)+
    labPair(bars([['Pooled cells',100*num/total],['Mean across donors',100*perDonor]],100,'%'),
      labeled(`${donors.length} donors · ${measured.length} measured samples`,`${num} of ${total} captured cells are ${types[key]}. Pooling gives ${pct(num/total)}. Combining samples within each donor, then averaging the donor fractions, gives ${pct(perDonor)}.`)+hint(donors.map(([d,a])=>d+' = '+a[0]+'/'+a[1]+' ('+pct(a[0]/a[1])+')').join(' · ')))+
    table(['Donor','Sample','Status',types[key],'Immune cells'],selected.map(r=>[r.donor,r.sample||'—',r.status,r[key]||'—',r.total||'—']),'Simulated · counts by donor and specimen')+
    hint('A dash indicates an unavailable count. A measured zero contributes to the denominator. Try Lung to see repeated samples from the same donor.');
}
function ages(){
  const modes={age:'Assay coverage',count:'Blood count arithmetic'};
  const keys={Children:'Children','Younger adults':'Younger adults','Older adults':'Older adults'};
  let h=choices('mode','Simulation',modes);
  if(pick('mode',modes)==='count'){
    const data=D.inputs.counts;
    return h+table(['Sample','Lymphocytes per µL','B cell share','B cells per µL'],data.map(x=>[x.sample,x.lymphocytes_per_ul,x.b_percent+'%',fmt(x.lymphocytes_per_ul*x.b_percent/100)]),'Fictional blood measurements')+
      summary('Interpretation',D.exercises[0].result+' '+D.exercises[0].limit);
  }
  const g=pick('group',keys), rows=D.inputs.age.filter(r=>r.group===g);
  const a=rows.find(r=>r.assay==='PBMC RNA'),b=rows.find(r=>r.assay==='Whole blood');
  return h+choices('group','Age group',keys)+table(['Assay','Measured / eligible','Readout'],rows.map(r=>[r.assay,r.measured+' / '+r.eligible,r.total? r.b_cells+'/'+r.total+' recovered cells are B cells':r.absolute_per_ul?r.absolute_per_ul+' B cells/µL (mean)':'Unmeasured']),'Simulated · two independent readouts')+
    labeled('Different units',`In this group, ${pct(a.b_cells/a.total)} of recovered peripheral blood mononuclear cells are B cells. ${b.absolute_per_ul?'Whole blood gives an average of '+b.absolute_per_ul+' B cells per microliter.':'No whole blood measurements were available. It would be wrong to record a mean of zero.'} The two assays need not cover the same people.`)+
    hint('Compare children and younger adults. The recovered fractions match even though the concentrations differ.');
}
function vaccineData(){
  const keys={pair:'Two sera',rna:'Two sera and RNA',risk:'Separate clinical trial'};
  const k=pick('visits',keys);
  let h=choices('visits','Required visits or endpoint',keys);
  if(k==='risk'){
    const risk=D.inputs.risk, byArm=arm=>{const r=risk.find(r=>r.arm===arm);return r.events/r.people;};
    const r0=byArm('Control'),r1=byArm('Vaccine');
    return h+table(['Arm','People with an event','Followed','Risk'],risk.map(r=>[r.arm,r.events,r.people,pct(r.events/r.people)]),'Separate fictional trial · symptomatic infection by six months')+
      labeled('Two descriptions of one difference',`Absolute reduction = ${pct(r0)} − ${pct(r1)} = ${fmt(100*(r0-r1))} percentage points. Relative reduction = ${fmt(100*(r0-r1))} ÷ ${fmt(100*r0)} = ${pct((r0-r1)/r0)}.`)+hint(D.exercises[5].limit);
  }
  const records=D.inputs.vaccine, eligible=r=>r.baseline_au!==''&&r.day28_au!==''&&(k==='pair'||r.day1_rna_log2!=='');
  const pairs=records.filter(eligible), avg=pairs.reduce((sum,r)=>sum+(r.day28_au-r.baseline_au),0)/pairs.length;
  return h+table(['Person','Day 0 AU','Day 1 RNA log₂ change','Day 28 AU','Included'],records.map(r=>[r.participant,r.baseline_au||'—',r.day1_rna_log2||'—',r.day28_au||'—',eligible(r)?'Yes':'No']),'Simulated · binding antibody in arbitrary units (AU) and RNA change')+
    labeled(`${pairs.length} of ${records.length} people contribute`,`${pairs.map(r=>r.participant).join(', ')} have the measurements required. Mean within-person antibody change from day 0 to day 28 is ${avg>0?'+':''}${fmt(avg)} AU. A measured RNA change of zero is valid. A dash marks missing data.`);
}
const explorations=[geography,timeline,compareCells,complementLab,structure,nodeMeeting,classes,wound,allergy,tissues,ages,vaccineData];
function labView(l) {
  const modes={paper:'Published evidence',practice:'Simulated data'};
  const paper=l.id>=10&&pick('dataset',modes)==='paper';
  const prev=lab(l.id-1),next=lab(l.id+1);
  const exercises=D.exercises.filter(e=>e.lab===l.id);
  const lessonRefs=[...new Set([...l.refs,...l.chapters.flatMap(n=>chapter(n).sections.flatMap(s=>s.refs).slice(0,1))])];
  return head(l.id>=10?'Study data':'Interactive model',l.title,l.description,back('labs','Labs'))+
    `<div id="labBody"><div class="workbench">
    <div class="tools"><p>${esc(l.instruction)}</p><div class="flow"><button data-reset>Reset</button><button data-copy>Copy link</button></div></div>
    ${l.id>=10?choices('dataset','Data source',modes):''}
    ${paper?published(l.id):(l.id>=10?tag('Simulated data · Fictional observations'):'')+explorations[l.id-1]()}
    </div></div>
    <div class="twocol labSummary">${summary('Interpretation',l.interpretation)}${summary('Limits',l.limit,'warm')}</div>
    <div class="sourceLine">Evidence ${refs(lessonRefs)}</div>
    ${exercises.length?`<section class="band">${tag('Simulated analyses   /   Compare code')}${exercises.map(x=>details(x.title,`<p>${esc(x.description)}</p><p>${esc(x.method)}</p><p>${esc(x.result)}</p><p>${esc(x.limit)}</p><example-code exercise="${x.id}">${download('Immune-System-examples.zip','Download code and inputs')}</example-code><div class="flow">${download(x.input,'Input CSV')}${link('library','Programs and results')}</div>`)).join('')}</section>`:''}
    <section class="band">${tag('Related chapters')}${reading(l.chapters)}</section>
    ${pager(prev?['labs/'+prev.slug,prev.title]:['labs','All labs'],next?['labs/'+next.slug,next.title]:['library','Library'])}`;
}
