'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const os=require('node:os');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const chapter=JSON.parse(fs.readFileSync(path.join(root,'chapter.json'),'utf8'));
const entry=path.join(root,chapter.entry);

async function routeTo(page,hash) {
  await page.evaluate(hash=>{location.hash=hash;},hash);
  await page.waitForFunction(hash=>typeof current!=='undefined'&&current===hash&&document.querySelector('main h1'),hash);
}
async function overflow(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
}
async function smoke(page) {
  assert.match(await page.locator('.intro').innerText(),/Distances and fitted values/);
  assert.match(await page.title(),/Linear Algebra.*Benjamin Lewis/);
  assert.equal(await page.locator('.intro a[href="#airway"]').count(),1);
  assert.equal(await page.locator('.imprint a').last().getAttribute('href'),'https://gitbenlewis.github.io/reviews/#methodology');
  assert.equal(await page.locator('[data-predict],#check-count').count(),0);
  await page.locator('[data-trace="3"]').press('Enter');
  assert.match(await page.locator('.trace').innerText(),/S4.*−2\.828.*2\.828/s);
  await page.locator('[data-mirror]').press('Enter');
  await page.getByRole('button',{name:'Mirror PC1 and its loading'}).press('Enter');
  await page.locator('#opening a[href="#lab/10"]').press('Enter');
  await page.locator('#ctrl-mode').selectOption('triple');
  assert.match(await page.locator('.live').innerText(),/52\.94%/);
  await page.locator('[data-reset-lab]').press('Enter');
  assert.match(await page.locator('.live').innerText(),/88\.89%/);
  await page.locator('main .cite').first().press('Enter');
  await page.locator('.source').waitFor();
  assert.match(new URL(page.url()).hash,/^#source-\d+$/);
  await overflow(page);
}
module.exports=smoke;

async function labs(page){
  const checks=[
    [1,'All keys match',[['order','duplicate']],'Duplicate S3'],
    [2,'S1 scores 14',[['col','2']],'Incompatible shapes'],
    [3,'0.5',[['b','0']],'Zero length'],
    [4,'choice for Q is U',[['scale','3']],'choice for Q is V'],
    [5,'(2, 1)',[['bx','4'],['by','2']],'No unique pair'],
    [6,'(−1, 3)',[['order','sr']],'(1, 2)'],
    [7,'(12, −4, 0)',[['t','3']],'(12, −1, −3)'],
    [8,'1000',[['delta','0']],'Rank dropped to one'],
    [9,'long axis',[['c','3']],'Impossible covariance'],
    [10,'88.89%',[['mode','tie'],['angle','45']],'50%'],
    [11,'squared error 4 ',[['method','random']],'6.4711'],
    [12,'product is unchanged',[['paired',false]],'only one factor'],
    [13,'0.5625',[['lambda','1']],'0.0241'],
    [14,'4.802224',[['k2',false]],'output is 5.'],
    [15,'not estimable',[['a',true]],'contrast is estimable'],
    [16,'stays fixed',[['fit','all'],['shift','3']],'contaminated transfer test'],
    [17,'240,400,004',[['density','0']],'400,004'],
    [18,'2 components',[['bridge',false]],'3 components'],
    [19,'99.01%',[['rank','2']],'entire simulated signal'],
    [20,'Two sample IDs',[['repair',true],['contrast','sum']],'Consistent']
  ];
  for(const [id,defaultText,edits,changedText] of checks){
    await routeTo(page,'lab/'+String(id).padStart(2,'0'));
    const initial=await page.locator('.live').innerText();
    assert.ok(initial.includes(defaultText),`L${id} needs ${defaultText} in ${initial.slice(0,300)}`);
    for (const [key,value] of edits) {
      const field=page.locator('#ctrl-'+key);
      if(typeof value==='boolean')await field.setChecked(value);
      else if(await field.evaluate(el=>el.tagName)==='SELECT')await field.selectOption(value);
      else await field.fill(value);
    }
    const changed=await page.locator('.live').innerText();
    assert.notEqual(initial,changed,`L${id} failed to respond`);
    assert.ok(changed.includes(changedText),`L${id} needs ${changedText} in ${changed.slice(0,300)}`);
    await page.locator('[data-reset-lab]').press('Enter');
    assert.equal(await page.locator('.live').innerText(),initial,`L${id} reset`);
    await overflow(page);
  }
  console.log('PASS lab inputs, output changes, error states and resets');
}
async function workedEquations(page){
  await routeTo(page,'lesson/31');
  await page.locator('.reading section details summary').press('Enter');
  assert.match(await page.locator('.reading details[open]').innerText(),/C − 8 \+ 8\(b − 1\)²/);
  await routeTo(page,'lab/13');
  await page.locator('#lab-result details summary').first().press('Enter');
  const values=page.locator('#lab-result details[open] .equations');
  assert.match(await values.nth(1).innerText(),/β₁ ≈ −3/);
  const select=page.locator('#ctrl-lambda');
  await select.focus();
  for(const value of await select.locator('option').evaluateAll(nodes=>nodes.map(n=>Number(n.value)))){
    await select.selectOption(String(value));
    const loss=await values.last().innerText();
    const a=4+value, d=4.16+value, det=a*d-16;
    const b1=(8*d-4*8.8)/det, b2=(a*8.8-32)/det;
    assert.ok(Math.abs(Number(loss.split('≈').at(-1))-(21-8*b1-8.8*b2))<1e-6);
    assert.ok(await select.evaluate(el=>el===document.activeElement));
    await overflow(page);
  }
}

async function mathChecks(page){
  const report=await page.evaluate(()=>{
    const failures=[];
    let comparisons=0;
    function near(got,expected,name,tol=1e-8){
      comparisons++;
      if(!Number.isFinite(got)||Math.abs(got-expected)>tol*Math.max(1,Math.abs(expected)))failures.push([name,got,expected]);
    }
    const raw=result.opening;
    const r=pca();
    r.score.forEach((row,i)=>row.forEach((t,j)=>near(t,raw.scores[i][j],'score')));
    r.z.forEach((row,i)=>row.forEach((t,j)=>near(t,raw.centered[i][j],'centered')));
    gram(r.z).forEach((row,i)=>row.forEach((t,j)=>near(t,raw.gram[i][j],'Gram')));
    for(const [mode,e1,e2] of [['raw',32,4],['triple',36,32],['tie',32,32],['standard',6,3]]){
      for(const angle of mode==='tie'?[0,5,30,45,75,90]:[0]){
        const fit=pca(mode,angle,'pair');
        near(fit.share,e1/(e1+e2),mode+' share');
        near(fit.spectrum[0],e1,mode+' leading energy');
        near(fit.maxDiff,0,mode+' distances');
        near(fit.gap,0,mode+' projector');
        near(fit.error,0,mode+' fitted error');
        fit.b.forEach((row,i)=>row.forEach((x,j)=>near(x,raw.fitted[i][j],mode+' fitted entries')));
        const one=fit.score.map(([t])=>fit.axes[0].map(x=>t*x));
        near(fro2(delta(fit.z,one)),e2,mode+' discarded error');
      }
    }
    near(pca('raw',0,'score').error,128,'unpaired reflection');
    const seeded=rankLab({mode:'raw',rank:1,angle:0,method:'random'});
    near(Number(seeded.summary.match(/squared error ([0-9.]+) in/)[1]),result.exercises.E06.sketch_sse,'seeded sketch',1e-4);
    near(ridgeFit(0).residual,result.exercises.E04.residual,'QR and ridge-free fit');
    near(ridgeFit(1).mse,0.024082673885881187,'ridge validation');
    const fixed=trainMap(0,false),perturbed=trainMap(7,false);
    near(fro2(delta(fixed.proj,perturbed.proj)),0,'held-out perturbation');
    near(norm(sub(fixed.mu,perturbed.mu)),0,'held-out mean');
    if(fro2(delta(fixed.proj,trainMap(7,true).proj))<.01)failures.push('leakage test is insensitive');
    for(const k of [1,2])for(const bridge of [false,true]){
      const g=graphData(k,bridge);
      near(g.groups.length,bridge?2:3,'components');
      g.walk.forEach((row,i)=>{
        near(sum(row),1,'transition row');
        near(sum(g.lap[i]),0,'Laplacian row');
        g.adj[i].forEach((v,j)=>near(v,g.adj[j][i],'symmetry'));
      });
    }
    const a=result.airway;
    for(let j=0;j<a.genes.length;j++){
      near(mean(a.differences.map(r=>r[j])),a.contrast[j],'paired contrast');
      const h=a.transfer;
      for(const [i,s] of a.samples.entries()){
        near(Math.log2(1+1e6*D.airway_counts[j][s.run]/Number(s.assigned)),a.values[i][j],'CPM');
      }
    }
    const h=a.transfer;
    a.values.forEach((row,i)=>mv(tr(h.axes),sub(row,h.mean)).forEach((z,j)=>{
      near(z,h.scores[i][j],'transfer coordinate');
    }));
    return {failures,comparisons};
  });
  assert.deepEqual(report.failures,[]);
  console.log(`PASS ${report.comparisons} numerical comparisons against analytical and saved reference values`);
}
async function boundaries(page){
  await routeTo(page,'lab/01');
  await page.locator('#ctrl-order').selectOption('missing');
  assert.match(await page.locator('#lab-status').innerText(),/Missing S2/);
  await routeTo(page,'lab/04');
  await page.locator('#ctrl-constant').check();
  assert.match(await page.locator('#lab-status').innerText(),/correlation comparison is undefined/);
  await routeTo(page,'lab/05');
  await page.locator('#ctrl-ax').press('ArrowRight');
  assert.equal(await page.locator('#ctrl-ax').inputValue(),'2.5');
  await page.locator('[data-reset-lab]').click();
  const handle=page.locator('[data-handle=a]');
  await handle.scrollIntoViewIfNeeded();
  const box=await handle.boundingBox();
  const plane=await page.locator('.drag-plane').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(plane.x+plane.width*.5,plane.y+plane.height*.5,{steps:4});
  await page.mouse.up();
  assert.equal(await page.locator('#ctrl-ax').inputValue(),'0');
  await routeTo(page,'lab/10');
  await page.locator('[data-sample="2"] circle').first().click();
  assert.equal(await page.locator('#ctrl-sample').inputValue(),'2');
  await page.locator('#ctrl-flip').selectOption('score');
  assert.match(await page.locator('.live').innerText(),/128/);
  await page.locator('#ctrl-mode').selectOption('standard');
  assert.match(await page.locator('.live').innerText(),/66\.67%/);
  await routeTo(page,'lab/11');
  await page.locator('#ctrl-mode').selectOption('tie');
  await page.locator('#ctrl-angle').fill('40');
  assert.match(await page.locator('#lab-status').innerText(),/squared error 32 /);
  await routeTo(page,'lab/14');
  for(const key of ['k1','k2','k3'])await page.locator('#ctrl-'+key).uncheck();
  assert.match(await page.locator('#lab-status').innerText(),/Empty mask/);
  await routeTo(page,'lab/18');
  await page.locator('#ctrl-start').selectOption('I');
  assert.match(await page.locator('#lab-result > .scroll tbody tr').last().innerText(),/Isolate\s+0\s+0\s+1\s+1/);
  await routeTo(page,'lab/20');
  await page.locator('#ctrl-axes').selectOption('new');
  assert.match(await page.locator('.live').innerText(),/1\.4142/);
  console.log('PASS pointer drag, keyboard alternatives, tie, sign, isolate and empty-mask cases');
}
async function navigate(page){
  await page.locator('[data-back]').press('Enter');
  await page.locator('#ctrl-mode').waitFor();
  await routeTo(page,'lessons/bio');
  await page.locator('#query').fill('pairing');
  await page.locator('.lesson-list a').first().press('Enter');
  await page.locator('.reading article').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H1');
  assert.equal(await page.locator('[data-check],.quiz').count(),0);
  await page.locator('.reading details summary').first().press('Enter');
  assert.ok(await page.locator('.reading details p').first().isVisible());
  await page.reload();
  assert.match(await page.locator('h1').innerText(),/Pairing/);
  await page.goBack();
  assert.equal(await page.locator('#query').inputValue(),'pairing');
  await page.locator('[data-clear]').click();
  assert.equal(await page.locator('#query').inputValue(),'');
  await routeTo(page,'search');
  await page.locator('#query').fill('not-a-real-topic');
  await page.locator('.empty').waitFor();
  await page.locator('#query').fill('GSE52778');
  await page.locator('a.hit[href="#airway"]').waitFor();
  await routeTo(page,'lab/0');
  assert.match(await page.locator('h1').innerText(),/outside/);
  await page.locator('main a[href="#start"]').press('Enter');
  await page.locator('#opening').waitFor();
  console.log('PASS source link, routing, keyboard, reload, retained filters, methods and invalid link');
}

async function capstones(page){
  await routeTo(page,'wine');
  assert.match(await page.locator('#test-result').innerText(),/95\.24%/);
  await page.locator('#wine-rank').selectOption('7');
  assert.match(await page.locator('#validation-result').innerText(),/Rank 7.*rank 3/);
  assert.match(await page.locator('#test-result').innerText(),/95\.24%/);
  const outcomes=await page.evaluate(()=>{
    const el=document.querySelector('#wine-id');
    return Array.from(el.options,(option,i)=>{
      el.value=option.value;
      el.dispatchEvent(new Event('change',{bubbles:true}));
      return [option.textContent,Number(document.querySelectorAll('#wine-row dd')[1].textContent),result.wine.results.pca.prediction[i]];
    });
  });
  for(const [id,decision,expected] of outcomes)assert.equal(decision,expected,id);
  await overflow(page);
  await routeTo(page,'airway');
  assert.match(await page.locator('#pairs').innerText(),/−0\.448919/);
  await page.locator('#gene').selectOption({label:'ENSG00000000005'});
  assert.match(await page.locator('#pairs').innerText(),/All values coincide/);
  assert.match(await page.locator('#map').innerText(),/79\.21%/);
  assert.match(await page.locator('.map-summary').innerText(),/−0\.9315.*1\.286.*1\.5879.*1\.3298/s);
  await page.locator('#mirror-axis').check();
  assert.match(await page.locator('.map-summary').innerText(),/\(0\.9315.*1\.286.*1\.5879.*1\.3298/s);
  const pairs=await page.locator('#pairs').innerText();
  await page.locator('#fit-set').selectOption('exploratory');
  assert.match(await page.locator('#map').innerText(),/72\.57%/);
  assert.match(await page.locator('.map-summary').innerText(),/0\.753.*1\.1352.*0\.8469.*in-sample/s);
  assert.equal(await page.locator('#pairs').innerText(),pairs);
  await page.locator('#fit-set').selectOption('transfer');
  assert.match(await page.locator('.map-summary').innerText(),/1\.3298/);
  await overflow(page);
  console.log(`PASS frozen Wine comparison, ${outcomes.length} projected decisions, paired contrast and held-out line`);
}
async function downloads(page){
  await routeTo(page,'offline');
  for(const [key,name] of Object.entries(chapter.resources)){
    const link=page.locator(`[data-file="${key}"]`);
    const [dl]=await Promise.all([page.waitForEvent('download',{timeout:30000}),link.click()]);
    assert.equal(dl.suggestedFilename(),path.basename(name));
    assert.equal(await dl.failure(),null);
    assert.ok(fs.readFileSync(await dl.path()).equals(fs.readFileSync(path.join(root,name))),key);
  }
  console.log('PASS downloaded HTML, guide and both ZIPs match the local release files');
}
async function auditViews(page,widths){
  for(const width of widths){
    await page.setViewportSize({width,height:844});
    const report=await page.evaluate(()=>{
      const errors=[];
      const routes=['start','replay','lessons','lessons/core','lessons/all','lessons/ml','lessons/bio','labs','reference','cases','search','sources','offline','progress',
        ...lessons.map(l=>`lesson/${num(l.id)}`),...D.labs.map(l=>`lab/${num(l.id)}`),
        ...D.exercises.map(e=>`exercise/${num(e.id)}`),...D.sources.map(s=>`source-${s.id}`),'wine','airway'];
      const links=new Set();
      const check=(hash)=>{
        if(document.documentElement.scrollWidth>innerWidth+1)errors.push(`${hash} overflow`);
        const ids=$$('[id]').map(e=>e.id);
        if(ids.length!==new Set(ids).size)errors.push(`${hash} duplicate id`);
        for(const el of $$('input,select')){
          if(!el.labels.length&&!el.getAttribute('aria-label'))errors.push(`${hash} label ${el.id}`);
        }
        for(const t of $$('table')){
          if(!t.caption||!t.querySelector('thead th[scope=col]')||!t.querySelector('tbody th[scope=row]'))errors.push(`${hash} table`);
        }
        for(const svg of $$('main svg')){
          if(!svg.getAttribute('aria-label')||!svg.querySelector('title'))errors.push(`${hash} diagram`);
        }
        for(const el of $$('main a[href^="#"]'))links.add(el.hash.slice(1));
        if(/\b(NaN|Infinity)\b/.test(reader.innerText))errors.push(`${hash} invalid number`);
      };
      for(const hash of routes){
        activeLab=0;
        reader.innerHTML=pageFor(hash);
        if(activeLab)updateLab();
        if(hash==='wine'&&!$('#test-result select'))errors.push('held-out examples unavailable');
        if(hash==='airway')$('#map').innerHTML=airwayScores('exploratory');
        for(const d of $$('details'))d.open=true;
        if($$('main h1').length!==1)errors.push(`${hash} heading`);
        check(hash);
        if(activeLab){
          for(const c of specs[activeLab]){
            const original=state[c.key];
            for(const value of c.box?[true,false]:c.items?c.items.map(i=>i[0]):[c.min,c.max]){
              state[c.key]=value;updateLab();check(`${hash} ${c.key}=${value}`);
            }
            state[c.key]=original;
          }
        }
      }
      for(const hash of links)if(pageFor(hash).includes('That page is outside this atlas'))errors.push(`invalid #${hash}`);
      route();
      return {errors,routes:routes.length,links:links.size};
    });
    assert.deepEqual(report.errors,[]);
    console.log(`PASS ${report.routes} views, ${report.links} destinations and control boundaries at ${width}px`);
  }
}
async function run(){
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const {chromium}=require(fs.existsSync(cached)?cached:'playwright');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const server=http.createServer((req,res)=>{
    if(!['/reviews/Linear-Algebra-Atlas/','/reviews/Linear-Algebra-Atlas/index.html'].includes(req.url)){
      res.writeHead(404).end();return;
    }
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    fs.createReadStream(entry).pipe(res);
  });
  const errors=[];
  try{
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    console.log('Chrome',browser.version());
    const served=`http://127.0.0.1:${server.address().port}/reviews/Linear-Algebra-Atlas/`;
    for(const offline of [true,false]){
      const context=await browser.newContext({offline,viewport:{width:offline?1280:320,height:870},hasTouch:!offline,isMobile:!offline});
      const page=await context.newPage();
      page.setDefaultTimeout(9000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',r=>errors.push(r.url().slice(0,180)));
      await page.route('**/*',route=>{
        const uri=route.request().url();
        if(uri.startsWith('file:')||uri.startsWith(served))return route.continue();
        errors.push(uri.slice(0,180));return route.abort();
      });
      await page.goto(offline?pathToFileURL(entry).href:served);
      await smoke(page);
      await navigate(page);
      if(offline){
        await mathChecks(page);
        await labs(page);
        await boundaries(page);
      }else{
        await page.locator('[data-trace="1"]').tap();
        assert.match(await page.locator('.trace').innerText(),/S2/);
      }
      await workedEquations(page);
      await capstones(page);
      await downloads(page);
      await auditViews(page,offline?[1280,768]:[320,390]);
      assert.deepEqual(errors,[]);
      console.log('PASS',offline?'disk reader, no network':'local HTTP with touch');
      await context.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
