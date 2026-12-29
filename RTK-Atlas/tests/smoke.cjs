'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, 'data', file + '.json'), 'utf8'));
const data = {};
for (const name of ['biology', 'reference', 'therapy', 'clinical']) {
  for (const [key, records] of Object.entries(read(name))) {
    (data[key] ??= []).push(...records);
  }
}
data.chapters.sort((a, b) => a.number - b.number);
const record = (table, id) => data[table].find(row => row.id === id);
const sources = new Map(data.sources.map(r => [r.id, r]));
const browsers = ['families', 'receptors', 'pathways', 'experiments', 'alterations', 'assays', 'drugs',
  'resistance', 'trials', 'cases', 'authorizations', 'sources'];
const key = (name, row) => name === 'receptors' ? row.gene : row.id;
const words = text => text.replace(/\s+/g, ' ').trim();
const focused = locator => locator.evaluate(el => el === document.activeElement);
const attrList = (nodes, attr) => nodes.evaluateAll((els, name) => els.map(el => el.getAttribute(name)), attr);
const kitSites = {scf: 381, juxtamembrane: 557, pocket: 670, loop: 816};

// Check links against the source records. An unknown hash can otherwise fall back to a valid-looking first row.
const links = new Set(['#paths', ...'ABCD'.split('').map(path => '#paths/' + path),
  ...data.investigations.map(lab => '#lab/' + lab.id), '#view', '#home', '#chapters', '#structures', '#pairs', '#downloads', '#kit',
  ...Object.keys(kitSites).map(mode => '#kit/' + mode),
  'https://creativecommons.org/licenses/by/4.0/', ...data.sources.map(s => s.url)]);
for (const name of browsers) {
  links.add('#' + name);
  for (const row of data[name]) links.add('#' + name + '/' + key(name, row));
}
for (const c of data.chapters) {
  const base = '#chapter/' + c.number;
  links.add(base).add(base + '/check');
  c.sections.forEach((_, i) => links.add(base + '/' + (i + 1)));
}
for (const pair of data.pairs) {
  const base = '#pairs/' + pair.gene + '/' + pair.cohortId;
  links.add(base);
  for (const measure of ['givenSequence', 'givenCopy']) links.add(base + '/' + pair.membership + '/' + measure);
}
for (const c of data.complexes) links.add('#structures/' + c.pdb).add('https://files.rcsb.org/download/' + c.pdb + '.cif');

function validLink(href) {
  if (links.has(href)) return true;
  const match = /^#(receptors|structures)\/([^/]+)\/(\d+)$/.exec(href);
  if (!match) return false;
  const gene = match[1] === 'receptors' ? match[2] : data.complexes.find(c => c.pdb === match[2])?.gene;
  const protein = data.receptors.find(p => p.gene === gene);
  return protein && +match[3] > 0 && +match[3] <= protein.length;
}

async function checkPage(page) {
  const state = await page.evaluate(() => ({
    width: Math.max(document.documentElement.scrollWidth, innerWidth),
    x: scrollX,
    overflow: [...document.querySelectorAll('#view select, dialog[open] select')].filter(s => {
      const r = s.getBoundingClientRect();
      return r.width && (r.left < -1 || r.right > innerWidth + 1);
    }).map(s => s.id),
    links: [...document.querySelectorAll('a:not([download])')].map(a => a.getAttribute('href')),
    citations: [...document.querySelectorAll('[data-cite]')].map(b => b.dataset.cite)
  }));
  const width = page.viewportSize().width;
  assert.ok(state.width <= width + 1 && state.x === 0, 'Overflow ' + state.width + ' at ' + width + 'px ' + page.url());
  assert.deepEqual(state.overflow, [], page.url());
  for (const link of state.links) assert.ok(validLink(link), 'Broken link ' + link + ' at ' + page.url());
  for (const id of state.citations) assert.ok(sources.has(id), 'Unknown citation ' + id + ' at ' + page.url());
}

async function route(page, name, selector) {
  await page.evaluate(hash => new Promise(resolve => {
    if (location.hash === hash) return resolve();
    addEventListener('hashchange', () => requestAnimationFrame(() => resolve()), {once: true});
    location.hash = hash;
  }), '#' + name);
  await page.locator(selector).first().waitFor();
  await checkPage(page);
}

async function contains(page, ...values) {
  const text = words(await page.locator('#view').innerText());
  for (const value of values) assert.ok(text.includes(words(value)), 'Missing ' + value.slice(0, 75) + ' at ' + page.url());
}

async function checkOpening(page) {
  await page.locator('.rtk-plate').waitFor();
  for (const mode of ['sequence', 'copy', 'stain']) {
    const item = record('assays', 'r-test-her2-' + mode);
    const button = page.locator('[data-test-mode="' + mode + '"]');
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(new URL(page.url()).hash, '#home/' + mode);
    const result = page.locator('.rtk-result:visible');
    assert.equal(await result.getAttribute('data-result'), mode);
    assert.equal(await result.locator('.rtk-count strong').innerText(), String(item.positive));
    assert.equal(await result.locator('.rtk-count span').innerText(), 'of ' + item.total);
    assert.equal(await result.locator('a').getAttribute('href'), '#assays/' + item.id);
    if (mode === 'sequence') {
      const letters = await page.locator('#rtk-figure text[font-family="monospace"]').allTextContents();
      assert.equal(letters.join(''), 'AYVMAG');
    }
    await checkPage(page);
  }
  const zoom = page.locator('.rtk-zoom');
  if (await zoom.isVisible()) {
    const art = page.locator('#rtk-figure');
    const start = await art.boundingBox();
    await zoom.press('Enter');
    assert.equal(await zoom.getAttribute('aria-expanded'), 'true');
    assert.ok((await art.boundingBox()).height > start.height);
    await checkPage(page);
    await zoom.press('Enter');
  }
  await page.locator('.rtk-result:visible a').press('Enter');
  await page.locator('[data-record="r-test-her2-stain"]').waitFor();
  assert.equal(await page.locator('#record .fraction b').innerText(), '0 / 25');
  await page.locator('#assays-select').selectOption('r-test-her2-lung');
  assert.equal(await page.locator('#record .fraction').count(), 0);
}

async function checkKIT(page) {
  const link = '#view a[href="#kit"]';
  await route(page, 'home', link);
  await page.locator(link).press('Enter');
  const panel = page.locator('#kit-panel');
  await panel.waitFor();
  const active = page.locator('[data-kit-mode][aria-pressed="true"]');
  assert.equal(await active.getAttribute('data-kit-mode'), 'scf');
  const descriptions = new Set();
  for (const [mode, site] of Object.entries(kitSites)) {
    await page.locator('[data-kit-mode="' + mode + '"]').press('Enter');
    assert.equal(await active.getAttribute('data-kit-mode'), mode);
    assert.equal(new URL(page.url()).hash, '#kit/' + mode);
    assert.ok(await page.locator('#kit-map svg').isVisible());
    const description = await page.locator('#kit-map').getAttribute('aria-label');
    assert.ok(description && !descriptions.has(description), mode);
    descriptions.add(description);
    const targets = await attrList(panel.locator('a:visible'), 'href');
    assert.ok(targets.includes('#receptors/KIT/' + site), mode);
    if (mode === 'scf') {
      assert.ok(targets.includes('#structures/2E9W/381'));
      assert.match(await panel.innerText(), /Tyr703/);
      const cite = panel.locator('[data-cite="p17662946"]');
      await cite.press('Enter');
      assert.equal(await page.locator('#overlay .external').getAttribute('href'), sources.get('p17662946').url);
      await page.keyboard.press('Escape');
      assert.ok(await focused(cite));
    } else if (mode === 'juxtamembrane') {
      assert.ok(targets.includes('#structures/3G0E/557'));
      assert.ok(targets.includes('#alterations/b-alt-kit-jm'));
    } else if (mode === 'pocket') {
      for (const pdb of ['1T46', '3G0E']) assert.ok(targets.includes('#structures/' + pdb + '/670'));
    } else if (mode === 'loop') {
      assert.ok(targets.includes('#structures/1T46/816'));
      assert.ok(targets.includes('#alterations/b-alt-kit-d816v'));
    }
    await checkPage(page);
  }
  for (const [id, outcome] of [['c-s0033', /24\.7.*16\.7/], ['c-peak', /16\.5.*9\.2/], ['c-pioneer', /15\.6.*9\.2/]]) {
    const card = page.locator('.kit-studies article').filter({has: page.locator('a[href="#trials/' + id + '"]')});
    assert.match(words(await card.innerText()), outcome);
    assert.deepEqual(await attrList(card.locator('[data-cite]'), 'data-cite'), record('trials', id).refs);
  }
  await page.reload();
  assert.equal(await active.getAttribute('data-kit-mode'), 'loop');
  assert.match(await panel.innerText(), /D816V/);
  await panel.locator('a[href="#structures/1T46/816"]').press('Enter');
  assert.match(await page.locator('#site-info').innerText(), /Asp816[\s\S]*ASP 816/);
  await page.goBack();
  await panel.locator('a[href="#alterations/b-alt-kit-d816v"]').press('Enter');
  await page.locator('#record[data-record="b-alt-kit-d816v"]').waitFor();
  const d = record('alterations', 'b-alt-kit-d816v');
  await contains(page, d.disease, d.evidence, d.limitation);

  for (const alias of ['CD117', 'c-KIT']) {
    await route(page, 'receptors', '#receptors-q');
    await page.locator('#receptors-q').fill(alias);
    assert.equal(await page.locator('#receptors-select').inputValue(), 'KIT', alias);
    await page.locator('#record a[href="#kit"]').press('Enter');
    await panel.waitFor();
    assert.equal(await active.getAttribute('data-kit-mode'), 'scf');
  }
}

async function checkNavigation(page) {
  await page.locator('#menu').press('Enter');
  const dialog = page.locator('#overlay');
  await checkPage(page);
  await dialog.locator('a[href="#chapters"]').press('Enter');
  await page.locator('#chapters-q').fill(data.chapters[0].title);
  await page.locator('#reading-list a[href="#chapter/1"]').press('Enter');
  const button = page.locator('[data-section="1"] [data-cite]').first();
  const source = sources.get(await button.getAttribute('data-cite'));
  await button.press('Enter');
  await dialog.waitFor();
  assert.ok(words(await dialog.innerText()).includes(words(source.locator)), source.id);
  assert.equal(await dialog.locator('.external').getAttribute('href'), source.url);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.ok(await focused(button), 'Return focus to the citation');
  await button.press('Enter');
  await dialog.locator('a[href="#sources/' + source.id + '"]').press('Enter');
  await page.locator('#record[data-record="' + source.id + '"]').waitFor();
  await page.locator('#record a[href="#chapter/1/1"]').first().press('Enter');
  await page.locator('[data-section="1"]:focus').waitFor();
  await page.keyboard.press('/');
  const input = page.locator('#find-q');
  assert.ok(await focused(input), 'Search receives keyboard focus');
  await input.fill('1YY9');
  await page.locator('#find-results a[href="#structures/1YY9"]').press('Enter');
  await dialog.waitFor({state: 'hidden'});
  await page.locator('#molecule').waitFor();
  assert.equal(await page.locator('#structures-select').inputValue(), '1YY9');
}

async function checkReading(page) {
  for (const chapter of data.chapters) {
    await route(page, 'chapter/' + chapter.number, '.quiz');
    await contains(page, chapter.title, chapter.takeaway, ...chapter.sections.map(s => s.text));
    for (const [i, section] of chapter.sections.entries()) {
      const cites = page.locator('[data-section="' + (i + 1) + '"] [data-cite]');
      assert.deepEqual(await attrList(cites, 'data-cite'), section.refs);
    }
    const cards = page.locator('.quiz');
    assert.equal(await cards.count(), chapter.quizzes.length);
    for (const [i, q] of chapter.quizzes.entries()) {
      const card = cards.nth(i);
      assert.ok(words(await card.locator('legend').innerText()).includes(words(q.question)));
      const buttons = card.locator('[data-choice]');
      assert.equal(await buttons.count(), q.choices.length);
      for (const [j, choice] of q.choices.entries()) {
        assert.ok(words(await buttons.nth(j).innerText()).includes(words(choice)), q.question);
        await buttons.nth(j).press('Enter');
        assert.equal(await buttons.nth(j).getAttribute('aria-pressed'), 'true');
        const feedback = card.locator('.feedback');
        const headline = j === q.correct ? 'Correct.' : 'Review option ' + String.fromCharCode(65 + q.correct) + '.';
        assert.equal(await feedback.locator('b').innerText(), headline, q.question);
        assert.ok(words(await feedback.innerText()).includes(words(q.explanation)), q.question);
        assert.deepEqual(await attrList(feedback.locator('[data-cite]'), 'data-cite'), q.refs);
      }
    }
    await checkPage(page);
  }
}

async function checkBiology(page) {
  await route(page, 'families/r-family-lmr', '.members');
  await page.locator('.members a[href="#receptors/LMTK2"]').press('Enter');
  await page.locator('#feature').waitFor();
  assert.equal(await page.locator('[data-feature] .tag.membrane').count(), 2);
  await page.locator('#receptors-q').fill('P00533');
  assert.equal(await page.locator('#receptors-select').inputValue(), 'EGFR');
  const phospho = data.features.find(f => f.gene === 'EGFR' && f.start === 1092 && f.kind === 'Modified residue');
  await page.locator('#feature').selectOption(phospho.id);
  assert.equal(await page.locator('#position').inputValue(), '1092');
  assert.equal(await page.locator('#letter-window mark').innerText(), 'Y');
  await contains(page, phospho.label, phospho.evidence);
  await page.locator('#residue').press('ArrowRight');
  assert.equal(await page.locator('#position').inputValue(), '1093');
  await page.locator('#position').fill('492');
  await page.locator('#position').press('Enter');
  await page.locator('#position-details a[href="#structures/1YY9/492"]').press('Enter');
  await page.locator('#site-info').waitFor();
  assert.match(await page.locator('#site-info').innerText(), /Ser492[\s\S]*SER 468/);

  const p = record('pathways', 'b-path-flt3-location');
  await route(page, 'pathways/' + p.id, '.signal');
  assert.equal(await page.locator('.signal svg').getAttribute('aria-label'), p.steps);
  assert.deepEqual(await page.locator('.signal-route li span').allTextContents(), p.steps.split(' → '));
  await contains(page, p.interpretation, p.limitation);
  const x = record('experiments', p.experimentId);
  await page.locator('#record a[href="#experiments/' + x.id + '"]').press('Enter');
  await page.locator('#experiments-select').waitFor();
  await contains(page, x.comparison, x.result, x.limitation);
  const a = record('alterations', 'b-alt-insr-r1201q');
  await route(page, 'alterations/' + a.id, '#alterations-q');
  await contains(page, a.direction, a.model, a.evidence);
}

async function checkCounts(page) {
  await route(page, 'pairs/ERBB2/r-tcga-brca', '#pair-summary');
  for (const membership of ['intersection', 'combined']) {
    await page.locator('[data-member="' + membership + '"]').press('Enter');
    const row = data.pairs.find(r => r.gene === 'ERBB2' && r.cohortId === 'r-tcga-brca' && r.membership === membership);
    for (const field of ['both', 'mutationOnly', 'amplificationOnly', 'neither', 'eligible']) {
      const shown = await page.locator('[data-cell="' + field + '"]').innerText();
      assert.equal(Number(shown.replaceAll(',', '')), row[field], field);
    }
    for (const [name, base] of [['givenCopy', row.amplificationOnly], ['givenSequence', row.mutationOnly]]) {
      await page.locator('#pair-measure').selectOption(name);
      const den = base + row.both;
      const expected = row.both + '/' + den + ' ' + (100 * row.both / den).toFixed(1) + '%';
      assert.ok(words(await page.locator('[data-study="r-tcga-brca"]').innerText()).includes(expected), expected);
      await checkPage(page);
    }
  }
  await page.locator('[data-study="r-tcga-laml"]').press('Enter');
  await page.locator('#pair-gene').selectOption('FLT3');
  await page.locator('#pair-membership').selectOption('intersection');
  const rates = page.locator('#pair-summary .fraction strong');
  assert.deepEqual(await rates.allInnerTexts(), ['0.0%', 'Undefined']);
  await page.locator('#pair-measure').selectOption('givenCopy');
  assert.equal(await page.locator('[data-study="r-tcga-laml"] .bar').count(), 0);
  await page.reload();
  assert.equal(await page.locator('#pair-gene').inputValue(), 'FLT3');
  assert.equal(await page.locator('#pair-measure').inputValue(), 'givenCopy');
  assert.deepEqual(await rates.allInnerTexts(), ['0.0%', 'Undefined']);
}

async function checkCohorts(page, part, parts) {
  await route(page, 'pairs', '#cohort-plot');
  for (const membership of ['intersection', 'combined']) {
    await page.locator('#pair-membership').selectOption(membership);
    for (const [i, receptor] of data.receptors.entries()) {
      if (i % parts !== part) continue;
      await page.locator('#pair-gene').selectOption(receptor.gene);
      const bars = new Map(await page.locator('[data-study]').evaluateAll(items =>
        items.map(b => [b.dataset.study, b.children[1].textContent])));
      const rows = data.pairs.filter(r => r.gene === receptor.gene && r.membership === membership);
      for (const row of rows) {
        const n = row.eligible - row.neither;
        const d = row.eligible;
        const percent = d ? (100 * n / d).toFixed(1) + '%' : 'Undefined';
        assert.equal(bars.get(row.cohortId), n + '/' + d.toLocaleString('en-US') + ' ' + percent, row.id);
      }
    }
  }
}

async function checkStructures(page) {
  const canvas = page.locator('#molecule');
  const pixels = () => canvas.evaluate(c => c.toDataURL());
  await route(page, 'structures/2E9W/381', '#site-info');
  assert.match(await page.locator('#contact-info').innerText(), /ARG A381 NH2.*GLU B386 OE1/);
  await page.locator('#whole').press('Enter');
  const assembly = await pixels();
  await page.locator('.layers [value="scfTrace"]').press('Space');
  assert.ok(await pixels() !== assembly, 'Hiding the stem cell factor backbone should change the drawing');
  assert.ok(await page.locator('.layers [value="partnerTrace"]').isChecked());
  // The reference sequence and the deposited structure use different numbering and may differ in sequence.
  await route(page, 'structures/1S78/318', '#site-info');
  assert.match(await page.locator('#site-info').innerText(), /His318[\s\S]*HIS 296/);
  assert.match(await page.locator('#contact-info').innerText(), /TYR D99B OH/);
  await route(page, 'structures/6LUD/797', '#site-info');
  assert.match(await page.locator('#site-info').innerText(), /Cys797[\s\S]*SER 797/);
  assert.match(await page.locator('#contact-info').innerText(), /3\.127 Å[\s\S]*SER A797 N/);
  await route(page, 'structures/6JXT/865', '#site-info');
  assert.match(await page.locator('#site-info').innerText(), /Glu865[\s\S]*No modeled Cα/);
  await page.locator('#structures-select').selectOption('6LUD');
  assert.equal(await page.locator('#site-position').inputValue(), '865');
  assert.match(await page.locator('#site-info').innerText(), /Glu865[\s\S]*ALA 865/);
  const original = await pixels();
  await canvas.press('ArrowRight');
  assert.ok(await pixels() !== original, 'Rotate the model with the arrow keys');
  const zoom = page.locator('#zoom');
  const initial = await zoom.inputValue();
  await zoom.press('ArrowRight');
  assert.notEqual(await zoom.inputValue(), initial);
  await page.locator('#reset-view').press('Enter');
  assert.equal(await zoom.inputValue(), initial);
  await page.locator('#contact').selectOption('1');
  const contact = read('structures/6LUD').contacts[1];
  assert.equal(await page.locator('#contact-info strong').innerText(), contact.distance.toFixed(3) + ' Å');
  await page.locator('#focus').press('Enter');
  const closeup = await pixels();
  await page.locator('#whole').press('Enter');
  assert.ok(await pixels() !== closeup, 'Whole model and contact view must differ');
  await page.locator('.contact-table summary').press('Enter');
  await page.locator('[data-contact="0"]').press('Enter');
  assert.equal(await page.locator('#contact').inputValue(), '0');
  assert.ok(await focused(canvas));
  await checkPage(page);
}

async function checkInterventions(page) {
  const drug = record('drugs', 't-drug-osimertinib');
  await route(page, 'drugs/' + drug.id + '/t-drug-erlotinib', '#drug-compare');
  await contains(page, drug.inchikey, record('drugs', 't-drug-erlotinib').inchikey);
  const opener = page.locator('[data-enlarge="' + drug.id + '"]');
  await opener.press('Enter');
  const image = page.locator('#overlay img');
  await image.evaluate(img => img.decode());
  const scale = page.locator('#drawing-scale');
  await scale.press('Enter');
  assert.equal(await scale.getAttribute('aria-pressed'), 'true');
  await checkPage(page);
  await page.locator('#close').press('Enter');
  assert.ok(await focused(opener));
  await page.locator('#drug-compare').selectOption('t-drug-trastuzumab');
  assert.ok(await page.locator('[data-drug="t-drug-trastuzumab"] .biologic').isVisible());
  const item = record('resistance', 't-res-epitope');
  await route(page, 'resistance/' + item.id, '#resistance-select');
  await contains(page, item.observation, item.comparison, item.limitation);
  await page.locator('#record a[href="#drugs/' + item.drugId + '"]').press('Enter');
  await page.locator('[data-drug="' + item.drugId + '"]').waitFor();
}

async function checkClinical(page) {
  const example = record('cases', 'c-case-met');
  await route(page, 'cases/' + example.id, '.case-reports');
  assert.deepEqual(await attrList(page.locator('.case-reports a'), 'href'), example.trialIds.map(id => '#trials/' + id));
  await page.locator('.case-answer summary').press('Enter');
  await contains(page, example.interpretation, example.limitation);
  await page.locator('.case-reports a[href="#trials/c-luminosity"]').press('Enter');
  const selector = page.locator('#trials-select');
  await selector.waitFor();
  for (const id of ['c-luminosity', 'c-morpho', 'c-sachi']) {
    const t = record('trials', id);
    await selector.selectOption(id);
    await contains(page, t.biomarker, t.population, t.estimate, t.uncertainty, t.limitation);
    const counts = page.locator('#record .fraction b');
    if (t.total === null) assert.equal(await counts.count(), 0);
    else assert.equal(await counts.innerText(), t.positive + ' / ' + t.total);
  }
  await page.locator('#trials-gene').selectOption('EGFR');
  assert.deepEqual(await attrList(selector.locator('option'), 'value'),
    data.trials.filter(t => t.genes.includes('EGFR')).map(t => t.id));
  await page.locator('#trials-q').fill('no-such-analysis-xyz');
  assert.ok(await selector.isDisabled());
  assert.ok(await page.locator('#record .empty').isVisible());
  await page.locator('[data-clear]').press('Enter');
  assert.ok(await selector.isEnabled());
  for (const id of ['c-action-sevabertinib', 'c-action-tdxd-neo', 'c-action-infigratinib-withdrawal']) {
    const item = record('authorizations', id);
    await route(page, 'authorizations/' + id, '#authorizations-select');
    await contains(page, item.biomarker, item.scope, item.action, item.date);
  }
}

async function checkLearning(page) {
  const control = selector => page.locator(selector);
  const current = () => new URL(page.url()).hash;
  for (const letter of 'ABCD') {
    await route(page, 'paths/' + letter, '[data-path="' + letter + '"]');
    const guide = page.locator('.path-guide');
    for (const lab of data.investigations.filter(l => l.id[0] === letter)) {
      const target = '#lab/' + lab.id;
      assert.equal(await guide.locator('a[href="' + target + '"]').count(), 1);
      assert.equal(await guide.locator('a[href="#chapter/' + lab.chapter + '"]').count(), 1);
    }
  }
  for (const lab of data.investigations) {
    await route(page, 'lab/' + lab.id, '[data-lesson="' + lab.id + '"] .lab-body');
    await contains(page, lab.title, lab.question, lab.action);
    const choices = page.locator('.lab-body select');
    assert.ok(await choices.count(), lab.id);
    const first = choices.first();
    const initial = await first.inputValue();
    await first.selectOption({index:1});
    assert.ok(current().startsWith('#lab/' + lab.id + '/'), current());
    await checkPage(page);
    await page.locator('.lesson-answer summary').press('Enter');
    await contains(page, lab.example, lab.answer, lab.limitation);
    assert.deepEqual(await attrList(page.locator('.lesson-answer [data-cite]'), 'data-cite'), lab.refs);
    await page.locator('#lesson-reset').press('Enter');
    assert.equal(current(), '#lab/' + lab.id);
    assert.equal(await first.inputValue(), initial);
    assert.equal(await page.locator('.lesson-answer[open]').count(), 0);
  }
  await route(page, 'lab/A1/marrow/gut', '#bio-sender');
  assert.equal(await page.locator('.lab-body').getAttribute('data-match'), 'false');
  await control('#bio-receiver').selectOption('marrow');
  assert.equal(await page.locator('.lab-body').getAttribute('data-match'), 'true');
  await route(page, 'lab/B1/2E9W/446', '#bio-position');
  assert.equal(await control('#bio-position').inputValue(), '446');
  await route(page, 'lab/B4/area/15', '#bio-until');
  await contains(page, '12.5');
  await control('#bio-until').selectOption('5');
  await contains(page, '2.5');
  await route(page, 'lab/C1/MET/function', '#cancer-level');
  await contains(page, record('alterations','b-alt-met-ex14').evidence);
  await route(page, 'lab/C2/gist/study', '#cancer-stage');
  await contains(page, '35 and 38', record('trials','c-s0033').estimate);
  await route(page, 'lab/C3', '#overlap-answer');
  assert.equal(await control('#overlap-answer').innerText(), '6 / 29 · 20.7%');
  await control('#cancer-given').selectOption('amplification');
  assert.equal(await control('#overlap-answer').innerText(), '6 / 122 · 4.9%');
  await control('#cancer-list').selectOption('combined');
  assert.equal(await control('#overlap-answer').innerText(), '6 / 118 · 5.1%');
  assert.equal(current(), '#lab/C3/ERBB2/combined/amplification');
  await page.reload();
  assert.equal(await control('#overlap-answer').innerText(), '6 / 118 · 5.1%');
  const source = page.locator('.lab-body [data-cite]').first();
  await source.press('Enter');
  await page.locator('#overlay[open] .external').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await focused(source));
  await page.locator('.cancer-scene a[href^="#pairs/"]').press('Enter');
  assert.equal(await control('#pair-membership').inputValue(), 'combined');
  assert.equal(await control('#pair-measure').inputValue(), 'givenCopy');
  await page.goBack();
  await contains(page, '5.1%');
  await control('#cancer-given').selectOption('sequence');
  await control('#cancer-list').selectOption('intersection');
  await control('#cancer-gene').selectOption('EPHA8');
  await contains(page, '0 / 0 · Undefined');
  await control('#cancer-given').selectOption('amplification');
  await contains(page, '0 / 1 · 0.0%');
  await route(page, 'lab/C4/B/start', '#cancer-time');
  await contains(page, 'no baseline specimen');
  await control('#cancer-time').selectOption('progression');
  await contains(page, 'activation-segment change');
  await route(page, 'lab/D1', '#pharm-time');
  await contains(page, '18.39%', '45.24%');
  await control('#pharm-time').press('Home');
  await contains(page, '50.00%');
  await route(page, 'lab/D2/cetuximab/external', '#pharm-agent');
  assert.equal(await control('#pharm-agent').inputValue(), 'cetuximab');
  await route(page, 'lab/D3/2/unknown', '#pharm-tissue');
  assert.equal(await control('#pharm-hour').inputValue(), '2');
  assert.equal(await control('#pharm-tissue').inputValue(), 'unknown');
  await route(page, 'lab/D4/untreated/c-s0033', '#pharm-claim');
  await control('#pharm-insufficient').press('Enter');
  assert.equal(await control('#pharm-grade').getAttribute('data-correct'), 'true');
  await control('#pharm-claim').selectOption('progression');
  await control('#pharm-study').selectOption('c-peak');
  await control('#pharm-match').press('Enter');
  assert.equal(await control('#pharm-grade').getAttribute('data-correct'), 'true');
  await contains(page, record('trials','c-peak').estimate);
  await route(page, 'lab/Z9', '.learning-menu');
  await contains(page, 'could not be found');
  await page.keyboard.press('/');
  await page.locator('#find-q').fill('turn the denominator around');
  await page.locator('#find-results a[href="#lab/C3"]').press('Enter');
  await page.locator('#overlap-answer').waitFor();
  await checkPage(page);
}

async function smoke(page) {
  await checkOpening(page);
  await checkKIT(page);
  await checkNavigation(page);
  await checkBiology(page);
  await checkCounts(page);
  await checkStructures(page);
  await checkInterventions(page);
  await checkClinical(page);
  await checkLearning(page);
  await route(page, 'downloads', 'a[download]');
}

// Exercise long labels at every width and distribute the full directory sweep across the four contexts.
async function checkDirectories(page, part, parts) {
  for (const name of [...browsers, 'structures']) {
    const picker = page.locator('#' + name + '-select');
    await route(page, name, '#' + name + '-select');
    const rows = name === 'structures' ? data.complexes : data[name];
    const longest = await picker.evaluate(s => [...s.options].sort((a, b) => b.text.length - a.text.length)[0].value);
    for (const [i, row] of rows.entries()) {
      const value = name === 'structures' ? row.pdb : key(name, row);
      if (i % parts !== part && value !== longest) continue;
      await picker.selectOption(value);
      assert.equal(await page.locator('#view [data-record]').getAttribute('data-record'), row.id);
      if (name === 'sources') {
        assert.equal(await page.locator('#record .external').getAttribute('href'), row.url);
        assert.ok(await page.locator('#record .results a').count(), row.id + ' has no backlinks');
      } else {
        const cited = await attrList(page.locator('#view [data-cite]'), 'data-cite');
        for (const id of row.refs) assert.ok(cited.includes(id), row.id + ' is missing ' + id);
      }
      if (name === 'receptors') {
        const annotations = data.features.filter(f => f.gene === row.gene);
        assert.deepEqual(await attrList(page.locator('[data-feature]'), 'data-feature'), annotations.map(f => f.id));
        assert.equal(await page.locator('.sequence code').textContent(), row.sequence);
      }
      if (name === 'drugs' && row.structure) {
        const image = page.locator('[data-drug="' + row.id + '"] img');
        const png = fs.readFileSync(path.join(root, 'data/structures', row.structure));
        assert.ok(Buffer.from((await image.getAttribute('src')).split(',')[1], 'base64').equals(png), row.id);
      }
      if (name === 'structures') {
        await contains(page, row.teaching, row.mapping);
        const model = read('structures/' + row.pdb);
        assert.deepEqual(await page.locator('[data-contact]').allTextContents(),
          model.contacts.map(c => c.distance.toFixed(3)), row.pdb);
      }
      await checkPage(page);
    }
  }
}

async function checkDownloads(page, part, parts) {
  const tables = [...Object.keys(data), 'quizzes'];
  const names = [...tables.map(name => name + '.csv'), 'RTK-evidence.zip', 'RTK-examples.zip', 'RTK-reference-guide.pdf'].sort();
  assert.deepEqual((await attrList(page.locator('a[download]'), 'download')).sort(), names);
  for (const [i, name] of names.entries()) {
    const file = path.join(root, 'output', name.endsWith('.pdf') ? 'pdf' : 'data', name);
    const expected = fs.readFileSync(file);
    const link = page.locator('a[download="' + name + '"]');
    const href = await link.getAttribute('href');
    assert.ok(href.startsWith('data:') && Buffer.from(href.split(',')[1], 'base64').equals(expected), name);
    // A fresh Chrome context for each group avoids automatic-download throttling.
    if (i % parts !== part) continue;
    const [saved] = await Promise.all([page.waitForEvent('download'), link.press('Enter')]);
    assert.equal(saved.suggestedFilename(), name);
    assert.ok(fs.readFileSync(await saved.path()).equals(expected), name);
    await saved.delete();
  }
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rtk-offline-'));
  try {
    const file = path.join(directory, 'review.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    const widths = [1280, 320, 390, 768];
    for (const [part, width] of widths.entries()) {
      const mobile = width < 768;
      const page = await browser.newPage({viewport: {width, height: 840}, offline: true, acceptDownloads: true,
        isMobile: mobile, hasTouch: mobile});
      const errors = [];
      page.setDefaultTimeout(7000);
      page.on('pageerror', e => errors.push(e.message));
      page.on('requestfailed', r => errors.push(r.url().slice(0, 100)));
      page.on('request', r => {
        if (!r.url().startsWith('data:') && r.url().split('#')[0] !== pathToFileURL(file).href) errors.push(r.url());
      });
      await page.goto(pathToFileURL(file).href);
      await page.keyboard.press('Tab');
      assert.ok(await focused(page.locator('.skip')));
      await page.keyboard.press('Enter');
      assert.ok(await focused(page.locator('#view')));
      if (mobile) {
        await page.locator('[data-test-mode="copy"]').tap();
        await page.locator('.rtk-zoom').tap();
        await checkPage(page);
        await page.locator('.rtk-zoom').tap();
      }
      await smoke(page);
      await checkDownloads(page, part, widths.length);
      if (width === 320 || width === 1280) await checkReading(page);
      await checkCohorts(page, part, widths.length);
      await checkDirectories(page, part, widths.length);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS offline RTK atlas at ' + width + ' px');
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
