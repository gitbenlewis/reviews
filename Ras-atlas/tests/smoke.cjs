'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'data', name + '.json'), 'utf8'));
const parts = ['biology', 'therapy', 'clinical', 'research'].map(read);
const [biology, therapy, clinical, research] = parts;
const chapters = parts.flatMap(part => part.chapters).sort((a, b) => a.number - b.number);
const sources = new Map(parts.flatMap(part => part.sources).map(s => [s.id, s]));
const words = str => str.replace(/\s+/g, ' ').trim();

async function fits(page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, scrollX]);
  const width = page.viewportSize()?.width ?? size[1];
  assert.ok(Math.max(size[0], size[1]) <= width + 1 && size[2] === 0,
    'Horizontal overflow ' + size + ' at ' + page.url() + ' for ' + width + 'px viewport');
}

async function route(page, name, selector) {
  await page.evaluate(hash => new Promise(resolve => {
    if (location.hash === hash) return resolve();
    addEventListener('hashchange', () => requestAnimationFrame(() => resolve()), {once: true});
    location.hash = hash;
  }), '#' + name);
  await page.locator(selector).first().waitFor();
  await fits(page);
}

async function contains(page, ...values) {
  const text = words(await page.locator('#view').innerText());
  for (const value of values) {
    assert.ok(text.includes(words(value)), 'Missing ' + value.slice(0, 70) + ' at ' + page.url());
  }
}

async function checkSwitch(page) {
  const diagram = page.locator('#switch');
  await diagram.waitFor();
  await diagram.locator('a[href="#cases"]').focus();
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('button[data-state="gdp"]').evaluate(el => el === document.activeElement));
  const wire = diagram.locator('.relay path.flow').first();
  for (const state of ['gdp', 'drug', 'gtp']) {
    const button = page.locator('button[data-state="' + state + '"]');
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await diagram.getAttribute('data-state'), state);
    assert.ok(await diagram.locator('#' + state).isVisible());
    assert.equal(await diagram.locator('#nt').textContent(), state === 'gtp' ? 'GTP' : 'GDP');
    assert.equal(await diagram.locator('#third').isVisible(), state === 'gtp');
    assert.equal(await diagram.locator('.drug').isVisible(), state === 'drug');
    assert.equal(await diagram.locator('.exchange').isVisible(), state !== 'drug');
    assert.equal(await wire.evaluate(el => getComputedStyle(el).strokeDasharray === 'none'), state === 'gtp');
    await fits(page);
  }
}

async function checkFinder(page) {
  await page.keyboard.press('/');
  const input = page.locator('#find-input');
  await input.waitFor();
  assert.ok(await input.evaluate(el => el === document.activeElement), 'Keyboard search should focus the query');
  await input.fill('6OIM');
  await page.locator('#find-results a[href="#structures/6OIM"]').press('Enter');
  await page.locator('#finder').waitFor({state: 'hidden'});
  assert.equal(await page.locator('#complex').inputValue(), '6OIM');
}

async function checkCitation(page) {
  const button = page.locator('#view button[data-ref]:visible').first();
  const source = sources.get(await button.getAttribute('data-ref'));
  await button.press('Enter');
  const dialog = page.locator('#citation');
  await dialog.waitFor();
  assert.ok(words(await dialog.innerText()).includes(words(source.locator)), source.id);
  assert.equal(await dialog.locator('a').first().getAttribute('href'), source.url);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.ok(await button.evaluate(el => document.activeElement === el), 'Citation focus restoration');
}

async function checkDownloads(page, part) {
  const tables = ('sources chapters quizzes timeline isoforms variants assays pathways drugs complexes combinations ' +
    'trials cases biomarkers resistance authorizations cohorts frequencies comutations exercises').split(' ');
  const names = [...tables.map(name => name + '.csv'), 'RAS-evidence.zip', 'RAS-examples.zip',
    'RAS-reference-guide.pdf'].sort();
  const links = page.locator('a[download]');
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.download).sort()), names);
  // Distribute real file saves across browser contexts to avoid Chrome download throttling.
  for (const [index, name] of names.entries()) {
    const output = path.join(root, 'output', name.endsWith('.pdf') ? 'pdf' : 'data', name);
    const original = fs.readFileSync(output);
    const link = page.locator('a[download="' + name + '"]');
    const href = await link.getAttribute('href');
    assert.ok(href.startsWith('data:') && Buffer.from(href.split(',')[1], 'base64').equals(original), name);
    if (index % 4 !== part) continue;
    const [saved] = await Promise.all([page.waitForEvent('download'), link.press('Enter')]);
    assert.equal(saved.suggestedFilename(), name);
    assert.ok(fs.readFileSync(await saved.path()).equals(original), name);
    await saved.delete();
  }
}

async function checkReading(page) {
  await route(page, 'chapters', '#chapter-search');
  await page.locator('#chapter-search').fill(chapters[0].title);
  await page.locator('#view a[href="#chapter/1"]').first().press('Enter');
  await page.locator('[data-quiz="0"]').waitFor();
  await checkCitation(page);
  const quiz = chapters[0].quizzes[0];
  await page.locator('[data-quiz="0"] button[data-choice="' + quiz.correct + '"]').press('Enter');
  await contains(page, quiz.explanation);
  await fits(page);

  const entry = biology.timeline.find(r => r.year === '1982');
  await route(page, 'timeline/' + entry.id, '#view h1');
  await contains(page, entry.finding, entry.limitation);
}

async function verifyChapters(page) {
  for (const chapter of chapters) {
    await route(page, 'chapter/' + chapter.number, '[data-quiz="0"]');
    await contains(page, ...chapter.sections.map(s => s.text));
    for (const [number, q] of chapter.quizzes.entries()) {
      const card = page.locator('[data-quiz="' + number + '"]');
      const answer = i => card.locator('button[data-choice="' + i + '"]').press('Enter');
      await answer((q.correct + 1) % q.choices.length);
      const feedback = card.locator('.feedback strong');
      assert.equal((await feedback.textContent()).trim(), 'Answer ' + String.fromCharCode(65 + q.correct) + '.', q.question);
      await answer(q.correct);
      assert.equal(await feedback.textContent(), 'Correct.', q.question);
      await contains(page, q.explanation);
    }
    await fits(page);
  }
  await page.reload();
  await page.locator('[data-quiz="1"]').waitFor();
  await contains(page, chapters.at(-1).title);
}

async function checkMolecules(page) {
  await route(page, 'sequence/b-kras4a/151', '#residue-info');
  const isoform = page.locator('#isoform');
  assert.equal(await isoform.inputValue(), 'b-kras4a');
  const residue = page.locator('#sequence-grid [data-position="151"]');
  assert.ok((await residue.innerText()).includes('R'));
  await isoform.selectOption('b-kras4b');
  assert.ok((await residue.innerText()).includes('G'));
  await page.locator('#sequence-grid [data-position="12"]').press('Enter');
  assert.equal(await page.locator('#position').inputValue(), '12');
  await page.locator('#landmarks [data-jump="151"]').press('Enter');
  assert.equal(await page.locator('#position').inputValue(), '151');
  await fits(page);

  await route(page, 'sequence/b-kras4a/189', '#residue-info');
  assert.match(await page.locator('#residue-info h2').innerText(), /Met189/);
  await page.locator('#residue-info a[href="#structures/6OIM/189"]').press('Enter');
  assert.equal(await page.locator('#site-position').inputValue(), '189');
  assert.equal(new URL(page.url()).hash, '#structures/6OIM/189');
  assert.match(await page.locator('#site-info').innerText(), /unresolved|outside|absent|unmodeled/i);
  assert.ok(await page.locator('#site-info a[href="#sequence/b-kras4a/189"]').isVisible());
  await fits(page);

  const item = biology.variants.find(row => row.id === 'b-kras-g13d');
  await route(page, 'variants/' + item.id, '#variant-search');
  await contains(page, item.hydrolysis, item.limitation);
  await page.locator('#variant-search').fill('Q61R');
  await page.locator('#variant-gene').selectOption('NRAS');
  await page.locator('[data-row="b-nras-q61r"]').press('Enter');
  await contains(page, biology.variants.find(r => r.id === 'b-nras-q61r').effector);
  assert.equal(await page.locator('[data-row="b-kras-q61r"]').count(), 0);

  await route(page, 'pathways/b-path-egfr', '#pathway-search');
  await contains(page, biology.pathways[0].observation);
  await page.locator('#detail a[href="#resistance/c-res-egfr"]').press('Enter');
  await page.locator('[data-record="c-res-egfr"] ol.flowchart').waitFor();
  await page.locator('#detail a[href="#pathways/b-path-egfr"]').press('Enter');
  await page.locator('#pathway-gene').selectOption('KRAS');
  await page.locator('#pathway-allele').selectOption('G13D');
  for (const id of ['b-path-nf1-rabara', 'b-path-nf1-mcfall']) {
    await page.locator('[data-row="' + id + '"]').press('Enter');
    const record = biology.pathways.find(r => r.id === id);
    await contains(page, record.observation, record.limitation);
    await fits(page);
  }
}

async function checkStructures(page) {
  await route(page, 'structures/6OIM/12', '#molecule');
  const complex = page.locator('#complex');
  const canvas = page.locator('#molecule');
  const pixels = () => canvas.evaluate(c => c.toDataURL());
  assert.equal(await complex.inputValue(), '6OIM');
  const original = await pixels();
  await canvas.press('ArrowLeft');
  assert.ok(await pixels() !== original, 'Keyboard rotation did not change the drawing');
  const zoom = page.locator('#zoom');
  const initial = await zoom.inputValue();
  await zoom.press('ArrowRight');
  assert.notEqual(await zoom.inputValue(), initial);
  await page.locator('#reset-view').press('Enter');
  assert.equal(await zoom.inputValue(), initial);
  await page.locator('#contact').selectOption('1');
  await contains(page, read('structures/6OIM').contacts[1].distance.toFixed(3));
  await page.locator('#focus').press('Enter');
  const closeup = await pixels();
  await page.locator('#whole').press('Enter');
  assert.ok(await pixels() !== closeup, 'Whole model and close-up should differ');
  const selected = page.viewportSize().width === 1280 ? therapy.complexes :
    therapy.complexes.filter(r => ['6E6H', '7RPZ', '9BG6'].includes(r.pdb));
  let previous;
  for (const row of selected) {
    await complex.selectOption(row.pdb);
    await contains(page, row.teaching);
    const current = await pixels();
    assert.ok(current.startsWith('data:image/png;base64,') && current !== previous, row.pdb);
    previous = current;
    await fits(page);
  }
  await route(page, 'structures/7RPZ/2', '#site-info');
  assert.match(await page.locator('#site-info').innerText(), /THR · author chain A, residue 1\./);
  await page.locator('#site-position').fill('12');
  await page.locator('#site-focus').press('Enter');
  assert.match(await page.locator('#site-info').innerText(), /ASP · author chain A, residue 12\./);
  await route(page, 'structures/6E6H/61', '#site-info');
  assert.match(await page.locator('#site-info').innerText(), /missing|unresolved|no coordinate|absent/i);
}

async function checkTherapies(page) {
  const a = 't-drug-sotorasib', b = 't-drug-adagrasib';
  await route(page, 'drugs/' + a + '/' + b, '#drug-a');
  for (const id of [a, b]) {
    const drug = therapy.drugs.find(row => row.id === id);
    await contains(page, drug.formula, drug.inchikey);
  }
  const open = page.locator('button[data-enlarge="' + a + '"]');
  const dialog = page.locator('#drawing');
  await open.press('Enter');
  const image = dialog.locator('img');
  await image.waitFor();
  assert.ok(await image.evaluate(img => img.currentSrc.startsWith('data:image/png;') && img.naturalWidth > 0));
  const resize = page.locator('#native-size');
  const start = await resize.innerText();
  await resize.press('Enter');
  assert.notEqual(await resize.innerText(), start);
  await fits(page);
  await page.locator('#close-drawing').press('Enter');
  await dialog.waitFor({state: 'hidden'});
  assert.ok(await open.evaluate(button => document.activeElement === button), 'Return focus to the drawing button');
  await page.locator('#drug-b').selectOption('t-drug-rmc5127');
  await contains(page, therapy.drugs.find(r => r.id === 't-drug-rmc5127').form);
  await page.locator('#drug-search').fill('nomatchformolecule');
  await page.locator('#view .empty').first().waitFor();
  for (const [section, record] of [
    ['combinations', therapy.combinations[0]],
    ['biomarkers', clinical.biomarkers[0]],
    ['resistance', clinical.resistance[0]],
    ['authorizations', clinical.authorizations.at(-1)],
  ]) {
    await route(page, section + '/' + record.id, '[data-record="' + record.id + '"]');
    await contains(page, record.limitation);
  }
}

async function checkClinical(page) {
  for (const id of ['c-lung', 'c-k1-appendix', 'c-cb300', 'c-sosimerasib']) {
    const trial = clinical.trials.find(r => r.id === id);
    await route(page, 'trials/' + id, '#trial-search');
    await contains(page, trial.estimate, trial.uncertainty, trial.limitation);
  }
  await page.locator('#trial-search').fill('zzznomatcheszzz');
  await page.locator('#view .empty').first().waitFor();
  await page.locator('#trial-search').fill('');
  await page.locator('#trial-gene').selectOption('HRAS');
  await page.locator('[data-row="c-head-neck"]').press('Enter');
  await contains(page, clinical.trials.find(t => t.id === 'c-head-neck').population);
  for (const study of clinical.cases) {
    await route(page, 'cases/' + study.id, 'article[data-trial]');
    await contains(page, study.interpretation, study.limitation);
    assert.deepEqual(await page.locator('article[data-trial]').evaluateAll(nodes => nodes.map(a => a.dataset.trial)),
      study.trialIds, study.id);
  }
}

async function checkPilot(page) {
  await route(page, 'genes', '#rates');
  for (const [condition, expected] of [
    ['raf', [['11', '10–13'], ['6', '5–7'], ['14', '12–15']]],
    ['alone', [['6', '4–7'], ['6', '4–8'], ['16', '13–19']]],
  ]) {
    const button = page.locator('button[data-assay="' + condition + '"]');
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const rates = await page.locator('#rates .measure').evaluateAll(cells => cells.map(cell => [
      cell.querySelector('strong').textContent, cell.querySelector('small').textContent]));
    assert.deepEqual(rates, expected.map(([value, limits]) => [value, '68% CI ' + limits]));
  }
  await page.locator('#assay-group').selectOption('buhrman-2011');
  await page.locator('[data-assay="raf-rbd-crd"]').press('Enter');
  await contains(page, 'Below detection');
  assert.equal(await page.locator('[data-record="b-buhrman-q61l-raf-rbd-crd"] .track span').count(), 0);
  await page.locator('#assay-group').selectOption('mcfall-2020');
  await contains(page, '0.0026');
  await page.locator('#assay-group').selectOption('rabara-2019');
  await contains(page, 'G13D');
  await fits(page);

  await route(page, 'evidence', 'button[data-filter]');
  const selected = () => page.locator('tbody tr:visible').evaluateAll(rows => rows.map(r => r.id));
  for (const [gene, ids] of [['KRAS', ['lung', 'colorectal']], ['NRAS', ['leukemia']], ['HRAS', ['head-neck']]]) {
    const button = page.locator('button[data-filter="' + gene + '"]');
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await selected(), ids);
    for (const id of ids) {
      const trial = clinical.trials.find(r => r.id === 'c-' + id);
      const cell = page.locator('#' + id + ' td').nth(1);
      const result = words(await cell.innerText()).replaceAll(',', '');
      assert.ok(result.includes(trial.endpoint) && result.includes(trial.positive + ' of ' + trial.total), id);
      assert.equal(await cell.locator('strong').textContent(), +(100 * trial.positive / trial.total).toFixed(1) + '%');
    }
    await fits(page);
  }
  await page.locator('button[data-filter]').first().press('Enter');
  assert.deepEqual(await selected(), ['lung', 'colorectal', 'leukemia', 'head-neck']);
  await page.locator('#view summary').press('Enter');
  await contains(page, 'separate single-arm cohorts');
  await page.locator('#lung a[href="#source-7"]').press('Enter');
  await page.locator('#source-7').waitFor();
  assert.ok(await page.locator('#source-7 a[href$="NEJMoa2103695"]').isVisible());
  await route(page, 'leukemia', '#leukemia.focused');
  assert.ok(await page.locator('#leukemia').evaluate(el => el === document.activeElement));
  await route(page, 'sources', '#source-search');
  const search = page.locator('#source-search');
  await search.fill('zzznomatcheszzz');
  await page.locator('#view .empty').waitFor();
  await search.fill('Amodio');
  const source = page.locator('[data-source="p32430388"]:visible');
  await source.waitFor();
  assert.ok((await source.innerText()).includes(sources.get('p32430388').locator));
  await fits(page);
}

async function checkLandscape(page) {
  await route(page, 'landscape/KRAS/G12C', '#map-gene');
  assert.equal(await page.locator('#cohort-info [data-record]').getAttribute('data-record'), 'r-tcga-luad-kras-g12c');
  await page.locator('#map-gene').selectOption('KRAS');
  assert.equal(await page.locator('#map-allele').inputValue(), 'G12C');
  await contains(page, '70 / 566', '12.4%', '70 / 164', '42.7%');
  const mapCell = id => page.locator('#heatmap [data-cohort="' + id + '"][data-gene="KRAS"]');
  await mapCell('r-tcga-laml').press('Enter');
  await contains(page, '0 / 200 specimens');
  await page.locator('#project').selectOption('AACR Project GENIE');
  await mapCell('r-genie-pancreas').press('Enter');
  assert.match(await page.locator('#cohort-info').innerText(), /Unavailable/);
  await mapCell('r-genie-lung-hl').press('Enter');
  await contains(page, '53 / 732 patients');
  await page.locator('#project').selectOption('TCGA PanCancer Atlas');
  await page.locator('#map-gene').selectOption('NRAS');
  await page.locator('#map-allele').selectOption('Any hotspot');
  await contains(page, '119 / 440', '16 / 200');
  const rare = page.locator('#heatmap [data-cohort="r-tcga-blca"][data-gene="NRAS"]');
  await rare.press('Enter');
  await contains(page, '4 / 410 specimens', '0.98%');
  await route(page, 'comutations', '#partner');
  await page.locator('#cohort').selectOption('r-tcga-luad');
  await page.locator('#co-gene').selectOption('KRAS');
  await page.locator('#partner').selectOption('STK11');
  assert.deepEqual(await page.locator('#matrix td').evaluateAll(cells => cells.map(cell => cell.firstChild.textContent)),
    ['36', '128', '38', '364']);
  await contains(page, '36 / 164', '38 / 402');
  await page.locator('#cohort').selectOption('r-tcga-laml');
  await page.locator('#co-gene').selectOption('NRAS');
  await page.locator('#partner').selectOption('NPM1');
  assert.equal(await page.locator('#matrix td').first().evaluate(el => el.firstChild.textContent), '5');
  await page.locator('#matrix a[href="#landscape/r-tcga-laml-nras-any-hotspot"]').press('Enter');
  await page.locator('#cohort-info [data-record="r-tcga-laml-nras-any-hotspot"]').waitFor();
  await fits(page);
  for (const lab of research.exercises) {
    await route(page, 'exercises/' + lab.id, '#view table');
    await page.getByText('Reveal the worked answer',{exact:true}).press('Enter');
    await contains(page, lab.question, lab.answer, lab.limitation);
    const csv = fs.readFileSync(path.join(root, lab.file), 'utf8').trimEnd().split(/\r?\n/);
    const rows = await page.locator('#view table tr').evaluateAll(trs =>
      trs.map(tr => Array.from(tr.cells, td => td.textContent).join(',')));
    assert.deepEqual(rows, csv, lab.file);
    const result = page.locator('#calculation');
    if (lab.id === 'r-ex-mixtures') {
      await page.locator('#copies').fill('3');
      assert.match(await result.innerText(), /1\.04.*Above one/);
      await page.locator('#mutant').fill('2');
      assert.match(await result.innerText(), /0\.52/);
      await page.locator('#total').fill('0');
      assert.match(await result.innerText(), /permitted/);
    } else if (lab.id === 'r-ex-clones') {
      assert.match(await result.innerText(), /30% to 60%/);
      await page.locator('#clone-b').fill('0.2');
      assert.match(await result.innerText(), /0% to 20%/);
    } else if (lab.id === 'r-ex-plasma') {
      await page.locator('#informative').fill('1000');
      assert.match(await result.innerText(), /0\.004317%/);
      await page.locator('#informative').fill('100000');
      assert.match(await result.innerText(), /Below 10⁻³⁰⁰%/);
    }
    await fits(page);
  }
}

async function smoke(page) {
  await checkSwitch(page);
  await checkFinder(page);
  const menu = page.locator('#menu');
  const chaptersLink = page.locator('#navigation a[href="#chapters"]');
  if (!await chaptersLink.isVisible()) await menu.press('Enter');
  await chaptersLink.press('Enter');
  await page.locator('#chapter-search').waitFor();
  await checkReading(page);
  await checkMolecules(page);
  await checkStructures(page);
  await checkLandscape(page);
  await checkTherapies(page);
  await checkClinical(page);
  await checkPilot(page);
  await route(page, 'downloads', 'a[download]');
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ras-offline-'));
  try {
    const file = path.join(directory, 'review.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    for (const [part, width] of [320, 390, 768, 1280].entries()) {
      const mobile = width < 768;
      const page = await browser.newPage({offline: true, viewport: {width, height: 820}, hasTouch: mobile,
        isMobile: mobile, acceptDownloads: true});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', req => {
        if (/^https?:/.test(req.url())) errors.push(req.url());
      });
      page.on('requestfailed', req => errors.push(req.url().slice(0, 120)));
      page.setDefaultTimeout(7000);
      await page.goto(pathToFileURL(file).href);
      await page.keyboard.press('Tab');
      assert.ok(await page.locator('.skip').evaluate(el => el === document.activeElement));
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('#view').evaluate(el => el === document.activeElement));
      if (mobile) {
        await page.locator('button[data-state="gdp"]').tap();
        assert.ok(await page.locator('#gdp').isVisible());
        await page.locator('button[data-state="gtp"]').tap();
      }
      await smoke(page);
      await checkDownloads(page, part);
      if (width === 320 || width === 1280) await verifyChapters(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS offline RAS atlas at ' + width + ' px');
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
