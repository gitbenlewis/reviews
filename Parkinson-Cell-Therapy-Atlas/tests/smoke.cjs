'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.join(__dirname, '..');
const entry = path.join(root, 'index.html');

async function smoke(page) {
  assert.match(await page.title(), /Parkinson.*Benjamin Lewis/);
  assert.match(await page.locator('.review-credit').innerText(), /Narrative review.*28 Dec 2026/s);
  assert.match(await page.locator('.kyoto-flow').innerText(), /7.*6.*4.*more than 12 hours/s);
  assert.match(await page.locator('.hero .intro').innerText(), /no control group/);
  assert.equal(await page.locator('.kyoto-flow a[href$="PMC12095070/#Fig1"]').count(),1);
  await page.getByRole('link', {name: /Explore the Kyoto study/}).press('Enter');
  const status = page.locator('#count-display');
  await status.waitFor();
  assert.match(await page.title(), /Kyoto.*Parkinson.*Benjamin Lewis/);
  assert.match(await status.innerText(), /66\.7%/);
  await page.locator('[data-count="ky_graft"]').press('Enter');
  assert.match(await status.innerText(), /safety population/);
  assert.doesNotMatch(await status.innerText(), /66\.7%/);
  await page.locator('[data-count="ky_eval"]').click();
  await page.locator('.instrument a[href="#source-2"]').click();
  await page.locator('#reference[open]').waitFor();
  assert.match(await page.locator('#refTitle').innerText(), /Phase I\/II/);
  await page.keyboard.press('Escape');
  await page.locator('#reference[open]').waitFor({state:'detached'});
  assert.match(await status.innerText(), /66\.7%/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function visit(page, hash) {
  await page.evaluate(async key => {
    if (location.hash.slice(1) !== key) {
      const change = new Promise(resolve => addEventListener('hashchange', resolve, {once:true}));
      location.hash = key;
      await change;
    }
  }, hash);
}

async function checkRoutes(page, routes) {
  const issues = await page.evaluate(async keys => {
    const failures = [];
    for (const key of keys) {
      if (location.hash.slice(1) !== key) {
        const change = new Promise(r => addEventListener('hashchange', r, {once:true}));
        location.hash = key;
        await change;
      }
      const root = document.querySelector('main');
      if (!root.querySelector('h1') || /Page unavailable|\bundefined\b|\bNaN\b/.test(root.innerText))
        failures.push([key,'invalid body']);
      if (document.documentElement.scrollWidth > innerWidth + 1) failures.push([key,'width']);
      // On phones the semantic column headings are visually hidden. Each cell
      // carries its own visible label alongside the value.
      const headings = root.querySelector('.evidence thead');
      if (headings && getComputedStyle(headings).position === 'absolute' &&
          root.querySelector('.evidence td:not([data-label])')) failures.push([key,'missing cell label']);
      const clipped = [...root.querySelectorAll('p,h1,h2,h3,a,button,tbody th,td,.flow li,.tiles>div')].find(
        el => el.clientWidth && el.scrollWidth > el.clientWidth + 2);
      if (clipped) failures.push([key,clipped.tagName,clipped.innerText.slice(0,35)]);
    }
    return failures;
  }, routes);
  assert.deepEqual(issues, []);
}

async function checkActions(page, model) {
  await visit(page, 'case/diary/lo');
  await page.locator('[data-visit="br_tlo0"]').press('Enter');
  assert.match(await page.locator('#visit').innerText(),/12\.0 h\/day/);
  await page.locator('.tabs [href="#case/diary/hi"]').click();
  await page.locator('[data-visit="br_thi6"]').click();
  assert.match(await page.locator('#visit').innerText(), /12\.7 h\/day/);
  await page.locator('.tabs [href="#case/diary/design"]').click();
  await page.locator('.trial-card').first().waitFor();
  assert.match(await page.locator('main').innerText(),/Month 18 in Part B/);
  assert.match(await page.locator('main').innerText(),/Week 78/);
  await visit(page, 'programs/aspen/blue');
  assert.equal(await page.locator('.compare a[href="#trials/aspiro"]').count(),1);
  assert.match(await page.locator('main .note').innerText(),/FDA list/);
  assert.equal(await page.locator('main .note a[href="#case/kyoto/decision"]').count(),0);
  await page.locator('main select').first().selectOption({label:'BlueRock Therapeutics'});
  await page.waitForURL(/#programs\/blue\/aspen$/);
  await page.locator('main select option[value="programs/blue/stem"]').first().waitFor({state:'attached'});
  await page.locator('main select').last().selectOption({label:'STEM-PD'});
  await page.waitForURL(/#programs\/blue\/stem$/);
  await visit(page,'programs/kyoto/stem');
  assert.equal(await page.locator('.compare a[href="#trials/stempd"]').count(),1);
  await page.locator('main .note a[href="#case/kyoto/decision"]').click();
  await page.waitForURL(/#case\/kyoto\/decision$/);
  assert.match(await page.locator('.decisions').innerText(),/7 years/);
  await visit(page,'lesson/P02');
  await page.locator('[data-part-button="target"]').press('Enter');
  assert.match(await page.locator('#circuit-caption').innerText(), /local supply/);
  await visit(page,'lesson/P15/research');
  assert.equal(await page.locator('.data-drawer').evaluate(el=>el.open),true);
  assert.match(await page.locator('.data-drawer').innerText(),/range -7 to 8/);
  await visit(page, 'lesson/P06/family');
  await page.locator('#jump').selectOption('lesson/P24/family');
  await page.waitForURL(/#lesson\/P24\/family$/);
  await page.getByRole('heading',{name:'Regulatory decisions and their limits'}).waitFor();
  await page.locator('.stepper a.btn').press('Enter');
  await page.waitForURL(/#lesson\/P25\/family$/);
  await page.getByRole('heading',{name:'Participation and care partner support'}).waitFor();
  await page.keyboard.press('/');
  await page.locator('#query').fill('NCT06944522');
  await page.locator('#results a[href="#trials/expdite2"]').click();
  await page.waitForURL(/#trials\/expdite2$/);
  await page.getByRole('heading',{name:'exPDite-2',exact:true}).waitFor();
  await page.locator('#searchButton').click();
  await page.locator('#query').fill('no matching label');
  assert.match(await page.locator('#matches').innerText(),/0 matches/);
  await page.keyboard.press('Escape');
  await visit(page,'trials/expdite');
  const filter=page.locator('#measure-filter');
  await filter.selectOption({label:'Home diary'});
  const visible=page.locator('tr[data-measure]:visible');
  assert.equal(await visible.count(),model.outcomes.filter(m=>m.study==='expdite'&&m.category==='Home diary').length);
  assert.ok(!(await visible.allTextContents()).join('').includes('MDS-UPDRS'));
  await filter.selectOption('');
  assert.equal(await visible.count(),model.outcomes.filter(m=>m.study==='expdite').length);
  await page.emulateMedia({media:'print'});
  const print = await page.locator('.evidence').evaluate(table=>{
    const headings = table.querySelector('thead');
    const last = headings.querySelector('th:last-child');
    return [getComputedStyle(table).display, getComputedStyle(headings).display,
            last.offsetWidth >= headings.querySelector('th:nth-child(2)').offsetWidth];
  });
  assert.deepEqual(print,['table','table-header-group',true]);
  await page.emulateMedia({media:'screen'});
  await visit(page,'sources');
  await page.locator('#type').selectOption({label:'Registry'});
  assert.equal(await page.locator('[data-type]:visible').count(),model.sources.filter(s=>s.kind==='Registry').length);
  if (await page.locator('#navButton').isVisible()) {
    await page.locator('#navButton').click();
    await page.locator('#nav a[href="#labs"]').press('Enter');
    await page.waitForURL(/#labs$/);
    assert.equal(await page.locator('#navButton').getAttribute('aria-expanded'),'false');
  }
  await visit(page,'downloads');
  for (const f of model.files) {
    const download = page.waitForEvent('download');
    await page.locator('a[download="'+f.file+'"]').click();
    const d = await download;
    assert.equal(d.suggestedFilename(),f.file);
    const stored = path.join(root,'output',f.type==='PDF'?'pdf':'data',f.file);
    assert.ok(fs.readFileSync(await d.path()).equals(fs.readFileSync(stored)));
    await d.delete();
  }
}

async function checkAnalysesAndLinks(page, model) {
  for (const e of model.exercises) {
    await visit(page,'lab/'+e.id);
    assert.equal(await page.locator('.analysis h2').innerText(),e.result);
    const analysis=await page.locator('.analysis').innerText();
    assert.ok(analysis.includes(e.reason) && analysis.includes(e.limit),e.id);
    assert.equal(await page.locator('example-code').getAttribute('exercise'),e.id);
    assert.equal(await page.locator('[data-answer], [data-reset]').count(),0);
  }
  await visit(page,'sources');
  for (const s of model.sources) {
    const el=page.locator('main a[href="#source-'+s.number+'"]');
    await el.scrollIntoViewIfNeeded();
    const top=await page.evaluate(()=>window.scrollY);
    await el.press('Enter');
    const dialog=page.locator('#reference[open]');
    await dialog.waitFor();
    assert.equal(await dialog.locator('.btn').getAttribute('href'),s.url);
    assert.equal(await dialog.locator('h2').innerText(),s.title);
    await dialog.locator('button.text-link').click();
    await dialog.waitFor({state:'detached'});
    assert.equal(new URL(page.url()).hash,'#sources');
    assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-top)<4,'source return '+s.id);
  }
}

async function run() {
  const cache = path.join(require('node:os').homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cache) ? cache : 'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const server=http.createServer((req,res)=>{
    if (req.url!=='/'+path.basename(root)+'/') {
      res.writeHead(req.url==='/favicon.ico'?204:404);
      res.end();
    } else {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      res.end(fs.readFileSync(entry));
    }
  });
  try {
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    for (const w of [320,390,768,1360,1280]) {
      const offline=w!==1280;
      const page=await browser.newPage({viewport:{width:w,height:840},offline,acceptDownloads:true,
        reducedMotion:'reduce',hasTouch:w<=390});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
      page.on('request',r=>{if(!r.isNavigationRequest() && !r.url().startsWith('data:'))errors.push(r.url())});
      page.setDefaultTimeout(5500);
      const url=offline?pathToFileURL(entry).href:'http://127.0.0.1:'+server.address().port+'/'+path.basename(root)+'/';
      await page.goto(url);
      const model=await page.evaluate(()=>{
        const {programs,studies,sources,exercises,files,lessons,outcomes}=JSON.parse(document.querySelector('#data').textContent);
        return {programs,studies,sources,exercises,lessons,outcomes,files:files.map(f=>({file:f.file,type:f.type}))};
      });
      await smoke(page);
      const routes=['home','lessons','lessons/family','lessons/research','programs','trials','labs','glossary','about','downloads','sources',
        'case/kyoto/group','case/kyoto/measures','case/kyoto/decision','case/diary/hi','case/diary/lo','case/diary/design',
        ...model.lessons.map(l=>'lesson/'+l.id),...model.exercises.map(e=>'lab/'+e.id),
        ...model.programs.flatMap(p=>['program/'+p.id,'programs/'+p.id]),...model.studies.map(s=>'trials/'+s.id),
        ...model.programs.flatMap(p=>model.programs.filter(q=>p.id!==q.id).map(q=>'programs/'+p.id+'/'+q.id))];
      for (const path of ['family','research']) {
        await visit(page,'lessons/'+path);
        const links = await page.locator('.lesson-link').evaluateAll(links=>links.map(l=>l.hash.slice(1)));
        assert.ok(links.length && links.every(link=>link.endsWith('/'+path)));
        routes.push(...links);
      }
      await checkRoutes(page,routes);
      await checkActions(page,model);
      if(w===390 || w===1360) await checkAnalysesAndLinks(page,model);
      await page.goto(url+'#source-2');
      await page.reload();
      await page.locator('#reference[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.waitForURL(/#sources$/);
      assert.deepEqual(errors,[]);
      console.log('PASS',w,offline?'offline':'loopback',routes.length,'routes, controls and downloads');
      await page.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
}
module.exports=smoke;
if (require.main===module) run().catch(e=>{console.error(e);process.exitCode=1;});
