'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const http=require('node:http');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');

// The catalog smoke test supplies a loaded page under its own URL prefix.
async function smoke(page){
  const which=(sel)=>page.locator(sel).first();
  assert.match(await page.title(),/CAR-T therapy · Benjamin Lewis/);
  assert.match(await which('.review-credit').innerText(),/Interim systematic review/);
  const screening=await page.evaluate(()=>[A.flow.status.unreviewed,A.flow.report_keys].map(n=>n.toLocaleString('en-US')).join(' of '));
  assert.ok((await which('.status').innerText()).includes(screening));
  assert.match(await which('.hero p.small a').getAttribute('href'),/PMC5996391/);
  await which('#home-demo [data-value=label]').press('Enter');
  assert.match(await which('#home-demo').innerText(),/52 of 63 people/);
  await which('[data-value=enrolled]').press('Enter');
  assert.match(await which('#home-demo').innerText(),/66\.3%/);
  assert.match(await which('#home-demo').innerText(),/Table S3 includes all 17/);
  for(const [group,n] of Object.entries({response:61,other:6,unknown:8,miss:17}))
    assert.equal(await page.locator('#home-demo .dots .'+group).count(),n);
  await which('[data-value=label]').press('Enter');
  assert.equal(await page.locator('#home-demo .dots .unknown').count(),0);
  await which('[data-value=enrolled]').press('Enter');
  await which('[data-ref=C1]').press('Enter');
  await page.locator('dialog[open]').waitFor();
  assert.match(await which('dialog a').getAttribute('href'),/^https:\/\//);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.ref),'C1');
  await which('[href="#chapter/1"]').click();
  const detail=page.locator('.reading details');
  await detail.locator('summary').press('Enter');
  assert.match(await detail.locator('p').innerText(),/biological origins/);
  assert.ok(await detail.locator('p').isVisible());
  await which('[href="#case/1"]').click();
  await page.locator('.reading').filter({hasText:'61 of 92'}).waitFor();
  assert.equal(await page.locator('[data-answer]').count(),0);
  await which('nav [href="#technology"]').click();
  await page.locator('[name=q]').fill('AUTO3');
  await which('a[href="#variant/v-auto3"]').click();
  await page.getByText('Independent source checks').first().waitFor();
  assert.match(await which('table').innerText(),/CD19/);
  await page.goBack();
  assert.equal(await page.locator('[name=q]').inputValue(),'AUTO3');
  await which('nav [href="#labs"]').click();
  await which('a[href="#lab/8"]').click();
  await page.locator('.bigvalue').filter({hasText:'54.69%'}).waitFor();
  await which('[data-value="5"]').press('Enter');
  assert.equal(await which('[data-value="5"]').getAttribute('aria-pressed'),'true');
  await which('[data-open-search]').click();
  await page.locator('#lookup').fill('BELINDA');
  await page.locator('#answers [href="#study/belinda"]').first().press('Enter');
  await page.getByRole('heading',{level:1,name:'BELINDA'}).waitFor();
  assert.equal(await page.locator('dialog[open]').count(),0);
  await which('[href="#synthesis?trial=belinda"]').click();
  await page.getByRole('heading',{level:1,name:'Seven randomized comparisons'}).waitFor();
  assert.match(await which('[data-results]').innerText(),/1\.07/);
}
module.exports=smoke;

async function inspect(page,wide){
  return page.evaluate(wide=>{
    const issues=[],links=new Set(),sourceIds=new Set();
    const routes=['home',...Object.keys(pages),'compare','dimensions','audit?status=unreviewed','audit?paired=disagree','audit?paired=recovered','titles?match=split','titles?status=used','titles?vote=P','titles?q=10022542','study/zuma-12','study/meso-anaphylaxis','study/eliana?type=experience','registry?q=NCT03391466','registry?checked=all','registry?posted=Posted+results','coverage?unit=reports&by=year','coverage?unit=trials&by=stage','coverage?unit=studies&year=2026','technology?axis=3&coverage=missing','study/bpx-601?type=harm','synthesis?trial=zuma-7','decision-not-found'];
    const all=wide?list=>list:list=>list.slice(0,3);
    const group=(page,items)=>routes.push(...items.map(x=>page+'/'+(x.id||x.part)));
    group('chapter',A.chapters);
    group('planned',A.pending);
    group('case',A.cases);
    group('lab',labData.map((_,i)=>({id:i+1})));
    group('variant',all(A.variants));
    group('study',all(A.studies));
    group('dimension',all(A.axes));
    for(const r of routes){
      try{
        history.replaceState(null,'','#'+r);
        route();
        if(!document.title.endsWith('CAR-T therapy · Benjamin Lewis'))issues.push('Missing topic or author '+r);
        if(!main.querySelector('h1')||/Page unavailable/.test(main.textContent)&&r!=='decision-not-found')issues.push('Missing '+r);
        if(/\bundefined\b|\[object Object\]|\bNaN\b/.test(main.textContent))issues.push('Missing value '+r);
        if(document.documentElement.scrollWidth>innerWidth+1)issues.push('Overflow '+r+' '+document.documentElement.scrollWidth);
        const allIDs=Array.from(document.querySelectorAll('[id]'),x=>x.id);
        if(new Set(allIDs).size!==allIDs.length)issues.push('Duplicate ID '+r);
        if(main.querySelector('[data-answer], .quiz'))issues.push('Unexpected quiz '+r);
        if(r.startsWith('case/')){
          const c=A.cases.find(c=>'case/'+c.part===r);
          if(![c.current,c.alt,c.decision].every(s=>main.textContent.includes(s)))issues.push('Missing case evidence '+r);
        }
        if(r.startsWith('chapter/')){
          const c=A.chapters.find(ch=>'chapter/'+ch.id===r);
          const summary=main.querySelector('.reading details summary');
          if(!c.detailTitle||summary?.textContent!==c.detailTitle)issues.push('Missing detail title '+r);
          const fig=main.querySelector('figure svg');
          if(!fig||!fig.getAttribute('aria-label')||!fig.querySelector('path,circle,rect'))issues.push('Empty chapter figure '+r);
          for(const t of fig.querySelectorAll('text')){
            const b=t.getBoundingClientRect(),p=fig.getBoundingClientRect();
            if(b.left<p.left-1||b.right>p.right+1||b.top<p.top-1||b.bottom>p.bottom+2)issues.push('Label outside plate '+r+' '+t.textContent);
          }
        }
        for(const t of main.querySelectorAll('table'))if(!t.caption||!t.querySelector('th[scope=col]'))issues.push('Unlabeled table '+r);
        for(const a of main.querySelectorAll('a[href^="#"]'))links.add(a.hash.slice(1).split('?')[0]);
        for(const b of main.querySelectorAll('[data-ref]'))sourceIds.add(b.dataset.ref);
        if(r.startsWith('lab/')){
          for(const btn of Array.from(main.querySelectorAll('[data-lab-key]'))){
            const key=btn.dataset.labKey,value=btn.dataset.value;
            const match=Array.from(main.querySelectorAll('[data-lab-key]')).find(x=>x.dataset.labKey===key&&x.dataset.value===value);
            if(match){match.click();if(state().q[key]!==value)issues.push('Choice did not persist '+r+' '+value)}
          }
        }
      }catch(e){issues.push(r+' '+e.stack.slice(0,240))}
    }
    for(const id of sourceIds)if(!srcMap.has(id))issues.push('Missing source '+id);
    for(const path of links){
      const [page,id]=path.split('/');
      if(!Object.hasOwn(pages,page)&&!['chapter','case','dimension','variant','study','lab','dimensions','compare','home'].includes(page))issues.push('Unknown target '+path);
      if(page==='planned'&&id&&!A.pending.some(x=>x.id===id))issues.push('Unknown registration '+path);
      if(page==='variant'&&!variants.has(id)||page==='study'&&!studies.has(id))issues.push('Unknown detail '+path);
    }
    if(wide)for(const s of A.sources){
      try{
        showRef(s.id);
        if(!inside.querySelector('a[href^="https://"]')||!inside.textContent.includes(s.locator))issues.push('Citation '+s.id);
        for(const m of s.materials||[])if(!Array.from(inside.querySelectorAll('a')).some(a=>a.href===m.url&&a.textContent.startsWith(m.label)))
          issues.push('Supporting file '+s.id+' '+m.label);
        modal.close();
      }catch(e){issues.push(s.id+' '+e.message)}
    }
    return {issues,routes:routes.length,sources:sourceIds.size,links:links.size};
  },wide);
}
async function coverageScenario(page,go){
  await go('coverage');
  const first=page.locator('.mapCell[data-axis="0"][data-group=""]').first();
  for(const unit of ['profiles','reports','trials','studies']){
    await page.locator('[name=unit]').selectOption(unit);
    const n=Number(await first.innerText());
    await first.press('Enter');
    assert.equal(await page.locator('dialog .coverageList li').count(),n);
    await page.keyboard.press('Escape');
    assert.ok(await first.evaluate(e=>e===document.activeElement));
  }
  await page.locator('[name=by]').selectOption('year');
  await page.locator('[name=year]').selectOption('2026');
  await page.locator('[name=unit]').selectOption('reports');
  const n=await page.evaluate(()=>new Set(A.variants.flatMap(v=>v.features.map(f=>srcMap.get(f.ref))).filter(s=>s.year==='2026').map(s=>s.report)).size);
  assert.equal(Number(await first.innerText()),n);
  await go('dimension/7');
  const termLink=page.locator('table a[href^="#technology?feature="]').first();
  const term=await termLink.innerText();
  await termLink.click();
  assert.ok((await page.locator('select[name=feature]').inputValue()).endsWith(':'+term));
  await go('technology?axis=8&coverage=missing');
  assert.equal(Number((await page.locator('[data-results] .spread strong').first().innerText()).split(' ')[0]),await page.evaluate(()=>A.variants.filter(v=>!v.features.some(f=>f.axis===8)).length));
  await go('variant/v-tisa-cel');
  await page.locator('[href="#decisions?brand=Kymriah"]').first().click();
  assert.equal(await page.locator('[name=brand]').inputValue(),'Kymriah');
  await go('study/iec-ec');
  assert.match(await page.locator('main').innerText(), /53 evaluable/);
  assert.match(await page.locator('main').innerText(), /39 cases among 1,308/);
  await go('planned/aurora-mg');
  assert.match(await page.locator('main').innerText(),/NCT06799247/);
  await go('registry?q=NCT06799247');
  await page.locator('[href="#planned/aurora-mg"]').waitFor();
  await go('registry?checked=all');
  assert.equal(Number((await page.locator('[data-results] strong').first().innerText()).split(' ')[0]),await page.evaluate(()=>A.registryReview.length));
  await go('synthesis?trial=zuma-7&result=EFS');
  await page.getByText('Check against a second extraction').click();
  assert.match(await page.locator('main').innerText(),/nine new-therapy events/);
  await go('lab/2?group=enrolled');
  assert.match(await page.locator('main').innerText(),/95% CI 56–76%/);
  await go('study/bpx-601?type=benefit');
  assert.match(await page.locator('[data-results]').innerText(),/1 \/ 6/);
  await go('study/bpx-601?type=harm');
  assert.match(await page.locator('[data-results]').innerText(),/2 \/ 9/);
}
async function reviewScenario(page,go){
  await go('findings');
  await page.locator('[name=q]').fill('C199');
  const question=page.locator('[data-results] article');
  assert.equal(await question.count(),1);
  await question.locator('a[href="#study/uk-product-failure"]').press('Enter');
  await page.getByRole('heading',{level:1}).filter({hasText:/failure/i}).waitFor();
  await go('titles');
  await page.locator('[name=match]').selectOption('split');
  await page.locator('[name=q]').fill('42748447');
  const row=page.locator('[data-results] tbody tr').first();
  assert.match(await row.innerText(),/Possible primary report/);
  await row.locator('a[href^="#audit"]').press('Enter');
  await page.locator('form [name=paired]').waitFor();
  assert.equal(await page.locator('[name=q]').inputValue(),'MED:42748447');
  await go('synthesis');
  const early=page.getByRole('table',{name:'Early events by randomized group'});
  assert.match(await early.innerText(),/45 of 254/);
  assert.match(await early.innerText(),/22 of 208/);
  assert.match(await early.innerText(),/25 of 211/);
  await go('study/zuma-3?type=follow-up');
  assert.match(await page.locator('[data-results]').innerText(),/28\.4–51\.3/);
}
async function scenario(page){
  const go=async name=>{
    await page.evaluate(name=>{history.replaceState(null,'','#'+name);route()},name);
  };
  await go('home');
  await page.keyboard.press('/');
  await page.locator('#lookup').fill('ELIANA');
  await page.keyboard.press('Enter');
  await page.getByRole('heading',{level:1,name:'ELIANA'}).waitFor();
  await go('compare?left=v-cilta-cel&right=v-loop');
  await page.locator('[name=right]').selectOption('v-auto3');
  assert.match(await page.locator('table caption').innerText(),/features/);
  await page.reload();
  assert.equal(await page.locator('[name=right]').inputValue(),'v-auto3');
  await go('lab/5');
  await page.locator('select[name=origin]').selectOption({label:'Autologous'});
  await page.locator('[name=stage]').selectOption({label:'Treated humans'});
  assert.ok(await page.locator('[data-results] .card').count()>0);
  await page.locator('button[type=reset]').click();
  assert.equal(await page.locator('select[name=origin]').inputValue(),'');
  await go('lab/2?group=label');
  assert.match(await page.locator('[data-summary]').innerText(),/52 of 63/);
  await go('lab/10?survey=available');
  assert.match(await page.locator('[data-summary]').innerText(),/22\.5/);
  await go('audit?q=MED:34904798');
  assert.match(await page.locator('[data-results]').innerText(),/BELINDA|Aggressive B-Cell Lymphoma/i);
  await go('registry?allocation=RANDOMIZED&q=NCT03651128');
  assert.match(await page.locator('[data-results]').innerText(),/NCT03651128/);
  await coverageScenario(page,go);
  await reviewScenario(page,go);
  await go('technology');
  await page.locator('input[name=q]').fill('<em>no such phrase</em>');
  await page.reload();
  assert.equal(await page.locator('form em').count(),0);
  assert.ok(await page.locator('.empty').count());
  await go('downloads');
  for(const key of ['evidence','examples']){
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator(`[data-download="${key}"]`).first().click()]);
    const filename=download.suggestedFilename();
    assert.equal(filename,'CAR-T-'+key+'.zip');
    assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync(path.join(root,'output/data',filename))));
    await download.delete();
  }
}
async function run(){
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',timeout:120000});
  const server=http.createServer((req,res)=>{
    if(req.url!=='/reviews/CAR-T-Atlas/')return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(path.join(root,'index.html')).pipe(res);
  });
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const url=`http://127.0.0.1:${server.address().port}/reviews/CAR-T-Atlas/`;
    const issues=[];
    for(const width of [1440,390,768,320]){
      const file=width!==768;
      const page=await browser.newPage({offline:file,hasTouch:width<800,reducedMotion:width===768?'reduce':'no-preference',viewport:{width,height:900}});
      page.setDefaultTimeout(60000);
      page.on('request',req=>{if(!req.url().startsWith(file?'file:':url)&&!/^blob:|^data:/.test(req.url()))issues.push('Remote request '+req.url())});
      page.on('pageerror',err=>issues.push(String(err.stack).slice(0,400)));
      await page.goto(file?pathToFileURL(path.join(root,'index.html')).href:url);
      if(width!==320)await smoke(page);
      if(width===390){
        await page.locator('a[href="#home"]').first().tap();
        await page.locator('button[data-value=enrolled]').tap();
        assert.match(await page.locator('#home-demo').innerText(),/61 of 92/);
      }
      if(width===1440||width===768)await scenario(page);
      const result=await inspect(page,width===1440);
      issues.push(...result.issues.map(m=>width+'px · '+m));
      console.log(width,'px',file?'offline':'local HTTP',result.routes,'routes',result.links,'link targets',result.sources,'citations',result.issues.length,'issues');
      await page.close();
    }
    assert.deepEqual(issues,[]);
  }finally{server.close();await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
