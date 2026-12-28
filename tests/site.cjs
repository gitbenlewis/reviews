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
for (const {folder, entry, url, artwork} of catalog) {
  files.set(prefix + url, path.join(folder, entry));
  files.set(prefix + 'assets/covers/' + encodeURIComponent(artwork), path.join('assets', 'covers', artwork));
}
for (const dir of [aml, mds]) {
  for (const asset of ['atlas.js', 'atlas.css']) files.set(prefix + dir + asset, dir + asset);
}
const types = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp'};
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
  assert.deepEqual(await visible(), [course]);
  await page.getByRole('button', {name: 'Hematologic malignancies'}).click();
  await page.locator('#empty').waitFor();
  assert.deepEqual(await visible(), []);
  await page.getByRole('button', {name: 'Clear search and filters'}).click();
  assert.equal(await search.inputValue(), '');
  assert.deepEqual(await visible(), chapters);
  for (const [label, topic] of [
    ['Hematologic malignancies', 'blood'],
    ['Cancer biology', 'cancer'],
    ['Clinical research', 'clinical'],
    ['Genetics & genomics', 'genes'],
    ['All reviews', ''],
  ]) {
    const button = page.getByRole('button', {name: label, exact: true});
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const expected = catalog.filter(chapter => !topic || chapter.topics.includes(topic)).map(chapter => chapter.url);
    assert.deepEqual(await visible(), expected, label);
  }
}

async function checkChapter(page, chapter) {
  if (chapter === aml) {
    await page.locator('#tabs [data-v="trials"]').click();
    await page.locator('#trialQ').fill('LACEWING');
    await page.locator('#evidence th').filter({hasText: 'LACEWING'}).waitFor();
  } else if (chapter === mds) {
    await page.getByRole('heading', {name: 'Marrow composition'}).waitFor();
    await page.getByRole('button', {name: 'Single cell'}).click();
    const result = page.locator('#rareResults');
    const before = await result.innerText();
    await page.locator('#scN').press('ArrowRight');
    assert.notEqual(await result.innerText(), before);
  } else if (chapter === p53) {
    await page.getByRole('button', {name: 'Signaling', exact: true}).click();
    await page.getByLabel('p53 status').selectOption({label: 'TP53 null'});
    await page.locator('#result').filter({hasText: 'p53 response absent'}).waitFor();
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
  await page.locator('summary').filter({hasText: '23.4%'}).click();
  await page.locator('details[open]').filter({hasText: '67 of 286'}).waitFor();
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
    console.log('PASS search, filters and reset under ' + prefix);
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
