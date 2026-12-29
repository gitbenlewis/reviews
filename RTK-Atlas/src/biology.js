function renderBiologyLab(root,id,params,helpers){
  'use strict';
  const {D,cite,esc,link,opts,select,replace}=helpers;

  const site=key=>D.tissues.find(row=>row.id==='b-site-'+key);
  const experiment=key=>D.experiments.find(row=>row.id==='b-exp-'+key);
  const field=(key,label,items)=>({key,label,items});
  const sources=refs=>`<div class="bio-refs">Sources ${cite(refs)}</div>`;
  const note=(label,body)=>`<div class="bio-note"><strong>${esc(label)}</strong> ${esc(body)}</div>`;
  const label=(text,boundary=false)=>`<div class="bio-label${boundary?' bio-boundary':''}">${esc(text)}</div>`;
  const panel=(art,body)=>`<div class="bio-panel"><div class="bio-figure">${art}</div><div class="bio-reading">${body}</div></div>`;
  const diagram=(height,body)=>`<svg viewBox="0 0 320 ${height}" width="320" aria-hidden="true" focusable="false">${body}</svg>`;
  const dots=(coords,r=3)=>coords.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const legend=(left,right)=>`<div class="bio-legend"><span>${esc(left)}</span><span>${esc(right)}</span></div>`;

  // The two controls stay mounted so the reader can operate either without losing focus.
  function run(fields,draw){
    let invalid=params.length>fields.length;
    const controls=fields.map(({key,label,items},i)=>{
      const value=items.find(([v])=>v===params[i]);
      if(params[i]!==undefined&&!value)invalid=true;
      return select('bio-'+key,label,opts(items,a=>a[0],a=>a[1],(value||items[0])[0]));
    });
    root.innerHTML=`<div class="bio-controls">${controls.join('')}</div>
      <p class="bio-invalid"${invalid?'':' hidden'}>The link contains an unknown choice. Check the selections above before using this result.</p>
      <div class="bio-stage"></div><p class="bio-announce" role="status"></p>`;
    const inputs=Array.from(root.querySelectorAll('.bio-controls select'));
    const stage=root.querySelector('.bio-stage');
    function update(changed){
      const values=inputs.map(el=>el.value);
      const {html,message,match}=draw(...values);
      stage.innerHTML=html;
      root.dataset.state=values.join('/');
      if(match===undefined)delete root.dataset.match;
      else root.dataset.match=String(match);
      if(changed){
        root.querySelector('.bio-invalid').hidden=true;
        root.querySelector('.bio-announce').textContent=message;
        replace('lab/'+id+'/'+root.dataset.state);
      }
    }
    inputs.forEach(el=>{el.onchange=()=>update(true);});
    update(false);
  }

  if(id==='A1'){
    const settings=[
      ['mast','Dermal fibroblast','Immature mast cell'],
      ['marrow','Marrow vessel cells','Blood stem cell'],
      ['gut','Gut wall cells','Cell of Cajal'],
      ['pigment','Skin keratinocyte','Melanocyte'],
      ['germ','Sertoli cell','Spermatogonia']
    ];
    run([field('sender','Source of stem cell factor',settings),
      field('receiver','Cell displaying KIT',settings.map(([id,,name])=>[id,name]))],(from,to)=>{
      const a=site(from),b=site(to),match=from===to;
      const sender={
        mast:'M6 110 Q61 57 102 64 L126 48 Q101 95 126 142 Q62 104 6 110Z',
        marrow:'M2 29 Q75 90 116 38 Q141 88 116 142 Q67 97 2 157Z',
        gut:'M3 101 Q58 90 12 27 Q66 71 112 38 Q148 102 104 131 Q68 128 25 154 Q63 110 3 101Z',
        pigment:'M9 48 L75 18 L121 43 L121 137 L63 165 L9 121Z',
        germ:'M14 168 Q33 112 10 33 Q53 76 62 13 Q72 85 105 26 Q138 81 119 128 Q56 103 14 168Z'
      }[from];
      const receiver={
        mast:'M202 56 Q241 10 288 41 Q326 69 301 128 Q276 166 227 146 Q171 122 202 56Z',
        marrow:'M193 90 A58 58 0 1 1 309 90 A58 58 0 1 1 193 90Z',
        gut:'M198 72 Q224 47 211 9 L243 55 Q285 53 310 18 L288 72 L319 88 L270 101 L296 165 L236 120 L209 169 L212 113 Q179 94 198 72Z',
        pigment:'M201 68 L188 14 L230 58 L300 12 L266 63 L317 91 L268 103 L304 164 L235 117 L199 165 L213 118 Q183 96 201 68Z',
        germ:'M198 60 Q231 17 282 44 Q320 72 297 116 Q265 160 211 132 Q180 110 198 60Z'
      }[to];
      const art=label(match?a.tissue:'Pair outside the evidence',!match)+diagram(178,`
        <path d="${sender}" fill="#b7e0d8" stroke="#006862" stroke-width="2"/>
        <ellipse cx="79" cy="90" rx="20" ry="13" fill="#408e87"/>
        <path d="${receiver}" fill="#d6e4f6" stroke="#3157a0" stroke-width="2"/>
        <ellipse cx="249" cy="88" rx="27" ry="26" fill="#8fadd8"/>
        <g fill="#3157a0">${to==='mast'?dots([[218,72],[231,55],[270,53],[292,81],[287,104],[253,130],[231,120],[210,99]],4):''}</g>
        <g stroke="#173c58" stroke-linecap="round" stroke-width="4" fill="none"><path d="M209 81H183L174 74 M209 99H183L174 106"/></g>
        <g fill="#3157a0"><rect x="201" y="76" width="14" height="11" rx="4"/><rect x="201" y="93" width="14" height="11" rx="4"/></g>
        ${match?`<path d="M119 90H161" stroke="#a93e26" stroke-dasharray="3 4" stroke-width="2"/>
          <g fill="#a93e26">${dots([[167,83],[167,97]],8)}</g>`:
          `<path d="M121 90H138 M158 90H171" stroke="#a93e26" stroke-width="2" stroke-dasharray="3 3"/><text x="148" y="98" font-size="25" text-anchor="middle" fill="#a93e26">?</text>`}
        <g font-size="15" font-weight="600" text-anchor="middle"><text x="150" y="54" fill="#a93e26">SCF</text><text x="177" y="134" fill="#3157a0">KIT</text></g>`)+
        legend(a.sender,b.receiver)+`<p class="bio-caption">${match?esc(a.signal)+'. ':''}Cell shapes and distances are illustrative.</p>`;
      const title=match?a.readout:'No evidence for this pairing here';
      const body=`<h3>${esc(title)}</h3>`+(match?
        `<p>${esc(a.interpretation)}</p>${note('Limit',a.limitation)}${sources(a.refs)}`:
        `<p>The selected source was studied in one setting (${esc(a.tissue.toLowerCase())}). The receiving cell comes from a different setting.</p>
        ${note('Try the documented source for this receiver',b.sender+' · '+b.tissue+'.')}
        <p class="bio-caption">The sources describe the two settings separately. A missing comparison does not establish that communication is impossible.</p>${sources([...a.refs,...b.refs])}`);
      return {html:panel(art,body),match,message:match?a.tissue+'. '+title:title+'. '+b.sender+' supplies the signal in the selected receiver’s example.'};
    });
    return;
  }

  if(id==='A2'){
    const routes=[
      ['glucose','blood','Insulin in blood','The endocrine example depends on insulin reaching a responsive cell from the circulation.'],
      ['mast','surface','Membrane SCF','The mast-cell study examined SCF displayed by a nearby fibroblast. A soluble signal alone omits the contact.'],
      ['boundary','ephrin','Cell-bound ephrin','The neuronal example requires ephrin on an adjacent membrane and a separate cell bearing the Eph receptor.'],
      ['matrix','collagen','Collagen matrix','The DDR1 comparison requires collagen in its triple-helical form. A supply of separate chains would change that recognition surface.'],
      ['ret','partner','GDNF with GFRα1','RET contacts both GDNF and the presenting protein GFRα1 in this complex. Removing the partner loses part of the interface.'],
      ['duct','duct','NELL2 in duct fluid','The NELL2 source and the ROS1 target in the mouse are connected by the fluid inside a reproductive duct.']
    ];
    const targets={glucose:'Fat cell',mast:'Mast cell',boundary:'Neuron',matrix:'Matrix contact',ret:'Developing gut',duct:'Epididymis'};
    const deliveries=[...routes.map(([,key,name])=>[key,name]),['alone','GDNF alone']];
    const inputs={
      blood:`<path d="M4 15H141Q184 15 186 42Q184 67 141 67H4" fill="#f8e2da" stroke="#ad6754" stroke-width="2"/>
        <g fill="#b85037">${dots([[25,42],[55,27],[97,45],[136,31],[166,43],[192,35]],5)}</g>`,
      surface:`<path d="M14 6 Q180 -9 169 42 Q180 90 14 76Z" fill="#b7e0d8" stroke="#006862" stroke-width="2"/>
        <path d="M169 33H189M169 51H189" stroke="#006862" stroke-width="4"/><g fill="#a93e26">${dots([[191,33],[191,51]],7)}</g>`,
      ephrin:`<path d="M10 9 Q125 0 161 16V68Q98 80 10 75Z" fill="#b7e0d8" stroke="#006862" stroke-width="2"/>
        <path d="M160 42H180" stroke="#006862" stroke-width="4"/><path d="M179 27Q199 21 198 42Q199 63 179 57Z" fill="#a93e26"/>`,
      collagen:`<g fill="none" stroke-width="5">${['#006862','#41639b','#a93e26'].map((c,i)=>`<path d="M6 ${35+i*6}q13 -28 26 0t26 0t26 0t26 0t26 0t26 0t26 0" stroke="${c}"/>`).join('')}</g>`,
      partner:`<path d="M153 22Q180 2 204 25V59Q180 83 153 62" fill="none" stroke="#006862" stroke-width="11" stroke-linecap="round"/>
        <g fill="#a93e26">${dots([[157,42],[179,42]],12)}</g><text x="10" y="47" font-size="15" fill="#006862">GFRα1 + GDNF</text>`,
      alone:`<g fill="#a93e26">${dots([[157,42],[179,42]],12)}</g><text x="10" y="47" font-size="15" fill="#a93e26">GDNF alone</text>`,
      duct:`<path d="M10 13H196 M10 71H196" stroke="#006862" stroke-width="10" stroke-dasharray="21 3"/>
        <path d="M21 42H137M125 35L137 42L125 49" fill="none" stroke="#3157a0" stroke-width="2"/>
        <g fill="#a93e26">${dots([[44,26],[67,55],[118,26],[157,51],[184,39]],5)}</g>`
    };
    run([field('target','Receiving receptor',routes.map(([slug])=>[site(slug).gene,site(slug).gene+' · '+targets[slug]])),
      field('delivery','Signal and presentation',deliveries)],(gene,delivery)=>{
      const [slug,route,name,need]=routes.find(([key])=>site(key).gene===gene),context=site(slug);
      const match=route===delivery;
      function signal(key,fits){
        return diagram(84,`${inputs[key]}<path d="M252 7V77M260 7V77" stroke="#82bdb2" stroke-width="4"/>
          <path d="M217 24Q213 42 236 42Q213 42 217 60M236 42H281" fill="none" stroke="#3157a0" stroke-width="4" stroke-linecap="round"/>
          <rect x="272" y="32" rx="5" width="26" height="20" fill="#3157a0"/>
          ${fits?'<path d="M205 42H219" stroke="#006862" stroke-width="3"/>':'<path d="M202 34L214 50M214 34L202 50" stroke="#a93e26" stroke-width="3"/>'}`);
      }
      const art=label('Selected input · '+gene,!match)+signal(delivery,match)+
        `<p class="bio-caption">${esc(deliveries.find(([key])=>key===delivery)[1])} ${match?'→':'×'} ${esc(gene)}</p>`+
        (match?'':`<div class="bio-divider"></div>${label('Documented input · '+gene)}${signal(route,true)}<p class="bio-caption">${esc(name)} → ${esc(gene)}</p>`)+
        `<p class="bio-caption">${match?'':'A cross marks a mismatch with this example. '}The symbol at right represents a receptor, with pairing and domain details omitted.</p>`;
      const heading=match?'The presentation matches':gene==='RET'&&delivery==='alone'?'The presenting partner is missing':'This changes the input';
      const body=`<h3>${esc(heading)}</h3><p>${esc(need)}</p>
        ${note(context.tissue,context.interpretation)}
        <p class="bio-caption">${esc(match?context.limitation:'Only the documented input has this readout here. The alternative response remains unknown.')}</p>
        ${sources(context.refs)}${link('receptors/'+gene,'Inspect '+gene)}`;
      return {html:panel(art,body),match,message:heading+'. '+need};
    });
    return;
  }

  if(id==='A3'){
    const outcomes=[
      ['predict','Choose a phenotype…'],['disorder','Disorganized vessels'],['stable','Vessels largely normal'],
      ['early','Early blood and vessel defects'],['maturation','Impaired vessel maturation'],
      ['synapse','No neuromuscular synapses'],['cluster','Less receptor clustering'],
      ['growth','Longer bones'],['missing','No matching experiment']
    ];
    const trials=[
      ['flt1','Flt1 loss','disorder','Mouse embryo','Flt1 is absent. Test whether endothelial cells appear and how they assemble.',
        'Endothelial cells formed but assembled into abnormal channels. A count of endothelial cells could miss this defect.',['p7596436']],
      ['kinase','Flt1 kinase deletion','stable','Mouse development','The ligand-binding region remains. The kinase domain has been removed.',
        experiment('flt1-kinase').result,experiment('flt1-kinase').refs],
      ['kdr','Flk1 loss','early','Mouse embryo','The mouse counterpart of VEGFR2 is absent. Examine blood formation and early vessels.',
        'Blood and vessel formation were disrupted early in development. The absence of a second VEGF receptor, Flt1, gave a different phenotype.',['p7596435','p7596436']],
      ['ang1','Angiopoietin-1 loss','maturation','Mouse embryo','The ligand for the TIE2 receptor is absent. Examine the architecture of developing vessels.',
        'The developing vasculature showed defects in organization and maturation. This comparison alters the ligand supply.',['p8980224']],
      ['musk','MuSK loss','synapse','Developing mouse muscle','The receptor is absent from a genetic model. Look at the contact between the motor neuron and muscle.',
        'Neuromuscular synapses failed to form. The endpoint here is the formation of a whole junction.',['p8653786']],
      ['lrp4','Less LRP4','cluster','Cultured muscle cells','Reduce the coreceptor that binds agrin. Measure the organization of acetylcholine receptors.',
        'Less LRP4 reduced agrin binding, MuSK phosphorylation and clustering of acetylcholine receptors. The receptor and its partner have different roles.',['p18957220']],
      ['fgfr3','Fgfr3 loss','growth','Mouse growth plate','The receptor is absent. Compare endochondral bone growth in mice with and without it.',
        'Growth plate cartilage zones expanded and long bones grew more. FGFR3 normally restrains growth in this setting.',['p8601314']],
      ['unknown','Flt1 binding defect only','missing','Hypothetical comparison','Suppose only VEGF recognition is disrupted while the kinase domain remains intact.',
        'Neither deletion tests that precise alteration. The Flt1-null model loses the receptor and the kinase deletion preserves ligand binding. No phenotype can be assigned here.',['p7596436','p9689083']]
    ];
    run([field('model','Change in the model',trials),field('outcome','Your prediction',outcomes)],(key,choice)=>{
      const [,name,answer,context,design,result,refs]=trials.find(([k])=>k===key);
      const asked=choice!=='predict',match=asked?choice===answer:undefined;
      const missing=key==='unknown',absent=['flt1','kdr','musk','fgfr3'].includes(key);
      const shape=(x,caption,modified)=>`<g transform="translate(${x},0)">
        <path d="M-62 82H62M-62 89H62" stroke="#82bdb2" stroke-width="4"/>
        <g fill="#a93e26" opacity="${modified&&key==='ang1'?0.1:1}">${dots([[0,20]],10)}</g>
        <g stroke="#006862" stroke-width="4" fill="none" stroke-linecap="round" opacity="${modified&&absent?0.13:1}">
          <path d="M-17 26Q-12 43 0 43T17 26M0 43V109"/>
          <rect x="-12" y="106" width="24" height="31" rx="6" fill="#3157a0" stroke="none" opacity="${modified&&key==='kinase'?0.12:1}"/>
        </g>
        ${key==='lrp4'?`<path d="M-26 24Q-48 56 -26 94" stroke="#7563a4" stroke-width="8" fill="none" opacity="${modified?0.25:1}"/>`:''}
        ${modified?`<path transform="translate(${key==='lrp4'?-35:0} ${absent?62:key==='kinase'?121:key==='ang1'?20:35})" d="M-14 -13L14 13M-14 13L14 -13" stroke="#a93e26" stroke-width="3" fill="none"/>`:''}
        <text y="160" font-size="15" text-anchor="middle" fill="#152f40">${caption}</text></g>`;
      const art=label(context)+diagram(166,shape(78,'Reference',false)+shape(242,'Change',true))+
        `<p class="bio-caption">${esc(name)}. The cross marks the affected part. Red represents ligand, green the receptor exterior and blue the kinase.${key==='lrp4'?' Purple marks LRP4.':''}</p>`;
      const answerTitle=!asked?'Make a prediction':match?'Your prediction fits':'Check the endpoint';
      const body=`<h3>${answerTitle}</h3><p>${esc(design)}</p>`+
        (asked?`${note(outcomes.find(([k])=>k===answer)[1]+'.',result)}
          ${missing?'<p class="bio-caption">Sources document the neighboring comparisons only.</p>':''}${sources(refs)}`:
          '<p class="bio-caption">Select an outcome to compare it with the model. Choose “No matching experiment” if the evidence here cannot answer the question.</p>');
      return {html:panel(art,body),match,message:answerTitle+'. '+(asked?result:design)};
    });
    return;
  }

  if(id==='A4'){
    const compartments=[
      ['microglia','Adult microglia · CSF1R'],
      ['myeloid','Myeloid cells · MERTK'],
      ['skin','Skin cells · MET'],
      ['fat','Fat cells · INSR'],
      ['cajal','Cells of Cajal · KIT']
    ];
    const windows=[
      ['during','During inhibition'],['after','After withdrawal'],['injury','Recovery from injury'],['signal','After an insulin signal'],['development','Through development']
    ];
    const observations=[
      ['cajal','development','Mouse gut wall','Cells of Cajal appeared after neurons and smooth muscle in developing mouse bowel. In a separate study, mice with inherited Kit defects lacked the myenteric pacemaker network and intestinal pacemaker activity.',
        'Could temporary inhibition in an adult affect intestinal movement?','Distinguish the development of a network from its continued function. Compare motility before, during and after exposure in people and assess other causes of a change.',site('gut').refs],
      ['microglia','during','Adult mouse brain','A CSF1R inhibitor depleted resident microglia during treatment. The count measures the size of this population.',
        'Could sustained inhibition reduce the resident immune-cell pool in people?','Confirm brain exposure and compare longitudinal markers of microglial abundance with neurological outcomes in an appropriate comparison group.',['p24742461']],
      ['microglia','after','Adult mouse brain','After the CSF1R inhibitor was withdrawn, microglia repopulated the brain. A return in cell number leaves cell origin and function open.',
        'Could an effect on immune-cell function persist after exposure ends?','Measure drug clearance and follow both cell function and clinical events through recovery, with a comparison group.',['p24742461']],
      ['myeloid','injury','Brain injury in male mice','Deleting Mertk in Cx3cr1-expressing cells reduced engulfment of dead cells. Recovery after injury was impaired.',
        'Could reduced clearance delay recovery after injury?','Check exposure and target inhibition in the relevant cells. Compare recovery in people with similar initial injury severity and follow-up.',['p42777963']],
      ['skin','injury','Mouse skin wound','After mosaic loss of Met, remaining MET-positive keratinocytes made a disproportionate contribution to the new skin layer.',
        'Could interference with epithelial repair delay wound closure?','Compare time to closure at similar injury severity. Check skin exposure, confounding conditions and the actions of the drug on other targets.',['p17403932']],
      ['fat','signal','Cultured adipocytes',experiment('insr-glut4').result,
        'Could disruption of transporter traffic impair glucose handling?','Establish target engagement, measure glucose in people over time and use a comparator with similar metabolic risk.',experiment('insr-glut4').refs]
    ];
    run([field('compartment','Cell compartment',compartments),field('window','Observation window',windows)],(cell,time)=>{
      const row=observations.find(([c,w])=>c===cell&&w===time),match=!!row;
      const available=observations.filter(([c])=>c===cell);
      const [, ,context,result,hypothesis,test,refs]=row||available[0];
      const brainCell=`<g stroke="#006862" fill="#b7e0d8" stroke-width="2"><path d="M0 -10L3 -25L8 -10L28 -14L12 -2L23 16L4 9L-10 27L-8 7L-28 -8L-8 -4L-12 -22Z"/><circle cx="0" cy="0" r="6" fill="#006862"/></g>`;
      const plates={
        cajal:`<g fill="none" stroke="#82bdb2" stroke-width="4"><path d="M18 20H302M18 29H302M18 116H302M18 125H302"/></g>
          <path d="M17 74H60M86 74H129M192 74H235M261 74H304" stroke="#006862" stroke-width="4" stroke-dasharray="5 4"/>
          <path d="M16 51H300M16 94H300" stroke="#658c80" stroke-width="2"/>
          <path d="M142 57L177 91M177 57L142 91" stroke="#a93e26" stroke-width="3"/>
          <g fill="#82bdb2">${dots([[41,51],[92,94],[202,94],[257,51]],6)}</g>`,
        microglia:[[60,46],[133,46],[211,46],[278,46],[87,110],[173,110],[247,110]].map(([x,y],i)=>
          `<g transform="translate(${x},${y})" opacity="${time==='during'&&i!==1?0.14:1}">${brainCell}</g>`).join(''),
        myeloid:`<path d="M4 40Q74 -10 114 31Q161 79 93 60Q47 47 88 102Q131 135 44 138Q9 121 4 40Z" fill="#b7e0d8" stroke="#006862" stroke-width="2"/>
          <ellipse cx="41" cy="82" rx="19" ry="28" fill="#408e87"/><g fill="#b4644c">${dots([[114,87],[172,37],[202,111],[258,64],[282,122]],12)}</g>
          <path d="M131 72L146 92M131 92L146 72" stroke="#a93e26" stroke-width="3"/>`,
        skin:`<rect x="4" y="95" width="312" height="40" fill="#f4d8d1" rx="6"/>${Array.from({length:8},(_,i)=>`<rect x="${4+i*39}" y="59" width="36" height="38" rx="9" fill="${i===2||i===5?'#006862':'#d4e9e4'}"/>`).join('')}
          <path d="M104 47Q113 27 136 27H184Q214 27 225 47" stroke="#006862" stroke-width="3" stroke-dasharray="4 3" fill="none"/>
          <rect x="128" y="10" width="65" height="36" rx="11" fill="#006862"/><text x="160" y="33" fill="#fff" font-size="15" text-anchor="middle">MET+</text>`,
        fat:`<rect x="7" y="45" width="306" height="97" rx="7" fill="#e2f0ed"/>
          <path d="M7 43H313M7 51H313" stroke="#82bdb2" stroke-width="4"/>
          <g fill="#3157a0">${[30,78,246,292].map(x=>`<rect x="${x-8}" y="30" width="16" height="35" rx="3"/>`).join('')}</g>
          <circle cx="160" cy="101" r="28" fill="#b8cdeb" stroke="#3157a0" stroke-width="3"/><path d="M160 73V27M151 37L160 27L169 37" stroke="#3157a0" stroke-width="3" fill="none"/>`
      };
      const captions={cajal:'Loss of the pacemaker network in the inherited Kit model',microglia:time==='during'?'Microglial depletion during inhibition':'Repopulation after withdrawal',
        myeloid:'Impaired uptake of dying cells',skin:'Contribution of MET-positive cells to repair',fat:'Traffic of GLUT4 to the surface'};
      const art=match?label(context)+diagram(150,plates[cell])+`<p class="bio-caption">${esc(captions[cell])}. The drawing illustrates the process. Symbols do not represent counts.</p>`:
        label('No matching window',true)+`<p class="bio-caption">Available comparisons for this compartment</p>${available.map(([,w])=>`<strong>${esc(windows.find(([k])=>k===w)[1])}</strong>`).join('') }`;
      const body=match?`<h3>What changed?</h3><p>${esc(result)}</p>${note('Safety hypothesis',hypothesis)}
          <p><strong>Evidence still needed</strong><br>${esc(test)}</p><p class="bio-caption">The study supports the model observation. It supplies no human adverse-event rate.</p>${sources(refs)}`:
        `<h3>This combination is unmeasured</h3><p>The selected cell type and time window do not occur together in these records. That leaves the effect unknown.</p>
          <p class="bio-caption">The available sources cover a different time window.</p>${sources(available.flatMap(row=>row[6]))}`;
      return {html:panel(art,body),match,message:match?result:'No matching window for this compartment. The effect is unknown.'};
    });
    return;
  }

  if(id==='B1'||id==='B2'){
    const kit=D.receptors.find(row=>row.gene==='KIT');
    const features=D.features.filter(row=>row.gene==='KIT');
    // These are construct boundaries from the deposited mappings, including unresolved positions.
    const spans={'2E9W':[[26,514]],'1T46':[[565,693],[754,935]],'3G0E':[[544,693],[754,935]]};
    const models=Object.keys(spans).map(pdb=>{
      const row=D.complexes.find(c=>c.pdb===pdb);
      const residues=D.structures[pdb].residues[row.chain];
      const observed=[];
      for(const [,,n] of residues){
        if(!n)continue;
        const last=observed.at(-1);
        if(last&&last[1]+1===n)last[1]=n;
        else observed.push([n,n]);
      }
      return {...row,residues,observed};
    });
    const modelField=field('model','Experimental model',models.map(m=>[m.pdb,m.pdb+' · '+(m.pdb==='2E9W'?'SCF':m.pdb==='1T46'?'Imatinib':'Sunitinib')]));
    const spanText=ranges=>ranges.map(([a,b])=>a===b?String(a):a+'–'+b).join(', ');
    function coverage(model,n){
      const x=p=>56+257*(p-1)/kit.length;
      const blocks=(intervals,y,h,fill)=>intervals.map(([start,end])=>
        `<rect x="${x(start)}" y="${y}" width="${x(end+1)-x(start)}" height="${h}" fill="${fill}"/>`).join('');
      const domains=features.filter(f=>f.kind==='Domain');
      const tracks=models.map(({pdb,observed},i)=>{
        const y=89+i*35;
        return `<text x="1" y="${y+13}" font-family="monospace" font-size="15" font-weight="${pdb===model.pdb?'bold':'normal'}" fill="${pdb===model.pdb?'#006862':'#465e6c'}">${pdb}</text>
          <path d="M56 ${y+8}H313" stroke="#cedbd9"/>
          ${blocks(spans[pdb],y,16,'#e59f84')}${blocks(observed,y,16,pdb===model.pdb?'#006862':'#637e97')}
          ${pdb===model.pdb?`<rect x="53" y="${y-3}" width="263" height="22" rx="3" fill="none" stroke="#006862"/>`:''}`;
      }).join('');
      const marker=n?`<path d="M${x(n+.5)} 25V54 M${x(n+.5)} 77V183" stroke="#942c18" stroke-width="1.8" stroke-dasharray="4 2"/>
        ${models.map(({pdb,observed},i)=>{
          const contains=intervals=>intervals.some(([a,b])=>a<=n&&n<=b);
          const symbol=contains(observed)?'<circle r="5" stroke="#fff" stroke-width="1.5" fill="#942c18"/>':
            contains(spans[pdb])?'<path d="M0 -6L6 0L0 6L-6 0Z" stroke="#942c18" stroke-width="2" fill="#fff"/>':
              '<path d="M-4 -4L4 4M4 -4L-4 4" stroke="#942c18" stroke-width="2"/>';
          return `<g transform="translate(${x(n+.5)},${97+i*35})">${symbol}</g>`;
        }).join('')}
        <text x="${Math.max(76,Math.min(x(n+.5),294))}" y="19" fill="#942c18" font-size="15" font-weight="600" text-anchor="middle">${kit.sequence[n-1]}${n}</text>`:'';
      const map=diagram(212,`<text x="1" y="46" font-size="14" fill="#152f40">KIT</text>
        <path d="M56 41H313" stroke="#b6ceca" stroke-width="6"/>
        ${domains.map(d=>blocks([[d.start,d.end]],31,20,d.label==='Protein kinase'?'#3157a0':'#67aba2')).join('')}
        ${blocks(features.filter(f=>f.kind==='Transmembrane').map(f=>[f.start,f.end]),25,31,'#152f40')}
        <g font-size="13" fill="#152f40" text-anchor="middle"><text x="120" y="70">Five Ig domains</text><text x="255" y="70">Kinase</text></g>
        ${tracks}${marker}<g font-size="13" fill="#465e6c"><text x="56" y="202">1</text><text x="313" y="202" text-anchor="end">${kit.length}</text></g>`);
      const ranges=`<details class="bio-ranges"><summary>Chain A positions in all three models</summary>
        <table><caption>Human KIT · canonical ${esc(kit.accession)} positions</caption>
        <thead><tr><th scope="col">Model</th><th scope="col">Construct</th><th scope="col">Modeled Cα</th></tr></thead>
        <tbody>${models.map(m=>`<tr><th scope="row">${m.pdb}</th><td>${spanText(spans[m.pdb])}</td><td>${spanText(m.observed)}</td></tr>`).join('')}</tbody></table>
        <p class="bio-caption">${domains.map(d=>esc(d.label)+' '+d.start+'–'+d.end).join(' · ')}. The membrane helix spans ${esc(kit.membrane[0])}.</p>
        ${sources(models.map(m=>'pdb'+m.pdb).concat('r-uni-P10721'))}</details>`;
      return label('Human KIT · canonical '+kit.accession)+map+
        `<p class="bio-caption">Bars show modeled α-carbon (Cα) positions. The outline marks your selected row. ${n?'● Modeled · ◇ Unresolved · × Outside the mapped construct':'Peach gaps indicate unresolved positions. The thin line lies outside the mapped construct.'}</p>${ranges}`;
    }
    function modelNotes(m){
      return `<details class="bio-ranges"><summary>Construct, numbering and gaps</summary>
        <p>${esc(m.construct)}</p><p>${esc(m.mapping)}</p><p>${esc(m.gaps)}</p>
        ${m.pdb==='2E9W'?'<p>On SCF chain C, author 1 maps to precursor 26 but lacks a coordinate. Author 54 maps to 79. Only the SCF chains use this offset here.</p>':''}</details>`;
    }
    const identity=m=>label(m.pdb+' · '+m.species+' · Chain '+m.chain+' · '+m.resolution+' Å');
    if(id==='B1'){
      const positions=[381,122,130,145,446,530,557,670,724,816,933];
      run([modelField,field('position','KIT precursor position',positions.map(n=>[String(n),kit.sequence[n-1]+n]))],(pdb,position)=>{
        const n=+position,m=models.find(m=>m.pdb===pdb);
        const residue=m.residues.find(r=>r[2]===n);
        const inside=spans[pdb].some(([a,b])=>n>=a&&n<=b);
        const edited=pdb==='2E9W'&&(n===130||n===145);
        const title=residue?(edited?'Engineered residue modeled':'Modeled Cα'):inside?'Unresolved position':'Outside the mapped construct';
        const code=kit.sequence[n-1]+n;
        const detail=residue?`Chain ${m.chain}, author ${residue[0]}, contains ${residue[1]} at the position of reference ${code}. ${edited?'The reference asparagine was changed to serine.':'The residue agrees with the canonical sequence.'}`:
          (inside?'The construct spans this position, but the deposited model lacks a Cα here.':'The chain mapping omits this position. Selecting a different model can change the coverage.');
        const annotation=features.filter(f=>['Domain','Transmembrane','Topological domain'].includes(f.kind)&&f.start<=n&&n<=f.end)
          .map(f=>(f.kind==='Transmembrane'?'Membrane helix':f.label)+' '+f.start+'–'+f.end).join(' · ');
        const sequence=`<p class="bio-sequence"><span>${n-5}</span><code>${kit.sequence.slice(n-6,n-1)}<mark>${kit.sequence[n-1]}</mark>${kit.sequence.slice(n,n+5)}</code><span>${n+5}</span></p>`;
        const body=identity(m)+`<h3>${code} · ${title}</h3>${sequence}<p class="bio-caption">${esc(annotation)} · Canonical isoform</p>
          <p>${esc(detail)}</p>${note('Construct',m.variant+'.')}${modelNotes(m)}${sources(m.refs)}
          <div class="bio-jump">${link('receptors/KIT/'+n,'Inspect '+code)}${link('structures/'+pdb+'/'+n,'Open '+pdb+' at '+n)}</div>`;
        return {html:panel(coverage(m,n),body),match:!!residue,message:pdb+' · '+code+'. '+title+'. '+detail};
      });
      return;
    }
    const claims=[['predict','Choose a claim…'],['external','SCF bridges two KIT chains'],['inactive','Imatinib occupies the pocket'],
      ['auto','Sunitinib binds inactive KIT'],['variant','The chain contains D816V'],['span','Activation motion is visible']];
    run([modelField,field('claim','What can this model show?',claims)],(pdb,claim)=>{
      const m=models.find(m=>m.pdb===pdb);
      const asked=claim!=='predict',match=asked?claim===({'2E9W':'external','1T46':'inactive','3G0E':'auto'})[pdb]:undefined;
      const title=!asked?'Read the construct':match?'Supported by this model':'Beyond this structure';
      const variant=m.residues.find(r=>r[2]===816);
      const reason=claim==='variant'?(variant?'Chain A contains '+variant[1]+' at 816. D816V describes a proposed substitution at that site.':'Position 816 lies outside the external region in this model.'):
        claim==='span'?'A fitted fragment gives a static view. Joining several structures still leaves membrane-spanning motion unmeasured.':
        match?m.teaching:'Check the partner and the resolved segment. The construct lacks evidence for the selected claim.';
      const body=identity(m)+`<h3>${title}</h3><p>${esc(m.construct)}</p>`+
        (asked?`${note(m.state+'.',reason)}<p class="bio-caption">${esc(m.limitation)}</p>`:
          '<p class="bio-caption">Choose a claim to check it against the resolved chain.</p>')+
        `<p class="bio-caption">${esc(m.variant)}</p>${modelNotes(m)}${sources(m.refs)}
          ${link('structures/'+pdb+'/'+(pdb==='2E9W'?381:816),'Inspect the coordinates')}`;
      return {html:panel(coverage(m,claim==='variant'?816:null),body),match,message:asked?title+'. '+reason:m.construct};
    });
    return;
  }

  if(id==='B3'){
    const changes=[
      ['flt3','FLT3-ITD · Y589F/Y591F','flt3-stat5',[
        ['Retained kinase activity','Observed','The receptor with an internal tandem duplication (ITD) retained tyrosine kinase activity after both substitutions. The activity assay does not report every receptor phosphosite.'],
        ['STAT5 activation lost','Pathway response','STAT5 activation disappeared. This supports a requirement for the two sites in signaling to STAT5. Direct docking of STAT5 to them remains unresolved.'],
        ['Disease phenotype lost','Observed','The modified duplication failed to produce the original myeloproliferative phenotype in mice. This is a whole-animal endpoint.']]],
      ['kdr','VEGFR2 · Y1175F','kdr-plc',[
        ['Tyr1175 phosphorylated','Reference receptor','VEGF-A rapidly induced phosphorylation at Tyr1175 in primary endothelial cells. The phenylalanine substitution removes the tyrosine at this position.'],
        ['PLCγ recruitment','Binding and pathway assays','With Y1175F, ligand-induced PLCγ phosphorylation fell below detection. A separate pull-down assay in Figure 8 linked the C-terminal SH2 domain of PLCγ to phosphorylated Tyr1175. A matching phosphopeptide blocked this association.'],
        ['DNA synthesis reduced','Observed','MAP kinase phosphorylation and DNA synthesis fell in the endothelial models. The assay cannot assign all effects to PLCγ alone.']]],
      ['egfr1068','EGFR · retain Tyr1068','egfr-grb2',[
        ['Tyr1068 retained','Construct design','Mature Tyr1068 maps to precursor Tyr1092. The assay tests an activated receptor retaining this docking site.'],
        ['Direct GRB2 binding','Direct interaction','GRB2 associated in cells and bound directly in the isolated receptor comparison. These are two distinct tests.'],
        ['Association in cells','Observed','Researchers recovered GRB2 with EGFR. A growth or survival effect cannot be inferred from that measurement alone.']]],
      ['egfr1148','EGFR · retain Tyr1148','egfr-grb2',[
        ['Tyr1148 retained','Construct design','Mature Tyr1148 maps to precursor Tyr1172. The receptor test retains this site while changing several others.'],
        ['Indirect route to GRB2','Inferred connection','GRB2 associated with the receptor in cells. The isolated assay did not support direct GRB2 binding at this site. An intermediate such as SHC could connect the two.'],
        ['Association in cells','Observed','GRB2 was recovered with the receptor in cells despite the lack of detectable direct binding at this site in the isolated comparison.']]],
      ['pdgfr','PDGFRβ · Y740F/Y751F','pdgfr-movement',[
        ['Two sites removed','Construct design','Phenylalanine replaces two potential phosphotyrosine sites. This does not demonstrate global loss of kinase activity.'],
        ['PI3K route implicated','Pathway association','Both sites contribute to PI3K recruitment. A separate mutant defective in PI3K binding also lost the motility responses.'],
        ['Motility impaired','Observed',experiment('pdgfr-movement').result]]],
      ['kit','KIT · R381A/F506A','kit-scf',[
        ['Tyr703 signal lost','Observed','This changes an external receptor interface. SCF no longer produced detectable Tyr703 phosphorylation in the double mutant after adjustment for surface KIT.'],
        ['Recruitment unknown','Unmeasured here','The experiment reports phosphorylation of KIT. A separate assay would be needed to establish recruitment of a specific adaptor.'],
        ['Cell fate unknown','Unmeasured here','A phosphorylation measurement in fibroblasts does not establish the effect on cell survival or proliferation.']]]
    ];
    const layers=[['receptor','Receptor site or activity'],['partner','Partner or pathway'],['cell','Cell or tissue response']];
    const questions={
      flt3:['FLT3 kinase activity','STAT5 activation','Mouse phenotype'],
      kdr:['VEGFR2 Tyr1175','PLCγ docking','DNA synthesis'],
      egfr1068:['Mature EGFR Tyr1068','GRB2 binding','Recovery in cells'],
      egfr1148:['Mature EGFR Tyr1148','GRB2 binding','Recovery in cells'],
      pdgfr:['PDGFRβ tyrosines','PI3K recruitment','Movement and growth'],
      kit:['KIT phosphorylation','Adaptor recruitment','Survival or growth']
    };
    run([field('change','Site comparison',changes),field('layer','Readout to reveal',layers)],(change,layer)=>{
      const [,title,experimentId,steps]=changes.find(([key])=>key===change);
      const row=experiment(experimentId);
      const index=layers.findIndex(([key])=>key===layer);
      const [heading,kind,description]=steps[index];
      const drawing=diagram(186,`<path d="M37 35V151" stroke="#879ca6" stroke-width="2" stroke-dasharray="4 6"/>
        ${questions[change].map((name,i)=>`<g transform="translate(37,${33+60*i})">
          ${i===index?'<rect x="-31" y="-25" width="302" height="50" rx="9" fill="#d7ede7"/>':''}
          <circle r="20" fill="${i===index?'#006862':'#fff'}" stroke="#006862" stroke-width="1.5"/>
          <text x="0" y="6" font-size="16" text-anchor="middle" fill="${i===index?'white':'#006862'}">${i+1}</text>
          <text x="37" y="6" font-size="16" font-weight="${i===index?'bold':'normal'}" fill="#152f40">${esc(name)}</text></g>`).join('')}`);
      const art=label(title)+drawing+`<p class="bio-caption">1 · Receptor, 2 · Partner, 3 · Cell or tissue. Dotted lines connect questions. They do not establish direct binding.</p>`;
      const body=label(questions[change][index]+' · '+kind,kind==='Unmeasured here')+`<h3>${heading}</h3><p>${esc(description)}</p>${note('Model',row.context+'.')}
        <p class="bio-caption">${esc(row.limitation)}</p>${sources(row.refs)}${link('experiments/'+row.id,'Read the experiment')}`;
      return {html:panel(art,body),message:kind+'. '+heading+'. '+description};
    });
    return;
  }

  // Sampled traces are synthetic. The duration calculation counts only time in the chosen window.
  const times=[0,5,10,15],pulse=[0,1,0,0],sustained=[0,1,1,1];
  const metrics=[
    ['peak','Peak height','AU','Highest sampled response in the interval.'],
    ['duration','Time above 0.5 AU','min','Assume straight lines between samples. Count the time above half a unit inside the selected interval.'],
    ['area','Area under the curve','AU × min','Add each interval’s duration multiplied by the mean of its two endpoint values. This trapezoidal rule assumes straight lines between samples.']
  ];
  run([field('metric','Summary of synthetic data',metrics),
    field('until','End of observation',[[15,'15 minutes'],[10,'10 minutes'],[5,'5 minutes']].map(([t,name])=>[String(t),name]))],(metric,last)=>{
    const end=times.indexOf(+last);
    const [,name,unit,formula]=metrics.find(([key])=>key===metric);
    function summarize(samples){
      const values=samples.slice(0,end+1);
      if(metric==='peak')return Math.max(...values);
      return values.slice(1).reduce((sum,y,i)=>{
        const x=values[i],dt=times[i+1]-times[i];
        if(metric==='area')return sum+dt*(x+y)/2;
        if(Math.min(x,y)>=.5)return sum+dt;
        if(Math.max(x,y)<=.5)return sum;
        return sum+dt*(Math.max(x,y)-.5)/Math.abs(x-y);
      },0);
    }
    const a=summarize(pulse),b=summarize(sustained);
    const x=i=>40+i*85,y=v=>156-125*v;
    const trace=(values,series)=>{
      const points=values.slice(0,end+1).map((v,i)=>[x(i),y(v)]);
      const color=series?'#a93e26':'#006862';
      return `<g fill="${color}">${metric==='area'?`<polygon fill-opacity=".11" points="${points.join(' ')} ${x(end)},156"/>`:''}
        <polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="${series?3:5}" ${series?'stroke-dasharray="6 5"':''}/>
        ${series?points.map(([x,y])=>`<rect x="${x-4}" y="${y-4}" width="8" height="8" stroke="#fff" stroke-width="1"/>`).join(''):dots(points,7)}</g>`;
    };
    const plot=diagram(216,`<text x="40" y="15" font-size="13" fill="#465e6c">Response (AU)</text>
      ${end<3?`<rect x="${x(end)}" y="26" width="${x(3)-x(end)}" height="130" fill="#e6eceb"/>`:''}
      ${[1,.5,0].map(v=>`<text x="27" y="${y(v)+5}" text-anchor="end" font-size="13" fill="#465e6c">${v}</text>
        <path d="M40 ${y(v)}H295" fill="none" stroke="${v===.5&&metric==='duration'?'#152f40':'#b9ceca'}" stroke-dasharray="${v===.5?'3 3':'none'}"/>`).join('')}
      <path d="M40 25V156H295" fill="none" stroke="#465e6c"/>
      ${times.map((t,i)=>`<text x="${x(i)}" y="181" font-size="14" text-anchor="middle" fill="#465e6c">${t}</text>`).join('')}
      <text x="167" y="206" font-size="13" text-anchor="middle" fill="#465e6c">Time (minutes)</text>
      ${trace(pulse,0)}${trace(sustained,1)}`);
    const message=`${name} through ${last} minutes. Pulse ${a} ${unit}. Sustained ${b} ${unit}.`;
    const art=label('Synthetic · 0–'+last+' minutes')+plot+
      `<div class="bio-keys"><span>● Pulse · solid</span><span>■ Sustained · dashed</span></div>
      <p class="bio-caption">The traces coincide through minute 5. AU means arbitrary units.${end<3?' The gray interval is excluded.':''}</p>`;
    const table=`<table class="bio-values"><caption>Synthetic samples · 5-minute spacing</caption>
      <thead><tr><th scope="col">Minutes</th>${times.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead>
      <tbody>${[pulse,sustained].map((values,i)=>`<tr><th scope="row">${i?'Sustained':'Pulse'} (AU)</th>${values.map((v,j)=>`<td${j>end?' class="bio-excluded"':''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const body=`<h3>${name}</h3><dl class="bio-scores"><div><dt>Pulse</dt><dd>${a} <small>${unit}</small></dd></div><div><dt>Sustained</dt><dd>${b} <small>${unit}</small></dd></div></dl>
      <p>${formula}</p>${table}<p class="bio-caption">${end===1?'Later samples are excluded from both summaries. Extend the window to see when the traces diverge.':
        metric==='peak'?'The two peaks agree. Switch to duration or area to expose the difference.':'The sustained response is still elevated at the final included sample. Its later duration is unknown.'}</p>`;
    const row=experiment('ngf-time');
    const observed=`<div class="bio-observed">${label('Published comparison · '+row.context)}<p>${esc(row.result)} ${esc(row.limitation)}</p>
      <p class="bio-caption">The synthetic curves above are teaching examples. They do not reproduce the PC12 measurements or identify the mechanism or cell fate.</p>
      ${sources(row.refs)}${link('experiments/'+row.id,'Inspect the time-course study')}</div>`;
    return {html:panel(art,body)+observed,message};
  });
}
