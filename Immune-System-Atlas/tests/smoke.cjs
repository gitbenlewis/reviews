'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const {once} = require('node:events');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');

// The site test supplies a loaded page. Exercise only this chapter here.
async function smoke(page) {
  assert.match(await page.title(), /immune system.*Benjamin Lewis/i);
  assert.match(await page.locator('.review-credit').innerText(), /Narrative review.*28 Dec 2026/s);
  assert.match(await page.locator('.exposure').innerText(), /no useful antibody.*days.*Months later.*resident memory/is);
  assert.match(await page.locator('.observations').innerText(), /mice.*day 10.*day 45.*day 90.*10 of 15.*week 29/is);
  await page.getByRole('link',{name:'A first encounter', exact:false}).first().press('Enter');
  await page.locator('#caseResult').waitFor();
  assert.match(await page.title(), /respiratory virus.*Benjamin Lewis/);
  assert.match(await page.locator('.trackBlock figcaption').innerText(), /Schematic/);
  assert.equal(await page.locator('.observations a[href$="PMC6030505/"]').count(),1);
  assert.match(await page.locator('#caseResult').innerText(), /dendritic cell/i);
  await page.locator('#caseResult .ref').first().press('Enter');
  await page.locator('dialog[open] .source').waitFor();
  assert.match(await page.locator('dialog a').getAttribute('href'), /^https:\/\//);
  await page.keyboard.press('Escape');
  await page.locator('.mast a[href="#labs"]').click();
  await page.locator('[href="#labs/tissue"]').click();
  await page.locator('[data-key="dataset"][data-val="practice"]').press('Enter');
  const text=await page.locator('#labBody').innerText();
  assert.match(text,/82\.73%/);
  assert.match(text,/50%/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}

async function route(page, target) {
  await page.evaluate(loc=>new Promise(resolve=>{
    if(location.hash==='#'+loc){resolve();return;}
    window.addEventListener('hashchange',()=>resolve(),{once:true});
    location.hash=loc;
  }),target);
}

async function auditRoutes(page) {
  return page.evaluate(()=>{
    const seen=[];
    const hash=location.hash;
    const entries=new Set(['home','course','cases','labs','library','sources','glossary','about',
      ...D.chapters.map(c=>'chapter/'+c.id),...D.cells.map(c=>'cell/'+c.icon),
      ...D.studies.map(s=>'study/'+s.id),...D.cases.map(c=>'case/'+c.id),...D.labs.map(l=>'labs/'+l.slug)]);
    const failures=[];
    let states=0;
    const check=(url)=>{
      if(document.documentElement.scrollWidth>innerWidth+1) {
        const bad=[...view.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.tableWrap')).slice(0,3);
        failures.push(url+' overflow '+document.documentElement.scrollWidth+' '+bad.map(n=>n.tagName+'.'+n.className));
      }
      if(view.querySelectorAll('h1').length!==1||/(?:Page not found|undefined|NaN|Infinity)/.test(view.textContent))failures.push(url+' bad content');
      for(const el of view.querySelectorAll('a[href^="#"]')){
        const dest=el.getAttribute('href').slice(1).split('?')[0];
        if(!entries.has(dest))failures.push(url+' → '+dest);
      }
    };
    for(const url of entries){
      history.replaceState(null,'','#'+url);
      render();
      check(url);
      seen.push(url);
      if(view.querySelector('[data-quiz], [data-answer], [data-key="pick"]'))failures.push('Unexpected question controls '+url);
      if(url.startsWith('chapter/')){
        const c=chapter(url.split('/')[1]);
        if(!view.textContent.includes(c.summary)||!view.textContent.includes(c.zoom.text))failures.push('Chapter detail '+url);
      }
      if(url.startsWith('case/')){
        const c=D.cases.find(c=>c.id===+url.split('/')[1]);
        const result=document.getElementById('caseResult')?.textContent||'';
        if(![c.observe,c.reason,c.limit].every(t=>result.includes(t)))failures.push('Case '+url);
        if(view.querySelector('[data-track]')){
          view.querySelector('[data-track]').click();
          for(const step of ['1','2','3','4']){
            view.querySelector('[data-key="stage"][data-val="'+step+'"]').click();
            if(!view.querySelector('.trackBlock h3')||!location.hash.includes('stage='+step))failures.push('stage '+url);
            check(location.hash);states++;
          }
        }
      }
      if(url.startsWith('labs/')){
        for(const key of [...new Set([...view.querySelectorAll('[data-key]')].map(n=>n.dataset.key))]){
          const values=[...view.querySelectorAll('[data-key="'+key+'"]')].flatMap(n=>n.tagName==='SELECT'?[...n.options].map(o=>o.value):[n.dataset.val]);
          for(const value of values){
            const el=view.querySelector('[data-key="'+key+'"]');
            if(!el)continue;
            if(el.tagName==='SELECT'){el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));}
            else view.querySelector('[data-key="'+key+'"][data-val="'+value+'"]')?.click();
            check(location.hash); states++;
          }
        }
        view.querySelector('[data-reset]').click();
        if(location.search||location.hash.includes('?'))failures.push('reset '+url);
      }
    }
    history.replaceState(null,'',hash);render();
    return {failures,urls:seen.length,states};
  });
}

async function interactions(page) {
  const btn=async(k,v)=>page.locator(`[data-key="${k}"][data-val="${v}"]`).click();
  const body=()=>page.locator('#labBody').innerText();
  await route(page,'home');
  await page.locator('[data-preview="3"]').click();
  assert.match(await page.locator('#airPreview').innerText(),/detectable IgE against a grass pollen/i);
  await page.keyboard.press('/');
  await page.locator('#search').fill('complement');
  await page.locator('#results a[href="#chapter/9"]').first().press('Enter');
  await page.locator('.chapter details summary').first().waitFor();
  await page.locator('.chapter details summary').first().press('Enter');
  assert.ok(await page.locator('.chapter details').first().evaluate(n=>n.open));
  assert.match(await page.locator('.chapter details').first().innerText(),/C3b/);
  await route(page,'glossary');
  await page.locator('#filter').fill('antigen');
  assert.ok(await page.locator('#records article:visible').count());
  await page.locator('#filter').fill('no-such-immunology-term-997');
  assert.equal(await page.locator('#records article:visible').count(),0);
  await route(page,'labs/structure');
  const snapshot=()=>page.locator('canvas').evaluate(c=>c.toDataURL());
  const initial=await snapshot();
  await btn('model','1AO7');
  await page.locator('[data-key="chain"]').selectOption('C');
  await page.locator('#angle').press('ArrowRight');
  const turned=await snapshot();
  assert.notEqual(initial,turned);
  assert.match(page.url(),/angle=1/);
  await page.reload();
  assert.equal(await snapshot(),turned);
  assert.match(await body(),/Displayed peptide/);
  await route(page,'labs/tissue?dataset=practice&tissue=Lung');
  assert.match(await body(),/3 donors · 4 measured samples/);
  assert.match(await body(),/\b0\b/);
  await route(page,'labs/age?dataset=practice&group=Older+adults');
  assert.match(await body(),/Unmeasured/);
  await route(page,'labs/vaccine');
  await btn('product','yf');
  assert.match(await page.locator('.bars').innerText(),/\b11\b/);
  await btn('dataset','practice');
  assert.match(await body(),/13\.75/);
  await btn('visits','rna');
  assert.match(await body(),/13\.33/);
  await btn('visits','risk');
  assert.match(await body(),/3 percentage points/);
  assert.match(await body(),/75%/);
  await page.locator('[data-reset]').click();
  assert.ok(!page.url().includes('?'));
  await route(page,'labs/allergy');
  await btn('story','sym');
  assert.doesNotMatch(await body(),/Itching and sneezing/);
  await btn('reveal','all');
  assert.match(await body(),/Itching and sneezing/);
  await route(page,'library');
  for(const name of ['Immune-System-evidence.zip','Immune-System-examples.zip']){
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator(`.downloads [download="${name}"]`).click()]);
    assert.equal(download.suggestedFilename(),name);
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root,'output/data',name))));
  }
}
async function httpCheck(browser) {
  const pdf='output/pdf/Immune-System-reference-guide.pdf';
  const base='/reviews/Immune-System-Atlas/';
  const server=http.createServer((req,res)=>{
    const file=req.url===base?'index.html':req.url===base+pdf?pdf:null;
    if(!file)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':file===pdf?'application/pdf':'text/html; charset=utf-8'});
    res.end(fs.readFileSync(path.join(root,file)));
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+base;
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(url);
    await smoke(page);
    await page.goto(url+'#case/2?pick=1&stage=3');
    await page.locator('.trackBlock').getByText('Memory T cells recognize infected cells').waitFor();
    await page.locator('[data-key="stage"][data-val="4"]').tap();
    await page.reload();
    assert.match(await page.locator('.trackBlock').innerText(),/More cells join in/);
    await page.locator('nav a[href="#library"]').tap();
    const [guide]=await Promise.all([page.waitForEvent('download'),page.locator('[href="'+pdf+'"]').tap()]);
    assert.ok(fs.readFileSync(await guide.path()).equals(fs.readFileSync(path.join(root,pdf))));
    assert.deepEqual(errors,[]);
    console.log('HTTP 390 · touch, saved story and PDF match');
  } finally {
    await page.close();
    server.close();
  }
}
async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'immune-reader-'));
  const local=path.join(dir,'index.html');
  fs.copyFileSync(path.join(root,'index.html'),local);
  try{
    await httpCheck(browser);
    for(const width of [320,768,1280]){
      const page=await browser.newPage({viewport:{width,height:840},offline:true,reducedMotion:'reduce'});
      page.setDefaultTimeout(6500);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('remote '+r.url());});
      await page.goto(pathToFileURL(local).href);
      await smoke(page);
      const result=await auditRoutes(page);
      assert.deepEqual(result.failures,[]);
      await interactions(page);
      assert.deepEqual(errors,[]);
      console.log('Offline',width,result);
      await page.close();
    }
  } finally {
    await browser.close();
    fs.unlinkSync(local);
    fs.rmdirSync(dir);
  }
}
module.exports=smoke;
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
