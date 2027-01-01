'use strict';

// Reuse smoke(page) from the catalog's browser suite. The full run uses a file and a one-page loopback server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {pathToFileURL} = require('node:url');
const root = path.join(__dirname, '..');

async function visit(page, key) {
  await page.evaluate(async name => {
    if (location.hash !== '#'+name) {
      const changed = new Promise(done => addEventListener('hashchange', done, {once:true}));
      location.hash = name;
      await changed;
    }
  }, key);
}

async function smoke(page) {
  await visit(page, 'case/paired');
  assert.match(await page.title(), /Gene regulatory networks · Benjamin Lewis/);
  assert.equal(await page.locator('.review-credit a').last().getAttribute('href'), 'https://gitbenlewis.github.io/reviews/#methodology');
  for(const mode of ['cells','pool','paired']){
    await page.locator(`[data-key="unit"][data-val="${mode}"]`).click();
    assert.match(await page.locator('.unit-result').innerText(), /ISG15 · CD14\+ Monocytes · 8 complete donor pairs · 5,385 cells[\s\S]*\+7\.26/);
  }
  await visit(page, 'lesson/M04');
  const enhancer=page.locator('.lessonArt');
  assert.ok(await enhancer.getByRole('img', {name:/GATA1 and TAL1.*BCL11A/}).isVisible());
  assert.ok(await page.locator('.article a[href="#case/globin/circuit"]').isVisible());
  await visit(page, 'lesson/M05');
  const diagram = page.locator('.lessonArt');
  assert.equal(await diagram.locator('figcaption').count(), 0);
  assert.ok(await diagram.getByRole('img', {name: /DNA/}).isVisible());
  await visit(page, 'home');
  assert.match(await page.locator('.paired-result').innerText(), /\+7\.26[\s\S]*\+6\.59/);
  await page.locator('.hero a[href="#case/celloracle"]').click();
  await page.locator('#cluster').waitFor();
  assert.equal(await page.locator('h1').innerText(), 'CellOracle');
  await page.selectOption('#cluster','Ery_4');
  await page.selectOption('#factor','Gata1');
  await page.locator('.strip a[href="#case/celloracle/network"]').click();
  await page.locator('#co-inspect').waitFor();
  assert.match(await page.locator('#co-inspect').innerText(), /Ube2c/);
  await page.locator('#co-inspect .cite').first().click();
  await page.locator('#drawer[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.waitForURL(/#case\/celloracle\/network$/);
  assert.equal(await page.inputValue('#cluster'), 'Ery_4');
  await visit(page,'case/celloracle/projection');
  assert.equal(await page.locator('.projectionPlot').count(), 2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
}

async function checkPages(page) {
  const report = await page.evaluate(async () => {
    const d=JSON.parse(document.querySelector('#atlas').textContent);
    const keys=new Set(['home','cases','lessons','labs','tools','sources','glossary','downloads','about']);
    for(const [name,part] of [['lessons','sections'],['lesson','lessons'],['tool','methods'],['lab','exercises'],['term','glossary']]){
      d[part].forEach(r=>keys.add(name+'/'+r.id));
    }
    d.cases.forEach(c=>keys.add('case/'+c.slug));
    const errors=[];
    const inspect=async k=>{
      if(location.hash!=='#'+k){
        const ready=new Promise(done=>addEventListener('hashchange',done,{once:true}));
        location.hash=k;
        await ready;
      }
      const main=document.querySelector('main');
      const h=main.querySelector('h1');
      if(!h || main.querySelectorAll('h1').length!==1 || h.innerText.includes('Page not found'))errors.push(k+' heading');
      if(/(^|\W)(undefined|NaN|Infinity)(\W|$)/.test(main.innerText.replace(/(is|yields|leaves it) undefined/g,'')))errors.push(k+' invalid value');
      if(document.documentElement.scrollWidth>innerWidth+1)errors.push(k+' overflow '+document.documentElement.scrollWidth);
      if(k.startsWith('tool/')){
        const method=d.methods.find(m=>'tool/'+m.id===k);
        if(!main.textContent.includes(method.example)||main.textContent.includes('Try this.'))errors.push(k+' method example');
      }
      if(k.startsWith('lesson/')){
        const lesson=d.lessons.find(l=>'lesson/'+l.id===k);
        if(h.textContent!==lesson.title||!main.textContent.includes(lesson.example)||!main.textContent.includes(lesson.limit))errors.push(k+' missing example or limitation');
      }
      if(k.startsWith('lab/')){
        const example=d.exercises.find(e=>'lab/'+e.id===k);
        if(!main.innerText.includes(example.result)||!main.innerText.includes(example.solution))errors.push(k+' missing result or calculation');
      }
      const ids=Array.from(document.querySelectorAll('[id]'),n=>n.id);
      if(new Set(ids).size!==ids.length)errors.push(k+' repeated element ID');
      for(const a of main.querySelectorAll('a[href^="#"]')){
        const id=a.hash.slice(1);
        if(id.startsWith('source-')){
          if(!d.sources.some(r=>'source-'+r.id===id))errors.push(k+' missing '+id);
        }else keys.add(id);
      }
      for(const table of main.querySelectorAll('table')) if(!table.getAttribute('aria-label'))errors.push(k+' table name');
      for(const select of main.querySelectorAll('select')) if(!select.labels?.length||!select.value && select.id!=='gridPoint')errors.push(k+' empty select '+select.id);
      if(main.querySelector('[data-quiz],[data-choice]'))errors.push(k+' embedded quiz');
    };
    for(const key of keys)await inspect(key);
    for(const item of d.sources){
      const node=document.createElement('section');
      node.innerHTML=sourceDetail(item.id);
      if(node.querySelector('a[target="_blank"]')?.getAttribute('href')!==item.url)errors.push('Source '+item.id+' URL mismatch');
    }
    return {keys:keys.size,errors};
  });
  assert.deepEqual(report.errors,[]);
  return report.keys;
}

async function checkCellOracleSelections(page) {
  await visit(page,'case/celloracle/network');
  const result=await page.evaluate(()=>{
    const data=JSON.parse(document.getElementById('atlas').textContent).oracle;
    const choose=(id,value)=>{
      const field=document.getElementById(id);
      field.value=value;
      field.dispatchEvent(new Event('change',{bubbles:true}));
    };
    const errors=[];
    choose('edgeLimit','all');
    for(const factor of data.factors){
      choose('factor',factor);
      for(const group of data.groups){
        choose('cluster',group.cluster);
        const label=group.cluster+' / '+factor;
        const targets=group.factors[factor].targets;
        const buttons=[...document.querySelectorAll('button[data-key="chosen"]')];
        const detail=document.getElementById('co-inspect').innerText;
        if(buttons.length!==targets.length||buttons.some((n,i)=>n.textContent!==targets[i].gene))errors.push(label+' target list');
        if(!detail.includes(targets.length?factor+' → '+targets[0].gene:'No outgoing link survived'))errors.push(label+' evidence');
        if(/NaN|Infinity|undefined/.test(document.querySelector('main').innerText))errors.push(label+' calculation');
        if(document.documentElement.scrollWidth>innerWidth+1)errors.push(label+' overflow');
      }
    }
    return errors;
  });
  assert.deepEqual(result,[]);
}

async function checkControls(page) {
  const txt=()=>page.locator('main').innerText();
  const choose=(id,value)=>page.selectOption('#'+id,value);
  const hit=(id,value)=>page.locator('button[data-key="'+id+'"][data-val="'+value+'"]').first().click();
  await visit(page,'case/celloracle/network');
  await page.locator('[data-action=example]').click();
  assert.match(await page.locator('#co-inspect').innerText(),/Cebpa → Hp/);
  await choose('factor','Gata1');
  await choose('cluster','Ery_4');
  await choose('compareCluster','MEP_0');
  await choose('edgeLimit','all');
  await hit('chosen','Ube2c');
  assert.match(await txt(),/Independent refit/);
  const focusLink=page.locator('#co-inspect .cite').first();
  await focusLink.focus();
  const scroll=await page.evaluate(()=>scrollY);
  await page.keyboard.press('Enter');
  await page.locator('#drawer[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#drawer[open]').waitFor({state:'detached'});
  assert.equal(await focusLink.evaluate(e=>e===document.activeElement),true);
  assert.ok(Math.abs(scroll-await page.evaluate(()=>scrollY))<2);
  assert.equal(await page.inputValue('#edgeLimit'),'all');

  await visit(page,'case/celloracle/projection');
  assert.match(await txt(),/-0\.032419/);
  await choose('gridPoint','605');
  await choose('projection','1');
  assert.match(await txt(),/-0\.032171/);
  await choose('projection','2');
  assert.match(await txt(),/-0\.027770/);
  assert.equal(await page.inputValue('#gridPoint'),'605');
  await choose('fitCluster','MEP_0');
  await page.locator('.projectionPlot g[data-key]').first().click();
  assert.notEqual(await page.inputValue('#gridPoint'),'605');
  await visit(page,'case/celloracle/score');
  await hit('score','empty');
  assert.match(await txt(),/masked|unavailable|omitted/i);
  await visit(page,'case/globin/circuit');
  await choose('bclEdge','R4');
  await hit('graphMode','matrix');
  assert.equal(await page.getAttribute('button[data-val=R4]','aria-pressed'),'true');
  await hit('graphMode','list');
  assert.match(await page.locator('tr[data-current=true]').innerText(),/negative/);
  await visit(page,'case/globin/motif');
  await hit('motifs','inside');
  assert.match(await txt(),/34\.3%/);
  await visit(page,'case/p53/binding');
  const snapshot=()=>page.locator('table[aria-label="Selected time point"] tbody').innerText();
  await choose('sampleTime','2.5');
  assert.match(await snapshot(),/431\.76/);
  assert.equal((await snapshot()).split('—').length-1,2);
  await choose('peak','3206');
  assert.match(await snapshot(),/124\.95/);
  await choose('sampleTime','3');
  assert.match(await snapshot(),/532\.14/);
  assert.match(await snapshot(),/496\.37/);
  await hit('p53Scale','cell');
  assert.match(await txt(),/p21 protein accumulated/);
  await visit(page,'case/p53/decay');
  await choose('lossTime','3');
  assert.match(await txt(),/82\.51%/);
  await visit(page,'case/paired');
  for(const mode of ['pool','paired','cells'])await hit('unit',mode);
  await choose('group','Mixture');
  await visit(page,'case/paired/programs');
  await choose('program','IRF9');
  await choose('group','CD14+ Monocytes');
  await choose('program','STAT1');
  assert.match(await txt(),/249/);
  await visit(page,'case/bulk');
  await choose('network','unsigned');
  await choose('power','8');
  await choose('core','MX1');
  assert.equal(await page.inputValue('#power'),'8');
  await visit(page,'case/benchmark');
  await choose('reference','2');
  assert.match(await txt(),/Undefined/);
  await choose('pool','full');
  await choose('method','SCENIC+');
  assert.doesNotMatch(await txt(),/Undefined/);
  await visit(page,'tools');
  await choose('task','simulate');
  await choose('language','Python');
  assert.equal(await page.locator('#methods-list .tile').count(),1);
  await choose('prior','none');
  assert.equal(await page.locator('#methods-list .tile').count(),0);
  await page.locator('[data-action=reset-tools]').click();
  await choose('modality','bulk');
  await choose('design','one');
  await choose('task','modules');
  assert.equal(await page.locator('#methods-list .tile').count(),0);
  await page.locator('[data-action=reset-tools]').click();
  await page.fill('[data-filter=filter]','pyWGCNA');
  await page.locator('.tile[href="#tool/pywgcna"]').click();
  await choose('comparison','celloracle');
  await visit(page,'tool/scenicplus');
  await hit('layer','tf');
  assert.match(await txt(),/no longer assigned/);
  await visit(page,'glossary');
  await page.fill('[data-filter=glossary]','pseudobulk');
  assert.ok(await page.locator('.gloss').count());
  await page.locator('[data-action=search]').click();
  await page.fill('#searchText','Gata1 projection');
  await page.locator('#results a[href="#case/celloracle/projection"]').click();
  await page.locator('#projection').waitFor();
  await visit(page,'sources');
  await page.locator('.sourceRow a[href="#source-10"]').first().click();
  await page.locator('#drawer[open]').waitFor();
  assert.match(await page.locator('#drawer').innerText(),/445/);
  assert.ok(await page.locator('#drawer').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  await page.keyboard.press('Escape');
  await page.locator('#drawer[open]').waitFor({state:'detached'});
  await page.fill('[data-filter=libraryFilter]','7948870');
  assert.ok(await page.locator('.sourceRow').count());
  if(await page.isVisible('#toggle')){
    await page.locator('#toggle').click();
    assert.equal(await page.getAttribute('#toggle','aria-expanded'),'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.getAttribute('#toggle','aria-expanded'),'false');
  }
}

async function checkDownloads(page) {
  await visit(page,'downloads');
  for(const button of await page.locator('button[data-download]').all()){
    const [item]=await Promise.all([page.waitForEvent('download'),button.click()]);
    const filename=item.suggestedFilename();
    const folder=filename.endsWith('.pdf')?'pdf':'data';
    assert.ok(fs.readFileSync(await item.path()).equals(fs.readFileSync(path.join(root,'output',folder,filename))),filename);
    await item.delete();
  }
}

async function run(){
  const {chromium}=require('playwright');
  const target=path.join(root,'index.html');
  const browser=await chromium.launch({headless:true,channel:process.env.GRN_BROWSER || 'chrome'});
  const server=http.createServer((req,res)=>{
    if(req.url!=='/reviews/GRN-Atlas/'){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(fs.readFileSync(target));
  });
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    for(const [width,offline] of [[1360,true],[390,true],[320,true],[768,false],[1280,false]]){
      const page=await browser.newPage({viewport:{width,height:860},offline,hasTouch:width<=390,acceptDownloads:true,reducedMotion:'reduce'});
      const errors=[];
      const url=offline?pathToFileURL(target).href:'http://127.0.0.1:'+server.address().port+'/reviews/GRN-Atlas/';
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{
        if(r.url().split('#')[0]!==url&&!r.url().startsWith('blob:'))errors.push(r.url().slice(0,150));
      });
      page.setDefaultTimeout(6000);
      await page.goto(url);
      await smoke(page);
      const n=await checkPages(page);
      if(width===390){
        await visit(page,'home');
        await page.locator('.hero a[href="#case/celloracle"]').tap();
        await page.locator('.strip a[href="#case/celloracle/network"]').tap();
        await page.locator('#co-inspect .cite').first().tap();
        await page.getByRole('button',{name:'Return to reading'}).tap();
        await page.waitForURL(/#case\/celloracle\/network$/);
      }
      if(width===1360||width===320)await checkCellOracleSelections(page);
      await checkControls(page);
      await checkDownloads(page);
      await page.goto(url+'#source-23');
      await page.reload();
      await page.locator('#drawer[open]').waitFor();
      assert.ok(await page.locator('#drawer .review-credit').evaluate(e=>e.getBoundingClientRect().top>=0));
      await page.keyboard.press('Escape');
      await page.waitForURL(/#sources$/);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,offline?'offline':'loopback',n,'reader routes, interactive checks and embedded files');
      await page.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
}
module.exports=smoke;
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
