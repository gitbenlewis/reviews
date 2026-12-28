window.CrcLabs=(()=>{
'use strict';
const evidence={structures:D.structures,signaling:D.signaling,diagnostics:D.specimens,cohorts:D.cohorts,trials:D.trialReads,blood:D.visits};
const unique=list=>[...new Set(list)];
const items=D.labs.map(row=>{
  const id=row.id.slice('e-lab-'.length);
  return {...row,id,refs:unique([...row.refs,...(evidence[id]||[]).flatMap(r=>r.refs)])};
});
const byId=(rows,key)=>rows.find(r=>r.id===key);
const pick=(rows,key)=>byId(rows,key)||rows[0];
const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const integer=(value,min,max,initial)=>/^\d+$/.test(value)?limit(Number(value),min,max):initial;
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
const pct=(part,total)=>total?(100*part/total).toFixed(1)+'%':'Unavailable';

// A pooled analysis can list several trials, including one reported separately.
function sharedStudy(a,b){
  if(a.registry===b.registry)return a.registry;
  const ids=r=>r.registry.match(/\bNCT\d{8}\b/g)||[];
  const right=ids(b);
  return ids(a).filter(id=>right.includes(id)).join(', ');
}

function render(id,host,{esc,cite,replace}){
  const lab=byId(items,id);
  const args=location.hash.slice(1).split('/').slice(2).map(value=>{
    try{return decodeURIComponent(value);}catch{return '';}
  });
  const $=selector=>host.querySelector(selector);
  const all=selector=>Array.from(host.querySelectorAll(selector));
  const address=(...parts)=>replace(['labs',id,...parts].map(encodeURIComponent).join('/'));
  const refs=keys=>`<div class="source-line">Sources ${cite(unique(keys))}</div>`;
  const links=(...rows)=>`<div class="more-links">${rows.map(([route,label])=>`<a class="arrow" href="#${esc(route)}">${esc(label)}</a>`).join('')}</div>`;
  const opt=(value,name,active)=>`<option value="${esc(value)}"${String(value)===String(active)?' selected':''}>${esc(name)}</option>`;
  const select=(key,label,options)=>`<label class="control">${esc(label)}<select id="lr-${key}" data-key="${key}">${options}</select></label>`;
  const choose=(key,label,rows,active,text=r=>r.name)=>select(key,label,rows.map(r=>opt(r.id,text(r),active)).join(''));
  const btn=(key,value,label,pressed,disabled=false)=>`<button type="button" id="lr-${key}-${esc(value)}" data-key="${key}" value="${esc(value)}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}${disabled?' disabled':''}>${esc(label)}</button>`;
  const buttons=(key,title,rows,active)=>`<div class="lr-picks" role="group" aria-label="${esc(title)}">${rows.map(([v,n])=>btn(key,v,n,v===active)).join('')}</div>`;
  const heading=(label,title)=>`<div class="smallcap">${esc(label)}</div><h2>${esc(title)}</h2>`;
  const metric=(value,label)=>`<div><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  const facts=rows=>`<dl class="lr-facts">${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  const note=(label,text)=>`<section class="lr-observation"><h3>${esc(label)}</h3><p>${esc(text)}</p></section>`;
  const edge=(title,content)=>`<details class="lr-detail"><summary>${esc(title)}</summary>${content}</details>`;
  const panels=(a,b,cls='')=>`<div class="lr-duo ${cls}"><div>${a}</div><div>${b}</div></div>`;
  host.innerHTML='<div id="lr-work"></div><div class="lr-sr" role="status" id="lr-status"></div>'+
    `<aside class="constraint"><b>How to read this lab</b><p>${esc(lab.limitation)}</p>${refs(byId(D.labs,'e-lab-'+id).refs)}</aside>`;
  const work=$('#lr-work');
  let onPick;
  const announce=text=>{$('#lr-status').textContent=text;};
  function show(html,summary,focusId){
    const last=document.activeElement;
    const oldId=focusId||(work.contains(last)&&last.id);
    work.innerHTML=html;
    const next=oldId?document.getElementById(oldId):null;
    if(next&&!next.disabled)next.focus({preventScroll:!focusId});
    if(summary)announce(summary);
  }
  work.onclick=event=>{
    const control=event.target.closest('button[data-key]');
    if(control)onPick(control.dataset.key,control.value);
  };
  work.onchange=event=>{
    const input=event.target;
    if(input.dataset.key)onPick(input.dataset.key,input.value);
  };



  const opts=(numbers,active,label=n=>n)=>numbers.map(n=>opt(n,label(n),active)).join('');
  const from=(values,key,def=values[0])=>values.find(x=>String(x)===String(key))??def;
  const tools=(...cells)=>`<div class="lr-tools">${cells.join('')}</div>`;
  const numbers=(...pairs)=>`<div class="lr-numbers">${pairs.map(p=>metric(...p)).join('')}</div>`;
  const bar=(label,value,total,tone='var(--teal)')=>`<div class="lr-bar"><b>${esc(label)}</b><div aria-hidden="true"><i style="width:${total?100*value/total:0}%;background:${tone}"></i></div></div>`;
  const table=(caption,cols,rows)=>`<table class="lr-matrix"><caption>${esc(caption)}</caption>
    <thead><tr>${cols.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label,...cells])=>`<tr><th scope="row">${esc(label)}</th>${cells.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const art=(vb,title,content)=>`<svg role="img" viewBox="${vb}" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const swatch=['#214a78','#087267','#b36420','#ae3e22'];

  function screening(){
    const fields=['cancers','sensitivity','specificity'];
    const options=fields.map(k=>unique(D.screening.map(r=>r[k])));
    const values=options.map((ns,i)=>from(ns,args[i],[100,80,95][i]));
    function draw(){
      const row=D.screening.find(r=>fields.every((k,i)=>r[k]===values[i]));
      const {population:n,cancers:c,sensitivity:se,specificity:sp}=row;
      const tp=c*se/100,fn=c-tp,tn=(n-c)*sp/100,fp=n-c-tn,ppv=pct(tp,tp+fp);
      const ctrls=tools(...options.map((ns,i)=>select(fields[i],['Frequency of cancer','Sensitivity','Specificity'][i],
        opts(ns,values[i],v=>i?v+'%':pct(v,n)+' · '+fmt(v)+' cases'))));
      const matrix=`<div class="lr-box">${heading('Fictional screening round',fmt(n)+' people')}
        <p>Everyone has the same reference evaluation. “Positive” means the screen calls for further evaluation.</p>
        ${table('Test result by actual cancer status',['Screen','Cancer','No cancer'],[['Positive',fmt(tp),fmt(fp)],['Negative',fmt(fn),fmt(tn)]])}
        <p class="lr-caption">Sensitivity is the share of people with cancer who test positive. Specificity is the share without cancer who test negative.</p>
        </div>`;
      const cut=340*tp/(tp+fp);
      const picture=art('0 0 360 108','Among '+fmt(tp+fp)+' positive results, '+fmt(tp)+' are true positives and '+fmt(fp)+' are false positives.',
        `<rect x="10" y="30" width="340" height="35" rx="3" fill="#eec5aa"/>
         <rect x="10" y="30" width="${cut}" height="35" fill="#075d57"/>
         <path d="M${10+cut/2} 29 V20 H10 M${10+(340+cut)/2} 66 V78 H350" fill="none" stroke="#526272"/>
         <text x="10" y="14" font-size="14" fill="#075d57">${fmt(tp)} with cancer</text>
         <text x="350" y="98" font-size="14" text-anchor="end" fill="#8d361b">${fmt(fp)} without cancer</text>`);
      const result=`<div class="lr-plate">${heading('Among positive tests',ppv+' identify cancer')}
        <p>${fmt(tp)} of ${fmt(tp+fp)} people with a positive test have the target condition. This fraction is the positive predictive value.</p>
        <figure class="cr-fig">${picture}</figure>
        <p>${fmt(fn)} cancers were missed. A new symptom needs evaluation regardless of a prior screening result.</p></div>`;
      show(ctrls+panels(matrix,result)+note('Try changing frequency alone','Keep both test characteristics fixed and change how many people have cancer. The pool of people without cancer supplies most false positives when the target is uncommon.')+
        edge('Why published tests need their own definitions',`<p>ECLIPSE studied a blood test. BLUE-C evaluated a stool test against colonoscopy and included a stool blood test comparison. A specificity denominator that excludes advanced precancer differs from the “no cancer” group above. Neither trial supplies these invented settings.</p>${refs(row.refs)}`)+
        links(['cases/e-screen','Follow a positive test'],['downloads/e-ex-screening','Reproduce the table'],['chapter/2','Read the screening chapter']),ppv+' of '+fmt(tp+fp)+' positive screens identify cancer.');
    }
    onPick=(key,value)=>{values[fields.indexOf(key)]=+value;address(...values);draw();};
    draw();
  }

  function diagnostics(){
    let r=pick(D.specimens,args[0]),phase=from([1,2,3],args[1]),answer=phase===3?from(r.choices.map((_,i)=>i),args[2],null):null;
    function draw(focusId){
      const observations=`<section class="lr-plate">${heading('Fictional specimen',r.name)}
        ${facts([['Presentation',r.presentation],...(phase>=2?[['Findings',r.findings]]:[])])}</section>`;
      const feedback=answer===null?'':`<div class="cr-verdict" tabindex="-1" id="lr-outcome">
        ${note(answer===r.correct?'That conclusion fits the evidence':'Reconsider the finding',r.explanation)}
        <p><b>Supported interpretation</b> · ${esc(r.choices[r.correct])}</p>${refs(r.refs)}
        ${tools(btn('nextfile','1','Next specimen'),btn('again',1,'Start over'))}</div>`;
      const question=phase===1?'Which part of the report would you check next?':phase===2?'What does the specimen establish?':r.question;
      const task=`<section id="lr-new" tabindex="-1">${heading('Step '+phase+' of 3',question)}
        ${phase===1?'<p>Consider the tissue type and why it was sampled. Identify what might be missing before you reveal the findings.</p>':
        phase===2?'<p>Look for controls, test coverage, orientation and sampling limits. Decide what you could report with confidence.</p>':''}
        ${phase===3?`<div class="lr-answers">${r.choices.map((c,i)=>btn('answer',i,c,i===answer)).join('')}</div>${feedback}`:
        tools(btn('next',phase,phase===1?'Reveal the findings':'Check my interpretation'))}</section>`;
      show(tools(choose('file','Choose a specimen',D.specimens,r.id))+panels(observations,task)+
        links(['specimens/'+r.id,'Open the full report'],['assays','Read about tests and stains'],['chapter/13','Resolve discordant results']),answer===null?question:r.explanation,focusId);
    }
    onPick=(key,value)=>{
      if(key==='file')r=byId(D.specimens,value);
      if(key==='nextfile')r=D.specimens[(D.specimens.indexOf(r)+1)%D.specimens.length];
      phase=key==='next'?phase+1:key==='answer'?3:1;
      answer=key==='answer'?+value:null;
      address(r.id,phase,...(answer===null?[]:[answer]));
      draw(key==='answer'?'lr-outcome':key==='file'?null:'lr-new');
    };
    draw();
  }

  function signaling(){
    const rows=D.signaling;
    let r=pick(rows,args[0]);
    const pathways=[['WNT','WNT & APC'],['MAPK','MAPK feedback'],['Binding','Antibody binding']];
    function draw(){
      const match=rows.filter(s=>s.pathway===r.pathway);
      const contexts=unique(match.map(s=>s.context));
      const control=buttons('path','Pathway',pathways,r.pathway)+tools(
        select('context','Biological setting',opts(contexts,r.context)),
        choose('state','Condition',match.filter(x=>x.context===r.context),r.id,x=>x.condition));
      const mode=r.state==='rebound',wnt=r.pathway==='WNT',fab=r.pathway==='Binding';
      const names=fab?['Sequence','Construct','Interface','Observation']:wnt?['Input','Regulation','Protein','Output']:['Receptor','Switch','Kinase','Output'];
      const diagram=`<figure class="cr-path"><ol>${r.steps.map((s,i)=>`<li data-state="${i===3?r.state:''}"><span>${names[i]}</span><b>${esc(s)}</b></li>`).join('')}</ol>
        <figcaption>${mode?'After the first fall in ERK activity, relieved feedback permits an upstream signal to return.':'Read in order. Each step describes a qualitative observation or mechanism.'}</figcaption></figure>`;
      const cross=fab?(r.condition==='Cetuximab'?'1YY9':r.context.includes('Arg')?'5SX5':'5SX4'):'1TH1';
      const more=fab||wnt?links(['labs/structures/'+cross,'Inspect '+cross],['chapter/'+(fab?17:7),fab?'Follow resistance':'Read about WNT']):
        links(['chapter/34','Find the clinical evidence'],['actions','Look up US decisions'],['labs/trials/'+(r.context.startsWith('BRAF')?'c-breakwater/c-breakwater-folfiri':'c-krystal10/c-codebreak300'),'Compare relevant trials']);
      show(control+diagram+panels(`<div>${heading(r.context,r.condition)}<p>${esc(r.interpretation)}</p>${refs(r.refs)}</div>`,note('What this model leaves out',r.limitation))+more,
        r.context+'. '+r.condition+'. '+r.steps.join('. '));
    }
    onPick=(key,value)=>{
      if(key==='path')r=rows.find(x=>x.pathway===value);
      if(key==='state')r=byId(rows,value);
      if(key==='context'){
        const either=rows.filter(x=>x.pathway===r.pathway);
        const rank=either.filter(x=>x.context===r.context).indexOf(r);
        r=either.filter(x=>x.context===value)[rank];
      }
      address(r.id);draw();
    };
    draw();
  }

  function structures(){
    let model=D.structures.find(m=>m.pdb===args[0])||D.structures[0];
    const positions=()=>D.measurements.filter(r=>r.pdb===model.pdb);
    let current=positions().find(r=>String(r.position)===args[1])||positions().find(r=>r.position===model.defaultPosition);
    const positionName=r=>r.residue+r.position;
    const swatches=['#71ded5','#f1a678','#b1b9ff','#ef99b2'];
    const colors={N:'#759bff',O:'#ff6e67',S:'#ffdc63',P:'#ff9a35'};
    let view=args[2]==='whole'?'whole':'site';
    let yaw=integer(args[3],0,359,25),pitch=integer(args[4],0,359,335),zoom=integer(args[5],45,240,100);
    const turn=n=>(Math.round(n)%360+360)%360;
    const save=()=>address(model.pdb,current.position,view,turn(yaw),turn(pitch),zoom);
    const measured=r=>r.distance===null?'No coordinates':r.distance.toFixed(3)+' Å';

    function draw(focusId){
      const coord=D.coordinates[model.pdb],chains=D.chains.filter(r=>r.pdb===model.pdb);
      const rows=positions(),shortlist=model.highlights.map(n=>rows.find(r=>r.position===n));

      const protein=coord.residues[model.chain+current.position]||[];
      const partner=coord.residues[current.partnerChain+current.partnerPosition]||[];
      const label=positionName(current),egfr=model.gene==='EGFR';
      const reading=`${model.gene} ${model.chain} · ${label} · ${measured(current)}`;
      const key=`<div class="lr-chains">${chains.map((r,i)=>`<span><i style="background:${swatches[i]}"></i>${r.chain} · ${esc(r.name)}</span>`).join('')}</div>`;
      const nearest=current.distance===null?'The deposit gives no coordinates for this residue. Its distance is unknown. The whole complex remains visible.':
        `Nearest observed atoms from <b>${current.chain} · ${label} ${current.proteinAtom}</b> to <b>${current.partnerChain} · ${current.partnerResidue}${current.partnerPosition} ${current.partnerAtom}</b>. The dashed line joins these two atoms.`;
      const partial=[current.missingAtoms,current.partnerMissing].map((atoms,i)=>atoms.length?(i?'Partner':'Selected site')+' missing '+atoms.join(', '):'').filter(Boolean);
      const detail=`<div class="lr-box">${heading(model.gene+' · chain '+model.chain,label+' · '+measured(current))}
        <p>${nearest}</p>
        ${partial.length?note('Incomplete coordinates',partial.join('. ')+'. An omitted atom could be closer.'):''}
        <p class="lr-caption">${egfr?'EGFR precursor position '+current.reference+' · add 24 for the signal peptide.':'β-catenin reference position '+current.reference+'.'} ${current.state} in ${model.pdb}.</p>
        ${select('position','Inspect a residue · PDB numbering',rows.map(r=>opt(r.position,positionName(r)+' · '+r.state+(r.distance===null?'':' · '+measured(r)),current.position)).join(''))}
        <div class="lr-picks" role="group" aria-label="Highlighted positions">${shortlist.map(r=>btn('residue',r.position,positionName(r),r===current)).join('')}</div>
        <p>${esc(model.overview)}</p>${refs(model.refs)}</div>`;
      const viewport=`<div class="lr-structure">
          <canvas width="1040" height="900" tabindex="0" role="img" aria-label="${esc(model.name+'. '+reading)}. Arrow keys rotate. Plus or minus changes zoom. Home resets the view." id="lr-3d"></canvas>
          ${key}<p>${protein.length?'Gold · partner carbon &nbsp; Light gray · selected carbon':'Unmodeled site · showing the whole complex'}</p>
        </div>
        <div class="lr-picks lr-cameras" role="group" aria-label="Adjust molecular view">
          ${btn('turn','left','Left') }${btn('turn','right','Right') }${btn('turn','up','Up') }${btn('turn','down','Down')}
          ${btn('turn','minus','Zoom −') }${btn('turn','plus','Zoom +') }${btn('turn','reset','Reset view')}</div>
        <p class="lr-caption" id="lr-angle"></p>
        <p class="lr-caption">Drag to rotate, or focus the figure and use the arrow keys. Use + and − to zoom. Home resets the view. Distances are measured in three dimensions, independent of viewing angle.</p>`;
      const summary=`<div class="lr-metadata">${esc(model.species)} · ${esc(model.method)} · Crystal resolution ${model.resolution} Å · Assembly ${model.assembly}</div>`;
      const chainInfo=chains.map(r=>`<section><h3>${esc(r.name)} · chain ${r.chain}</h3>
        ${facts([['Sequence',r.accession+' · PDB '+r.start+'–'+r.end],['Modeled',r.modeled+' positions · '+r.segments],['Unmodeled',r.missing||'None in this construct'],['Missing atoms',r.incomplete.join(' · ')||'None reported']])}
        ${refs(r.refs)}</section>`).join('');

      const analogous=D.structures.filter(m=>m.gene===model.gene).map(m=>{
        const other=D.measurements.find(r=>r.pdb===m.pdb&&r.reference===current.reference);
        return [m.pdb,other?positionName(other):'Outside construct',other?measured(other):'—'];
      });
      show(tools(select('pdb','Experimental complex',D.structures.map(m=>opt(m.pdb,m.pdb+' · '+m.name,model.pdb)).join('')),
          buttons('camera','Framing',[['site','Nearest atoms'],['whole','Whole complex']],view))+
          `<div>${heading('Protein Data Bank · '+model.pdb,model.name)}${summary}</div>`+
        panels(viewport,detail,'lr-molecule')+
        panels(`<div>${table('Same reference position, different complexes',['PDB','Site','Distance'],analogous)}
          <p class="lr-caption">Change the complex to inspect this position wherever the construct contains it. The closest partner atom can change.</p></div>`,note('What the structure captures',model.limitation))+
        edge('Chains, breaks and missing atoms',`<div class="lr-duo">${chainInfo}</div>`)+
        edge('How the picture and distances were made',`<p>The traces join consecutive modeled α carbons, leaving gaps at missing residues or breaks. Blue spheres mark nitrogen, red oxygen, orange phosphorus and yellow sulfur. Within each highlighted residue, short sticks suggest connectivity from distance and atomic radii. They do not encode bond order. The dashed line marks a geometric minimum.</p>
          <p>For each selected position we measured the nearest non-hydrogen atom on the partner protein in assembly 1, excluding expression tags, water and sugars. APC includes phosphorylated residues. The distances use deposited coordinates. Three decimals preserve the calculation, beyond the experimental precision. Neither the distance nor the resolution measures binding affinity.</p>
          <p>Coordinates from the wwPDB under CC0. <a href="${esc(model.url)}" target="_blank" rel="noopener noreferrer">Inspect ${model.pdb} at the RCSB PDB</a>.</p>${refs(model.refs)}`)+
        (egfr?links(['labs/signaling/m-surface-arg','Compare antibody binding'],['cases/e-escape','Interpret a plasma result'],['chapter/17','Read about resistance']):
        links(['labs/signaling/m-apc-off','Change APC activity'],['chapter/7','Read about WNT'])),reading,focusId);
      const canvas=$('#lr-3d'),ctx=canvas.getContext('2d');
      const w=520,h=450;
      const traces=chains.flatMap((chain,i)=>coord.traces[chain.chain].map(points=>({points,color:swatches[i]})));
      // Center and scale in 3D so a camera rotation never changes the measured pair.
      const points=view==='whole'||!protein.length?traces.flatMap(t=>t.points):[...protein,...partner];
      const center=[2,3,4].map(k=>(Math.min(...points.map(p=>p[k]))+Math.max(...points.map(p=>p[k])))/2);
      const radius=Math.max(7,...points.map(p=>Math.hypot(...center.map((v,i)=>p[i+2]-v))));
      const radii={C:.76,N:.71,O:.66,S:1.05,P:1.07};
      const pair=protein.length?[protein.find(p=>p[0]===current.proteinAtom),partner.find(p=>p[0]===current.partnerAtom)]:null;
      ctx.scale(2,2);
      function paint(){
        const angle=yaw*Math.PI/180,tilt=pitch*Math.PI/180;
        const ca=Math.cos(angle),sa=Math.sin(angle),cb=Math.cos(tilt),sb=Math.sin(tilt);
        const scale=zoom*1.95/radius;
        const project=p=>{
          const x=p[2]-center[0],y=p[3]-center[1],z=p[4]-center[2];
          const u=ca*x+sa*z,v=ca*z-sa*x;
          return [w/2+scale*u,h/2-scale*(cb*y-sb*v),sb*y+cb*v];
        };
        const line=(a,b,width,color)=>{
          ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
        };
        const ring=(point,r)=>{
          ctx.beginPath();ctx.arc(point[0],point[1],r,0,2*Math.PI);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
        };
        const ball=([x,y],r,c)=>{
          const g=ctx.createRadialGradient(x-r*.33,y-r*.39,r*.07,x,y,r);
          g.addColorStop(0,'#fff');g.addColorStop(.25,c);g.addColorStop(.74,c);g.addColorStop(1,'#22313f');
          ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=g;ctx.fill();
        };
        const bg=ctx.createRadialGradient(w*.52,h*.5,10,w*.5,h*.5,365);
        bg.addColorStop(0,'#263f51');bg.addColorStop(1,'#102130');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
        ctx.lineCap='round';
        const segments=[];
        for(const t of traces){
          const path=t.points.map(project);
          for(let i=1;i<path.length;i++){
            const a=path[i-1],b=path[i];
            if([0,1].some(j=>Math.max(a[j],b[j])< -16||Math.min(a[j],b[j])>(j?h:w)+16))continue;
            segments.push({a,b,z:(a[2]+b[2])/2,color:t.color});
          }
        }
        const wide=limit(scale*.85,3,15);
        for(const {a,b,z,color} of segments.sort((a,b)=>a.z-b.z)){
          ctx.globalAlpha=view==='whole'?limit(.76+.48*z/radius,.2,1):limit(.66-.38*Math.abs(z)/radius,.055,.65);
          line(a,b,wide+2,'#122932');line(a,b,wide,color);
          ctx.globalAlpha*=.23;line(a,b,wide*.36,'#fff');
        }
        ctx.globalAlpha=1;
        for(const residue of [protein,partner]){
          residue.forEach((a,i)=>{
            for(const b of residue.slice(i+1)){
              const d=Math.hypot(a[2]-b[2],a[3]-b[3],a[4]-b[4]);
              if(d<=radii[a[1]]+radii[b[1]]+.23)line(project(a),project(b),limit(scale*.18,1.6,8),residue===protein?'#dee6f2':'#eabc78');
            }
          });
        }
        const atoms=[...protein.map(p=>[p,'#dee6f2']),...partner.map(p=>[p,'#ffbf52'])];
        const r=limit(scale*.34,2.6,15);
        for(const [atom,col] of atoms.sort((a,b)=>project(a[0])[2]-project(b[0])[2]))
          ball(project(atom),r,colors[atom[1]]||col);
        if(pair){
          const [a,b]=pair.map(project);
          ctx.setLineDash([4,5]);line(a,b,4,'#192e40');line(a,b,2,'#fff');ctx.setLineDash([]);
          ring(a,r+2);ring(b,r+2);
        }
        ctx.fillStyle='rgba(16,33,48,.88)';ctx.fillRect(0,0,w,39);
        ctx.fillStyle='#f2f7fb';ctx.font='600 18px system-ui';ctx.textAlign='left';
        ctx.fillText(model.pdb+'  ·  '+model.gene,15,27);
        ctx.textAlign='right';ctx.fillText(label+'  ·  '+measured(current),505,27);
        $('#lr-angle').textContent='Rotation '+turn(yaw)+'° · Tilt '+turn(pitch)+'° · Zoom '+zoom+'%';
      }
      function move(action){
        if(action==='left')yaw-=15;
        if(action==='right')yaw+=15;
        if(action==='up')pitch+=15;
        if(action==='down')pitch-=15;
        if(action==='minus')zoom=Math.max(45,zoom-15);
        if(action==='plus')zoom=Math.min(240,zoom+15);
        if(action==='reset'){yaw=25;pitch=335;zoom=100;}
        yaw=turn(yaw);pitch=turn(pitch);
        paint();save();announce($('#lr-angle').textContent);
      }
      let drag;
      canvas.onpointerdown=e=>{
        if(!e.isPrimary)return;
        canvas.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,yaw,pitch};
      };
      canvas.onpointermove=e=>{
        if(!drag||!e.isPrimary)return;
        yaw=turn(drag.yaw+(e.clientX-drag.x)*.6);
        pitch=turn(drag.pitch+(e.clientY-drag.y)*.6);
        paint();
      };
      canvas.onlostpointercapture=()=>{drag=null;save();};
      canvas.onkeydown=e=>{
        const action=new Map([['ArrowLeft','left'],['ArrowRight','right'],['ArrowUp','up'],['ArrowDown','down'],['+','plus'],['=','plus'],['-','minus'],['Home','reset']]).get(e.key);
        if(action&&!e.ctrlKey&&!e.metaKey){e.preventDefault();move(action);}
      };
      onPick=(key,value)=>{
        if(key==='turn'){move(value);return;}
        if(key==='pdb'){
          const gene=model.gene;
          model=D.structures.find(m=>m.pdb===value);
          const rows=positions();
          current=rows.find(r=>gene===model.gene&&r.reference===current.reference)||rows.find(r=>r.position===model.defaultPosition);
          yaw=25;pitch=335;
        }
        if(key==='position'||key==='residue')current=rows.find(r=>r.position===+value);
        if(key==='camera')view=value;
        zoom=100;
        save();
        draw();
      };
      paint();
    }
    draw();
  }


  function cohorts(){
    let cohort=pick(D.cohorts,args[0]),view,left,right,stratum,gene,variant,person,pair;
    const here=table=>D[table].filter(r=>r.cohortId===cohort.id);
    const mode=()=>cohort.id==='g-htan'?'pairs':cohort.unit==='specimens'?'variants':'files';
    const genes=()=>unique(D.mutations.filter(x=>x.groupId===stratum.id).map(r=>r.gene));
    const changes=()=>D.mutations.filter(r=>r.groupId===stratum.id&&r.gene===gene);
    const tissues=()=>D.expression.filter(r=>r.gene===gene);
    function start(parts){
      const tests=here('availability').map(x=>x.assay);
      const assayMode=tests.includes(parts[0]);
      view=assayMode?'files':mode();
      left=from(tests,parts[0]);
      right=from(tests.filter(x=>x!==left),parts[1]);
      if(mode()==='variants'){
        stratum=pick(here('strata'),parts[0]);
        gene=from(genes(),parts[1],'KRAS');
        variant=from(changes().map(x=>x.variant),parts[2]);
        person=parts[3]==='people';
      }
      if(mode()==='pairs'){
        gene=from(unique(D.expression.map(r=>r.gene)),parts[0],'KRT20');
        pair=from(tissues().map(r=>r.first+'-'+r.second),parts[1],'Primary-Metastasis');
      }
    }
    function addressNow(){
      if(view==='files')address(cohort.id,left,right);
      if(view==='variants')address(cohort.id,stratum.id,gene,variant,person?'people':'specimens');
      if(view==='pairs')address(cohort.id,gene,pair);
    }
    function files(){
      const list=here('availability'),a=list.find(r=>r.assay===left),b=list.find(r=>r.assay===right);
      const r=here('overlaps').find(r=>[r.left,r.right].includes(left)&&[r.left,r.right].includes(right));
      const selectTest=(title,key,test)=>select(key,title,list.map(x=>opt(x.assay,x.label,test)).join(''));
      const controls=tools(selectTest('Assay A','left',left),selectTest('Assay B','right',right));
      const bins=[[r.both,'Both'],[a.available-r.both,'A only'],[b.available-r.both,'B only'],[r.neither,'Neither']];
      const fig=`<div class="lr-box">${heading('Intersection',fmt(r.both)+' of '+fmt(r.eligible)+' '+cohort.unit)}
        <div class="cr-track" aria-hidden="true">${bins.map(([n],i)=>`<i style="background:${swatch[i]};width:${100*n/r.eligible}%"></i>`).join('')}</div>
        <div class="cr-key">${bins.map(([n,label],i)=>`<span><i style="background:${swatch[i]}"></i>${label} · <b>${fmt(n)}</b></span>`).join('')}</div>
        <p class="lr-caption">Each ${cohort.unit==='specimens'?'specimen':'case'} appears in exactly one segment. Narrow segments can be smaller than a pixel.</p>
        ${facts([[a.label+' · A',fmt(a.available)+' available, '+fmt(a.missing)+' outside the list'],[b.label+' · B',fmt(b.available)+' available, '+fmt(b.missing)+' outside the list']])}</div>`;
      const text=`<section>${heading('Add once, subtract once',fmt(a.available)+' + '+fmt(b.available)+' − '+fmt(r.either)+' = '+fmt(r.both))}
        <p>The sum of A and B counts the intersection twice. Subtract everyone in either group once to keep only the overlap.</p>
        ${bar('Both · '+pct(r.both,r.eligible),r.both,r.eligible,swatch[0])}
        ${bar('At least one · '+pct(r.either,r.eligible),r.either,r.eligible)}
        <p class="lr-caption">${cohort.unit==='specimens'?'These are portal sample lists. A failed test can remain on a list. Check panel membership before using a mutation denominator.':'Two files from a single case may come from different specimens. Check collection dates before pairing measurements.'}</p>
        ${refs(r.refs)}</section>`;
      return [controls+panels(fig,text)+edge('Look up both filters',`<b>${a.label}</b><code>${esc(a.filter)}</code><b>${b.label}</b><code>${esc(b.filter)}</code>`),
        r.both+' of '+r.eligible+' with both assays.'];
    }
    function variants(){
      const r=changes().find(x=>x.variant===variant);
      const [k,n,unit]=person?[r.positivePeople,r.people,'people']:[r.positive,r.eligible,'specimens'];
      const term=gene+(variant==='any'?' · qualifying calls':' '+variant);
      const c=tools(choose('subset','Study subset',here('strata'),stratum.id),select('gene','Gene',opts(genes(),gene)),
        select('variant','Sequence change',opts(changes().map(x=>x.variant),variant,x=>x==='any'?'Any qualifying change':x)))+
        buttons('unit','Unit counted',[['specimens','Specimens'],['people','People']],person?'people':'specimens');
      const positive=`${fmt(k)} of ${fmt(n)} ${unit}`;
      const panel=`<section class="lr-box">${heading(stratum.name,term)}
        <div class="cr-big">${pct(k,n)}</div><p><b>${positive}</b> have a qualifying call.</p>
        ${bar('Specimens · '+fmt(r.positive)+' / '+fmt(r.eligible)+' ('+pct(r.positive,r.eligible)+')',r.positive,r.eligible,swatch[0])}
        ${bar('People · '+fmt(r.positivePeople)+' / '+fmt(r.people)+' ('+pct(r.positivePeople,r.people)+')',r.positivePeople,r.people)}
        <p class="lr-caption">${person?'A person with any positive eligible specimen counts once. A person with more biopsies has more chances for detection.':'A specimen with multiple qualifying records counts once. Two specimens can belong to one person.'}</p></section>`;
      const report=`<section>${heading('Reconstruct the denominator','Start with '+fmt(stratum.samples)+' specimens')}
        <p>${esc(stratum.definition)} · ${fmt(stratum.people)} people</p>
        ${facts([['Outside sequencing or failed',fmt(r.noSequence)],['Gene outside the panel',fmt(r.offPanel)],
        ['Eligible specimens',fmt(stratum.samples)+' − '+fmt(r.noSequence)+' − '+fmt(r.offPanel)+' = '+fmt(r.eligible)],
        ['Eligible people after grouping',fmt(r.people)],['Positive specimens with a call of unspecified origin',fmt(r.originUnspecified)]])}
        ${refs(r.refs)}</section>`;
      const detail=`<p>Count missense, nonsense, nonstop, splice-site, translation start, and frameshift or in-frame insertions and deletions. A named variant also requires an exact match to the reported protein change. Exclude records labeled germline. A missing origin stays unspecified and does not imply confirmed somatic origin.</p>
        <p>The exome list or panel membership defines a test opportunity. An unlisted change can reflect technical limits. Counts include changes of uncertain effect. Copy number, fusions and protein loss answer separate questions.</p>
        <p>Study groups overlap. Source categories for “left” can include rectal primaries in one series and list them separately in another. The age study leaves missing age groups unassigned.</p>`;
      return [c+panels(panel,report)+edge('Which changes and which groups count?',detail),term+'. '+positive+'.'];
    }
    function matched(){
      const options=tissues(),r=options.find(x=>x.first+'-'+x.second===pair);
      const c=tools(select('marker','RNA marker',opts(unique(D.expression.map(r=>r.gene)),gene)),
        select('pair','Tissues in order',options.map(x=>opt(x.first+'-'+x.second,x.first+' → '+x.second,pair)).join('')));
      const f=n=>n===null?'Unavailable':fmt(n);
      const tissueTable=table('One median per person and tissue', ['Unit',r.first,r.second],[
        ['Specimens',r.firstSamples,r.secondSamples],['People',r.firstPeople,r.secondPeople],
        ['All people · median',f(r.firstMedian),f(r.secondMedian)],['Paired only · median',f(r.pairedFirst),f(r.pairedSecond)]]);
      const text=r.paired?`<section>${heading('Within-person change',gene+' · '+r.paired+' matched people')}
        <p>Subtract ${r.first.toLowerCase()} from ${r.second.toLowerCase()} within each person. The median difference is <b>${f(r.difference)}</b> log1p CPM.</p>
        ${numbers([r.higher,'Higher'],[r.equal,'Equal'],[r.lower,'Lower'])}
        <p>Subtracting the paired group medians gives <b>${f(r.pairedSecond-r.pairedFirst)}</b>. The two middle observations may belong to different people.</p>${refs(r.refs)}</section>`:
        note('No paired estimate','This profile returned no paired '+gene+' measurements for these tissues. No expression value is imputed. An observed zero would be included.');
      return [c+panels(`<div class="lr-box">${tissueTable}<p class="lr-caption">Pooled single-cell counts by specimen, normalized to counts per million (CPM) and transformed with log1p. For repeated specimens use each person’s median within tissue before pairing.</p></div>`,text)+
        links(['chapter/16','Read the KRT20 example'],['labs/mixture','Change a tissue mixture']),gene+'. '+r.paired+' paired people.'];
    }
    function draw(){
      const source=D.inputs.find(r=>r.name===cohort.name);
      const modeLabel=mode()==='pairs'?'Paired RNA':'Gene frequencies';
      const picker=tools(choose('study','Which collection?',D.cohorts,cohort.id),
        mode()!=='files'?buttons('view','Analysis',[[mode(),modeLabel],['files','Assay overlap']],view):'');
      const intro=`<div class="lr-cohort"><div>${heading(cohort.study,fmt(cohort.size)+' '+cohort.unit+(cohort.people?' · '+fmt(cohort.people)+' people':''))}
        <span class="lr-caption">${esc(source.release)} · Checked ${source.retrieved}</span></div>
        <div><p>${esc(cohort.scope)}</p><p>${esc(cohort.basis)}</p></div></div>`;
      const [work,summary]=({files,variants,pairs:matched})[view]();
      const overlap=['g-msk','g-age'].includes(cohort.id)?`<p>The two MSK series share ${D.shared.find(x=>x.unit==='specimen').shared} exact specimen keys and ${D.shared.find(x=>x.unit==='person').shared} person keys. Adding their totals would count some material twice. ${cite(D.shared[0].refs)}</p>`:'';
      const explainer=note('Selection and limits',cohort.limitation)+overlap+
        edge('Study provenance',`<p>${esc(source.scope)} ${esc(source.license)}</p><code>${source.sha256}</code>${refs(source.refs)}`);
      show(picker+intro+work+explainer+links(['chapter/15','How eligibility changes a fraction'],['downloads/e-ex-overlap','Check assay coverage'],['downloads/e-ex-selection','Reproduce the panel comparison']),cohort.name+'. '+summary);
    }
    onPick=(key,value)=>{
      if(key==='study'){cohort=byId(D.cohorts,value);start([]);}
      if(key==='view')view=value;
      if(key==='left'){if(value===right)right=left;left=value;}
      if(key==='right'){if(value===left)left=right;right=value;}
      if(key==='marker'||key==='gene'){gene=value;variant='any';}
      if(key==='pair')pair=value;
      if(key==='subset')stratum=byId(D.strata,value);
      if(key==='unit')person=value==='people';
      if(key==='variant')variant=value;
      addressNow();draw();
    };
    start(args.slice(1));draw();
  }


  function mixture(){
    const labels=['Epithelial','Stromal','Immune'];
    let epithelial=integer(args[0],0,100,60),stromal=integer(args[1],0,100-epithelial,Math.min(25,100-epithelial));
    const sliders=labels.map((s,i)=>`<div class="lr-range">
      ${i===2?'<span>Immune RNA</span>':`<label for="lr-share${i}">${s} RNA</label>`}
      <output id="lr-w${i}" aria-label="${s} RNA share" for="${i===2?'lr-share0 lr-share1':'lr-share'+i}"></output>
      ${i===2?btn('reset',1,'Reset shares'):`<input type="range" min="0" max="100" id="lr-share${i}" aria-label="${s} RNA share in percent">`}</div>`);
    show(`<div class="lr-three">${sliders.join('')}</div><div><div id="lr-stack" aria-hidden="true"><span></span><span></span><span></span></div>
      <p class="lr-caption">The third population supplies the remainder. If the total exceeds 100%, the other adjustable share falls.</p></div>
      <div id="lr-mix-result"></div>`+links(['chapter/16','Compare bulk and single-cell profiles'],['labs/cohorts/g-htan/KRT20/Primary-Metastasis','Explore measured RNA pairs'],['downloads/e-ex-mixture','Check the calculation']));
    function draw(){
      const shares=[epithelial,stromal,100-epithelial-stromal];
      all('#lr-stack span').forEach((el,i)=>{
        el.style.width=shares[i]+'%';
        $('#lr-w'+i).textContent=shares[i]+'%';
        if(i<2)$('#lr-share'+i).value=shares[i];
      });
      const rows=D.mixture.map(r=>{
        const inputs=[r.epithelial,r.stromal,r.immune];
        const parts=inputs.map((v,i)=>shares[i]*v/100);
        return {marker:r.marker,inputs,parts,total:parts.reduce((s,v)=>s+v,0)};
      });
      const plot=`<section class="lr-box">${heading('Fictional bulk profile','RNA contributed by each population')}
        <div class="cr-key">${labels.map((s,i)=>`<span><i style="background:${swatch[i]}"></i>${s}</span>`).join('')}</div>
        ${rows.map(r=>`<div class="cr-marker"><b>${r.marker}</b><span>${fmt(r.total)}</span></div><div class="cr-track" aria-hidden="true">
        ${r.parts.map((v,i)=>`<i style="background:${swatch[i]};width:${v}%"></i>`).join('')}</div>`).join('')}
        <p class="lr-caption">Common scale from 0 to 100 fictional units. Colors show contributions to each total.</p></section>`;
      const matrix=rows[1];
      const calc=`<section>${heading('Fixed input profiles','Hold the cells constant')}
        ${table('Pure profiles in linear units',['Marker','Epithelial','Stromal','Immune'],rows.map(r=>[r.marker.replace(' marker',''),...r.inputs]))}
        <p class="lr-caption">The shared marker has the same level in every input. Its mixture value stays fixed at 30.</p>
        ${note('Matrix marker',matrix.parts.map(fmt).join(' + ')+' = '+fmt(matrix.total)+' units. Multiply each input by its RNA share before adding. Try 30%, 55% and 15%.')}
        </section>`;
      $('#lr-mix-result').innerHTML=panels(plot,calc);
      announce('RNA shares '+shares.join(', ')+' percent. Matrix marker '+fmt(matrix.total)+'.');
    }
    onPick=()=>{epithelial=60;stromal=25;address(epithelial,stromal);draw();};
    all('.lr-range input').forEach((el,i)=>{
      el.oninput=()=>{
        if(i===0){epithelial=+el.value;stromal=Math.min(stromal,100-epithelial);}
        else{stromal=+el.value;epithelial=Math.min(epithelial,100-stromal);}
        draw();
      };
      el.onchange=()=>address(epithelial,stromal);
    });
    draw();
  }

  function pelvis(){
    let feature=pick(D.pelvis,args[0]);
    const gaps=[0,.5,1,1.5,2,3,4];
    let mm=from(gaps,args[1],1);
    function draw(){
      const touched=feature.applies&&mm<=feature.cutoffMm;
      const label=touched?'MRF involved':'MRF clear by this criterion';
      const controls=tools(choose('feature','Closest finding',D.pelvis,feature.id),select('mm','Distance to fascia',opts(gaps,mm,x=>x+' mm')));
      const x=266-9*mm;
      const shape={
        'e-pelvis-direct':`<path d="M182 127Q206 119 214 143C219 148 ${x-3} 146 ${x} 156C${x-6} 169 215 164 206 177Q193 192 182 179Q194 156 182 127Z"/>`,
        'e-pelvis-vein':`<path d="M${x-21} 114Q${x-9} 136 ${x-10} 156Q${x-10} 184 ${x-21} 200" stroke="#6a8ba6" fill="none" stroke-width="11"/>
          <ellipse cx="${x-8}" cy="156" rx="8" ry="16"/>`,
        'e-pelvis-irregular':`<path d="M${x} 156l-4-8 -7 1 -4-5 -6 8 -5 6 7 4 2 6 7-4 5 1Z"/>`,
        'e-pelvis-smooth':`<ellipse cx="${x-11}" cy="156" rx="11" ry="10"/>`
      }[feature.id];
      const picture=art('0 0 350 324',feature.name+' is '+mm+' mm from the mesorectal fascia. '+label,`
        <ellipse cx="164" cy="154" rx="144" ry="141" fill="#f0dccd"/>
        <path d="M29 112Q10 165 60 222L50 174L64 95Z M299 112Q318 165 268 222L278 174L264 95Z" fill="#ac7770"/>
        <path d="M119 258Q164 271 209 258L187 287Q165 302 141 287Z" fill="#f9ebdb" stroke="#986350" stroke-width="2"/>
        <circle cx="164" cy="156" r="102" fill="#ffedbd" stroke="#0d6b64" stroke-width="3"/>
        <circle cx="164" cy="156" r="46" fill="#b46e62" stroke="#864031" stroke-width="2"/>
        <circle cx="164" cy="156" r="36" fill="#f6b8a0" stroke="#feebd9" stroke-width="6"/>
        <path d="M143 142Q160 134 176 136L184 150Q184 181 164 176L153 182Q130 167 143 142Z" fill="#fffaf4"/>
        <g fill="#a23827" stroke="#7a271e" stroke-width="1.5">${shape}</g>
        <g stroke="#172f3e" stroke-width="1.5" fill="none">
          <path d="M${x} 146v-36m0 5H266M266 110v36M${(266+x)/2} 115L291 74"/>
          <path d="M80 97L42 53H7 M118 170L75 224H8"/>
        </g>
        <g font-family="system-ui" font-size="14" fill="#172f3e" font-weight="600">
          <text x="164" y="31" text-anchor="middle">Anterior</text>
          <text x="164" y="316" text-anchor="middle">Posterior</text>
          <text x="7" y="48">Fascia</text><text x="8" y="241">Muscle</text>
          <text x="164" y="86" text-anchor="middle">Mesorectal fat</text>
          <text x="164" y="161" text-anchor="middle" font-size="12">Lumen</text>
          <rect x="264" y="45" width="80" height="29" rx="6" fill="#fffaf4" stroke="#172f3e"/>
          <text x="304" y="65" text-anchor="middle" font-size="16">${mm} mm</text>
        </g>`);
      const left=`<figure class="lr-box cr-fig">${picture}<figcaption>Axial schematic of the mid rectum. Green outlines the mesorectal fascia. Red marks the selected finding. The gap is enlarged for teaching.</figcaption></figure>`;
      const detail=`<section>${heading('Baseline MRI · ESGAR 2026',label)}
        <p>${esc(feature.observation)}</p>
        ${facts([['Gap to the mesorectal fascia (MRF)',mm+' mm'],['Does this feature count?',feature.applies?'Yes. A distance of 1 mm or less meets the baseline definition.':'No. A smooth node alone does not qualify, even within 1 mm.'],['Read separately',feature.meaning]])}
        ${refs(feature.refs)}
        ${note('Try 1 mm, then change the finding','Compare direct tumor extension with a smooth node. MRI predicts anatomical risk. A pathologist measures a resection margin on an operative specimen.')}</section>`;
      show(controls+panels(left,detail)+links(['chapter/25','Read the staging chapter'],['chapter/28','Read about follow-up'],['cases/e-rectum','Follow case B']),feature.name+'. '+mm+' mm. '+label);
    }
    onPick=(k,v)=>{if(k==='mm')mm=+v;else feature=byId(D.pelvis,v);address(feature.id,mm);draw();};
    draw();
  }


  function response(){
    let row=pick(D.response,args[0]),month=from([0,4,8,12],args[1],8);
    // Invert each binomial tail directly for these two reported populations.
    function lower(x,n){
      if(x===0)return 0;
      let left=0,right=1;
      for(let step=0;step<52;step++){
        const p=(left+right)/2;
        let coefficient=1,sum=0;
        for(let k=0;k<=n;k++){
          if(k>=x)sum+=coefficient*(p**k)*((1-p)**(n-k));
          coefficient*=((n-k)/(k+1));
        }
        if(sum<.025)left=p;else right=p;
      }
      return left;
    }
    function draw(){
      const {eligible:n,positive:x,treated,assessor,role}=row;
      const low=pct(lower(x,n),1),high=pct(1-lower(n-x,n),1);
      const controls=buttons('assessor','Assessment',D.response.map(r=>[r.id,r.assessor]),row.id);
      const dots=Array.from({length:treated},(_,i)=>`<circle cx="${12+16*(i%22)}" cy="${12+16*Math.floor(i/22)}" r="5.7"
        fill="${i<x?swatch[1]:i<n?'#7292b4':'#fff'}" stroke="${i<n?'none':'#7b725e'}" stroke-width="1.2"/>`).join('');
      const cells=`<section class="lr-plate">${heading('AZUR-1 · '+role+' analysis',x+' of '+n+' · '+pct(x,n))}
        <figure class="cr-fig">${art('0 0 360 120',x+' sustained responses, '+(n-x)+' other evaluable, '+(treated-n)+' outside the denominator.',dots)}
        <figcaption>One mark per treated participant. The groups are rearranged for each assessment. They do not track individuals across reviews.</figcaption></figure>
        <div class="cr-key"><span><i style="background:${swatch[1]}"></i>${x} sustained</span><span><i style="background:#7292b4"></i>${n-x} other evaluable</span>
        <span><i style="background:white;border:1px solid"></i>${treated-n} outside denominator</span></div>
        <p>${esc(row.note)}</p></section>`;
      const text=`<section>${heading(assessor,'Who had enough follow-up?')}
        <p>All ${treated} participants received study treatment. At the interim cutoff on 20 April 2026, ${n} were evaluable for this assessment. The endpoint was a clinical complete response sustained for 12 months (cCR12).</p>
        ${facts([['Observed cCR12',x+' / '+n+' = '+pct(x,n)],['Exact 95% interval',low+' to '+high],['US label · Table 13',row.lower+'% to '+row.upper+'%']])}
        ${row.noticeLower===null?'<p>Different assessors can identify different dates of complete response. The aggregate data cannot show how often they agreed on each patient.</p>':
        `<p>The FDA announcement prints ${row.noticeLower}% as its lower limit. The label and the two-sided Clopper–Pearson calculation agree at ${row.lower}% after rounding. The atlas retains the difference.</p>`}
        ${refs(row.refs)}</section>`;
      const course=`<section class="lr-box">${heading('Fictional follow-up','When does the year begin?')}
        <p>Start at the first assessment after the last dose that shows a complete clinical response. Suppose each assessment below still shows that response.</p>
        <div class="cr-months">${[0,4,8,12].map(m=>btn('month',m,m?'Month '+m:'First cCR',month===m)).join('')}</div>
        <div class="cr-progress"><span style="width:${month*100/12}%"></span></div>
        <p><b>${month===12?'Twelve months reached.':'Follow-up pending.'}</b> ${month===12?'In this example the clinical response meets the duration requirement. It cannot establish a pathological response or cure.':
        'Another '+(12-month)+' months of sustained response would be needed. An unfinished observation is different from a documented recurrence.'}</p></section>`;
      show(controls+panels(cells,text)+course+
        note('Change the clinical clock','ATOMIC starts follow-up at randomization after colon resection and asks about recurrence or death. A 12-month clinical response in the rectum cannot be compared with a disease-free survival hazard ratio.')+
        links(['trials/'+row.trial,'Read this analysis'],['labs/trials/c-atomic/c-azur-icr','Compare the trial clocks'],['downloads/e-ex-response','Recalculate both intervals']),
        assessor+'. '+x+' of '+n+'. '+low+' to '+high+'. Month '+month);
    }
    onPick=(key,v)=>{if(key==='assessor')row=byId(D.response,v);else month=+v;address(row.id,month);draw();};
    draw();
  }

  function blood(){
    const sets=D.visits.filter(v=>!D.visits.some(w=>v.series===w.series&&w.week<v.week));
    let series=from([...sets.map(r=>r.series),'landmark'],args[0]);
    const rows=()=>D.visits.filter(r=>r.series===series);
    let i=integer(args[1],1,rows().length,1),week=from([4,12],args[1]);
    function draw(){
      const menu=buttons('series','Example',[...sets.map(r=>[r.series,r.name]),['landmark','Who is eligible?']],series);
      if(series==='landmark'){
        const groups={prior:[],lost:[],missing:[],Detected:[],Undetected:[]};
        for(const r of D.landmarks){
          const key=r.eventWeek!==null&&r.eventWeek<=week?'prior':r.observedThrough<week?'lost':r['week'+week]||'missing';
          groups[key].push(r);
        }
        const n=groups.Detected.length+groups.Undetected.length;
        const labels=records=>records.map(x=>x.code).join(', ')||'None';
        const controls=buttons('landmark','Landmark week',[[4,'Week 4'],[12,'Week 12']],week);
        const start=`<section>${heading('After surgery · fictional series','Who reaches week '+week+'?')}
          <p>Start with ${D.landmarks.length} people. Select a visit, then retain people observed without recurrence at that point who have a valid draw.</p>
          ${facts([['Recurrence by the landmark',labels(groups.prior)],['Observation ended earlier',labels(groups.lost)],['Missing draw',labels(groups.missing)],['Included in the comparison',n+' of '+D.landmarks.length]])}</section>`;
        const results=['Detected','Undetected'].map(key=>{
          const group=groups[key];
          const events=group.filter(r=>r.eventWeek!==null);
          const unknown=group.filter(r=>r.eventWeek===null&&r.observedThrough<52);
          const clear=group.filter(r=>r.eventWeek===null&&r.observedThrough>=52);
          return `<section class="lr-box"><h3>${key} · ${group.length} people</h3>
            ${facts([['Later recurrence',labels(events)],['Event-free through week 52',labels(clear)],['Incomplete follow-up',labels(unknown)]])}</section>`;
        }).join('');
        const audit=D.landmarks.map(r=>`<li><span class="lr-tag">${r.code}</span><span>Week 4 · ${r.week4||'No result'}<br>Week 12 · ${r.week12||'No result'}</span>
          <b>${r.eventWeek?'Recurrence at week '+r.eventWeek:'Observed through week '+r.observedThrough}</b></li>`).join('');
        show(menu+controls+panels(start,`<div class="lr-stack">${results}</div>`)+
          note('Watch participant A','A had a positive draw at week 4 and relapsed at week 8. At week 12 the event is already past. A later landmark studies a different group. The fixed end at week 52 also leaves less follow-up time.')+
          edge('Inspect all fictional histories',`<ul class="cr-audit">${audit}</ul>`)+
          links(['chapter/18','Learn about landmarks'],['downloads/e-ex-blood','Repeat the analysis'],['labs/trials/c-galaxy/c-altair','Compare prognosis and intervention']),
          'Week '+week+'. '+n+' eligible. '+labels(groups.prior)+' already had recurrence.');
        return;
      }
      const entries=rows(),v=entries[i-1];
      const rail=`<section>${heading('Fictional reports',v.name)}
         <p class="lr-caption">Weeks since ${series==='escape'?'starting treatment':'surgery'}. Choose a visit to reveal the evidence available by then.</p>
         <ol class="cr-visits">${entries.map((x,j)=>`<li class="${j<i?'seen':''}">${btn('visit',j+1,'Week '+x.week,j+1===i)}
           <span>${j<i?esc(x.result):'Not yet revealed'}</span></li>`).join('')}</ol></section>`;
      const detail=`<section class="lr-plate">${heading('Week '+v.week,'What is known now?')}
        ${facts([['Plasma',v.result],['Other evidence',v.imaging]])}<p>${esc(v.interpretation)}</p>${refs(v.refs)}
        ${tools(btn('advance',1,i===entries.length?'Back to first visit':'Next visit'))}</section>`;
      show(menu+panels(rail,detail)+links(['cases/'+v.caseId,'Follow the related case'],['chapter/18','Read about sampling'],['labs/blood/landmark/4','Try the landmark analysis']),
        'Week '+v.week+'. '+v.result+'. '+v.imaging);
    }
    onPick=(key,v)=>{
      if(key==='series'){series=v;i=1;}
      if(key==='landmark')week=+v;
      if(key==='visit')i=+v;
      if(key==='advance')i=i%rows().length+1;
      address(series,series==='landmark'?week:i);draw();
    };
    draw();
  }

  function trials(){
    const prompts=D.trialReads;
    const first=byId(D.trials,args[0])||byId(D.trials,prompts[0].first);
    const related=prompts.find(r=>[r.first,r.second].includes(first.id));
    const partner=(related&&byId(D.trials,related.first===first.id?related.second:related.first))||
      D.trials.find(r=>r.id!==first.id&&sharedStudy(r,first))||
      D.trials.find(r=>r.id!==first.id&&r.setting===first.setting)||D.trials.find(r=>r.id!==first.id);
    let pair=[first,byId(D.trials,args[1])||partner];
    if(pair[0]===pair[1])pair[1]=partner;
    let open=args[2]==='open';
    function draw(){
      const [a,b]=pair;
      const guided=prompts.find(r=>[r.first,r.second].every(v=>pair.some(t=>t.id===v)));
      const common=sharedStudy(a,b);
      const key=common?(/^(NCT|ACTRN|UMIN)\d/.test(common)?'Shared registration · ':'Shared study · ')+common:'Check the study populations';
      const msg=common?'These reports share a study. A pooled analysis, repeat follow-up, another endpoint or a subgroup can include the same participants. Check who contributed before counting anyone twice.':
        'Different study records can still include some of the same people. Separate percentages do not measure a head-to-head treatment effect.';
      const compare=`<div class="lr-tools">${select('prompt','Worked comparisons',opt('','Select a comparison',!guided?'':null)+prompts.map((r,i)=>opt(r.id,(i+1)+' · '+r.question,guided?.id)).join(''))}
         ${btn('swap',1,'Swap reports')}</div>
        <div class="lr-duo lr-select-pair">${pair.map((row,i)=>choose('trial'+i,'Report '+(i?'B':'A'),D.trials,row.id,r=>r.study+' · '+r.endpoint)).join('')}</div>`;
      const guide=guided?`<section class="lr-comparison">${heading('Read the comparison',guided.question)}
        ${btn('why',1,open?'Hide explanation':'Show explanation',open)}
        ${open?`<p>${esc(guided.answer)}</p>${refs(guided.refs)}`:''}</section>`:'';
      const tag=i=>`<span class="lr-tag">${i?'B':'A'}</span>`;
      const labels=pair.map((r,i)=>`<div>${tag(i)} <b>${esc(r.study)}</b></div>`).join('');
      const identity=`<div class="lr-pair-head">${labels}</div>`;
      const fields=[
        ['Study and design',r=>r.registry+' · '+(/^\d/.test(r.phase)?'Phase ':'')+r.phase+' · '+r.design],
        ['Setting and biomarker',r=>r.setting+' · '+r.biomarker],['Eligibility and prior therapy',r=>r.population],
        ['Regimen',r=>r.regimen],['Comparator',r=>r.comparator],['Endpoint',r=>r.endpoint],
        ['Assessment',r=>r.assessment],['Timing',r=>r.cutoff],['Result or protocol status',r=>r.estimate],
        ['Uncertainty',r=>r.uncertainty],['Safety',r=>r.safety],['Limits',r=>r.limitation]
      ];
      const table=fields.map(([label,get])=>`<section class="lr-pair-row"><h3>${label}</h3><div>
        ${pair.map((r,i)=>`<p>${tag(i)} ${esc(get(r))}</p>`).join('')}</div></section>`).join('');
      const details=pair.map((r,i)=>`<div>${tag(i)} <a href="#trials/${r.id}">${esc(r.study)}</a>${refs(r.refs)}</div>`);
      show(compare+note(key,msg)+guide+identity+table+panels(...details)+
        links(['chapter/18','Read about trial endpoints'],['labs/response','Revisit AZUR-1'],['actions','Check US decisions']),a.study+'. '+b.study+'. '+key+(open&&guided?'. '+guided.answer:''));
    }
    onPick=(key,value)=>{
      if(key==='prompt'){
        const read=byId(prompts,value);
        if(read)pair=[byId(D.trials,read.first),byId(D.trials,read.second)];
      }
      if(key==='swap')pair.reverse();
      if(key.startsWith('trial')){
        const index=+key.slice(-1);
        if(pair[1-index].id===value)pair.reverse();
        else pair[index]=byId(D.trials,value);
      }
      open=key==='why'&&!open;
      address(...pair.map(r=>r.id),...(open?['open']:[]));
      draw();
    };
    draw();
  }

  const labs={screening,diagnostics,signaling,structures,cohorts,mixture,pelvis,response,blood,trials};
  labs[id]();
}
return {items,render,sharedStudy};
})();
