'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const root=path.resolve(__dirname,'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'data',name+'.json'),'utf8'));

async function visit(page,hash){
  await page.evaluate(dest=>new Promise(resolve=>{
    if(location.hash==='#'+dest){resolve();return;}
    window.addEventListener('hashchange',()=>resolve(),{once:true});
    location.hash=dest;
  }), hash);
}
async function smoke(page){
  await visit(page,'home');
  await page.locator('.hero a.go').click();
  assert.match(await page.title(),/Single-cell trajectory analysis · Benjamin Lewis/);
  assert.equal(await page.locator('#cell').inputValue(),'1154');
  const origins=page.locator('.pagehead .lead');
  assert.match(await origins.innerText(),/0\.515 from Ngn3-low cell 1701 and 0\.000 from Ngn3-high cell 1154/);
  await page.locator('#root').selectOption('1');
  assert.equal(await page.locator('#cell').inputValue(),'1154');
  assert.equal(await page.locator('.statline b').first().innerText(),'0.000');
  await page.locator('#root').selectOption('3');
  assert.match(await page.locator('main').innerText(),/3,696 cells/);
  assert.equal(await page.locator('.statline b').first().innerText(),'0.484');
  await page.locator('#root').selectOption('2');
  assert.ok((await page.locator('.statline b').first().innerText()).length);
  await page.locator('.casebar a').nth(1).click();
  await page.locator('#gene').selectOption('Gcg');
  await page.getByText('Fitted · masked out',{exact:true}).first().waitFor();
  await page.locator('.casebar a').nth(2).click();
  await page.locator('#delta').uncheck();
  await page.getByText('First arrival · 3 endpoints',{exact:true}).waitFor();
  assert.equal(await page.locator('.barline').count(),3);
  await visit(page,'case/clones');
  await page.locator('#recover').selectOption('3');
  await page.getByText('704 families scored',{exact:true}).waitFor();
  await visit(page,'home');
}
module.exports=smoke;

async function noSpill(page,label){
  const result=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,heading:document.querySelector('h1')?.innerText}));
  assert.ok(result.heading,label);
  assert.ok(result.width<=result.viewport+1,label+' scrolls horizontally '+JSON.stringify(result));
}
async function inspect(page,offline){
  await smoke(page);
  for(const v of ['1','2','3','0'])await page.locator('[data-key="view"][data-val="'+v+'"]').click();
  await page.locator('canvas').click({position:{x:95,y:145}});
  await page.locator('.hero a.go').click();
  const first=await page.locator('#cell').inputValue();
  assert.ok(+first>0);
  for(const root of ['1','2','3','4','5','0'])await page.selectOption('#root',root);
  await page.locator('.casebar a').nth(1).click();
  assert.equal(await page.locator('#cell').inputValue(),first);
  for(const gene of read('genes')){
    await page.selectOption('#gene',gene.name);
    assert.ok((await page.locator('main').innerText()).includes(gene.name+' phase portrait'));
    assert.equal(await page.locator('[data-key=axes]').count(),gene.ms?2:0);
  }
  await page.selectOption('#gene','Cpe');
  await page.locator('[data-key=axes][data-val="1"]').click();
  await page.locator('.casebar a').nth(2).click();
  assert.equal(await page.locator('#cell').inputValue(),first);
  await page.locator('#delta').waitFor();
  await page.selectOption('#jump',{label:'Delta representative'});
  await page.getByText('A stopping cell',{exact:true}).waitFor();
  for(const key of ['velocity','order','mixed']){
    await page.locator('[data-key=kernel][data-val="'+key+'"]').click();
    for(const on of [false,true]){
      await page.locator('#delta').setChecked(on);
      assert.equal(await page.locator('.barline').count(),on?4:3);
      await page.selectOption('#focus',on?'4':'2');
    }
  }
  await page.reload();
  assert.equal(await page.locator('#focus').inputValue(),'4');
  await visit(page,'case/marrow');
  await page.selectOption('#start','1');
  await page.selectOption('#branch','1');
  await page.selectOption('#marker','2');
  await page.selectOption('#test','Mpo');
  await page.getByText('Unavailable',{exact:true}).first().waitFor();
  await visit(page,'case/erythroid');
  for(const stage of [0,1,2]){
    await page.locator('[data-key=stage][data-val="'+stage+'"]').click();
    const article=page.locator('main .split.balanced').first();
    assert.equal(await article.locator('a[href="#lab/E11"]').innerText().then(t=>t.trim()),'Gene selection informed by maturation stage');
    assert.equal(await article.locator('[data-key=stage]').count(),0);
  }
  await visit(page,'case/transport');
  for(const key of ['growth','balanced','diffuse'])await page.selectOption('#transport',key);
  await page.selectOption('#cluster','3');
  await visit(page,'case/cycle');
  const arc=await page.locator('.statline b').nth(1).innerText();
  await page.locator('#cut').press('End');
  assert.equal(arc,await page.locator('.statline b').nth(1).innerText());
  await visit(page,'tools');
  await page.selectOption('#input','layers');
  await page.selectOption('#goal','4');
  assert.ok((await page.locator('main').innerText()).includes('scVelo'));
  await page.selectOption('#input','picture');
  assert.equal(await page.locator('.toolcard').count(),0);
  await page.locator('main').focus();
  await page.keyboard.press('/');
  await page.locator('#search').fill('Slingshot');
  await page.locator('#hits a').first().click();
  await page.locator('#find').waitFor({state:'hidden'});
  await visit(page,'source-50');
  await page.locator('.source.focused a').waitFor();
  assert.match(await page.locator('.source.focused a').getAttribute('href'),/600_initial/);
  if(offline){
    for(const record of read('lessons')){
      await visit(page,'lesson/'+record.id);
      assert.equal(await page.locator('h1').textContent(),record.title);
      assert.ok((await page.locator('main').innerText()).includes(record.note));
    }
    for(const lab of read('labs')){
      await visit(page,'lab/'+lab.id);
      assert.equal(await page.locator('main .result').innerText(),lab.result);
      assert.ok((await page.locator('main').innerText()).includes(lab.interpretation));
      assert.equal(await page.locator('.choice,[data-key=answer],[data-act=reveal]').count(),0);
      assert.equal(await page.locator('example-code').getAttribute('exercise'),lab.id);
    }
    await visit(page,'lab/E08?answer=0');
    assert.match(await page.locator('main .result').innerText(),/30% A and 70% B/);
  }
  await visit(page,'downloads');
  for(const [n,file] of ['pdf/Trajectory-reference-guide.pdf','data/Trajectory-evidence.zip','data/Trajectory-examples.zip'].entries()){
    const event=page.waitForEvent('download');
    await page.locator('[data-download="'+n+'"]').click();
    const d=await event;
    assert.equal(d.suggestedFilename(),path.basename(file));
    assert.ok(fs.readFileSync(await d.path()).equals(fs.readFileSync(path.join(root,'output',file))), file);
  }
  if(offline){
    const event=page.waitForEvent('download');
    await page.locator('[data-act=reader]').click();
    const d=await event;
    const filename=path.join(await fs.promises.mkdtemp(path.join(os.tmpdir(),'trajectory-reader-')),'test.html');
    try {
      await d.saveAs(filename);
      await page.goto(pathToFileURL(filename).href+'#case/velocity?gene=Nnat');
      assert.equal(await page.locator('#gene').inputValue(),'Nnat');
    }finally{
      if(fs.existsSync(filename))fs.unlinkSync(filename);
      fs.rmdirSync(path.dirname(filename));
    }
  }
}
async function run(){
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const html=fs.readFileSync(path.join(root,'index.html'));
  const server=http.createServer((req,res)=>{
    if(req.url!=='/'){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
  try{
    for(const offline of [true,false]){
      const url=offline?pathToFileURL(path.join(root,'index.html')).href:'http://127.0.0.1:'+server.address().port+'/';
      const errors=[];
      const page=await browser.newPage({offline,acceptDownloads:true,viewport:{width:1366,height:900}});
      page.setDefaultTimeout(7000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('file:')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))errors.push(r.url());});
      await page.goto(url);
      await inspect(page,offline);
      if(offline)for(const width of [320,390,768,1280]){
        await page.setViewportSize({width,height:840});
        for(const hash of ['home','cases','lessons','tools','labs','sources','downloads','lesson/C05','lab/E08',...read('cases').map(c=>'case/'+c.id)]){
          await visit(page,hash);await noSpill(page,hash);
        }
      }
      await page.close();assert.deepEqual(errors,[]);
      console.log('PASS',offline?'offline reader, topics, worked examples and narrow layouts':'single-page HTTP reader','and all downloads');
    }
  }finally{await browser.close();server.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
