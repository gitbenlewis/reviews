function pca(mode='raw', rotate=0, flip='pair'){
  const factor=mode==='triple'?3:mode==='tie'?Math.sqrt(8):1;
  const table=X.map(([a,b,c])=>[a,b,c*factor]);
  const mu=tr(table).map(mean);
  const centered=table.map(row=>sub(row,mu));
  const scale=tr(centered).map(c=>mode==='standard'?Math.sqrt(norm2(c)/(c.length-1)):1);
  const z=centered.map(row=>row.map((x,i)=>x/scale[i]));
  const u=unit([1,-1,0]), c=[0,0,1];
  let axes=[u,c];
  if(mode==='triple')axes=[c,u];
  if(mode==='tie'){
    const t=rotate*Math.PI/180;
    axes=[add(mul(u,Math.cos(t)),mul(c,Math.sin(t))),sub(mul(c,Math.cos(t)),mul(u,Math.sin(t)))];
  }
  const scores=mm(z,tr(axes));
  const mirrored=scores.map(([a,b])=>[flip==='none'?a:-a,b]);
  const other=[mul(axes[0],flip==='pair'?-1:1),axes[1]];
  const energy=tr(scores).map(norm2);
  const aFit=mm(scores,axes),bFit=mm(mirrored,other);
  const restore=rows=>rows.map(row=>add(row.map((v,i)=>v*scale[i]),mu).map((x,j)=>j===2?x/factor:x));
  const spectrum=[...energy,0];
  const proj=mm(tr(axes),axes);
  const gap=Math.sqrt(fro2(delta(proj,result.opening.projector)));
  const distances=sampleIDs.flatMap((name,i)=>sampleIDs.slice(i+1).map((b,j)=>{
    const distance=t=>norm(sub(t[i],t[j+i+1]));
    return [`${name}–${b}`,distance(scores),distance(mirrored)];
  }));
  return {score:scores,mirrored,z,axes,other,spectrum,energy,proj,gap,scale,mu,
    share:energy[0]/sum(energy),a:restore(aFit),b:restore(bFit),distances,
    error:fro2(delta(restore(bFit),X)),maxDiff:Math.max(...distances.map(([,a,b])=>Math.abs(a-b)))};
}
function scatter(rows,title,selected=0,names=sampleIDs){
  const scale=86/Math.max(1,...rows.flat().map(Math.abs));
  const px=v=>140+v*scale,py=v=>117-v*scale;
  let chart=line(18,117,262,117,'#79989b')+line(140,12,140,222,'#79989b');
  const step=scale>42?1:2;
  for(let t=-step;t<=step;t+=step){
    if(t)chart+=line(px(t),114,px(t),120,'#79989b')+label(px(t),134,t,'middle',11)
      +line(137,py(t),143,py(t),'#79989b')+label(130,py(t)+4,t,'end',11);
  }
  chart+=label(269,109,'PC1','end',12)+label(146,18,'PC2','start',12);
  rows.forEach(([a,b],i)=>{
    const x=px(a), y=py(b), color=selected===i?'var(--rust)':'var(--teal)';
    const stacked=rows.some(([u,v],j)=>j!==i&&Math.hypot(a-u,b-v)<1e-8);
    const dx=stacked?0:a>0?10:-10;
    const dy=stacked?(i%2?25:-15):b>0?-9:16;
    const target=selected<0?'':' data-sample="'+i+'"';
    chart+=`<g${target}>${selected===i?circle(x,y,11,'none','stroke="var(--rust)" stroke-width="1.6"')+line(x,y,x,117,color,'3 4')+line(x,y,140,y,color,'3 4'):''}
      ${circle(x,y,5.6,color)}${label(x+dx,y+dy,names[i],stacked?'middle':a>0?'start':'end',14,color)}</g>`;
  });
  return `<figure><figcaption>${safe(title)}</figcaption>${fig(`${title} in PC1 and PC2 coordinates. `+rows.map((v,i)=>names[i]+' '+vector(v,3)).join('. '),chart,280,232)}</figure>`;
}
function bothPlots(r,chosen){
  return `<div class="plots">${scatter(r.score,'Analyst A',chosen)}${scatter(r.mirrored,'Analyst B',chosen)}</div>`;
}
let openingSample=0,openingFlip='pair';
function openingView(){
  const r=pca('raw',0,openingFlip);
  const s=openingSample;
  return `${mark('The same four invented profiles')}${bothPlots(r,s)}
    <div class="switch-row"><span>Trace a sample</span><div class="chips">${sampleIDs.map((id,i)=>`<button data-trace="${i}" aria-pressed="${i===s}">${id}</button>`).join('')}</div></div>
    <div class="trace" role="status"><strong>${sampleIDs[s]}</strong> <span>A ${vector(r.score[s],3)}</span><span>B ${vector(r.mirrored[s],3)}</span></div>
    <div class="row"><button data-mirror class="secondary">${openingFlip==='pair'?'Align both axes':'Mirror PC1 and its loading'}</button>${jump('lab',10,'Inspect the math →')}</div>
    ${details('Compare scores and restored values',scoreTable(r,s)+restoreTable(r)+`<p>For S1 to S4 the distance is ${fmt(r.distances[2][1])} in both views. Paired signs cancel. ${cites([2,6])}</p>`)}`;
}
function scoreTable(r,s){
  return table('Sample coordinates · A and B use the same units',['ID','A · PC1','A · PC2','B · PC1','B · PC2'],
    sampleIDs.map((id,i)=>[id+(i===s?' ◀':''),...r.score[i].map(n=>fmt(n)),...r.mirrored[i].map(n=>fmt(n))]));
}
function restoreTable(r){
  return table('Reconstructed in original expression units',['ID','Observed','Analyst A','Analyst B'],
    sampleIDs.map((id,i)=>[id,vector(X[i]),vector(r.a[i]),vector(r.b[i])]));
}
function pcaInvestigation(s){
  const r=pca(s.mode,s.angle,s.flip);
  const title=s.flip==='score'?'The scores alone were reflected. Pairwise distances survive, but the fitted entries change.':
    'Both fitted tables recover every original entry. A paired sign change cancels in the product.';
  const info={
    raw:'PC1 follows the A−B contrast. Its squared singular value is 32. Keeping just this direction leaves squared error 4.',
    triple:'After scaling C by 3, C has energy 36 and goes first. The leading share becomes 9/17. Compare the full plane with the original one.',
    tie:'Both leading energies equal 32. Any rotation of the entire plane gives the same projector. Retaining just one line can change predictions.',
    standard:'After division by sample standard deviations the energies are 6 and 3. A and B still represent opposite versions of the same direction.'
  };
  return out(`${title} ${info[s.mode]}`,bothPlots(r,s.sample)+metrics([
    ['PC1 share',pct(r.share)],['Restored error²',fmt(r.error)],['Largest distance change',fmt(r.maxDiff)],['Plane projector gap',fmt(r.gap)]
  ])+scoreTable(r,s.sample)+restoreTable(r)+
    matrix('Loadings · one unit column per direction',tr([...r.axes,...r.other]),genes,['A · PC1','A · PC2','B · PC1','B · PC2'],'Feature')+
    details('All distances and the tied-plane check',
      table('Pairwise distances',['Pair','Analyst A','Analyst B'],r.distances.map(([name,a,b])=>[name,fmt(a),fmt(b)]))+
      matrix('Whole-plane feature projector VVᵀ',r.proj,genes,genes,'Feature')+
      `<p>The gap compares this projector to the original full plane. A zero gap can coexist with a different leading line or a changed scale.</p>`)+
    details('Recover the covariance and spectrum',
      matrix('Centered input in the chosen scale',r.z,sampleIDs,genes,'ID')+
      matrix('Feature Gram, before dividing by 3',gram(r.z),genes,genes,'Feature')+
      matrix('Sample covariance, denominator n − 1 = 3',gram(r.z).map(row=>mul(row,1/3)),genes,genes,'Feature')+
      `${formula(['μ after unit change = '+vector(r.mu),'Divisors = '+vector(r.scale),'Squared singular values = '+vector(r.spectrum),'Singular values = '+vector(r.spectrum.map(Math.sqrt))])}
      <p>Compute scores as centered rows times V. Reconstruct as TVᵀ, undo any scaling and restore the feature means and original units.</p>`));
}
