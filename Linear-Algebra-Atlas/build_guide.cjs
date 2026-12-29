'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cached = path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
const file = name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const target = path.join(__dirname,'output/pdf/Linear-Algebra-reference-guide.pdf');

function normalizePdf(raw) {
  // Chromium allocates tagged table header names globally. Preserve cross references
  // and byte offsets when normalizing those names and the two print timestamps.
  const text=raw.toString('latin1');
  const node=/\(node\d{8}\)/g;
  const names=[...new Set(text.match(node))].sort();
  const ids=new Map(names.map((name,i)=>[name,'(node'+String(i+1).padStart(8,'0')+')']));
  return Buffer.from(text.replace(node,key=>ids.get(key))
    .replace(/(\/(?:CreationDate|ModDate) \(D:)\d{14}/g,'$1'+'20261229000000'),'latin1');
}

async function render(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:794,height:1123},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Use an offline print origin so bookmarks never contain a workstation path.
    const origin='https://guide.invalid/';
    const html=file('index.html').replace(/(<script type="application\/json" id="bundles">)[^<]+/, '$1{}');
    await page.route('**/*',route=>route.request().url()===origin?
      route.fulfill({contentType:'text/html; charset=utf-8',body:html}):route.abort());
    await page.goto(origin);
    await page.emulateMedia({media:'print'});
    await page.evaluate(css=>document.querySelector('style').textContent=css,file('src/guide.css'));
    await page.addScriptTag({content:file('src/guide.js')});
    const stats=await page.evaluate(()=>makeBook());
    if(errors.length)throw Error(errors.join('\n'));
    console.log(stats.length,'pages, Chrome',browser.version(),'minimum body size',Math.min(...stats.map(s=>s.px)),'px');
    console.log('Sections',stats.flatMap((r,i)=>r.sectionStart?[`${i+1} ${r.id}`]:[]).join(', '));
    if(process.env.PRINT_LAYOUT)console.log(stats.map((p,i)=>`${i+1} ${p.id} ${p.px}px ${p.fill}%`).join('\n'));
    const pdf=normalizePdf(await page.pdf({printBackground:true,preferCSSPageSize:true,outline:true,tagged:true}));
    if(process.argv.includes('--check')){
      if(!fs.existsSync(target)||!fs.readFileSync(target).equals(pdf))throw Error('PDF differs from the current reader and guide sources');
    }else{
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,pdf);
    }
    console.log(path.basename(target),pdf.length,'bytes');
  }finally{await browser.close();}
}
render().catch(e=>{console.error(e);process.exitCode=1;});
