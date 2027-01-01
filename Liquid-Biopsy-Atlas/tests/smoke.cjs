'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname,'..');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'chapter.json')));
const get = name=>fs.readFileSync(path.join(root,manifest.resources[name]));
const go = (page,hash)=>page.evaluate(hash=>new Promise(resolve=>{
  if(location.hash==='#'+hash){resolve();return;}
  window.addEventListener('hashchange',()=>resolve(),{once:true});
  location.hash=hash;
}),hash);
const choose = (page,key,value)=>page.locator(`[data-key="${key}"][data-value="${value}"]`).press('Enter');
const result = page=>page.locator('.lab-result').innerText();

async function fits(page) {
  const bad=await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,button,.lab,.ctrl,select,.tile,.table-wrap,.mobile-key,nav,fieldset,table')]
    .filter(el=>{
      const b=el.getBoundingClientRect();
      return b.width>0&&(b.left< -1||b.right>innerWidth+1);
    }).map(el=>el.tagName+' '+el.className+' '+el.textContent.slice(0,40)));
  assert.deepEqual(bad,[],page.url()+' overflow: '+bad);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
}

async function smoke(page) {
  const publication=page.locator('.imprint');
  assert.match(await publication.innerText(),/Benjamin Lewis/);
  assert.match(await publication.innerText(),/Targeted clinical review.*29 Dec 2026/);
  assert.deepEqual(await publication.locator('a').evaluateAll(links=>links.map(a=>a.href)),
    ['https://gitbenlewis.github.io/reviews/','https://gitbenlewis.github.io/reviews/#methodology']);
  const opening=await page.locator('.studies-contrast').innerText();
  assert.match(opening,/459 enrolled.*455.*441/);
  assert.match(opening,/761 in surveillance.*379 positive.*250/);
  assert.match(await page.locator('.clinical-lead').innerText(),/357.*never the placebo group/);
  assert.match(await page.locator('.visit-track').innerText(),/150[\s\S]+210/);
  await page.locator('a[href="#lab/1"]').first().press('Enter');
  await page.locator('[data-key="n"]').first().waitFor();
  assert.match(await result(page),/36\.77%/);
  await choose(page,'n',0);
  assert.match(await result(page),/interpretation is unavailable/);
  assert.ok(await page.locator('[data-key="n"][data-value="0"]').evaluate(el=>el===document.activeElement&&getComputedStyle(el).outlineStyle!=='none'));
  await page.locator('[data-reset]').press('Enter');
  assert.match(await result(page),/26\.42%/);
  await go(page,'lab/4');
  await page.locator('[data-key="visit"]').first().waitFor();
  await choose(page,'visit','failed');
  assert.match(await result(page),/60 days/);
  assert.match(await result(page),/could not be evaluated/);
  await choose(page,'visit','detected');
  assert.match(await result(page),/120 days/);
  await fits(page);
}

async function inputs(page,d){
  await go(page,'lab/1');
  for(const n of [0,100,1000,2000]){
    await choose(page,'n',n);
    for(const p of [0,.001,.01]){
      await choose(page,'p',p);
      const rows=await page.locator('.bar-chart>div').evaluateAll(nodes=>nodes.map(el=>[
        Number.parseFloat(el.querySelector('i').style.width),el.querySelector('b').textContent]));
      let zero=1,one=0;
      for(let i=0;i<n;i++){one=one*(1-p)+zero*p;zero*=1-p;}
      const expected=[zero,one,1-zero-one];
      for(const [i,[percent,text]] of rows.entries()){
        assert.ok(Math.abs(percent-100*expected[i])<.001,[n,p,i,percent,expected[i]]);
        assert.equal(await page.locator('tbody tr').nth(i).locator('td').innerText(),text);
      }
      await fits(page);
    }
  }
  await go(page,'lab/2');
  for(const n of [1,5,20]){
    await choose(page,'copies',n);
    assert.equal(await page.locator('.read-stack>div').first().locator('i').count(),n);
    assert.match(await result(page),/36\.77%/);
    assert.ok((await result(page)).includes((n*1000).toLocaleString('en-US')));
  }
  await go(page,'lab/3');
  for(const o of d.teaching.origins){
    await choose(page,'match',o.id);
    assert.ok((await result(page)).includes(o.meaning));
  }
  await go(page,'lab/4');
  for(const status of ['not_collected','failed','undetected','detected']){
    await choose(page,'visit',status);
    for(const day of [75,120,150,210,270]){
      await choose(page,'scan',day);
      const diff=day-(status==='detected'?90:150);
      const txt=await result(page);
      assert.ok(txt.includes(diff===0?'Same day':Math.abs(diff)+' days'));
      assert.ok(txt.includes(diff<0?'Imaging came first':diff>0?'Molecular detection preceded':'on the same day'));
      const chart=await page.locator('.time-chart').textContent();
      assert.ok(chart.includes('Day '+day)&&chart.includes(diff===0?'Same day':Math.abs(diff)+' days'));
      const dates=await page.locator('tbody th').allTextContents();
      assert.deepEqual(dates.map(Number),[30,90,150,day].sort((a,b)=>a-b));
    }
  }
  await page.locator('[data-reset]').press('Enter');
  assert.ok(page.url().endsWith('#lab/4'));
  assert.match(await result(page),/No sample was collected/);
  await go(page,'lab/5');
  for(const [option,values] of [['base',['64.00%','97.71%','2.29%']],['low',['13.91%','99.79%']],['partial',['94.86%–97.71%','no unique estimate']]]){
    await choose(page,'risk',option);
    const text=await result(page);
    assert.ok(values.every(v=>text.includes(v)),text);
    await fits(page);
  }
  await go(page,'lab/6');
  for(const [day,counts] of [[30,['8','7','2']],[150,['5','4','1']]]){
    await choose(page,'day',day);
    assert.deepEqual(await page.locator('.stats strong').allTextContents(),counts);
    const text=await result(page);
    assert.ok(text.includes(day===30?'Failed':'Not collected'));
  }
  await choose(page,'day','ever');
  assert.match(await result(page),/future information/);
  assert.equal(await page.locator('.stats').count(),0);
  await go(page,'lab/7');
  for(const a of d.assays){
    await page.locator('[data-key="assay"]').selectOption(a.id);
    const txt=await result(page);
    for(const k of ['specimen','definition','window','measurement','unit'])assert.ok(txt.includes(a[k]),a.id+' '+k);
    await fits(page);
  }
  await go(page,'lab/8');
  for(const s of d.studies){
    await page.locator('[data-key="study"]').selectOption(s.study_id);
    const comparison=await page.locator('.fixed-result').innerText();
    for(const [key,field] of Object.entries({entry:'screened',assay:'assay_evaluable',random:'randomized',analysis:'analysis_n'})){
      await choose(page,'group',key);
      assert.equal(await page.locator('.fixed-result').innerText(),comparison);
      assert.equal(await page.locator('.flow .chosen b').textContent(),Number(s[field]).toLocaleString('en-US'));
      assert.equal(await page.locator('.lab-result .facts').count(),Number(key==='random'&&s.design!=='cohort'));
    }
  }
  await go(page,'lab/9');
  await page.locator('[data-key="report"]').selectOption('dynamic2-2025');
  assert.match(await result(page),/2024-01-17/);
  await page.locator('[data-key="study"]').selectOption('imvigor011');
  assert.match(await result(page),/Incompatible options/);
  await page.locator('[data-key="population"]').selectOption('imvigor011-negative');
  await page.locator('[data-key="result"]').selectOption('imvigor011-neg2');
  assert.equal(await page.locator('tbody tr').count(),1);
  assert.match(await result(page),/357/);
  const saved=page.url();
  await page.reload();
  assert.equal(page.url(),saved);
  assert.match(await result(page),/88\.4%/);
  await page.locator('.lab-result a.ref').first().press('Enter');
  await page.locator('.citation').waitFor();
  await page.goBack();
  await page.locator('.lab-result').waitFor();
  assert.equal(page.url(),saved);
  assert.match(await result(page),/observed without study treatment/);
  await go(page,'lab/9?study=altair&population=imvigor011-negative&result=imvigor011-neg2');
  assert.match(await result(page),/Incompatible options/);
  assert.equal(await page.locator('[data-key="result"]').inputValue(),'altair-dfs');
}
async function checks(page,d){
  await page.keyboard.press('/');
  await page.locator('#find:focus').fill('imvigor011-neg2');
  await page.locator('#find-results a').first().press('Enter');
  await page.locator('[data-key="result"] option[value="imvigor011-neg2"]').waitFor({state:'attached'});
  assert.equal(await page.locator('[data-key="result"]').inputValue(),'imvigor011-neg2');
  await page.keyboard.press('/');
  await page.locator('#find').fill('no-such-term-000');
  assert.match(await page.locator('#match-count').innerText(),/No matches/);
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  for(const l of d.lessons){
    await go(page,'lesson/'+l.id);
    assert.equal(await page.locator('h1').textContent(),l.title);
    assert.ok((await page.locator('.prose').innerText()).includes(l.method));
    assert.equal(await page.locator('[data-quiz], [data-answer]').count(),0);
    await fits(page);
  }
  for(const c of d.cases.cases){
    await go(page,'case/'+c.id);
    assert.ok((await page.locator('.prose').innerText()).includes(c.finding));
    await fits(page);
  }
  await go(page,'capstone');
  const text=await page.locator('main').innerText();
  const audit=(await save(page,'[data-audit-save]')).toString();
  for(const item of [d.cases.capstone.conclusion,...d.cases.capstone.parts.map(p=>p.finding)]){
    assert.ok(text.includes(item));
    assert.ok(audit.includes(item));
  }
}
async function visitAll(page,d){
  const pages=['home','lessons','labs','cases','library','method','glossary','sources','studies','downloads','capstone',
    ...d.labs.map(l=>'lab/'+l.id),...d.studies.map(s=>'study/'+s.study_id),...d.sources.map(s=>'source/'+s.id)];
  for(const name of pages){
    await go(page,name);
    assert.equal(await page.locator('h1').count(),1,name);
    await fits(page);
    if(name.startsWith('source/'))assert.ok(await page.locator('.link-list a').count(),name);
  }
  await go(page,'studies');
  const addresses=await page.locator('.report-row a').evaluateAll(links=>links.map(a=>a.hash.slice(1)));
  const found=new Set();
  for(const hash of addresses){
    await go(page,hash);
    const id=await page.locator('[data-key="result"]').inputValue();
    const r=d.results.find(r=>r.result_id===id);
    found.add(id);
    const txt=await result(page);
    for(const k of ['endpoint','cutoff','follow_up','population','value','horizon','estimate','interval','interpretation','limitation','locator']){
      assert.ok(txt.includes(r[k]),id+' '+k);
    }
    const primary=await page.locator('.lab-result a.paper-link').first().getAttribute('href');
    assert.ok(r.source_ids.split('|').some(k=>d.sources.find(s=>s.id===k).url===primary));
    if(r.result_id==='dynamic3-rfs')assert.match(txt,/death from any cause.*earlier protocol/);
    if(r.study_id==='dynamic3'){
      const location=r.result_id==='dynamic3-exposure'?'tables/2':r.result_id==='dynamic3-toxicity'?'tables/3':'figures/2';
      assert.equal(primary,'https://www.nature.com/articles/s41591-025-04030-w/'+location);
      if(r.result_id==='dynamic3-positive'){
        assert.match(txt,/968 tested participants.*961 in the survival analyses/);
        assert.match(txt,/1\.16.*escalation/);
        assert.ok(await page.locator('.lab-result [href$="/figures/1"]').count());
      }
    }
    assert.equal(await page.locator('tbody tr').count(),r.comparator?2:1);
    assert.deepEqual(await page.locator('.lab-result a.ref').evaluateAll(links=>links.map(a=>a.hash.split('/')[1])),r.source_ids.split('|'));
    await fits(page);
  }
  assert.deepEqual(found,new Set(d.results.map(r=>r.result_id)));
  await go(page,'glossary/0');
  assert.equal(await page.locator('.term-focus dt').textContent(),d.glossary[0].term);
  await go(page,'unknown');
  assert.match(await page.locator('h1').innerText(),/unavailable/);
}
async function save(page,selector){
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).press('Enter')]);
  const bytes=fs.readFileSync(await file.path());
  await file.delete();
  return bytes;
}
async function downloads(page,dir){
  await go(page,'downloads');
  for(const key of ['guide','examples','evidence']){
    const name=path.basename(manifest.resources[key]);
    const file=await save(page,'[download="'+name+'"]');
    assert.ok(file.equals(get(key)),name);
  }
  const offline=await save(page,'[download$=".html"]');
  const file=path.join(dir,'standalone.html');
  fs.writeFileSync(file,offline);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(file).href+'#lab/4?visit=detected&scan=210');
  assert.match(await result(page),/120 days/);
  await go(page,'lesson/1');
  assert.ok((await page.locator('.prose').innerText()).includes('specimen'));
  await go(page,'downloads');
  assert.ok((await save(page,'[download$="-evidence.zip"]')).equals(get('evidence')));
}

async function run(){
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mrd-reader-'));
  const errors=[];
  const server=http.createServer((req,res)=>{
    if(req.url!=='/reviews/Liquid-Biopsy-Atlas/'){errors.push(req.url);res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(get('offline'));
  });
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/reviews/Liquid-Biopsy-Atlas/';
    for(const width of [320,1280]){
      const disk=width===320;
      const page=await browser.newPage({offline:disk,acceptDownloads:true,viewport:{width,height:850},reducedMotion:'reduce'});
      page.setDefaultTimeout(7000);
      page.on('pageerror',err=>errors.push(err.message));
      page.on('requestfailed',req=>errors.push(req.url()));
      await page.route(/^https?:/,route=>{
        if(route.request().url()===url)return route.continue();
        errors.push(route.request().url());
        return route.abort();
      });
      await page.goto(disk?pathToFileURL(path.join(root,manifest.entry)).href:url);
      const d=await page.evaluate(()=>JSON.parse(document.querySelector('#atlas-data').textContent));
      await fits(page);
      await smoke(page);
      await inputs(page,d);
      await checks(page,d);
      await visitAll(page,d);
      await downloads(page,tmp);
      await page.close();
      assert.deepEqual(errors,[]);
      console.log('PASS',disk?'offline file':'local HTTP',width+'px',d.lessons.length,'topics,',d.labs.length,'analyses,',d.results.length,'results,',d.sources.length,'sources, cases, keyboard, reset and downloads');
    }
  }finally{
    server.close();
    await browser.close();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}

module.exports=smoke;
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
