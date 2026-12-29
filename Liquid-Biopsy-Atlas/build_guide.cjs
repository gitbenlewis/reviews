'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
const root = __dirname;
const read = file=>fs.readFileSync(path.join(root,file),'utf8');
const target = path.join(root,JSON.parse(read('chapter.json')).resources.guide);

// Chrome varies table-header node IDs between processes. Keep all PDF offsets intact.
function normalize(bytes) {
  const pdf=bytes.toString('latin1');
  const ids=/\(node\d{8}\)/g;
  const names=[...new Set(pdf.match(ids))].sort();
  const stable=new Map(names.map((name,i)=>[name,'(node'+String(i+1).padStart(8,'0')+')']));
  return Buffer.from(pdf.replace(ids,key=>stable.get(key))
    .replace(/(\/(?:CreationDate|ModDate) \(D:)\d{14}/g,(_,key)=>key+'20261229120000'),'latin1');
}

async function guide(){
  const source=execFileSync('python3',['-B','build.py','--print-input'],{cwd:root,maxBuffer:16*1024*1024});
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:794,height:1123},offline:true});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>route.request().url()==='https://guide.invalid/'?
      route.fulfill({contentType:'text/html; charset=utf-8',body:source}):route.abort());
    await page.goto('https://guide.invalid/');
    await page.emulateMedia({media:'print'});
    await page.evaluate(css=>document.querySelector('style').textContent=css,read('src/guide.css'));
    await page.addScriptTag({content:read('src/guide.js')});
    await page.evaluate(()=>makeGuide());
    await page.evaluate(()=>document.fonts.ready);
    const stats=await page.evaluate(()=>fitGuide());
    if(errors.length)throw Error(errors.join('\n'));
    const dense=stats.toSorted((a,b)=>a.px-b.px||b.used-a.used)[0];
    console.log('Pages',stats.length,'· Chrome',browser.version(),'· densest',dense);
    if(process.argv.includes('--verbose'))console.table(stats);
    const pdf=normalize(await page.pdf({printBackground:true,preferCSSPageSize:true,outline:true,tagged:true}));
    const check=process.argv.includes('--check');
    if(check){
      if(!fs.existsSync(target)||!fs.readFileSync(target).equals(pdf))throw Error('Guide differs from a fresh build');
    }else{
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,pdf);
    }
    console.log(check?'Verified':'Built',path.basename(target),pdf.length,'bytes');
  }finally{await browser.close();}
}
guide().catch(err=>{console.error(err);process.exitCode=1;});
