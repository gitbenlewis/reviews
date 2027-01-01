'use strict';

const assert = require('node:assert/strict');
const {once} = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const file = path.join(root, 'index.html');
const ready = (page, route) => page.waitForFunction(
  value => document.querySelector('main')?.dataset.route === value, route);
async function go(page, route) {
  await page.evaluate(hash => { location.hash = hash; }, route);
  await ready(page, route);
}
async function follow(page, route, region = 'main') {
  await page.locator(`${region} a[href="#${route}"]`).first().press('Enter');
  await ready(page, route);
}
async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && !scrollX),
    'Horizontal overflow at ' + page.url());
}

async function smoke(page) {
  await ready(page, 'home');
  await fits(page);
  assert.match(await page.title(), /encephalopathies.*Benjamin Lewis/i);
  assert.match(await page.locator('.review-credit').innerText(), /narrative review.*28 Dec 2026/s);
  const header=page.locator('.ascertainment thead th');
  assert.deepEqual(await header.allTextContents(), ['Entry group','Finding','Seen in']);
  assert.ok(await header.evaluateAll(cells => cells.every(cell => cell.scrollWidth <= cell.clientWidth + 1)));
  assert.deepEqual(await page.locator('.ascertainment tbody td:last-child').allInnerTexts(), ['36/135\n26.7%', '36/93\n38.7%', '152/248\n61.3%']);
  assert.deepEqual(await page.locator('.ascertainment tbody th>a').evaluateAll(as=>as.map(a=>a.href.split('/').at(-2))), ['31618474','31618474','34114611']);
  const panel = page.locator('.experimentbody');
  assert.match(await panel.innerText(), /133\/186 · 71\.5%[\s\S]+108\/191 · 56\.5%/);
  await follow(page, 'home/development');
  assert.match(await panel.innerText(), /−1\.2 points \(95% CI −4\.9 to 2\.6/);
  const cite = page.locator('.reading [data-source="follow"]');
  await cite.focus();
  const scroll = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await page.locator('#source[open]').waitFor();
  assert.match(await page.locator('#source').innerText(), /18-month outcomes/);
  await page.keyboard.press('Escape');
  await page.locator('#source').waitFor({state: 'hidden'});
  assert.ok(await cite.evaluate(a => a === document.activeElement));
  assert.equal(await page.evaluate(() => scrollY), scroll);
  await follow(page, 'kcnt1');
  const metrics = page.locator('.groupmetric strong');
  assert.deepEqual(await metrics.allTextContents(), ['26.7%', '61.3%']);
  await follow(page, 'kcnt1/cohorts/solved');
  assert.deepEqual(await metrics.allTextContents(), ['38.7%', '61.3%']);
  await follow(page, 'kcnt1/cohorts/new');
  assert.deepEqual(await metrics.allTextContents(), ['26.7%', '50.0%']);
  await follow(page, 'chapter/K01');
  assert.equal(await page.locator('main [data-choice]').count(), 0);
  assert.deepEqual(await page.locator('.ascertainment tbody td:last-child').allInnerTexts(), ['36/135\n26.7%', '36/93\n38.7%', '152/248\n61.3%']);
  await fits(page);
}
module.exports = smoke;

async function controls(page) {
  await page.keyboard.press('/');
  const first = page.locator('#results a').first();
  for (const [q, route] of [
    ['KCNT1','kcnt1'], ['R474H','chapter/K05'], ['p.Arg474His','chapter/K05'],
    ['NCT07600736','studies/kyron'], ['JZP6979','studies/kyron'], ['S230815','studies/kandle'],
    ['NCT04924153','studies/natural'], ['GWPCARE4','studies/lgs'], ['Dravet','studies/dravet'],
    ['KNa1.1','chapter/K06'], ['EIMFS','chapter/K02'], ['DEE','chapter/G01'], ['ABS-1230','studies/kyron'],
    ['SHE','chapter/K03'], ['IESS','chapter/G09'], ['LGS','chapter/G11'], ['ICISS','iciss/early'],
  ]) {
    await page.locator('#term').fill(q);
    assert.equal(await first.getAttribute('href'), '#'+route, q);
  }
  await page.locator('#term').fill('unmatched-trial-xyz');
  assert.equal(await first.count(), 0);
  await page.locator('#term').fill('JZP6979');
  await page.keyboard.press('Enter');
  await ready(page, 'studies/kyron');
  assert.match(await page.locator('.study').innerText(), /22 treatment-emergent events/);
  await follow(page, 'kcnt1/evidence');
  await follow(page, 'kcnt1/evidence/safety');
  assert.equal(await page.locator('.bigstat').textContent(), '22 in 9 people');
  await page.goBack({waitUntil:'commit'});
  await ready(page, 'kcnt1/evidence');
  assert.equal(await page.locator('.bigstat').textContent(), '96.9%');
  await go(page, 'patterns/migration');
  await follow(page, 'patterns/migration/between');
  await page.locator('.eventtext summary').press('Enter');
  assert.match(await page.locator('.eventtext table').innerText(), /First seizure[\s\S]+Later seizure/);
  await page.locator('#compare').selectOption('she');
  await ready(page, 'patterns/migration/she');
  await page.reload();
  await ready(page, 'patterns/migration/she');
  assert.equal(await page.locator('#compare').inputValue(), 'she');
  assert.match(await page.locator('table.pattern').innerText(), /EIMFS[\s\S]+SHE/);
  await go(page, 'kcnt1/cohorts');
  await page.locator('.group [data-source="burgess"]').click();
  await page.locator('#source [data-source="burgessFix"]').click();
  await page.locator('#source [data-source="burgess"]').click();
  assert.equal(await page.locator('#source a.link').getAttribute('href'), 'https://pubmed.ncbi.nlm.nih.gov/31618474/');
  assert.equal(await page.locator('#source button[data-source]').count(), 0);
  await page.keyboard.press('Escape');
  await go(page, 'sources');
  await page.locator('main [data-source="burgessFix"]').click();
  assert.equal(await page.locator('#source .reference[id]').count(), 0);
  await page.keyboard.press('Escape');
  await go(page, 'labs/X08/M23');
  assert.ok(await page.locator('details.answer[open]').count());
  assert.equal(await page.locator('strong.answerValue').innerText(), '38.7%');
  await go(page, 'chapter/K11');
  await page.emulateMedia({media:'print'});
  assert.ok(await page.locator('article .printonly').first().isVisible());
  assert.ok(await page.locator('.turnpage').isHidden());
  assert.ok((await page.pdf({format:'Letter'})).subarray(0,5).equals(Buffer.from('%PDF-')));
  await page.emulateMedia({media:'screen'});
}

async function downloads(page) {
  await go(page, 'library');
  const contents = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent).downloads);
  assert.equal(await page.locator('main [data-download]').count(), Object.keys(contents).length);
  for (const [name, encoded] of Object.entries(contents)) {
    // Keep automated clicks below Chrome’s limit for rapid successive downloads.
    await new Promise(resolve => setTimeout(resolve, 140));
    const [saved] = await Promise.all([
      page.waitForEvent('download'), page.locator(`[data-download="${name}"]`).click(),
    ]);
    assert.equal(saved.suggestedFilename(), name);
    const bytes = fs.readFileSync(await saved.path());
    assert.ok(bytes.equals(Buffer.from(encoded,'base64')), name);
    if (!name.endsWith('.csv')) {
      const dir = name.endsWith('.pdf') ? 'pdf' : 'data';
      assert.ok(bytes.equals(fs.readFileSync(path.join(root, 'output', dir, name))), name);
    }
    await saved.delete();
  }
  console.log('PASS downloaded', Object.keys(contents).length, 'files from the offline reader');
}

// Render all linked views directly in the offline page. Navigation and focus are tested above.
async function allViews(page) {
  const summary = await page.evaluate(() => {
    const data = JSON.parse(document.querySelector('#data').textContent);
    const main = document.querySelector('main');
    const routes = new Set(['home', 'kcnt1', 'glossary', 'about', 'sources', 'library', 'practice', 'studies']);
    for (const pattern of data.patterns) {
      for (const other of data.patterns) {
        if (pattern !== other) routes.add('patterns/'+pattern.id+'/'+other.id);
      }
    }
    for (const term of data.glossary) routes.add('glossary/'+term.id);
    const pending = new Set([...data.steps, ...data.calculations].map(r=>r.id));
    const findings = new Map(data.steps.map(r=>[r.id,r]));
    const failures = [];
    for (const route of routes) {
      const check = (ok, msg) => { if (!ok) failures.push(route+' '+msg); };
      main.innerHTML = pageFor(...route.split('/'));
      const title = main.querySelector('h1');
      check(title && !title.textContent.includes('could not be found'), 'missing view');
      check(!/NaN|\[object Object\]/.test(main.textContent), 'invalid value');
      check(!main.innerHTML.includes('>undefined') && !main.innerHTML.includes('#undefined'), 'missing label');
      const ids = [...document.querySelectorAll('[id]')].map(e=>e.id);
      check(ids.length===new Set(ids).size, 'duplicate id');
      check(!main.querySelector('[data-choice]'), 'unexpected quiz');
      for (const section of main.querySelectorAll('[data-finding]')) {
        const finding = findings.get(section.dataset.finding);
        check(section.textContent.includes(finding.interpretation), finding.id+' interpretation');
        pending.delete(finding.id);
      }
      if (route.startsWith('labs/')) {
        const [,lab,id] = route.split('/');
        const task = data.calculations.find(t=>t.lab===lab && (!id || t.id===id));
        main.querySelector('details.answer').open = true;
        const answer = main.querySelector('.answerValue').textContent;
        check(Number.parseFloat(answer)===task.expected && answer.endsWith(task.unit), task.id+' '+answer);
        check(main.querySelectorAll('tr.used').length===task.keys.split(' ').length, task.id+' inputs');
        pending.delete(task.id);
      }
      for (const el of main.querySelectorAll('a[href^="#"]')) routes.add(el.hash.slice(1));
      for (const el of main.querySelectorAll('[data-source]')) {
        const n = data.sources.findIndex(s=>s.id===el.dataset.source) + 1;
        check(n>0 && el.hash==='#source-'+n, el.href);
      }
      check(document.documentElement.scrollWidth <= innerWidth+1, 'overflow '+document.documentElement.scrollWidth);
    }
    return {views:routes.size, width:innerWidth, failures, pending:[...pending]};
  });
  assert.deepEqual(summary.pending, []);
  assert.deepEqual(summary.failures, [], summary.width+'px '+JSON.stringify(summary.failures.slice(0,8)));
  console.log('PASS', summary.views, 'views, cases and calculations at', summary.width+'px');
}

async function run() {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const server = http.createServer((req, res) => {
    if (req.url==='/favicon.ico') return res.writeHead(204).end();
    if (req.url!=='/reviews/DEE-Atlas/') return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(file));
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const local = 'http://127.0.0.1:' + server.address().port + '/reviews/DEE-Atlas/';
    const offline = pathToFileURL(file).href;
    const errors = [];
    console.log('Chrome', browser.version());
    // A 1366 × 844 desktop at 200% zoom has a 683 × 422 CSS viewport.
    for (const width of [1366, 320, 390, 768, 683]) {
      const zoom = width === 683;
      const mobile = !zoom && width < 900;
      const page = await browser.newPage({viewport:{width,height:zoom?422:844}, deviceScaleFactor:zoom?2:1,
        hasTouch:mobile, isMobile:mobile,
        offline:!mobile, acceptDownloads:true});
      page.setDefaultTimeout(6500);
      page.on('pageerror', e=>errors.push(e.message));
      page.on('requestfailed', r=>errors.push(r.url()));
      page.on('request', r=>{ if (!r.url().startsWith(offline) && !r.url().startsWith(local)) errors.push(r.url()); });
      await page.goto((mobile?local:offline)+'#kcnt1');
      await ready(page,'kcnt1');
      await fits(page);
      if (mobile) {
        await page.locator('.menu').tap();
        await page.locator('header nav a[href="#home"]').tap();
        assert.equal(await page.locator('.menu').getAttribute('aria-expanded'), 'false');
      } else {
        await page.locator('.brand').click();
      }
      await smoke(page);
      if (zoom) {
        for (const fragment of ['home','chapter/K11','kcnt1','patterns/migration','library']) {
          await go(page,fragment);
          await fits(page);
        }
      } else if (!mobile) {
        await controls(page);
        console.log('PASS keyboard and search');
        await downloads(page);
      } else {
        await page.locator('.menu').tap();
        await page.locator('header a[href="#practice"]').tap();
        await ready(page,'practice');
        await page.locator('a[href="#cases/spasms/1"]').tap();
        await ready(page,'cases/spasms/1');
        assert.match(await page.locator('[data-finding="spasms-2"]').innerText(), /15 percentage points/);
        await go(page,'cases/spasms/3');
        await page.locator('[data-finding="spasms-3"]').waitFor();
        await fits(page);
      }
      await allViews(page);
      await page.close();
      assert.deepEqual(errors, []);
    }
    console.log('PASS offline reader, local site, keyboard, touch, print, zoom, history and search');
  } finally {
    server.close();
    await browser.close();
  }
}
if (require.main === module) run().catch(e=>{console.error(e);process.exitCode=1;});
