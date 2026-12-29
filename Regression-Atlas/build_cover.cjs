'use strict';
// A label-free plot of the first cubic fit, its training rows and one fresh response.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
const target=path.join(__dirname,'../assets/covers/regression-curves.webp');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'data/simulation.json'),'utf8'));
const trial=data.trials.find(d=>d.n===20&&d.sd===.8&&d.degree===3);
function draw({trial,grid}){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=560;
  const ctx=canvas.getContext('2d');
  let seed=621;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const x=a=>280+255*a,y=b=>301-129*b;
  function line(x1,y1,x2,y2,color,width){
    ctx.beginPath();
    ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function disk(cx,cy,r,color){
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();
  }
  const paper='#f8ead0',ink='#074b47',rust='#c34819';
  ctx.fillStyle=paper;ctx.fillRect(0,0,560,560);
  for(let i=-24;i<=24;i++){
    const major=i%5===0, color=major?'#bda883':'#e3d2b2',w=major?1.5:.65;
    line(x(i/20),0,x(i/20),560,color,w);line(0,y(i/10),560,y(i/10),color,w);
  }
  line(0,y(0),560,y(0),'#897758',2.1);line(x(0),0,x(0),560,'#897758',2.1);
  for(let i=-20;i<=20;i++){
    const r=i%5===0?7:3;
    line(x(i/20),y(0)-r,x(i/20),y(0)+r,'#897758',1.7);
    line(x(0)-r,y(i/10),x(0)+r,y(i/10),'#897758',1.7);
  }
  ctx.lineJoin='round';ctx.lineCap='round';
  function curve(v,color,w){
    ctx.beginPath();
    grid.forEach((a,i)=>ctx[i?'lineTo':'moveTo'](x(a),y(v[i])));
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  for(const row of trial.curves.slice(1)){
    curve(row,'#317e7363',5);
    curve(row,'#144f4788',1.7);
  }
  const main=trial.curves[0], h=trial.heldOut, j=grid.indexOf(+h.x.toFixed(4));
  ctx.setLineDash([9,9]);
  line(x(h.x),y(main[j]),x(h.x),y(h.y),rust,4.3);
  ctx.setLineDash([]);
  curve(main,paper,15);curve(main,ink,10);
  trial.x.forEach((a,i)=>{
    const X=x(a),Y=y(trial.y[i]);
    disk(X,Y,11.6,paper);disk(X,Y,9.6,ink);disk(X,Y,5.2,'#277b6e');
    disk(X-2,Y-3,2.2,'#97c8ac');
  });
  const X=x(h.x),Y=y(h.y);
  disk(X,Y,26,paper);disk(X,Y,23,rust);disk(X,Y,20,paper);disk(X,Y,13,rust);
  for(let i=0;i<98000;i++){
    ctx.fillStyle=random()<.5?'#fdf2d431':'#411f061d';
    ctx.fillRect(Math.floor(random()*560),Math.floor(random()*560),1,1);
  }
  return canvas.toDataURL('image/webp',.93).split(',')[1];
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({offline:true});
    const bytes=Buffer.from(await page.evaluate(draw,{trial,grid:data.grid}),'base64');
    if(process.argv.includes('--check')){
      if(!fs.readFileSync(target).equals(bytes))throw Error('Rebuild the atlas plot with node build_cover.cjs');
    }else fs.writeFileSync(target,bytes);
    console.log(path.basename(target),bytes.length,'bytes');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
