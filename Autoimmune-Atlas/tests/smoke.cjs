'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');

async function smoke(page){
  assert.match(await page.title(), /Autoimmune Disease Atlas · Benjamin Lewis/);
  assert.match(await page.locator('.review-credit').innerText(), /Narrative review.*29 Dec 2026/s);
  assert.match(await page.locator('.hero-measure').innerText(), /K1-18.*cyclic AMP.*K1-70.*20550534/);
  const start = page.locator('main a[href="#case/antibody/thyroid"]');
  await start.press('Enter');
  await page.locator('.interpretation').filter({hasText:'TSH receptor'}).waitFor();
  assert.match(await page.title(), /Antibody binding.*Benjamin Lewis/);
  assert.match(await page.locator('.measurement').first().innerText(), /hypothyroidism.*hamster cells.*K1-70/);
  await page.locator('main .note').filter({hasText:'hormone output'}).waitFor();
  const citation = page.locator('main .refs a').first();
  await citation.press('Enter');
  await page.locator('dialog[open] .reference').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  assert.equal(await citation.evaluate(a=>a===document.activeElement),true);
  await page.locator('a[href="#case/antibody/hashimoto"]').click();
  await page.getByText('Same gland, another mechanism').waitFor();
  await page.locator('main a[href="#compare/10/11"]').first().click();
  await page.locator('#Second').selectOption('21');
  await page.waitForURL(/#compare\/10\/21$/);
  await page.locator('.row').first().getByText('Myasthenia gravis',{exact:true}).waitFor();
  await page.keyboard.press('/');
  await page.locator('#query').fill('Sjogren');
  await page.keyboard.press('Enter');
  await page.locator('h1').filter({hasText:'Sjögren'}).waitFor();
  await page.keyboard.press('/');
  await page.locator('#query').fill('NCT02446899');
  await page.locator('#matches a[href^="#source-"]').first().click();
  await page.locator('dialog .reference').filter({hasText:'NCT02446899'}).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('nav a[href="#labs"]').click();
  await page.locator('a[href="#case/tulip"]').click();
  await page.locator('a[href="#case/tulip/1"]').click();
  await page.getByText('31.3%',{exact:true}).waitFor();
  await page.locator('main details summary').first().click();
  await page.locator('details[open]').filter({hasText:'31.5%'}).waitFor();
  assert.match(await page.locator('.safety').innerText(),/16\/180/);
}
module.exports = smoke;

async function navigate(page,base,hash,selector){
  await page.goto(base+'#'+hash);
  await page.locator(selector).first().waitFor();
}

async function tour(page,base){
  await navigate(page,base,'diseases','#diseaseFilter');
  await page.locator('.bodymap a[href="#diseases/kidney"]').press('Enter');
  await page.locator('.bodymap [aria-current=true]').waitFor();
  assert.equal(await page.locator('#site').inputValue(),'kidney');
  await page.locator('#diseaseFilter').fill('LUPUS');
  assert.deepEqual(await page.locator('.pcard').evaluateAll(a=>a.map(v=>v.hash)),['#profile/1']);
  await page.locator('.pcard').click();
  await page.locator('h1').filter({hasText:'Systemic lupus'}).waitFor();
  await page.goBack();
  await page.locator('#site').waitFor();
  assert.equal(await page.locator('#site').inputValue(),'kidney');
  await navigate(page,base,'directory','#termFilter');
  await page.locator('#termFilter').fill('Goodpasture');
  await page.locator('#terms .term').filter({hasText:/Goodpasture/}).locator('a[href="#profile/8"]').waitFor();
  await navigate(page,base,'lesson/26','.process');
  assert.equal(await page.locator('.process figcaption').count(),0);
  const source=page.locator('.process .refs a').first();
  await source.press('Enter');
  await page.locator('dialog[open] .reference').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  await page.locator('.turn a.btn').click();
  await page.waitForURL(/#lesson\/27$/);
  await page.locator('a[href="#lesson/26"]').first().click();
  await page.waitForURL(/#lesson\/26$/);
  await page.locator('aside a[href="#glossary"]').click();
  await page.locator('.term h3').filter({hasText:'Glomerulus'}).waitFor();
  await navigate(page,base,'case/antibody/nerve','a[href="#case/antibody/musk"]');
  await page.locator('a[href="#case/antibody/musk"]').press('Enter');
  await page.locator('svg[aria-label*="MuSK"]').waitFor();
  assert.match(await page.locator('.measurement').innerText(), /mouse muscle.*two people.*receptor clusters/);
  await page.locator('.pills a[href="#case/antibody/ana"]').click();
  await page.locator('tbody').getByText('14.1%').waitFor();
  assert.match(await page.locator('.measurement').first().innerText(), /HEp-2.*31.7%.*13.3%.*5.0%.*3.3%/);
  assert.match(await page.locator('tbody').innerText(),/13\.8%/);
  await navigate(page,base,'organ/kidney','a[href="#case/kidney/sparse"]');
  await page.locator('a[href="#case/kidney/sparse"]').click();
  await page.locator('svg[aria-label*="Very few"]').waitFor();
  await navigate(page,base,'case/tn10/rates','a[href="#case/tn10/protect"]');
  await page.getByText(/unit conflict/).waitFor();
  await page.locator('a[href="#case/tn10/protect"]').click();
  await page.getByText(/0\.1253/).waitFor();
  await navigate(page,base,'mechanism/b-cells','a[href="#case/targets/trial"]');
  await page.locator('a[href="#case/targets/trial"]').click();
  await page.getByText(/44 of 65/).waitFor();
  await navigate(page,base,'case/joint','details summary');
  await page.locator('details summary').click();
  await page.getByText('GSE202375 · pooled counts',{exact:true}).waitFor();
  await navigate(page,base,'library','[data-download="pdf"]');
  for(const key of ['examples','evidence']){
    const link = page.locator(`[data-download="${key}"]`);
    const file = await link.getAttribute('href');
    const pending = page.waitForEvent('download');
    await link.click();
    const download = await pending;
    assert.equal(download.suggestedFilename(),path.basename(file));
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root,file))),file);
    await download.delete();
  }
  const pdf = page.locator('[data-download="pdf"]');
  const destination = new URL(await pdf.getAttribute('href'),base).href;
  assert.ok(destination.endsWith('/output/pdf/Autoimmune-reference-guide.pdf'));
  const response = page.waitForResponse(destination);
  await pdf.click();
  assert.equal((await response).status(),200);
  await navigate(page,base,'library','a[href="#exercise/1"]');
  await page.locator('a[href="#exercise/1"]').first().click();
  await page.locator('a[href="#exercise/1/R"]').click();
  await page.locator('pre code').filter({hasText:'read.csv'}).waitFor();
  await page.locator('.turn .btn').click();
  await page.locator('code').filter({hasText:'E02.R'}).waitFor();
}

async function hostedDownload(browser){
  const http=require('node:http');
  const prefix='/reviews/Autoimmune-Atlas/';
  const pdf='output/pdf/Autoimmune-reference-guide.pdf';
  const server=http.createServer((req,res)=>{
    if(req.url===prefix)res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(path.join(root,'index.html')));
    else if(req.url===prefix+pdf)res.writeHead(200,{'Content-Type':'application/pdf'}).end(fs.readFileSync(path.join(root,pdf)));
    else res.writeHead(404).end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const page=await browser.newPage({acceptDownloads:true});
  try{
    await page.goto(`http://127.0.0.1:${server.address().port}${prefix}#library`);
    const pending=page.waitForEvent('download',{timeout:9000});
    await page.locator('[data-download="pdf"]').click();
    const file=await pending;
    assert.equal(file.suggestedFilename(),path.basename(pdf));
    assert.ok(fs.readFileSync(await file.path()).equals(fs.readFileSync(path.join(root,pdf))));
  }finally{
    await page.close();
    server.close();
  }
}

function inspectRoutes(){
  // Follow every generated hash and search result, including deep links outside the menu.
  const queue = new Set(['home','organ/kidney','mechanism/b-cells','case/ana','compare/1/1',
    ...searchItems().map(x=>x[2]), ...Object.keys(organs).map(k=>'diseases/'+k),
    ...D.portfolio.groups.map((_,i)=>'directory/'+(i+1))]);
  const scan = elem=>{
    for(const a of elem.querySelectorAll('a[href^="#"]')){
      const dest=a.getAttribute('href').slice(1);
      if(dest!=='content')queue.add(dest);
    }
  };
  scan(document);
  for(const hash of queue){
    main.className='wrap '+(hash.startsWith('home')?'':'inner');
    main.innerHTML=pageContent(...hash.split('/'));
    updateCards();
    updateTerms();
    main.querySelectorAll('details').forEach(el=>el.open=true);
    scan(main);
    if(!main.textContent.trim()||/Page unavailable|\bundefined\b|\bNaN\b|\[object Object\]/.test(main.textContent))
      throw Error('Broken content '+hash);
    if(document.documentElement.scrollWidth>innerWidth+1)throw Error('Overflow '+hash+' at '+innerWidth);
    if(main.querySelector('svg[role=img]:not([aria-label]),svg[aria-label=undefined]'))throw Error('Figure label '+hash);
    for(const link of main.querySelectorAll('.files [data-download]')){
      const style=getComputedStyle(link);
      if(link.offsetHeight<44||parseFloat(style.paddingLeft)<12||parseFloat(style.paddingRight)<12)
        throw Error('Download label has too little space at '+innerWidth);
    }
    if(main.querySelector('[data-answer], .choices'))throw Error('Question controls '+hash);
    if(hash.startsWith('lesson/')){
      const topic=D.lessons[Number(hash.split('/')[1])-1];
      if(!main.textContent.includes(topic.limit)||!main.textContent.includes(topic.example))throw Error('Evidence missing '+hash);
    }
  }
  render();
  return queue.size;
}

async function run(){
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try{
    const base=pathToFileURL(path.join(root,'index.html')).href;
    const errors=[];
    const monitor=page=>{
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
      page.setDefaultTimeout(7000);
    };
    const page=await browser.newPage({offline:true,acceptDownloads:true,reducedMotion:'reduce'});
    monitor(page);
    await page.goto(base);
    await smoke(page);
    await tour(page,base);
    await hostedDownload(browser);
    console.log('PASS offline navigation, interpretations, citations, comparisons, evidence and downloads');
    for(const width of [320,390,768,1280]){
      const mobile=width<960;
      const view=await browser.newPage({viewport:{width,height:844},offline:true,isMobile:mobile,hasTouch:mobile});
      monitor(view);
      await view.goto(base);
      console.log('PASS',await view.evaluate(inspectRoutes),'routes at',width,'px');
      if(mobile){
        await view.locator('#toggle').tap();
        await view.locator('nav a[href="#library"]').tap();
        await view.locator('[data-download="examples"]').waitFor();
        assert.equal(await view.locator('#toggle').getAttribute('aria-expanded'),'false');
        await navigate(view,base,'case/cart/series','.scroll');
        await view.locator('.scroll').first().focus();
        await view.keyboard.press('ArrowRight');
        await view.locator('a[href="#case/cart/castle"]').tap();
        await view.getByText(/early safety was primary/).waitFor();
      }
      await view.close();
    }
    const cover=await browser.newPage({offline:true});
    monitor(cover);
    await cover.goto(base);
    for(const width of [320,390,768,960,1440,1536,1920]){
      await cover.setViewportSize({width,height:960});
      for(const font of ['','Arial, sans-serif','serif']){
        const fits=await cover.locator('.hero h1 span').evaluate((word,family)=>{
          word.parentElement.style.fontFamily=family;
          const range=document.createRange();
          range.selectNodeContents(word);
          return range.getClientRects().length===1&&range.getBoundingClientRect().right<=word.getBoundingClientRect().right+1&&document.documentElement.scrollWidth<=innerWidth+1;
        },font);
        assert.ok(fits,`Autoimmune heading at ${width}px, ${font||'default'}`);
      }
    }
    await cover.close();
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
