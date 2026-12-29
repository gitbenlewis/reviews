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
const choiceLabs = ['risk', 'evolution', 'imaging', 'plasma', 'exercises'];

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
const links = new Set(['#view', '#chapters', '#downloads', '#labs', '#labs/structures', '#labs/cohorts',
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
for (const lab of choiceLabs) {
  links.add('#labs/' + lab);
  for (const r of data[lab]) links.add('#labs/' + lab + '/' + r.id);
}
for (const row of data.measurements) {
  const url = '#labs/structures/' + row.pdb;
  links.add('https://files.rcsb.org/download/' + row.pdb + '.cif').add(url).add(url + '/' + row.position);
  if (row.selection) links.add(url + '/' + row.position + '/B');
}
const measures = ['detected', 'deepLoss', 'portalLoss', 'amplification'];
for (const r of data.counts) for (const key of measures) {
  links.add('#labs/cohorts/' + r.subsetId + '/' + r.gene + '/' + key);
}

async function checkPage(page) {
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    clipped: [...document.querySelectorAll('select, dialog[open] input')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width && (rect.left < -1 || rect.right > innerWidth + 1);
    }).map(el => el.id),
    hrefs: [...document.querySelectorAll('a:not([download])')].map(a => a.getAttribute('href')),
    refs: [...document.querySelectorAll('[data-cite]')].map(b => b.dataset.cite)
  }));
  const where = page.viewportSize().width + ' px ' + page.url();
  assert.ok(state.overflow <= 1, 'Horizontal overflow of ' + state.overflow + ' px at ' + where);
  assert.deepEqual(state.clipped, [], where);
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
  await page.locator('[data-site="b-duodenum"]').click();
  await page.locator('#site-result a[href="#sites/b-duodenum"]').click();
  await contains(page.locator('.site-notes'), record('sites', 'b-duodenum').clue);
  await page.keyboard.press('/');
  const query = page.locator('#find-q');
  await query.fill('b-kit-v654a');
  await query.press('Enter');
  await page.locator('#variant[data-record="b-kit-v654a"] a[href="#labs/structures/1T46/654"]').click();
  await contains(page.locator('#lab-distance'), '3.899 Å');
  await page.locator('#lab-conformer').click();
  await contains(page.locator('#lab-distance'), '2.902 Å');
  await page.locator('#menu').click();
  await page.locator('#overlay a[href="#trials"]').click();
  await page.locator('#trials-select').selectOption('c-navigator');
  await contains(page.locator('#record .response-count'), '51 / 56');
  await checkPage(page);
}

async function checkNavigation(page, mobile) {
  await page.keyboard.press('Tab');
  assert.ok(await focused(page.locator('.skip')));
  await page.keyboard.press('Enter');
  assert.ok(await focused(page.locator('#view')));
  const opening = page.locator('#site-result');
  await contains(opening, record('sites', 'b-stomach').pattern);
  const rectum = page.locator('[data-site="b-rectum"]');
  if (mobile) await rectum.tap();
  else await rectum.press('Enter');
  await contains(opening, record('sites', 'b-rectum').pattern);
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
  const backlink = page.locator('#record a[href="#sites/b-rectum"]');
  await backlink.click();
  await page.locator('.site-notes').waitFor();
  for (const site of data.sites) {
    await page.locator('[data-site="' + site.id + '"]').click();
    assert.equal(await page.locator('[data-organ].active').first().getAttribute('data-organ'), site.id);
    await contains(opening, site.name, site.pattern, site.comparison, site.limitation);
    await checkRefs(opening, site);
    await checkPage(page);
  }
  await page.locator('#find').press('Enter');
  const query = page.locator('#find-q');
  assert.ok(await focused(query));
  await query.fill('NoMatchingTerm0999');
  assert.equal(await page.locator('#find-results a').count(), 0);
  await query.fill('KIT');
  const before = await page.locator('#find-results a').count();
  await page.locator('#find-more').press('Enter');
  assert.ok(await page.locator('#find-results a').count() > before);
  assert.ok(await focused(page.locator('#find-results a').nth(before)));
  await checkPage(page);
  await page.keyboard.press('Escape');
  assert.ok(await focused(page.locator('#find')));
  await page.locator('.brand').click();
  await page.locator('.site-page.start').waitFor();
}

async function checkQuiz(box, quiz) {
  await contains(box.locator('legend'), quiz.question);
  const buttons = box.locator('[data-choice]');
  assert.equal(await buttons.count(), quiz.choices.length);
  const feedback = box.locator('.feedback');
  const wrong = (quiz.correct + 1) % quiz.choices.length;
  for (const index of [wrong, quiz.correct]) {
    const button = buttons.nth(index);
    await contains(button, quiz.choices[index]);
    await button.press('Enter');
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
  for (const row of data.specimens) {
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
  await page.locator('[data-gene="PDGFRA"][data-exon="18"]').click();
  await page.locator('[data-variant="b-pdgfra-d842y"]').click();
  assert.equal(await page.locator('#variants-select').inputValue(), 'b-pdgfra-d842y');
  for (const v of data.variants) {
    await page.locator('#variants-select').selectOption(v.id);
    assert.equal(await page.locator('[data-variant][aria-pressed=true]').getAttribute('data-variant'), v.id);
    assert.equal(await page.locator('[data-exon][aria-pressed=true]').getAttribute('data-exon'), String(v.exon));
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
        await contains(body, row.title, ...row.locators);
        assert.equal(await body.locator('.source-record a').getAttribute('href'), row.url);
        assert.ok(await body.locator('.results a').count(), 'No backlinks to ' + row.id);
      } else {
        await checkRefs(body, row);
        await contains(body, row.limitation);
        if (name === 'trials') {
          await contains(body, row.study, row.registry, row.design, row.population, row.biomarker, row.regimen,
            row.comparator, row.assessment, row.endpoint, row.estimate, row.uncertainty, row.cutoff, row.safety);
          const count = body.locator('.response-count');
          assert.equal(await count.count(), row.positive === null ? 0 : 1);
          if (row.positive !== null) await contains(count, row.positive + ' / ' + row.total);
          if (row.id === 'c-insight') await contains(body.locator('.planned'), 'Planned comparison');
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
  await route(page, 'trials/c-peak', '#record[data-record="c-peak"]');
  const target = record('trials', 'c-peak');
  await page.locator('#trials-setting').selectOption(target.setting);
  await page.locator('#trials-phase').selectOption(target.phase);
  await page.locator('#trials-q').fill('PEAK');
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
  const csv = [...Object.keys(data), 'quizzes'].map(key => key + '.csv');
  const names = ['GIST-reference-guide.pdf', 'GIST-evidence.zip', 'GIST-examples.zip', ...csv];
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
}

async function checkStructures(page, include) {
  await route(page, 'variants/b-pdgfra-d842v', '#variant');
  await page.locator('#variant a[href="#labs/structures/8PQH/842"]').click();
  const panel = page.locator('#lab-site-info');
  await contains(panel, 'Asp842', 'partial side chain', 'I674');
  await panel.locator('summary').click();
  await contains(panel, 'T674I');
  await route(page, 'labs/structures/1T46/654', '#lab-3d');
  const canvas = page.locator('#lab-3d');
  const pixels = () => canvas.evaluate(c => c.toDataURL());
  const before = await pixels();
  await canvas.press('ArrowLeft');
  assert.ok(before !== await pixels(), 'Keyboard rotation left the drawing unchanged');
  await canvas.press('=');
  assert.equal(await page.locator('#lab-zoom').inputValue(), '110');
  await canvas.press('Home');
  assert.equal(await page.locator('#lab-zoom').inputValue(), '100');
  await page.locator('#lab-focus').click();
  const close = await pixels();
  assert.ok(before !== close, 'Close view did not change the projection');
  await contains(panel, 'CG1 in Val654', 'N13', '0.65', '3.899 Å');
  await page.locator('#lab-conformer').press('Enter');
  assert.ok(close !== await pixels(), 'Alternate coordinates were not drawn');
  assert.equal(new URL(page.url()).hash, '#labs/structures/1T46/654/B');
  await page.reload();
  await contains(panel, 'CG2 in Val654', 'O29', '0.35');
  assert.equal(await page.locator('#lab-distance').textContent(), '2.902 Å');
  await page.locator('#lab-conformer').click();
  assert.equal(await page.locator('#lab-distance').textContent(), '3.899 Å');
  await page.locator('[data-position="670"]').click();
  await contains(panel, 'Thr670', '2.950 Å');
  await page.locator('#lab-compare').click();
  await contains(panel, '3.324 Å', 'sunitinib tail');
  await page.locator('#lab-reset').click();
  await page.locator('#lab-pdb').selectOption('8PQ9');
  await contains(panel, 'Thr670', '4.362 Å');
  await page.locator('.lab-peers a[href="#labs/structures/8PQG/670"]').click();
  await page.locator('#lab-id').filter({hasText: '8PQG · Ile670'}).waitFor();
  await contains(panel, '4.019 Å', 'CD1 in Ile670');
  for (const [i, model] of data.structures.entries()) {
    if (!include(i)) continue;
    await page.locator('#lab-pdb').selectOption(model.pdb);
    await panel.locator('summary').click();
    await contains(panel, model.drug, model.resolution + ' Å', ...model.changes);
    assert.equal(await panel.locator('details a').getAttribute('href'),
      'https://files.rcsb.org/download/' + model.pdb + '.cif');
    for (const m of data.measurements.filter(m => m.pdb === model.pdb)) {
      await page.locator('#lab-site').selectOption(String(m.position));
      const value = m.distance === null ? (m.observed ? 'No inhibitor' : 'No coordinate') : m.distance.toFixed(3) + ' Å';
      assert.equal(await page.locator('#lab-distance').textContent(), value, m.id);
      await contains(panel, m.reference + m.position, m.observed ? m.observed + m.position : 'Unobserved', ...m.missingAtoms);
      if (m.distance !== null) await contains(panel, m.proteinAtom + ' in ', m.ligandAtom + ' in ');
      await checkRefs(panel, m);
      await checkPage(page);
    }
  }
}

async function checkCohorts(page, include) {
  await route(page, 'labs/cohorts/g-msk23-all/RB1/deepLoss', '#lab-summary');
  const body = page.locator('#lab-summary');
  const measure = page.locator('#lab-measure');
  await contains(body, '9 of 469 tumors', '6 values of −1.5');
  // Simulate one WebKit history quota failure, restoring the native method before throwing.
  if (page.viewportSize().width === 1280) await page.evaluate(() => {
    history.replaceState = () => {
      delete history.replaceState;
      throw new DOMException('Simulated history quota', 'SecurityError');
    };
  });
  await measure.selectOption('portalLoss');
  await contains(body, '15 of 469 tumors');
  assert.ok(await page.evaluate(() => !Object.hasOwn(history, 'replaceState')));
  await page.locator('#lab-subset').selectOption('g-msk25-all');
  assert.equal(new URL(page.url()).hash, '#labs/cohorts/g-msk25-all/RB1/portalLoss');
  await measure.selectOption('detected');
  await page.locator('[data-count-gene="MAX"]').click();
  await contains(body, '0 of 41 tumors', '1 off the gene panel');
  await page.locator('#lab-gene').selectOption('KIT');
  await contains(body, '41 of 42 tumors', '22 of 23 represented people');
  for (const study of data.cohorts) {
    const card = page.locator('[data-study="' + study.id + '"]');
    await contains(card, study.tumors + ' tumor specimens from ' + study.tumorPeople + ' people');
    await checkRefs(card, {refs: [study.id, study.id + '-paper']});
  }
  for (const [i, subset] of data.subsets.entries()) {
    if (!include(i)) continue;
    await page.locator('#lab-subset').selectOption(subset.id);
    assert.equal(await page.locator('[data-study].chosen').getAttribute('data-study'), subset.cohortId);
    await contains(page.locator('#lab-subset option:checked'), '(' + subset.tumors + ')');
    const rows = data.counts.filter(r => r.subsetId === subset.id);
    const cells = [subset.kitOnly, subset.pdgfraOnly, subset.both, subset.neither];
    assert.deepEqual(await page.locator('.lab-partition b').allTextContents(), cells.map(String));
    for (const key of measures) {
      await measure.selectOption(key);
      const values = await page.locator('[data-count-gene]').evaluateAll(els =>
        Object.fromEntries(els.map(el => [el.dataset.countGene, el.lastElementChild.textContent])));
      for (const row of rows) {
        const d = key === 'detected' ? row.tested : row.paired;
        assert.equal(values[row.gene], row[key] + '/' + d + ' · ' + percent(row[key], d), row.id + ' ' + key);
      }
      await checkPage(page);
    }
  }
}

async function checkLabs(page, include) {
  await route(page, 'labs', '.lab-directory');
  const routes = await attrList(page.locator('.lab-directory h2 a'), 'href');
  assert.deepEqual(routes.sort(), ['structures', 'cohorts', ...choiceLabs].map(id => '#labs/' + id).sort());
  await checkStructures(page, include);
  await checkCohorts(page, include);
  const [all, analyzed, detectable, kit] = data.plasma;
  const delta = (v, b) => (v > b ? '+' : '') + (100 * (v - b) / b).toFixed(1).replace('-', '−') + '%';
  for (const name of choiceLabs) {
    await page.locator('#lab-select').selectOption(name);
    const rows = name === 'plasma' ? [analyzed, detectable, all] : data[name];
    const result = page.locator('.lab-body');
    for (const row of rows) {
      await page.locator('[data-lab-choice="' + row.id + '"]').click();
      assert.equal(new URL(page.url()).hash, '#labs/' + name + '/' + row.id);
      await checkRefs(result, row);
      if (row.explanation) await contains(result, row.explanation);
      if (name === 'risk') {
        assert.deepEqual(await result.locator('.lab-panel h2').allTextContents(), [row.afip, row.modifiedNih, row.genomic]);
        await contains(result, row.site, row.marker, row.rate === null ? 'No percentage shown' : row.rate + '%');
      } else if (name === 'evolution') {
        await contains(result, row.liver, row.peritoneum, row.plasma);
        const labels = await result.locator('.lab-tree svg text').allTextContents();
        assert.equal(labels.includes('V654A'), ['e-focal', 'e-divergent'].includes(row.id));
        assert.equal(labels.includes('N822K'), row.id === 'e-divergent');
      } else if (name === 'imaging') {
        assert.deepEqual(await result.locator('.lab-results dd').allTextContents(), [row.recist, row.choi]);
        assert.deepEqual(await result.locator('.lab-metric b').allTextContents(), [delta(row.followMm, row.baselineMm),
          row.matched ? delta(row.followHu, row.baselineHu) : 'Withheld']);
        const label = await result.locator('.lab-scans svg').last().getAttribute('aria-label');
        assert.equal(label.includes('nodule'), row.nodule);
        assert.equal(label.includes('new distant lesion'), row.newLesion);
      } else if (name === 'plasma') {
        await contains(result, kit.people + ' / ' + row.people, percent(kit.people, row.people));
        assert.deepEqual(await result.locator('.lab-results dd').allTextContents(),
          [all.people - analyzed.people, analyzed.people - detectable.people, detectable.people - kit.people].map(String));
      } else if (name === 'exercises') {
        await result.getByText('Check your interpretation',{exact:true}).click();
        await contains(result, row.method, row.interpretation, 'gist_lab.py', 'gist_lab.R');
        const href = await result.locator('a[download="GIST-examples.zip"]').getAttribute('href');
        assert.ok(Buffer.from(href.split(',')[1], 'base64').equals(fs.readFileSync(path.join(root, 'output/data/GIST-examples.zip'))));
      }
      await checkPage(page);
    }
  }
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gist-reader-'));
  try {
    const file = path.join(dir, 'GIST standalone.html');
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
      console.log('PASS offline GIST Atlas at ' + width + ' px');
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
