const B=Bayes, {range,sum}=B, {labs,lessons,cases,terms,sources,diagnostics,aml}=DATA;
const $=selector=>document.querySelector(selector);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'","&#39;");
const fmt=(v,n=4)=>v==null?'—':Number(v).toFixed(n).replace(/^-/, '−');
const pct=(v,n=1)=>v==null?'undefined':v>0&&v*100<.5*10**-n?(v*100).toExponential(2)+'%':
  v<1&&v*100>100-.5*10**-n?'over '+fmt(100-10**-n,n)+'%':fmt(v*100,n)+'%';
const span=(xs,f=pct)=>xs.map(x=>f(x)).join(' to ');
const points=(v,n=2)=>(v>0?'+':'')+fmt(100*v,n)+' pp';
const pad=i=>String(i).padStart(2,'0');
const tag=t=>`<div class="tag">${t}</div>`;
const heading=(t,sub='')=>`<h2>${t}</h2>${sub?`<p class="sub">${sub}</p>`:''}`;
const details=(title,body,open=false,style='')=>`<details class="${style}" ${open?'open':''}><summary>${title}</summary><div class="inside">${body}</div></details>`;
const citation=ids=>ids.map(k=>`<a class="ref" href="#source-${Number(k.slice(1))}" aria-label="Source ${Number(k.slice(1))}">[${Number(k.slice(1))}]</a>`).join(' ');
const link=(href,text,style='')=>`<a class="${style}" href="#${esc(href)}">${text}</a>`;
const note=(title,body,warn=false)=>`<aside class="note${warn?' warn':''}"><strong>${title}</strong><p>${body}</p></aside>`;
const columns=(a,b,style='')=>`<div class="columns ${style}"><div>${a}</div><div>${b}</div></div>`;
function metrics(...items) {
  return `<dl class="metrics">${items.map(([key,v,line=''])=>`<div><dt>${key}</dt><dd>${v}<span>${line}</span></dd></div>`).join('')}</dl>`;
}
function table(caption,cols,rows) {
  return `<div class="table" role="region" tabindex="0" aria-label="${esc(caption)}"><table><caption>${esc(caption)}</caption><thead><tr>${cols.map(s=>`<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((s,i)=>i?`<td>${esc(s)}</td>`:`<th scope="row">${esc(s)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const ink=['#006760','#b25024','#485d9e','#8b3a69'];
const svgText=(x,y,s,align='middle',cls='')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${align}">${esc(s)}</text>`;
const stroke=(x,y,x1,y1,color='#d9e2dd',extra='')=>`<line x1="${x}" y1="${y}" x2="${x1}" y2="${y1}" stroke="${color}" ${extra}/>`;
function svg(title,h,body,w=460) {
  return `<svg class="plot" role="img" aria-label="${esc(title)}" viewBox="0 0 ${w} ${h}"><title>${esc(title)}</title>${body}</svg>`;
}
const legend=(names,style='line')=>names.length?`<div class="legend">${names.map((n,i)=>`<span><i style="--key:${ink[i]}" class="${style} k${i}"></i>${n}</span>`).join('')}</div>`:'';
const figure=(title,graphic,explanation,keys=[],style='line')=>`<figure><figcaption>${title}</figcaption>${legend(keys,style)}${graphic}<p>${explanation}</p></figure>`;
const path=(pairs,X,Y)=>pairs.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(2)+','+Y(y).toFixed(2)).join('');
function ticks(lo,hi,n=4) {return range(n+1).map(i=>lo+(hi-lo)*i/n);}
const axisLabel=x=>String(Number(x.toFixed(3))).replace('-','−');
function graph(label,series,{xmin=0,xmax=1,ymin=0,ymax,xticks=ticks(xmin,xmax),height=220,
    xlabel=axisLabel,ylabel=axisLabel,overlay=()=>'',mark=null,fill=null,points=[],after=()=>'',width=2.8}={}) {
  const left=52, right=436, top=18, bottom=height-33;
  const X=x=>left+(right-left)*(x-xmin)/(xmax-xmin);
  const extent=ymax??Math.ceil(Math.max(...series.flatMap(rows=>rows.map(r=>r[1])))*1.05*10)/10;
  const Y=y=>bottom-(bottom-top)*(y-ymin)/(extent-ymin);
  let g=ticks(ymin,extent,height<135?1:4).map(y=>stroke(left,Y(y),right,Y(y))+svgText(left-7,Y(y)+4,ylabel(y),'end')).join('');
  if (ymin<0) g+=stroke(left,Y(0),right,Y(0),'#92ada7');
  g+=overlay(X,Y);
  if(fill) {
    const [i,lo,hi]=fill;
    const rows=series[i].filter(([x])=>x>=lo&&x<=hi);
    if(rows.length) g+=`<path d="${path([[rows[0][0],0],...rows,[rows.at(-1)[0],0]],X,Y)}Z" fill="#a4dfcf" opacity=".73"/>`;
  }
  if(mark!==null) g+=stroke(X(mark),top,X(mark),bottom,'#546565','stroke-dasharray="3 4" stroke-width="1.5"');
  series.forEach((rows,i)=>{
    const dash=['','9 5','3 4','12 3 3 3'][i];
    g+=`<path d="${path(rows,X,Y)}" stroke="${ink[i]}" stroke-width="${width}" stroke-linejoin="round" fill="none" stroke-dasharray="${dash}"/>`;
  });
  g+=points.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="#172e36" stroke="white" stroke-width="1.4"/>`).join('');
  g+=after(X,Y)+stroke(left,bottom,right,bottom,'#647f7b');
  g+=xticks.map(x=>stroke(X(x),bottom,X(x),bottom+5,'#647f7b')+svgText(X(x),bottom+28,xlabel(x))).join('');
  return svg(label,height+6,g);
}
const curve=(f,knots=[])=>[...new Set([...ticks(0,1,240),...knots])].sort((a,b)=>a-b).map(x=>[x,f(x)]);
function bars(label,series,{start=0,highlight=-1,axis=axisLabel,scale=x=>pct(x,0),height=211,ref=null,shade=()=>false}={}) {
  const left=48,H=height-33,W=396,step=W/series[0].length;
  const ymax=Math.max(ref||0,...series.flat())*1.1 || 1;
  const Y=y=>H-(H-18)*y/ymax;
  let g=ticks(0,ymax,3).map(y=>stroke(left,Y(y),444,Y(y))+svgText(40,Y(y)+4,scale(y),'end')).join('');
  const every=Math.ceil(series[0].length/12);
  const w=step*.78/series.length;
  series.forEach((mass,k)=>mass.forEach((y,i)=>{
    const x=left+step*(i+.11)+w*k;
    const special=i===highlight||shade(i);
    g+=`<rect x="${x}" width="${Math.max(w-.7,.6)}" y="${Y(y)}" height="${H-Y(y)}" fill="${special?'#15685e':ink[k]}" opacity="${k===0&&highlight>=0&&!special?.31:1}" ${special?'stroke="#123d40" stroke-width="1.5"':''}/>`;
    if(!k && i%every===0) g+=svgText(left+step*(i+.5),H+28,axis(start+i));
  }));
  if(ref!=null) g+=stroke(left,Y(ref),444,Y(ref),ink[1],'stroke-dasharray="6 3" stroke-width="2"');
  return svg(label,height+6,g+stroke(left,H,444,H,'#647f7b'));
}
function sitePlot(estimates) {
  const X=x=>65+362*x;
  let g=ticks(0,1).map(x=>stroke(X(x),7,X(x),204)+svgText(X(x),224,pct(x,0))).join('');
  estimates.forEach(({y,n,raw,m,band},i)=>{
    const Y=21+33*i;
    g+=svgText(1,Y+4,'ABCDEF'[i]+' '+y+'/'+n,'start')
      +stroke(X(band[0]),Y,X(band[1]),Y,ink[0],'stroke-width="2.5"')
      +`<circle cx="${X(m)}" cy="${Y}" r="5.5" fill="${ink[0]}"/>
        <circle cx="${X(raw)}" cy="${Y-5}" r="5" fill="#fff" stroke="${ink[1]}" stroke-width="2.6"/>`;
  });
  return svg("Site estimates with central 90% intervals and observed proportions",235,g);
}
function probabilityFigures(r,short=false) {
  const prior=curve(B.pdf(r.h,r.h)), post=curve(B.pdf(r.a,r.b),r.band);
  const L=x=>x**r.y*(1-x)**(r.n-r.y);
  const peak=r.n?L(r.rate):1;
  const mass=r.mass;
  return figure('Beliefs about the success rate',graph('Prior and posterior density on the probability scale',[post,prior],
    {fill:[0,...r.band],mark:r.m,height:short?202:245})+
    `<div class="axis">Success rate p · density above</div><div class="strip">Relative likelihood · peak = 1</div>`+
    graph('Likelihood, scaled separately to its maximum',[curve(x=>L(x)/peak)],{ymax:1,height:89,width:2.2}),
    `Shading covers the middle 90% of the posterior, ${span(r.band)}. The vertical line marks its mean.${short?'':' The lower strip measures relative support. Its area has no probability interpretation.'}`,
    [`Posterior · Beta(${r.a}, ${r.b})`,`Prior · Beta(${r.h}, ${r.h})`]);
}
function batchPlot(r) {
  return figure('Successes in the next ten trials',bars('Posterior predictive mass by count',[r.mass],{highlight:6,shade:i=>i>=6}),
    `Darker bars show six or more successes. Their probabilities add to ${pct(r.majority,2)}. Each bar is a probability for one count.`);
}
