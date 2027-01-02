'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name));

async function go(page, hash) {
  await page.evaluate(target => {
    if (location.hash === '#' + target) return;
    return new Promise(resolve => {
      window.addEventListener('hashchange', () => resolve(), {once:true});
      location.hash = target;
    });
  }, hash);
  assert.doesNotMatch(await page.locator('main h1').first().innerText(), /could not be found/i, hash);
}

async function download(page, selector, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).first().click()]);
  assert.equal(file.suggestedFilename(), name);
  const bytes = fs.readFileSync(await file.path());
  await file.delete();
  return bytes;
}

// Called by the repository's catalog checks when this chapter is listed.
async function smoke(page) {
  await page.locator('#sections a[href="#aml"]').click();
  await page.locator('#c-person').selectOption('003');
  assert.match(await page.locator('.results').innerText(), /received kit differs/);
  await page.locator('.case-tabs a[href^="#aml/survival"]').click();
  await page.locator('#c-day').waitFor();
  assert.equal(await page.locator('#c-person').inputValue(), '003');
  assert.match(await page.locator('.results').innerText(), /54\/55/);
  await page.locator('.case-tabs a[href^="#aml/code"]').click();
  await page.locator('[data-to="hybrid"]').click();
  assert.match(await page.locator('.case-source pre').first().textContent(), /ct\.CDLL/);
  await go(page, 'lab/3');
  await page.locator('[data-set="fit"]').click();
  assert.match(await page.locator('.results').innerText(), /Minimum reached/);
  await page.locator('[data-reset]').click();
  assert.equal(await page.locator('#c-slope').inputValue(), '1');
}
module.exports = smoke;

async function theoryChecks(page,url) {
  const $ = selector=>page.locator(selector);
  await page.goto(url+'#lessons/3');
  assert.equal(await $('main h1').innerText(),'Diagnostics and feature engineering');
  const entry = $('.index-entry[href="#lesson/11"]');
  assert.match(await entry.innerText(),/leverage rises/);
  await entry.press('Enter');
  await $('.method-theory').waitFor();
  assert.match(await $('.method-theory').innerText(),/residual projection/);
  await $('.further [href="#lesson/11?section=case"]').press('Enter');
  await $('#case-11:focus').waitFor();
  assert.match(await $('.method-case figure').innerText(),/residual location/);
  await $('.method-case .strip-heading a').press('Enter');
  await $('#main:focus').waitFor();
  assert.equal(await page.evaluate(()=>window.scrollY),0);

  await page.goto(url+'#lesson/11?working=1');
  assert.ok(await $('.solution[open] summary').evaluate(el=>el===document.activeElement));
  for(const [label,expected] of [['±4 at endpoint','2.50'],['±4 at center','1.36'],['Equal SEs','1.62']]){
    await page.getByRole('button',{name:label,exact:true}).press('Enter');
    assert.equal(await $('#hc3-estimates dd').last().innerText(),expected+' min/step');
    if(label==='Equal SEs')assert.match(await $('#hc3-estimates').innerText(),/1\.000 times/);
  }
  await $('#endpoint-rss').press('Home');
  assert.equal(await $('#hc3-estimates dd').last().innerText(),'0.00 min/step');
  await $('#endpoint-rss').press('End');
  assert.equal(await $('#hc3-estimates dd').last().innerText(),'2.78 min/step');
  await $('#find').press('Enter');
  await $('#query').fill('Frisch Waugh Lovell');
  await $('#matches a[href="#lesson/9"]').click();
  await $('.method-theory').filter({hasText:'Frisch'}).waitFor();
  await $('.method-theory + .sources summary').press('Enter');
  await $('.sources[open] a[href*="10480682"]').first().waitFor();
  await go(page,'library/sources');
  await $('#filter').fill('MacKinnon');
  assert.ok(await $('[data-filter]:visible').count());
}

async function evidenceChecks(page, url) {
  await page.goto(url+'#lab/1');
  const credit=page.locator('.imprint');
  assert.match(await credit.innerText(), /Benjamin Lewis/);
  assert.match(await credit.innerText(), /Selected methods review.*29 Dec 2026/);
  assert.deepEqual(await credit.locator('a').evaluateAll(a=>a.map(e=>e.href)),
    ['https://gitbenlewis.github.io/reviews/','https://gitbenlewis.github.io/reviews/#methodology']);
  assert.match(await page.title(), /Regression Atlas · Benjamin Lewis/);
  assert.match(await page.locator('.evidence-at a').first().getAttribute('href'), /uci\.edu\/dataset\/275/);
  for(const route of ['lab/1','home']){
    await go(page,route);
    const panel=page.locator('.forecast-panel');
    assert.match(await panel.innerText(), /After closing · ineligible/);
    for(const value of ['1,129.79','879.34','250.45','70.10','483.69'])assert.ok((await panel.innerText()).includes(value), value);
  }
  await go(page,'lab/2');
  await page.locator('[data-set="param"][data-to="100"]').click();
  assert.match(await page.locator('.results').innerText(),/Exploratory change/);
  await page.reload();
  assert.match(await page.locator('.results').innerText(),/Exploratory change/);
  await go(page,'lab/16?panel=observed');
  assert.match(await page.locator('.lead').innerText(), /228 records with 165 deaths/);
  assert.match(await page.locator('.evidence-at').innerText(), /clinical time origin/);
  await go(page,'lesson/37');
  assert.match(await page.locator('.evidence-at a').first().getAttribute('href'), /34\/2\/187\/7027194/);
  await go(page,'home');
}

async function workedEquations(page) {
  const $ = s=>page.locator(s);
  await go(page,'lesson/22');
  await $('.solution summary').press('Enter');
  assert.match(await $('.solution').innerText(),/13\/8 .* = 2.75/);
  assert.equal(await page.getByRole('slider',{name:'Slope b',exact:true}).inputValue(),'1.5');
  assert.equal(await $('#ridge-lambda').inputValue(),'1');
  for(const lam of [0,.5,1,2,3,4]){
    await $('#ridge-lambda').selectOption(String(lam));
    const b = Number(await $('#ridge-slope').inputValue());
    assert.equal(b,3/(1+lam));
    const rss = [-4,-2,2,4].reduce((s,y,i)=>s+(y-(i<2?-b:b))**2,0);
    const terms = (await $('.loss-values dd').allTextContents()).map(Number);
    assert.deepEqual(terms,[rss/8,lam*b*b/2,rss/8+lam*b*b/2].map(v=>+v.toFixed(6)));
  }
  await $('#ridge-lambda').selectOption('1');
  await $('#ridge-slope').fill('3');
  assert.match(await $('#ridge-report').innerText(),/2.25 above .*2.75/);
  await $('#ridge-fit').press('Enter');
  assert.equal(await $('#ridge-slope').inputValue(),'1.5');
  await $('.loss-links a').first().click();
  await $('h1').filter({hasText:'Lasso and zero coefficients'}).waitFor();
  assert.ok(await $('.solution[open]').isVisible());
  assert.match(await $('.solution').innerText(),/Check the corner/);
  await go(page,'lab/3');
  await $('.solution summary').press('Enter');
  await $('#c-y').press('ArrowRight');
  assert.match(await $('.solution[open]').innerText(),/1.75/);
  await go(page,'lab/10?working=1');
  assert.ok(await $('.solution[open]').isVisible());
  assert.match(await $('.solution').innerText(),/0.35558/);
  await $('[data-set="mix"][data-to="0"]').click();
  await $('#c-lambda').press('End');
  assert.match(await $('.solution[open]').innerText(),/λ = 2/);
  assert.ok(await $('#c-lambda').evaluate(el=>el===document.activeElement));
  await $('.solution summary').press('Space');
  await $('#c-lambda').press('Home');
  assert.equal(await $('.solution').evaluate(el=>el.open),false);
  assert.doesNotMatch(page.url(),/working=1/);
  await go(page,'lab/11');
  await $('.solution summary').press('Enter');
  assert.match(await $('.solution').innerText(),/5.73982.*0.268/);
  await $('[data-set="axis"][data-to="0"]').click();
  assert.match(await $('.solution[open]').innerText(),/6.99082.*0.296/);
}

async function penaltyComparison(page){
  const $=s=>page.locator(s);
  const button=(key,value)=>$('button[data-set="'+key+'"][data-to="'+value+'"]');
  const cells=selector=>$(selector+' tbody tr').evaluateAll(rows=>
    rows.map(tr=>[...tr.cells].slice(1).map(td=>td.textContent)));
  for(const route of ['lessons/5','compare','lab/10','lesson/23','lesson/24','lesson/22']){
    await go(page,route);
    assert.ok(await $('main a[href="#compare/regularization"]').isVisible(),route);
  }
  await $('main a[href="#compare/regularization"]').press('Enter');
  await $('.penalty-review').waitFor();
  await $('.solution summary').press('Enter');
  const mix=[0,1,.5];
  for(const [lam,slopes] of [
    [0,[3,3,3]],[.5,[2,2.5,2.2]],[1,[1.5,2,5/3]],[2,[1,1,1]],
    [2.5,[6/7,.5,7/9]],[3,[.75,0,.6]],[4,[.6,0,1/3]],[6,[3/7,0,0]]
  ]){
    await button('lambda',lam).press('Space');
    assert.ok(await button('lambda',lam).evaluate(el=>el===document.activeElement));
    assert.ok(await $('.solution[open]').isVisible());
    const estimates=await cells('.penalty-pair>div');
    const costs=await cells('.solution');
    slopes.forEach((b,i)=>{
      const rss=[6,8,12,14].reduce((v,y,k)=>v+(y-10-(k<2?-b:b))**2,0);
      const l1=lam*mix[i]*b,l2=lam*(1-mix[i])*b*b/2;
      assert.deepEqual(estimates[i],[b,10+b,rss].map(v=>v.toFixed(3)));
      assert.deepEqual(costs[i],[rss/8,l1,l2,rss/8+l1+l2].map(v=>v.toFixed(3)));
    });
  }
  const paths=JSON.parse(read('data/features.json')).paths;
  for(const rho of [.1,.98]){
    await button('rho',rho).click();
    for(const rule of ['manual','min','one']){
      await button('rule',rule).click();
      const table=await cells('.penalty-review>section:last-child');
      for(const [i,alpha] of mix.entries()){
        const p=paths.find(q=>q.mix===alpha&&q.rho===rho);
        const lam=rule==='manual'?.04:rule==='min'?p.best:p.one;
        const r=p.rows.find(q=>q.lam===lam);
        const mse=r.folds.reduce((s,v)=>s+v,0)/r.folds.length;
        assert.deepEqual(table.map(row=>row[i]),[String(lam),...r.coef.slice(0,2).map(v=>v.toFixed(3)),
          Math.round(r.active[1]*5)+' / 5',String(r.coef.filter(v=>Math.abs(v)>1e-7).length),mse.toFixed(4)]);
      }
    }
  }
  await page.reload();
  assert.equal(await button('rule','one').getAttribute('aria-pressed'),'true');
  await $('.penalty-review .further a').first().click();
  await $('.results .solution[open]').waitFor();
  assert.equal(await button('mix',0).getAttribute('aria-pressed'),'true');
  assert.match(await $('.results .solution').innerText(),/λ = 0.12/);
}


async function checks(page) {
  const $ = s => page.locator(s);
  const click = (k,v) => $('[data-set="' + k + '"][data-to="' + v + '"]').click();
  const select = (k,v) => $('#c-' + k).selectOption(v);
  const results = () => $('.results').innerText();
  await go(page, 'home');
  const errors = await $('.readout').innerText();
  await click('degree','12');
  assert.notEqual(await $('.readout').innerText(), errors);
  await page.keyboard.press('/');
  assert.ok(await $('#query').evaluate(el => el === document.activeElement));
  await $('#query').fill('AML rust');
  await page.keyboard.press('Enter');
  await $('.case-source').first().waitFor({state:'attached'});
  assert.ok(!await $('#search').isVisible());
  await $('#find').click();
  await $('#query').fill('PyO3 Cargo');
  assert.equal(await $('#matches a[href^="#lab/"]').count(), 20);
  await page.keyboard.press('Escape');
  await $('#search').waitFor({state:'hidden'});
  assert.ok(await $('#find').evaluate(el=>el===document.activeElement));
  await go(page, 'lesson/17');
  assert.equal(await $('[data-set^="q"],.quiz').count(),0);
  assert.ok((await $('.callout').innerText()).includes('18.18%'));
  await $('.solution summary').click();
  assert.ok(await $('.solution .algebra p').first().isVisible());
  await $('.crosslink a').click();
  await $('#c-age').waitFor();
  await $('#c-age').press('Home');
  const lower = await $('#c-age').inputValue();
  await $('#c-age').press('ArrowRight');
  assert.equal(+await $('#c-age').inputValue(), +lower + 1);
  await page.reload();
  assert.equal(+await $('#c-age').inputValue(), +lower + 1);
  await select('person','003');
  assert.equal(await $('#c-age').inputValue(), '30');
  await click('response','CR');
  assert.match(await results(), /75 \/ 120/);
  await go(page, 'aml/visits?person=002');
  assert.match(await results(), /no selected neutrophil visit/);
  await select('summary','support');
  assert.match(await results(), /Follow-up thins/);
  await go(page, 'aml/survival');
  const risk = $('.table-scroll[aria-label="Risk sets on day 118"] tbody tr').first();
  assert.deepEqual(await risk.locator('td').allInnerTexts(), ['55','1','1','53','91.55%']);
  await click('endpoint','EFS');
  assert.equal(await $('#c-day').inputValue(), '1');
  assert.match(await results(), /72 \/ 120/);
  await $('#c-day').press('End');
  assert.match(await results(), /Day 533/);
  await click('day',1);
  assert.match(await results(), /25 induction failures/);
  await go(page, 'aml/validation');
  await click('fold',1);
  assert.match(await results(), /training partition/);
  await click('fold',5);
  assert.match(await results(), /excludes this entire fold/);
  await go(page, 'aml/code');
  for (const mode of ['rust','hybrid','r','python']) {
    await click('language',mode);
    for (const entry of await $('.case-source').all()) {
      const name = await entry.locator('summary').innerText();
      assert.equal(await entry.locator('pre').textContent(), read(name).toString());
      const target = {rust:'logistic',hybrid:'aml_logistic',python:'sm.GLM',r:'glm'}[mode];
      assert.equal(await entry.locator('mark').textContent(),target);
    }
  }
  await click('language','hybrid');
  await click('model','cox');
  assert.deepEqual(await $('.case-source mark').allTextContents(),['aml_cox','aml_cox']);
  for (const source of await $('.case-source').all()) {
    await source.locator('summary').click();
    await page.waitForFunction(el=>{
      const p=el.querySelector('pre').getBoundingClientRect();
      const m=el.querySelector('mark').getBoundingClientRect();
      return m.top>p.top && m.bottom<p.bottom && m.left>=p.left && m.right<=p.right;
    },await source.elementHandle());
  }
  await go(page, 'compare');
  await select('outcome','time');
  assert.match(await results(), /Cox/);
  await select('missing','absent');
  assert.match(await results(), /Insufficient information/);
  await $('[data-reset]').click();
  assert.equal(await $('.method-pair article').count(), 2);
  await go(page, 'library/glossary');
  await $('#filter').fill('censoring');
  assert.ok(await $('[data-filter]:visible').count() > 0);
  await $('#filter').fill('zxzxzxzx');
  assert.ok(await $('#empty').isVisible());
  await go(page, 'library/sources');
  await $('#filter').fill('LUMEN-301');
  assert.ok(await $('[data-filter]:visible').count() >= 2);
  await go(page, 'library/data');
  const example = $('example-code[exercise="8"]');
  await example.locator('xpath=..').locator('summary').first().click();
  for (const [mode,cmd] of [['python','exercises.py 8'],['r','exercises.R 8'],['rust','Cargo.toml -- 8'],['native','python_rust.py 8']]) {
    await example.locator('[data-mode="' + mode + '"]').click();
    assert.ok((await example.locator('code.command').textContent()).includes(cmd));
    assert.ok((await example.locator('code.code').textContent()).length > 100);
  }
  for (const kind of ['examples','evidence']) {
    const zip = 'Regression-' + kind + '.zip';
    assert.ok((await download(page,'[data-zip="' + zip + '"]',zip)).equals(read('output/data/' + zip)));
  }
  await go(page, 'lab/3');
  await $('[data-drag]').scrollIntoViewIfNeeded();
  const box = await $('[data-drag]').boundingBox();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.4);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.2,{steps:3});
  await page.mouse.up();
  assert.notEqual(await $('#c-intercept').inputValue(), '1');
  await click('fit',1);
  await $('#c-y').press('ArrowRight');
  assert.match(await results(), /Minimum reached/);
  await go(page, 'lab/14');
  await select('sample','voice');
  await click('split','row');
  assert.match(await results(), /Shared people/);
  await go(page, 'lab/16');
  await select('panel','score');
  await click('horizon',365);
  assert.match(await results(), /365/);
  await go(page, 'lab/18');
  await click('mode','nested');
  await click('inner',3);
  assert.match(await results(), /Inner validation/i);
  await go(page, 'lab/20');
  assert.match(await results(), /same-day counts/);
  assert.match(await results(), /Final-period performance/);
  const report = (await download(page,'[data-report]','forecast-review.md')).toString();
  for (const phrase of ['Model selection','staffing decision','Ridge MAE','CC BY 4.0']) assert.ok(report.includes(phrase), phrase);
  assert.doesNotMatch(report,/design checks|Revisit|Correct/);
  await select('group','holiday');
  assert.match(await results(), /Other days/);
  await $('#c-guess').press('ArrowRight');
  await page.reload();
  assert.match(await results(), /Fresh assessment needed/);
  await $('[data-reset]').click();
  assert.match(await results(), /The archived model choice/);
  await go(page, 'lab/2');
  await select('family','ols');
  assert.match(await results(), /Exploratory change/);
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'Atlas offline '));
  const standalone = path.join(dir,'single file.html');
  fs.writeFileSync(standalone,read('index.html'));
  const errors = [];
  const observe = page => {
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if(msg.type()==='error') errors.push(msg.text()); });
    return page;
  };
  const chapter = JSON.parse(read('chapter.json'));
  const base = '/reviews/Regression-Atlas/';
  const files = new Map([[base,'index.html'],...Object.values(chapter.resources).map(f=>[base+f,f])]);
  const server = http.createServer((req,res)=>{
    const name = files.get(req.url);
    if(!name) {res.writeHead(404).end();return;}
    const mime = name.endsWith('pdf') ? 'application/pdf' : name.endsWith('zip') ? 'application/zip' : 'text/html; charset=utf-8';
    res.writeHead(200,{'Content-Type':mime}).end(read(name));
  });
  try {
    await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
    const host = 'http://127.0.0.1:' + server.address().port + base;
    const web = observe(await browser.newPage({viewport:{width:1280,height:900}}));
    await theoryChecks(web,host);
    await evidenceChecks(web,host);
    await smoke(web);
    await penaltyComparison(web);
    for (const file of Object.values(chapter.resources)) {
      const result = await web.request.get(host+file);
      assert.equal(result.status(),200);
      assert.ok((await result.body()).equals(read(file)),file);
    }
    await web.close();
    console.log('Passed chapter interaction and resource checks over HTTP');
    const url = pathToFileURL(standalone).href;
    const page = observe(await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1280,height:900}}));
    page.on('request', req=>{if(req.url().startsWith('http'))errors.push(req.url());});
    await theoryChecks(page,url);
    await evidenceChecks(page,url);
    await checks(page);
    await workedEquations(page);
    await penaltyComparison(page);
    console.log('Passed offline interactions, language views, direct source comparisons, ZIPs and report');
    const routes = await page.evaluate(() => {
      const d = JSON.parse(document.querySelector('#records').textContent);
      return ['home','lessons',...Array.from({length:10},(_,i)=>'lessons/'+(i+1)),'labs','compare','compare/regularization','library','library/sources','library/glossary',
        ...['records','remission','survival','visits','validation','code'].map(t=>'aml/'+t),
        ...d.lessons.map(l=>'lesson/'+l.id),...d.labs.map(l=>'lab/'+l.id)];
    });
    for (const width of [320,390,768,931,1280,1440,1536,1920]) {
      const mobile = width<700;
      const p = observe(await browser.newPage({offline:true,hasTouch:mobile,isMobile:mobile,
        viewport:{width,height:850},reducedMotion:'reduce'}));
      await p.goto(url);
      if(mobile){
        await p.locator('.case-banner').tap();
        await p.locator('[data-set="person"][data-to="002"]').tap();
        assert.match(await p.locator('.results').innerText(),/Without a dose/);
        await p.locator('[data-reset]').tap();
        assert.equal(await p.locator('#c-person').inputValue(),'016');
      }
      const bad = await p.evaluate(hashes => {
        const problems = [];
        for(const a of document.querySelectorAll('#sections a')){
          if(a.clientHeight>2*parseFloat(getComputedStyle(a).lineHeight)+5) problems.push('wrapped navigation');
        }
        for (const name of hashes) {
          history.replaceState(null,'','#'+name);
          window.dispatchEvent(new HashChangeEvent('hashchange'));
          const main = document.querySelector('main');
          if(!main.querySelector('h1') || /NaN|Infinity|could not be found/.test(main.innerText)) problems.push(name+' content');
          if(document.documentElement.scrollWidth>innerWidth+1) problems.push(name+' layout');
          for(const svg of main.querySelectorAll('svg[role="img"]')){
            const id = svg.getAttribute('aria-labelledby');
            if (!document.getElementById(id)?.textContent.trim()) problems.push(name+' inaccessible chart');
          }
          for (const cell of main.querySelectorAll('thead th')) {
            if(!cell.clientWidth||!/^\w+$/.test(cell.textContent))continue;
            const range=document.createRange();
            range.selectNodeContents(cell);
            if(range.getClientRects().length>1) problems.push(name+' split heading '+cell.textContent);
          }
          if(name.startsWith('lessons/')){
            const current=main.querySelector('.toc [aria-current="page"]');
            const box=current.getBoundingClientRect();
            if(box.left<0||box.right>innerWidth+1||current.textContent!==main.querySelector('h1').textContent)
              problems.push(name+' current method group');
          }
          if(name.startsWith('lesson/')){
            const labels=Array.from(main.querySelectorAll('.method-case svg.plot g text'),el=>el.getBoundingClientRect());
            if(labels.some((r,i)=>labels.slice(0,i).some(s=>r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom)))
              problems.push(name+' overlapping bar values');
            const review=main.querySelector('.method-theory'), example=main.querySelector('.method-case');
            if(!(review.compareDocumentPosition(example)&Node.DOCUMENT_POSITION_FOLLOWING))problems.push(name+' ordering');
            for(const section of review.querySelectorAll('.theorem')){
              if(!section.querySelector('h2 a[href^="https://"]'))problems.push(name+' source');
              const formula=section.querySelector('.identity');
              if(!formula.innerText.trim()||formula.scrollWidth>formula.clientWidth+2||/[_^]\{/.test(formula.innerText))
                problems.push(name+' formula');
            }
          }
          if(name.startsWith('lesson/') && (!main.querySelector('.callout') || !main.querySelector('.formula') || main.querySelector('.quiz'))) problems.push(name+' interpretation');
          if(name.startsWith('lab/') && !main.querySelector('.results')?.innerText.trim()) problems.push(name+' lab');
        }
        return problems;
      },routes);
      assert.deepEqual(bad,[]);
      await p.close();
      console.log(width+'px · '+routes.length+' routes');
    }
    assert.deepEqual(errors,[]);
    console.log('No script errors or unexpected network loads');
  } finally {
    server.close();
    await browser.close();
    fs.unlinkSync(standalone);
    fs.rmdirSync(dir);
  }
}
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
