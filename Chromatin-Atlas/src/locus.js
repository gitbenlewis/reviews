const region = D.locus;
const colors = ['#087e78','#ba521e','#455dac','#955b98','#567b32'];
const sampleNames=['ENCFF750NZN','ENCFF610YDF'];

function areaPath(track,left,right,width,base,height,max) {
  const value=track.values, step=region.signalStep;
  const begin=Math.max(0,Math.floor((left-region.start)/step));
  const finish=Math.min(value.length,Math.ceil((right-region.start)/step));
  const x=pos => Math.max(0,Math.min(width,width*(pos-left)/(right-left))).toFixed(2);
  let path='';
  for (let i=begin;i<finish;i++) {
    const start=region.start+i*step;
    const y=(base-value[i]*height/max).toFixed(2);
    path+=`${i===begin?'M0 '+base:''}V${y}H${x(start+step)}`;
  }
  return path+`V${base}H0Z`;
}

const hbg1=region.genes.find(g=>g.name==='HBG1');
const atac=region.tracks[0];
const hbgPeaks=atac.peaks.filter(p=>p[0]<hbg1.end&&p[1]>hbg1.start);
const edgePeak=hbgPeaks.find(p=>calc.summit(p)>=hbg1.end);

function boundaryPlot() {
  const start=Math.floor(hbg1.start/100)*100, end=Math.ceil(edgePeak[1]/100)*100;
  const x=p=>15+390*(p-start)/(end-start);
  const limit=Math.ceil(Math.max(...atac.values.slice((start-region.start)/100,(end-region.start)/100)));
  const shape=areaPath(atac,start,end,390,127,71,limit);
  return svg(420,257,`
    <text x="15" y="23">ATAC-seq · 100 bp means</text>
    <text x="405" y="23" text-anchor="end">0–${limit}× control</text>
    <path fill="#87dfc9" opacity=".75" transform="translate(15 0)" d="${shape}"/>
    <path d="M15 127H405" stroke="#a0cabe"/>
    <text x="15" y="155">Peak intervals</text>
    ${hbgPeaks.map(p=>`<rect x="${x(p[0])}" y="141" width="${x(p[1])-x(p[0])}" height="14" fill="#90e5d2" rx="2"/>
      <path d="M${x(calc.summit(p))} 135v26" stroke="#ffb587" stroke-width="4"/>`).join('')}
    <path d="M${x(hbg1.end)} 36V204" stroke="#fff" stroke-dasharray="4 4"/>
    <path d="M${x(hbg1.start)} 201H${x(hbg1.end)}m${x(hbg1.start)-x(hbg1.end)+12} -8l-12 8 12 8" fill="none" stroke="#f7faf5" stroke-width="3"/>
    <text x="15" y="188">HBG1 · reverse strand</text>
    <text x="${x(hbg1.end)-8}" y="188" text-anchor="end">Start</text>
    <text x="15" y="240">${fmt(start+1)}</text>
    <text x="405" y="240" text-anchor="end">${fmt(end)} bp</text>`,
    'HBG1 on chromosome 11. Two ATAC intervals overlap the transcript. One summit lies inside it and the other is 102 bp upstream.');
}

function miniTracks() {
  return region.tracks.map((t,i)=>{
    const limit=Math.ceil(Math.max(...t.values));
    const path=areaPath(t,region.start,region.end,910,41,38,limit);
    const href=i===0?'accessibility/atac':i<4?'histones/'+t.title:'lesson/A08';
    return `<div class="tinytrack" style="--track:${colors[i]}"><span>${link(href,t.title)}<small>0–${limit}×</small></span>
      <svg viewBox="0 0 910 43" preserveAspectRatio="none" role="img" aria-label="${q(t.title)}, maximum ${fmt(Math.max(...t.values),2)} fold over control"><path d="${path}"/></svg></div>`;
  }).join('');
}
function summitPlot() {
  const [s,e]=region.tracks[0].peaks[0];
  const points=scores.X02;
  const coord=p=>22+456*(p-s)/(e-s);
  return svg(500,110,`<rect x="22" y="48" width="456" height="14" rx="4" fill="#bfe4da"/>
    ${points.map((p,i)=>`<path d="M${coord(p)} 35v35" stroke="#00756e" stroke-width="3"/>
    <text x="${coord(p)}" y="24" text-anchor="middle">+${p-s}</text>`).join('')}
    <text x="22" y="94">${fmt(s)}</text><text x="478" y="94" text-anchor="end">${fmt(e)} (excluded)</text>`,
    'Zero-based ATAC span with summit offsets of '+points.map(v=>v-s).join(', ')+' bases.');
}

function locusPage() {
  return heading('Genome browser · K562','The β-globin neighborhood',
    'Two K562 ATAC-seq intervals overlap HBG1. Only one summit falls inside its transcript. The change comes from the overlap rule applied to the same peak file.')+
    `<section class="panel locusbox">
      <div class="plotbar"><span class="badge">GRCh38</span><b id="range-label"></b>${action('Reset view','locus-reset')}</div>
      <div class="filters" id="locus-tools">
        <label>View<select id="window">${choices([['all','Full 80 kb'],...region.genes.map(g=>[g.name,g.name+' · 12 kb'])],'all')}</select></label>
        <label>Coordinates<select id="coords"><option value="1">One-based inclusive</option><option value="0">BED · half-open</option></select></label>
        <label>Intervals<select id="calls"><option value="calls">Original peak calls</option><option value="summits">Summits only</option><option value="union">Merged coverage</option>
          <option disabled>Fragments · unavailable</option><option disabled>Insertion ends · unavailable</option></select></label>
        <label>Signal scale<select id="yscale"><option value="per">Per track</option><option value="same">Common</option></select></label>
      </div>
      <fieldset class="checkset" id="layers"><legend>Show layers</legend>
      ${[...region.tracks.map(t=>t.title),'CpG calls','Hi-C anchors'].map((t,i)=>
        `<label><input type="checkbox" value="${i}" checked>${q(t)}</label>`).join('')}
        <label title="Different reference genome"><input type="checkbox" disabled>RRBS · hg19</label>
      </fieldset>
      <p id="boundary-result" class="caption"></p>
      <p class="caption">Fold change over control · 100 bp means · peaks below signal · thin bars mark summits. Blue bars mark loop anchors. Each arc joins anchor midpoints, with an arrow for a partner outside the view.</p>
      <div class="scroll landscape" role="region" aria-label="Aligned tracks, scroll horizontally for detail" tabindex="0" id="browser"></div>
      <div id="selection"></div>
      <p id="changed" class="caption" aria-live="polite"></p>
      ${details('Unavailable layers',`<p>The RRBS file is on hg19. This window uses GRCh38. Realignment or checked remapping and sequence validation are required. The peak files do not contain the fragment pairs or raw insertion ends needed for cut-site or fragment-length displays. ${cite('ENCFF001TOL','uc','eAT')}</p>`)}
      </section>
      <section class="grid2">
        ${part('Overlap among tracks',`<p>ATAC and H3K27ac cover <strong>${fmt(calc.bp(calc.shared))} shared bases</strong> across the full 80 kb. Adding H3K4me3 leaves ${fmt(calc.bp(calc.triple))}. These are intersections of published call sets. ${cite('ENCFF333TAT','ENCFF038DDS','ENCFF909PMV')}</p>${cta('lab/X20','Reproduce the overlap','outline')}`)}
        ${part('Evidence for regulation',`<p>These K562 experiments share a cell-line label and assembly. They can differ in passage, sample handling and cell composition. A controlled perturbation with a reproducible target RNA response would address the proposed link. ${cite('abc','k562')}</p>${cta('cases/regulation','Regulatory evidence at the globin locus','outline')}`)}
      </section>
      <h2>Read the underlying records</h2>
      ${details('Transcripts and start sites',table(['Name','Canonical transcript','Strand','Span · BED','TSS · 1-based','Type'],
        region.genes.map(g=>[g.name,g.id,g.strand===-1?'−':'+',bedSpan(g.start,g.end),fmt(g.strand===-1?g.end:g.start+1),q(g.type.replaceAll('_',' '))]),'Canonical transcripts')+
        `<p>Ensembl 116. The drawing shows transcript extents, not exon structure or expression. ${cite('ens','glob')}</p>`)}
      ${details('Full-window peak calls and summit offsets',table(['Track','Peak name','Span · BED','Strand','Summit +bp','Signal','File'],
        region.tracks.flatMap((t,i)=>t.peaks.map((row,j)=>[q(t.title),action(row[2]==='.'?'Row '+(j+1):row[2],'peak',i+'-'+j),
          bedSpan(row[0],row[1]),q(row[4]),row[8]<0?'—':row[8],row[5],cite(t.id)])),'Original peak calls'))}
      ${details('Sample provenance and track summaries',table(['Track','Experiment','Peak file','Signal file','Calls','Bases in union'],
        region.tracks.map((t,i)=>[q(t.title),D.files.files[t.id].experiment+cite(D.files.files[t.id].experiment),
        t.id+cite(t.id),t.signal+cite(t.signal),t.peaks.length,fmt(calc.bp(calc.unions[i]))]),'Peak and signal file provenance')+
        `<p>All displayed profiles use length-weighted signal means within fixed 100 bp bins. File-specific controls and target recovery differ. Click a citation for the source fields, replicates and parent records. ${cite('fmt','uc')}</p>`)}
      ${details('Contact anchors and domains',loopTable())}
      <div class="actions">${cta('methylation/compare','Inspect every CpG','outline')}${cta('structure/matrix','Extend to the 500 kb matrix','outline')}${link('downloads','Download the tables')}</div>`;
}

function loopTable() {
  return table(['Loop','Left anchor · BED','Right anchor · BED','In 80 kb','Observed','Inspect'],region.loops.map(([s,e,a,b],i)=>
    [i+1,bedSpan(s,e),bedSpan(a,b),[calc.overlaps(s,e)?'Left':'',calc.overlaps(a,b)?'Right':''].filter(Boolean).join(' + '),fmt(region.loopObserved[i]),link('structure/matrix/'+(i+1),'View at '+(e-s)/1000+' kb')]),'Loop endpoints')+
    `<p>Three domain spans · ${region.domains.map(r=>bedSpan(...r)).join(' · ')}. Both exports use ENCFF080DPJ as their parent. ${cite('ENCFF134HIZ','ENCFF173VDJ','ENCFF080DPJ')}</p>`;
}

function bindLocus() {
  const leftPad=128, width=884;
  let left, right, mode, span, shown, selected=0, selectedBin=null, selectedPeak=null;
  const plot=$('#browser');
  function draw() {
    const gene=region.genes.find(g=>g.name===$('#window').value);
    left=gene?Math.max(region.start,Math.min(region.end-12000,Math.round((gene.start+gene.end-12000)/200)*100)):region.start;
    right=gene?left+12000:region.end;
    mode=$('#calls').value;
    const common=$('#yscale').value==='same';
    span=$('#coords').value==='1'?displaySpan:bedSpan;
    $('#range-label').textContent='chr11 · '+span(left,right)+' · '+fmt((right-left)/1000)+' kb';
    shown=$$('#layers input:not(:disabled)').map(b=>b.checked);
    const vis=(s,e)=>s<right && e>left;
    const position=p=>fmt(p+(span===displaySpan?1:0));
    const showBoundary=shown[0]&&vis(hbg1.start,hbg1.end)&&mode!=='union';
    $('#boundary-result').hidden=!showBoundary;
    if(showBoundary) {
      const n=hbgPeaks.filter(p=>mode!=='summits'||(calc.summit(p)>=hbg1.start&&calc.summit(p)<hbg1.end)).length;
      $('#boundary-result').innerHTML=`<b>HBG1 · ${n} ${mode==='summits'?'summit inside':'overlapping intervals'}</b> · ${span(hbg1.start,hbg1.end)} · ${hbg1.id}. The reverse-strand transcript starts at ${position(hbg1.end-1)}. ${edgePeak[2]} spans ${span(...edgePeak)}, but its summit at ${position(calc.summit(edgePeak))} lies 102 bp upstream. <a class="evidence-link" href="${q(sourceIndex[atac.id].url)}">${atac.id}</a> · pseudoreplicated peaks ${cite('ens',atac.id)}`;
    }
    const x=pos=>leftPad+width*(pos-left)/(right-left);
    const clip=pos=>Math.max(leftPad,Math.min(leftPad+width,x(pos)));
    let y=78;
    const callSet=region.tracks.map((t,i)=>mode==='union'?calc.merge(t.peaks,left,right):
      t.peaks.filter(row=>vis(...row)&&(mode!=='summits'||(calc.summit(row)>=left&&calc.summit(row)<right))));
    let shapes='', lines='';
    const textAt=(a,b,t,cls='',anchor='start')=>`<text x="${a}" y="${b}" class="${cls}" text-anchor="${anchor}">${q(t)}</text>`;
    shapes+=textAt(4,23,'chr11 · bp','label')+textAt(4,57,'Transcripts','label');
    for (const [i,g] of region.genes.entries()) {
      if (!vis(g.start,g.end)) continue;
      const p=clip(g.start),w=clip(g.end)-p;
      shapes+=`<g><title>${g.name} · ${span(g.start,g.end)} · ${g.id}</title>
        <rect x="${p}" y="49" width="${Math.max(w,1)}" height="6" rx="2" fill="#375e74"/>
        <path d="M${p+5} 46l-6 6 6 6" fill="none" stroke="#375e74" stroke-width="2"/>
        ${textAt(p+w/2,i===1?71:44,g.name,'gene','middle')}</g>`;
    }
    const max=Math.ceil(Math.max(...region.tracks.map(t=>Math.max(...t.values))));
    region.tracks.forEach((t,i)=>{
      if (!shown[i]) return;
      const limit=common?max:Math.ceil(Math.max(...t.values)), color=colors[i];
      const path=areaPath(t,left,right,width,y+44,42,limit);
      shapes+=textAt(4,y+19,t.title,'label')+textAt(4,y+38,'0–'+limit+'×','sub');
      shapes+=`<path d="${path}" transform="translate(${leftPad} 0)" fill="${color}" fill-opacity=".85" stroke="${color}" stroke-width=".75"/>
        <rect x="${leftPad}" y="${y}" width="${width}" height="44" fill="transparent" class="profilehit" data-profile="${i}"><title>Select a 100 bp bin in ${q(t.title)}</title></rect>`;
      const bottoms=[];
      callSet[i].forEach((row,j)=>{
        const summit=mode==='union'?null:calc.summit(row);
        const x1=mode==='summits'?clip(summit)-3:clip(row[0]), x2=mode==='summits'?x1+6:clip(row[1]);
        let lane=bottoms.findIndex(v=>v+1<x1);
        if (lane===-1) lane=bottoms.length;
        bottoms[lane]=x2;
        const a=y+49+lane*8;
        shapes+=`<g class="hit" data-interval="${i}-${j}"><title>${q(t.title)} · ${span(...row)}${summit===null?'':' · summit '+position(summit)}</title>
          <rect x="${x1}" y="${a}" width="${Math.max(2,x2-x1)}" height="6" fill="${color}" rx="1"/>
          ${summit!==null&&vis(summit,summit+1)?`<path d="M${x(summit)} ${a-1}v8" stroke="#0a2032" stroke-width="1.6"/>`:''}</g>`;
      });
      if (!callSet[i].length) shapes+=textAt(leftPad+4,y+57,mode==='summits'?'No summit in view':'No calls in view','sub');
      y+=63+Math.max(1,bottoms.length)*8;
    });
    if (shown[5]) {
      sampleNames.forEach((id,i)=>{
        shapes+=textAt(4,y+17,'WGBS '+(i?'B':'A'),'label')+textAt(4,y+36,'0–100%','sub');
        let dots='';
        for (const [pos,,strand,depth,pct] of D.wgbs[id]) if (pos>=left&&pos<right)
          dots+=`<circle cx="${x(pos)}" cy="${y+35-pct*.3}" r="1.8" fill="${strand==='+'?'#4766af':'#c66535'}" fill-opacity=".64"><title>${fmt(pos)} BED · ${strand} · ${depth} reads · ${pct}%</title></circle>`;
        shapes+=dots;
        y+=48;
      });
    }
    if (shown[6]) {
      shapes+=textAt(4,y+21,'Hi-C','label');
      let visibleLoops=0;
      region.loops.forEach(([s,e,t,u],j)=>{
        if (!vis(s,e)&&!vis(t,u)) return;
        const base=y+33;
        const p=clip((s+e)/2),b=clip((t+u)/2);
        const anchors=[[s,e],[t,u]].filter(a=>vis(...a));
        const outside=!vis(s,e)?'← outside':!vis(t,u)?'outside →':'';
        shapes+=`<g><title>Loop ${j+1} · ${bedSpan(s,e)} × ${bedSpan(t,u)}</title>
          ${textAt(92,base-7,'L'+(j+1),'gene')}
          <path d="M${p} ${base} Q${(p+b)/2} ${base-46} ${b} ${base}" stroke="#48559a" stroke-width="2" fill="none"/>
          ${anchors.map(([a,z])=>`<rect x="${clip(a)}" y="${base-3}" width="${clip(z)-clip(a)}" height="6" rx="2" fill="#48559a"/>`).join('')}
          ${outside?textAt(!vis(s,e)?leftPad+5:leftPad+width-5,base-(b-p<200?29:14),outside,'sub',!vis(s,e)?'start':'end'):''}</g>`;
        visibleLoops++;
        y+=42;
      });
      if (!visibleLoops) {
        shapes+=textAt(leftPad+4,y+21,'No published loop anchor overlaps this view','sub');
        y+=35;
      }
      y+=4;
      shapes+=textAt(4,y+16,'Domains','label');
      region.domains.forEach(([s,e],i)=>{
        if (vis(s,e)) shapes+=`<rect x="${clip(s)}" y="${y+i*8}" width="${clip(e)-clip(s)}" height="4" fill="#8d99bc"/>`;
      });
      y+=32;
    }
    for (let j=0;j<=4;j++) {
      const pos=left+(right-left)*j/4;
      lines+=`<path d="M${x(pos)} 29V${y}" stroke="#dce4e1" stroke-dasharray="3 3"/>`+
        textAt(x(pos),22,fmt(pos+(j===0&&span===displaySpan?1:0)),'sub',j===0?'start':j===4?'end':'middle');
    }
    plot.innerHTML=svg(1030,y+5,lines+shapes,'Genomic tracks on one coordinate scale. Exact peaks, signal, transcripts and contact endpoints are available below.','tracks');
    if (!shown[selected]) selected=shown.slice(0,5).findIndex(Boolean);
    if (selectedBin===null || selectedBin<left || selectedBin>=right) selectedBin=left;
    const inspection=$('#selection');
    inspection.innerHTML=`<p class="caption">${shown[5]?'WGBS · blue + strand, orange − strand. Each dot is a reported percentage. Gaps contain no reference-CG record at that position in this file. '+refs(sampleNames):''}
      ${shown[6]?' Hi-C · Loop IDs match the pair table. '+cite('ENCFF134HIZ','ENCFF173VDJ'):''} ${cite('ens')}</p>`+
      (selected===-1?'':`<div class="inspect"><div class="filters">
        <label>Track<select id="filepick">${choices(region.tracks.map((t,i)=>[i,t.title]).filter(([i])=>shown[i]),selected)}</select></label>
        <label>${mode==='union'?'Merged interval':'Peak row'}<select id="rowpick"></select></label>
        <label>Signal bin<select id="binpick">${choices(Array.from({length:(right-left)/100},(_,i)=>[left+i*100,span(left+i*100,left+(i+1)*100)]),selectedBin)}</select></label>
        </div><div id="interval-details" aria-live="polite"></div></div>`);
    function showSelection(i,j) {
      const t=region.tracks[i];
      selected=i;
      $('#filepick').value=String(i);
      const rows=callSet[i], p=rows[j], merged=mode==='union';
      if(!merged) selectedPeak=p||null;
      $('#rowpick').disabled=!rows.length;
      $('#rowpick').innerHTML=rows.length?choices(rows.map((r,k)=>[k,`${k+1} · ${span(...r)}${merged?'':' · '+r[2]}`]),j):option(0,'No calls in view',0);
      const values=p?[[merged?'Visible union':'Original span',span(...p)],['Length',fmt(p[1]-p[0])+' bp']]:[];
      if (p&&!merged) values.push(['Strand',p[4]==='.'?'Unspecified':p[4]],[span===displaySpan?'Summit · 1-based':'Summit · BED',calc.summit(p)===null?'—':position(calc.summit(p))],['Offset',p[8]===-1?'—':'+'+p[8]]);
      values.push(['Selected bin',fmt(t.values[(selectedBin-region.start)/100],4)+'×']);
      $('#interval-details').innerHTML=stats(values)+`<p class="caption">${p&&!merged?`${q(p[2])} · score ${p[3]} · signal ${p[5]} · −log10 P ${p[6]===-1?'unavailable':p[6]} · −log10 q ${p[7]===-1?'unavailable':p[7]}. `:''}
        ${q(t.id)} ${cite(t.id)} · signal ${q(t.signal)} ${cite(t.signal)}. The signal bin can be moved independently.</p>`;
      $$('.hit',plot).forEach(el=>el.classList.toggle('chosen',el.dataset.interval===i+'-'+j));
    }
    if (selected!==-1) {
      const chooseRow=(i,j)=>{
        const p=callSet[i][j];
        if (p) selectedBin=Math.max(left,Math.min(right-100,Math.floor(((mode==='union'?null:calc.summit(p))??p[0])/100)*100));
        $('#binpick').value=String(selectedBin);
        showSelection(i,j);
      };
      $('#filepick').onchange=e=>chooseRow(+e.target.value,0);
      $('#rowpick').onchange=e=>chooseRow(selected,+e.target.value);
      $('#binpick').onchange=e=>{selectedBin=+e.target.value; showSelection(selected,+$('#rowpick').value);};
      plot.onclick=e=>{
        const hit=e.target.closest('[data-interval]'), bar=e.target.closest('[data-profile]');
        if (hit) chooseRow(...hit.dataset.interval.split('-').map(Number));
        if (bar) {
          const rect=bar.getBoundingClientRect();
          selectedBin=Math.max(left,Math.min(right-100,left+Math.floor((e.clientX-rect.left)/rect.width*(right-left)/100)*100));
          $('#binpick').value=String(selectedBin);
          showSelection(+bar.dataset.profile,0);
        }
      };
      const visible=callSet[selected];
      const same=visible.indexOf(selectedPeak);
      const focus=gene===hbg1&&selected===0?visible.indexOf(edgePeak):-1;
      chooseRow(selected,Math.max(0,same===-1?focus:same));
    }
    const what=mode==='union'?'Overlapping calls are merged and clipped. Individual summit positions are hidden.':mode==='summits'?'The markers show local maxima. A shared start can support different offsets.':'The original rows retain their peak names and summit offsets.';
    $('#changed').textContent=what+' '+(common?'Profiles share a range, but the controls and assays still differ.':'Each signal uses its own full-window maximum rounded up to the next whole unit.')+' Visible span '+fmt(right-left)+' bp.';
  }
  function reset() {
    $$('#locus-tools select').forEach(el=>el.selectedIndex=0);
    $$('#layers input:not(:disabled)').forEach(el=>el.checked=true);
    selected=0;
    selectedPeak=null;
    draw();
  }
  $('[data-act="locus-reset"]').onclick=reset;
  for (const el of $$('[data-act="peak"]')) el.onclick=()=>{
    const [i,j]=el.dataset.key.split('-').map(Number);
    reset();
    $('#filepick').value=String(i);
    $('#filepick').dispatchEvent(new Event('change'));
    $('#rowpick').value=String(j);
    $('#rowpick').dispatchEvent(new Event('change'));
    $('#rowpick').focus();
  };
  wireFilter(main,'#locus-tools select, #layers input',draw);
}
