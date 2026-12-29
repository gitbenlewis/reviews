'use strict';
// Reuse the reader's content and original vector illustrations in a paged print layout.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
const root = __dirname;
const file = name=>fs.readFileSync(path.join(root,name),'utf8');
const target = path.join(root,'output/pdf/Immune-System-reference-guide.pdf');

async function guide(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:794,height:1123},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // A fixed print origin avoids embedding a local path. All inputs are already inline.
    await page.route('**/*',route=>route.request().url()==='https://guide.invalid/'?
      route.fulfill({contentType:'text/html; charset=utf-8',body:file('index.html')}):route.abort());
    await page.goto('https://guide.invalid/',{waitUntil:'load'});
    await page.emulateMedia({media:'print'});
    await page.evaluate(css=>{document.querySelector('style').textContent=css;},file('src/guide.css'));
    await page.addScriptTag({content:file('src/guide.js')});
    const n=await page.evaluate(()=>makeGuide());
    const stats=await page.evaluate(()=>fitGuide());
    if(errors.length)throw Error(errors.join('\n'));
    console.log('Pages',n,'· Chrome',browser.version());
    for(const group of new Set(stats.map(s=>s.section))){
      const rows=stats.filter(s=>s.section===group);
      const min=Math.min(...rows.map(s=>s.px));
      console.log(group,rows.length,'· min px',min,'· content fraction',Math.min(...rows.map(s=>s.used)),Math.max(...rows.map(s=>s.used)));
    }
    const raw=await page.pdf({printBackground:true,preferCSSPageSize:true,outline:true,tagged:true});
    // Chromium numbers table-header nodes globally in a renderer process. Relabel
    // definitions, IDTree names and /Headers together, preserving all byte offsets.
    const pdfText=raw.toString('latin1');
    const node=/\(node\d{8}\)/g;
    const names=[...new Set(pdfText.match(node))].sort();
    const stable=new Map(names.map((name,i)=>[name,'(node'+String(i+1).padStart(8,'0')+')']));
    const pdf=Buffer.from(pdfText.replace(node,key=>stable.get(key))
      .replace(/(\/(?:CreationDate|ModDate) \(D:)\d{14}/g,
        (_,prefix)=>prefix+'20261228120000'),'latin1');
    if(process.argv.includes('--check')){
      if(!fs.existsSync(target)||!fs.readFileSync(target).equals(pdf))throw Error('The guide differs from the current build');
    }else{
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,pdf);
    }
    console.log(path.basename(target),pdf.length,'bytes');
  }finally{await browser.close();}
}
guide().catch(e=>{console.error(e);process.exitCode=1;});
