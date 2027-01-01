"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const {pathToFileURL} = require("node:url");
const {once} = require("node:events");
const {createHash} = require("node:crypto");
const folder = path.resolve(__dirname, "..");
const read = name => JSON.parse(fs.readFileSync(path.join(folder,"data",name+".json"),"utf8"));
const root = (page, section) => page.locator('main[data-route="'+section+'"]');
const click = (page,key,value) => page.locator('[data-set="'+key+'"][data-value="'+value+'"]').first().click();
const select = (page,key,value) => page.locator("#f-"+key).selectOption(value);
const action = (page,key) => page.locator('[data-action="'+key+'"]').first().click();

async function go(page, route) {
  const hash = "#"+route;
  await page.evaluate(hash => {location.hash=hash},hash);
  await root(page,route.split("?")[0]).waitFor();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>resolve())));
}

async function smoke(page) {
  await root(page,"home").waitFor();
  await click(page,"step","bind");
  assert.match(await root(page,"home").innerText(), /213\s*\/\s*1,427/);
  await page.locator('main .hero a[href="#case/signal"]').click();
  await root(page,"case/signal").waitFor();
  await click(page,"joint","table");
  assert.match(await root(page,"case/signal").innerText(),/576/);
  await go(page,"case/cellchat");
  await action(page,"example-mask");
  assert.match(await root(page,"case/cellchat").innerText(),/Group filtered/);
  await go(page,"case/nichenet");
  await click(page,"scope","agnostic");
  assert.match(await root(page,"case/nichenet").innerText(), /2\s*\/\s*621/);
  await go(page,"case/paired");
  await click(page,"min","20");
  assert.match(await root(page,"case/paired").innerText(),/Only one participant/);
}
module.exports=smoke;

async function interact(page) {
  await go(page,"case/receptors");
  await select(page,"sub","unknown");
  assert.match(await page.locator(".metrics").innerText(),/Unavailable/);
  await select(page,"sub","0");
  assert.match(await page.locator(".metrics").innerText(),/0/);
  await click(page,"names","collision");
  assert.match(await page.locator("main").innerText(),/duplicate symbol/);
  await go(page,"case/signal");
  await select(page,"site","Lymph node");
  await select(page,"ligand","CXCL12");
  assert.match(await page.locator(".metrics").innerText(),/CXCR7/);
  await go(page,"case/cellchat");
  await action(page,"reverse");
  assert.equal(await page.locator("#f-from").inputValue(),"LC");
  await page.locator('[data-pair="0,6"]').click();
  assert.match(await page.locator(".metrics").innerText(),/0\.55991/);
  await click(page,"model","trim");
  await click(page,"edge","weight");
  await click(page,"skin","NL");
  await action(page,"example-mask");
  assert.match(await page.locator("main").innerText(),/0\.075055/);
  await go(page,"case/nichenet");
  await click(page,"scope","agnostic");
  await select(page,"gene","TGFB1");
  await click(page,"scope","literal");
  assert.match(await page.locator("main").innerText(),/Outside the CAF screen/);
  await click(page,"scope","agnostic");
  await click(page,"gene","TGFB2");
  await click(page,"scope","broad");
  await click(page,"top","96");
  await page.locator("#f-hits").press("ArrowRight");
  assert.equal(await page.locator("#f-hits").inputValue(),"6");
  await go(page,"case/compare");
  assert.match(await page.title(),/Single-cell communication analysis · Benjamin Lewis/);
  assert.match(await page.locator(".comparison .big-value").first().innerText(),/0\s+of 4/i);
  assert.match(await page.locator(".comparison .big-value").last().innerText(),/1\s+of 212/i);
  await select(page,"model","trim");
  assert.match(await page.locator(".comparison .big-value").first().innerText(),/1\s+of 4/i);
  assert.match(await page.locator(".comparison .big-value").last().innerText(),/1\s+of 212/i);
  assert.match(await page.locator(".comparison").innerText(),/ACVR1 \+ TGFBR1 \+ TGFBR2/);
  assert.match(await page.locator(".comparison").innerText(),/strictly exceeded/);
  assert.match(await page.locator(".investigation").innerText(),/0\.26/);
  await select(page,"gene","CXCL12");
  await go(page,"case/paired");
  await select(page,"sender","LC");
  await page.locator("#f-min").press("End");
  assert.match(await page.locator(".support .big-value").innerText(),/4\s+of 10/);
  await select(page,"sender","Tcell");
  assert.match(await page.locator(".support").innerText(),/No complete pairs/);
  await click(page,"analysis","effect");
  assert.match(await page.locator(".metrics").innerText(),/3\.467/);
  await click(page,"analysis","multi");
  assert.match(await page.locator(".metrics").innerText(), /Shared pairs/);
  await click(page,"contrast","Normal-Tumor");
  await select(page,"origin","Fibroblast");
  await select(page,"destination","KC_other");
  const selected = await page.locator(".tab-page .direction").innerText();
  await page.reload();
  assert.equal(await page.locator(".tab-page .direction").innerText(),selected);
  await go(page,"case/spatial");
  assert.equal(await page.locator(".map svg line").count(),127);
  await click(page,"radius","2");
  assert.equal(await page.locator(".map svg line").count(),551);
  await action(page,"swap-map");
  await select(page,"resolution","fine");
  await select(page,"marker","Dll1");
  assert.match(await page.locator("main").innerText(),/Contact requires finer resolution/);
  await go(page,"case/validation");
  assert.match(await page.locator("main").innerText(),/pathway inhibitor cannot distinguish the ligand isoforms/);
  assert.equal(await page.locator('[data-set="claim"]').count(),0);
  await go(page,"case/validation?claim=response");
  assert.match(await page.locator("main").innerText(),/SCC9 responsiveness/);
  await go(page,"methods");
  await select(page,"goal","multi");
  assert.match(await page.locator(".recommend").innerText(),/independent biological replication/);
  await select(page,"assay","counts");
  await page.locator("#f-repeat").check();
  await page.locator("#f-contrast").check();
  assert.match(await page.locator(".recommend").innerText(),/Candidate workflow/i);
  await page.keyboard.press("/");
  await page.locator("#query").fill("TGFB2");
  assert.ok(await page.locator("#matches a").count());
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").isVisible(),false);
  await go(page,"exercise/E09");
  assert.match(await page.locator(".result").innerText(),/cell-count filter/);
  await page.locator('a[href*="exercise=E09"]').click();
  await root(page,"case/cellchat").waitFor();
  assert.match(await page.locator("main").innerText(),/Group filtered/);
  await page.goBack();
  await root(page,"exercise/E09").waitFor();
}

async function verifyLayout(page) {
  const state=await page.evaluate(()=>{
    const nav=document.querySelector(".mast nav");
    return {
      overflow:document.documentElement.scrollWidth>innerWidth+1,
      menu:nav.scrollWidth>nav.clientWidth+1,
      title:document.querySelectorAll("main h1").length,
      invalid:document.querySelector("main").textContent.match(/NaN|undefined|\[object Object\]/)?.[0],
      links:[...document.querySelectorAll("main a[href^='#']")].map(a=>a.hash.slice(1).split("?")[0])
    };
  });
  assert.ok(!state.overflow&&!state.menu&&state.title===1&&!state.invalid,
    JSON.stringify([page.url(),page.viewportSize(),{...state,links:null}]));
  return state.links;
}

async function audit(page) {
  const basic=["home","cases","lessons","exercises","methods","sources","downloads","glossary",
    ...read("library").cases.map(c=>"case/"+c.slug)];
  const routes=new Set([...basic,...read("lessons").map(l=>"lesson/"+l.id),
    ...read("exercises").map(e=>"exercise/"+e.id),...read("sources").map(s=>"source/"+s.key)]);
  const linked=new Set();
  for(const route of routes) {
    await go(page,route);
    for(const target of await verifyLayout(page))linked.add(target);
    if(route.startsWith("exercise/")) {
      const e=read("exercises").find(x=>route==="exercise/"+x.id);
      assert.equal(await page.locator('h1').innerText(),e.title);
      assert.ok((await page.locator('.result').innerText()).includes(e.result));
      assert.ok((await page.locator('main').innerText()).includes(e.interpretation));
      assert.equal(await page.locator('[data-answer],[data-action=reset-answer]').count(),0);
    }else if(route.startsWith("lesson/")){
      const topic=read("lessons").find(x=>route==="lesson/"+x.id);
      assert.equal(await page.locator('h1').innerText(),topic.title);
      assert.ok((await page.locator('main').innerText()).includes(topic.note));
    }
  }
  for(const route of linked)assert.ok(routes.has(route),"Broken internal link "+route);
  const detail=["case/paired?analysis=effect","case/paired?analysis=multi","case/nichenet?scope=agnostic",
    "case/cellchat?model=trim","case/compare?gene=INHBA","lesson/C01","exercise/E08","source/ccmethod"];
  for(const width of [320,375,450,800,951,1111,1440]) {
    await page.setViewportSize({width,height:852});
    for(const route of [...basic,...detail]) {
      await go(page,route);
      if(route.startsWith("case/"))await page.locator("main details").evaluateAll(nodes=>nodes.forEach(n=>n.open=true));
      await verifyLayout(page);
      if(route==="home"){
        assert.equal(await page.locator(".hero h1").evaluate(h=>Math.round(h.clientHeight/parseFloat(getComputedStyle(h).lineHeight))),2);
      }
    }
  }
  await page.setViewportSize({width:390,height:830});
  await go(page,"case/cellchat");
  await page.locator(".jump").selectOption("nichenet");
  await root(page,"case/nichenet").waitFor();
  console.log("Checked",routes.size,"reader routes, worked examples, internal links and responsive layouts.");
}

async function downloads(page) {
  await go(page,"downloads");
  const chapter=JSON.parse(fs.readFileSync(path.join(folder,"chapter.json"),"utf8"));
  const digest=file=>createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  for(const [i,name] of ["guide","evidence","examples"].entries()){
    const file=path.join(folder,chapter.resources[name]);
    const [dl]=await Promise.all([page.waitForEvent("download"),page.locator('[data-download="'+i+'"]').click()]);
    assert.equal(dl.suggestedFilename(),path.basename(file));
    assert.equal(digest(await dl.path()),digest(file));
  }
  const [download]=await Promise.all([page.waitForEvent("download"),action(page,"offline")]);
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"communication-reader-"));
  const local=path.join(dir,"Communication-Atlas.html");
  try {
    await download.saveAs(local);
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(local).href+"#case/paired?analysis=multi");
    await root(page,"case/paired").waitFor();
    assert.match(await page.locator(".metrics").innerText(),/Shared pairs/);
    await go(page,"downloads");
    const [guide]=await Promise.all([page.waitForEvent("download"),page.locator("[data-download]").first().click()]);
    assert.equal(digest(await guide.path()),digest(path.join(folder,chapter.resources.guide)));
  } finally {
    await page.context().setOffline(false);
    fs.unlinkSync(local);
    fs.rmdirSync(dir);
  }
}

async function main() {
  const {chromium}=require("playwright");
  const file=path.join(folder,"index.html");
  const server=http.createServer((req,res)=>{
    if(!["/","/index.html"].includes(req.url)){res.writeHead(404);res.end();return}
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
    fs.createReadStream(file).pipe(res);
  });
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const errors=[];
    const context=await browser.newContext({acceptDownloads:true});
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await context.route(/^https?:/,route=>{
      if(new URL(route.request().url()).hostname==="127.0.0.1")return route.continue();
      errors.push("Unexpected request "+route.request().url());
      return route.abort();
    });
    await context.setOffline(true);
    await page.goto(pathToFileURL(file).href);
    await smoke(page);
    await interact(page);
    await audit(page);
    assert.deepEqual(errors,[]);
    await context.setOffline(false);
    server.listen(0,"127.0.0.1");
    await once(server,"listening");
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    await smoke(page);
    await downloads(page);
    assert.deepEqual(errors,[]);
    console.log("Verified offline and loopback behavior, three file digests and the saved reader.");
  } finally {
    if(server.listening)server.close();
    await browser.close();
  }
}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1});
