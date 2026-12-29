const matrixNames={raw:'Raw counts',balanced:'SCALE balanced',oe:'Local observed / expected'};
function structurePage() {
  return heading('04 · Genome structure','Hi-C & the 3D genome',
    'Change resolution on the same half-megabase of human chromosome 11. See which parts of a matrix survive balancing and a local correction for genomic distance.',cta('structure/matrix','Open contact lab'))+
    `<div class="layout"><div>
      <section class="panel"><div class="section-head"><div><span class="eyebrow">K562 · 5 kb bins</span><h2>Read one contact</h2></div>
      ${cite('ENCFF080DPJ')}</div>
      <div class="feature-map">${mapFigure('oe','preview')}
      <div><h3>The two ends matter</h3><p>Each square describes two positions. Symmetry displays the same pair twice away from the diagonal. The selected anchors of loop 1 touch the 80 kb example at just one end.</p>
      ${cta('structure/matrix/1','Inspect loop 1','outline')}</div></div>
      </section>
      ${cardTitle('What does a multiway assay add?','See one ordered observation projected into adjacent links and all possible pairs.','lab/X18')}
      <h2>Which structure assay?</h2>
      <p>This index starts from all ${D.structure.filter(a=>a.survey).length} entries in the 3D survey’s Table 1. It also includes targeted protocols, multiway contacts, imaging and computational comparisons. ${cite('t3','t4','nuc')}</p>
      ${link('assays/structure','Search and compare the index →')}
      <div class="method-sections">${uniq(D.structure.map(a=>a.group)).map(title=>{
        const items=D.structure.filter(a=>a.group===title);
        return details(title+' · '+items.length,`<p>${q(items[0].analysis)}</p>${methodLinks(items)}`,title==='Nucleosome-scale contacts');
      }).join('')}</div>
    </div><aside>${part('16 structure lessons',lessonList('D'))}${lineList([caseLine(D.cases[8]),caseLine(D.cases[9]),caseLine(D.cases[10])])}</aside></div>`;
}

function mapFigure(key,id=key) {
  return `<figure class="heat"><figcaption>${q(matrixNames[key])}</figcaption>
    <div class="mapbox"><canvas width="500" height="500" data-map="${key}" id="map-${id}" role="img" aria-label="${q(matrixNames[key])} matrix. Coordinates and values are available in the bin controls."></canvas></div>
    <div class="axis"><span>5.0</span><span>chr11 · Mb</span><span>5.5</span></div>
    <div class="legend ${key}"></div><div class="axis">${key==='oe'?'<span>0</span><span>1×</span><span>≥2×</span>':'<span>0</span><span>log(1 + value)</span><span class="max"></span>'}</div>
    </figure>`;
}

function scaleColor(f, neutral=false) {
  if (f===null) return '#858790';
  const ramp=neutral?[[45,92,164],[128,184,212],[249,248,236],[249,164,96],[172,44,62]]:
    [[247,246,234],[255,214,154],[238,133,80],[191,56,66],[80,25,62]];
  const t=Math.min(1,Math.max(0,f))*4, k=Math.min(3,Math.floor(t));
  const rgb=ramp[k].map((c,i)=>Math.round(c+(ramp[k+1][i]-c)*(t-k)));
  return 'rgb('+rgb.join(',')+')';
}
function paintMatrix(canvas,m,row,col,markLoops=true) {
  const key=canvas.dataset.map, fn=m[key];
  const c=canvas.getContext('2d'), size=canvas.width/m.n;
  let max=0;
  if (key!=='oe') {
    for(let i=0;i<m.n;i++) for(let j=i;j<m.n;j++) max=Math.max(max,fn(i,j)||0);
    canvas.closest('figure').querySelector('.max').textContent=fmt(max,key==='raw'?0:1);
  }
  for (let i=0;i<m.n;i++) for (let j=0;j<m.n;j++) {
    const v=fn(i,j);
    c.fillStyle=scaleColor(v===null?null:key==='oe'?v/2:Math.log1p(v)/Math.log1p(max),key==='oe');
    c.fillRect(j*size,i*size,size,size);
  }
  c.strokeStyle='#073f44';
  if (markLoops) for(const [i,j] of m.centers) {
    c.lineWidth=2;
    c.beginPath();
    c.arc((j+.5)*size,(i+.5)*size,Math.max(7,size),0,Math.PI*2);
    c.stroke();
  }
  c.beginPath();
  c.lineWidth=1.4;
  c.moveTo(0,(row+.5)*size); c.lineTo(500,(row+.5)*size);
  c.moveTo((col+.5)*size,0); c.lineTo((col+.5)*size,500);
  c.stroke();
  c.lineWidth=2.8;
  c.strokeStyle='#092635';
  c.strokeRect(col*size-2,row*size-2,size+4,size+4);
  c.strokeStyle='#fff'; c.lineWidth=1.2;
  c.strokeRect(col*size,row*size,size,size);
}
function contactLab() {
  return heading('Hi-C contact lab · K562','One region at two resolutions',
    'GRCh38 · chr11:5,000,001–5,500,000. Both axes run from 5.0 to 5.5 Mb. Rows increase downward and columns increase to the right.')+
    `<section class="panel">
      <div class="filters">
        <label>Bin size<select id="resolution"><option value="5000">5 kb</option><option value="10000">10 kb</option></select></label>
        <label>Row bin<select id="rowbin"></select></label><label>Column bin<select id="colbin"></select></label>
        <label class="inline"><input id="loopmarks" type="checkbox" checked> Outline loops</label>
        ${action('Reset view','reset-map')}
      </div>
      <div class="presets">${region.loops.map((_,i)=>action('Loop '+(i+1),'jump',i)).join('')}
        ${action('Swap endpoints','swap')} ${action('Export visible pairs ↓','map-save')}</div>
      <div class="map-switch" role="group" aria-label="Map to show">${Object.keys(matrixNames).map(k=>action(k==='balanced'?'Balanced':k==='oe'?'Local O/E':'Counts','map-type',k,`aria-pressed="${k==='raw'}"`)).join('')}</div>
      <div class="matrixset" data-active="raw">${Object.keys(matrixNames).map(k=>mapFigure(k)).join('')}</div>
      <p class="caption">Select any pixel or choose bins above. The crosshairs follow the same pair through all three maps. Circles indicate the midpoint bins of three published loops. Gray indicates a masked value. ${cite('ENCFF080DPJ','ENCFF134HIZ')}</p>
      <div id="matrix-values" aria-live="polite"></div>
      <div id="loop-check"></div>
      <div id="matrix-what"></div>
      ${details('Read the scales and calculation',`<p>The matrix records each unordered pair once. The heatmaps mirror the upper triangle for display. Raw and balanced color use a separate log(1 + value) scale up to each panel’s maximum. Local ratios use a linear 0–2 scale clipped at 2. The numerical inspector remains unclipped.</p>
      <p>Balanced = count / (SCALE row × SCALE column). For each separation the local expected value is the mean of valid balanced pixels on that diagonal, including recorded zeroes. Divide the selected balanced value by this mean. A missing or nonpositive factor masks a bin. A zero expectation has no defined ratio.</p>
      <p>The small window gives few observations at large separations. Use chromosome-wide background and replicate support for inference. The local ratio is an illustration of distance adjustment. ${cite('cool','fold','ENCFF080DPJ')}</p>`)}
    </section>
    <section class="panel"><h2>Three ways to summarize a matrix</h2>
      <div class="section-head"><h3>1 · Virtual viewpoint</h3><span class="tag">One row</span></div>
      <div id="viewpoint"></div><p class="caption">Each bar gives the raw contact count with the selected row bin. The outlined bar is the selected column. This is a slice through Hi-C. Capture experiments select different molecules.</p>
      <div class="section-head"><h3>2 · Contacts across a boundary</h3>
        <label>Span per side<select id="crosswin"><option value="20000">20 kb</option><option value="50000" selected>50 kb</option><option value="100000">100 kb</option></select></label></div>
      <div id="boundary"></div>
      <p class="caption">For each cut, average the square of balanced pixels linking the neighboring windows on opposite sides. A dip means fewer crossing contacts on this scale. Incomplete edge windows stay blank. This teaching statistic does not call domains. ${cite('cool','ENCFF173VDJ')}</p>
      <div class="section-head"><h3>3 · Aggregate loop signal</h3><span class="tag">Mean local O/E</span></div>
      <div id="pile"></div>
      ${details('Accessible bin and crossing values', '<div id="view-table"></div>')}
    </section>
    ${part('Which loop file belongs here?',loopTable()+`<p>Both annotations use analysis ENCAN264HBR. The alternative loop file ENCFF693XIL derives from ENCFF616PUW, a different map. We exclude that analysis from the overlay. ${cite('ENCFF693XIL','ENCFF616PUW')}</p>`)}
    <div class="actions">${cta('structure','Structure methods','outline')}${cta('locus','Back to 80 kb','outline')}${link('cases/anchors','Try the anchor case →')}</div>`;
}

function profileSvg(values,index,color,label) {
  const max=Math.max(...values.filter(v=>v!==null),1);
  const w=836/values.length;
  let bars=`<path d="M62 14V108H898" stroke="#a4bbbd" fill="none"/><text x="56" y="20" text-anchor="end">${fmt(max,max<100?1:0)}</text><text x="56" y="108" text-anchor="end">0</text>`;
  values.forEach((v,i)=>{
    if (v===null) return;
    const h=v/max*94;
    bars+=`<rect x="${62+w*i}" y="${108-h}" height="${h}" width="${w-.9}" fill="${color}" ${i===index?'stroke="#0a2032" stroke-width="2.5"':''}><title>${fmt(v,2)}</title></rect>`;
  });
  return svg(924,140,bars+'<text x="62" y="133">5.0 Mb</text><text x="898" y="133" text-anchor="end">5.5 Mb</text>',label,'profile');
}

function bindMap(loopIndex) {
  const bin=$('#resolution'), row=$('#rowbin'), col=$('#colbin'), radius=$('#crosswin'), show=$('#loopmarks');
  let m,chosen=region.loops[loopIndex]?loopIndex:0;
  const label=i=>displaySpan(m.start+i*m.binsize,m.start+(i+1)*m.binsize);
  function draw() {
    const a=+row.value,b=+col.value,d=Math.abs(b-a);
    for(const el of $$('canvas[data-map]')) paintMatrix(el,m,a,b,show.checked);
    for (const el of $$('[data-act="jump"]')) el.setAttribute('aria-pressed',String(m.centers[+el.dataset.key][0]===a&&m.centers[+el.dataset.key][1]===b));
    $('#matrix-values').innerHTML=stats([['Bin separation',fmt(d*m.binsize)+' bp'],['Raw counts',fmt(m.raw(a,b))],
      ['Balanced',fmt(m.balanced(a,b),2)],['Local expected',fmt(m.expected[d],2)],['Observed / expected',m.oe(a,b)===null?'—':fmt(m.oe(a,b),3)+'×']]);
    const index=m.centers.findIndex(([i,j])=>i===Math.min(a,b)&&j===Math.max(a,b));
    const check=$('#loop-check');
    check.replaceChildren();
    if (index>=0) {
      const [s,e]=region.loops[index], width=e-s;
      const note=width===m.binsize?'The selected raw pixel matches the original anchor intervals.':
        `These ${m.binsize/1000} kb bins contain the anchor midpoints. Their boundaries differ from the original intervals. ${link('structure/matrix/'+(index+1),'Inspect at '+width/1000+' kb →')}`;
      check.innerHTML=`<p><strong>Loop ${index+1}</strong> · The source reports ${fmt(region.loopObserved[index])} contacts between two ${width/1000} kb anchors. ${note} ${cite('ENCFF134HIZ')}</p>`;
    }
    $('#matrix-what').innerHTML=callout('What changed?',
      `The ${m.binsize/1000} kb matrix has ${m.n} bins per axis and ${fmt(m.count)} raw contacts in its upper triangle, including the diagonal. This total is preserved at both resolutions. Balancing changes each pixel using the two SCALE factors (${fmt(m.scale[a],4)} and ${fmt(m.scale[b],4)}). The local expectation uses ${m.n-d} possible pairs at this separation.${d===0?' Both endpoints fall within one bin. Their true genomic separation can be nonzero.':''}`);
    const counts=Array.from({length:m.n},(_,j)=>m.raw(a,j));
    const across=counts.map((_,i)=>m.crossing(i,+radius.value/m.binsize));
    $('#viewpoint').innerHTML=profileSvg(counts,b,'#20827b','Raw counts from row '+label(a));
    $('#boundary').innerHTML=profileSvg(across,b,'#786595','Mean balanced contact across each valid cut');
    let pile='';
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) {
      const value=m.aggregate(j,i);
      pile+=`<div style="background:${scaleColor(value===null?null:value/2,true)};color:${value>1.7||value<.3?'white':'#0a2032'}">${fmt(value,2)}</div>`;
    }
    $('#pile').innerHTML=`<div class="feature-map"><div class="pile" aria-label="Mean observed over expected in five by five neighborhoods">${pile}</div>
      <p>Center each square on a loop’s midpoint bins. Average corresponding pixels for these ${m.centers.length} selected loops. The central mean is <b>${fmt(m.aggregate(0,0),2)}×</b>. Each step is ${m.binsize/1000} kb. This selected sample cannot estimate genome-wide loop enrichment. ${cite('cool','ENCFF134HIZ')}</p></div>`;
    $('#view-table').innerHTML=table(['Column · 1-based','Raw','Balanced','Local O/E','Crossing mean at left edge'],
      counts.map((v,j)=>[label(j),fmt(v),fmt(m.balanced(a,j),3),fmt(m.oe(a,j),3),fmt(across[j],3)]),'Viewpoint and boundary values');
  }
  function jump(index) {
    chosen=index;
    [row.value,col.value]=m.centers[index].map(String);
    draw();
  }
  function changeResolution(keep=false) {
    const previous=m, old=[+row.value,+col.value];
    m=calc.matrix(+bin.value);
    const options=Array.from({length:m.n},(_,j)=>[j,label(j)]);
    row.innerHTML=col.innerHTML=choices(options,0);
    const match=previous?.centers.findIndex(([i,j])=>Math.min(...old)===i&&Math.max(...old)===j);
    if (keep && previous && match<0) {
      [row.value,col.value]=old.map(k=>String(m.locate(previous.start+(k+.5)*previous.binsize)));
      draw();
    } else {
      if (keep && match>=0 && old[0]>old[1]) {
        chosen=match;
        [col.value,row.value]=m.centers[match].map(String);
        draw();
      } else jump(keep&&match>=0?match:chosen);
    }
  }
  for (const button of $$('[data-act="map-type"]')) button.onclick=()=>{
    $('.matrixset').dataset.active=button.dataset.key;
    for (const el of $$('[data-act="map-type"]')) el.setAttribute('aria-pressed',String(button===el));
  };
  bin.onchange=()=>changeResolution(true);
  row.onchange=col.onchange=show.onchange=radius.onchange=draw;
  for(const b of $$('[data-act="jump"]')) b.onclick=()=>jump(+b.dataset.key);
  $('[data-act="swap"]').onclick=()=>{[row.value,col.value]=[col.value,row.value];draw();};
  $('[data-act="reset-map"]').onclick=()=>{chosen=0;$('[data-act="map-type"]').click();bin.value='5000';radius.value='50000';show.checked=true;changeResolution();};
  $('[data-act="map-save"]').onclick=()=>{
    const entries=m.triangle.flatMap((r,i)=>r.map((v,d)=>[m.source,m.chrom,m.binsize,m.start+i*m.binsize,m.start+(i+d)*m.binsize,v,m.balanced(i,i+d),m.expected[d],m.oe(i,i+d)]));
    downloadCsv('K562-HiC-'+m.binsize+'.csv',['File','Chrom','Bin size','Row start BED','Column start BED','Raw','Balanced','Local expected','Local O/E'],entries);
  };
  for(const el of $$('canvas[data-map]')) el.onclick=e=>{
    const r=el.getBoundingClientRect();
    row.value=String(Math.min(m.n-1,Math.floor(m.n*(e.clientY-r.top)/r.height)));
    col.value=String(Math.min(m.n-1,Math.floor(m.n*(e.clientX-r.left)/r.width)));
    draw();
  };
  if (region.loops[loopIndex]) {
    const [s,e]=region.loops[loopIndex];
    bin.value=String(e-s);
  }
  changeResolution();
}

function projection() {
  return `<section class="panel projection">
    <h2>One observation, two counting rules</h2>
    <div class="filters"><label>Distinct fragments in the ordered event
      <select id="event-order">${choices([2,3,4,5].map(i=>[i,i+' fragments']),5)}</select></label>
      ${action('Reset','reset-event')}</div>
    <div id="projected" aria-live="polite"></div>
    <p class="caption">Mathematical illustration. Letters represent distinct positions in the recorded order, independent of spatial distance or genomic order. No contact frequencies are simulated. ${cite('multi','pore')}</p>
    </section>`;
}
function bindProjection() {
  const control=$('#event-order');
  function draw() {
    const n=+control.value;
    const points=Array.from({length:n},(_,i)=>{
      const angle=i*2*Math.PI/n-Math.PI/2;
      return [110+77*Math.cos(angle),106+77*Math.sin(angle),'ABCDE'[i]];
    });
    function view(all) {
      const links=[];
      let lines='', nodes='';
      points.forEach(([x,y,letter],i)=>{
        for (let j=i+1;j<(all?n:Math.min(i+2,n));j++) {
          const [u,v,last]=points[j];
          links.push(letter+'–'+last);
          const adjacent=j===i+1;
          lines+=`<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${adjacent?'#126759':'#b05420'}" stroke-width="3" ${adjacent?'':'stroke-dasharray="5 4"'}/>`;
        }
        nodes+=`<circle cx="${x}" cy="${y}" r="17" fill="#0a2032"/><text x="${x}" y="${y+5}" fill="#fff" font-size="16" text-anchor="middle">${letter}</text>`;
      });
      const title=(all?'All pairs':'Neighbors')+' · '+links.length;
      return `<div><h3>${title}</h3>${svg(220,212,lines+nodes,title+' from one observation. '+links.join(', '))}<p class="caption">${links.join('  ·  ')}</p></div>`;
    }
    const total=scores.X18[n-2], extra=total-(n-1);
    $('#projected').innerHTML=`<div class="pair">${view(false)}${view(true)}</div>`+
      callout('What changed?',extra?`The ${n-1} solid links connect immediate neighbors along the read. Projecting all pairs adds ${extra} dashed ${extra===1?'link':'links'}. Giving each projected pair a weight of 1/${total} keeps the event’s total weight at one. The pairs still come from one event.`:
        'Two fragments give one link under both rules. For a complex without a measured order, a nearest-neighbor walk is undefined.');
  }
  control.onchange=draw;
  $('[data-act="reset-event"]').onclick=()=>{control.value='5';draw();};
  draw();
}
