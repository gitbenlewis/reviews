'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');

async function checkLayout(page) {
  const clipped = await page.evaluate(() => {
    const problems = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('page');
    for (const el of document.querySelectorAll('select, input, canvas, svg[role=img]')) {
      const rect = el.getBoundingClientRect();
      if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) problems.push(el.id || el.tagName);
    }
    return problems;
  });
  assert.deepEqual(clipped, [], 'Horizontal overflow at ' + page.viewportSize().width + ' px ' + page.url());
}

// The catalog opens the home page and calls just this path.
async function smoke(page) {
  const pair = page.locator('.opening-title .outcome-pair section');
  assert.match(await pair.first().innerText(), /ATOMIC[\s\S]*86\.3% vs 76\.2%[\s\S]*randomization/);
  assert.match(await pair.last().innerText(), /AZUR-1[\s\S]*54 of 116[\s\S]*12 months/);
  const tissue = page.locator('.specimen-comparison');
  assert.match(await tissue.innerText(), /75 of 111[\s\S]*49 rectal[\s\S]*37 had sustained/);
  await page.locator('[data-marker="b-rectum"]').press('Enter');
  assert.match(await page.locator('#opening-copy h2').innerText(), /Rectal tumor in place/);
  await page.locator('[data-opening="endpoint"]').press('Enter');
  assert.match(await page.locator('[data-timing="rectum"].active').innerText(), /12 months/);
  await page.locator('#opening-copy a[href="#labs/response"]').click();
  const result = page.locator('#lr-work .lr-facts');
  assert.match(await result.innerText(), /54 \/ 116 = 46\.6%[\s\S]*37\.2% to 56\.0%/);
  assert.match(await page.locator('#lr-work').innerText(), /27% as its lower limit/);
  await page.locator('#lr-assessor-e-response-inv').press('Enter');
  assert.match(await result.innerText(), /98 \/ 144 = 68\.1%[\s\S]*59\.8% to 75\.6%/);
  await checkLayout(page);
}

async function checkReading(page, mobile) {
  await page.keyboard.press('Tab');
  await page.locator('.skip:focus').press('Enter');
  await page.locator('#view:focus').waitFor();
  const source = page.locator('#plate-caption [data-cite="b-anatomy"]');
  await source.press('Enter');
  assert.match(await page.locator('#overlay .source-record h2').innerText(), /Colorectal Anatomy/);
  assert.match(await page.locator('#overlay .source-record a').getAttribute('href'), /^https:\/\/training\.seer\.cancer\.gov\//);
  await page.keyboard.press('Escape');
  await page.locator('#plate-caption [data-cite]:focus').waitFor();
  await page.locator('[data-opening="stains"]').click();
  assert.match(await page.locator('#opening-copy').innerText(), /MLH1 and PMS2.*control cells/i);
  await page.locator('.organ-plate a[href="#sites"]').click();
  await page.locator('[data-layer="wall"]').click();
  const marker = page.locator('[data-marker="b-submucosa"]');
  if (mobile) await marker.tap();
  else await marker.press('Enter');
  assert.equal(await page.locator('#site-result h2').innerText(), 'Submucosa');
  await checkLayout(page);

  await page.locator('#site-result a[href="#chapter/1"]').click();
  await page.locator('#chapter-select').selectOption('13');
  await page.locator('a[href="#chapter/13/1"]').first().waitFor({state: 'attached'});
  const outline = page.locator('.mobile-outline summary');
  if (await outline.isVisible()) await outline.click();
  await page.locator('a[href="#chapter/13/1"]:visible').click();
  await page.locator('[data-section="1"]:focus').waitFor();
  assert.match(await page.locator('article').innerText(), /treatment timing, internal controls/);
  await page.locator('article [data-cite="b-cap-bmk"]').first().waitFor();
  assert.equal(await page.locator('article [data-choice]').count(), 0);
  await checkLayout(page);
  await page.locator('.brand').click();
  await page.locator('.opening-stage').waitFor();
}

async function checkTrials(page) {
  await page.locator('#lr-month-12').click();
  assert.equal(new URL(page.url()).hash, '#labs/response/e-response-inv/12');
  await page.reload();
  await page.locator('#lr-month-12[aria-pressed=true]').waitFor();
  assert.match(await page.locator('#lr-work .lr-plate').innerText(), /98 of 144/);
  await page.locator('#lab a[href="#labs/trials/c-atomic/c-azur-icr"]').click();
  const prompt = page.locator('#lr-prompt');
  assert.equal(await prompt.inputValue(), 'e-read-1');
  await prompt.selectOption('e-read-2');
  const warning = page.locator('#lr-work .lr-observation h3');
  assert.match(await warning.innerText(), /Shared registration.*NCT05723562/);
  await page.locator('#lr-swap-1').click();
  await page.reload();
  assert.equal(await page.locator('#lr-trial0').inputValue(), 'c-azur-inv');
  assert.match(await page.locator('.lr-comparison p').innerText(), /patient-level agreement/);
  await page.locator('#lr-trial0').selectOption('c-rechallenge-pool');
  await page.locator('#lr-trial1').selectOption('c-chronos');
  assert.match(await warning.innerText(), /Shared registration.*NCT03227926/);
  await checkLayout(page);

  await page.locator('#lab a[href="#trials/c-chronos"]').click();
  await page.locator('#record a[href="#labs/trials/c-chronos/c-rechallenge-pool"]').waitFor();
  const select = page.locator('#trials-select');
  await select.selectOption('c-azur2');
  assert.match(await page.locator('#record .study-result.planned').innerText(), /No results posted/);
  assert.equal(await page.locator('#record .response-count').count(), 0);
  for (const [id, drug] of [['c-mountaineer', 'trastuzumab'], ['c-destiny1', 'trastuzumab-deruxtecan']]) {
    await select.selectOption(id);
    const links = page.locator('#record a[href^="#drugs/c-drug-trastuzumab"]');
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.hash)), ['#drugs/c-drug-' + drug]);
  }
  await select.selectOption('c-destiny1-b');
  assert.match(await page.locator('.response-count').innerText(), /0\s*\/\s*15/);
  await page.locator('#trials-q').fill('no-such-regimen');
  assert.ok(await select.isDisabled());
  await page.locator('#trials-filters [data-clear]').click();
  assert.ok(await select.isEnabled());
  await checkLayout(page);
}

async function checkMolecules(page) {
  await page.locator('#find').press('/');
  const search = page.locator('#find-q:focus');
  await search.fill('b-egfr-s492r');
  await search.press('Enter');
  assert.equal(await page.locator('#variant h2').innerText(), 'EGFR p.Ser492Arg');
  await page.locator('#variant a[href="#pathways/b-path-egfr"]').click();
  await page.locator('#pathway a[href="#labs/structures/5SX5/468"]').click();
  const detail = page.locator('.lr-molecule .lr-box');
  assert.match(await detail.innerText(), /Arg468 · 2\.807 Å[\s\S]*precursor position 492/);
  const canvas = page.locator('#lr-3d');
  const before = await canvas.evaluate(c => c.toDataURL());
  const angle = page.locator('#lr-angle');
  await canvas.press('ArrowRight');
  const rotated = await angle.innerText();
  assert.ok(await canvas.evaluate(c => c.toDataURL()) !== before, 'Rotation left the canvas unchanged');
  await page.reload();
  assert.equal(await page.locator('#lr-position').inputValue(), '468');
  assert.equal(await angle.innerText(), rotated);
  await page.locator('#lr-pdb').selectOption('1TH1');
  assert.equal(await page.locator('#lr-position').inputValue(), '435');
  assert.match(await detail.innerText(), /Lys435 · 2\.839 Å/);
  await checkLayout(page);

  await page.locator('#lab-select').selectOption('signaling');
  await page.locator('#lr-path-MAPK').click();
  await page.locator('#lr-state').selectOption('m-braf-one');
  const output = page.locator('.cr-path li:last-child b');
  assert.equal(await output.innerText(), 'ERK can recover');
  await page.locator('#lr-context').selectOption('KRAS G12C');
  assert.equal(await page.locator('#lr-state').inputValue(), 'm-g12c-one');
  await page.locator('#lr-state').selectOption('m-g12c-both');
  assert.equal(await output.innerText(), 'Rebound reduced');
  await checkLayout(page);
}

async function checkDiagnosis(page) {
  const lab = page.locator('#lab-select');
  await lab.selectOption('diagnostics');
  await page.locator('#lr-file').selectOption('b-specimen-controls');
  const interpretation = page.locator('#lr-work .lr-observation');
  assert.match(await interpretation.innerText(), /MLH1 and PMS2 results are indeterminate/);
  await page.locator('#lr-level-1').press('Enter');
  assert.doesNotMatch(await page.locator('#lr-work .lr-facts').innerText(), /adjacent lymphocytes/);
  await page.locator('#lr-level-2').press('Enter');
  assert.match(await page.locator('#lr-work .lr-facts').innerText(), /adjacent lymphocytes/);
  await page.locator('#lr-level-3').press('Enter');
  assert.match(await interpretation.innerText(), /separate control/);
  await checkLayout(page);

  await lab.selectOption('screening');
  const ppv = page.locator('#lr-work .lr-plate h2');
  assert.match(await ppv.innerText(), /^7\.4%/);
  await page.locator('#lr-cancers').selectOption('1000');
  assert.match(await ppv.innerText(), /45\.7%/);
  assert.deepEqual(await page.locator('.lr-matrix tbody td').allTextContents(), ['800', '950', '200', '18,050']);
  await checkLayout(page);
}

async function checkCohorts(page) {
  await page.locator('#lab-select').selectOption('cohorts');
  const study = page.locator('#lr-study');
  await study.selectOption('g-tcga-coad');
  await page.locator('#lr-left').selectOption('rna');
  await page.locator('#lr-right').selectOption('maf');
  assert.match(await page.locator('.lr-box h2').innerText(), /427 of 461/);
  await study.selectOption('g-msk');
  await page.locator('#lr-gene').selectOption('TCF7L2');
  const selected = page.locator('.lr-box p b');
  assert.equal(await selected.innerText(), '124 of 920 specimens');
  await page.locator('#lr-unit-people').click();
  await page.reload();
  assert.equal(await selected.innerText(), '122 of 900 people');
  await study.selectOption('g-htan');
  assert.match(await page.locator('#lr-work').innerText(), /25 matched people[\s\S]*-0\.42\b/);
  await page.locator('#lr-marker').selectOption('MUC2');
  assert.match(await page.locator('.lr-matrix').innerText(), /Unavailable/);
  assert.match(await page.locator('#lr-work').innerText(), /No paired estimate/);
  await checkLayout(page);

  await page.locator('#lab-select').selectOption('mixture');
  const matrix = page.locator('.cr-marker').filter({hasText: 'Matrix marker'}).locator('span');
  assert.equal(await matrix.innerText(), '23.85');
  await page.locator('#lr-share0').press('End');
  assert.deepEqual(await page.locator('.lr-range output').allTextContents(), ['100%', '0%', '0%']);
  await page.goto(new URL('#labs/mixture/30/55', page.url()).href);
  await matrix.filter({hasText: '50.25'}).waitFor();
  assert.deepEqual(await page.locator('.lr-range output').allTextContents(), ['30%', '55%', '15%']);
  await checkLayout(page);
}

async function checkCases(page) {
  await page.locator('#lab-select').selectOption('pelvis');
  const result = page.locator('#lr-work section h2');
  assert.equal(await page.locator('#lr-feature').inputValue(), 'e-pelvis-direct');
  assert.equal(await page.locator('#lr-mm').inputValue(), '1');
  assert.equal(await result.innerText(), 'MRF involved');
  await page.locator('#lr-feature').selectOption('e-pelvis-smooth');
  assert.equal(await page.locator('#lr-mm').inputValue(), '1');
  assert.match(await result.innerText(), /MRF clear/);
  await page.locator('#lr-feature').selectOption('e-pelvis-direct');
  await page.locator('#lr-mm').selectOption('1.5');
  assert.match(await result.innerText(), /MRF clear/);
  await checkLayout(page);

  await page.locator('#lab a[href="#cases/e-rectum"]').click();
  await page.locator('#case-select').selectOption('e-blood');
  const stage = page.locator('#case-stage');
  await stage.locator('h2').filter({hasText: 'Week 4'}).waitFor();
  for (const label of ['Week 12', 'Week 28']) {
    await stage.locator('[data-next]').press('Enter');
    assert.equal(await stage.locator('h2').innerText(), label);
    assert.ok(await stage.locator('.interpretation p').first().isVisible());
  }
  await page.reload();
  assert.match(await stage.innerText(), /sixteen weeks/);
  await checkLayout(page);
  await stage.locator('a[href="#labs/blood"]').click();
  await page.locator('#lr-series-quiet').click();
  await page.locator('#lr-advance-1').press('Enter');
  assert.match(await page.locator('.lr-facts').innerText(), /No draw/);
  await page.locator('#lr-series-landmark').click();
  const groups = page.locator('#lr-work');
  assert.match(await groups.innerText(), /10 of 12/);
  await page.locator('#lr-landmark-12').click();
  assert.match(await groups.innerText(), /8 of 12/);
  const fact = label => groups.locator('.lr-facts div').filter({hasText: label}).locator('dd').allTextContents();
  assert.deepEqual(await fact('Recurrence by the landmark'), ['A, J']);
  assert.deepEqual(await fact('Observation ended earlier'), ['I']);
  assert.deepEqual(await fact('Missing draw'), ['H']);
  assert.deepEqual(await fact('Incomplete follow-up'), ['K', 'None']);
  await checkLayout(page);
}

async function checkDownloads(page) {
  await page.locator('#menu').click();
  await page.locator('#overlay a[href="#downloads"]').click();
  const links = page.locator('.files a[download]');
  await links.first().waitFor();
  await checkLayout(page);
  const files = new Map();
  for (const dir of ['data', 'pdf']) {
    const folder = path.join(root, 'output', dir);
    for (const name of fs.readdirSync(folder)) {
      if (/\.(csv|zip|pdf)$/.test(name)) files.set(name, path.join(folder, name));
    }
  }
  const names = await links.evaluateAll(nodes => nodes.map(a => a.download));
  assert.deepEqual(names.sort(), [...files.keys()].sort());
  const link = name => page.locator('a[download="' + name + '"]');
  for (const [name, file] of files) {
    const uri = await link(name).getAttribute('href');
    const comma = uri.indexOf(',');
    assert.match(uri.slice(0, comma), /^data:[^,]+;base64$/, name);
    assert.ok(uri.slice(comma + 1) === fs.readFileSync(file, 'base64'), 'Embedded file differs ' + name);
  }
  // Exercise Chrome’s actual download path without triggering its burst limit.
  for (const name of ['CRC-reference-guide.pdf', 'CRC-evidence.zip', 'CRC-examples.zip', 'trials.csv']) {
    const [download] = await Promise.all([page.waitForEvent('download'), link(name).click()]);
    assert.equal(download.suggestedFilename(), name);
    const saved = fs.readFileSync(await download.path());
    assert.ok(saved.equals(fs.readFileSync(files.get(name))), 'Downloaded bytes differ ' + name);
  }
  return files.size;
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crc-reader-'));
  try {
    const file = path.join(dir, 'index.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    const url = pathToFileURL(file).href;
    for (const width of [320, 1280]) {
      const mobile = width < 768;
      const page = await browser.newPage({
        viewport: {width, height: 840}, isMobile: mobile, hasTouch: mobile, offline: true, acceptDownloads: true
      });
      page.setDefaultTimeout(7000);
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 180)); });
      page.on('requestfailed', request => errors.push(request.url().slice(0, 140)));
      page.on('request', request => {
        const target = request.url();
        if (!target.startsWith('data:') && target.split('#')[0] !== url) errors.push(target.slice(0, 140));
      });
      await page.goto(url);
      await checkReading(page, mobile);
      await smoke(page);
      await checkTrials(page);
      await checkMolecules(page);
      await checkDiagnosis(page);
      await checkCohorts(page);
      await checkCases(page);
      const files = await checkDownloads(page);
      await page.close();
      assert.deepEqual(errors, []);
      console.log('PASS offline CRC Atlas at ' + width + ' px, all labs and ' + files + ' embedded files');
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
