'use strict';
const D = JSON.parse(document.querySelector('#records').textContent);
const $ = s => document.querySelector(s);
const e = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
function formulaMarkup(value){
  const letters={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','ᵢ':'i','ⱼ':'j','ₘ':'m','₋':'−'};
  return e(value).replace(/[₀-₇ᵢⱼₘ₋]+/g,t=>'<sub>'+Array.from(t,c=>letters[c]).join('')+'</sub>')
    .replace(/ {2,}and {2,}/g,'<br>').replace(/ {3,}/g,'<br>').replace(' raised to HR','<sup>HR</sup>');
}
const digits = k => String(k).padStart(2, '0');
const seq = n => Array.from({length:n}, (_,i)=>i);
const sum = a => a.reduce((s,v)=>s+v,0);
const mean = a => sum(a)/a.length;
const num = (x, places=2) => Number.isFinite(x) ?
  (Math.abs(x)<.5*10**(-places)?0:x).toLocaleString('en-US',{maximumFractionDigits:places,minimumFractionDigits:places}) : 'Undefined';
const pct = (x,p=1) => Number.isFinite(x)?num(x*100,p)+'%':'Undefined';
const labelNum = n => typeof n==='number'?n.toLocaleString('en-US',{maximumFractionDigits:5}):n;
const colors = ['#086358','#bf471f','#485a9c','#876009','#733d75','#197493'];
const palette = i=>colors[i%colors.length];
let chartIndex = 0;

function grid(headers, rows, label='Values') {
  const cells = rows.map(row=>'<tr>'+row.map((v,i)=>{
    const tag=i?'td':'th scope="row"';
    return `<${tag}>${e(labelNum(v))}</${i?'td':'th'}>`;
  }).join('')+'</tr>').join('');
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${e(label)}"><table>
    <caption class="sr">${e(label)}</caption><thead><tr>${headers.map(v=>`<th scope="col">${e(v)}</th>`).join('')}</tr></thead>
    <tbody>${cells}</tbody></table></div>`;
}
function foldTable(headers, rows, label='View data table') {
  return `<details class="table-fold"><summary>${e(label)}</summary>${grid(headers,rows,label)}</details>`;
}
function ticks(lo,hi,target) {
  if (lo===hi) { lo-=.5; hi+=.5; }
  const raw=(hi-lo)/target, power=10**Math.floor(Math.log10(raw));
  const step=[1,2,2.5,5,10].find(k=>k>=raw/power-1e-9)*power;
  const start=Math.ceil(lo/step-1e-8)*step;
  return seq(Math.floor((hi-start)/step+1e-8)+1).map(i=>+(start+i*step).toPrecision(8));
}
function mark(x,y,i,color,r=4) {
  if(i%3===1) return `<rect x="${x-r}" y="${y-r}" width="${r*2}" height="${r*2}" fill="${color}"/>`;
  if(i%3===2) return `<path d="M${x} ${y-r-1}l${r+1} ${r+1} -${r+1} ${r+1} -${r+1} -${r+1}z" fill="${color}"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
}
function plot(opts) {
  const {title,unit,axis='',series,labels,kind='line',caption='',guide=false}=opts;
  const id='fig-'+(++chartIndex);
  const xs=opts.x||seq(labels?labels.length:series[0].values.length);
  const cats=!!labels, bar=kind==='bar';
  const allX=series.flatMap(s=>s.x||xs);
  const allY=series.flatMap(s=>s.values).filter(Number.isFinite);
  const domain=(values,forceZero)=>{
    let lo=Math.min(...values), hi=Math.max(...values);
    if(forceZero){lo=Math.min(0,lo);hi=Math.max(0,hi);}
    const extra=lo===hi?Math.max(.25,Math.abs(hi)*.05):(hi-lo)*(opts.showValues ? .22 : .075);
    return [lo===0&&forceZero?0:lo-extra,hi===0&&forceZero&&lo!==hi?0:hi+extra];
  };
  const [xmin,xmax]=opts.xlim||(cats?[bar?-.5:-.17, labels.length-(bar?.5:.83)]:domain(allX,false));
  const [ymin,ymax]=opts.ylim||domain(allY,bar||opts.zero);
  const W=560, L=64, R=W-22, T=13;
  const long=cats&&labels.join('').length>40;
  const B=(opts.h|| (guide?175:238))-6;
  const H=B+(long?100:41);
  const X=v=>L+(v-xmin)/(xmax-xmin)*(R-L);
  const Y=v=>B-(v-ymin)/(ymax-ymin)*(B-T);
  const yTicks=ticks(ymin,ymax,5);
  const xt=cats?xs:ticks(xmin,xmax,5);
  const paint=s=>s.color||palette(series.indexOf(s));
  let art='';
  for(const u of yTicks) {
    const y=Y(u);
    const label=Math.abs(u)>=(opts.showValues ? 1000 : 10000)?(u/1000)+'k':labelNum(u);
    art+=`<path d="M${L} ${y}H${R}" stroke="${u===0?'#74938a':'#cddad4'}"/>
      <text x="${L-10}" y="${y+5}" text-anchor="end">${e(label)}</text>`;
  }
  art+=`<path d="M${L} ${T}V${B}H${R}" fill="none" stroke="#94aca5"/>`;
  xt.forEach((v,i)=>{
    const x=X(v);
    const label=cats?labels[i]:labelNum(v);
    const anchor=long?'end':cats&&String(label).length<=6?'middle':(x>R-24?'end':(x<L+15?'start':'middle'));
    art+=`<path d="M${x} ${B}v5" stroke="#94aca5"/><text transform="translate(${x} ${B+(long?35:26)}) ${long?'rotate(-34)':''}" text-anchor="${anchor}">${e(label)}</text>`;
  });
  if (Number.isFinite(opts.cursor)) {
    const pos=X(opts.cursor);
    art+=`<path d="M${pos} ${T}V${B}" stroke="#8c5d31" stroke-width="2" stroke-dasharray="4 4"/>`;
  }
  if(opts.residuals) opts.residuals.forEach(([a,b],i)=>{
    art+=`<path d="M${X(xs[i])} ${Y(a)}V${Y(b)}" stroke="#bb4922" stroke-dasharray="4 3" stroke-width="2"/>`;
  });
  series.forEach((s,i)=>{
    const c=paint(s), shape=s.kind||kind, x=s.x||xs;
    const pts=s.values.map((v,j)=>[X(x[j]),Y(v)]);
    const path=pts.map(([a,b],j)=>j?(s.step?'H'+a+'V'+b:'L'+a+' '+b):'M'+a+' '+b).join('');
    art+=`<g opacity="${s.opacity??1}">`;
    if(shape==='line'){
      const dash=s.dash??['','8 4','3 4','12 5 3 5'][i%4];
      art+=`<path d="${path}" fill="none" stroke="${c}" stroke-width="${s.width||3.4}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash||'none'}"/>`;
    }
    pts.forEach(([a,b],j)=>{
      if (shape==='bar'){
        const groupWidth=(R-L)/xs.length*(opts.showValues ? .82 : .72), width=groupWidth/series.length;
        art+=`<rect x="${a-groupWidth/2+i*width+1}" y="${Math.min(b,Y(0))}" width="${width-2}" height="${Math.abs(b-Y(0))}" rx="1.6" fill="${c}"/>`;
        if(opts.showValues){
          const value=s.values[j];
          const mid=a-groupWidth/2+(i+.5)*width;
          art+=`<text x="${mid}" y="${b+(value<0?22:-7)}" text-anchor="middle">${e(num(value,opts.precision??2))}</text>`;
        }
      } else if(shape==='dot'||s.dots||(shape==='line'&&cats&&s.dots!==false)){
        art+=mark(a,b,s.symbol??i,c,s.r||4.7);
      }
    });
    art+='</g>';
  });
  const legend=series.filter(s=>!s.silent).map(s=>{
    const i=series.indexOf(s);
    const line=(s.kind||kind)==='line';
    const dash=s.dash??['','8 4','3 4','12 5 3 5'][i%4];
    const glyph=line?`<svg width="30" height="14" viewBox="0 0 30 14"><path d="M0 7H30" stroke="${paint(s)}" stroke-width="2.7" stroke-dasharray="${dash||'none'}"/>${(s.dots||cats)&&s.dots!==false?mark(15,7,s.symbol??i,paint(s),3.7):''}</svg>`:
      bar?'▮':['●','■','◆'][(s.symbol??i)%3];
    return `<span style="--series:${paint(s)}"><i aria-hidden="true">${glyph}</i> ${e(s.name)}</span>`;
  }).join('');
  const table=series.some(s=>s.x)?
    foldTable(['Series',axis||'x',unit],series.flatMap(s=>s.values.map((y,i)=>[s.name,(s.x||xs)[i],y])),'Data for '+title):
    foldTable([axis||'Case',...series.map(s=>s.name+' · '+unit)],xs.map((v,i)=>[labels?.[i]??v,...series.map(s=>s.values[i])]),'Data for '+title);
  return `<figure class="figure">
    <figcaption id="${id}"><strong>${e(title)}</strong><span>${e(unit)}</span></figcaption>
    <div class="legend">${legend}</div>
    <svg class="plot" ${opts.drag?'data-drag="'+[xmin,xmax,ymin,ymax,L,R,T,B].join(',')+'"':''} role="img" aria-labelledby="${id}" viewBox="0 0 ${W} ${H}">${art}</svg>
    ${axis?`<div class="axis">${e(axis)}</div>`:''}${caption?`<p class="caption">${e(caption)}</p>`:''}
    ${guide?'':table}</figure>`;
}
function series(name,values,options={}) { return {name,values,...options}; }
function metrics(...pairs){
  return '<dl class="metrics">'+pairs.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')+'</dl>';
}
function note(title,body,tone='') {
  return `<div class="note ${tone}"><strong>${e(title)}</strong><p>${e(body)}</p></div>`;
}
