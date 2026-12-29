function joinLab(s){
  const locate=id=>D.labels.find(r=>r.id===id);
  const arrangements={aligned:sampleIDs,reverse:sampleIDs.slice().reverse(),shuffled:D.labels.map(r=>r.id),
    missing:['S3','S1','S4'],duplicate:['S3','S1','S4','S3']};
  const order=arrangements[s.order], records=order.map(locate);
  const raw=table('Metadata in supplied order',['Position','ID','Condition','Batch'],records.map((r,i)=>[i+1,r.id,r.condition,r.batch]));
  const repeated=order.find((id,i)=>order.indexOf(id)!==i);
  const missing=sampleIDs.filter(id=>!order.includes(id));
  if(repeated||missing.length)return out(`Join blocked. ${repeated?`Duplicate ${repeated}. `:''}Missing ${missing.join(', ')}. Resolve the keys before using labels.`,raw+teachingTable(),true);
  const rows=sampleIDs.map((id,i)=>s.join?records.find(r=>r.id===id):records[i]);
  const errors=rows.filter((r,i)=>r.id!==sampleIDs[i]).length;
  const mismatches=rows.filter((r,i)=>r.condition!==locate(sampleIDs[i]).condition).length;
  return out(errors?`${errors} IDs differ. ${mismatches} condition codes are wrong. Matching codes by chance can hide an ID error.`:
    'All keys match. The restored condition vector is (0, 0, 1, 1). Check IDs even if two orders happen to agree.',
    metrics([['ID mismatches',errors],['Wrong conditions',mismatches]])+
    table('Labels attached to assay rows',['Assay','Label ID','Condition','Batch','Match'],rows.map((r,i)=>[sampleIDs[i],r.id,r.condition,r.batch,r.id===sampleIDs[i]?'Yes':'No']))+raw, errors>0);
}
function productLab(s){
  const w=[D.vectors.weight,[0,.5,1],[1,-1]][s.col];
  const x=s.center?result.opening.centered:X;
  const m=matrix('Rows of '+(s.center?'Xc':'X'),x,sampleIDs,genes,'Sample');
  if(x[0].length!==w.length)return out('Incompatible shapes. The 4 × 3 input needs three weights, one for each column. A 2 × 1 column leaves C unmatched.',m,true);
  const r=x[s.sample],terms=r.map((v,i)=>v*w[i]);
  return out(`${sampleIDs[s.sample]} scores ${fmt(sum(terms))}. The column of weights matches A, B and C in order.`,
    formula([terms.map(t=>`(${fmt(t)})`).join(' + ')+' = '+fmt(sum(terms))])+
    table('One product cell',['Feature','Entry','Weight','Product'],genes.map((g,i)=>[g,r[i],w[i],fmt(terms[i])]))+
    matrix('Both score columns · XW',mm(x,tr([D.vectors.weight,[0,.5,1]])),sampleIDs,['One','Two'],'Sample')+m);
}
function plane(scale=31){
  let s='';
  for(let i=-4;i<=4;i++){
    const color=i?'#e2e8e6':'#789493', t=scale*i;
    s+=line(200+t,20,200+t,300,color)+line(60,160+t,340,160+t,color);
    if(i&&!(i%2))s+=label(200+t,176,i,'middle',11)+label(190,164-t,i,'end',11);
  }
  return s+label(349,165,'x')+label(202,13,'y');
}
function vectorLab(s){
  const a=[s.a,0], r=s.angle*Math.PI/180,b=mul([Math.cos(r),Math.sin(r)],s.b);
  const valid=!!(s.a&&s.b), dp=dot(a,b);
  const xy=p=>[200+31*p[0],160-31*p[1]];
  const chart=plane()+arrow(200,160,...xy(a))+arrow(200,160,...xy(b),'var(--rust)');
  return out(valid?`The dot product ${fmt(dp)} includes both lengths. Cosine removes the lengths and leaves only the angle.`:
    'Zero length makes cosine and angle undefined. The dot product still equals zero.',
    fig('Horizontal arrow a and rotated arrow b. A table of coordinates and lengths follows.',chart,400,320)+
    metrics([['Dot product',fmt(dp)],['Cosine',valid?fmt(dp/s.a/s.b):'Undefined'],['Angle between',valid?`${Math.min(s.angle,360-s.angle)}°`:'Undefined']])+
    table('Vectors and their sum',['Arrow','x','y','Length'],[a,b,add(a,b)].map((v,i)=>[['a','b','a + b'][i],...v.map(t=>fmt(t)),fmt(norm(v))])),!valid);
}
function cosine(a,b){
  const d=norm(a)*norm(b);
  return d?dot(a,b)/d:null;
}
function similarityLab(s){
  const rows=['Q','U','V'].map(key=>{
    const [a,b,c]=D.vectors[key];
    return key==='U'&&s.constant?[2,2,2]:[a*s.scale+s.shift,b,c];
  });
  const [q,u,v]=rows;
  const measures=[['Euclidean',x=>norm(sub(q,x)),1],['Manhattan',x=>sum(sub(q,x).map(Math.abs)),1],
    ['Cosine',x=>cosine(q,x),-1],['Correlation',x=>cosine(center(q),center(x)),-1]];
  const entries=measures.map(([name,fn,sign])=>{
    const [a,b]=[fn(u),fn(v)];
    const winner=a==null||b==null?'Undefined':Math.abs(a-b)<1e-12?'Tie':(a-b)*sign<0?'U':'V';
    return [name,fmt(a),fmt(b),winner];
  });
  const flat=entries.some(r=>r[3]==='Undefined');
  return out(`Euclidean choice for Q is ${entries[0][3]}. ${flat?'A constant vector has zero centered length. A correlation comparison is undefined.':'Minimize distance and maximize similarity. A shared translation changes angles from the origin.'}`,
    table('Neighbors of Q',['Rule','U','V','Choice'],entries)+matrix('Transformed coordinates',rows,['Q','U','V'],[1,2,3],'ID')+
    `<p>Multiply the first feature by ${s.scale} and add ${fmt(s.shift)}. The constant override, if enabled, applies afterward.</p>`,flat);
}
function basisLab(s){
  const {ax,ay,bx,by}=s, d=ax*by-ay*bx;
  const coords=d?[(4*by-3*bx)/d,(3*ax-4*ay)/d]:null;
  const xy=(x,y)=>[200+31*x,160-31*y];
  const a=xy(ax,ay),b=xy(bx,by),p=xy(4,3);
  const chart=plane()+`<polygon points="200,160 ${a.join(',')} ${xy(ax+bx,ay+by).join(',')} ${b.join(',')}" fill="#0d7369" opacity=".13"/>`+
    arrow(200,160,...a)+arrow(200,160,...b,'var(--rust)')+circle(...p,4,'var(--ink)')+label(p[0]+10,p[1]-6,'p','start')+
    circle(...a,9,'var(--teal)','data-handle="a"')+circle(...b,9,'var(--rust)','data-handle="b"');
  return out(d?`The orientation is ${d>0?'preserved':'reversed'}. Recover p=(4,3) with the two displayed coordinates.`:
    'The determinant is zero. The columns are dependent and unique coordinates are unavailable.',
    fig('Basis vectors and target (4,3). Use the sliders to change the same coordinates.',chart,400,320,'drag-plane')+
    metrics([['Signed determinant',fmt(d)],['Area',Math.abs(d)],['Coordinates',coords?vector(coords):'No unique pair']])+
    matrix('Basis columns',[[ax,bx],[ay,by]],['x','y'],['First','Second'],'Axis')+
    formula([`det B = (${ax})×(${by}) − (${bx})×(${ay}) = ${fmt(d)}`]),!d);
}
function compositionLab(s){
  const shear=[[1,s.shear],[0,1]],rot=[[0,-1],[1,0]], p=[2,1],move=s.offset?[-1,-2]:[0,0];
  const ops=[['Shear → rotate',shear,rot],['Rotate → shear',rot,shear]];
  const data=ops.map(([name,a,b])=>{
    const m=mm(b,a);
    return [name,vector(mv(a,p)),vector(m[0]),vector(m[1]),vector(mv(m,p)),vector(add(mv(m,p),move))];
  });
  const i=s.order==='rs'?0:1;
  const [name,a,b]=ops[i], mid=mv(a,p), last=add(mv(b,mid),move);
  const xy=v=>[206+20*v[0],148-20*v[1]];
  const points=[p,mid,last];
  return out(`${name} takes ${vector(p)} through ${vector(mid)} to ${vector(last)}. ${s.offset?'The last translation moves the origin to (−1, −2).':'The origin stays fixed.'}`,
    fig('Path from start to intermediate to final point. Both orders are tabulated.',line(24,148,398,148)+line(206,12,206,287)+
      arrow(...xy(p),...xy(mid))+arrow(...xy(mid),...xy(last),'var(--rust)')+
      points.map((v,j)=>{const [x,y]=xy(v);return circle(x,y,5,'var(--ink)')+label(x,y+(j===1?20:-11),['Start','Middle','End'][j]);}).join(''),412,300)+
    table('The two ordered compositions',['Order','Middle','Product row 1','Product row 2','Linear result','Final'],data)+
    `<p>The displayed products are linear. Any selected translation is added last and is absent from their two rows.</p>`);
}
