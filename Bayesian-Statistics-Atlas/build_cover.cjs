'use strict';
// Draw the first lab's density functions against the same axes, without labels.
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const B=require('./src/math.js');
const dest=path.resolve(__dirname,'../assets/covers/bayesian-updating.webp');
function draw({curves,outcomes,quantiles}){
  const canvas=document.createElement('canvas'), n=560;
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d');
  const X=x=>34+492*x,Y=y=>407-138*y;
  let seed=350004;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ink='#093d47',rust='#ad411c',teal='#047267',violet='#514388';
  const line=(a,b,x,y,color,w)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
  };
  const point=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
  c.fillStyle='#f5eedc';c.fillRect(0,0,n,n);
  for(let i=-1;i<18;i++) {
    const tone=i%4?'#e0dac8':'#c5cabc';
    line(X(i/16),0,X(i/16),560,tone,i%4?1:1.6);
    line(0,Y(i/4),560,Y(i/4),tone,i%4?1:1.6);
  }
  function trace(series,color,width,dashes=[]) {
    c.beginPath();
    series.forEach(([a,b],i)=>i?c.lineTo(X(a),Y(b)):c.moveTo(X(a),Y(b)));
    c.lineCap='round';c.lineJoin='round';c.setLineDash(dashes);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([]);
  }
  trace(curves[0],ink,1);
  c.lineTo(X(1),Y(0));c.closePath();c.save();c.clip();
  c.fillStyle='#99ccbe';c.fillRect(0,0,n,n);
  const [a,b]=quantiles;
  c.fillStyle='#46aa97';c.fillRect(X(a),0,X(b)-X(a),n);
  for(let i=-400;i<1000;i+=5) line(i,420,i+235,0,'#146660',1.4);
  for(let i=50;i<420;i+=4) line(X(a),i,X(b),i,'#d9efc866',.9);
  for(let i=0;i<36000;i++) {
    const x=rand()*560,y=rand()*407;
    if(rand()<Math.pow(y/407,2)) point(x,y,rand()*1.3,ink+'94');
  }
  c.restore();
  trace(curves[1],'#fff3d6',8);trace(curves[1],violet,4.8);
  trace(curves[2],'#fff3d6',10,[14,12]);trace(curves[2],rust,7,[14,12]);
  trace(curves[0],ink,8);
  c.setLineDash([2,10]);line(X(5/9),Y(0),X(5/9),Y(curves[0][300][1]),ink,4);c.setLineDash([]);
  point(X(5/9),Y(curves[0][300][1]),12,'#fff8dc');
  point(X(5/9),Y(curves[0][300][1]),8,ink);
  line(25,Y(0),535,Y(0),ink,4.5);
  for(let i=0;i<=20;i++)line(X(i/20),Y(0),X(i/20),Y(0)+(i%5?6:13),ink,2);
  outcomes.split('').forEach((s,i)=>{
    const x=87+96.5*i,y=484,pass=s==='1';
    point(x,y,34,pass?ink:rust);point(x,y,29,pass?teal:'#f5eedc');
    if(pass){
      line(x-13,y,x-4,y+10,'#f9f3e4',5.7);line(x-4,y+10,x+14,y-11,'#f9f3e4',5.7);
    }else{
      line(x-10,y-10,x+10,y+10,rust,5);line(x-10,y+10,x+10,y-10,rust,5);
    }
  });
  const noise=c.getImageData(0,0,n,n);
  for(let i=0;i<noise.data.length;i+=4){
    const d=(rand()+rand()-1)*29;
    for(let j=i;j<i+3;j++)noise.data[j]+=d;
  }
  c.putImageData(noise,0,0);
  return canvas.toDataURL('image/webp',.95).split(',')[1];
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({offline:true}),r=B.update();
    const curves=[[r.a,r.b],[5,5],[2,2]].map(pair=>{
      const f=B.pdf(...pair);return B.range(541).map(i=>[i/540,f(i/540)]);
    });
    const bytes=Buffer.from(await page.evaluate(draw,{curves,outcomes:r.bits,quantiles:r.band}),'base64');
    if(process.argv.includes('--check')){
      if(!bytes.equals(fs.readFileSync(dest)))throw Error('Stale cover');
    }else fs.writeFileSync(dest,bytes);
    console.log('560 × 560 WebP · '+bytes.length+' bytes');
  }finally{await browser.close();}
})();
