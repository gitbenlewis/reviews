'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const {once}=require('node:events');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');

async function visit(page,hash) {
  await page.evaluate(h=>location.hash=h,hash);
  await page.waitForFunction(h=>document.querySelector('main').dataset.route===h,hash);
}
async function smoke(page) {
  assert.match(await page.locator('.credit').innerText(),/Benjamin Lewis/);
  assert.match(await page.locator('.intro .lead').innerText(),/36 additional alterations in 254 attempts/);
  assert.match(await page.locator('.intro a[href^="https:"]').getAttribute('href'),/PMC6679790/);
  await page.locator('[data-preview=successful]').press('Enter');
  assert.match(await page.locator('#preview').innerText(),/15.5%/);
  await page.locator('.feature .textLink').click();
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  assert.equal(await page.locator('.metric').innerText(),'14.2%');
  const pass=page.getByRole('button',{name:'Successful tests'});
  await pass.press('Enter');
  assert.equal(await page.locator('.metric').innerText(),'15.5%');
  assert.ok(await pass.evaluate(el=>el===document.activeElement));
  await page.locator('.cite').first().click();
  await page.getByText('Return to figure',{exact:false}).click();
  assert.equal(await page.locator('.metric').innerText(),'15.5%');
  assert.match(await page.locator('main .lead').first().innerText(),/27 were in-frame fusions and six were MET/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await visit(page,'home');
}

async function interactions(page) {
  await page.keyboard.press('Tab');
  await page.locator('.skip').press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'view');
  await page.keyboard.press('/');
  await page.locator('#query').fill('NCT04035486');
  assert.equal(await page.locator('#hits a').count(),2);
  await page.keyboard.press('Enter');
  await page.locator('#reportA').waitFor();
  await page.locator('#reportB').selectOption('flaos');
  assert.match(await page.locator('main [role=status]').textContent(),/Same trial/);
  await page.reload();
  assert.equal(await page.locator('#reportB').inputValue(),'flaos');
  for(const [path,term] of [['targets','ntrk3'],['trials','03521154'],['drugs','gefitinib'],['sources','benayed']]){
    await visit(page,path);
    const filter=page.locator('#filter');
    await filter.fill(term);
    assert.ok(await page.locator('#records a').count()>0);
    await filter.fill('absent_term_x');
    assert.equal(await page.locator('#records a').count(),0);
    await page.locator('#clear').click();
    assert.ok(await page.locator('#records a').count()>1);
  }
  await visit(page,'trials');
  await page.locator('#filter-phase').selectOption('Phase 3');
  await page.locator('#filter-sponsor').selectOption('AstraZeneca');
  const studies=await page.locator('#records a b').allTextContents();
  assert.deepEqual(studies.map(s=>s.split(' · ')[0]),['ADAURA','LAURA','FLAURA2','FLAURA2','PACIFIC']);
  await visit(page,'drugs');
  await page.locator('#filter-target').selectOption('ALK and ROS1');
  await page.locator('#filter-sponsor').selectOption('Pfizer');
  await page.locator('#filter-phase').selectOption('Phase 3');
  assert.equal(await page.locator('#records a').count(),0);
  await page.locator('#filter-phase').selectOption('Phase 1');
  assert.equal(await page.locator('#records a').getAttribute('href'),'#drugs/criz');
  await visit(page,'labs/oncoprint');
  await page.locator('#hist').selectOption('Squamous');
  await page.locator('#geneA').selectOption('STK11');
  await page.locator('.cite').first().tap();
  await page.locator('a[href^="#labs/oncoprint/"]').first().tap();
  assert.equal(await page.locator('#hist').inputValue(),'Squamous');
  assert.match(await page.locator('#calculation').innerText(),/Undefined/);
  await visit(page,'labs/purity');
  await page.locator('#subclone').tap();
  await page.locator('#copies').press('ArrowRight');
  await page.locator('#mutant').press('End');
  await page.locator('.cite').first().click();
  await page.locator('main a[target="_blank"]').waitFor();
  await page.goBack();
  assert.equal(await page.locator('#mutant').inputValue(),'3');
  assert.equal(await page.locator('#pur').inputValue(),'60');
  await page.reload();
  assert.equal(await page.locator('#mutant').inputValue(),'3');
  await page.locator('#resetLab').click();
  assert.ok(page.url().endsWith('#labs/purity'));
  assert.equal(await page.locator('#pur').inputValue(),'12');
  await visit(page,'labs/structure/2ITZ/858');
  await page.locator('#pdb').selectOption('2ITO');
  assert.equal(await page.locator('#pdb').inputValue(),'2ITO');
  await page.locator('#site').selectOption('719');
  assert.equal(await page.locator('.metric').innerText(),'3.39 Å');
  await page.locator('#pocket').press('Enter');
  assert.equal(await page.locator('#pocket').getAttribute('aria-pressed'),'true');
  await page.locator('#site').selectOption('866');
  await page.locator('#pdb').selectOption('2ITZ');
  assert.equal(await page.locator('#site').inputValue(),'858');
  assert.ok(page.url().endsWith('#labs/structure/2ITZ/858'));
  await visit(page,'downloads');
  for(const el of await page.locator('[download]').all()){
    // Space clicks so Chrome does not throttle a burst of ten downloads.
    await new Promise(resolve=>setTimeout(resolve,180));
    const promise=page.waitForEvent('download');
    await el.click();
    const item=await promise;
    const name=item.suggestedFilename();
    const expected=fs.readFileSync(path.join(root,'output',name.endsWith('.pdf')?'pdf':'data',name));
    assert.ok(expected.equals(fs.readFileSync(await item.path())),name);
    await item.delete();
  }
}

async function loopback(browser,suite,errors){
  const url='/reviews/NSCLC-Atlas/';
  const html=fs.readFileSync(path.join(root,'index.html'));
  const server=http.createServer((req,res)=>{
    if(req.url==='/favicon.ico')return res.writeHead(204).end();
    if(req.url!==url)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(origin+'/'))return route.continue();
      errors.push(route.request().url());
      return route.abort();
    });
    await page.goto(origin+url);
    await smoke(page);
    console.log('Local HTTP',await page.evaluate('('+suite+')()'));
    await page.evaluate(()=>{document.documentElement.style.zoom='2'});
    for(const path of ['home','chapter/01','labs/rna','trials/ada/laura','downloads']){
      await visit(page,path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' at 2x');
    }
    await page.close();
  } finally {server.close()}
}

async function run(){
  const cached=path.join(require('os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const url=pathToFileURL(path.join(root,'index.html')).href;
  const suite=fs.readFileSync(path.join(__dirname,'views.js'),'utf8');
  try{
    const errors=[];
    for(const width of [320,390,768,1360]){
      const context=await browser.newContext({viewport:{width,height:900},offline:true,acceptDownloads:true,hasTouch:width<=768});
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      page.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())});
      page.setDefaultTimeout(8000);
      await page.goto(url);
      await smoke(page);
      if(width===390)await interactions(page);
      console.log(await page.evaluate('('+suite+')()'));
      await context.close();
    }
    await loopback(browser,suite,errors);
    assert.deepEqual(errors,[]);
    console.log('Offline and local HTTP checks passed');
  } finally {await browser.close()}
}
module.exports=smoke;
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
