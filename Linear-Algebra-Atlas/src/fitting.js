function designLab(s){
  const design=sampleIDs.map((id,i)=>{
    const m=D.labels.find(r=>r.id===id);
    return [1,m.condition,s.duplicate?m.batch:i%2];
  });
  const beta=[12,-4+s.t,-s.t],pred=mv(design,beta),res=sub(tr(X)[0],pred);
  return out(s.duplicate?'The columns coincide. Added condition weight and removed batch weight cancel. Only the sum of the slopes is identified.':
    'The new batch column varies within condition. The same coefficient shift now changes the fit unless t is zero.',
    metrics([['Design rank',s.duplicate?2:3],['β',vector(beta)],['Length of β',fmt(norm(beta))],['Residual norm',fmt(norm(res))]])+
    table('Fitted A and residual',['Sample','Condition','Batch','Observed A','Fitted A','Residual'],
      design.map((r,i)=>[sampleIDs[i],r[1],r[2],X[i][0],fmt(pred[i]),fmt(res[i])]))+
    formula([`βcondition + βbatch = ${fmt(beta[1]+beta[2])}`,`D(0, 1, −1)ᵀ = ${vector(mv(design,[0,1,-1]))}`])+
    `<p>Independent batch codes here are simulated. Under duplication, t=2 gives the minimum coefficient norm.</p>`);
}
const fitColumns=()=>['x','z','y'].map(name=>D.fit.map(row=>row[name]));
function qrLab(s){
  const [x,z,y]=fitColumns();
  const d=s.delta;
  y[y.length-1]+=s.shift;
  const b=add(x,mul(z,d)),q1=unit(x),proj1=dot(q1,y);
  // x and z are exactly orthogonal. The second QR direction is z/‖z‖ for δ > 0.
  const q2=unit(z),proj2=d?dot(q2,y):0;
  const beta2=d?proj2/(d*norm(z)):proj1/(2*norm(x));
  const beta1=proj1/norm(x)-beta2;
  const viaQR=add(mul(x,beta1),mul(b,beta2));
  const proj=add(mul(q1,proj1),mul(q2,proj2));
  const e=sub(y,viaQR);
  const maxSq=(2+d*d+Math.sqrt(4+d**4))/2;
  const cond=d?maxSq/d:null;
  return out(d?'The triangular solve and orthogonal projection agree up to rounding. Narrowing the column gap can amplify small changes to the slopes.':
    'Rank dropped to one. The second independent direction disappeared. A minimum-length solution splits the identifiable slope equally.',
    metrics([['Rank',d?2:1],['Condition number',cond?sci(cond):'Infinite'],['Residual norm',fmt(norm(e),7)],['Fit vs projection',sci(norm(sub(viaQR,proj)))]])+
    formula([`β = ${vector([beta1,beta2],6)}`,`‖Aᵀe‖₂ = ${sci(norm(mv([x,b],e)))}`])+
    table('Projection check',['ID','x','x + δz','y','Fitted','Projection','Residual'],
      y.map((v,i)=>[D.fit[i].id,x[i],fmt(b[i],8),fmt(v),fmt(viaQR[i]),fmt(proj[i]),fmt(e[i])]))+
    details('How to calculate it',`<p>Here x and z are perpendicular with length 2. For δ positive, Q has columns x/2 and z/2. R has rows (2,2) and (0,2δ). Compute Qᵀy and solve from the last row upward. Compare Aβ with QQᵀy. At δ=0 use the x direction alone.</p>`),!d);
}
function eig2(a,b,c){
  const disc=Math.hypot(a-b,2*c);
  const angle=Math.atan2(2*c,a-b)/2;
  return {hi:(a+b+disc)/2,lo:(a+b-disc)/2,v:[Math.cos(angle),Math.sin(angle)],angle};
}
function covarianceLab(s){
  const {a,b,c}=s,{hi,lo,v,angle}=eig2(a,b,c),w=[-v[1],v[0]];
  const verdict=lo<0?'Impossible covariance. A direction would have negative variance. The contour is undefined.':
    lo===0?'One variance vanishes. The covariance ellipse has collapsed to a line.':
    hi===lo?'Equal eigenvalues give a circle. Its principal directions are not unique.':'The long axis points along the larger eigenvalue. The contour xᵀC⁻¹x = 1 has radii equal to the square roots of the eigenvalues.';
  let plot='';
  if(lo>=0){
    const scale=43,l=scale*Math.sqrt(hi),h=scale*Math.sqrt(lo);
    plot=fig('Covariance ellipse with unit contour, half contour and orthogonal principal axes. Numeric directions and radii follow.',
      line(34,135,366,135)+line(200,12,200,258)+label(362,126,'x')+label(212,18,'y')+
      `<g transform="translate(200 135) rotate(${-angle*180/Math.PI})">
       <ellipse rx="${l}" ry="${h}" stroke="var(--teal)" fill="#d8ece7" stroke-width="2"/>
       <ellipse rx="${l/2}" ry="${h/2}" stroke="var(--teal)" fill="none" stroke-dasharray="4 3"/>
       ${line(-l,0,l,0,'var(--rust)','',3)}${line(0,-h,0,h,'var(--ink)','3 2',3)}</g>`,400,270);
  }
  return out(verdict,plot+
    metrics([['Largest λ',fmt(hi)],['Smallest λ',fmt(lo)],['Allowed |covariance|',`≤ ${fmt(Math.sqrt(a*b))}`]])+
    table('Principal directions of the proposed matrix',['Direction','Unit vector','Variance','Radius'],[[1,vector(v),fmt(hi),lo>=0?fmt(Math.sqrt(hi)):'Invalid'],[2,vector(w),fmt(lo),lo>=0?fmt(Math.sqrt(lo)):'Invalid']])+
    matrix('Proposed covariance',[[a,c],[c,b]],['x','y'],['x','y'])+
    `<p>${lo>0?'The dashed inner contour uses xᵀC⁻¹x = 1/4. The solid long diameter follows direction 1.':'The inverse-based contour formula requires two positive eigenvalues.'}</p>`,lo<0);
}
function randomProbe(){
  let seed=17;
  return seq(3,()=>{seed=seed*48271%2147483647;return 2*seed/2147483647-1;});
}
function rankLab(s){
  const r=pca(s.mode,s.angle,'none');
  let fit=r.z.map(row=>row.map(()=>0));
  const cutoff=4*Number.EPSILON*Math.sqrt(r.energy[0]);
  const rank=r.spectrum.filter(v=>Math.sqrt(v)>cutoff).length;
  let method='Truncated SVD';
  if(s.rank===2)fit=mm(r.score,r.axes);
  if(s.rank===1){
    if(s.method==='exact')fit=r.score.map(([t])=>mul(r.axes[0],t));
    else{
      const omega=s.method==='hand'?[1,0,1]:randomProbe();
      const q=unit(mv(r.z,omega));
      fit=q.map(t=>mul(mv(tr(r.z),q),t));
      method=s.method==='hand'?'Hand probe':'Seed 17 probe';
    }
  }
  const e=delta(r.z,fit),sse=fro2(e),best=sum(r.energy.slice(s.rank));
  const restored=fit.map(row=>add(row.map((x,i)=>x*r.scale[i]),r.mu).map((x,j)=>j===2?x/(s.mode==='triple'?3:s.mode==='tie'?Math.sqrt(8):1):x));
  const body=e.map((row,i)=>[sampleIDs[i],...row.map(x=>{
    const alpha=Math.min(0.25,Math.abs(x)/10);
    return {html:`<span class="heat" style="background:rgba(${x<0?'36,107,175':'213,89,25'},${alpha})">${x>1e-9?'+':''}${fmt(x)}</span>`};
  })]);
  return out(`${method} at rank ${s.rank} leaves squared error ${fmt(sse)} in the chosen scale. ${s.mode==='tie'&&s.rank===1?'Cutting this tie permits multiple optimal lines with the same total error.':s.rank===1&&s.method!=='exact'?'Compare the probe against the optimal truncated error.':'For exact truncation the error equals the sum of discarded squared singular values.'}`,
    metrics([['Squared error',fmt(sse)],['Discarded σ²',fmt(best)],['Numerical rank',rank],['Rank cutoff',sci(cutoff)]])+
    table('Signed residuals · input minus fit in working units',['ID',...genes],body)+
    matrix('Reconstruction in original units',restored,sampleIDs,genes,'ID')+
    formula([`σ² = ${vector(r.spectrum)}`,`Frobenius norm of residual = ${fmt(Math.sqrt(sse))}`])+
    `<p>The error is measured before undoing any change of scale. Probe methods normalize Xcω to a column q, then use qqᵀXc.</p>`);
}
function nmfLab(s){
  const w=[[1,2],[3,1]],h=[[2,1,0],[1,0,2]],target=mm(w,h);
  let a=w.map(([x,y])=>[x*s.scale,y]),b=s.paired?[mul(h[0],1/s.scale),h[1]]:h;
  if(s.permute){
    a=a.map(([x,y])=>[y,x]);
    if(s.paired)b=b.slice().reverse();
  }
  const product=mm(a,b),error=fro2(delta(product,target));
  return out(error<1e-15?'The product is unchanged. Its factors can look different because their scales or order can compensate.':
    'The product changed because only one factor was transformed.',
    metrics([['Squared product change',fmt(error)],['First cell',fmt(product[0][0])]])+
    duo(matrix('New W',a),matrix('New H',b))+matrix('New product WH',product)+matrix('Original product',target)+
    formula([`First cell = ${fmt(a[0][0])}×${fmt(b[0][0])} + ${fmt(a[0][1])}×${fmt(b[1][0])}`]),error>1e-15);
}
