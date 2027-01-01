'use strict';

const assert = require('node:assert/strict');
const {once} = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const index = path.join(root, 'index.html');
const action = (name, key) => '[data-act="' + name + '"]' + (key === undefined ? '' : '[data-key="' + key + '"]');
const ready = (page, r) => page.locator('main[data-route="' + r + '"] h1').waitFor();
async function go(page, r) {
  await page.evaluate(route => {location.hash = route;}, r);
  await ready(page, r);
}

async function fits(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, page.url() + ' overflow ' + overflow + ' px');
}

// The same entry point is used by the repository site harness.
async function smoke(page) {
  await ready(page, 'home');
  await page.locator('.specimen img').evaluate(img => img.decode());
  await fits(page);
  await page.locator('.tracks-nav a[href="#accessibility/atac"]').click();
  await ready(page, 'accessibility/atac');
  const bars = page.locator('#atac-bars');
  assert.match(await bars.innerText(), /14\.79%/);
  const mitochondrial = page.locator('main .caption').filter({hasText: 'two alignment passes'});
  assert.match(await mitochondrial.innerText(), /38,392,399 of 259,578,195/);
  await mitochondrial.locator('[data-source="encode-mito"]').waitFor();
  await page.selectOption('#atac-metric', 'tss_enrichment');
  assert.match(await bars.innerText(), /14\.14/);
  await page.locator('main [data-source="ENCSR868FGK"]').first().click();
  await page.locator('#source[open]').waitFor();
  assert.match(await page.locator('#sourcebody').innerText(), /K562/);
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('[data-source="ENCSR868FGK"]:focus').count());
  await fits(page);
}
module.exports = smoke;

async function searchAndPractice(page) {
  await page.locator('.brand').click();
  for (const route of ['histones', 'methylation', 'structure']) {
    await ready(page, 'home');
    await page.locator('.tracks-nav a[href="#' + route + '"]').click();
    await ready(page, route);
    await page.goBack();
  }
  await ready(page, 'home');
  await page.keyboard.press('/');
  await page.locator('#lookup:focus').waitFor();
  await page.fill('#lookup', 'H3K4me3');
  await page.keyboard.press('ArrowDown');
  await page.locator('#results a:focus').waitFor();
  await page.keyboard.press('Enter');
  await ready(page, 'histones/H3K4me3');
  assert.match(await page.innerText('#site-selection'), /sequence K5/);
  await page.goBack();
  await ready(page, 'home');
  await page.goForward();
  await ready(page, 'histones/H3K4me3');
  await page.click(action('search'));
  await page.fill('#lookup', 'ENCFF333TAT');
  await page.keyboard.press('Enter');
  await page.locator('main .source-card').waitFor();
  assert.match(await page.innerText('main'), /ENCFF333TAT/);
  await go(page, 'assays');
  await page.fill('#method-query', 'Micro-C');
  await page.locator('#method-list a[href="#structure/micro-c"]').click();
  await ready(page, 'structure/micro-c');
  await page.locator('a[href="#assays/compare/micro-c"]').click();
  await page.selectOption('#right-method', 'hi-c');
  assert.deepEqual(await page.locator('#contrast h2').allTextContents(), ['Micro-C','Hi-C']);
  for (const suffix of ['', '/1', '/2', '/3']) {
    await go(page, 'cases/coordinates'+suffix);
    const body = await page.innerText('article');
    assert.match(body,/Coordinates within a reference/);
    assert.match(body,/CpG identity after remapping/);
    assert.equal(await page.locator('[data-choice],#feedback').count(),0);
  }
  await page.locator('aside a[href="#lab/X01"]').click();
  await ready(page,'lab/X01');
  assert.match(await page.innerText('.result'), /hg19 RRBS/);
}

async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
  assert.equal(await file.failure(), null);
  const bytes = fs.readFileSync(await file.path());
  await file.delete();
  return bytes;
}

async function otherViews(page) {
  await go(page, 'locus/HBG1');
  assert.match(await page.title(), /Chromatin and epigenomics · Benjamin Lewis/);
  assert.match(await page.innerText('#boundary-result'), /2 overlapping intervals/);
  assert.match(await page.innerText('#interval-details'), /Peak_9228/);
  assert.match(await page.innerText('#interval-details'), /5,249,959/);
  await page.selectOption('#coords','0');
  await page.selectOption('#calls','summits');
  assert.match(await page.innerText('#boundary-result'), /1 summit inside/);
  assert.match(await page.innerText('#interval-details'), /Peak_9228.*ENCFF333TAT/s);
  assert.match(await page.innerText('#interval-details'), /5,249,958/);
  await page.selectOption('#calls','calls');
  await page.selectOption('#coords','1');
  assert.match(await page.innerText('#interval-details'), /Peak_9228/);
  assert.match(await page.innerText('#boundary-result'), /5,248,269–5,249,857/);
  assert.equal(await page.locator('#calls option:disabled').allInnerTexts().then(v=>v.join(';')), 'Fragments · unavailable;Insertion ends · unavailable');
  await go(page, 'locus');
  assert.match(await page.innerText('#range-label'), /5,230,001–5,310,000/);
  assert.ok(await page.isDisabled('#layers input:last-child:disabled'));
  await page.selectOption('#coords','0');
  assert.match(await page.innerText('#range-label'), /\[5,230,000, 5,310,000\)/);
  assert.match(await page.innerText('#interval-details'), /5,234,265/);
  await page.selectOption('#rowpick','1');
  assert.match(await page.innerText('#interval-details'), /5,234,043/);
  await page.selectOption('#calls','union');
  assert.doesNotMatch(await page.innerText('#interval-details'), /Summit/);
  await page.selectOption('#filepick','3');
  assert.ok(await page.isDisabled('#rowpick'));
  await page.selectOption('#window','HBG1');
  assert.match(await page.innerText('#range-label'), /12 kb/);
  await page.click(action('locus-reset'));
  await page.selectOption('#calls','summits');
  await page.locator('#browser [data-interval="0-2"]').click();
  assert.match(await page.innerText('#interval-details'), /Summit · 1-based\s+5,234,646/);
  await page.selectOption('#coords','0');
  assert.match(await page.innerText('#interval-details'), /Summit · BED\s+5,234,645/);
  await page.locator('#browser [data-profile="1"]').click();
  assert.equal(await page.inputValue('#filepick'),'1');

  await go(page,'histones');
  await page.click('[data-aa="K4"]');
  assert.equal(await page.inputValue('#chemical'),'');
  await page.selectOption('#chemical','me3');
  assert.match(await page.innerText('#site-selection'), /P68431 · sequence K5/);
  const selection = (await download(page,action('save-sites'))).toString();
  assert.match(selection, /"P68431","K","5","4","me3"/);
  assert.match(selection, /CC BY 4\.0/);
  await page.click(action('clear-sites'));
  await page.selectOption('#family','H2A');
  await page.selectOption('#support','1b');
  const first = await page.innerText('#site-selection');
  await page.click(action('sites-next'));
  assert.notEqual(await page.innerText('#site-selection'), first);
  await page.fill('#site-term','zzzz');
  assert.ok(await page.isDisabled(action('save-sites')));

  await go(page,'histones/labels');
  await page.locator('.labels-grid a[href="#histones/label/me3/H3"]').click();
  assert.equal(await page.inputValue('#chemical'),'me3');
  assert.equal(await page.inputValue('#family'),'H3');
  await go(page,'histones/counts');
  assert.equal(await page.innerText('main h1'),'Variants, residues and chemical labels');
  assert.match(await page.innerText('main'),/Agreement across histone families/);
  assert.match(await page.innerText('main'),/At 16 positions/);
  await page.locator('main p a[href="#histones/P33778.K46"]').click();
  await ready(page,'histones/P33778.K46');
  assert.match(await page.innerText('#site-matches'), /AJ345[\s\S]*AJ346[\s\S]*AJ347/);
  await go(page,'histones/counts');
  await page.locator('main details summary').first().click();
  const firstLink = page.locator('main details[open] a').first();
  const [protein,site] = (await firstLink.innerText()).split(' ');
  await firstLink.click();
  assert.equal(await page.inputValue('#protein'), protein);
  assert.equal(await page.inputValue('#site-term'), site);
  await go(page,'lab/X18');
  assert.deepEqual(await page.locator('#projected .pair h3').allTextContents(),['Neighbors · 4','All pairs · 10']);
  await page.selectOption('#event-order','3');
  assert.equal(await page.locator('#projected [stroke-dasharray]').count(), 1);
  await page.click(action('reset-event'));
  assert.equal(await page.inputValue('#event-order'),'5');

  await go(page,'methylation');
  assert.match(await page.innerText('#chem-readout'), /BS reads C and oxBS reads T/);
  await page.selectOption('#base','1');
  assert.match(await page.innerText('#chem-readout'), /BS reads C and oxBS reads C/);
  await page.click('button[data-chem="4"]');
  assert.equal(await page.inputValue('#method-a'),'4');
  await go(page,'methylation/compare');
  const stats = () => page.locator('#cg-summary dd').allTextContents();
  assert.equal((await stats())[3], '1,093');
  await page.selectOption('#weight','weighted');
  assert.equal((await stats())[4], '49.53%');
  await page.selectOption('#context','both');
  assert.equal((await stats())[3], '1,024');
  await page.click(action('reset-cg'));
  for (const [n, result] of [[5,'693'], [10,'134']]) {
    await page.click(action('depth', n));
    assert.equal((await stats())[3], result);
  }
  await page.selectOption('#strand','−');
  await page.selectOption('#show-cg','missing');
  assert.match((await download(page,action('save-cg'))).toString(), /"-".*"Missing"/);
  await page.click(action('reset-cg'));
  await page.fill('#depth','0');
  assert.match(await page.innerText('#cg-summary'),/whole number/);
  assert.ok(await page.isDisabled(action('save-cg')));
  await page.selectOption('#show-cg','all');
  assert.ok(await page.isDisabled(action('save-cg')));
  await page.selectOption('#show-cg','common');
  await page.fill('#depth','99999');
  await page.press('#depth','Tab');
  assert.equal((await stats())[4], '—');
  assert.ok(await page.isDisabled(action('save-cg')));

  await page.fill('#depth','1');
  assert.equal((await stats())[3],'1,093');

  await go(page,'structure/matrix/1');
  assert.equal(await page.inputValue('#resolution'),'10000');
  assert.match(await page.innerText('#loop-check'),/137 contacts/);
  await page.selectOption('#resolution','5000');
  assert.match(await page.innerText('#loop-check'),/boundaries differ/);
  const heat = page.locator('canvas[data-map="raw"]');
  await heat.click({position:{x:40,y:63}});
  const before = await page.innerText('#matrix-values');
  await page.click(action('swap'));
  assert.equal(await page.innerText('#matrix-values'),before);
  await page.selectOption('#rowbin','0');
  await page.selectOption('#colbin','99');
  assert.equal(await page.locator('#matrix-values dd').last().textContent(),'—');
  await page.selectOption('#resolution','10000');
  assert.equal(await page.inputValue('#colbin'),'49');
  await page.click(action('jump',1));
  assert.equal(await page.getAttribute(action('jump',1),'aria-pressed'), 'true');
  assert.match((await download(page,action('map-save'))).toString(), /"ENCFF080DPJ","chr11","10000"/);
  await page.click(action('reset-map'));
  assert.equal(await page.inputValue('#resolution'),'5000');
}

async function checkReader(page) {
  await go(page, 'downloads');
  for (const [key, name] of Object.entries({pdf:'pdf/Chromatin-reference-guide.pdf',evidence:'data/Chromatin-evidence.zip',examples:'data/Chromatin-examples.zip'})) {
    assert.ok((await download(page,action('download',key))).equals(fs.readFileSync(path.join(root,'output',name))), name);
  }
  await go(page,'lesson/A06');
  assert.match(await page.innerText('main'),/36 peak rows but only 22 distinct spans/);
  await page.locator('aside details summary').first().press('Enter');
  assert.equal(await page.locator('aside details[open]').count(),1);
  await page.emulateMedia({media:'print'});
  assert.ok(await page.locator('header').isHidden());
  const pdf = await page.pdf({format:'Letter'});
  assert.equal(pdf.subarray(0,5).toString(), '%PDF-');
  await page.emulateMedia({media:'screen'});
  await page.waitForFunction(() => !document.querySelector('[data-print-opened]'));
  assert.equal(await page.locator('aside details[open]').count(),1);
}

// Follow every generated deep link, including the route alternatives in selectors.
async function crawl(page) {
  const result = await page.evaluate(() => {
    const d = JSON.parse(document.getElementById('evidence').textContent);
    const targets = new Set(['home','glossary','methods','sources','downloads',
      ...d.formats.map(x=>'files/'+x.id),...d.locus.genes.map(x=>'locus/'+x.name),
      ...d.histones.primers.map(x=>'histones/'+encodeURIComponent(x.name)),
      ...d.guide.chooser.map((_,i)=>'choose/'+i)
    ]);
    const invalid = [];
    for (const route of targets) {
      history.replaceState(null,'','#'+route);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      const main = document.querySelector('main');
      const ids = [...document.querySelectorAll('[id]')].map(x=>x.id);
      if (main.dataset.route !== location.hash.slice(1) || main.querySelectorAll('h1').length !== 1 ||
          /This view could not be found|\bundefined\b|\bNaN\b/.test(main.innerText) ||
          main.querySelector('[data-choice]') || /Check your reasoning|Guided cases?|Practice decisions/.test(main.innerText) ||
          new Set(ids).size !== ids.length || document.documentElement.scrollWidth > innerWidth + 1) invalid.push(route);
      for (const a of document.querySelectorAll('a[href^="#"]')) {
        const target = a.hash.slice(1);
        if (target && target !== 'main') targets.add(target);
      }
    }
    for (const [base,rows] of [['lesson/',d.lessons],['lab/',d.exercises],['assays/',d.assays],['structure/',d.structure],
      ['cases/',d.cases],['source-',d.sources]]) {
      for (const row of rows) {
        const key = base + (base === 'source-' ? row.number : row.slug || row.id);
        if (!targets.has(key)) invalid.push('unreachable '+key);
      }
    }
    return {size:targets.size,invalid};
  });
  assert.deepEqual(result.invalid, []);
  console.log('PASS ' + result.size + ' reader routes at ' + page.viewportSize().width + ' px');
}

async function run() {
  const cached = path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const server = http.createServer((req,res)=>{
    if (req.url === '/favicon.ico') return res.writeHead(204).end();
    if (req.url !== '/reviews/Chromatin-Atlas/') return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(index));
  });
  try {
    server.listen(0,'127.0.0.1');
    await once(server, 'listening');
    const local = 'http://127.0.0.1:' + server.address().port + '/reviews/Chromatin-Atlas/';
    const offline = pathToFileURL(index).href;
    const errors = [];
    for (const width of [1280,320,390,768,683]) {
      const mobile = [320,390,768].includes(width);
      const zoom = width === 683;
      const page = await browser.newPage({viewport:{width,height:zoom?422:890}, offline:!mobile,hasTouch:mobile,
        isMobile:mobile,deviceScaleFactor:zoom?2:1,acceptDownloads:true});
      page.setDefaultTimeout(6000);
      page.on('pageerror', error=>errors.push(error.message));
      page.on('console', message=>{if (message.type()==='error') errors.push(message.text().slice(0,160));});
      await page.route('**/*', r=>{
        const url=r.request().url().split('#')[0];
        if (url===offline || url===local || url===new URL('/favicon.ico',local).href) return r.continue();
        errors.push(url.slice(0,100));
        return r.abort();
      });
      await page.goto((mobile?local:offline)+'#lab/X11');
      await ready(page,'lab/X11');
      await page.locator('.brand').click();
      await smoke(page);
      if (width === 1280) {
        await searchAndPractice(page);
        await otherViews(page);
        await checkReader(page);
        console.log('PASS controls, search, keyboard, history, exports, downloads and print');
      }
      if (mobile && await page.locator(action('menu')).isVisible()) {
        await page.locator(action('menu')).tap();
        await page.locator('#primary a[href="#practice"]').tap();
        await ready(page,'practice');
        assert.equal(await page.getAttribute(action('menu'),'aria-expanded'),'false');
        await page.locator('a[href="#cases/coordinates"]').tap();
        await ready(page, 'cases/coordinates');
        assert.match(await page.innerText('article'), /CpG identity after remapping/);
      }
      for (const route of ['home','locus','accessibility/atac','histones','methylation','methylation/compare','structure',
        'structure/matrix','lesson/A02','lab/X20','practice','downloads','assays/compare','sources']) {
        await go(page,route);
        await fits(page);
      }
      await go(page,'histones/labels');
      const clipped = await page.locator('.labels-grid').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert.ok(clipped<=1,'Family counts extend off screen by '+clipped+' px');
      await go(page,'structure/matrix');
      if (await page.locator('.map-switch').isVisible()) {
        await page.click(action('map-type','oe'));
        assert.ok(await page.isVisible('canvas[data-map="oe"]'));
        assert.equal(await page.locator('.matrixset canvas:visible').count(),1);
      }
      if ([320,1280].includes(width)) await crawl(page);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS ' + width + ' px · ' + (mobile?'loopback HTTP, touch':'offline file'));
    }
  } finally {
    server.close();
    await browser.close();
  }
}
if (require.main===module) run().catch(e=>{console.error(e);process.exitCode=1;});
