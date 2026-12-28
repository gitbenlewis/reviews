function structure([pdb,site]){
  const m=get(D.models,pdb)||D.models[1];
  const points=D.contacts.filter(c=>c.pdb===m.id).sort((a,b)=>a.residue-b.residue);
  const chosen=points.find(c=>String(c.residue)===site)||points.find(c=>c.residue===858);
  return `<div class="filters">
    ${dropdown('pdb','Chain A · gefitinib bound',D.models.map(x=>[x.id,x.id+' · '+x.variant]),m.id)}
    ${dropdown('site','Select a residue',points.map(c=>[String(c.residue),c.code+' '+c.residue+' · '+c.angstrom.toFixed(2)+' Å']),String(chosen.residue))}
    <button id="pocket" aria-pressed="false">Focus on contact</button><button id="resetModel">Reset view</button></div>
    <div class="pair model">
      <div class="stage"><canvas id="molecule" width="840" height="640" tabindex="0" aria-label="Rotatable EGFR alpha carbon trace with gefitinib and the selected residue. Drag or use arrow keys. A distance table follows."></canvas>
      <div class="legend"><span><i></i>Kinase trace</span><span><i></i>Gefitinib</span><span><i></i>${chosen.code} ${chosen.residue}</span></div>
      <p>Drag or use arrow keys to rotate. Use “Focus on contact” for the closest atom pair.</p></div>
      ${panel(eyebrow(m.id+' · '+m.variant)+'<h2>'+chosen.code+' '+chosen.residue+' to gefitinib</h2>'+
        '<strong class="metric">'+chosen.angstrom.toFixed(2)+' Å</strong><p>Shortest modeled heavy-atom distance, from '+chosen.atom+' in this residue to '+chosen.ligand_atom+' in '+m.ligand+'.</p>'+
        field('Structure','EGFR '+m.reference+', chain A. Resolution '+m.resolution.toFixed(2)+' Å. '+ref(m.sources))+
        field('Missing','No modeled residues at '+m.missing+'. Incomplete residues include '+m.partial+'. '+
          (m.without_ca?'Residue '+m.without_ca+' has no alpha carbon in the model. ':'')+'Gaps in the trace are intentional.')+
        field('Limit','This is an engineered kinase-domain construct. A short distance alone does not establish a bond, a change in affinity or a clinical effect.'))}
    </div>
    <details class="reveal"><summary>Atoms, distances and selection rule</summary>
    <p>The thin line follows modeled alpha carbons. Ligand bonds show connectivity without bond order. The selected side chain and backbone use heavy-atom positions. One angstrom (Å) is one ten-billionth of a meter.</p>
    <p>The menu includes all residues closer than 4.5 Å to gefitinib and modeled positions 719, 745, 790, 793, 797, 858 and 866 for orientation. Only 2ITO resolves position 866, beside a gap in the trace. When the selected position is absent from the next menu, the viewer returns to 858. Coordinates come from the Protein Data Bank under CC0.</p>
    ${wrapTable('Chain A · calculated distances',['Residue','Protein atom','Ligand atom','Å'],points.map(c=>[c.code+' '+c.residue,c.atom,c.ligand_atom,c.angstrom.toFixed(2)]))}${download('contacts.csv')}</details>
    ${labEnd('09',0,m.sources)}`;
}
function bindStructure(){
  const model=document.querySelector('#pdb'),site=document.querySelector('#site');
  model.onchange=()=>{
    const present=get(D.contacts,model.value+'-'+site.value);
    switchView('labs/structure/'+model.value+'/'+(present?site.value:'858'),'pdb');
  };
  site.onchange=()=>switchView('labs/structure/'+model.value+'/'+site.value,'site');
  const canvas=document.querySelector('#molecule'),ctx=canvas.getContext('2d');
  const coords=D.coordinates[model.value],{trace,ligand,bonds,side}=coords;
  const pick=side[site.value], c=get(D.contacts,model.value+'-'+site.value);
  const near=pick.find(a=>a[0]===c.atom),other=ligand.find(a=>a[0]===c.ligand_atom);
  const focus=document.querySelector('#pocket');
  let yaw=.5,pitch=-.2,close=false;
  const extent=[1,2,3].map(i=>trace.map(a=>a[i]));
  const center=extent.map(a=>(Math.min(...a)+Math.max(...a))/2);
  const radius=Math.max(...trace.map(a=>Math.hypot(...center.map((v,i)=>a[i+1]-v))));
  function draw(){
    const w=canvas.width,h=canvas.height;
    const origin=close?[1,2,3].map(i=>(near[i]+other[i])/2):center;
    const scale=Math.min(w,h)/(close?28:2.15*radius);
    const project=([name,x,y,z])=>{
      x-=origin[0];y-=origin[1];z-=origin[2];
      const a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw);
      return [w/2+a*scale,h/2-(y*Math.cos(pitch)-b*Math.sin(pitch))*scale,b*Math.cos(pitch)+y*Math.sin(pitch)];
    };
    function line(a,b,color,width){
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function dot(p,color,size){
      ctx.beginPath();ctx.arc(p[0],p[1],size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    ctx.clearRect(0,0,w,h);ctx.lineCap='round';
    const segments=[];
    for(let i=1;i<trace.length;i++){
      if(trace[i][0]!==trace[i-1][0]+1)continue;
      const a=project(trace[i-1]),b=project(trace[i]);
      segments.push([a,b,(a[2]+b[2])/2]);
    }
    segments.sort((a,b)=>a[2]-b[2]);
    for(const [a,b,z] of segments){
      ctx.globalAlpha=close?.22:Math.min(1,Math.max(.18,.56+z/(radius*1.6)));
      line(a,b,'#93e5d0',close?6:4.2);
    }
    ctx.globalAlpha=1;
    const color='#ffb27c', highlight='#f1eb85';
    for(const [i,j] of bonds)line(project(ligand[i]),project(ligand[j]),color,close?5:3.5);
    for(const a of ligand)dot(project(a),color,close?7:3.8);
    for(let i=0;i<pick.length;i++){
      const a=pick[i];
      for(let j=0;j<i;j++){
        const b=pick[j];
        if(Math.hypot(a[1]-b[1],a[2]-b[2],a[3]-b[3])<1.95)line(project(a),project(b),highlight,close?4:3);
      }
      dot(project(a),highlight,close?7:4);
    }
    const x=project(near),y=project(other);
    ctx.setLineDash([6,6]);line(x,y,'white',3);ctx.setLineDash([]);
    if(close){
      ctx.font='bold 21px Arial';
      for(const [a,p,sign] of [[near,x,-1],[other,y,1]]){
        const label=a[0],width=ctx.measureText(label).width;
        const lx=p[0]-width/2,ly=p[1]+sign*34;
        ctx.fillStyle='#102f37';ctx.fillRect(lx-5,ly-19,width+10,25);
        ctx.fillStyle='white';ctx.fillText(label,lx,ly);
      }
    }
  }
  focus.onclick=()=>{close=!close;focus.textContent=close?'Show whole domain':'Focus on contact';focus.setAttribute('aria-pressed',close);draw()};
  document.querySelector('#resetModel').onclick=()=>{yaw=.5;pitch=-.2;if(close)focus.click();else draw()};
  let drag=null;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw+=(e.clientX-drag[0])*.012;pitch+=(e.clientY-drag[1])*.012;
    drag=[e.clientX,e.clientY];draw();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();yaw+=e.key==='ArrowRight'?.16:e.key==='ArrowLeft'?-.16:0;
    pitch+=e.key==='ArrowUp'?-.16:e.key==='ArrowDown'?.16:0;draw();
  };
  draw();
}
