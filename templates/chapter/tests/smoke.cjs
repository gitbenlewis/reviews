'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

async function smoke(page) {
  await page.getByText('Compare the denominators', {exact: true}).press('Enter');
  const answer = page.locator('details[open] p');
  await answer.waitFor();
  assert.match(await answer.innerText(), /4 of 8.+50%.+4 of 10.+40%/);
  await page.getByRole('link', {name: '[1]', exact: true}).click();
  assert.equal(new URL(page.url()).hash, '#source-1');
  await page.locator('#source-1').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function run() {
  const cached = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium} = require(fs.existsSync(cached) ? cached : 'playwright');
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 320, height: 720}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    page.setDefaultTimeout(7000);
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await smoke(page);
    assert.deepEqual(errors, []);
    console.log('PASS offline chapter at 320 px');
  } finally {
    await browser.close();
  }
}

module.exports = smoke;
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
