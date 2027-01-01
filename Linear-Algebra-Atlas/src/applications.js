function ridgeFit(lambda){
  const [x,z,y]=fitColumns();
  const train=y.map(v=>v+3), valid=x.map((t,i)=>3+2*t+.25*z[i]);
  const x2=add(x,mul(z,.2)),intercept=mean(train),yc=center(train);
  // Eliminate the first slope in the two normal equations for this bounded illustration.
  const a=norm2(x)+lambda,b=dot(x,x2),d=norm2(x2)+lambda;
  const r=dot(x,yc),t=dot(x2,yc);
  const second=(t-b*r/a)/(d-b*b/a),first=(r-b*second)/a;
  const pred=x.map((v,i)=>intercept+first*v+second*x2[i]);
  const beta=[first,second],e=sub(train,pred);
  return {beta,intercept,train,valid,pred,a,b,d,r,t,residual:norm(e),mse:norm2(sub(valid,pred))/valid.length,loss:norm2(e)+lambda*norm2(beta)};
}
function ridgeSystem(fit,lambda){
  const {a,b,d,r,t,beta}=fit, [first,second]=beta;
  const rhs=t-b*r/a, diagonal=d-b*b/a;
  return [
    {label:'Center and differentiate',lines:[
      'J = ‖u − Xβ‖² + λ‖β‖²',
      '∇J = 2(XᵀX + λI)β − 2Xᵀu = 0',
      `${fmt(a)}β₁ + ${fmt(b)}β₂ = ${fmt(r)}`,
      `${fmt(b)}β₁ + ${fmt(d)}β₂ = ${fmt(t)}`],
    note:`Subtract ${fmt(fit.intercept)} from the training response to get u. The centered columns x and x + 0.2z have squared lengths 4 and 4.16, with cross-product 4. Add λ = ${lambda} to both diagonal entries. The intercept stays unpenalized.`},
    {label:'Eliminate the first slope',lines:[
      `β₁ = (${fmt(r)} − ${fmt(b)}β₂) / ${fmt(a)}`,
      `(${fmt(d)}−16/${fmt(a)})β₂ = ${fmt(t)}−32/${fmt(a)}`,
      `${fmt(diagonal,6)}β₂ ≈ ${fmt(rhs,6)}`,
      `β₂ ≈ ${fmt(second,6)},     β₁ ≈ ${fmt(first,6)}`],
    note:'Both pivots are positive even at λ = 0. The loss has a unique minimum. The small second pivot at zero allows large opposing slopes.'},
    {label:'Check the loss at the solution',lines:[
      `RSS ≈ ${fmt(fit.residual**2,6)}`,
      `λ(β₁² + β₂²) ≈ ${fmt(lambda*norm2(beta),6)}`,
      `J ≈ ${fmt(fit.loss,6)}`],
    note:'The training residual norm is a length. Square it before adding the penalty. The separate validation MSE divides by four and excludes the penalty.'}
  ];
}
function ridgeLab(s){
  const r=ridgeFit(s.lambda);
  return out(`At λ = ${s.lambda}, the intercept is ${r.intercept}. Raising the penalty shrinks the slopes. Validation error can fall and then rise.`,
    metrics([['Slope norm',fmt(norm(r.beta))],['Training residual',fmt(r.residual)],['Validation MSE',fmt(r.mse)],['Penalized loss',fmt(r.loss)]])+
    formula([`Slopes = ${vector(r.beta)}`,'Prediction = 3 + β₁x + β₂(x + 0.2z)','Loss = ‖y − prediction‖² + λ‖βslopes‖²'])+
    details('Solve the two ridge equations at λ = '+s.lambda,equationSteps(ridgeSystem(r,s.lambda)))+
    table('Observed and simulated responses',['ID','Training y','Prediction','Validation y'],D.fit.map((r0,i)=>[r0.id,fmt(r.train[i]),fmt(r.pred[i]),fmt(r.valid[i])]))+
    `<p>The response is 3 plus the fixture y. A separate simulated target 3 + 2x + 0.25z uses the same inputs. This is a controlled comparison of shrinkage. Use independent held-out observations to assess real-world performance.</p>`+
    details('Compare all penalties',table('Intercept excluded from every penalty',['λ','Slope norm','Residual norm','Validation MSE'],specs[13][0].items.map(([k])=>{
      const m=ridgeFit(k);return [k,fmt(norm(m.beta)),fmt(m.residual),fmt(m.mse)];
    }))));
}
function attentionLab(s){
  const tokens=[D.vectors.token1,D.vectors.token2,D.vectors.token3],q=[s.qx,s.qy];
  const keep=[s.k1,s.k2,s.k3], dots=tokens.map(v=>dot(q,v)), scaled=mul(dots,1/Math.sqrt(2));
  const top=Math.max(...scaled.filter((_,i)=>keep[i]));
  if(!keep.some(Boolean))return out('Empty mask. At least one key must remain to define probabilities and a weighted value.',
    table('No allowed positions',['Key','Dot product','Status'],dots.map((v,i)=>[i+1,fmt(v),'Masked'])),true);
  const weights=scaled.map((x,i)=>keep[i]?Math.exp(x-top):0);
  const p=mul(weights,1/sum(weights)),terms=p.map((w,i)=>w*tokens[i][2]);
  return out(`The allowed weights sum to ${fmt(sum(p))}. The weighted output is ${fmt(sum(terms),6)}. Masked positions carry zero probability.`,
    metrics([['Output',fmt(sum(terms),6)],['Query',vector(q)]])+
    table('Scaled logits use √2. Each value is scalar.',['Key','Vector','Dot','Scaled','Allowed','Probability','Value','Contribution'],
      tokens.map((r,i)=>[i+1,vector(r.slice(0,2)),fmt(dots[i]),fmt(scaled[i]),keep[i]?'Yes':'No',fmt(p[i],6),r[2],fmt(terms[i])]))+
    `<p>Before exponentiating, subtract the largest allowed logit. Softmax normalizes only over the allowed keys. A high weight alone cannot explain a model’s decision.</p>`);
}
function contrastLab(s){
  const rows=sampleIDs.map((id,i)=>[id,1,Number(i>1),Number(i>1)]);
  if(s.a)rows.push(['Simulated 1',1,1,0]);
  if(s.b)rows.push(['Simulated 2',1,0,1]);
  const t=rows.map(r=>r[2]),batch=rows.map(r=>r[3]);
  const within=t.map((x,i)=>x-mean(t.filter((_,j)=>batch[i]===batch[j])));
  const c={condition:[0,1,0],batch:[0,0,1],sum:[0,1,1],diff:[0,1,-1]}[s.contrast];
  const full=norm(within)>1e-12,ok=full||dot(c,[0,1,-1])===0;
  return out(`The selected contrast is ${ok?'estimable':'not estimable'}. ${full?'The crossed design separates the additive columns. No new responses have been observed.':'The duplicated design retains a null direction (0,1,−1). Only a contrast perpendicular to it is identifiable.'}`,
    metrics([['Design rank',full?3:2],['Contrast weights',vector(c)],['Adjusted length',fmt(norm(within))]])+
    table('Remove each batch’s mean condition',['ID','Intercept','Condition','Batch','Adjusted condition'],rows.map((r,i)=>[...r,fmt(within[i])]))+
    `<p>With intercept and batch indicators the nuisance projection assigns each observation its batch mean. Subtract that mean to isolate within-batch variation. Added rows are hypothetical design entries. Even full rank cannot establish causation.</p>`,!ok);
}
function trainMap(shift,all){
  const x=X.map((r,i)=>i===3?add(r,[0,0,shift]):r);
  const fit=all?x:x.slice(0,3),mu=tr(fit).map(mean);
  const z=x.map(r=>sub(r,mu)), span=[unit([1,-1,0]),[0,0,1]];
  const coords=mm(z,tr(span)),g=gram(coords.slice(0,fit.length));
  const {v}=eig2(g[0][0],g[1][1],g[0][1]);
  const axis=mv(tr(span),v);
  const proj=mm(tr([axis]),[axis]);
  return {mu,axis,proj,scores:mv(z,axis)};
}
function leakageLab(s){
  const fixed=trainMap(0,false),changed=trainMap(s.shift,s.fit==='all');
  const gap=Math.sqrt(fro2(delta(fixed.proj,changed.proj)));
  return out(s.fit==='all'?'S4 entered the mean and the principal direction. This is a contaminated transfer test, even if the subspace change is small.':
    'Only S1–S3 set the mean and first loading. Moving S4 changes its own projection while the fitted training representation stays fixed.',
    metrics([['Fitting IDs',s.fit==='all'?'S1–S4':'S1–S3'],['Mean shift',fmt(norm(sub(fixed.mu,changed.mu)))],['Projector gap',fmt(gap)]])+
    table('Training-only reference vs chosen fit',['Quantity','Reference','Chosen'],[['Mean',vector(fixed.mu),vector(changed.mu)],['PC1 direction',vector(fixed.axis),vector(changed.axis)]])+
    table('Signed PC1 scores',['Sample','Role','Original reference','Chosen'],sampleIDs.map((id,i)=>[id,i<3?'Train':s.fit==='all'?'Entered fit':'Project',fmt(fixed.scores[i]),fmt(changed.scores[i])]))+
    `<p>The reference always uses unmodified inputs. The gap compares first-axis projectors rather than arbitrary signs. Here all centered rows lie in the span of the A−B and C directions.</p>`,s.fit==='all');
}
const integer=x=>x.toLocaleString('en-US');
function storageLab(s){
  const count=s.n*s.p,nnz=Math.round(count*s.density/100);
  const dense=count*8,csr=12*nnz+4*(s.n+1);
  const x=[D.vectors.sparse1,D.vectors.sparse2,D.vectors.sparse3],v=[s.v,...D.vectors.probe.slice(1)];
  const mu=tr(x).map(mean);
  const pointers=[0],values=[],indices=[];
  for(const row of x){
    row.forEach((value,j)=>{if(value!==0){indices.push(j);values.push(value);}});
    pointers.push(values.length);
  }
  const direct=mv(x.map(r=>sub(r,mu)),v);
  const xv=x.map((_,i)=>{
    let value=0;
    for(let j=pointers[i];j<pointers[i+1];j++)value+=values[j]*v[indices[j]];
    return value;
  });
  const adj=dot(mu,v),via=xv.map(t=>t-adj);
  return out(`CSR uses ${pct(csr/dense)} of the dense byte count under these width assumptions. This is arithmetic only. The large matrix is never allocated.`,
    metrics([['Dense bytes',integer(dense)],['CSR bytes',integer(csr)],['Stored entries',integer(nnz)]])+
    formula([`${integer(count)} × 8 bytes`,`${integer(nnz)} × (8 + 4) + ${integer(s.n+1)} × 4 bytes`])+
    `<p>Count stored entries to the nearest integer. Each value uses 8 bytes, each column index and row offset uses 4. Budget additional space for solver work arrays and copies.</p>`+
    matrix('Separate tiny example · probe '+vector(v),x)+
    formula([`Values ${vector(values)}, columns ${vector(indices)}`,`Zero-based row pointers ${vector(pointers)}`,`μᵀv = ${fmt(adj)}`])+
    table('Explicit vs implicit centering',['Row','Xv','Explicit','Implicit'],direct.map((u,i)=>[i+1,fmt(xv[i]),fmt(u),fmt(via[i])]))+
    `<p>Explicit centering subtracts column means before multiplying. Implicit centering subtracts μᵀv from each sparse product. Missing values would require a separate mask.</p>`);
}

function graphData(k,bridge){
  const cells=D.cells, n=cells.length;
  const adj=seq(n,()=>Array(n).fill(0));
  const ids=cells.map(r=>r.id);
  cells.forEach((r,i)=>{
    if(r.isolated)return;
    const diff=j=>Math.abs(cells[j].position-r.position);
    const ordered=seq(n,j=>j).filter(j=>i!==j&&!cells[j].isolated).sort((i,j)=>diff(i)-diff(j)||(ids[i]<ids[j]?-1:1));
    for(const j of ordered.slice(0,k))adj[i][j]=adj[j][i]=1;
  });
  if(bridge)adj[2][3]=adj[3][2]=1;
  const degree=adj.map(sum);
  const lap=adj.map((row,i)=>row.map((v,j)=>i===j?degree[i]:-v));
  const walk=adj.map((row,i)=>row.map((v,j)=>degree[i]?v/degree[i]:Number(i===j)));
  const groups=[];
  const unseen=new Set(seq(n,i=>i));
  while(unseen.size){
    const pending=[unseen.values().next().value],group=[];
    while(pending.length){
      const i=pending.shift();
      if(!unseen.delete(i))continue;
      group.push(ids[i]);
      adj[i].forEach((edge,j)=>{if(edge&&unseen.has(j))pending.push(j);});
    }
    groups.push(group.sort().join(' '));
  }
  return {adj,ids,degree,lap,walk,groups};
}
function graphLab(s){
  const {adj,ids,degree,lap,walk,groups}=graphData(s.k,s.bridge);
  const initial=s.start==='mix'?[0,0,.75,0,0,0,.25]:ids.map(id=>Number(s.start===id));
  const after=mv(tr(walk),initial);
  const loc=[[35,100],[80,38],[125,100],[235,100],[280,38],[325,100],[394,75]];
  let diagram='';
  adj.forEach((row,i)=>row.forEach((v,j)=>{if(i<j&&v)diagram+=line(...loc[i],...loc[j],'#557e7f',i===2&&j===3?'5 3':'',2.5);}));
  ids.forEach((id,i)=>{
    const [x,y]=loc[i];
    diagram+=circle(x,y,15,after[i]?'var(--rust)':'var(--teal)')+label(x,y+5,id,'middle',14,'white')+label(x,y+33,fmt(after[i],3),'middle',12);
  });
  return out(`${groups.length} components, grouped as ${groups.map(g=>`{${g}}`).join(' ')}. The one-step probability sums to ${fmt(sum(after))}.`,
    fig('Undirected connectivity. Numbers show probability after one step. Edges and values are tabulated below.',diagram,430,152)+
    `<p>Schematic layout. Neighbor search uses the positions below, excludes I and resolves ties by ID. Keep an edge if either endpoint chooses the other. The optional dashed bridge is added last.</p>`+
    table('From a row distribution π to πP',['ID','Position','Neighbors','Degree','Row sum L','Start','After'],ids.map((id,i)=>[id,D.cells[i].position,ids.filter((_,j)=>adj[i][j]).join(', ')||'Isolate',degree[i],sum(lap[i]),fmt(initial[i]),fmt(after[i])]))+
    details('Inspect A, L and P',matrix('A · undirected adjacency',adj,ids,ids)+matrix('L · degree minus adjacency',lap,ids,ids)+matrix('P · add self-loop only for the isolated walk state',walk,ids,ids))+
    `<p>A path describes this constructed neighborhood. A connection supplies no lineage or regulatory direction.</p>`);
}
function signalLab(s){
  const runs=result.signal, r=runs[s.rank],held=D.signal.filter(x=>x.split==='test');
  const i=held.findIndex(x=>x.id===s.row);
  return out(`Rank ${s.rank} retains ${pct(1-r.sse/runs[0].sse)} of training variation. ${s.rank===1?'The retained column is orthogonal to y. Its error ties the mean baseline.':s.rank===0?'The baseline predicts the training mean.':'The smaller direction carries the entire simulated signal.'}`,
    metrics([['Training error²',fmt(r.sse)],['Held-out MSE',fmt(r.mse)],['Prediction for '+s.row,fmt(r.predictions[i])]])+
    table('Fit training y by ordinary least squares',['Rank','Retained','Reconstruction SSE','Test MSE'],runs.map(x=>[x.rank,['Intercept only','x','x and z'][x.rank],fmt(x.sse),fmt(x.mse)]))+
    table('Selected rank · y = z by design',['ID','x','z','True y','Predicted','Squared error'],held.map((p,j)=>[p.id+(i===j?' ◀':''),p.x,p.z,p.y,fmt(r.predictions[j]),fmt((r.predictions[j]-p.y)**2)]))+
    details('See the training inputs',table('Invented training rows · no scaling',['ID','x','z','y'],D.signal.filter(x=>x.split==='train').map(p=>[p.id,p.x,p.z,p.y]))+
      `<p>Training means are zero. The two orthogonal features have squared lengths 400 and 4. Least squares on x alone gives zero. Adding z recovers y exactly.</p>`));
}
function auditLab(s){
  const r=pca(),reported=s.repair?sampleIDs:['S3','S2','S1','S4'];
  const axes=s.axes==='flip'?r.other:s.axes==='new'?[r.axes[0],unit([1,1,0])]:r.axes;
  const score=mm(r.z,tr(axes)),proj=mm(tr(axes),axes);
  const gap=Math.sqrt(fro2(delta(r.proj,proj))),error=fro2(delta(r.z,mm(score,axes)));
  const correct=s.contrast==='sum';
  const verdict=s.repair&&gap<1e-12&&correct;
  const rows=reported.map((id,i)=>[sampleIDs[i],id,id===sampleIDs[i]?'Match':'Swapped',vector(score[i]),D.labels.find(r=>r.id===id).condition]);
  return out(`${s.repair?'IDs align.':'Two sample IDs are swapped.'} ${gap>1e-12?'The reported plane loses C.':'The fitted plane agrees.'} ${correct?'The slope sum is estimable.':'This separate slope is confounded with the other.'}`,
    metrics([['ID mismatches',s.repair?0:2],['Projector gap',fmt(gap)],['Squared error',fmt(error)],['Audit',verdict?'Consistent':'Review']])+
    `<div class="plots audit-plots">${scatter(r.score,'Keyed reference',-1)}${scatter(score,'Reported plot',-1,reported)}</div>`+
    table('Simulated plot audit · coordinates follow assay rows',['Assay','Plot label','Key','Score','Attached condition'],rows)+
    matrix('Reported basis columns',tr(axes),genes,['PC1','PC2'],'Gene')+
    formula(['D(0, 1, −1)ᵀ = 0','Estimable sum = 8 − 12 = −4'])+
    `<p>Use an independent key to repair labels before interpreting a plot. A paired sign flip preserves the product. Replacing the C direction with A+B drops an entire varying feature. No plot repairs the duplicated design.</p>`,!verdict);
}
