'use strict';

const assert = require('node:assert/strict');
const {once} = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
const root = path.resolve(__dirname, '..');

const aml = 'AML-Atlas/', mds = 'MDS-Atlas/', p53 = 'p53-atlas/';
const course = 'clinical_trial_data/CDISC_Interactive_Masterclass.html';
const catalog = fs.globSync('*/chapter.json', {cwd: root}).sort().map(file => {
  const chapter = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  const folder = path.dirname(file);
  if (chapter.status === 'published') {
    assert.match(chapter.entry, /^[^/\\]+\.html$/, file + ' requires a chapter-local HTML filename');
  }
  const url = encodeURIComponent(folder) + '/' + (chapter.entry === 'index.html' ? '' : encodeURIComponent(chapter.entry));
  return {...chapter, folder, url};
}).filter(chapter => chapter.status === 'published').sort((a, b) => a.order - b.order);
const chapters = catalog.map(chapter => chapter.url);
for (const url of [aml, mds, p53, course]) assert.ok(chapters.includes(url), 'Missing chapter: ' + url);
const prefix = '/reviews/';
// Serve only public entry points and their assets, with case-sensitive URLs even on macOS.
const files = new Map([[prefix, 'index.html']]);
for (const asset of ['catalog.css', 'catalog.js', 'favicon.svg', 'scientific-reviews.jpg']) {
  files.set(prefix + 'assets/' + asset, path.join('assets', asset));
}
for (const {folder, entry, url, artwork, resources} of catalog) {
  files.set(prefix + url, path.join(folder, entry));
  for (const name of Object.values(resources || {})) {
    const file = path.join(folder, name);
    files.set(prefix + file, file);
  }
  files.set(prefix + 'assets/covers/' + encodeURIComponent(artwork), path.join('assets', 'covers', artwork));
}
for (const dir of [aml, mds]) {
  for (const asset of ['atlas.js', 'atlas.css']) files.set(prefix + dir + asset, dir + asset);
}
const types = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.zip': 'application/zip', '.pdf': 'application/pdf', '.csv': 'text/csv'};
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost').pathname;
  if (url === '/favicon.ico') return response.writeHead(204).end();
  const file = files.get(url);
  if (!file) return response.writeHead(404).end();
  fs.readFile(path.join(root, file), (error, body) => {
    if (error) return response.writeHead(404).end();
    const type = types[path.extname(file)];
    response.writeHead(200, {'Content-Type': type.startsWith('image/') ? type : type + '; charset=utf-8'}).end(body);
  });
});

async function checkCatalog(page) {
  const visible = () => page.locator('article:visible h2 a').evaluateAll(links => links.map(a => a.getAttribute('href')));
  const home = page.url();
  const search = page.getByRole('searchbox');
  await search.waitFor();
  assert.deepEqual(await visible(), chapters);
  const covers = await page.locator('article img.art').evaluateAll(async images => {
    for (const image of images) {
      image.scrollIntoView({block: 'center'});
      await image.decode();
    }
    window.scrollTo(0, 0);
    return images.map(image => [image.getAttribute('src'), image.naturalWidth === image.naturalHeight]);
  });
  assert.deepEqual(covers, catalog.map(c => ['assets/covers/' + encodeURIComponent(c.artwork), true]));
  await search.fill('lUmen 301');
  assert.deepEqual(await visible(), [course, 'Regression-Atlas/', 'Bayesian-Statistics-Atlas/']);
  await page.getByRole('button', {name: 'Hematology'}).click();
  await page.locator('#empty').waitFor();
  assert.deepEqual(await visible(), []);
  await page.getByRole('button', {name: 'Clear search and filters'}).click();
  assert.equal(await search.inputValue(), '');
  assert.deepEqual(await visible(), chapters);
  for (const [label, topic] of [
    ['Hematology', 'blood'],
    ['Immunology', 'immunity'],
    ['Neuroscience', 'neuro'],
    ['Molecular pharmacology', 'pharma'],
    ['Statistics & ML', 'statistics'],
    ['Scientific computing', 'computing'],
    ['Cancer biology', 'cancer'],
    ['Clinical research', 'clinical'],
    ['Genetics & genomics', 'genes'],
    ['All topics', ''],
  ]) {
    const button = page.getByRole('button', {name: label, exact: true});
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const expected = catalog.filter(chapter => !topic || chapter.topics.includes(topic)).map(chapter => chapter.url);
    assert.deepEqual(await visible(), expected, label);
    assert.equal(parseInt(await page.locator('#result-count').textContent()), expected.length);
  }
  for (const [text, language] of [['Python', 'Python'], ['R examples', 'R'], ['Rust', 'Rust'],
                                  ['Python + Rust', 'Python + Rust'], ['PyO3', 'Python + Rust']]) {
    await search.fill(text);
    assert.deepEqual(await visible(), catalog.filter(c => c.exampleLanguages?.includes(language)).map(c => c.url), text);
  }
  await search.fill('Rust fundamentals');
  const rust = catalog.find(c => c.folder === 'Rust-Fundamentals');
  assert.equal((await visible())[0], rust.url);
  for (const [query, expected] of [
    ['computational biology', ['GRN', 'Chromatin', 'Single-Cell-Communication']],
    ['bioinformatics', ['Linear-Algebra', 'Single-Cell-Trajectory']],
    ['scRNA-seq', ['GRN', 'Single-Cell-Communication', 'Single-Cell-Trajectory']],
    ['leakage', ['Regression', 'Linear-Algebra']],
  ]) {
    await search.fill(query);
    const results = await visible();
    for (const subject of expected) assert.ok(results.includes(subject + '-Atlas/'), query + ' ' + subject);
    assert.ok(!results.includes(course) && !results.includes('SGC-Atlas/'), query);
  }
  await search.fill('scRNA-seq no-such-cell');
  assert.deepEqual(await visible(), []);
  await search.fill('ATAC-seq');
  const seq = await visible();
  assert.ok(seq.includes('Chromatin-Atlas/') && seq.includes('GRN-Atlas/'));
  await search.fill('atacseq');
  assert.deepEqual(await visible(), seq);
  await page.locator('#sort').selectOption('added');
  const addedOrder = catalog.filter(c => seq.includes(c.url)).sort((a, b) => (b.added || '').localeCompare(a.added || ''));
  assert.deepEqual(await visible(), addedOrder.map(c => c.url));
  await page.locator('[data-topic="genes"]').click();
  const sharedMatches = await visible();
  const shared = new URL(page.url());
  assert.equal(shared.searchParams.get('q'), 'atacseq');
  assert.equal(shared.searchParams.get('topic'), 'genes');
  assert.equal(shared.searchParams.get('sort'), 'added');
  await page.reload();
  assert.equal(await search.inputValue(), 'atacseq');
  assert.deepEqual(await visible(), sharedMatches);
  await page.locator('#reset').click();
  for (const order of ['updated', 'added', 'az', 'recommended']) {
    await page.locator('#sort').selectOption(order);
    const sorted = catalog.slice();
    if (order === 'az') sorted.sort((a, b) => a.title.localeCompare(b.title, 'en'));
    if (order === 'updated' || order === 'added') {
      sorted.sort((a, b) => (b[order] || b.added || '').localeCompare(a[order] || a.added || ''));
    }
    assert.deepEqual(await visible(), sorted.map(c => c.url), order);
  }
  await search.fill('R');
  assert.ok((await visible()).includes(course) && !(await visible()).includes(aml));
  await search.fill('KIT');
  assert.ok((await visible()).includes('RTK-Atlas/'));
  await page.locator('#reset').click();
  await page.locator('.brand').focus();
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'query');
  await page.keyboard.press('ArrowDown');
  const suggested = await page.locator('#suggestions button:focus').innerText();
  await page.keyboard.press('Enter');
  assert.equal(await search.inputValue(), suggested);
  assert.ok((await visible()).length);
  await page.locator('#nav a[href="#paths"]').click();
  await page.locator('#paths .path').first().waitFor();
  assert.ok(await page.locator('#paths ol').count());
  const pathLinks = await page.locator('#paths a').evaluateAll(links => links.map(a => a.getAttribute('href')));
  assert.ok(pathLinks.every(link => chapters.includes(link)));
  await page.goBack();
  assert.equal(await search.inputValue(), suggested);
  await page.locator('footer a[href="#methodology"]').click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'methodology');
  await page.locator('#nav a[href="#downloads"]').click();
  const links = page.locator('.release .file:visible');
  const expected = catalog.flatMap(c => Object.values(c.resources || {}).map(file => c.folder + '/' + file));
  assert.deepEqual((await links.evaluateAll(list => list.map(a => a.getAttribute('href')))).sort(), expected.sort());
  // Fetch every file byte-for-byte. Click one of each kind separately to avoid
  // browser limits on rapid successive downloads from one document.
  for (const name of expected) {
    const response = await page.request.get(home + name);
    assert.equal(response.status(), 200, name);
    assert.ok((await response.body()).equals(fs.readFileSync(path.join(root, name))), name);
    await response.dispose();
  }
  const kinds = new Set(catalog.flatMap(c => Object.keys(c.resources || {})));
  for (const kind of kinds) {
    const link = kind === 'guide'
      ? page.locator('.release a[href="CRC-Atlas/output/pdf/CRC-reference-guide.pdf"]')
      : page.locator('.release .file[data-kind="' + kind + '"]').first();
    const name = await link.getAttribute('href');
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
      .catch(error => { throw new Error('Failed to download ' + name, {cause: error}); });
    assert.equal(download.suggestedFilename(), await link.getAttribute('download'));
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root, name))), name);
    await download.delete();
  }
  console.log('PASS', expected.length, 'download files and', kinds.size, 'browser download types');
  for (const [text, language] of [['Rust', 'Rust'], ['R examples', 'R'], ['Python + Rust', 'Python + Rust'],
                                  ['PyO3', 'Python + Rust']]) {
    await page.locator('#file-query').fill(text);
    const archives = catalog.filter(c => c.exampleLanguages?.includes(language))
      .map(c => c.folder + '/' + (c.resources.examples || c.resources.practice)).sort();
    assert.deepEqual((await links.evaluateAll(list => list.map(a => a.getAttribute('href')))).sort(), archives, text);
  }
  await page.locator('#file-query').fill('Rust fundamentals');
  const firstMatch = page.locator('.release:visible').first();
  assert.equal(await firstMatch.locator('h3 a').getAttribute('href'), rust.url);
  assert.deepEqual((await firstMatch.locator('.file:visible').evaluateAll(list => list.map(a => a.getAttribute('href')))).sort(),
    Object.values(rust.resources).map(name => rust.folder + '/' + name).sort());
  await page.locator('#file-type').selectOption('examples');
  await page.locator('#file-query').fill('celloracle');
  assert.equal(await links.count(), 1);
  assert.equal(await links.first().getAttribute('href'), 'GRN-Atlas/output/data/GRN-examples.zip');
  await page.reload();
  assert.equal(await links.count(), 1);
  await page.locator('#file-query').fill('no-such-file');
  await page.locator('#no-files button').click();
  assert.equal(await links.count(), expected.length);
  await page.locator('#nav a[href="#catalog"]').click();
  for (const [label, text] of [
    ['Matched cells', 'Exactly the same cells'],
    ['Held-out airway pair', 'One cell line outside the fit'],
    ['Forecast leakage', 'Available at opening'],
    ['Trial entry', 'Randomized control'],
  ]) {
    const shortcut = page.locator('.comparisons').getByRole('link', {name: label});
    const href = await shortcut.getAttribute('href');
    await shortcut.click();
    await page.waitForURL(home + href);
    await page.getByText(text, {exact: true}).first().waitFor();
    await page.goto(home);
  }
  assert.equal(page.url(), home);
  assert.deepEqual(await visible(), chapters);

  for (const [route, selector] of [
    [mds + '#cases', '#case-studies article'],
    [p53 + '#signaling', '#signaling.active'],
    ['FTI-Atlas/#structures', 'canvas#molecule'],
    ['RTK-Atlas/#kit', 'h1, h2'],
  ]) {
    const shortcut = page.locator('article a.activity[href="' + route + '"]');
    await shortcut.click();
    await page.waitForURL(home + route);
    await page.locator(selector).first().waitFor();
    if (route.includes('#kit')) await page.getByText('How KIT switches on', {exact: true}).waitFor();
    await page.goto(home);
  }
}

async function checkChapter(page, chapter) {
  if (chapter === aml) {
    await page.locator('#tabs [data-v="trials"]').click();
    await page.locator('#trialQ').fill('LACEWING');
    await page.locator('#evidence th').filter({hasText: 'LACEWING'}).waitFor();
    await page.locator('#trialQ').fill('NCT04801797');
    const report = page.locator('#evidence');
    await report.getByText('PARADIGM', {exact:false}).first().waitFor();
    const values = await report.innerText();
    assert.match(values, /86 vs 82 who received/);
    assert.match(values, /67\/86[\s\S]*46\/86/);
    assert.match(values, /71% of 63 tested vs 74% of 38/);
    assert.match(values, /18\.0 \(12\.5 to not reached\)/);
    await report.locator('a[href="https://doi.org/10.1056/NEJMoa2602804"]').first().waitFor();
    await page.locator('#trialQ').fill('NCT02039726');
    await report.locator('a[href*="S1470204519301500-mmc1.pdf"]').first().waitFor();
    assert.match(await report.innerText(), /8\/241 vs 0\/94[\s\S]*10\/241 vs 0\/94/);
    await page.locator('#tabs [data-v="cases"]').click();
    await page.locator('.case-study').filter({hasText: '40 / (40 + 120) = 25%'}).waitFor();
    assert.equal(await page.locator('[data-act="answer"]').count(), 0);
  } else if (chapter === mds) {
    await page.locator('#points button').nth(4).press('Enter');
    await page.locator('#m1').press('Enter');
    assert.equal(new URL(page.url()).hash, '#clones/T4/nested');
    await page.reload();
    assert.equal(await page.locator('#m1').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#co').innerText(), /T4.*38%/);
    await page.getByRole('heading', {name: 'Marrow composition'}).waitFor();
    await page.getByRole('button', {name: 'Single cell'}).click();
    const result = page.locator('#rareResults');
    const before = await result.innerText();
    await page.locator('#scN').press('ArrowRight');
    assert.notEqual(await result.innerText(), before);
    await page.locator('nav [data-n="3"]').click();
    await page.getByRole('button', {name: 'IMerge', exact: true}).click();
    const imerge = page.locator('#study');
    assert.match(await imerge.innerText(), /9\/60[\s\S]*Prior luspatercept was allowed[\s\S]*2\/59[\s\S]*5\/59/);
    await imerge.locator('a.cite[href*="/38245245/"]').waitFor();
    await page.locator('nav [data-n="7"]').click();
    await page.locator('#case-studies article').filter({hasText: '0% to 30%'}).locator('.cite').first().waitFor();
  } else if (chapter === p53) {
    await page.getByRole('button', {name: 'Signaling', exact: true}).click();
    await page.getByLabel('p53 status').selectOption({label: 'R248Q + WT'});
    assert.equal(new URL(page.url()).hash, '#signaling/damage/r248q');
    await page.reload();
    assert.equal(await page.getByLabel('p53 status').inputValue(), 'R248Q + WT');
    await page.getByLabel('p53 status').selectOption({label: 'TP53 null'});
    await page.locator('#result').filter({hasText: 'p53 response absent'}).waitFor();
    await page.locator('[data-action="examples"]').click();
    const example = page.locator('#dialogbody article').filter({hasText: '80/200'});
    await example.locator('[data-goto="myeloid"]').click();
    await page.locator('#myeloid.active').waitFor();
  } else if (chapter === course) {
    await page.locator('.navlink[href="#datasets"]').click();
    await page.locator('#dataPatient').selectOption('LUMEN-301-002');
    const rows = page.locator('#gridResults tbody tr');
    await rows.first().waitFor();
    for (const row of await rows.allInnerTexts()) assert.match(row, /LUMEN-301-002/);
  } else {
    const {folder} = catalog.find(entry => entry.url === chapter);
    await require(path.join(root, folder, 'tests/smoke.cjs'))(page);
  }
}

async function tabTo(page, selector, key = 'Tab') {
  for (let step = 0; step < 32; step++) {
    await page.keyboard.press(key);
    const focus = await page.evaluate(selector => {
      const el = document.activeElement;
      const target = el.matches(selector);
      if (!target && !el.matches('#tabs button')) return {};
      const rect = el.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      const strip = el.closest('#tabs')?.getBoundingClientRect();
      const clipped = strip && (rect.left < strip.left - 1 || rect.right > strip.right + 1);
      return {target, covered: clipped || !el.contains(hit), name: el.id || el.textContent};
    }, selector);
    assert.ok(!focus.covered, 'Focused control obscured: ' + focus.name);
    if (focus.target) return;
  }
  assert.fail('Cannot reach ' + selector + ' with ' + key);
}

async function checkMobile(page, home) {
  const fits = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1 && scrollX === 0
  ), 'Horizontal page overflow at ' + page.url());
  await page.goto(home);
  await fits();
  await page.locator('#topic').selectOption('immunity');
  assert.ok((await page.locator('#grid article:visible h2').allInnerTexts()).includes('The immune system'));
  await page.locator('#topic').selectOption('computing');
  assert.ok((await page.locator('#grid article:visible h2').allInnerTexts()).includes('Rust fundamentals'));
  await fits();
  await page.locator('#reset').tap();
  await page.locator('#sort').selectOption('updated');
  await page.locator('#topic').selectOption('pharma');
  await fits();
  await page.locator('#menu').tap();
  await page.locator('#nav a[href="#downloads"]').tap();
  await page.locator('#file-type').selectOption('guide');
  await fits();
  await page.locator('#file-query').fill('CRC');
  assert.equal(await page.locator('.release .file:visible').getAttribute('href'), 'CRC-Atlas/output/pdf/CRC-reference-guide.pdf');
  await page.locator('#menu').tap();
  await page.locator('#nav a[href="#paths"]').tap();
  await fits();
  await page.locator('footer a[href="#about"]').tap();
  await fits();
  await page.locator('.brand').tap();
  await page.locator('article h2 a[href="' + aml + '"]').tap();
  await page.waitForURL(home + aml);
  await tabTo(page, '#tabs [data-v="trials"]');
  await page.keyboard.press('Enter');
  await page.locator('#trialQ').waitFor();
  await tabTo(page, '#trialQ');
  await page.getByRole('button', {name: 'Compare two'}).tap();
  await page.locator('#evidence table.compare').waitFor();
  assert.ok(await page.locator('#evidence').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await fits();

  await page.goto(home + mds);
  await tabTo(page, 'nav [data-n="5"]');
  await page.keyboard.press('Enter');
  await tabTo(page, '#scN');
  const result = page.locator('#rareResults');
  const initial = await result.innerText();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await result.innerText(), initial);
  await page.getByRole('button', {name: 'Reset example'}).tap();
  assert.equal(await result.innerText(), initial);
  await fits();

  await page.goto(home + p53);
  await page.getByRole('button', {name: 'Signaling', exact: true}).tap();
  await page.getByLabel('Next step', {exact: true}).tap();
  await page.locator('#stepno').filter({hasText: 'STEP 04'}).waitFor();
  await fits();

  await page.goto(home + course);
  // The course focuses main on load. The navigation toolbar precedes it.
  await tabTo(page, '#top [aria-label="Toggle navigation"]', 'Shift+Tab');
  await page.keyboard.press('Enter');
  await tabTo(page, '.navlink[href="#datasets"]');
  await page.keyboard.press('Enter');
  await page.locator('#gridResults').waitFor();
  await tabTo(page, '#dataPatient');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#dataPatient').inputValue(), 'LUMEN-301-002');
  await page.locator('#gridResults tbody tr').first().filter({hasText: 'LUMEN-301-002'}).waitFor();
  const grid = page.locator('#gridResults .scroll');
  await grid.hover();
  await page.mouse.wheel(300, 0);
  await page.waitForFunction(() => document.querySelector('#gridResults .scroll').scrollLeft > 0);
  await fits();
}

function monitor(page, errors) {
  page.setDefaultTimeout(7000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url() + ' ' + request.failure().errorText));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
}

async function checkOffline(browser, errors) {
  const page = await browser.newPage({offline: true, acceptDownloads: true});
  monitor(page, errors);
  await page.goto(pathToFileURL(path.join(root, aml, 'AML-Atlas.html')).href + '#trials/0');
  const denominators = page.locator('details').filter({has: page.locator('summary', {hasText: 'VIALE-A'})});
  await denominators.locator('summary').click();
  assert.match(await denominators.innerText(), /67 of 286 patients \(23\.4%\).*164 evaluable responders, 67 \(41%\)/s);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-act="csv"]').click(),
  ]);
  assert.equal(download.suggestedFilename(), 'AML-Trials.csv');
  assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root, aml, 'AML-Trials.csv'))),
    'Offline trial download differs from AML-Trials.csv');
  await page.goto(pathToFileURL(path.join(root, mds, 'MDS-Atlas.html')).href);
  await checkChapter(page, mds);
  await page.close();
  assert.deepEqual(errors, []);
  console.log('PASS standalone atlases and offline trial CSV');
}

async function run() {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const home = 'http://127.0.0.1:' + server.address().port + prefix;
    const page = await browser.newPage();
    const errors = [];
    monitor(page, errors);
    await page.goto(home);
    await checkCatalog(page);
    assert.deepEqual(errors, []);
    console.log('PASS search, filters, sorting, shortcuts, reading paths and reset under ' + prefix);
    const staticPage = await browser.newPage({javaScriptEnabled: false, viewport: {width: 320, height: 844}});
    monitor(staticPage, errors);
    await staticPage.goto(home);
    assert.equal(await staticPage.locator('article:visible').count(), catalog.length);
    assert.equal(await staticPage.locator('input:visible, select:visible, button:visible').count(), 0);
    await staticPage.locator('#nav a[href="#downloads"]').click();
    await staticPage.waitForURL(home + '#downloads');
    assert.ok(await staticPage.locator('#downloads a[download]:visible').count());
    assert.equal(await staticPage.evaluate(() => document.documentElement.scrollWidth), 320);
    await staticPage.close();
    assert.deepEqual(errors, []);
    console.log('PASS library and downloads without JavaScript');
    for (const chapter of chapters) {
      await page.locator('article h2 a[href="' + chapter + '"]').click();
      await page.waitForURL(home + chapter);
      assert.deepEqual(errors, []);
      await checkChapter(page, chapter);
      assert.deepEqual(errors, []);
      console.log('PASS ' + chapter);
      await page.goto(home);
    }
    await checkOffline(browser, errors);
    for (const width of [320, 390, 768]) {
      const mobile = await browser.newPage({viewport: {width, height: 844}, hasTouch: true, isMobile: true});
      monitor(mobile, errors);
      await checkMobile(mobile, home);
      assert.deepEqual(errors, []);
      console.log('PASS keyboard, touch and table layout at ' + width + ' px');
      await mobile.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
