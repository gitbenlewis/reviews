'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'data', name + '.json'), 'utf8'));
const biology = read('biology'), drugs = read('drugs'), clinical = read('clinical');
const chapters = [...biology.chapters, ...drugs.chapters, ...clinical.chapters].sort((a, b) => a.number - b.number);
const sources = [...biology.sources, ...drugs.sources, ...clinical.sources];

async function fits(page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, scrollX]);
  const width = page.viewportSize()?.width ?? size[1];
  assert.ok(Math.max(size[0], size[1]) <= width + 1 && size[2] === 0,
    'Horizontal overflow at ' + page.url() + ' ' + size + ' for ' + width + 'px viewport');
}

async function navigate(page, route, target) {
  const menu = page.locator('#menu');
  const mainLink = page.locator('#navigation a[href="#' + route + '"]');
  if (await mainLink.count()) {
    if (!await mainLink.isVisible()) await menu.press('Enter');
    await mainLink.press('Enter');
  } else {
    await page.locator('footer a[href="#' + route + '"]').press('Enter');
  }
  await page.locator(target).first().waitFor();
  await fits(page);
}

async function smoke(page) {
  const view = page.locator('#view');
  const select = (id, value) => page.locator('#' + id).selectOption(value);
  const outcome = page.locator('#outcome');
  await outcome.waitFor();
  const contrast = page.locator('.substrate-contrast');
  assert.match(await contrast.innerText(), /engineered RHEB[\s\S]*K-Ras4A[\s\S]*fibroblasts/i);
  assert.deepEqual(await contrast.locator('a').evaluateAll(links => links.map(a => a.hash)),
    ['#network/b-protein-rheb/on', '#network/b-protein-kras/on', '#network/b-protein-progerin/on']);
  await fits(page);
  const target = contrast.locator('a[href="#network/b-protein-kras/on"]');
  for (let i = 0; i < 2; i++) {
    await target.press('Enter');
    await page.waitForFunction(() => document.activeElement.matches('.lab'));
    assert.equal(await page.locator('#substrate').inputValue(), 'b-protein-kras');
    assert.ok(await page.locator('#substrate').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  }
  await page.reload();
  await page.waitForFunction(() => document.activeElement.matches('.lab'));
  assert.equal(await page.locator('#substrate').inputValue(), 'b-protein-kras');
  for (const node of ['mevalonate', 'fpp', 'ggpp', 'ftase', 'ggtase']) {
    const branch = page.locator('[data-node="' + node + '"]');
    await branch.press('Enter');
    assert.equal(await branch.getAttribute('aria-pressed'), 'true');
    assert.ok(await page.locator('#node-info button[data-ref]').count());
  }
  assert.ok(await page.locator('#fti').isChecked());
  for (const symbol of ['HRAS', 'KRAS', 'NRAS', 'RHEB', 'RHOB', 'DNAJA1']) {
    const protein = biology.proteins.find(row => row.symbol === symbol);
    await select('substrate', protein.id);
    assert.equal(await outcome.getAttribute('data-alternate'), protein.alternate, symbol);
    const inhibited = await outcome.innerText();
    assert.ok(inhibited.includes(protein.inhibited) && inhibited.includes(protein.bypass), symbol);
    assert.ok(await page.locator('#diagram .stop').isVisible());
    await page.locator('#fti').press('Space');
    assert.ok((await outcome.innerText()).includes(protein.modification), symbol);
    assert.ok(await page.locator('#diagram .stop').isHidden());
    await page.locator('#fti').press('Space');
    assert.equal(await outcome.innerText(), inhibited, symbol);
    await fits(page);
  }

  await navigate(page, 'pathways', '#pathway');
  for (const route of biology.pathways) {
    await select('pathway', route.id);
    const text = await view.innerText();
    assert.ok(text.includes(route.explanation) && text.includes(route.limitation), route.name);
  }
  await navigate(page, 'timeline', '[data-year]');
  const milestone = drugs.timeline.find(row => row.year === '2005');
  await page.locator('button[data-year="2005"]').press('Enter');
  assert.ok((await view.innerText()).includes(milestone.text));

  await navigate(page, 'proteins', '#protein-search');
  const search = page.locator('#protein-search');
  await search.fill('rheb');
  await page.locator('[data-protein="b-protein-rheb"]').press('Enter');
  const rheb = biology.proteins.find(row => row.symbol === 'RHEB');
  await view.getByText(rheb.limitation, {exact: false}).first().waitFor();
  await search.fill('');
  await select('protein-role', 'downstream');
  assert.equal(await page.locator('[data-protein="b-protein-rheb"]:visible').count(), 0);
  await page.locator('[data-protein="b-protein-mtor"]').waitFor();

  await navigate(page, 'structures', '#molecule');
  const canvas = page.locator('#molecule');
  const pixels = () => canvas.evaluate(c => c.toDataURL());
  let previous;
  for (const model of drugs.complexes) {
    await select('complex', model.id);
    assert.ok((await view.innerText()).includes(model.teaching), model.pdb);
    const current = await pixels();
    assert.ok(current.startsWith('data:image/png;base64,') && current !== previous, model.pdb);
    previous = current;
    await fits(page);
  }
  const zoom = page.locator('#zoom');
  const start = await zoom.inputValue();
  await canvas.press('ArrowLeft');
  assert.ok(await pixels() !== previous, 'Keyboard rotation must redraw the molecule');
  await canvas.press('Home');
  assert.ok(await pixels() === previous, 'Home must restore the original orientation');
  await zoom.press('ArrowRight');
  assert.notEqual(await zoom.inputValue(), start);
  assert.ok(await pixels() !== previous, 'Zoom must redraw the molecule');
  await select('contact', '1');
  const {contacts} = read('structures/' + drugs.complexes.at(-1).pdb);
  assert.equal(await page.locator('#contact-info strong').innerText(), contacts[1].distance.toFixed(3) + ' Å');
  await page.locator('#focus').press('Enter');
  const detail = await pixels();
  await page.locator('#whole').press('Enter');
  assert.ok(await pixels() !== detail, 'Both subunits must show a wider field');
  await page.locator('#reset-view').press('Enter');
  assert.equal(await zoom.inputValue(), start);

  await navigate(page, 'compounds', '#drug-a');
  await select('drug-b', 'dlonafarnib');
  await select('drug-a', 'ddarlifarnib');
  for (const id of ['ddarlifarnib', 'dlonafarnib']) {
    const drug = drugs.drugs.find(row => row.id === id);
    assert.ok((await view.innerText()).includes(drug.formula), id);
  }
  assert.ok(await view.locator('img').evaluateAll(images =>
    images.length >= 2 && images.every(img => img.currentSrc.startsWith('data:image/png;') && img.naturalWidth > 0)
  ));
  const enlarge = view.locator('button[data-enlarge="ddarlifarnib"]');
  const drawing = page.locator('dialog#drawing');
  const trials = page.locator('#navigation a[href="#trials"]');
  if (await trials.isVisible()) {
    await enlarge.press('Enter');
    await drawing.waitFor();
    const keptFocus = await trials.evaluate(link => new Promise(resolve => {
      const dialog = document.querySelector('#drawing');
      dialog.addEventListener('close', () => {
        requestAnimationFrame(() => resolve(document.activeElement === link));
      }, {once: true});
      dialog.close();
      link.focus();
    }));
    assert.ok(keptFocus, 'Closing the diagram must preserve subsequent focus on Trials');
  }
  await enlarge.press('Enter');
  await drawing.locator('img').waitFor();
  const diagram = fs.readFileSync(path.join(root, 'data/structures/darlifarnib.png')).toString('base64');
  assert.ok(await drawing.locator('img').getAttribute('src') === 'data:image/png;base64,' + diagram);
  await drawing.locator('#native-size').press('Enter');
  await fits(page);
  await drawing.locator('#close-drawing').press('Enter');
  await drawing.waitFor({state: 'hidden'});
  assert.ok(await enlarge.evaluate(el => document.activeElement === el), 'Return focus to the compound');

  await navigate(page, 'trials', '#trial-search');
  for (const id of ['ct-aml', 'ct-ho', 'ct-aim', 'ct-hgps']) {
    const trial = clinical.trials.find(row => row.id === id);
    await page.locator('#trial-search').fill(trial.disease);
    await page.locator('[data-trial="' + id + '"]').press('Enter');
    const text = await view.innerText();
    for (const field of ['denominator', 'result', 'limitation']) assert.ok(text.includes(trial[field]), id + ' ' + field);
    await fits(page);
  }
  await page.locator('#trial-search').fill('');
  await select('trial-agent', 'Lonafarnib');
  assert.equal(await page.locator('[data-trial="ct-aml"]:visible').count(), 0);
  await page.locator('[data-trial="ct-hgps"]').waitFor();
  for (const [name, ids] of [['aml', ['ct-aml']], ['head', ['ct-ho', 'ct-aim']], ['progeria', ['ct-hgps']]]) {
    await view.locator('a[href="#cases/' + name + '"]').first().press('Enter');
    await view.locator('.case-grid').waitFor();
    for (const id of ids) {
      const trial = clinical.trials.find(row => row.id === id);
      await view.getByText(trial.result, {exact: true}).waitFor();
    }
    await fits(page);
  }

  await navigate(page, 'evidence', '#evidence-search');
  for (const name of ['biomarkers', 'resistance', 'combinations']) {
    if (name !== 'biomarkers') {
      await page.locator('a[href="#evidence/' + name + '"]').press('Enter');
      await view.locator('a[href="#evidence/' + name + '"][aria-current]').waitFor();
    }
    const record = clinical[name][0];
    await page.locator('#evidence-search').fill(record.name);
    await view.getByText(record.evidence, {exact: false}).first().waitFor();
    assert.ok((await view.innerText()).includes(record.limitation), name);
    await fits(page);
  }

  await navigate(page, 'sources', '#source-search');
  await page.locator('#source-search').fill('Whyte');
  const whyte = sources.find(row => row.id === 'b-ras');
  const source = page.locator('[data-source="b-ras"]');
  await source.waitFor();
  assert.ok((await source.innerText()).includes(whyte.locator));
  assert.equal(await source.locator('a').getAttribute('href'), whyte.url);

  await navigate(page, 'chapters', '[href="#chapter/1"]');
  await view.locator('[href="#chapter/1"]').first().press('Enter');
  await view.locator('#section-1').waitFor();
  const citation = view.locator('button[data-ref]').first();
  const key = await citation.getAttribute('data-ref');
  await citation.press('Enter');
  const dialog = page.locator('dialog#citation');
  await dialog.waitFor();
  const reference = sources.find(row => row.id === key);
  assert.ok((await dialog.innerText()).includes(reference.locator), key);
  assert.equal(await dialog.locator('a').getAttribute('href'), reference.url);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.ok(await citation.evaluate(el => document.activeElement === el), 'Return focus to the citation');
  await view.getByText(chapters[0].takeaway).waitFor();
  await navigate(page, 'downloads', 'a[download]');
}

async function verifyFiles(page, mobile) {
  const tables = ['proteins', 'pathways', 'drugs', 'complexes', 'timeline', 'trials', 'biomarkers',
    'resistance', 'combinations', 'sources'].map(name => name + '.csv');
  const names = [...tables, 'FTI-evidence.zip', 'FTI-reference-guide.pdf'].sort();
  const links = page.locator('a[download]');
  assert.deepEqual(await links.evaluateAll(items => items.map(a => a.download).sort()), names);
  // Split real downloads between two viewports to avoid Chrome throttling a burst of 12 files.
  for (const [i, name] of names.entries()) {
    const expected = path.join(root, 'output', name.endsWith('.pdf') ? 'pdf' : 'data', name);
    const link = page.locator('a[download="' + name + '"]');
    const bytes = fs.readFileSync(expected);
    const url = await link.getAttribute('href');
    assert.ok(Buffer.from(url.split(',')[1], 'base64').equals(bytes), name);
    if (i % 2 !== Number(mobile)) continue;
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      link.press('Enter')
    ]);
    assert.equal(download.suggestedFilename(), name);
    assert.ok(fs.readFileSync(await download.path()).equals(bytes), name);
    await download.delete();
  }
}

async function verifyChapters(page) {
  for (const chapter of chapters) {
    await page.goto(page.url().split('#')[0] + '#chapter/' + chapter.number);
    const view = page.locator('#view');
    await view.getByText(chapter.takeaway).waitFor();
    const text = await view.innerText();
    for (const section of chapter.sections) assert.ok(text.includes(section.text), section.title);
    assert.equal(await page.locator('article [data-choice]').count(), 0);
    await fits(page);
  }
  await page.reload();
  await page.locator('#view').getByText(chapters.at(-1).takeaway).waitFor();
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fti-offline-'));
  try {
    const file = path.join(directory, 'review.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    for (const width of [320, 390, 768, 1280]) {
      const mobile = width < 768;
      const page = await browser.newPage({offline: true, viewport: {width, height: 820}, isMobile: mobile, hasTouch: mobile});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        if (/^https?:/.test(request.url())) errors.push(request.url());
      });
      page.on('requestfailed', request => errors.push(request.url()));
      page.setDefaultTimeout(7000);
      await page.goto(pathToFileURL(file).href);
      if (mobile) {
        await page.locator('#fti').tap();
        assert.equal(await page.locator('#fti').isChecked(), false);
        await page.locator('#fti').tap();
      }
      await smoke(page);
      if (width === 320 || width === 1280) {
        await verifyFiles(page, mobile);
        await verifyChapters(page);
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS offline FTI atlas at ' + width + ' px');
    }
  } finally {
    await browser.close();
    fs.rmSync(directory, {recursive: true, force: true});
  }
}

module.exports = smoke;
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
