'use strict';
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file));
const json=name=>JSON.parse(read(name));
const meta=json('chapter.json');
const labData=json('data/labs.json');
const lessons=json('data/lessons.json');
const allRoutes=['home','course','labs','cases','report','library','glossary','equations','downloads',
  ...lessons.map(x=>'lesson/'+x.id),...labData.map(x=>'lab/'+x.id),
  ...json('data/cases.json').map(x=>'case/'+x.id),...json('data/sources.json').map(x=>'source-'+Number(x.id.slice(1)))];
const key=(name,value)=>`[data-set="${name}"][data-value="${value}"]`;
const action=name=>`[data-action="${name}"]`;
async function go(page,hash) {
  await page.evaluate(value=>{
    if(location.hash==='#'+value)return;
    return new Promise(resolve=>{
      window.addEventListener('hashchange',()=>resolve(),{once:true});
      location.hash=value;
    });
  },hash);
}
async function file(page,selector,name) {
  const [dl]=await Promise.all([page.waitForEvent('download'),page.locator(selector).first().click()]);
  assert.equal(dl.suggestedFilename(),name);
  const bytes=fs.readFileSync(await dl.path());
  await dl.delete();
  return bytes;
}
async function smoke(page){
  const $=q=>page.locator(q);
  await go(page,'home');
  assert.match(await page.title(),/Bayesian statistics.*Benjamin Lewis/);
  assert.match(await $('.decision .lead').innerText(),/5\.7659%.*8\.8888%/s);
  assert.match(await $('.conditional').innerText(),/0\.967285/);
  assert.equal(await $('.imprint a').last().getAttribute('href'),'https://gitbenlewis.github.io/reviews/#methodology');
  await $('.decision .btn').click();
  await $('.audit-detail').waitFor();
  assert.match(await $('.audit-detail').innerText(),/57,344.*35,862.*93,206/s);
  await $('.decision .btn').click();
  await $('.experiment').waitFor();
  assert.match(await $('.experiment').innerText(),/exceeds.*5% false-alarm budget/s);
  await go(page,'home');
  await $('[data-flip="0"]').press('Enter');
  assert.match(await $('.hero h2').first().innerText(),/Two out of five/);
  await $('.hero .btn').click();
  await $('#range-n').waitFor();
  await $(action('reset')).click();
  assert.match(await $('.metrics').innerText(),/55\.56%/);
  await $(key('concentration',40)).press('Enter');
  assert.match(await $('.metrics').innerText(),/51\.11%/);
  await go(page,'lab/12');
  await $(key('endpoint','CR')).click();
  assert.match(await $('.metrics').innerText(),/49\.360%/);
}
module.exports=smoke;

async function layout(page,mode){
  const problems=await page.evaluate(async routes=>{
    const issues=[], ids=new Set(routes);
    const goto=hash=>new Promise(resolve=>{
      if(location.hash==='#'+hash){resolve();return;}
      window.addEventListener('hashchange',()=>resolve(),{once:true});
      location.hash=hash;
    });
    for (const hash of routes) {
      await goto(hash);
      const root=document.getElementById('main');
      const record=why=>issues.push([hash,why]);
      if(root.querySelectorAll('h1').length!==1||root.innerText.includes('Find your place'))record('missing title');
      if(/NaN|\bundefined\b|Infinity|\[object Object\]/.test(root.innerText.replaceAll('is undefined','is unavailable'))) {
        const m=root.innerText.match(/.{0,30}(NaN|\bundefined\b|Infinity|\[object Object\]).{0,30}/);
        if(!m || !m[0].includes('undefined'))record('unrendered '+m?.[0]);
      }
      if(document.documentElement.scrollWidth>innerWidth+1)record('overflow '+document.documentElement.scrollWidth);
      const allIds=[...document.querySelectorAll('[id]')].map(e=>e.id);
      if(allIds.length!==new Set(allIds).size)record('duplicate IDs');
      for(const node of root.querySelectorAll('a[href^="#"]')) {
        if(!ids.has(node.hash.slice(1).split('?')[0]))record('bad link '+node.hash);
      }
      for(const g of root.querySelectorAll('svg.plot')) {
        if(!g.getAttribute('aria-label')||/NaN|Infinity/.test(g.innerHTML))record('invalid chart');
      }
      for(const el of root.querySelectorAll('input,textarea,button')) {
        if(!el.textContent.trim()&&!el.getAttribute('aria-label')&&!el.labels?.length)record('missing label '+el.outerHTML.slice(0,80));
      }
      if(hash.startsWith('lab/')) {
        const id=hash.slice(4);
        if(!root.querySelector('example-code[exercise="'+id+'"]'))record('missing code viewer');
      }
      if(hash.startsWith('lesson/')) {
        if(!root.querySelector('.formula') || !root.querySelector('.notations details') || root.querySelector('[data-quiz]'))record('missing calculation or unexpected quiz');
      }
    }
    return issues;
  },allRoutes);
  assert.deepEqual(problems,[],mode+' visual structure: '+JSON.stringify(problems.slice(0,5)));
}
async function checks(page){
  const $=s=>page.locator(s);
  const set=(name,value)=>$(key(name,value)).click();
  const doIt=name=>$(action(name)).click();
  const results=()=>$('.metrics').innerText();
  const openDetails=hint=>$('main details > summary').filter({hasText:hint}).first().click();
  await smoke(page);
  await go(page,'lab/1');
  await $('#range-n').press('Home');
  assert.match(await $('.finding').innerText(),/No inspections/);
  assert.match(await results(),/50\.00%/);
  await $('#range-n').press('End');
  await doIt('reverse');
  assert.match(await results(),/55\.56%/);
  await set('simulate',1);
  assert.match(await $('.experiment .note').innerText(),/Monte Carlo/);
  await doIt('copy');
  const hash=await page.evaluate(()=>window.copied.split('#')[1]);
  assert.match(hash,/bits=01101/);
  await doIt('reset');
  assert.equal(await page.evaluate(()=>location.hash),'#lab/1');
  await go(page,hash);
  assert.equal(await $('.coin').first().getAttribute('aria-pressed'),'false');
  await openDetails('Model and calculation');
  const payload=JSON.parse(await file(page,action('numbers'),'Bayesian-lab-01.json'));
  assert.equal(payload.values.tail,163/256);
  assert.equal(payload.provenance.author,'Benjamin Lewis');
  assert.equal(payload.provenance.origin,'Fictional example');
  assert.ok(payload.provenance.sourceFamilies.includes('S01'));
  await go(page,'lab/2');
  assert.match(await results(),/15\.38%/);
  await set('reports','duplicate');
  assert.match(await results(),/15\.38%/);
  await set('reports','independent');
  assert.match(await results(),/76\.60%/);
  await $('#range-falseFlag').press('Home');
  assert.match(await results(),/100\.00%/);
  await $('#range-hit').press('Home');
  assert.match(await results(),/undefined/);
  await go(page,'lab/3');
  assert.equal(await $('.metrics').count(),0);
  await doIt('reveal');
  assert.match(await results(),/Beta\(10, 10\)/);
  await go(page,'lab/3?prior=1&y=0&level=50&reveal=1');
  const box=await $('.plot path[fill="#a4dfcf"]').evaluate(el=>[el.getBBox().x,el.getBBox().width]);
  const rate=q=>1-(1-q)**(1/11);
  assert.ok(Math.abs(box[0]-52-384*rate(.25))<.01 && Math.abs(box[1]-384*(rate(.75)-rate(.25)))<.01);
  await go(page,'lab/4');
  assert.match(await results(),/52\.02%/);
  await set('loss','1:4');
  assert.match(await results(),/Best capacity\s*4/);
  await go(page,'lab/5');
  await set('unit','minutes');
  assert.match(await results(),/240 min/);
  await set('hours',0);
  assert.match(await $('.warn').innerText(),/positive exposure/);
  await $('#range-events').press('Home');
  assert.equal(await $('.warn').count(),0);
  await go(page,'lab/6');
  await set('x',0);
  assert.match(await results(),/0\.00000/);
  assert.match(await results(),/1\.00000/);
  await go(page,'lab/7');
  await set('hold',3);
  const w=await $('table').nth(2).textContent();
  const score=await $('table').nth(1).textContent();
  await $('#range-count').press('Home');
  assert.equal(await $('table').nth(2).textContent(),w);
  assert.notEqual(await $('table').nth(1).textContent(),score);
  assert.match(await $('table').nth(1).textContent(),/e-13/);
  await doIt('restore-count');
  assert.equal(await $('table').nth(1).textContent(),score);
  await go(page,'lab/8');
  assert.match(await results(),/1\.6699%/);
  await set('conditional',1);
  assert.match(await results(),/0\.2165%/);
  await set('order','alternate');
  assert.match(await results(),/T ≥ 11/);
  await go(page,'lab/9');
  await set('run','stuck');
  assert.match(await $('.warn').innerText(),/Withhold/);
  assert.match(await results(),/3\.4599/);
  await openDetails('discarding warmup');
  assert.equal(await $('table').first().locator('tbody tr').count(),257);
  await set('calibration','omitted');
  assert.match(await $('.experiment').innerText(),/24\.738/);
  await set('run','independent');
  assert.equal(await $('summary').filter({hasText:'discarding warmup'}).count(),0);
  await go(page,'lab/10');
  assert.match(await results(),/38\.48%/);
  await set('transfer','no');
  assert.match(await results(),/38\.48%/);
  await set('current',7);
  assert.match(await results(),/68\.14%/);
  await go(page,'lab/11?locked=1&schedule=fixed&threshold=0.99&truth=0.05');
  assert.match(await results(),/e-16%/);
  await doIt('reset');
  assert.match(await results(),/8\.889%/);
  await doIt('lock');
  assert.match(await results(),/8\.889%/);
  assert.ok(await $(key('threshold',.95)).isDisabled());
  await doIt('compare');
  assert.match(await $('.experiment').innerText(),/0\.0576591/);
  assert.match(page.url(),/compare=1/);
  await page.reload();
  assert.match(await $('.experiment').innerText(),/0\.0576591/);
  await go(page,'lab/12?endpoint=CR&margin=5');
  assert.match(await results(),/49\.360%/);
  await set('endpoint','RESP');
  assert.match(await results(),/64\.788%/);
  await set('prior',2);
  assert.match(await results(),/63\.751%/);
  await go(page,'case/aml');
  assert.match(await $('main').innerText(),/Historical results/);
  await openDetails('Personal notes');
  await $('[data-note="case-aml"]').fill('This note stays in the tab.');
  await go(page,'report');
  assert.match(await $('main').innerText(),/8\.8888%/);
  const report=(await file(page,action('audit'),'Bayesian-audit.md')).toString();
  assert.match(report,/8\.8888%/);assert.match(report,/This note stays in the tab/);
  assert.match(report,/LUMEN-301/);
  assert.match(report,/Benjamin Lewis.*#methodology/s);
  assert.ok(!report.includes('/Users/'));
  await go(page,'glossary');
  await $('#filter').fill('posterior predictive');
  assert.ok(await $('.glossary div:visible').count()>0);
  await $('#filter').fill('xxxx-zzzzz');
  assert.equal(await $('.glossary div:visible').count(),0);
  await $('#search').focus();await page.keyboard.press('/');
  await $('#query').fill('LUMEN-301');
  await $('#find-results a').first().waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await $('#search').evaluate(e=>e===document.activeElement),true);
  await go(page,'lesson/21');
  await $('.ref').first().press('Enter');
  await $('.source').first().waitFor();
  await page.goBack();
  assert.match(page.url(),/#lesson\/21$/);
  for(const hash of ['missing','lab/1/','lab/1.0','lab/1e0','lab/99','case/incorrect','source-70']) {
    await go(page,hash);
    assert.match(await $('main h1').innerText(),/Find your place/);
  }
  await go(page,'lab/7?hold=0&count=21');
  assert.match(await $('.warn').innerText(),/exceeds/);
  await go(page,'downloads');
  for(const kind of ['examples','evidence','guide']){
    const filename=meta.resources[kind];
    const blob=await file(page,'[data-key="'+kind+'"]',path.basename(filename));
    assert.ok(blob.equals(read(filename)),kind+' byte mismatch');
  }
  await go(page,'report');
  await page.reload();
  const standalone=(await file(page,action('audit'),'Bayesian-audit.md')).toString();
  assert.match(standalone,/5\.7659%/);
  assert.doesNotMatch(standalone,/This note stays in the tab/);
}
async function run(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'});
  const server=http.createServer((req,res)=>{
    if(req.url!=='/reviews/Bayesian-Statistics-Atlas/') {res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(read(meta.entry));
  });
  try{
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const host='http://127.0.0.1:'+server.address().port;
    const fileURL=pathToFileURL(path.join(root,meta.entry)).href;
    for(const offline of [true,false]){
      const context=await browser.newContext({offline,acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'});
      const page=await context.newPage(),errors=[];
      page.setDefaultTimeout(6500);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',req=>{if(req.url().startsWith('http')&&(offline||!req.url().startsWith(host+'/')))errors.push(req.url());});
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t;}}}));
      const base=offline?fileURL:host+'/reviews/Bayesian-Statistics-Atlas/';
      await page.goto(base);
      await checks(page);
      console.log(offline?'file':'loopback','interactions checked',errors);
      assert.deepEqual(errors,[]);
      for(const width of [1280,768,390,320,640]){
        await page.setViewportSize({width,height:width===640?450:880});
        await layout(page,'width '+width);
        await go(page,'lab/1');
        await page.locator(key('concentration',40)).tap();
        assert.match(await page.locator('.metrics').innerText(),/51\.11%/);
        await go(page,'lesson/11');
        await page.locator('.notations summary').first().press('Enter');
        assert.equal(await page.locator('.notations details[open]').count(),1);
        console.log('Verified',allRoutes.length,'routes at',width);
      }
      await page.setViewportSize({width:1280,height:900});
      await page.evaluate(()=>document.documentElement.style.zoom='2');
      await go(page,'lab/11?locked=1');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.evaluate(()=>document.documentElement.style.zoom='');
      await page.emulateMedia({media:'print'});
      await go(page,'lesson/36');
      assert.equal(await page.locator('#search').isVisible(),false);
      assert.ok((await page.pdf({format:'A4'})).length>10000);
      assert.deepEqual(errors,[]);
      await context.close();
    }
  }finally{server.close();await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
