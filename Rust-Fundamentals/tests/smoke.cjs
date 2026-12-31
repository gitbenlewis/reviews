'use strict';

// Check the page as shipped, including the payloads in a lone offline HTML file.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {once} = require('node:events');
const {pathToFileURL} = require('node:url');
const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const meta = JSON.parse(read('chapter.json'));
const results = JSON.parse(read('src/results.json'));
const expectCase = async (page, name) => {
  const live = page.locator('#outputs [data-case]:visible');
  assert.equal(await live.getAttribute('data-case'), name);
  const parsed = results[name];
  const lineText = await live.locator('tbody tr').allTextContents();
  assert.equal(lineText.length, parsed.trace.length);
  const format = bytes => BigInt(bytes).toLocaleString('en-US');
  for (const [i, step] of parsed.trace.entries()) {
    const tr = live.locator('tbody tr').nth(i);
    if (step.skipped) assert.match(lineText[i], /Not read/);
    else if (step.error) assert.ok(lineText[i].toLowerCase().includes(step.error.split(': ')[1]));
    else assert.equal(await tr.locator('td').last().textContent(), format(step.bytes));
  }
  for (const [i, policy] of ['loop', 'map_while'].entries()) {
    const result = parsed[policy];
    const output = (await live.locator('.branch').nth(i).innerText()).toLowerCase();
    if (result.error) {
      const [number, cause] = result.error.split(': ');
      assert.ok(output.includes(number) && output.includes(cause) && output.includes('no summary'), output);
    } else {
      assert.ok(output.includes(format(result.bytes)) && output.includes(result.rows + ' row'), output);
    }
  }
};

async function smoke(page) {
  const input = page.locator('#input-case');
  await expectCase(page, 'damaged');
  await page.locator('#counter').press('Enter');
  await expectCase(page, 'samples');
  await input.selectOption('total');
  await expectCase(page, 'total');
  await page.reload();
  await expectCase(page, 'total');
  await page.goBack();
  await page.waitForSelector('[data-case=samples]:visible');
  await page.goForward();
  await page.waitForSelector('[data-case=total]:visible');
  for (const name of Object.keys(results)) {
    await input.selectOption(name);
    await expectCase(page, name);
  }
  await page.locator('[data-order=after]').press('Space');
  assert.equal(await page.locator('.borrow-state:visible').getAttribute('data-state'), 'after');
  await page.reload();
  assert.equal(await page.locator('.borrow-state:visible').getAttribute('data-state'), 'after');
  await page.locator('[data-order=before]').press('Enter');
  assert.equal(await page.locator('.borrow-state:visible').getAttribute('data-state'), 'before');

  const diagnostics = page.locator('#diagnostic');
  for (const key of await diagnostics.locator('option').evaluateAll(a => a.map(o=>o.value))) {
    await diagnostics.selectOption(key);
    const panel = page.locator('[data-fix]:visible');
    assert.equal(await panel.getAttribute('data-fix'), key);
    for (const [i, variant] of ['before', 'after'].entries()) {
      const src = read('examples/rust/diagnostics/' + key + '/' + variant + '.rs').toString().trimEnd();
      assert.equal(await panel.locator('pre code').nth(i).textContent(), src);
    }
  }
  await page.locator('#search-open').press('Enter');
  const field = page.locator('#query');
  await field.fill('E0382');
  await field.press('Enter');
  await page.waitForURL(u => u.hash === '#diagnostics/E0382');
  await page.waitForSelector('[data-fix=E0382]:visible');
  assert.equal(await diagnostics.inputValue(), 'E0382');
  await page.keyboard.press('/');
  await field.fill('no_matching_method_999');
  assert.match(await page.locator('#match-count').textContent(), /No matches/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#finder', {state:'hidden'});

  const nav = page.locator('#contents');
  if (await nav.isVisible()) {
    await nav.press('Enter');
    assert.equal(await nav.getAttribute('aria-expanded'), 'true');
    assert.ok(await page.evaluate(()=>document.activeElement.matches('#nav a')));
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(()=>document.activeElement.matches('#nav a')));
    await page.keyboard.press('Escape');
    assert.equal(await nav.getAttribute('aria-expanded'), 'false');
    await nav.press('Enter');
  }
  await page.locator('#nav a[href="#borrowing"]').press('Enter');
  await page.waitForURL(u => u.hash === '#borrowing');
  await page.waitForSelector('#nav a[href="#borrowing"][aria-current="location"]', {state:'attached'});
  const top = await page.locator('#borrowing').evaluate(e=>e.getBoundingClientRect().top);
  assert.ok(top >= await page.locator('.mast').evaluate(e=>e.offsetHeight), top);
  const refs = await page.locator('#source-list a').evaluateAll(a=>a.map(n=>n.href));
  const cites = await page.locator('a.cite').evaluateAll(a=>a.map(e=>[e.innerText,e.href]));
  assert.ok(refs.length && cites.length);
  for (const [label, href] of cites) assert.equal(href, refs[Number(label.slice(1,-1))-1]);
  const badLinks = await page.evaluate(()=>[...document.links].filter(a=>
    a.getAttribute('href').startsWith('#') && !document.getElementById(a.hash.slice(1).split('/')[0])
  ).map(a=>a.href));
  assert.deepEqual(badLinks, []);

  for (const [button, resource] of [['zip','examples'],['pdf','guide']]) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.tools [data-file=' + button + ']').press('Enter')
    ]);
    const file = meta.resources[resource];
    assert.equal(download.suggestedFilename(), path.basename(file));
    assert.ok(fs.readFileSync(await download.path()).equals(read(file)), resource);
    await download.delete();
  }
}

async function checkLayout(page) {
  await page.locator('#source-list summary').click();
  for (const width of [320, 375, 390, 480, 520, 700, 701, 768, 960, 961, 1024, 1170, 1171, 1280, 1440]) {
    await page.setViewportSize({width, height:width < 400 ? 780 : 900});
    const issues = await page.evaluate(() => {
      const problems = [];
      const select = document.querySelector('#input-case');
      for (const option of select.options) {
        select.value = option.value;
        select.dispatchEvent(new Event('change'));
        const trace = document.querySelector('[data-case]:not([hidden])');
        if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('wide '+option.value);
        for (const elem of trace.querySelectorAll('th,td,.branch,.branch strong,.branch h3')) {
          if (elem.getClientRects().length && elem.scrollWidth > elem.clientWidth + 2) problems.push(elem.textContent);
        }
      }
      for (const e of document.querySelectorAll('main h2,.note p,.matrix tr,.codebox,.vector,.rates,footer,.sources p')) {
        const rect = e.getBoundingClientRect();
        if (rect.left < -1 || rect.right > innerWidth + 1) problems.push(e.innerText.slice(0,55));
      }
      return problems;
    });
    assert.deepEqual(issues, [], 'width ' + width + ' · ' + JSON.stringify(issues));
  }
}

async function checkExcerpts(page) {
  const snippets = await page.locator('.codebox').evaluateAll(boxes => boxes.map(box => [
    box.querySelector('figcaption span').textContent, box.querySelector('pre code').textContent
  ]));
  for (const [label, displayed] of snippets) {
    const [name, range] = label.split(' · ');
    const file = range ? name : 'diagnostics/' + name;
    const raw = read('examples/rust/' + file).toString().trimEnd().split('\n');
    const [first, last] = range ? range.split('–').map(Number) : [1, raw.length];
    const lines = raw.slice(first - 1, last);
    const indent = Math.min(...lines.filter(Boolean).map(s => s.search(/\S/)));
    assert.equal(displayed, lines.map(s => s.slice(indent)).join('\n'), label);
  }
  // Exercise the offline fallback without changing the machine's clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}));
  await page.locator('[data-copy]').first().press('Enter');
  assert.match(await page.locator('#toast').textContent(), /selected/);
  assert.equal(await page.evaluate(() => getSelection().getRangeAt(0).toString()), snippets[0][1]);
}

async function verifyHistory(page) {
  await page.setViewportSize({width:320, height:720});
  await page.selectOption('#input-case','total');
  for (const section of ['borrowing','diagnostics']) {
    await page.locator('#contents').press('Enter');
    await page.locator('#nav a[href="#' + section + '"]').press('Enter');
    await page.waitForURL(u=>u.hash === '#' + section);
  }
  await page.reload();
  for (const [back,section] of [[true,'borrowing'],[true,'stream'],[false,'borrowing'],[false,'diagnostics']]) {
    if (back) await page.goBack();
    else await page.goForward();
    await page.waitForFunction(id=>{
      const elem=document.getElementById(id);
      const expected=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      return Math.abs(elem.getBoundingClientRect().top - expected)<2 &&
          document.querySelector('#nav a[aria-current]').hash === '#' + id;
    },section);
    if (section==='stream') await expectCase(page,'total');
  }
}

async function run() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'rust offline '));
  const copy = path.join(staging, 'Rust fundamentals.html');
  fs.copyFileSync(path.join(root,meta.entry), copy);
  const prefix = '/reviews/Rust-Fundamentals/';
  const server = http.createServer((req,res)=>{
    if (req.url !== prefix) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(read(meta.entry));
  });
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    for (const offline of [true,false]) {
      const base = offline ? pathToFileURL(copy).href : 'http://127.0.0.1:' + server.address().port + prefix;
      const page = await browser.newPage({
        offline, acceptDownloads:true, viewport:{width:offline ? 390 : 1440,height:850}
      });
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',req=>errors.push(req.url()));
      page.on('request',req=>{
        const href = req.url();
        if (href.startsWith('http') && href.split('#')[0] !== base) errors.push(href);
      });
      await page.goto(base);
      if (offline) await checkExcerpts(page);
      await smoke(page);
      await page.goto(base+'#stream/total');
      await expectCase(page,'total');
      if (offline) {
        await page.goto(base+'#stream/samples');
        await verifyHistory(page);
      }
      await page.goto(base+'#sources');
      if (offline) await checkLayout(page);
      assert.deepEqual(errors, []);
      console.log('PASS', offline ? 'Isolated file, downloads and responsive widths' : 'Local /reviews/ route and downloads');
      await page.close();
    }
  } finally {
    server.close();
    await browser.close();
    fs.unlinkSync(copy);
    fs.rmdirSync(staging);
  }
}

module.exports = smoke;
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
