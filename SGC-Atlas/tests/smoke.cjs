'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {once} = require('node:events');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const file = path.join(root, 'index.html');
const route = (page, expected) => page.waitForFunction(
  id => document.querySelector('main')?.dataset.route === id, expected);
const follow = async (page, id, parent = 'main') => {
  await page.locator(`${parent} a[href="#${id}"]`).first().press('Enter');
  await route(page, id);
};
const go = async (page, id) => {
  await page.evaluate(value => { location.hash = value; }, id);
  await route(page, id);
};
const fits = async page => assert.ok(await page.evaluate(() =>
  document.documentElement.scrollWidth <= innerWidth + 1 && scrollX === 0), 'Overflow on ' + page.url());

async function smoke(page) {
  await route(page, 'home');
  await fits(page);
  const pair = await page.locator('.case-mix dd').allTextContents();
  assert.deepEqual(pair.map(s => s.trim()), ['8.9% 508 / 5,739', '25.6% 508 / 1,988']);
  assert.equal(await page.locator('.metric').innerText(), '8.9%');
  await follow(page, 'home/malignant');
  assert.equal(await page.locator('.metric').innerText(), '25.6%');
  assert.match(await page.locator('.ratioLabel').innerText(), /1,988/);
  await page.reload();
  await route(page, 'home/malignant');
  assert.equal(await page.locator('.metric').innerText(), '25.6%');
  assert.ok(await page.locator('#counts').evaluate(el =>
    document.activeElement === el && el.getBoundingClientRect().top < innerHeight));
  assert.ok(await page.locator('.switch').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  const citation = page.locator('.primer [data-cite]').first();
  await citation.focus();
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await page.locator('dialog[open]').waitFor();
  assert.match(await page.locator('#drawer').innerText(), /Table 1/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => scrollY), before);
  assert.ok(await citation.evaluate(el => document.activeElement === el));
  await follow(page, 'hras');
  await follow(page, 'hras/sdc');
  await page.locator('summary').first().press('Enter');
  assert.match(await page.locator('details[open]').innerText(), /Salivary duct carcinoma/);
  await follow(page, 'chapter/H06');
  assert.match(await page.locator('.outcomes').innerText(), /1\/12[\s\S]*8\.3%[\s\S]*7\/12[\s\S]*4\/12/);
  await fits(page);
}

async function controls(page) {
  await page.keyboard.press('/');
  for (const [query, expected] of [
    ['HRAS-m','hras'], ['H-RAS','hras'], ['p.Q61R','hras'], ['HRAS mutant','hras'],
    ['R115777','studies/tip/fit'], ['tipifarnib','studies/tip/fit'],
    ['KO-2806','studies/fit/tip'], ['darlifarnib','studies/fit/tip'], ['FIT-001','studies/fit/tip'],
    ['NCT06026410','studies/fit'], ['MASC','types/sc/accc'], ['ACC','types/acc'], ['AcCC','types/accc']
  ]) {
    await page.locator('#query').fill(query);
    assert.equal(await page.locator('#matches a').first().getAttribute('href'), '#'+expected, query);
  }
  await page.locator('#query').fill('no-such-gland-test');
  assert.equal(await page.locator('#matches a').count(), 0);
  await page.locator('#query').fill('HRAS-m');
  await page.keyboard.press('Enter');
  await route(page, 'hras');
  await follow(page, 'hras/mechanism');
  await follow(page, 'hras/mechanism/block');
  assert.match(await page.locator('.panel').innerText(), /Two paths after inhibition/);
  await follow(page, 'hras/evidence');
  assert.match(await page.locator('.sequence').innerText(), /Sponsor forecast[\s\S]*40 people/i);
  await go(page, 'types/acc/accc');
  await page.locator('#select1').selectOption('sc');
  await route(page, 'types/acc/sc');
  await page.reload();
  await route(page, 'types/acc/sc');
  assert.equal(await page.locator('#select1').inputValue(), 'sc');
  await page.locator('#select0').selectOption('sc');
  await route(page, 'types/sc/acc');
  await page.locator('#filter').fill('AcCC');
  assert.equal(await page.locator('#records a:visible').count(), 1);
  await go(page, 'studies/tip/ho');
  assert.match(await page.locator('.note').first().innerText(), /squamous/);
  await page.locator('#select1').selectOption('fit');
  await route(page, 'studies/tip/fit');
  assert.match(await page.locator('.note').first().innerText(), /selected benefit table/);
  await page.locator('.register summary').click();
  assert.match(await page.locator('.register').innerText(), /NCT06026410/);
  await go(page, 'sources');
  await page.locator('#filter').fill('NCT06026410');
  assert.ok(await page.locator('#records article:visible').count());
  await page.locator('[data-clear]').click();
  assert.equal(await page.locator('#filter').inputValue(), '');
  await page.locator('#records [data-cite="hoErr"]').click();
  assert.match(await page.locator('dialog').innerText(), /erratum|correction|corrigendum/i);
  await page.locator('dialog .btn').click();
  await go(page, 'glossary');
  await page.locator('#filter').fill('VAF');
  assert.equal(await page.locator('#records article:visible').count(), 1);
  await go(page, 'chapter/unknown');
  assert.match(await page.locator('h1').innerText(), /unavailable/);
  await follow(page, 'home');
  await follow(page, 'glands/minor');
  assert.equal(await page.locator('svg .maplink.selected').getAttribute('href'), '#glands/minor');
}

async function practice(page) {
  const cases = await page.evaluate(() => D.steps.map(s => [s.caseId, s.step, s.explain]));
  for (const [id, step, explanation] of cases) {
    await go(page, `cases/${id}/${step}`);
    assert.ok(await page.locator('.rail a').first().isVisible());
    assert.equal(await page.locator('.case-interpretation').textContent(), explanation.replaceAll('*',''));
    assert.ok(await page.locator('article .lead [data-cite]').count());
    if (await page.locator('.experiment').count()) {
      await page.locator('.experiment summary').click();
      const text = await page.locator('.experiment p:visible').innerText();
      await page.locator('[data-contrast="1"]').check();
      assert.notEqual(await page.locator('.experiment p:visible').innerText(), text);
    }
    if (step === 3) assert.ok(await page.locator('.case-conclusion p').first().isVisible());
  }
  const trials = {
    X01: ['8.9%','25.6%'], X02: ['4 specimens','5 specimens'], X03: ['1/2','2/3'],
    X04: ['Censored at month 12','Detected at month 24'], X05: ['Axitinib 73%','Axitinib 0%'],
    X06: ['79.5%','83.3%','66.3%','86.8%','0.0%','Undefined'],
    X07: ['92.9%','3/4','3/6'], X08: ['20.0%','20.0%','Undefined'],
    X09: ['Treated','58.3%','66.7%'],
    X10: ['31','13','SGC objective response rate unavailable','No observed denominator']
  };
  for (const [id, expected] of Object.entries(trials)) {
    const prefix = 'labs/'+id;
    await go(page, prefix);
    const options = await page.locator('.switch a').evaluateAll(nodes => nodes.map(n => n.hash.slice(1)));
    assert.equal(options.length, expected.length);
    for (const [i, dest] of options.entries()) {
      await follow(page, dest);
      const observed = await page.locator('.labresult,.primer').first().innerText();
      assert.ok(observed.includes(expected[i]), dest+' | '+observed);
      if (dest==='labs/X10/selected') assert.doesNotMatch(observed, /25%|1\/4/);
      await fits(page);
    }
    await follow(page, prefix, '.between');
    assert.ok((await page.locator('.labresult,.primer').first().innerText()).includes(expected[0]));
  }
}

async function walk(page, exhaustive) {
  // Exercise the actual renderer and collect its fragment links, including nested controls.
  const result = await page.evaluate(full => {
    const paths = new Set([...sections.map(r=>r[0]), ...shortcuts.map(r=>r[0])]);
    const errors = [];
    let checked = 0;
    if (full) {
      for (const term of D.terms) paths.add('glossary/'+term.id);
      for (const r of D.sources) paths.add('source-'+(D.sources.indexOf(r)+1));
    }
    for (const p of paths) {
      const dest = window.page(p);
      view.innerHTML = '<div class="frame '+(p.startsWith('home')?'landing':'page')+'">'+dest+'</div>';
      const title = view.querySelector('h1')?.textContent;
      if (!title || /unavailable|Choose another section/.test(title) || /(?:>|#)undefined(?:<|")/.test(dest))
        errors.push('Bad route '+p);
      if (document.documentElement.scrollWidth > innerWidth+1) errors.push('Overflow '+p);
      for (const link of view.querySelectorAll('a[href^="#"]')) {
        const dest = link.getAttribute('href').slice(1);
        if (full || !dest.startsWith('source-')) paths.add(dest);
        if (link.dataset.cite && D.sources[Number(dest.slice(7))-1]?.id !== link.dataset.cite)
          errors.push('Citation '+dest);
      }
      for (const el of view.querySelectorAll('button,a,select,input,svg[role="img"]')) {
        if (!el.textContent.trim() && !el.getAttribute('aria-label') && !el.labels?.length)
          errors.push('Unnamed control '+p);
      }
      if (full && p.startsWith('chapter/')) {
        const chapter = get('chapters', p.split('/')[1]);
        if (!view.innerText.includes(chapter.example.replaceAll('*','')) || view.querySelector('[data-answer]'))
          errors.push('Worked example '+p);
        checked++;
      }
    }
    render();
    return {count:paths.size, errors, checked};
  }, exhaustive);
  assert.deepEqual(result.errors, []);
  console.log(`PASS ${result.count} views at ${page.viewportSize().width} px` +
              (exhaustive ? ` and ${result.checked} worked interpretations` : ''));
}

async function downloads(page) {
  await go(page, 'downloads');
  for (const [filename, local] of [
    ['SGC-reference-guide.pdf','output/pdf/SGC-reference-guide.pdf'],
    ['SGC-examples.zip','output/data/SGC-examples.zip'],
    ['SGC-evidence.zip','output/data/SGC-evidence.zip'],
    ['cohorts.csv','examples/data/cohorts.csv']
  ]) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator(`[data-download="${filename}"]`).click()
    ]);
    assert.equal(download.suggestedFilename(), filename);
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root, local))), filename);
  }
  await go(page, 'chapter/H06');
  const print = await page.pdf({format: 'Letter', printBackground:true});
  assert.ok(print.toString('ascii',0,5)==='%PDF-');
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const server = http.createServer((request, response) => {
    if (request.url==='/favicon.ico') return response.writeHead(204).end();
    if (request.url!=='/reviews/SGC-Atlas/') return response.writeHead(404).end();
    response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(file));
  });
  const errors = [];
  async function open(url, width, touch=false) {
    const page = await browser.newPage({offline:url.startsWith('file:'), viewport:{width,height:864},
      isMobile:touch, hasTouch:touch, reducedMotion:'reduce', acceptDownloads:true});
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => errors.push(err.message));
    page.on('requestfailed', req => errors.push(req.url()));
    page.on('request', req => {
      if (req.url().split('#')[0] !== url && !req.url().startsWith('blob:')) errors.push(req.url());
    });
    page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
    await page.goto(url);
    return page;
  }
  try {
    const offline = await open(pathToFileURL(file).href,1366);
    await smoke(offline);
    await controls(offline);
    await practice(offline);
    await walk(offline,true);
    await downloads(offline);
    await offline.close();
    console.log('PASS offline controls, cases, labs, downloads and print');
    server.listen(0, '127.0.0.1');
    await once(server,'listening');
    const url = `http://127.0.0.1:${server.address().port}/reviews/SGC-Atlas/`;
    const desktop = await open(url,1100);
    await smoke(desktop);
    await desktop.close();
    for (const width of [320,390,768]) {
      const mobile = await open(url,width,true);
      await smoke(mobile);
      await mobile.locator('#menu').tap();
      await mobile.locator('#drawer a[href="#cases"]').tap();
      await route(mobile,'cases');
      await mobile.locator('a[href="#cases/fusion"]').tap();
      await route(mobile,'cases/fusion');
      await follow(mobile,'cases/fusion/2');
      await mobile.locator('.rail a[href="#labs/X03"]').tap();
      await route(mobile,'labs/X03');
      await mobile.locator('a[href="#labs/X03/repeat"]').tap();
      await route(mobile,'labs/X03/repeat');
      assert.match(await mobile.locator('.labresult').innerText(),/2\/3/);
      await walk(mobile,false);
      await mobile.close();
    }
    assert.deepEqual(errors, []);
    console.log('PASS loopback chapter path, touch, keyboard, no external requests or runtime errors');
  } finally {
    server.close();
    await browser.close();
  }
}

module.exports = smoke;
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
