function ring(n,d,label) {
  const frac=d?n/d:0;
  return `<div class="ratio"><svg viewBox="0 0 144 144" aria-hidden="true">
  <circle cx="72" cy="72" r="63" fill="none" stroke="var(--tint)" stroke-width="11"/>
  <circle cx="72" cy="72" r="63" fill="none" transform="rotate(-90 72 72)" stroke="var(--clay)" stroke-width="11" stroke-dasharray="${frac*100} 100" pathLength="100"/>
  </svg><div class="metric${d?'':' undefined'}">${pct(n,d)}</div></div>
  <div class="ratioLabel"><strong>${num(n)} <i>of</i> ${num(d)}</strong><span>${esc(label)}</span></div>`;
}
function overviewCount(state='all',route='home'){
  const only=state==='malignant', n=count('mec'),d=count(only?'malignant':'all');
  return `<section class="primer" id="counts"><div><div class="tag line">Tumor frequency</div>
   <h2>One series, two reference populations</h2>
   <p>The published table rounds these proportions to 9% and 26%. The estimates here use the reported counts. The series excluded recurrences, duplicates and tumors of the sinonasal region, nose and trachea. ${cite('series')}</p>
   ${route!=='chapter/G03'?anchor('chapter/G03','Selection criteria'):anchor('labs/X01','Data and analysis')}</div>
   <div class="chooser"><div class="switch" aria-label="Choose a denominator" role="group">
    ${chip(route+'/all','All tumors',!only)}${chip(route+'/malignant','Malignant only',only)}
   </div><div class="ratioRow" role="status">${ring(n,d,only?'malignant tumors':'salivary gland tumors')}</div>
   <div class="small">${only?'Excludes '+num(count('benign'))+' benign tumors':'Includes benign and malignant tumors'} · Table 1 ${cite('series')}</div></div></section>`;
}
function ducts(type){
  const emc=type==='emc';
  function layer(total,r,x,y,color,size,offset=0){
    return Array.from({length:total},(_,i)=>{
      const deg=i*360/total+offset, angle=deg*Math.PI/180, cx=x+r*Math.cos(angle),cy=y+r*Math.sin(angle);
      return `<g transform="translate(${cx} ${cy}) rotate(${deg})"><ellipse rx="${size}" ry="${size*.74}" fill="${color}" stroke="#685570" stroke-width=".7"/><ellipse cx="1" rx="${size*.42}" ry="${size*.34}" fill="#654764"/><circle cx="2" cy="1" r="1.5" fill="#f2c8cb"/></g>`;
    }).join('');
  }
  return `<svg class="tissue" viewBox="0 0 360 238" role="img" aria-label="${emc?'Inner pink ductal cells and outer clear myoepithelial cells surround a lumen.':'Large pink apocrine cells form a crowded duct, with debris in the center.'}">
  <rect width="360" height="238" rx="8" fill="#efe3db"/>
  ${Array.from({length:49},(_,i)=>`<path stroke="#d9b9ba" fill="none" opacity=".68" d="M-10 ${i*6-30} q60 -41 132 0t150 0t109 5"/>`).join('')}
  ${[[-5,59],[337,202],[180,119]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="93" fill="#fffcf3" stroke="#926d78" stroke-width="2"/>
    ${emc?layer(19,71,x,y,'#faf5e2',18)+layer(15,42,x,y,'#edb1b2',13):layer(15,71,x,y,'#e99f92',22,5)+layer(9,38,x,y,'#efada3',19)+layer(7,9,x,y,'#d69284',6)}
    `).join('')}</svg>`;
}
function twoReports(id){
  const emc=id!=='sdc';
  return `<section class="panel split"><div><div class="tag">Fictional reports · Both HRAS <span class="allele">p.Q61R</span></div>
   <div class="switch">${chip('hras/emc','Report A',emc)}${chip('hras/sdc','Report B',!emc)}</div>
   ${ducts(emc?'emc':'sdc')}<p class="small">${emc?'Two layers around a central lumen':'A crowded duct with large granular cells'} ${cite(emc?'emc':'sdc who')}</p></div>
   <div><h2>${emc?'Two cell layers':'Apocrine features'}</h2>
    <p>${emc?'A small inner duct is surrounded by clear myoepithelial cells. The outer cells stain for p63.':'Large cells have abundant pink cytoplasm and prominent nucleoli. Androgen receptor staining is strong.'}</p>
    <p>Histologic context for the variant</p>
    <details><summary>Reveal the diagnosis</summary><p><b>${emc?'Epithelial–myoepithelial carcinoma (EMC)':'Salivary duct carcinoma (SDC)'}</b></p>
     <p>${emc?'The nested pattern and the distribution of the two cell types support this diagnosis. A Q61R stain cannot test every HRAS allele.':'Ductal architecture and the apocrine appearance matter. A concurrent PIK3CA finding would not make the lesion an EMC.'} ${cite(emc?'emc urano':'sdc origin')}</p>${anchor(emc?'chapter/H02':'chapter/H03','Read the pathology')}</details>
    ${anchor('chapter/H06','Review the tipifarnib cohort')}</div></section>`;
}
function tipSummary(){
  const total=count('eval');
  return `<section class="panel"><div class="tag">Tipifarnib · Salivary cohort · 6 Jan 2020</div><h2>Participants with evaluable scans</h2>
  <p>${count('protocol')} on protocol and ${count('access')} through individual access made ${count('tip')} treated participants. One person had bone-only disease that could not be assessed centrally. ${cite('hanna tipreg')}</p>
  <div class="outcomes">${['pr','sd','pd'].map(k=>`<div><strong>${count(k)}/${total}</strong><div>${get('cohorts',k).label}</div><span>${pct(count(k),total)}</span></div>`).join('')}</div>
  <p>Only the partial response counts toward objective response here. The study lacked a concurrent control. ${cite('hanna recist')}</p></section>`;
}
