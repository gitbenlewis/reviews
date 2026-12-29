const hex=t=>{
 const stops=[[242,199,118],[237,148,99],[172,96,148],[82,72,141],[33,62,111]];
 const v=Math.max(0,Math.min(1,t))*4,i=Math.min(3,Math.floor(v));
 return 'rgb('+stops[i].map((c,j)=>Math.round(c+(stops[i+1][j]-c)*(v-i))).join(',')+')';
};
const palette=range(201).map(i=>hex(i/200));
const shade=t=>t==null?'#cfd8d3':palette[Math.round(200*Math.min(1,Math.max(0,t)))];
const dist2=(xy,x,y)=>(xy[0]-x)**2+(xy[1]-y)**2;
function nearest(points,x,y) {
 let ix=-1,dist=Infinity;
 points.forEach((xy,i)=>{if(xy){let d=dist2(xy,x,y);if(d<dist){dist=d;ix=i;}}});
 return ix;
}
function scaleXY(points,x0,x1,y0,y1,fixed=null){
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const [xl,xh,yl,yh]=fixed||[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
 return points.map(([x,y])=>[x0+(x-xl)/(xh-xl||1)*(x1-x0),y1-(y-yl)/(yh-yl||1)*(y1-y0)]);
}
function renderPlot(canvas,plot){
 const w=Math.floor(canvas.parentElement.getBoundingClientRect().width);
 if(!w||!plot)return;
 const hero=plot.kind==='hero', phase=plot.kind==='phase', polar=plot.kind==='circle';
 const h=Math.round(plot.h|| (polar?Math.min(w,390):Math.max(245,w*(hero?.535:.6))));
 const r=Math.min(devicePixelRatio||1,2.5);
 canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);canvas.style.height=h+'px';
 const ctx=canvas.getContext('2d');ctx.scale(r,r);
 const circle=(x,y,rad,c,stroke,lw=1)=>{ctx.beginPath();ctx.arc(x,y,rad,0,2*Math.PI);if(c){ctx.fillStyle=c;ctx.fill();}if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}};
 const line=(a,b,c,lw=1)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.stroke();};
 const write=(str,x,y,size=12,col='#4c6364',align='center',bold=false,halo=false)=>{
   ctx.font=(bold?'600 ':'')+size+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
   if(halo){ctx.strokeStyle='#fcfcf8';ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeText(str,x,y);}
   ctx.fillStyle=col;ctx.fillText(str,x,y);
 };
 let coords,pointR=2,desc=i=>cellName(i),color=i=>colors[A.group[i]];
 let selected=plot.selected;
 if(polar){
   const cx=w/2,cy=h/2,rad=Math.min(w,h)*.395;
   const loc=(n,radius)=>[cx+Math.sin(n*2*Math.PI)*radius,cy-Math.cos(n*2*Math.PI)*radius];
   for(const rr of [rad,rad*.70])circle(cx,cy,rr,null,'#bccac3',1);
   for(let j=0;j<24;j++)line(loc(j/24,rad+2),loc(j/24,rad+(j%6?6:11)),'#829b93',1);
   coords=Y.pairs.map(p=>loc(p[0],rad));
   ctx.globalAlpha=.25;
   Y.pairs.forEach(([m,p])=>{circle(...loc(m,rad),1.7,'#097d72');circle(...loc(p,.70*rad),1.7,'#b0492c');});
   ctx.globalAlpha=1;
   line([cx,cy],loc(plot.cut,rad+11),'#424e6b',2);
   const row=Y.pairs[selected],pred=loc(row[1],rad*.7);
   line(coords[selected],pred,'#23434a',2); circle(...pred,7,'#d26d45','#fff',2);circle(...coords[selected],7,'#05736c','#fff',2);
   selected=null;desc=i=>'Pair '+(i+1)+' · '+num(Y.pairs[i][0],3)+' turns';
   write('Image',cx,cy-rad-21,12,'#056b65','center',true,true);
   write('RNA',cx,cy+rad*.70-16,12,'#a34225','center',true,true);
 }else if(phase){
   const g=plot.gene, raw=plot.raw, x=raw?g.s:g.ms,y=raw?g.u:g.mu;
   const maxX=Math.max(...x)*1.05||1,maxY=Math.max(...y)*1.05||1;
   const X=t=>50+t/maxX*(w-67),V=t=>h-43-t/maxY*(h-69);
   coords=x.map((v,i)=>[X(v),V(y[i])]);pointR=2.2;
   for(let j=0;j<=4;j++){
     const yy=maxY*j/4,xx=maxX*j/4;
     line([50,V(yy)],[w-17,V(yy)],'#dce5df');
     write(num(yy,1),43,V(yy),10,'#506263','right');
     write(num(xx,1),X(xx),h-28,10);
   }
   write(raw?'Spliced counts':'Spliced moment',w/2,h-9,12);write(raw?'Unspliced counts':'Unspliced moment',50,11,12,'#435556','left');
   if(!raw&&g.slope){
     let xmax=Math.min(maxX,maxY/g.slope);
     ctx.setLineDash([5,4]);line([50,V(0)],[X(xmax),V(xmax*g.slope)],'#405562',1.8);ctx.setLineDash([]);
   }
   desc=i=>cellName(i)+' · '+num(x[i],raw?0:3)+' / '+num(y[i],raw?0:3);
 }else{
   const human=plot.kind==='marrow',data=human?M:A;
   coords=scaleXY(data.xy,w*.069,w*.933,hero?39:27,h-(hero?42:30));
   pointR=Math.max(1.65,Math.min(3.4,w/(hero?216:210)));
   if(human)pointR*=.82;
   if(plot.values)color=i=>shade(plot.values[i]);
   if(plot.categories)color=i=>plot.categories[i];
   desc=i=>cellName(i)+' · '+(human?'Cluster '+M.clusters[i]:A.groups[A.group[i]])+(plot.values?' · '+num(plot.values[i],3):'');
 }
 if(!polar){
   ctx.globalAlpha=phase?.55:hero?.92:.83;
   coords.forEach(([x,y],i)=>circle(x,y,pointR,color(i)));
   ctx.globalAlpha=1;
   if(plot.arrows){
     const bins=new Map(),bw=w<460?27:32;
     coords.forEach(([x,y],i)=>{
       const k=Math.floor(x/bw)+'-'+Math.floor(y/bw),s=bins.get(k)||[0,0,0,0,0];
       s[0]+=x;s[1]+=y;s[2]+=A.arrow[i][0];s[3]-=A.arrow[i][1];s[4]++;bins.set(k,s);
     });
     for(let [x,y,u,v,n] of bins.values()){
       if(n<4)continue;
       x/=n;y/=n;u*=85/n;v*=85/n;
       const length=Math.hypot(u,v);if(length<3)continue;
       const c='#173235',p=[x+u,y+v],theta=Math.atan2(v,u);
       line([x,y],p,c,1.3);
       for(const a of [-.55,.55])line(p,[p[0]-Math.cos(theta+a)*4,p[1]-Math.sin(theta+a)*4],c,1.5);
     }
   }
   if(hero&&plot.labels){
     const spots=[[.83,.07,.69,.068],[.85,.49,.84,.79],[.49,.38,.414,.135],[.27,.81,.154,.91],[.19,.48,.145,.22],[.44,.86,.55,.953],[.47,.67,.631,.685]];
     const fs=w<420?11:13;
     spots.forEach(([x,y,u,v],j)=>{
       const name=w<455?['Ngn3 low','Ngn3 high','Fev+','Alpha','Beta','Epsilon','Delta'][j]:A.groups[j];
       const ax=(.069+x*.864)*w,ay=39+y*(h-81),tx=u*w,ty=v*h;
       const start=coords.reduce((best,pt,i)=>A.group[i]===j&&dist2(pt,ax,ay)<dist2(best,ax,ay)?pt:best,[1e4,1e4]);
       line(start,[tx,ty],colors[j],1.15);
       write(name,tx,ty,fs,'#253d41','center',true,true);
     });
   }
   if(plot.highlight){
     plot.highlight.forEach(i=>circle(...coords[i],pointR+1,'#f3c574','#344f56',1.1));
   }
   if(plot.origin!=null){
     const [x,y]=coords[plot.origin];ctx.fillStyle='#fff';ctx.strokeStyle='#132e32';ctx.lineWidth=2;
     ctx.fillRect(x-5,y-5,10,10);ctx.strokeRect(x-5,y-5,10,10);
   }
   if(selected!=null){
     const [x,y]=coords[selected];circle(x,y,10,'#fefefa','#132e32',2);circle(x,y,5,color(selected),'#132e32',1.2);
   }
   if(!phase&&w>330){
     line([16,h-20],[37,h-20],'#69817d');line([16,h-20],[16,h-41],'#69817d');
     write('UMAP',15,h-10,9,'#536865','left');
   }
 }
 if(plot.key){
   const tip=canvas.nextElementSibling;
   const hit=e=>{let b=canvas.getBoundingClientRect();return nearest(coords,e.clientX-b.left,e.clientY-b.top);};
   canvas.onpointermove=e=>{if(e.pointerType==='touch')return;const i=hit(e);if(i>=0){tip.textContent=desc(i);tip.hidden=false;}};
   canvas.onpointerleave=()=>tip.hidden=true;
   canvas.onclick=e=>{const i=hit(e);if(i>=0)setParam(plot.key,i+1);};
 }
}
function drawAll(){$$('canvas[data-plot]').forEach(c=>renderPlot(c,plots[+c.dataset.plot]));}
const svg=(w,h,content,label)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" class="tinyplot">${content}</svg>`;
const pathline=(pts,c,width=2)=>`<path d="${pts.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ')}" stroke="${c}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}"/>`;
const disc=(x,y,r,c)=>`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${c}"/>`;
function lines(series,names,xlabel,ylabel,pal=colors,bounds){
 const all=series.flat().filter(Number.isFinite);
 const lo=bounds?bounds[0]:Math.min(0,...all),hi=bounds?bounds[1]:Math.max(...all, .0001)*1.05;
 const y=v=>193-(v-lo)/(hi-lo)*150;
 let body=`<g font-family="Arial,sans-serif" fill="#506565" font-size="13"><text x="56" y="18">${esc(ylabel)}</text><text x="260" y="224" text-anchor="middle">${esc(xlabel)}</text>`;
 for(let j=0;j<=3;j++){
   let v=lo+j*(hi-lo)/3;
   body+=pathline([[56,y(v)],[490,y(v)]],'#d4dfda',1)+`<text x="47" y="${y(v)+4}" text-anchor="end">${num(v,2)}</text>`;
 }
 series.forEach((row,i)=>{
   let pts=[];const flush=()=>{if(pts.length)body+=pathline(pts,pal[i],3);pts=[];};
   row.forEach((v,k)=>{if(!Number.isFinite(v)){flush();return;}let pt=[56+434*k/(row.length-1),y(v)];pts.push(pt);if(row.length<24)body+=disc(...pt,3.5,pal[i]);});flush();
 });
 return `<div class="charts">${svg(508,235,body+'</g>',ylabel+' by '+xlabel)}${legend(names,pal)}</div>`;
}
