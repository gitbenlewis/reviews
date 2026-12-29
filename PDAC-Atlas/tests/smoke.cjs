'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const data = {};
for (const name of ['biology', 'clinical', 'models', 'cohorts', 'teaching']) {
  const file = JSON.parse(fs.readFileSync(path.join(root, 'data', name + '.json'), 'utf8'));
  for (const [key, rows] of Object.entries(file)) (data[key] ??= []).push(...rows);
}
data.chapters.sort((a, b) => a.number - b.number);
const record = (table, id) => data[table].find(row => row.id === id);
const words = s => s.replace(/\s+/g, ' ').trim();
const attrList = (nodes, name) => nodes.evaluateAll((els, key) => els.map(el => el.getAttribute(key)), name);
const focused = node => node.evaluate(el => el === document.activeElement);
const percent = (n, d) => d ? (100 * n / d).toFixed(1) + '%' : 'Unavailable';
const directories = ['assays', 'subtypes', 'trials', 'drugs', 'actions', 'sources'];

const labIds = ['evolution', 'structures', 'cohorts', 'purity', 'expression', 'spatial', 'liquid', 'trials'];
const number = n => n.toLocaleString('en-US');
const fraction = (n, d) => number(n) + ' / ' + number(d);
const rate = (n, d) => fraction(n, d) + ' · ' + percent(n, d);

// The reader combines citations for the same URL. Keep every contributing locator for comparison.
const sources = new Map(), byURL = new Map(), canonical = new Map();
for (const row of data.sources) {
  if (!byURL.has(row.url)) {
    byURL.set(row.url, row.id);
    sources.set(row.id, {...row, locators: []});
  }
  const key = byURL.get(row.url);
  canonical.set(row.id, key);
  sources.get(key).locators.push(row.locator);
}

// A stale hash may quietly display the first item. Check destinations against the input files.
const links = new Set(['#view', '#chapters', '#downloads', '#labs',
  'https://github.com/cBioPortal/datahub', 'https://opendatacommons.org/licenses/odbl/1-0/', ...byURL.keys()]);
for (const page of ['home', 'sites', 'specimens', 'variants', 'pathways', 'cases', ...directories]) {
  links.add('#' + page);
  const rows = page === 'sources' ? sources.values() : data[page === 'home' ? 'sites' : page];
  for (const row of rows) {
    const url = '#' + page + '/' + row.id;
    links.add(url);
    if (page === 'cases') row.stages.forEach((_, i) => links.add(url + '/' + (i + 1)));
  }
}
for (const c of data.chapters) {
  const url = '#chapter/' + c.number;
  links.add(url).add(url + '/check');
  c.sections.forEach((_, i) => links.add(url + '/' + (i + 1)));
}

for (const folder of ['Ras-atlas', 'RTK-Atlas', 'FTI-Atlas', 'p53-atlas']) {
  links.add('https://gitbenlewis.github.io/reviews/' + folder + '/');
}
const layers = {
  ducts: ['bile', 'b-duct', 'opening', 'duodenum', 'spleen'],
  vessels: ['portal', 'splenic-artery', 'splenic-vein', 'smv', 'sma']
};
for (const prefix of ['#sites/', '#home/']) {
  for (const landmark of Object.values(layers).flat()) links.add(prefix + landmark);
  links.add(prefix + 'b-duct/ducts');
}
for (const id of labIds) links.add('#labs/' + id);
for (const row of data.exercises) links.add('#downloads/' + row.id);
for (const row of data.purity) links.add('#labs/purity/' + row.id);
for (const row of data.trials) {
  const url = '#labs/trials/' + row.id;
  links.add(url);
  for (const other of data.trials) if (other.registry === row.registry) links.add(url + '/' + other.id);
}
for (const row of data.measurements) {
  const url = '#labs/structures/' + row.pdb + '/' + row.position;
  links.add(url);
  if (row.target !== row.nucleotide) links.add(url + '/nucleotide');
}
for (const row of data.cohorts) links.add('#labs/cohorts/' + row.id);
for (const row of data.counts) for (const measure of ['sequence', 'paired', 'copy']) {
  links.add('#labs/cohorts/' + row.subsetId + '/' + row.gene + '/' + measure);
}
for (const row of data.alleles) links.add('#labs/cohorts/' + row.subsetId + '/' + row.allele + '/allele');
for (const row of data.dosage) links.add('#labs/cohorts/' + row.subsetId + '/' + (row.genomeDoubled === 'true' ? 'wgd' : 'nonwgd') + '/dosage');

async function checkPage(page) {
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    clipped: [...document.querySelectorAll('select, dialog[open] input')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width && (rect.left < -1 || rect.right > innerWidth + 1);
    }).map(el => el.id),
    unsafe: [...document.querySelectorAll('a[href^="https:"]')]
      .filter(a => a.target !== '_blank' || !a.relList.contains('noopener')).map(a => a.href),
    hrefs: [...document.querySelectorAll('a:not([download])')].map(a => a.getAttribute('href')),
    refs: [...document.querySelectorAll('[data-cite]')].map(b => b.dataset.cite)
  }));
  const where = page.viewportSize().width + ' px ' + page.url();
  assert.ok(state.overflow <= 1, 'Horizontal overflow of ' + state.overflow + ' px at ' + where);
  assert.deepEqual(state.clipped, [], where);
  assert.deepEqual(state.unsafe, [], where);
  for (const href of state.hrefs) assert.ok(links.has(href), 'Unknown link ' + href + ' at ' + where);
  for (const id of state.refs) assert.ok(sources.has(id), 'Unknown source ' + id + ' at ' + where);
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

async function contains(node, ...values) {
  const text = words(await node.innerText());
  for (const value of values) {
    assert.ok(text.includes(words(value)), 'Missing ' + value.slice(0, 90) + ' at ' + node.page().url());
  }
}

async function checkRefs(node, record) {
  const cited = await attrList(node.locator('[data-cite]'), 'data-cite');
  for (const id of record.refs) assert.ok(cited.includes(canonical.get(id)), 'Missing ' + id + ' in ' + node.page().url());
}

// Catalog integration exercises a short connected path on an already open page.
async function smoke(page) {
  await page.locator('[data-site="b-uncinate"]').click();
  await page.locator('#site-result a[href="#sites/b-uncinate"]').click();
  await contains(page.locator('.site-notes'), record('sites', 'b-uncinate').clue);
  await page.keyboard.press('/');
  const query = page.locator('#find-q');
  await query.fill('b-g12d');
  await query.press('Enter');
  await page.locator('#variant[data-record="b-g12d"] a[href="#labs/structures/7RPZ/12"]').click();
  await contains(page.locator('#lab-reading'), 'ASP12', 'MRTX1133', '2.70 Å');
  await page.locator('#lab-target').selectOption('nucleotide');
  await contains(page.locator('#lab-reading'), 'GDP', '3.83 Å');
  await page.locator('#menu').click();
  await page.locator('#overlay a[href="#trials"]').click();
  await page.locator('#trials-select').selectOption('c-rasolute');
  await contains(page.locator('#record'), record('trials', 'c-rasolute').endpoint);
  await checkPage(page);
}

async function checkNavigation(page, mobile) {
  await page.keyboard.press('Tab');
  assert.ok(await focused(page.locator('.skip')));
  await page.keyboard.press('Enter');
  assert.ok(await focused(page.locator('#view')));
  const opening = page.locator('#site-result');
  await contains(opening, record('sites', 'b-head').pattern);
  const uncinate = page.locator('[data-site="b-uncinate"]');
  if (mobile) await uncinate.tap();
  else await uncinate.press('Enter');
  await contains(opening, record('sites', 'b-uncinate').pattern);
  const note = opening.locator('[data-cite]').first();
  const source = sources.get(await note.getAttribute('data-cite'));
  await note.press('Enter');
  await contains(page.locator('#overlay'), source.title, ...source.locators);
  assert.equal(await page.locator('#overlay .source-record a').getAttribute('href'), source.url);
  await checkPage(page);
  await page.keyboard.press('Escape');
  assert.ok(await focused(note));
  await note.press('Enter');
  await page.locator('#overlay a[href="#sources/' + source.id + '"]').click();
  const backlink = page.locator('#record a[href="#sites/b-uncinate"]');
  await backlink.click();
  await page.locator('.site-notes').waitFor();
  for (const site of data.sites) {
    await page.locator('[data-site="' + site.id + '"]').click();
    assert.equal(await page.locator('[data-marker][aria-pressed=true]').getAttribute('data-marker'), site.id);
    await contains(opening, site.name, site.pattern, site.comparison, site.limitation);
    await checkRefs(opening, site);
    await checkPage(page);
  }

  for (const [name, landmarks] of Object.entries(layers)) {
    await page.locator('[data-layer="' + name + '"]').click();
    assert.deepEqual(await attrList(page.locator('[data-marker]'), 'data-marker'), landmarks);
    for (const key of landmarks) {
      const button = page.locator('[data-marker="' + key + '"]');
      await button.click();
      if (key === 'b-duct') {
        assert.equal(new URL(page.url()).hash, '#sites/b-duct/ducts');
        await page.reload();
      }
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('[data-layer][aria-pressed=true]').getAttribute('data-layer'), name);
      await checkPage(page);
    }
  }
  await page.locator('#find').press('Enter');
  const query = page.locator('#find-q');
  assert.ok(await focused(query));
  await query.fill('NoMatchingTerm0999');
  assert.equal(await page.locator('#find-results a').count(), 0);
  await query.fill('KRAS');
  const before = await page.locator('#find-results a').count();
  await page.locator('#find-more').press('Enter');
  assert.ok(await page.locator('#find-results a').count() > before);
  assert.ok(await focused(page.locator('#find-results a').nth(before)));
  await checkPage(page);
  await page.keyboard.press('Escape');
  assert.ok(await focused(page.locator('#find')));
  await page.locator('.brand').click();
  await page.locator('.atlas-front.start').waitFor();
}

async function checkQuiz(box, quiz) {
  await contains(box.locator('legend'), quiz.question);
  const buttons = box.locator('[data-choice]');
  const labels = await buttons.allTextContents();
  assert.equal(labels.length, quiz.choices.length);
  quiz.choices.forEach((text, n) => assert.ok(words(labels[n]).includes(words(text))));
  const feedback = box.locator('.feedback');
  const wrong = (quiz.correct + 1) % quiz.choices.length;
  for (const index of [wrong, quiz.correct]) {
    await buttons.nth(index).press('Enter');
    assert.deepEqual(await attrList(box.locator('[aria-pressed=true]'), 'data-choice'), [String(index)]);
    await contains(feedback, index === quiz.correct ? 'Correct.' : 'Review option ' + String.fromCharCode(65 + quiz.correct), quiz.explanation);
    await checkRefs(feedback, quiz);
  }
}

async function checkReading(page, include) {
  await route(page, 'chapters', '#reading-list');
  const search = page.locator('#chapters-q');
  const first = data.chapters[0];
  await search.fill(first.title);
  await page.locator('#reading-list a[href="#chapter/1"]').click();
  const outline = page.locator('.mobile-outline summary');
  await page.locator('#chapter-select').waitFor();
  if (await outline.isVisible()) await outline.click();
  await page.locator('a[href="#chapter/1/check"]:visible').click();
  await page.waitForFunction(() => document.activeElement.dataset.section === 'check');
  for (const [i, c] of data.chapters.entries()) {
    if (!include(i)) continue;
    await route(page, 'chapter/' + c.number + '/1', '[data-section="1"]');
    assert.ok(await focused(page.locator('[data-section="1"]')));
    assert.equal(await page.locator('#chapter-select').inputValue(), String(c.number));
    await contains(page.locator('article'), c.title, c.question, c.takeaway);
    const sections = await page.locator('[data-section]:not([data-section=check])').evaluateAll(els =>
      els.map(el => ({text: el.innerText, cites: [...el.querySelectorAll('[data-cite]')].map(b => b.dataset.cite)})));
    assert.equal(sections.length, c.sections.length);
    for (const [n, section] of c.sections.entries()) {
      assert.ok(words(sections[n].text).includes(words(section.text)), section.title);
      assert.deepEqual(sections[n].cites, [...new Set(section.refs.map(k => canonical.get(k)))], section.title);
    }
    for (const [n, q] of c.quizzes.entries()) await checkQuiz(page.locator('.quiz').nth(n), q);
    await checkPage(page);
  }
  for (const [i, row] of data.specimens.entries()) {
    if (!include(i)) continue;
    await route(page, 'specimens/' + row.id, '#specimen-question[data-record="' + row.id + '"]');
    await contains(page.locator('.specimen-label'), row.presentation, row.findings);
    await checkQuiz(page.locator('.quiz'), row);
    await checkPage(page);
  }
}

async function checkCases(page, include) {
  await route(page, 'cases', '.case-directory');
  assert.deepEqual(await attrList(page.locator('.case-directory a'), 'href'), data.cases.map(r => '#cases/' + r.id));
  for (const [i, row] of data.cases.entries()) {
    if (!include(i)) continue;
    const path = 'cases/' + row.id;
    await route(page, path, '#case-stage');
    const panel = page.locator('#case-stage');
    assert.match(await panel.textContent(), /Fictional case/);
    for (const [n, s] of row.stages.entries()) {
      if (n) await panel.locator('[data-next]').click();
      assert.equal(await page.locator('[aria-current=step]').getAttribute('data-stage'), String(n + 1));
      assert.equal(await panel.locator('details[open]').count(), 0);
      await contains(panel, s.time, s.observation);
      await panel.locator('summary').press('Enter');
      await contains(panel, s.interpretation);
      await checkRefs(panel, row);
      await checkPage(page);
    }
    await contains(panel, row.conclusion, row.limitation);
    await panel.locator('[data-back]').click();
    await contains(panel, row.stages.at(-2).observation);
    await page.locator('[data-stage]').last().click();
    assert.equal(new URL(page.url()).hash, '#' + path + '/' + row.stages.length);
    await panel.locator('[data-reset]').click();
    await contains(panel, row.stages[0].observation);
  }
}

async function checkMolecular(page) {
  await route(page, 'variants', '#variant');
  await page.locator('[data-gene="GNAS"]').click();
  await page.locator('[data-variant="b-r201h"]').click();
  assert.equal(await page.locator('#variants-select').inputValue(), 'b-r201h');
  for (const v of data.variants) {
    await page.locator('#variants-select').selectOption(v.id);
    assert.equal(await page.locator('[data-variant][aria-pressed=true]').getAttribute('data-variant'), v.id);
    assert.equal(await page.locator('button[data-gene][aria-pressed=true]').getAttribute('data-gene'), v.gene);
    const change = v.gene === 'KRAS' && v.region.match(/c\.(34|35)G>([A-Z])/);
    if (change) {
      assert.equal(await page.locator('.codon strong').textContent(), change[0]);
      const bases = [...'GGT'];
      bases[Number(change[1]) - 34] = change[2];
      assert.deepEqual(await page.locator('.codon code').allTextContents(), ['GGT', bases.join('')]);
      const models = data.structures.filter(m => m.allele === v.alteration);
      assert.deepEqual((await attrList(page.locator('#variant a[href^="#labs/structures/"]'), 'href')).sort(),
        models.map(m => '#labs/structures/' + m.pdb + '/12').sort());
    } else assert.equal(await page.locator('.codon').count(), 0);
    const article = page.locator('#variant');
    await contains(article, v.alteration, v.region, v.evidence, v.limitation);
    await checkRefs(article, v);
    await checkPage(page);
  }
  await route(page, 'pathways', '#pathway');
  for (const p of data.pathways) {
    const button = page.locator('[data-path="' + p.id + '"]');
    if (await button.isVisible()) await button.click();
    else await page.locator('#pathways-select').selectOption(p.id);
    assert.equal(await page.locator('#pathways-select').inputValue(), p.id);
    assert.deepEqual(await page.locator('.path-strip li b').allTextContents(), p.steps);
    assert.equal(await page.locator('.path-strip li svg').count(), p.steps.length);
    const article = page.locator('#pathway');
    await contains(article, p.model, p.evidence, p.limitation);
    await checkRefs(article, p);
    await checkPage(page);
  }
}

async function checkDirectories(page, include) {
  const body = page.locator('#record');
  for (const name of directories) {
    await route(page, name, '#' + name + '-select');
    const picker = page.locator('#' + name + '-select');
    const rows = name === 'sources' ? [...sources.values()] : data[name];
    const ids = await attrList(picker.locator('option'), 'value');
    assert.deepEqual(ids.sort(), rows.map(r => r.id).sort(), name);
    const longest = await picker.evaluate(s => [...s.options].sort((a,b) => b.text.length - a.text.length)[0].value);
    for (const [i, row] of rows.entries()) {
      if (!include(i) && row.id !== longest) continue;
      await picker.selectOption(row.id);
      assert.equal(await body.getAttribute('data-record'), row.id);
      assert.equal(new URL(page.url()).hash, '#' + name + '/' + row.id);
      if (name === 'sources') {
        await contains(body, row.title, row.author, String(row.year), ...row.locators);
        assert.equal(await body.locator('.source-record a').getAttribute('href'), row.url);
        assert.ok(await body.locator('.results a').count(), 'No backlinks to ' + row.id);
      } else {
        await checkRefs(body, row);
        await contains(body, row.limitation);
        if (name === 'trials') {
          await contains(body, row.study, row.registry, row.design, row.population, row.biomarker, row.regimen,
            row.comparator, row.assessment, row.endpoint, row.estimate, row.uncertainty, row.cutoff, row.safety);
          const linked = /^NCT\d{8}$/.test(row.registry)
            ? data.trials.filter(r => r.id !== row.id && r.registry === row.registry) : [];
          assert.deepEqual(await attrList(body.locator('a[href^="#labs/trials/"]'), 'href'),
            ['#labs/trials/' + row.id, ...linked.map(r => '#labs/trials/' + row.id + '/' + r.id)]);
          const count = body.locator('.response-count');
          assert.equal(await count.count(), row.positive === null ? 0 : 1);
          if (row.positive !== null) await contains(count, row.positive + ' / ' + row.total);
          assert.equal(await body.locator('.planned').count(), /\bprotocol\b/i.test(row.design) ? 1 : 0);
        }
        if (name === 'actions') await contains(body, row.date, row.regimen, row.scope, row.evidence);
        if (name === 'drugs') await contains(body, row.name, row.mechanism, row.safety, row.context);
        if (name === 'assays') await contains(body, row.material, row.observation, row.interpretation);
        if (name === 'subtypes') await contains(body, row.mechanism, row.assay, row.context);
      }
      await checkPage(page);
    }
    const filter = page.locator('#' + name + '-q');
    await filter.fill('NoMatchingTerm0999');
    assert.ok(await picker.isDisabled());
    assert.ok(await body.locator('.empty').isVisible());
    await page.locator('[data-clear]').click();
    assert.ok(await focused(filter));
    assert.equal(await picker.locator('option').count(), rows.length);
  }
  await route(page, 'trials/c-rasolute', '#record[data-record="c-rasolute"]');
  const target = record('trials', 'c-rasolute');
  await page.locator('#trials-setting').selectOption(target.setting);
  await page.locator('#trials-phase').selectOption(target.phase);
  await page.locator('#trials-q').fill('RASolute');
  const options = await attrList(page.locator('#trials-select option'), 'value');
  assert.ok(options.includes(target.id));
  for (const id of options) {
    const row = record('trials', id);
    assert.equal(row.setting, target.setting);
    assert.equal(row.phase, target.phase);
  }
  await checkPage(page);
}

async function checkDownloads(page, include) {
  await route(page, 'downloads', '.download-grid');
  await contains(page.locator('.download-grid aside'), 'fictional', 'Open Database License');
  const csv = [...Object.keys(data), 'quizzes'].map(key => key + '.csv');
  const names = ['PDAC-reference-guide.pdf', 'PDAC-evidence.zip', 'PDAC-examples.zip', ...csv];
  assert.deepEqual((await attrList(page.locator('a[download]'), 'download')).sort(), [...names].sort());
  for (const [i, name] of names.entries()) {
    if (!include(i)) continue;
    const output = path.join(root, 'output', name.endsWith('.pdf') ? 'pdf' : 'data', name);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('a[download="' + name + '"]').click()
    ]);
    assert.equal(download.suggestedFilename(), name);
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(output)), 'Download differs from ' + name);
  }

  for (const [i, row] of data.exercises.entries()) {
    if (!include(i)) continue;
    const box = page.locator('[data-exercise="' + row.id + '"]');
    await route(page, 'downloads/' + row.id, 'details[open]');
    await contains(box, row.question, row.method, row.interpretation);
    await checkRefs(box, row);
    await box.locator(':scope > summary').press('Enter');
    assert.equal(new URL(page.url()).hash, '#downloads');
  }
}

// Recompute the minimum from the local heavy atoms. A missing site has no pair.
function checkGeometry(entry, model, row, nt) {
  const target = nt ? model.nucleotide : model.ligand;
  const site = model.sites[row.position];
  const distance = nt ? row.nucleotideDistance : row.distance;
  const aa = nt ? row.nucleotideProteinAtom : row.proteinAtom;
  const atom = nt ? row.nucleotideAtom : row.ligandAtom;
  assert.equal(target.unit, nt ? entry.nucleotide : entry.component);
  assert.equal(site?.unit ?? '', row.observed);
  if (!site) {
    assert.deepEqual([distance, aa, atom], [null, '', '']);
    return;
  }
  let nearest = Infinity, selected;
  for (const a of site.atoms) for (const b of target.atoms) {
    const d = Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5]);
    nearest = Math.min(nearest, d);
    if (a[1] === aa && b[1] === atom) selected = d;
  }
  assert.equal(selected, nearest, row.id);
  // Atom coordinates carry five decimals and the table gives three.
  assert.ok(Math.abs(nearest - distance) < 0.00052, row.id);
}

async function checkStructures(page, include) {
  await route(page, 'labs/structures/5US4/61', '#lab-reading');
  const picker = page.locator('#lab-pdb'), site = page.locator('#lab-site'), target = page.locator('#lab-target');
  const focus = page.locator('#lab-focus'), reading = page.locator('#lab-reading');
  const canvas = page.locator('#lab-model'), zoom = page.locator('#lab-zoom');
  assert.deepEqual(await attrList(picker.locator('option'), 'value'), data.structures.map(s => s.pdb));
  await contains(reading, 'Unavailable', 'no modeled coordinates');
  assert.ok(await focus.isDisabled());
  const peers = page.locator('#lab-peers');
  await contains(peers.locator('[aria-current=true]'), 'Missing', '—');
  await peers.locator('a[href="#labs/structures/7RPZ/61/nucleotide"]').click();
  await page.locator('#lab-pdb option:checked[value="7RPZ"]').waitFor({state: 'attached'});
  assert.equal(await site.inputValue(), '61');
  assert.equal(await target.inputValue(), 'nucleotide');
  await target.selectOption('drug');
  await site.selectOption('12');
  await page.reload();
  assert.equal(await site.inputValue(), '12');
  assert.equal(await target.inputValue(), 'drug');
  const pixels = () => canvas.evaluate(c => {
    const bytes = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 8) sum += bytes[i];
    return sum;
  });
  const initial = await pixels();
  await canvas.press('ArrowLeft');
  assert.notEqual(await pixels(), initial);
  await canvas.press('=');
  assert.equal(await zoom.inputValue(), '110');
  await canvas.press('Home');
  assert.equal(await zoom.inputValue(), '100');
  await focus.click();
  assert.equal(await focus.getAttribute('aria-pressed'), 'true');
  assert.notEqual(await pixels(), initial);
  const close = await pixels();
  await page.locator('#lab-left').click();
  assert.notEqual(await pixels(), close);
  await page.locator('#lab-right').click();
  await zoom.press('End');
  assert.equal(await zoom.inputValue(), '320');
  await page.locator('#lab-reset').click();
  assert.equal(await zoom.inputValue(), '100');
  assert.equal(await focus.getAttribute('aria-pressed'), 'false');
  for (const [i, entry] of data.structures.entries()) {
    if (!include(i)) continue;
    const model = JSON.parse(fs.readFileSync(path.join(root, 'data', 'structures', entry.pdb + '.json'), 'utf8'));
    const rows = data.measurements.filter(r => r.pdb === entry.pdb);
    await picker.selectOption(entry.pdb);
    assert.equal(await target.isDisabled(), !entry.drug);
    assert.deepEqual(await attrList(site.locator('option'), 'value'), rows.map(r => String(r.position)));
    await checkRefs(reading, entry);
    if (entry.partnerLength) await contains(reading, 'Cyclophilin A');
    for (const mode of entry.drug ? ['drug', 'nucleotide'] : ['nucleotide']) {
      if (entry.drug) await target.selectOption(mode);
      assert.equal(await target.inputValue(), mode);
      const nt = mode === 'nucleotide';
      for (const row of rows) {
        checkGeometry(entry, model, row, nt);
        await site.selectOption(String(row.position));
        const d = nt ? row.nucleotideDistance : row.distance;
        const measured = d === null ? 'Unavailable' : d.toFixed(2) + ' Å';
        assert.equal(await reading.locator('.l-big').textContent(), measured, row.id);
        assert.equal(await focus.isDisabled(), d === null);
        const aa = nt ? row.nucleotideProteinAtom : row.proteinAtom;
        const ligand = nt ? row.nucleotideAtom : row.ligandAtom;
        const caption = await canvas.getAttribute('aria-label');
        assert.ok(caption.includes(d === null ? 'no pair to draw' : measured), row.id);
        if (d !== null) {
          await contains(reading, row.observed + row.position, nt ? entry.nucleotide : entry.drug,
            'KRAS ' + aa + ' to ' + (nt ? row.nucleotide : row.target) + ' ' + ligand);
        }
      }
      await checkPage(page);
    }
  }
}

const option = (page, id) => page.locator('[data-option="' + id + '"]');

async function checkCohorts(page, include) {
  await route(page, 'labs/cohorts', '#lab-group');
  const results = page.locator('#lab-counts');
  const group = page.locator('#lab-group');
  const measure = page.locator('#lab-measure');
  const feature = page.locator('#lab-feature');
  const rates = results.locator('.l-rate > div > span');
  assert.deepEqual(await attrList(group.locator('option'), 'value'), data.subsets.map(s => s.id));
  for (const study of data.cohorts) {
    await option(page, study.id).click();
    await contains(page.locator('#l-description'), study.scope, study.basis);
    await checkRefs(page.locator('#l-description'), study);
    assert.equal(await group.isVisible(), study.id === 'g-msk');
    if (study.id !== 'g-msk') {
      const rows = data.contrasts.filter(c => c.cohortId === study.id);
      assert.deepEqual(await results.locator('.l-big').allTextContents(), rows.map(r =>
        r.numerator === null ? r.reportedPercent + '%' : rate(r.numerator, r.denominator)));
      for (const [i, row] of rows.entries()) {
        const box = results.locator('.l-panel').nth(i);
        await contains(box, row.measure, row.interpretation);
        await checkRefs(box, row);
      }
    }
    await checkPage(page);
  }
  await option(page, 'g-msk').click();
  // A browser can throttle history writes. The selected quantity must still change.
  await page.evaluate(() => {
    history.replaceState = () => {
      delete history.replaceState;
      throw new DOMException('History throttled', 'SecurityError');
    };
  });
  await measure.selectOption('copy');
  await contains(results, 'Extreme copy codes');
  assert.ok(await page.evaluate(() => !Object.hasOwn(history, 'replaceState')));
  await measure.selectOption('sequence');
  assert.equal(new URL(page.url()).hash, '#labs/cohorts/g-msk-all/KRAS/sequence');
  await results.locator('summary').press('Enter');
  await contains(results, 'KRAS_VARIANT', 'KRAS_MUT_DOSAGE', 'KRAS_MUT_GAINED');
  for (const [i, sub] of data.subsets.entries()) {
    if (!include(i)) continue;
    await group.selectOption(sub.id);
    const rows = data.counts.filter(r => r.subsetId === sub.id);
    const n = sub.specimens;
    for (const key of ['sequence', 'paired', 'copy']) {
      await measure.selectOption(key);
      assert.deepEqual(await attrList(feature.locator('option'), 'value'), rows.map(r => r.gene));
      for (const r of rows) {
        await feature.selectOption(r.gene);
        if (key === 'sequence') {
          assert.deepEqual(await rates.allTextContents(), [rate(r.detected, r.tested), rate(sub.krasGroup, n),
            rate(sub.otherMapk, n), rate(sub.mapkWt, n)], r.id);
          if (r.gene === 'KRAS') await contains(results, number(sub.krasShared) + ' tumors',
            number(sub.flaggedGroupOnly) + ' flagged', number(r.detected - sub.krasShared) + '.');
        } else if (key === 'paired') {
          assert.deepEqual(await results.locator('.l-matrix b').allTextContents(),
            [r.both, r.geneOnly, r.partnerOnly, r.neither].map(number));
          assert.deepEqual(await rates.allTextContents(), [rate(r.both, r.joint), rate(r.both, r.both + r.geneOnly)]);
          if (!r.both && !r.geneOnly) await contains(results, 'undefined');
        } else {
          assert.deepEqual(await rates.allTextContents(), [r.deepLoss, r.fractional, r.amplified].map(v => rate(v, r.copyTested)));
        }
      }
      await checkPage(page);
    }
    await measure.selectOption('allele');
    for (const a of data.alleles.filter(a => a.subsetId === sub.id)) {
      await feature.selectOption(a.allele);
      assert.deepEqual(await rates.allTextContents(), [rate(a.calls, a.tested), rate(a.labeled, a.withLabel)]);
      assert.deepEqual(await results.locator('.l-trio b').allTextContents(),
        [a.calls - a.shared, a.shared, a.labeled - a.shared].map(number));
      const labeled = a.labeled - a.shared, called = a.calls - a.shared;
      await contains(results.locator('.l-insight'),
        labeled ? number(a.flaggedLabelOnly) + ' of ' + number(labeled) + ' label-only' : 'No label-only records',
        called ? number(a.unlabeledMultiCall) + ' of ' + number(called) + ' call-only' : 'No call-only records');
    }
    await checkPage(page);
    await measure.selectOption('dosage');
    for (const d of data.dosage.filter(d => d.subsetId === sub.id)) {
      await feature.selectOption(d.genomeDoubled === 'true' ? 'wgd' : 'nonwgd');
      const available = d.eligible - d.unavailable;
      assert.deepEqual(await results.locator('.l-steps b').allTextContents(),
        [sub.krasGroup, d.eligible, d.unavailable, available].map(number));
      assert.deepEqual(await rates.allTextContents(), [rate(d.baseline, available), rate(d.higher, available)]);
      await contains(results.locator('.l-insight'), rate(d.gained, d.gainTested));
    }
    await checkPage(page);
  }
}

async function checkPurity(page) {
  await route(page, 'labs/purity', '#lab-tumor');
  assert.match(await page.locator('.l-flag').textContent(), /Fictional/);
  const vaf = page.locator('#lab-vaf');
  for (const r of data.purity) {
    await option(page, r.id).click();
    const mutant = r.tumorPct * r.carrierPct * r.mutantCopies;
    const total = r.tumorPct * r.totalCopies + 2 * (100 - r.tumorPct);
    assert.equal(await vaf.textContent(), (mutant / total).toFixed(2) + '%');
    await contains(page.locator('#lab-calculation'), r.explanation);
    await checkRefs(page.locator('#lab-calculation'), r);
    await checkPage(page);
  }
  await option(page, 'e-sparse').press('Enter');
  await page.locator('#lab-tumor').press('Home');
  assert.equal(await vaf.textContent(), '0.00%');
  await page.locator('#lab-tumor').press('End');
  await page.locator('#lab-total').selectOption('6');
  await page.locator('#lab-mutant').selectOption('6');
  await page.locator('#lab-carriers').press('Home');
  assert.equal(await vaf.textContent(), '0.00%');
  await page.locator('#lab-carriers').press('End');
  assert.equal(new URL(page.url()).hash, '#labs/purity/e-sparse/100/6/6/100');
  await page.reload();
  assert.equal(await vaf.textContent(), '100.00%');
  await page.locator('#lab-total').selectOption('1');
  assert.equal(await page.locator('#lab-mutant').inputValue(), '1');
  await page.locator('#lab-reset').click();
  assert.equal(await vaf.textContent(), '6.00%');
}

async function checkExpression(page) {
  await route(page, 'labs/expression', '#lab-rna');
  assert.match(await page.locator('.l-flag').textContent(), /Synthetic/);
  const checkProfile = async (t, b) => {
    const expected = data.expression.flatMap(m => {
      const signal = m.basal * b + m.classical * (1 - b);
      return ['Tumor ' + signal.toFixed(2), 'Bulk ' + (signal * t + m.background * (1 - t)).toFixed(2)];
    });
    assert.deepEqual(await page.locator('#lab-profiles .l-marker > div > span:last-child').allTextContents(), expected);
    await checkPage(page);
  };
  for (const [id, t, b] of [['classical', .8, .15], ['mixed', .8, .5], ['basal', .8, .85], ['dilute', .25, .5]]) {
    await option(page, id).click();
    await checkProfile(t, b);
  }
  await page.locator('#lab-rna').press('Home');
  await checkProfile(0, .5);
  await contains(page.locator('#lab-profile-note'), 'hypothetical');
  await page.locator('#lab-rna').press('End');
  await page.locator('#lab-basal').press('End');
  await checkProfile(1, 1);
  await page.locator('#lab-basal').press('Home');
  await checkProfile(1, 0);
  await page.locator('#lab summary').press('Enter');
  for (const row of data.expression) await contains(page.locator('#lab details'), row.context);
}


async function checkSpatial(page) {
  await route(page, 'labs/spatial', '#lab-field');
  assert.match(await page.locator('.l-flag').textContent(), /Constructed/);
  for (const r of data.spatial) {
    await option(page, r.id).click();
    const kinds = ['malignant', 'fibroblast', 'immune'];
    for (const focus of [...kinds, 'all']) {
      await option(page, focus).press('Enter');
      const cells = await page.locator('#lab-field [data-kind]').evaluateAll(els =>
        els.map(el => [el.dataset.kind, Number(el.getAttribute('opacity'))]));
      for (const kind of kinds) assert.equal(cells.filter(([k]) => k === kind).length, r[kind]);
      for (const [kind, opacity] of cells) assert.equal(opacity === 1, focus === 'all' || kind === focus);
    }
    await contains(page.locator('#lab-community'), r.motif, r.description, r.limitation);
    await checkPage(page);
  }
}

async function checkEvolution(page) {
  await route(page, 'labs', '.lab-directory');
  assert.deepEqual(await attrList(page.locator('.lab-directory h2 a'), 'href'), labIds.map(id => '#labs/' + id));
  await page.locator('a[href="#labs/evolution"]').first().click();
  await page.locator('#lab-tree').waitFor();
  assert.match(await page.locator('.l-flag').textContent(), /Fictional/);
  assert.equal(await page.locator('#lab-tree svg > path').count(), data.evolution.filter(r => r.parent).length);
  const marks = [...new Set(data.evolution.flatMap(r => r.events))];
  for (const [i, r] of data.evolution.entries()) {
    const other = data.evolution.at(i - 1);
    await option(page, r.id).click();
    await page.locator('#lab-previous').selectOption(other.id);
    const table = await page.locator('#lab-events tbody tr').evaluateAll(rows =>
      rows.map(row => [...row.cells].map(c => c.textContent)));
    assert.deepEqual(table, marks.map(m => [m, ...[other, r].map(s => s.events.includes(m) ? 'Seen' : '—')]));
    await contains(page.locator('#lab-history'), r.time, r.question, r.interpretation, r.uncertain);
    await checkRefs(page.locator('#lab-history'), r);
    await checkPage(page);
  }
}

async function checkLiquid(page) {
  await page.locator('#lab-select').selectOption('liquid');
  await page.locator('#lab-visits').waitFor();
  assert.match(await page.locator('.l-flag').textContent(), /Fictional/);
  for (const first of data.liquid.filter(r => r.order === 1)) {
    await page.locator('.l-choices [data-option="' + first.id + '"]').click();
    await contains(page.locator('#lab-series'), first.series);
    for (const row of data.liquid.filter(r => r.series === first.series)) {
      await page.locator('.l-days [data-option="' + row.id + '"]').press('Enter');
      assert.deepEqual(await page.locator('.l-now b').allTextContents(), [number(row.ca19), number(row.bilirubin),
        row.variantPct === null ? row.plasma : number(row.variantPct)]);
      await contains(page.locator('#lab-visit'), row.context, row.interpretation, row.plasma);
      await checkRefs(page.locator('#lab-visit'), row);
      await checkPage(page);
    }
  }
  await page.locator('#lab summary').press('Enter');
  await contains(page.locator('#lab details'), 'Not detected', 'No result', 'Not tested');
}

async function checkComparisons(page, include) {
  await route(page, 'labs/trials', '#lab-worked');
  const worked = page.locator('#lab-worked');
  const answer = page.locator('.l-answer');
  const pair = [page.locator('#lab-first'), page.locator('#lab-second')];
  for (const col of pair) assert.deepEqual(await attrList(col.locator('option'), 'value'), data.trials.map(r => r.id));
  for (const [i, row] of data.trialReads.entries()) {
    if (!include(i)) continue;
    await worked.selectOption(row.id);
    assert.equal(await answer.getAttribute('open'), null);
    await contains(answer.locator('summary'), row.question);
    await answer.locator('summary').press('Enter');
    await contains(answer, row.answer);
    await checkRefs(answer, row);
    for (const [j, id] of [row.first, row.second].entries()) {
      assert.equal(await pair[j].inputValue(), id);
      const r = record('trials', id);
      const cells = page.locator('.l-pair > div > div:nth-child(' + (j + 1) + ')');
      const rendered = words((await cells.allInnerTexts()).join(' '));
      for (const field of ['study', 'registry', 'setting', 'biomarker', 'phase', 'design', 'population', 'regimen',
        'comparator', 'endpoint', 'assessment', 'estimate', 'uncertainty', 'cutoff', 'safety', 'limitation']) {
        assert.ok(rendered.includes(words(r[field])), id + ' · ' + field);
      }
      if (r.total) assert.ok(rendered.includes(fraction(r.positive, r.total)));
      await checkRefs(cells, r);
    }
    await checkPage(page);
  }
  await worked.selectOption('');
  assert.ok(await focused(pair[0]));
  await pair[0].selectOption('c-rasolute');
  await pair[1].selectOption('c-rasolute');
  await contains(page.locator('#lab-comparison'), 'same record');
  await pair[1].selectOption('c-rasolute-g12');
  await page.reload();
  assert.equal(await pair[1].inputValue(), 'c-rasolute-g12');
  await contains(page.locator('#lab-comparison'), 'same trial registration');
  await page.locator('#lab-comparison a[href="#trials/c-rasolute"]').click();
  await page.locator('#record[data-record="c-rasolute"]').waitFor();
  await page.locator('#record a[href="#labs/trials/c-rasolute/c-rasolute-g12"]').click();
  assert.equal(await pair[0].inputValue(), 'c-rasolute');
  assert.equal(await pair[1].inputValue(), 'c-rasolute-g12');
}


async function checkLabs(page, include) {
  await checkEvolution(page);
  await checkStructures(page, include);
  await checkLiquid(page);
  await checkCohorts(page, include);
  await checkPurity(page);
  await checkExpression(page);
  await checkSpatial(page);
  await checkComparisons(page, include);
}

async function run() {
  const meta = JSON.parse(fs.readFileSync(path.join(root, 'chapter.json'), 'utf8'));
  const catalog = path.join(root, '..', 'index.html');
  if (meta.status === 'draft' && fs.existsSync(catalog)) {
    assert.doesNotMatch(fs.readFileSync(catalog, 'utf8'), /href=["'][^"']*PDAC-Atlas\//i, 'Draft in public catalog');
  }
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdac-reader-'));
  try {
    const file = path.join(dir, 'PDAC standalone.html');
    fs.copyFileSync(path.join(root, 'index.html'), file);
    const url = pathToFileURL(file).href;
    const widths = [1280, 320, 390, 768];
    for (const [part, width] of widths.entries()) {
      const mobile = width < 768;
      const page = await browser.newPage({viewport: {width, height: 840}, offline: true, acceptDownloads: true,
        isMobile: mobile, hasTouch: mobile});
      const errors = [];
      page.setDefaultTimeout(7000);
      page.on('pageerror', e => errors.push(e.message));
      page.on('requestfailed', r => errors.push(r.url().slice(0, 140)));
      page.on('request', r => {
        if (!r.url().startsWith('data:') && r.url().split('#')[0] !== url) errors.push(r.url());
      });
      await page.goto(url);
      assert.equal(/Local draft/i.test(await page.locator('.review-date').innerText()), meta.status === 'draft');
      // Divide large tables across widths while running the main interactions at each width.
      const include = i => i % widths.length === part;
      await checkNavigation(page, mobile);
      await smoke(page);
      await checkReading(page, include);
      await checkCases(page, include);
      await checkMolecular(page);
      await checkDirectories(page, include);
      await checkDownloads(page, include);
      await checkLabs(page, include);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS offline PDAC Atlas at ' + width + ' px');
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
