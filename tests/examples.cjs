// Exercise the shared reader with an offline file and a local /reviews/ URL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const requested = process.argv.slice(2).filter(s => s !== '--drafts');
const chapters = fs.globSync('*/examples/reader.json', {cwd:root}).sort().flatMap(file => {
  const folder = file.split(path.sep)[0];
  const meta = read(path.join(root,folder,'chapter.json'));
  if (requested.length && !requested.includes(folder)) return [];
  if (meta.status !== 'published' && !process.argv.includes('--drafts')) return [];
  return [{folder, meta, project:read(path.join(root,file))}];
});
assert.ok(chapters.length && requested.every(name => chapters.some(c => c.folder === name)));

function route(key,id) {
  switch (key) {
    case 'ras': case 'nsclc': return 'exercises/'+id;
    case 'rtk': return 'downloads';
    case 'gist': return 'labs/exercises/'+id;
    case 'pdac': case 'rcc': case 'crc': return 'downloads/'+id;
    case 'sgc': case 'dee': return 'labs/'+id;
    case 'immune': return 'library';
    case 'autoimmune': return 'exercise/'+Number(id.slice(1))+'/rust';
    case 'grn': return id.startsWith('O')?'case/celloracle/python':'lab/'+id;
    case 'cart': return 'lab/'+[2,12,5,1,8,10][Number(id)-1];
    case 'regression': return 'lab/'+(Number(id)*2-1);
    default: return 'lab/'+id;
  }
}

async function open(page,base,key,id) {
  const target=base+'#'+route(key,id);
  if(page.url()!==target) await page.goto(target);
  const panel=page.locator('example-code[exercise="'+id+'"]');
  await panel.waitFor({state:'attached'});
  await panel.evaluate(node=>{
    for (let p=node.parentElement; p; p=p.parentElement) {
      if (p.localName==='details') p.open=true;
    }
  });
  await panel.locator('.command').waitFor();
  return panel;
}

async function choose(panel,mode,touch=false) {
  const item=panel.locator('[data-mode="'+mode+'"]');
  if(touch) await item.tap();
  else await item.press('Enter');
  await panel.locator('[data-mode="'+mode+'"]:is([aria-current="page"],[aria-pressed="true"])').waitFor();
}

async function verifyResult(page,panel,chapter,unit,full) {
  const {folder,project} = chapter;
  const [id,,fn]=unit;
  const settings={...project,...project.overrides?.[id]};
  const key=project.key;
  const lang = {python:'Python',r:'R',rust:'Rust',native:'Python + Rust'};
  await panel.locator('.tabs').waitFor();
  const expected=Object.entries(lang).filter(([name])=>name!=='r'||settings.r).map(([,title])=>title);
  assert.deepEqual(await panel.locator('[data-mode]:visible').allTextContents(),expected,id);
  if (key==='autoimmune') await choose(panel,'rust');
  const arg = (await panel.getAttribute('calculation'))||id;
  const command = 'cargo run --locked --manifest-path rust/Cargo.toml -- '+arg;
  assert.equal(await panel.locator('.command').textContent(),command);
  const snippet=await panel.locator('.code').textContent();
  assert.ok(snippet.includes('fn '+fn),key+' '+id+' missing '+fn);
  const source=await panel.locator('.source .file').textContent();
  const rustFile=source.split(' · ')[0];
  const load=name=>fs.readFileSync(path.join(root,folder,name==='studies/verify_hca.py'?'data':'examples',name),'utf8');
  assert.ok(load(rustFile).includes(snippet) && source.includes('excerpt'),source);
  if(full){
    const [save]=await Promise.all([page.waitForEvent('download'),panel.locator('.save').click()]);
    assert.equal(save.suggestedFilename(),path.basename(rustFile));
    assert.equal(fs.readFileSync(await save.path(),'utf8'),load(rustFile));
    await save.delete();
    await panel.locator('[data-copy="command"]').press('Enter');
    assert.equal(await page.evaluate(()=>window.exampleCopy),command);
    await panel.locator('[data-copy="code"]').press('Enter');
    assert.equal(await page.evaluate(()=>window.exampleCopy),snippet);
  }
  for (const mode of ['python',...(settings.r?['r']:[]),'native']) {
    await choose(panel,mode);
    const name=mode==='native'?'python_rust.py':settings[mode].replace('{id}',id);
    assert.equal(await panel.locator('.source .file').textContent(),name);
    const code=await panel.locator('.code').textContent();
    assert.ok(code===load(name),key+' '+id+' '+name+' source mismatch');
    if(mode==='native'){
      assert.equal(await panel.locator('.command').textContent(),'python3 -B python_rust.py '+arg);
      assert.ok(code.includes('reviews_'+key) && code.includes(fn),key+' '+fn);
      const call=panel.locator('.code mark');
      assert.equal(await call.textContent(),fn,key+' '+id+' Python call');
      assert.ok(await call.evaluate(mark=>{
        const box=mark.closest('pre').getBoundingClientRect();
        const word=mark.getBoundingClientRect();
        return word.top>=box.top && word.bottom<=box.bottom && word.left>=box.left && word.left<box.right;
      }),key+' '+id+' selected call outside the visible code');
      if(full){
        await panel.locator('[data-copy="code"]').press('Enter');
        assert.equal(await page.evaluate(()=>window.exampleCopy),load(name));
      }
      const select=panel.locator('.source select');
      const names=await select.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
      assert.equal(new Set(names).size,names.length);
      await select.selectOption('rust/bindings/src/lib.rs');
      assert.equal(await panel.locator('.code mark').textContent(),fn,key+' '+id+' binding');
      assert.ok((await panel.locator('.code').textContent())===load('rust/bindings/src/lib.rs'));
      await select.selectOption('excerpt');
      assert.equal(await panel.locator('.code').textContent(),snippet);
    }
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow '+id);
}

async function checkMeasures(page,id){
  const hrefs=await page.locator('nav[aria-label="Calculation"] a').evaluateAll(links=>links.map(a=>a.hash));
  assert.ok(hrefs.length,id);
  for (const href of hrefs) {
    const measure=href.split('/').at(-1);
    const code=page.locator('example-code[exercise="'+id+'"][calculation="'+measure+'"]');
    // The lab route already displays its first question without a measure in the URL.
    if(!await code.count())await page.locator('nav[aria-label="Calculation"] a[href="'+href+'"]').press('Enter');
    await code.waitFor({state:'attached'});
    await code.evaluate(node=>node.closest('details').open=true);
    await choose(code,'rust');
    assert.ok((await code.locator('.command').textContent()).endsWith(' -- '+measure));
    await choose(code,'native');
    assert.equal(await code.locator('.command').textContent(),'python3 -B python_rust.py '+measure);
  }
}

async function checkSurvival(page,base){
  for(const lab of [15,16]){
    await page.goto(base+'#lab/'+lab);
    const follow=page.locator('details').filter({hasText:'Try a risk set in the fictional AML trial'});
    await follow.locator('summary').press('Enter');
    assert.match(await follow.innerText(),/54\/55.*53.*0\.915517/);
    await follow.locator('a[href="#aml/survival"]').press('Enter');
    const risk=page.locator('[aria-label="Risk sets on day 118"] tbody tr').filter({hasText:'Control'});
    await risk.waitFor();
    assert.deepEqual(await risk.locator('td').allInnerTexts(),['55','1','1','53','91.55%']);
  }
}

async function search(page,project) {
  const {key,units}=project;
  if(key==='grn') await page.locator('[data-action=search]').first().click();
  else await page.keyboard.press('/');
  const input=page.locator('input:focus');
  await input.fill('PyO3');
  const target=key==='cart'?'downloads':key==='autoimmune'?'exercise/':route(key,units[0][0]);
  const region=({nsclc:'hits',trajectory:'hits',autoimmune:'matches',regression:'matches',sgc:'matches',
    cart:'answers',grn:'results',immune:'results',dee:'results',chromatin:'results',pdcell:'results'})[key]||'find-results';
  // Results may be sorted by title, independently of the order in the exercise selector.
  const prefix=target.split('/')[0];
  await page.locator('#'+region+' a[href^="#'+prefix+'"]').first().waitFor();
  await page.keyboard.press('Escape');
}

async function archive(page,chapter,base) {
  const {key}=chapter.project;
  const route=({dee:'library',immune:'library',regression:'library/data'})[key]||'downloads';
  await page.goto(base+'#'+route);
  const file=chapter.meta.resources.examples;
  const name=path.basename(file);
  const selector=({autoimmune:'[data-download="examples"]',cart:'[data-download="examples"]',
    grn:'[data-download="2"]',trajectory:'[data-download="2"]',regression:'[data-zip="'+name+'"]',
    chromatin:'[data-act="download"][data-key="examples"]'})[key]||
    '[download="'+name+'"], [data-download="'+name+'"]';
  const link=page.locator(selector).first();
  const [download]=await Promise.all([page.waitForEvent('download'),link.press('Enter')]);
  assert.equal(download.suggestedFilename(),name);
  assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root,chapter.folder,file))),name);
  await download.delete();
}

async function test(browser,chapter,host) {
  const {folder,project,meta}=chapter;
  const key=project.key;
  for(const width of [1180,320]) {
    const offline=width>500;
    const context=await browser.newContext({viewport:{width,height:840},hasTouch:!offline,
      isMobile:!offline,offline,reducedMotion:'reduce',acceptDownloads:true});
    const page=await context.newPage();
    try {
      const errors=[];
      page.setDefaultTimeout(9000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{
        if(r.url().startsWith('http')&&!r.url().startsWith(host))errors.push(r.url());
      });
      // Check copy payloads without altering the user's system clipboard.
      await page.addInitScript(()=>{
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.exampleCopy=text;}}});
      });
      const base=offline?pathToFileURL(path.join(root,folder,meta.entry)).href:host+folder+'/';
      if(offline) {
        for(const [i,unit] of project.units.entries()){
          const panel=await open(page,base,key,unit[0]);
          await verifyResult(page,panel,chapter,unit,!i);
          if(key==='dee')await checkMeasures(page,unit[0]);
        }
        if(key==='regression')await checkSurvival(page,base);
        await archive(page,chapter,base);
        await search(page,project);
      } else {
        const id=project.units.at(-1)[0];
        const panel=await open(page,base,key,id);
        await choose(panel,'native',true);
        await panel.locator('.setup summary').tap();
        await panel.locator('.setup pre').waitFor();
        assert.ok((await panel.locator('.setup pre').textContent()).includes('maturin develop --release --locked'));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' mobile overflow');
        assert.ok(await panel.evaluate(node=>{
          const r=node.getBoundingClientRect();
          return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
        }),key+' code panel outside mobile viewport');
        if (process.env.EXAMPLE_SCREENSHOTS) {
          await panel.evaluate(node=>node.scrollIntoView({block:'start'}));
          await page.screenshot({path:path.join(process.env.EXAMPLE_SCREENSHOTS,key+'-mobile.png')});
        }
        await page.emulateMedia({media:'print'});
        assert.ok(await panel.locator('.source pre').evaluate(pre=>{
          const css=getComputedStyle(pre);
          return css.maxHeight==='none' && css.whiteSpace==='pre-wrap' && css.display!=='none';
        }),key+' print styles');
        assert.equal(await panel.locator('button:visible, select:visible, .tabs:visible').count(),0);
      }
      assert.deepEqual(errors,[],folder);
    } finally {
      await context.close();
    }
  }
  console.log('PASS',folder,project.units.length,'reader controls, source, download, keyboard and touch');
}

(async()=>{
  const urls=new Map(chapters.map(({folder,meta})=>['/reviews/'+folder+'/',path.join(root,folder,meta.entry)]));
  const server=http.createServer((req,res)=>{
    const file=urls.get(req.url);
    if(!file) {res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    fs.createReadStream(file).pipe(res);
  });
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const host='http://127.0.0.1:'+server.address().port+'/reviews/';
    for(const chapter of chapters) {
      try { await test(browser,chapter,host); }
      catch(error) {console.error('FAIL',chapter.folder,error);process.exitCode=1;}
    }
  } finally {
    server.close();
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
