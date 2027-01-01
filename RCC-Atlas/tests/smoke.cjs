'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');

async function checkLayout(page) {
  const {overflow, clipped} = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    clipped: [...document.querySelectorAll('select, input, canvas, svg[role=img]')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width && (rect.left < -1 || rect.right > innerWidth + 1);
    }).map(el => el.id || el.tagName)
  }));
  const where = page.viewportSize().width + ' px ' + page.url();
  assert.ok(overflow <= 1, 'Horizontal overflow of ' + overflow + ' px at ' + where);
  assert.deepEqual(clipped, [], 'Clipped elements at ' + where);
}

// The catalog test calls this short path on an already open atlas.
async function smoke(page) {
  await page.locator('[data-marker="b-vein"]').press('Enter');
  assert.match(await page.locator('#site-result').innerText(), /inferior vena cava/);
  await page.keyboard.press('/');
  const search = page.locator('#find-q');
  await page.locator('#find-q:focus').waitFor();
  await search.fill('b-vhl-y98h');
  await search.press('Enter');
  await page.locator('#variant[data-record="b-vhl-y98h"]').waitFor();
  await page.locator('#variants-select').selectOption('b-vhl-y98n');
  assert.equal(await page.locator('#variant h2').innerText(), 'VHL p.Tyr98Asn');
  await page.locator('#variant a[href="#pathways/b-path-oxygen"]').click();
  assert.match(await page.locator('.path-strip').innerText(), /pVHL recognition/);
  await page.locator('#pathway a[href="#labs/oxygen"]').click();
  await page.locator('#lr-bit1-0').click();
  const pairing = page.locator('.lr-output b');
  assert.deepEqual(await pairing.allTextContents(), ['Pairing possible', 'Pairing possible']);
  await page.locator('#lr-bit2-1').press('Enter');
  assert.deepEqual(await pairing.allTextContents(), ['Pairing possible', 'Pairing suppressed']);
  assert.match(await page.locator('.lr-events').innerText(), /stabilized/);
  await checkLayout(page);
}

async function checkNavigation(page, mobile) {
  await page.keyboard.press('Tab');
  await page.locator('.skip:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.locator('#view:focus').waitFor();
  const figure = page.locator('#plate-canvas svg[role=img]');
  assert.match(await figure.getAttribute('aria-label'), /kidney with three sample sites/);
  await page.locator('[data-layer="nephron"]').click();
  assert.match(await figure.getAttribute('aria-label'), /glomerular capsule/);
  const marker = page.locator('[data-marker="b-proximal"]');
  if (mobile) await marker.tap();
  else await marker.press('Enter');
  assert.equal(await marker.getAttribute('aria-pressed'), 'true');
  await checkLayout(page);
  const citation = page.locator('#site-result [data-cite="b-nephron"]');
  await citation.press('Enter');
  const source = page.locator('#overlay .source-record');
  assert.match(await source.innerText(), /Microscopic Anatomy of the Kidney/);
  assert.match(await source.innerText(), /§25\.4/);
  assert.match(await source.locator('a').getAttribute('href'), /^https:\/\/openstax\.org\//);
  await checkLayout(page);
  await page.keyboard.press('Escape');
  await page.locator('#site-result [data-cite="b-nephron"]:focus').waitFor();
  await citation.press('Enter');
  await page.locator('#overlay a[href="#sources/b-nephron"]').click();
  await page.locator('#record a[href="#sites/b-proximal"]').click();
  assert.match(await page.locator('.site-notes').innerText(), /reabsorption/);
  assert.equal(await marker.getAttribute('aria-pressed'), 'true');
  await page.locator('.brand').click();
  await page.locator('.atlas-front.start').waitFor();
}

async function checkStructures(page) {
  await page.locator('#lab-select').selectOption('structures');
  await page.locator('#lr-pdb-1LM8').click();
  const position = page.locator('#lr-position');
  const distance = page.locator('.lr-molecule .lr-box h2');
  await position.selectOption('54');
  assert.match(await distance.innerText(), /Met54 · No coordinates/);
  await page.locator('#lr-pdb-7W80').click();
  await position.selectOption('323');
  const pair = await distance.innerText();
  assert.match(pair, /Gly323 · 3\.505 Å/);
  const canvas = page.locator('#lr-3d');
  const before = await canvas.evaluate(c => c.toDataURL());
  await canvas.press('ArrowRight');
  assert.ok(await canvas.evaluate(c => c.toDataURL()) !== before, 'Rotation left the molecular view unchanged');
  assert.equal(await distance.innerText(), pair);
  await checkLayout(page);
}

async function checkSampling(page, mobile) {
  await page.locator('#lab-select').selectOption('sampling');
  const b = page.locator('button[data-core="B"]');
  if (mobile) await b.tap();
  else await b.click();
  await page.locator('button[data-core="C"]').press('Enter');
  assert.deepEqual(await page.locator('.lr-numbers b').allTextContents(), ['1', '3', '1']);
  const calls = name => page.getByRole('table', {name}).getByRole('row', {name: /PBRM1/}).locator('.lr-sr');
  const measured = calls('Test results from selected cores');
  const expected = ['Assessed absent', 'Detected', 'Unknown, test failed'];
  assert.deepEqual(await measured.allTextContents(), expected);
  await page.locator('#lr-view-tree').press('Enter');
  await page.locator('.lr-tree svg').waitFor();
  assert.deepEqual(await calls('Simulated truth in all three regions').allTextContents(),
    ['Absent in simulation', 'Present in simulation', 'Present in simulation']);
  assert.deepEqual(await measured.allTextContents(), expected);
  const configured = JSON.parse(fs.readFileSync(path.join(root, 'data', 'teaching.json'))).sampling;
  await page.locator('#lr-view-matrix').click();
  for (const selected of ['AB','A','AC','C','BC','B','ABC','']) {
    for (const name of 'ABC') {
      const core = page.locator('#lr-core-' + name);
      if ((await core.getAttribute('aria-pressed') === 'true') !== selected.includes(name)) await core.click();
    }
    assert.deepEqual(await measured.allTextContents(), [...selected].map(k => expected['ABC'.indexOf(k)]));
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#lr-export-calls').click()]);
    const csv = fs.readFileSync(await download.path(), 'utf8').trim().split(/\r?\n/);
    assert.equal(csv.shift(), 'example,region,feature,event,call,status');
    assert.deepEqual(csv, configured.map(r => ['Fictional RCC',r.region,r.feature,r.event,
      selected.includes(r.region) ? r.call ?? '' : '',selected.includes(r.region) ? r.status : 'Untested'].join(',')));
    await download.delete();
  }
  await page.locator('#lr-restart-1').click();
  assert.deepEqual(await measured.allTextContents(), ['Assessed absent']);
  await checkLayout(page);
}

async function checkDiagnostics(page) {
  await page.locator('#lab-select').selectOption('diagnostics');
  await page.locator('#lr-file').selectOption('b-specimen-tfe3');
  const interpretation = page.locator('.lr-observation');
  assert.match(await interpretation.innerText(), /Failed RNA testing supplies no negative evidence/);
  await page.locator('#lr-level-2').press('Enter');
  assert.match(await page.locator('.lr-notes').innerText(), /Morphology/i);
  assert.doesNotMatch(await page.locator('.lr-notes').innerText(), /family history/i);
  await page.locator('#lr-level-4').press('Enter');
  assert.match(await interpretation.innerText(), /unresolved rearrangement status/);
  await checkLayout(page);
}

async function checkCohorts(page) {
  await page.locator('#lab-select').selectOption('cohorts');
  await page.locator('#lr-selection').waitFor();
  const result = page.locator('.lr-box h2');
  assert.match(await result.innerText(), /255 of 463.*VHL/);
  await page.locator('#lr-selection').selectOption('joint');
  assert.match(await result.innerText(), /254 of 457.*VHL.*55\.6%/);
  assert.deepEqual(await page.locator('.lr-numbers b').allTextContents(), ['254', '203', '31']);
  await checkLayout(page);
  await page.locator('#lr-cohort').selectOption('g-metastasis');
  await page.locator('#lr-observation').selectOption('g-ob-matched-people');
  assert.match(await result.innerText(), /38 people/);
  assert.equal(await page.locator('.lr-box .lr-bar').count(), 0);
}

async function checkExpression(page) {
  await page.locator('#lab-select').selectOption('expression');
  await page.locator('#lr-program').selectOption('g-set-hif-signaling');
  await page.locator('#lr-symbol').fill('vegfa');
  await page.locator('#lr-symbol').press('Enter');
  assert.equal(await page.locator('#lr-symbol-pick').inputValue(), 'VEGFA');
  assert.deepEqual(await page.locator('.lr-values tbody tr:first-child td').allTextContents(), ['0.5', '0.34']);
  await checkLayout(page);
  await page.locator('#lr-mode-mixture').click();
  await page.locator('#lr-tumor').press('End');
  assert.deepEqual(await page.locator('.lr-range output').allTextContents(), ['100%', '0%', '0%']);
  assert.equal(await page.locator('#e-mix-immune-rna b').innerText(), '5.00');
  assert.equal(await page.locator('#e-mix-flat-rna b').innerText(), '30.00');
  // A shortened shared link must still leave a nonnegative remainder.
  await page.goto(new URL('#labs/expression/mixture/95', page.url()).href);
  await page.locator('#lr-tumor[value="95"]').waitFor();
  assert.deepEqual(await page.locator('.lr-range output').allTextContents(), ['95%', '5%', '0%']);
  await checkLayout(page);
}

async function checkCourse(page) {
  await page.locator('#lab-select').selectOption('course');
  await page.locator('#lr-visit-3').click();
  assert.match(await page.locator('.lr-facts').innerText(), /Visit missed/);
  const lines = page.locator('.lr-chart line:not([stroke-dasharray])');
  const before = await lines.count();
  await page.locator('#lr-forward-1').press('Enter');
  assert.match(await page.locator('.lr-chart svg').first().getAttribute('aria-label'), /Month 8 · Missed\. Month 12/);
  assert.equal(await lines.count(), before, 'A line bridges a missed visit');
  await page.locator('#lr-forward-1').press('Enter');
  const focus = await page.locator('#lr-visit-5:focus').boundingBox();
  assert.ok(focus && focus.y >= 0 && focus.y + focus.height <= page.viewportSize().height,
    'Keyboard focus moved outside the viewport at the last visit');
  assert.ok(await lines.count() > before, 'Consecutive measurements should be joined');
  await checkLayout(page);
}

async function checkRiskAndCase(page) {
  await page.locator('#lab-select').selectOption('risk');
  await page.locator('#lr-extent').selectOption('e-extent-below');
  assert.deepEqual(await page.locator('.lr-tnm b').allTextContents(), ['T3b', 'N0', 'M0']);
  assert.equal(await page.locator('.lr-box h2').innerText(), 'Stage III');
  const model = page.locator('.lr-compare h2');
  assert.match(await model.innerText(), /Leibovich/);
  await page.locator('#lr-setting').selectOption('e-context-pap');
  assert.equal(await model.innerText(), 'VENUSS');
  await page.locator('#lr-spread-M1').click();
  assert.equal(await page.locator('.lr-box h2').innerText(), 'Stage IV');
  assert.equal(await model.innerText(), 'IMDC');
  await page.locator('#lr-setting').selectOption('e-context-ned');
  assert.match(await model.innerText(), /None of these three/);
  await checkLayout(page);

  await page.locator('#lab a[href="#cases/e-m1"]').click();
  const stage = page.locator('#case-stage');
  assert.match(await stage.innerText(), /Nephrectomy/);
  for (const next of [/Month 18/, /Restaging/, /Compare protocols/]) {
    await stage.locator('[data-next]').press('Enter');
    assert.match(await stage.locator('h2').innerText(), next);
    assert.ok(await stage.locator('.interpretation p').first().isVisible());
  }
  await page.reload();
  assert.match(await stage.innerText(), /one-year window in KEYNOTE-564.*two-year window in LITESPARK-022/);
  await checkLayout(page);
  await stage.locator('a[href="#trials/c-kn564"]').click();
  await page.locator('#record[data-record="c-kn564"] a[href="#labs/trials/c-kn564"]').click();
}

async function checkTrials(page) {
  const comparison = page.locator('#lr-prompt');
  assert.equal(await comparison.inputValue(), 'e-read-post');
  assert.equal(await page.locator('#lr-trial0').inputValue(), 'c-kn564');
  assert.equal(await page.locator('#lr-trial1').inputValue(), 'c-ls022');
  await comparison.selectOption('e-read-context');
  assert.equal(await page.locator('#lr-trial0').inputValue(), 'c-ls011-final');
  assert.equal(await page.locator('#lr-trial1').inputValue(), 'c-ls012');
  const explanation = page.locator('.lr-comparison p');
  assert.match(await explanation.innerText(), /negative result can coexist with a later-line progression benefit/);

  await comparison.selectOption('e-read-base');
  await page.locator('#lr-swap-1').click();
  await page.reload();
  assert.match(await explanation.innerText(), /82 of 373 for belzutifan and 13 of 364 for everolimus/);
  const results = page.locator('.lr-pair-row').filter({hasText: 'Result or protocol status'}).locator('p');
  assert.match(await results.first().innerText(), /13 of 364.*everolimus/);
  assert.match(await results.last().innerText(), /82 of 373.*belzutifan/);
  await checkLayout(page);

  await page.locator('#lab a[href="#trials/c-ls005-control"]').click();
  const response = page.locator('#record .response-count');
  assert.match(await response.innerText(), /13\s*\/\s*364/);
  await page.locator('#trials-q').fill('no-such-regimen');
  const select = page.locator('#trials-select');
  assert.ok(await select.isDisabled());
  await page.locator('#trials-filters [data-clear]').click();
  await select.selectOption('c-ncc-final-chr');
  assert.match(await response.innerText(), /0\s*\/\s*7/);
  await select.selectOption('c-stellar304-pfs');
  await page.locator('.study-result.planned').waitFor();
  assert.equal(await response.count(), 0, 'A planned endpoint cannot have a response count');
  await checkLayout(page);
}

async function checkReading(page) {
  await page.locator('#record a[href="#chapter/30"]').click();
  await page.locator('#chapter-select').selectOption('21');
  await page.locator('a[href="#chapter/21/1"]').first().waitFor({state: 'attached'});
  const outline = page.locator('.mobile-outline summary');
  if (await outline.isVisible()) await outline.click();
  await page.locator('a[href="#chapter/21/1"]:visible').click();
  await page.locator('[data-section="1"]:focus').waitFor();
  assert.match(await page.locator('article').innerText(), /Distant spread requires separate evidence/);
  await page.locator('article [data-cite="c-eau-stage"]').first().waitFor();
  assert.equal(await page.locator('article [data-choice]').count(), 0);
  await checkLayout(page);
}

async function checkDownloads(page) {
  await page.locator('#menu').click();
  await page.locator('#overlay a[href="#downloads"]').click();
  const links = page.locator('.files a[download]');
  await links.first().waitFor();
  await checkLayout(page);
  const disk = new Map();
  for (const dir of ['data', 'pdf']) {
    const folder = path.join(root, 'output', dir);
    for (const name of fs.readdirSync(folder)) {
      if (/\.(csv|pdf|zip)$/.test(name)) disk.set(name, path.join(folder, name));
    }
  }
  // Compare every rendered link without hitting Chrome's burst download limit.
  const files = await links.evaluateAll(nodes => nodes.map(a => [a.download, a.getAttribute('href')]));
  assert.deepEqual(files.map(([name]) => name).sort(), [...disk.keys()].sort());
  for (const [name, uri] of files) {
    const comma = uri.indexOf(',');
    assert.match(uri.slice(0, comma), /^data:[^,]+;base64$/, name);
    assert.ok(uri.slice(comma + 1) === fs.readFileSync(disk.get(name), 'base64'), 'Embedded file differs ' + name);
  }
  for (const name of ['RCC-reference-guide.pdf', 'RCC-evidence.zip', 'trials.csv']) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('a[download="' + name + '"]').click()
    ]);
    assert.equal(download.suggestedFilename(), name);
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(disk.get(name))), 'Download differs ' + name);
  }
  return files.length;
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rcc-reader-'));
  try {
    const file = path.join(dir, 'index.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    const url = pathToFileURL(file).href;
    for (const width of [320, 1280]) {
      const mobile = width < 768;
      const page = await browser.newPage({
        viewport: {width, height: 840}, isMobile: mobile, hasTouch: mobile, offline: true, acceptDownloads: true
      });
      const errors = [];
      page.setDefaultTimeout(7000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', request => errors.push(request.url().slice(0, 140)));
      page.on('request', request => {
        const target = request.url();
        if (!target.startsWith('data:') && target.split('#')[0] !== url) errors.push(target.slice(0, 140));
      });
      await page.goto(url);
      await checkNavigation(page, mobile);
      await smoke(page);
      await checkStructures(page);
      await checkSampling(page, mobile);
      await checkDiagnostics(page);
      await checkCohorts(page);
      await checkExpression(page);
      await checkCourse(page);
      await checkRiskAndCase(page);
      await checkTrials(page);
      await checkReading(page);
      const files = await checkDownloads(page);
      await page.close();
      assert.deepEqual(errors, []);
      console.log('PASS offline RCC Atlas at ' + width + ' px, all labs and ' + files + ' embedded files');
    }
  } finally {
    await browser.close();
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

module.exports = smoke;
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
