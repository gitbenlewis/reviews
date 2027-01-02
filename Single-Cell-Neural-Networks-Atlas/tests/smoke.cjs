"use strict";
const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const {once}=require("node:events");
const http=require("node:http");
const path=require("node:path");
const fs=require("node:fs");
const os=require("node:os");
const {pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"..");
const contents=rel=>fs.readFileSync(path.join(root,rel));
const meta=JSON.parse(contents("chapter.json"));
const digest=buffer=>createHash("sha256").update(buffer).digest("hex");
const view=async(p,k)=>p.locator('main[data-route="'+k+'"]').waitFor();
const selector=(p,k)=>p.locator("#sel-"+k);
const click=async(p,k,value)=>p.locator('button[data-key="'+k+'"][value="'+value+'"]').click();
const mainText=p=>p.locator("main").innerText();
async function go(p,hash){
  await p.evaluate(async h=>{
    if(location.hash==="#"+h)return;
    const done=new Promise(resolve=>addEventListener("hashchange",resolve,{once:true}));
    location.hash=h;
    await done;
  },hash);
}

async function smoke(page){
  await view(page,"home");
  assert.match(await mainText(page),/Benjamin Lewis/);
  await page.locator('main .hero a[href="#study"]').click();
  await view(page,"study");
  await selector(page,"variation").selectOption("law");
  assert.match(await mainText(page),/scVI · ZINB/);
  await click(page,"kind","site");
  assert.match(await mainText(page),/4 splits/i);
  await go(page,"likelihood");
  await selector(page,"x").selectOption("1");
  assert.match(await mainText(page),/0.2877 nats/);
  await go(page,"model/scvi?vs=scanvi");
  assert.equal(await page.locator("h1").textContent(),"scVI and scANVI");
  await go(page,"home");
}
module.exports=smoke;

async function layout(p){
  const bad=await p.evaluate(()=>{
    const issues=[];
    if(document.body.scrollWidth>innerWidth+1)issues.push("overflow "+document.body.scrollWidth);
    if(document.querySelectorAll("h1").length!==1)issues.push("article title");
    if(!document.querySelector(".byline"))issues.push("date or attribution");
    if(/\bNaN\b|undefined|\bInfinity\b/.test(document.querySelector("main").textContent))issues.push("invalid output");
    for(const el of document.querySelectorAll("main input,main button,main select,main a, main summary")){
      if(!el.closest("label")&&!el.getAttribute("aria-label")&&!el.textContent.trim())issues.push(el.outerHTML);
      if(el.closest(".scroll,pre"))continue;
      const rect=el.getBoundingClientRect();
      if(rect.right>innerWidth+1||rect.left<-1)issues.push(el.tagName+" outside view");
    }
    for(const fig of document.querySelectorAll("main svg")){
      if(!fig.getAttribute("aria-label"))issues.push("Missing figure label");
      const box=fig.viewBox.baseVal;
      for(const elem of fig.querySelectorAll("text")){
        const r=elem.getBBox();
        if(r.x < -1||r.x+r.width>box.width+1||r.y< -1||r.y+r.height>box.height+1)issues.push("Clipped axis "+elem.textContent);
      }
    }
    const ids=Array.from(document.querySelectorAll("[id]"),e=>e.id);
    if(ids.length!==new Set(ids).size)issues.push("duplicate IDs");
    return issues;
  });
  assert.deepEqual(bad,[],p.url()+" · "+p.viewportSize().width+" · "+bad.join(", "));
}

async function audit(p){
  const sections=await p.evaluate(()=>[
    ...pages.map(s=>s[0]),
    ...D.models.map(m=>"model/"+m.id),
    ...D.comparisons.map(r=>"comparison/"+r.id)
  ]);
  const paths=new Set(sections.flatMap(k=>[k,"#"+k]));
  for(const width of [1360,390,320]){
    await p.setViewportSize({width,height:850});
    for(const id of sections){
      await go(p,id);
      await layout(p);
      const hrefs=await p.evaluate(()=>Array.from(document.querySelectorAll('main a[href^="#"]'),a=>a.hash.split("?")[0]));
      for(const h of hrefs)assert(paths.has(h),h);
    }
    for(const route of ["model/jointembeddingscvi?vs=contrastivevi","model/stereoscope?vs=destvi",
      "study?metric=ece&variation=seed","study?kind=site","study?kind=cell","proteins?marker=CD71","python?file=marker.py","packages?check=conflicts&package=scgpt"]){
      await go(p,route);
      await layout(p);
    }
    for(const model of ["scvi","scanvi","totalvi"]){
      await go(p,"architecture?cell=1&gene=0&graph="+model);
      await layout(p);
      const plates=await p.locator(".plate").evaluateAll(figs=>figs.map(el=>({
        name:el.getAttribute("aria-label").split(",")[0],
        fits:[...el.querySelectorAll(".mathvar,.module-label")].every(t=>t.getBBox().width<131),
        height:Math.min(...[...el.querySelectorAll(".module-label")].map(t=>t.getBoundingClientRect().height))
      })));
      assert.deepEqual(plates.map(a=>a.name),["Inference","Generation"]);
      assert(plates.every(a=>a.fits&&a.height>10),JSON.stringify(plates));
    }
    await go(p,"likelihood?mu=12&theta=10&pi=0.75&x=10");
    await p.evaluate(()=>document.querySelectorAll("main details").forEach(node=>node.open=true));
    await layout(p);
    console.log("All "+sections.length+" sections, comparisons and expanded equations at "+width+"px");
  }
}

async function controls(p){
  await p.setViewportSize({width:390,height:825});
  await go(p,"home");
  await p.locator(".menu").focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator(".menu").getAttribute("aria-expanded"),"true");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".menu").getAttribute("aria-expanded"),"false");
  await p.keyboard.press("/");
  await p.locator("#query").fill("scvi.external.SCAR");
  await p.locator('#hits a[href="#model/scar"]').focus();
  await p.keyboard.press("Enter");
  await view(p,"model");
  assert.equal(await selector(p,"model").inputValue(),"scar");
  await selector(p,"vs").selectOption("solo");
  assert.match(await p.title(),/scAR and Solo/);
  await selector(p,"model").selectOption("totalvi");
  await p.reload();
  assert.equal(await selector(p,"model").inputValue(),"totalvi");
  assert.equal(await selector(p,"vs").inputValue(),"solo");
  await p.goBack();
  await view(p,"home");
  await go(p,"models");
  await p.locator("#model-search").fill("scvi.model.SCANVI");
  assert.equal(await p.locator(".model-row").count(),1);
  await p.reload();
  assert.equal(await p.locator("#model-search").inputValue(),"scvi.model.SCANVI");
  await p.locator("#model-search").fill("No such method 9821");
  await p.locator("[data-reset=models]").click();
  await p.waitForFunction(()=>document.querySelectorAll(".model-row").length===D.models.length);
  await selector(p,"category").selectOption("Spatial");
  assert.equal(await p.locator(".model-row").count(),await p.evaluate(()=>D.models.filter(m=>m.category==="Spatial").length));
  await go(p,"sources");
  await selector(p,"type").selectOption("Corrections");
  assert.match(await mainText(p),/correction/i);
  await selector(p,"type").selectOption("All");
  await p.locator("#source-search").fill("GSE194122");
  assert(await p.locator("#source-results li").count()>0);
  await go(p,"comparison/reference-mapping");
  assert.equal(await p.locator("#match-count").textContent(),"1,130 of 2,000 matched");
  await click(p,"match","symbol");
  assert.equal(await p.locator("#match-count").textContent(),"0 of 2,000 matched");
  await p.reload();
  assert.equal(await p.locator("#match-count").textContent(),"0 of 2,000 matched");
  await click(p,"match","ensembl");
  await go(p,"comparison/rna-tokens");
  assert.equal(await p.locator(".token-order b").first().textContent(),"B");
  await click(p,"median","1");
  assert.equal(await p.locator(".token-order b").first().textContent(),"A");
  await go(p,"packages");
  await p.locator("details.package summary").first().click();
  assert(await p.locator("details.package[open]").count());
  await click(p,"check","conflicts");
  assert.equal(await p.locator("details.package").count(),await p.evaluate(()=>D.packages.filter(r=>r.conflicts.length).length));
  await p.locator("#pkg-scgpt summary").click();
  assert.match(await p.locator("#pkg-scgpt .conflict").innerText(),/scvi-tools<1\.0/);
  await selector(p,"role").selectOption("Dynamics");
  assert.equal(await p.locator("details.package").count(),0);
  await selector(p,"role").selectOption("All");
  await click(p,"check","runtime");
  assert.equal(await p.locator("details.package").count(),await p.evaluate(()=>D.packages.filter(r=>r.environment).length));
  await go(p,"study?variation=seed");
  assert.match(await mainText(p),/original PCA score of 0.5182/);
  await go(p,"architecture");
  for(const i of [0,1]){
    await click(p,"cell",String(i));
    for(let j=0;j<5;j++){
      await selector(p,"gene").selectOption(String(j));
      const displayed=await p.locator(".equation b").allTextContents();
      const expected=await p.evaluate(([i,j])=>{
        const row=D.runtime.trace,m=row.mu[i][j],t=row.theta[i][j],pi=row.pi[i][j];
        return [m,m*(1-pi),pi+(1-pi)*(1+m/t)**(-t)].map(v=>v.toFixed(4));
      },[i,j]);
      assert.deepEqual(displayed,expected);
    }
  }
  await click(p,"graph","scanvi");
  assert.match(await mainText(p),/continuous within-class/);
  await click(p,"graph","totalvi");
  assert.match(await mainText(p),/panel availability/);
  await go(p,"outputs");
  const exercises=await p.evaluate(()=>D.calculations);
  for(const r of exercises){
    await click(p,"case",r.id);
    assert.equal(await p.locator("#terms h3").textContent(),r.title);
    assert((await mainText(p)).includes(r.body));
    await layout(p);
  }
  await go(p,"likelihood");
  assert.deepEqual(await p.locator(".experiment table").first().locator("tbody td:nth-child(4)").allTextContents(),
    [1/9,1/3,37/121].map(v=>v.toFixed(5)));
  const residual=await p.evaluate(()=>{
    const options=k=>Array.from(document.querySelector("#sel-"+k).options,o=>Number(o.value));
    let error=0;
    for(const mu of options("mu"))for(const t of options("theta"))for(const pi of options("pi")){
      for(const [m,g] of [[mu,0],[mu,pi],[mu/(1-pi),pi]]){
        const dist=mass(m,t,g);
        error=Math.max(error,Math.abs(1-dist.reduce((x,y)=>x+y,0)));
        for(const k of options("x")){
          let bin=1;
          for(let j=1;j<=k;j++)bin*=t+j-1;
          for(let j=1;j<=k;j++)bin/=j;
          const expected=(k===0?g:0)+(1-g)*bin*(t/(m+t))**t*(m/(m+t))**k;
          error=Math.max(error,Math.abs(expected-dist[k]));
        }
      }
    }
    return error;
  });
  assert(residual<1e-12);
  await selector(p,"pi").selectOption("0");
  const zero=await p.locator(".experiment table").first().locator("tbody td:nth-child(4)").allTextContents();
  assert.equal(new Set(zero).size,1);
  await p.locator('details summary').filter({hasText:"Minimize the negative"}).press("Enter");
  assert.match(await mainText(p),/0\.5 nats/);
  await go(p,"study");
  for(const kind of ["site","cell","donor"]){
    await click(p,"kind",kind);
    for(const variation of (kind==="donor"?["full","seed","law","quarter"]:["full"])){
      if(kind==="donor")await selector(p,"variation").selectOption(variation);
      for(const field of ["f1","accuracy","ece","common_f1","reject_f1"]){
        await selector(p,"metric").selectOption(field);
        const expected=await p.evaluate(([kind,variation,field])=>trialKeys[variation].map(k=>{
          const rows=R.metrics.filter(r=>r.method===k&&r.kind===kind);
          return (rows.reduce((s,r)=>s+r[field],0)/rows.length).toFixed(3);
        }),[kind,variation,field]);
        assert.deepEqual(await p.locator(".results-view .bars strong").allTextContents(),expected);
      }
    }
  }
  const parts=await p.locator("table").filter({hasText:"Contributions to mean macro-F1"}).locator("tbody").innerText();
  const expectedParts=contents("examples/expected.txt").toString().match(/(?:shared|other|sum) [+-]\d+\.\d+/g);
  for(const term of expectedParts)assert(parts.includes(term.split(" ")[1].replace("-","−")));
  await selector(p,"fold").selectOption("E");
  await selector(p,"label").selectOption("CD4+ T CD314+ CD45RA+");
  assert.match(await mainText(p),/34 sampled test cells and 0 fitting cells/);
  for(const stratum of ["label","site","depth"]){
    await selector(p,"stratum").selectOption(stratum);
    assert(await p.locator("#sel-level option").count());
  }
  await go(p,"proteins");
  for(const [weight,values] of [["pooled",["190.845","159.605","161.971"]],["scaled",["0.980","0.945","0.864"]]]){
    await click(p,"weight",weight);
    assert.deepEqual(await p.locator("section.ruled .bars").first().locator("strong").allTextContents(),values);
  }
  await selector(p,"marker").selectOption("CD71");
  await click(p,"units","mean");
  await p.locator('details summary').filter({hasText:"From residuals"}).click();
  await selector(p,"fold").selectOption("I");
  assert(await selector(p,"fold").isVisible());
  assert.equal(await p.evaluate(()=>document.activeElement.id),"sel-fold");
  await p.reload();
  assert.equal(await selector(p,"marker").inputValue(),"CD71");
  assert.equal(await selector(p,"fold").inputValue(),"I");
  await go(p,"model/invalid");
  assert.match(await mainText(p),/unavailable/);
  await go(p,"__proto__");
  assert.match(await mainText(p),/unavailable/);
  await go(p,"models?q=%22%3E%3Csvg%20onload%3D%22bad()%22%3E");
  assert.equal(await p.locator("main [onload]").count(),0);
  await go(p,"home");
}

async function download(p,key){
  const [dl]=await Promise.all([p.waitForEvent("download"),p.locator('[data-save="'+key+'"]').click()]);
  assert.equal(await dl.failure(),null);
  const file=fs.readFileSync(await dl.path());
  if(key!=="offline"){
    assert.equal(dl.suggestedFilename(),path.basename(meta.resources[key]));
    assert.equal(digest(file),digest(contents(meta.resources[key])),key);
  }
  return file;
}

async function downloads(p){
  await go(p,"downloads");
  for(const key of ["guide","examples","evidence"])await download(p,key);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"single-cell-reader-"));
  try{
    const target=path.join(temp,"review.html");
    fs.writeFileSync(target,await download(p,"offline"));
    const copy=await p.context().newPage();
    copy.on("pageerror",err=>{throw err});
    await copy.goto(pathToFileURL(target).href+"#model/totalvi?vs=multivi");
    await view(copy,"model");
    assert.equal(await copy.locator("h1").textContent(),"totalVI and MultiVI");
    await go(copy,"home");
    await smoke(copy);
    await go(copy,"downloads");
    for(const key of ["guide","examples","evidence"])await download(copy,key);
    await copy.close();
  }finally{
    fs.rmSync(temp,{recursive:true,force:true});
  }
}

async function main(){
  const {chromium}=require("playwright");
  const server=http.createServer((req,res)=>{
    if(req.url!=="/"){res.writeHead(404);res.end();return}
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
    res.end(contents(meta.entry));
  });
  const browser=await chromium.launch({channel:"chrome"});
  const failures=[];
  try{
    const context=await browser.newContext({acceptDownloads:true});
    await context.route(/^https?:/,r=>{
      const u=new URL(r.request().url());
      if(u.hostname==="127.0.0.1"&&u.pathname==="/")return r.continue();
      failures.push(r.request().url());
      return r.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(6500);
    page.on("pageerror",err=>failures.push(err.stack));
    await context.setOffline(true);
    await page.goto(pathToFileURL(path.join(root,meta.entry)).href);
    await smoke(page);
    await controls(page);
    await audit(page);
    await downloads(page);
    await context.setOffline(false);
    server.listen(0,"127.0.0.1");
    await once(server,"listening");
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    await smoke(page);
    await downloads(page);
    assert.deepEqual(failures,[]);
    console.log("Passed offline and HTTP interaction, keyboard, history, downloaded reader and PDF/ZIP byte comparisons.");
  }finally{
    if(server.listening)server.close();
    await browser.close();
  }
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1});
