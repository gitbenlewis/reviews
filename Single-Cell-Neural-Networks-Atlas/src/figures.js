function svg(w,h,desc,body,cls=""){
  return `<svg class="figure ${cls}" role="img" aria-label="${esc(desc)}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}
function txt(x,y,s,c="",anchor="middle"){
  return `<text x="${x}" y="${y}" class="${c}" text-anchor="${anchor}">${esc(s)}</text>`;
}
function line(x,y,x2,y2,stroke="#ccdad8",width=1,extra=""){
  return `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
}
function rect(x,y,w,h,c,r=2){
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
}
function dot(x,y,r,fill,edge="none"){
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>`;
}
function flowFigure(index=0,selected=-1) {
  const tr = D.runtime.trace, x = tr.counts[index], mu=tr.mu[index], pred=tr.marginal[index];
  const yin = x.map((c,i)=>82+i*47), middle=[116,230];
  const navy="#194962",jade="#007664",clay="#b54d27",pale="#f8faf5";
  let body = "";
  // The strands encode a dense connection pattern, not fitted weights.
  for(const [i,y] of yin.entries()){
    for(const [j,v] of middle.entries()){
      const strong = i===selected;
      for(let l=0;l<5;l++){
        const d=(l-2)*3.5;
        const path1=`M100 ${y} C161 ${y+d*3},191 ${v+d*2},278 ${v}`;
        const path2=`M278 ${v} C358 ${v+d*2},395 ${y+d*3},456 ${y}`;
        body+=`<path d="${path1}" stroke="${strong?clay:navy}" stroke-opacity="${strong?.77:selected<0?.34:.16}" stroke-width="${strong?1.4:1}" fill="none"/>
          <path d="${path2}" stroke="${strong?clay:jade}" stroke-opacity="${strong?.83:selected<0?.44:.18}" stroke-width="${strong?1.45:1.1}" fill="none"/>`;
      }
    }
    const shade=i===selected?clay:navy;
    body+=txt(13,y+7,String.fromCharCode(65+i),"var","start")+txt(49,y+7,x[i],"num","end");
    body+=rect(60,y-11,28,22,"#d6e1e1",2)+rect(60,y-11,28*x[i]/5,22,shade);
    body+=dot(100,y,5.1,pale,shade)+dot(456,y,5.1,pale,i===selected?clay:jade);
    body+=rect(469,y-11,mu[i]*19,22,"#a4d0c1")+rect(469,y-11,pred[i]*19,22,i===selected?clay:jade);
    body+=txt(571,y+7,fmt(pred[i],2),"num","end");
  }
  for(const [i,y] of middle.entries()){
    const sx=Math.sqrt(tr.variance[index][i]),m=tr.location[index][i],pts=[];
    for(let j=-32;j<=32;j++)pts.push(`${278+j} ${y+10-27/sx*Math.exp(-(((j-7*m)/12)**2)/(2*sx*sx))}`);
    body+=dot(278,y,40,pale,clay)+`<path d="M246 ${y+10} L${pts.join(" L")} L310 ${y+10}Z" fill="#eec6a9" stroke="${clay}" stroke-width="1.5"/>`+
      txt(278,y+28,"z"+(i?"₂":"₁"),"var");
  }
  body+=txt(21,27,"Observed","caption","start")+txt(278,27,"Posterior","caption")+txt(559,27,"Expected","caption","end");
  body+=txt(21,51,"RNA counts","minor","start")+txt(278,51,"latent state","minor")+txt(559,51,"after gate","minor","end");
  body+=line(106,302,220,302,navy,1.2)+line(336,302,450,302,jade,1.2)+
    `<path d="M214 297l7 5-7 5m230-10 7 5-7 5" stroke="#285b5a" fill="none" stroke-width="1.8"/>`+
    txt(162,330,"Encoder","caption")+txt(392,330,"Decoder","caption");
  return svg(580,346,`Untrained scVI. Observed counts ${x.join(", ")} to a two-coordinate posterior. Expected counts at its mean ${pred.map(a=>fmt(a,2)).join(", ")}.`,body,"flow");
}
function barPlot(rows,max=1,percent=false) {
  const show = v=>percent?pct(v):fmt(v);
  return `<div class="bars">${rows.map(([k,v])=>`<div><span>${esc(names[k]||k)}</span>
    <span class="track"><i style="width:${100*v/max}%;background:${ink(k)}"></i></span>
    <strong>${show(v)}</strong></div>`).join("")}</div>`;
}
function foldPlot(keys,metric,kind) {
  const a=metrics(keys[0],kind);
  let body="",h=64+34*a.length;
  const vals=keys.flatMap(k=>metrics(k,kind).map(r=>r[metric]));
  const upper=Math.min(1,Math.ceil(Math.max(...vals)*10+0.4)/10);
  const lower=Math.max(0,Math.floor(Math.min(...vals)*10-.4)/10);
  const x=v=>78+412*(v-lower)/(upper-lower);
  for(let i=0;i<=4;i++){
    const v=lower+i*(upper-lower)/4;
    body+=line(x(v),26,x(v),h-28,"#cdd9d4",1,'stroke-dasharray="3 4"')+txt(x(v),18,fmt(v,2),"ticks");
  }
  a.forEach((row,i)=>{
    const positions=keys.map(k=>metrics(k,kind)[i][metric]);
    const y=47+34*i;
    body+=txt(53,y+5,kind==="site"?row.fold.replace("site","Site "):row.fold,"var","end");
    body+=line(68,y,494,y,"#dbe2de",1);
    body+=line(x(Math.min(...positions)),y,x(Math.max(...positions)),y,"#95a6a3",2.5);
    for(const [j,val] of positions.entries()){
      const dx=x(val),dy=y+(j-((keys.length-1)/2))*4.5;
      const color=ink(keys[j]);
      body+=j===1?rect(dx-5.5,dy-5.5,11,11,color,1):j===2?
        `<path d="M${dx} ${dy-7}l7 13h-14Z" fill="${color}" stroke="#fff" stroke-width="1"/>`:j===3?
        `<path d="M${dx} ${dy-7}l7 7-7 7-7-7Z" fill="${color}" stroke="#fff" stroke-width="1"/>`:dot(dx,dy,6.2,color,"#fff");
    }
  });
  body+=txt(282,h-4,{f1:"Macro-F1",common_f1:"Macro-F1 · common labels",accuracy:"All-cell accuracy",ece:"Calibration error",reject_f1:"Macro-F1 with rejection"}[metric],"ticks");
  return svg(522,h,`${metric} for ${keys.map(k=>names[k]).join(", ")} on matched ${kind} splits. Full values in the table below.`,body);
}
function reliability(k){
  const rows = metrics(k);
  let points="",s="";
  for(let j=0;j<=4;j++){
    const val=j/4,x=66+342*val,y=279-236*val;
    s+=line(66,y,408,y)+line(x,43,x,279)+txt(x,301,pct(val,0),"ticks")+txt(56,y+4,pct(val,0),"ticks","end");
  }
  for(let j=0;j<10;j++){
    const b=rows.map(r=>r.bins[j]),n=b.reduce((a,v)=>a+v[0],0);
    if(!n)continue;
    const hit=b.reduce((a,v)=>a+v[1],0)/n,conf=b.reduce((a,v)=>a+v[2],0)/n;
    points+=dot(66+342*conf,279-236*hit,3+Math.sqrt(n)/10,ink(k),"white");
  }
  return svg(438,338,"Confidence against observed accuracy in ten bins, pooled over supported test cells. Larger marks have more cells.",s+line(66,279,408,43,"#765643",1.8,'stroke-dasharray="6 4"')+points+
    txt(66,23,"Observed accuracy","caption","start")+txt(230,329,"Mean predicted confidence","caption"));
}
