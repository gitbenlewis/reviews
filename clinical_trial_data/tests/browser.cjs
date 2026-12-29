'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(ROOT,'CDISC_Interactive_Masterclass.html')).href;
const installed=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium}=require(fs.existsSync(installed)?installed:'playwright');
const out=path.join(ROOT,'output/playwright'),temp=path.join(ROOT,'tmp/browser');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(temp,{recursive:true});
const failures=[],external=[];
const listen=p=>{
  p.on('pageerror',e=>{failures.push(e.message);console.error(e.stack);});
  p.on('console',m=>{if(m.type()==='error'){failures.push(m.text());console.error(m.text());}});
  p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  p.setDefaultTimeout(6000);
};
async function open(browser,viewport={width:1460,height:1000},urlHash=''){
  const ctx=await browser.newContext({offline:true,acceptDownloads:true,viewport});
  const page=await ctx.newPage();listen(page);
  await page.goto(url+urlHash);
  await page.locator('main h1').first().waitFor();
  return page;
}
async function jump(p,r){
  await p.evaluate(next=>{if(location.hash.slice(1)!==next)location.hash=next;},r);
  await p.waitForFunction(next=>typeof route!=='undefined'&&route===next&&!!document.querySelector('main h1'),r);
  assert.equal(failures.length,0,failures.join('\n'));
}
const image=async(p,file,fullPage=false)=>{await p.mouse.move(2,2);await p.screenshot({path:path.join(out,file+'.png'),fullPage,animations:'disabled'});};
async function smoke(p){
  await image(p,'01-overview');
  const links=await p.locator('.navlink').evaluateAll(a=>a.map(x=>x.getAttribute('href').slice(1)));
  for(const link of links) {
    await p.locator('.navlink[href="#'+link+'"]').click();await p.mouse.move(2,2);
    await p.waitForFunction(routeName=>route===routeName,link);
    const s=await p.evaluate(()=>[document.querySelector('h1')?.textContent,document.body.scrollWidth,innerWidth,document.querySelector('main')?.innerText.length]);
    console.log(link,...s);
    if(s[1]>s[2]+1||!s[0]||s[3]<50)failures.push('layout or page '+link+': '+s.join(' '));
  }
  for(const [route,f] of [['survival','02-survival'],['patient','03-patient'],['mapping/LB','04-mapping'],['derive/ADLB','05-derivation'],['course/2','06-course'],['atlas/LB','07-domain'],['datasets/ADLB','08-dataset']]){
    await jump(p,route);
    await image(p,f);
  }
  await p.getByRole('button',{name:'Dark mode',exact:true}).click();
  await jump(p,'lineage/marker');await image(p,'09-dark-lineage');
  await p.setViewportSize({width:820,height:1110});await jump(p,'markers');await image(p,'10-tablet');
  await p.getByRole('button',{name:'Light mode',exact:true}).click();
  await p.setViewportSize({width:390,height:844});await jump(p,'home');await image(p,'11-mobile');
  await p.setViewportSize({width:1440,height:970});
  await jump(p,'sheets');
  await p.selectOption('#sheetSelect','-1');
  await p.pdf({path:path.join(temp,'sheets.pdf'),printBackground:true,format:'Letter'});
  await p.close();
}
async function run(){
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  console.log('Chrome',browser.version(),'offline file',url);
  try{
    const scope=process.argv[2]||'all';
    if(['smoke','all'].includes(scope))await smoke(await open(browser));
    if(['native','all'].includes(scope))await nativeExamples(browser);
    if(['columns','all'].includes(scope))await columnFlows(await open(browser));
    if(scope==='survival')await survivalFlows(await open(browser));
    if(scope==='practice')await practiceFlows(await open(browser));
    if(['flows','all'].includes(scope))await flows(await open(browser));
    if(['breadth','all'].includes(scope))await breadth(await open(browser));
    if(['storage','all'].includes(scope))await storage(browser);
    if(['progress','storage','all'].includes(scope))await reorderedProgress(browser);
    assert.deepEqual(failures,[]);
    assert.deepEqual(external,[]);
    console.log('PASS · '+scope+' · no console errors, page exceptions or external HTTP requests');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

const button=(p,name)=>p.getByRole('button',{name,exact:true});
const pick=(p,id,val)=>p.locator('#'+id).selectOption(String(val));
const person=(p,n)=>pick(p,'patientSelect','LUMEN-301-'+String(n).padStart(3,'0'));
const reset=p=>button(p,'Reset all study rules and edited data').first().click();
const close=p=>p.locator('#dlghead button:last-child').click();
const back=p=>button(p.locator('#dlghead'),'Back').click();
const waitRoute=(p,r)=>p.waitForFunction(x=>route===x,r);
const getText=(p,sel)=>p.locator(sel).innerText();
async function download(p,loc,name,match,delay=0){
  const [d]=await Promise.all([p.waitForEvent('download'),loc.click({delay})]).catch(e=>{throw new Error(name+': '+e.message);});
  assert.equal(d.suggestedFilename(),name);
  const body=fs.readFileSync(await d.path());
  if(match)assert.ok(fs.readFileSync(path.join(ROOT,match)).equals(body),'Download differs from '+match);
  assert.ok(body.length>0);
  return body.toString();
}
async function nativeExamples(browser){
  const p=await open(browser,{width:390,height:844},'#course/10');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>{window.copied=s;}}}));
  const program=p.locator('main .program');
  const choose=async(label)=>{
    await button(program,label).press('Enter');
    assert.equal(await program.locator('.tabs .active:focus').innerText(),label);
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  };
  await choose('Rust');
  assert.match(await program.locator('pre:visible').first().innerText(),/fn event_steps/);
  await button(program,'Copy command').click();
  assert.equal(await p.evaluate(()=>window.copied),'cargo run --locked --manifest-path examples/rust/Cargo.toml -- lesson_10');
  await download(p,button(program,'lessons.rs'),'lessons.rs','examples/rust/src/lessons.rs');
  await choose('Python + Rust');
  await button(program,'Copy code').first().click();
  assert.match(await p.evaluate(()=>window.copied),/native\.event_steps\(batch\)/);
  await download(p,button(program,'python_rust.py'),'python_rust.py','examples/python_rust.py');
  await download(p,button(program,'Complete ZIP'),'CDISC_Practice_Files.zip','data/CDISC_Practice_Files.zip');
  await p.locator('main a[href="#code/operations"]').click();
  await waitRoute(p,'code/operations');
  assert.match(await program.innerText(),/54\/55/);
  await choose('Python + Rust');
  assert.match(await program.innerText(),/native\.operations/);
  await jump(p,'survival');
  await p.locator('svg [aria-label^="Control · day 118 ·"]').press('Enter');
  assert.match(await getText(p,'#dlgbody'),/1 event\(s\) and 1 censor\(s\).*53 remain/);
  await close(p);
  await jump(p,'code/day29');
  await choose('Python + Rust');
  assert.match(await program.innerText(),/native\.day29/);
  await jump(p,'interview/119');
  await p.locator('main summary').first().click();
  await choose('Rust');
  assert.match(await program.innerText(),/fn day365/);
  await choose('Python + Rust');
  assert.match(await program.innerText(),/native\.day365/);
  await jump(p,'derive/ADLB');
  await choose('Python + Rust');
  assert.match(await program.innerText(),/fn shifts/);
  await jump(p,'code');
  await choose('Rust');
  await download(p,button(program,'worked.rs'),'worked.rs','examples/rust/src/worked.rs');
  await choose('SAS');
  await download(p,button(program,'worked.sas'),'worked.sas','examples/worked.sas');
  await p.keyboard.press('/');
  await p.fill('#globalInput','PyO3');
  assert.match(await getText(p,'#searchResults'),/Rust and Python \+ Rust/);
  await close(p);
  await p.close();

  const entry='/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html';
  const server=require('node:http').createServer((request,response)=>{
    if(request.url!==entry){response.writeHead(404);response.end();return;}
    response.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});
    fs.createReadStream(path.join(ROOT,path.basename(entry))).pipe(response);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const local='http://127.0.0.1:'+server.address().port+entry;
  const context=await browser.newContext({viewport:{width:320,height:780},hasTouch:true});
  try{
    await context.route('**/*',r=>{
      if(r.request().url().split('#')[0]===local)return r.continue();
      external.push(r.request().url());return r.abort();
    });
    const q=await context.newPage();
    q.on('pageerror',e=>failures.push(e.message));
    await q.goto(local+'#code/analysis');
    await button(q,'Python + Rust').tap();
    assert.match(await getText(q,'main .program'),/native\.summarize/);
    assert.ok(await q.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await download(q,button(q,'Complete ZIP'),'CDISC_Practice_Files.zip','data/CDISC_Practice_Files.zip');
  }finally{
    await context.close();
    server.close();
  }
  console.log('Native commands, keyboard focus, source and ZIP identity, day-118 tie, search and 320px HTTP touch access passed.');
}
async function flows(p){
  await button(p,'Synthetic trial').click();
  assert.match(await getText(p,'#dlgbody'),/No patient records/);
  await close(p);
  await download(p,button(p,'Field guide PDF'),'CDISC_Cheat_Sheet.pdf','output/pdf/CDISC_Cheat_Sheet.pdf');
  await button(p,'Toggle navigation').click();
  assert.ok(!await p.locator('#sidebar').isVisible());
  await button(p,'Toggle navigation').click();
  await p.keyboard.press('/');
  await p.locator('#globalInput').fill('LUMEN-301-009');
  await p.keyboard.press('Enter');
  await waitRoute(p,'patient');
  assert.match(await getText(p,'#historyRows'),/2025-01 to 2025-01-20/);
  await p.getByLabel('Filter track').selectOption('5');
  assert.equal(await p.locator('#historyRows tbody tr').count(),await p.evaluate(()=>selected().s.AE.length));
  await p.locator('#historyRows .link').first().click();
  assert.match(await getText(p,'#dlgtitle'),/^AE/);await p.keyboard.press('Escape');
  await p.getByLabel('Filter track').selectOption('all');
  await button(p,'Next participant').click();assert.equal(await p.inputValue('#patientSelect'),'LUMEN-301-010');
  await button(p,'Previous participant').click();
  await p.getByText('Find a designed edge case').click();
  await button(p,'002 · Never dosed').click();
  assert.match(await getText(p,'main'),/Never dosed/);
  await person(p,1);
  await p.locator('main svg [role="button"]').first().press('Enter');
  assert.ok(await p.locator('#dialog').isVisible());await close(p);
  console.log('Patient search, timeline, track filter, partial onset and keyboard drilldown passed.');

  await jump(p,'datasets/ADLB');
  await button(p,'Table names').click();
  assert.match(await getText(p,'#dlgbody'),/Laboratory analysis/);
  await button(p,'SDTM observations').click();
  assert.match(await getText(p,'#dlgbody'),/Disposition/);
  await p.locator('#dlgbody button[title^="EXTRT ·"]').click();
  assert.equal(await getText(p,'#dlgtitle'),'EX · EXTRT');await back(p);
  await image(p,'12-table-names');
  await button(p,'Other domain examples').click();
  assert.match(await getText(p,'#dlgbody'),/Tumor\/Lesion Identification/);
  await button(p,'Source transfers').click();
  await button(p.locator('#dlgbody'),'RAWBIO').click();
  await waitRoute(p,'datasets/RAWBIO');
  await pick(p,'datasetSelect','ADLB');await waitRoute(p,'datasets/ADLB');
  await pick(p,'dataPatient','LUMEN-301-001');
  await pick(p,'gridColumn','PARAMCD');
  await p.fill('#gridQuery','neut');
  assert.equal(await p.locator('#gridResults tbody tr').count(),await p.evaluate(()=>selected().analysis.ADLB.filter(x=>x.PARAMCD==='NEUT').length));
  await button(p,'CHG = -0.52').first().click();
  assert.match(await getText(p,'#dlgbody'),/0\.8 − 1\.32 = -0\.52/);
  await p.locator('#dlgbody button[title^="Trace LB "]').first().click();
  assert.match(await getText(p,'#dlgtitle'),/^LB/);
  await p.locator('#dlgbody button[title^="Trace RAWLAB "]').first().click();
  assert.match(await getText(p,'#dlgtitle'),/RAWLAB/);await back(p);await back(p);
  assert.match(await getText(p,'#dlgtitle'),/^ADLB/);await close(p);
  await button(p,'Sort AVAL').click();
  assert.equal(await p.locator('th[aria-sort]').getAttribute('aria-sort'),'ascending');
  const values=()=>p.locator('#gridResults tbody button[title^="AVAL ="]').evaluateAll(v=>v.map(e=>+e.innerText.replaceAll(',','')));
  const asc=await values();assert.deepEqual(asc,[...asc].sort((a,b)=>a-b));
  await button(p,'Sort AVAL').click();assert.deepEqual(await values(),[...asc].reverse());
  await p.locator('main th button[title^="CHG ·"]').click();assert.match(await getText(p,'#dlgtitle'),/ADLB · CHG/);await close(p);
  await button(p,'Columns').click();await button(p,'Key columns').click();await button(p,'Apply columns').click();
  const csv=await download(p,button(p,'Download filtered CSV'),'ADLB.csv');
  const csvLines=csv.trim().split(/\r?\n/);
  assert.equal(csvLines.length,asc.length+1);assert.equal(csvLines[0].split(',').length,8);
  assert.ok(csvLines.slice(1).every(x=>x.includes('LUMEN-301-001')&&x.includes('NEUT')));
  await button(p,'Clear filters').click();
  await button(p,'Next').click();assert.match(await getText(p,'#gridResults'),/13–24/);
  await button(p,'Previous').click();
  await pick(p,'gridColumn','AVAL');await p.getByLabel('Contains missing').check();
  assert.ok(await p.locator('#gridResults tbody .missing').count()>0);
  assert.ok(await p.evaluate(()=>filteredRows().every(r=>r.AVAL==null)));
  await p.fill('#gridQuery','not-a-value');assert.match(await getText(p,'#gridResults'),/No matching/);
  await button(p,'Clear filters').click();
  console.log('Table dictionary, linked definitions, filters, provenance, pagination, sorting and CSV passed.');

  await jump(p,'atlas/LB');
  await p.locator('main button[title^="LBLOBXFL ·"]').first().click();
  assert.match(await getText(p,'#dlgbody'),/omits this column/);
  assert.match(await getText(p,'#dlgbody'),/Separate domain example/);await close(p);
  await p.locator('svg [aria-label="Open ADLB"]').click();await waitRoute(p,'atlas/ADLB');
  assert.match(await getText(p,'main'),/Laboratory analysis/);
  await p.locator('svg [aria-label="Open LB"]').press('Space');await waitRoute(p,'atlas/LB');
  await jump(p,'mapping/LB');await pick(p,'mapRow',4);
  assert.match(await getText(p,'main'),/Only revision 2/);
  const chosen=p.locator('.duo .box').first().locator('td.chosen');
  assert.deepEqual(await chosen.allInnerTexts(),['1320','cells/uL']);
  await button(p,'RESULT = 1180').click();
  assert.match(await getText(p,'main'),/superseded/);
  await button(p,'RESULT = 1320').click();
  assert.ok(await p.locator('.duo .box').last().locator('td.chosen').count()>=3);
  await button(p,'LBSTRESN = 1.32').click();
  await image(p,'13-vendor-revision');
  await pick(p,'mapDomain','CM');await waitRoute(p,'mapping/CM');
  assert.deepEqual(await p.evaluate(()=>mappedValues(selected().s.CM[0],'CMSTDTC')),['MED-001-01 · START = 2024-12-30']);
  assert.equal(await p.evaluate(()=>mappedValues(selected().s.CM[0],'CMSTDY').length),2);
  await pick(p,'mapDomain','VS');await waitRoute(p,'mapping/VS');
  assert.deepEqual(await p.evaluate(()=>mappingInputs(selected().s.VS[0],'VSSTRESN').map(([,k])=>k)),['WEIGHT_KG']);
  await p.locator('.duo .box').first().locator('button[title^="TEMP_C ="]').click();
  assert.equal(await p.inputValue('#mapRow'),'1');
  await pick(p,'mapDomain','EX');await waitRoute(p,'mapping/EX');
  await person(p,2);assert.match(await getText(p,'main'),/no EX observation/);await button(p,'Use participant 001').click();
  console.log('Domain cards, directed graph and field-specific mapping in both directions passed.');

  await jump(p,'derive/ADLB');
  const readChange=()=>p.locator('#liveChange td').allInnerTexts();
  assert.deepEqual(await readChange(),['1.32','29','28','0.8','-0.52','-39.3939%']);
  await pick(p,'rule-tie','late');assert.equal((await readChange())[2],'30');
  await pick(p,'rule-window',0);assert.equal((await readChange())[3],'—');
  await reset(p);
  await pick(p,'rule-baseline','prior');assert.equal((await readChange())[0],'1.06');
  await pick(p,'rule-baseline','first');assert.equal((await readChange())[0],'0.84');
  await reset(p);
  const editLab=async v=>{await p.fill('#labValue',v);await button(p,'Apply value').click();};
  await editLab('0');assert.deepEqual((await readChange()).slice(-2),['0.8','—']);
  await editLab('');assert.equal((await readChange())[0],'1.06');
  assert.equal(await p.inputValue('#editLabRow'),'LAB-001-06');
  await button(p,'Restore row').click();assert.equal((await readChange())[0],'1.32');
  assert.equal(await p.evaluate(()=>edited),false);
  await pick(p,'testSelect','PLAT');await pick(p,'visitDay','8');
  await editLab('10');await reset(p);assert.equal(await p.inputValue('#testSelect'),'NEUT');
  await person(p,7);assert.match(await getText(p,'main'),/No editable baseline/);
  await person(p,1);
  await jump(p,'derive/ADVS');await pick(p,'testSelect','TEMP');assert.match(await getText(p,'#liveChange'),/Celsius/);
  await jump(p,'derive/ADRS');await pick(p,'rule-response','strict');
  assert.ok(await p.evaluate(()=>M.adam.ADRS.filter(r=>r.PARAMCD==='RESP'&&r.AVALC==='Y').length===M.adam.ADRS.filter(r=>r.PARAMCD==='CR'&&r.AVALC==='Y').length));
  await reset(p);await jump(p,'derive/ADSL');await person(p,3);
  assert.deepEqual(await p.evaluate(()=>[selected().a.TRT01P,selected().a.TRT01A]),['Control','Experimental']);
  await person(p,1);
  console.log('Study controls, zero/missing/restored baseline, visit ties, response sensitivity and arm discrepancy passed.');
  await survivalFlows(p);
  await practiceFlows(p);
  await p.close();
}

async function survivalFlows(p){
  await jump(p,'survival');
  const n=()=>p.evaluate(()=>[M.cohort.length,M.cohort.filter(r=>r.CNSR===0).length]);
  const rule=(key,v)=>pick(p,'rule-'+key,v);
  assert.deepEqual(await n(),[120,54]);
  await p.getByLabel('95% CI',{exact:true}).uncheck();
  assert.equal(await p.locator('main polygon').count(),0);
  await p.getByLabel('95% CI',{exact:true}).check();
  assert.equal(await p.locator('main polygon').count(),2);
  const ns=await p.locator('main svg [role="button"]').count();
  await p.getByLabel('Censor marks').uncheck();assert.ok(await p.locator('main svg [role="button"]').count()<ns);
  await p.getByLabel('Censor marks').check();
  await p.locator('main svg [aria-label*="at risk"]').first().press('Enter');
  assert.match(await getText(p,'#dlgbody'),/immediately after/);
  await p.locator('#dlgbody button').filter({hasText:'at risk'}).first().click();
  assert.match(await getText(p,'#dlgbody'),/duration records/);await close(p);
  await button(p,'Experimental at risk at day 0').click();
  assert.equal(await p.locator('#dlgbody tbody tr').count(),60);
  await p.locator('#dlgbody tbody button[title^="AVAL ="]').first().click();
  assert.match(await getText(p,'#dlgtitle'),/ADTTE/);await close(p);
  await p.getByLabel('Estimate at day').selectOption('365');assert.match(await getText(p,'main'),/61\.4%/);
  await button(p,'Inspect Cox and log-rank steps').click();
  assert.match(await getText(p,'#dlgbody'),/Breslow/);
  await button(p,'All contributing durations').click();assert.equal(await p.locator('#dlgbody tbody tr').count(),120);
  await close(p);
  const csv=await download(p,button(p,'ADTTE'),'ADTTE_OS.csv');
  assert.ok(csv.trim().split('\n').slice(1).every(v=>v.includes(',OS,')));
  await p.fill('#cutoff','2025-07-01');await p.locator('#cutoff').blur();
  assert.deepEqual(await n(),[120,7]);
  await p.fill('#cutoff','2025-05-01');await p.locator('#cutoff').blur();
  assert.equal(await p.inputValue('#cutoff'),'2025-07-01');await reset(p);
  await rule('transplant','censor');assert.deepEqual(await n(),[120,44]);await reset(p);
  await rule('therapy','censor');assert.deepEqual(await n(),[120,17]);
  await rule('censor','contact');assert.equal(await p.evaluate(()=>prefs.censor),'contact');await reset(p);
  await rule('endpoint','EFS');assert.deepEqual(await n(),[120,72]);
  const days=()=>p.evaluate(()=>M.cohort.reduce((s,r)=>s+r.AVAL,0));
  const original=await days();
  await rule('failure','landmark');assert.ok(await days()>original);
  await rule('response','strict');await rule('gap','stop');assert.ok(await days()!==original);
  await reset(p);await rule('endpoint','RFS');assert.deepEqual(await n(),[85,43]);
  await rule('endpoint','DOR');assert.deepEqual(await n(),[79,42]);
  await rule('marker','UNKNOWN');assert.deepEqual(await n(),[1,0]);
  assert.match(await getText(p,'main'),/Not estimable/);
  await reset(p);await rule('population','SAF');assert.equal((await n())[0],117);
  await button(p,'Competing risks').click();
  assert.equal(await p.inputValue('#rule-endpoint'),'RFS');
  assert.match(await getText(p,'main'),/Death first CIF/);
  await p.locator('svg[aria-label^="Relapse cumulative"] g[role=button]').first().press('Enter');
  assert.match(await getText(p,'#dlgbody'),/AVAL ≥/);await close(p);
  await reset(p);assert.equal(await p.inputValue('#rule-endpoint'),'OS');
  assert.equal(await p.locator('svg[aria-label^="Kaplan"]').count(),1);
  console.log('Time origins, events, censors, at-risk drilldown, Cox, log-rank, cutoff and sparse groups passed.');

  await button(p,'Solid tumors · PFS & DFS').click();
  assert.match(await getText(p,'main'),/scan · PD/);
  assert.match(await getText(p,'#orrValue'),/2 \/ 6 = 33.3%/);
  await pick(p,'orrConfirm','no');assert.match(await getText(p,'#orrValue'),/4 \/ 6/);
  await pick(p,'orrSet','evaluable');assert.match(await getText(p,'#orrValue'),/4 \/ 5 = 80%/);
  await pick(p,'orrConfirm','yes');
  await p.fill('#solidSum','35');await p.locator('#solidSum').blur();
  assert.match(await getText(p,'main'),/scan · PR/);
  assert.match(await getText(p,'#orrValue'),/3 \/ 5 = 60%/);
  await p.getByLabel('New lesion on day 113').check();assert.match(await getText(p,'main'),/scan · PD/);
  await p.getByLabel('Day 113 assessment missing').check();assert.match(await getText(p,'main'),/Last adequate review/);
  await p.getByRole('combobox',{name:'Death',exact:true}).selectOption('85');
  assert.deepEqual(await p.locator('main .metric').allInnerTexts(),['Day 1','Day 85','85','0']);
  await p.getByRole('combobox',{name:'Endpoint',exact:true}).selectOption('DFS');
  assert.deepEqual(await p.locator('main .metric').allInnerTexts(),['Day 15','Day 85','71','0']);
  await button(p,'Reset case').click();await p.getByLabel('Cutoff day').selectOption('60');
  assert.match(await getText(p,'#orrValue'),/0 \/ 6/);await button(p,'Reset case').click();

  await jump(p,'lineage/marker');
  assert.match(await getText(p,'main'),/23 participants/);
  await button(p,'Show survival calculation').click();assert.match(await getText(p,'#dlgbody'),/72\.1%/);
  await p.locator('#dlgbody tbody button').first().click();
  assert.match(await getText(p,'#dlgbody'),/remain immediately/);await close(p);
  await button(p,'Inspect risk sets').click();await waitRoute(p,'survival');
  assert.deepEqual(await p.evaluate(()=>[prefs.endpoint,prefs.population,prefs.marker,focusDay,endpointTab]),['OS','ITT','POSITIVE',365,'aml']);
  assert.deepEqual(await n(),[39,17]);
  await jump(p,'lineage/os');await button(p,'Inspect risk sets').click();await waitRoute(p,'survival');
  assert.deepEqual(await n(),[120,54]);
  await jump(p,'markers');await person(p,5);await button(p,'Open this subgroup').click();await waitRoute(p,'survival');
  assert.equal((await n())[0],4);await reset(p);await person(p,1);
  for(const k of ['lab','marker','os','ae','response']){
    await jump(p,'lineage/'+k);
    const labels=await p.locator('svg[aria-label="Trace linked stages"] g[role=button]').count();
    assert.equal(labels,k==='marker'?5:4);
    for(let i=0;i<labels;i++){
      await p.locator('svg[aria-label="Trace linked stages"] g[role=button]').nth(i).click();
      assert.ok((await getText(p,'#dlgbody')).length>45);
      if(i===labels-1){
        await p.locator('#dlgbody tbody button').first().click();
        assert.match(await getText(p,'#dlgtitle'),/^AD/);await back(p);
      }
      await close(p);
    }
  }
  await jump(p,'lineage/response');await person(p,2);
  assert.match(await getText(p,'main'),/DS confirms randomization/);
  assert.equal(await p.locator('main svg g[role=button]').count(),5);
  await person(p,1);
  console.log('Solid-tumor PFS, DFS, ORR, FLT3 filter transfer and five bidirectional lineage examples passed.');

  await jump(p,'safety');
  const counts=()=>p.locator('main .metric').allInnerTexts();
  assert.deepEqual((await counts()).slice(0,3),['117','95','226']);
  await p.locator('.metrics button').nth(1).click();
  assert.equal(await p.locator('#dlgbody .records tbody tr').count(),226);
  await button(p,'Inspect denominator').click();
  assert.equal(await p.locator('#dlgbody .records tbody tr').count(),117);
  await back(p);
  await download(p,button(p,'Event CSV'),'emergent_events.csv');
  await close(p);
  await rule('partial','exclude');assert.ok(+(await counts())[2]<226);
  await rule('aeDays',0);await pick(p,'worsening','no');
  await p.getByLabel('Event filter').selectOption('serious');
  await p.getByLabel('Minimum grade').selectOption('3');
  await p.getByLabel('Summarize by').selectOption('AEBODSYS');
  await p.getByRole('combobox',{name:'Test',exact:true}).selectOption('PLAT');
  await p.getByRole('combobox',{name:'Actual arm',exact:true}).selectOption('Control');
  const shift=p.locator('section.box').filter({hasText:'Baseline to worst post-dose grade'});
  const total=await shift.locator('tbody tr td:last-child').evaluateAll(nodes=>nodes.reduce((t,x)=>t+Number(x.textContent),0));
  assert.equal(total,57);
  await shift.locator('tbody button').first().click();assert.match(await getText(p,'#dlgtitle'),/Grade/);await close(p);
  await reset(p);assert.deepEqual((await counts()).slice(0,3),['117','95','226']);
  await image(p,'14-safety');
  console.log('Safety summaries, contributors, denominator, person-time controls, missing levels and shifts passed.');
}

async function practiceFlows(p){
  await jump(p,'course/2');
  for(let i=0;i<7;i++){
    await p.locator('#lifecycle g[role=button]').nth(i).press('Enter');
    assert.equal(await p.evaluate(()=>stageIndex),i);
    assert.ok(await p.evaluate(()=>$('lifecycle').innerText.includes(lifeStages[stageIndex][4])));
  }
  await p.locator('article .term').first().click();assert.ok((await getText(p,'#dlgbody')).length>20);await close(p);
  await pick(p,'moduleChoice','10');await waitRoute(p,'course/10');
  await button(p,'lesson_10.py').scrollIntoViewIfNeeded();
  const py10=await download(p,button(p,'lesson_10.py'),'lesson_10.py');
  assert.equal(py10.trim(),(await p.evaluate(()=>moduleAt(10).python)).trim());
  await button(p,'R · compact').click();
  assert.equal((await download(p,button(p,'lesson_10.R'),'lesson_10.R')).trim(),(await p.evaluate(()=>moduleAt(10).r)).trim());
  await jump(p,'code');await download(p,button(p,'Practice files'),'CDISC_Practice_Files.zip','data/CDISC_Practice_Files.zip');
  for(const [lang,ext] of [['Python / pandas','py'],['R · compact','R'],['SAS','sas']]){
    await button(p,lang).click();
    await download(p,button(p,'worked.'+ext),'worked.'+ext,'examples/worked.'+ext);
  }
  await button(p,'Eight analysis datasets').click();await download(p,button(p,'analysis.py'),'analysis.py','examples/analysis.py');
  await button(p,'R · compact').click();await download(p,button(p,'analysis.R'),'analysis.R','examples/analysis.R');
  await button(p,'Lesson scripts').click();
  await p.getByRole('combobox',{name:'Lesson'}).selectOption('14');
  assert.ok(await button(p,'lesson_14.py').isVisible());
  await jump(p,'interview');
  await button(p,'Next').click();assert.match(await getText(p,'#interviewList'),/page 2/);
  await button(p,'Previous').click();await p.fill('#prepQuery','censor');
  assert.ok(await p.locator('#interviewList details').count()>0);await button(p,'Clear').click();
  await pick(p,'interviewLevel','Programming');
  await button(p,'Draw a question').click();
  await p.waitForFunction(()=>page==='interview'&&bank.some(x=>x[8].id===Number(arg)&&x[0]==='Programming'));
  await p.locator('main summary').first().click();
  assert.match(await getText(p,'main'),/Common mistake/);
  const exercise=await p.evaluate(()=>bank.find(x=>x[8].id===Number(arg)));
  for(const [lang,ext,col] of [['Python / pandas','py',6],['R · compact','R',7]]){
    await button(p,lang).click();
    const name='exercise_'+String(exercise[8].exercise).padStart(2,'0')+'.'+ext;
    const body=await download(p,button(p,name),name);
    assert.equal(body.trim(),exercise[col].trim());
  }
  await jump(p,'glossary');
  await button(p,'Next').click();assert.match(await getText(p,'#terms'),/page 2/);await button(p,'Previous').click();
  await p.fill('#dictQuery','ADSL');await button(p,'ADSL').click();
  assert.match(await getText(p,'#dlgbody'),/Subject-level analysis/);await close(p);
  await button(p,'Clear').click();await pick(p,'dictTopic','SDTM domains');await p.fill('#dictQuery','DM');
  await button(p.locator('#terms'),'DM').click();
  await p.locator('#dlgbody a[href="#atlas/DM"]').click();await waitRoute(p,'atlas/DM');
  await jump(p,'sources');await p.locator('main input[type=search]').fill('RECIST');
  assert.ok(await p.locator('#sourceRows a').count()>0);
  await jump(p,'sheets');
  for(let i=0;i<10;i++){
    await pick(p,'sheetSelect',i);
    assert.equal(await p.locator('.sheet h2').innerText(),await p.evaluate(i=>D.learning.sheets[i].title,i));
  }
  await p.evaluate(()=>{window.print=()=>{window.printCalled=true;};});await button(p,'Print').click();
  assert.ok(await p.evaluate(()=>window.printCalled));
  console.log('Lifecycle handoffs, terms and sources, script tabs, interview, print command, ZIP, PDF and standalone downloads passed.');

  await jump(p,'cards');await button(p,'Shuffle').click();assert.match(await getText(p,'main'),/shuffled/);
  await button(p,'Original order').click();
  await pick(p,'cardTopic','Interview · Advanced');await button(p,'Next card').click();await button(p,'Previous card').click();
  await button(p,'Reveal answer').click();await button(p,'Mark known').click();
  await button(p,'Reveal answer').click();await button(p,'Mark for review').click();
  await pick(p,'cardMode','known');assert.equal(await p.evaluate(()=>deck.length),1);
  await pick(p,'cardMode','review');assert.equal(await p.evaluate(()=>deck.length),1);
  await pick(p,'cardMode','new');assert.equal(await p.evaluate(()=>deck.length),await p.evaluate(()=>bank.filter(q=>q[0]==='Advanced').length-2));
  await pick(p,'cardMode','due');assert.match(await getText(p,'main'),/No cards/);
  await p.evaluate(()=>{const now=Date.now();window.clockSource=Date.now;Date.now=()=>now+601000;});
  await pick(p,'cardMode','all');await pick(p,'cardMode','due');assert.equal(await p.evaluate(()=>deck.length),1);
  await button(p,'Reveal answer').click();await button(p,'Mark known').click();
  assert.match(await getText(p,'main'),/No cards/);
  await p.evaluate(()=>{Date.now=window.clockSource;});
  await button(p,'Show all cards').click();
  await jump(p,'quiz/1');
  const first=button(p.locator('#exam-1-0'),'Check answer');
  await first.click();assert.match(await getText(p,'#exam-1-0-note'),/Select an answer/);
  await p.locator('#exam-1-0 input').first().check();await first.click();
  assert.match(await getText(p,'#exam-1-0-note'),/Review this choice/);
  await jump(p,'home');assert.ok(await p.evaluate(()=>weakTopics().some(m=>m.id===1)));
  await jump(p,'quiz/1');p.once('dialog',d=>d.accept());await button(p,'Retake').click();
  const multi=await p.evaluate(()=>{const x=D.quizzes.find(q=>q.correct.length>1);return [x.module,x.id,x.correct[0]];});
  await jump(p,'quiz/'+multi[0]);
  const section=p.locator('#'+multi[1]);
  await section.locator('input[value="'+multi[2]+'"]').check();await button(section,'Check answer').click();
  assert.match(await section.innerText(),/Review this choice/);
  p.once('dialog',d=>d.accept());await button(p,'Retake').click();
  let scored=0;
  for(const mod of [...Array.from({length:15},(_,j)=>j+1),0]){
    await jump(p,'quiz/'+mod);
    const count=await p.evaluate(m=>{
      exam(m).forEach(q=>{
        const section=$(q.id);
        for(const j of q.correct)section.querySelector('input[value="'+j+'"]').click();
        section.querySelector('button.btn').click();
        if(!section.innerText.includes(q.why)||!section.querySelector('.good'))throw Error(q.q);
      });
      const result=examResult(m);
      if(result.score!==100||result.right!==result.total||state.scores[m]!==100)throw Error('Incorrect score in '+m);
      return result.total;
    },mod);
    scored+=count;
  }
  assert.equal(scored,await p.evaluate(()=>D.quizzes.length));
  await p.evaluate(()=>window.scrollTo(0,0));await image(p,'15-assessment');
  console.log('Spaced practice, incomplete and incorrect attempts, retake, weak topics and all',scored,'graded answers passed.');

  await jump(p,'validate/1');
  const fixtures=await p.evaluate(()=>challenges.map(([name,,,fixes])=>[name,fixes]));
  for(let i=0;i<fixtures.length;i++){
    await waitRoute(p,'validate/'+(i+1));
    await button(p,'Check corrections').click();
    assert.match(await getText(p,'#qcStatus'),/Try again/);await button(p,'Diagnose').click();
    for(const [j,k,v] of fixtures[i][1])await p.locator('input[aria-label="Row '+(j+1)+' '+k+'"]').fill(v);
    await button(p,'Check corrections').click();
    assert.match(await getText(p,'#qcStatus'),/Correction verified/);
    if(i===3){await image(p,'16-validation');await download(p,button(p,'Download this copy'),'exercise_4_ADLB.csv');}
    await button(p,i===fixtures.length-1?'Review submission files':'Next exercise').click();
  }
  await waitRoute(p,'submission');
  assert.equal(await p.evaluate(()=>state.validated.length),fixtures.length);
  await jump(p,'validate/3');await button(p,'Reset case').click();assert.equal(await getText(p,'#qcStatus'),'');
  console.log('All',fixtures.length,'isolated validation challenges rejected flawed rows and accepted corrected evidence.');
}

async function breadth(p){
  const groups=await p.evaluate(()=>({
    main: Object.keys(pages),
    course:modules.map(x=>'course/'+x.id),
    code:['worked','analysis','lesson','day29','operations'].map(id=>'code/'+id),
    datasets:Object.keys(M.tables).map(t=>'datasets/'+t),
    columns:guideKeys.flatMap(t=>['columns/'+t,...Object.keys(guideTables[t].values).map(k=>'columns/'+t+'/'+k)]),
    atlas:[...domains.map(x=>x.id),...Object.keys(AD_SPECS)].map(t=>'atlas/'+t),
    mapping:Object.keys(D.trial.mapping).map(t=>'mapping/'+t),
    lineage:lineageChoices.map(([x])=>'lineage/'+x),
    derive:Object.keys(recipe).map(t=>'derive/'+t),
    submission:packageItems.map((_,i)=>'submission/'+i),
    validate:challenges.map((_,i)=>'validate/'+(i+1)),
    interview:bank.map(x=>'interview/'+x[8].id),
    quiz:[0,...modules.map(x=>x.id)].map(n=>'quiz/'+n),
  }));
  const routes=Object.values(groups).flat(),hops=new Set(),outbound=new Set();
  const pageCheck=async r=>{
    await jump(p,r);
    const check=await p.evaluate(()=>{
      const main=$('main'),text=main.innerText;
      const ids=[...document.querySelectorAll('main [id]')].map(x=>x.id);
      const problems=[];
      if(document.body.scrollWidth>innerWidth+1)problems.push('page overflow '+document.body.scrollWidth+' / '+innerWidth);
      if(!main.querySelector('h1')||text.length<50)problems.push('page empty');
      for(const el of main.querySelectorAll('td, .metric, .tag, option, svg text, a, button')){
        if(/^(?:undefined|null|NaN|Infinity)%?$/.test(el.textContent.trim()))problems.push('Unexpected placeholder '+el.textContent);
      }
      if(new Set(ids).size!==ids.length)problems.push('duplicate DOM IDs');
      if(page==='course'&&arg&&main.querySelectorAll('article section').length!==moduleAt(arg).sections.length)problems.push('incomplete module');
      if(page==='atlas'&&arg&&!text.includes(tableName(arg)))problems.push('missing table name');
      if(page==='interview'&&arg&&!main.textContent.includes(bank.find(x=>x[8].id===+arg)[1]))problems.push('wrong question');
      if(page==='columns'){
        const t=arg||'EX',rec=guideTables[t],rows=[...main.querySelectorAll('#columnTable tbody tr')];
        if($('guideTable').value!==t||!main.textContent.includes(D.columns.person))problems.push('wrong example row');
        if(sub&&main.querySelector('.focused-field')?.dataset.field!==sub)problems.push('wrong highlighted column');
        if(!sub){
          if(rows.length!==Object.keys(rec.values).length)problems.push('incomplete example row');
          for(const r of rows){
            const k=r.dataset.field,v=rec.values[k],txt=r.children[2].textContent;
            if(!r.cells[1].textContent||r.cells[1].textContent===k||!r.cells[3].textContent)problems.push('missing definition for '+t+'.'+k);
            if(!txt.includes(v||'Blank')||(rec.dates[k]&&!txt.includes(rec.dates[k])))problems.push('wrong record '+t+'.'+k);
          }
        }
      }
      if(page==='datasets'&&arg&&$('datasetSelect').value!==arg)problems.push('wrong dataset');
      if(page==='mapping'&&arg&&$('mapDomain').value!==arg)problems.push('wrong mapping');
      if(page==='submission'&&arg&&!text.includes(packageItems[+arg][2]))problems.push('wrong package entry');
      if(page==='derive'&&arg&&!main.querySelector('pre').textContent.includes('# '+arg+' |'))problems.push('missing Python excerpt');
      for(const panel of main.querySelectorAll('.program')){
        const id=panel.dataset.example,unit=D.native.units[id];
        for(const [label,command] of [['Rust','cargo run --locked'],['Python + Rust','python3 -B examples/python_rust.py']]){
          const control=[...panel.querySelectorAll('.tabs button')].find(b=>b.textContent===label);
          if(!control){problems.push('missing '+label+' tab for '+id);continue;}
          control.click();
          if(!panel.textContent.includes(command)||!panel.textContent.includes(' '+id))problems.push('missing command for '+id);
          const code=[...panel.querySelectorAll('pre code')].map(el=>el.textContent);
          if(!code.some(s=>s.startsWith('pub fn ')))problems.push('missing Rust calculation for '+id);
          if(label==='Python + Rust'&&!code.some(s=>s.includes(unit.call)))problems.push('missing extension call for '+id);
        }
      }
      if(page==='quiz'&&arg&&main.querySelectorAll('section[id^="exam-"]').length!==exam(+arg).length)problems.push('missing question');
      const anchors=[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'));
      return {problems,anchors};
    });
    for(const l of check.anchors)if(l!=='#main')(l.startsWith('#')?hops:outbound).add(l);
    if(check.problems.length)throw Error(r+': '+check.problems.join(', '));
  };
  for(const r of routes)await pageCheck(r);
  for(const link of hops)assert.ok(routes.includes(link.slice(1)),link);
  for(const url of outbound)assert.match(url,/^https?:\/\//);
  console.log('Checked',routes.length,'routes from',hops.size,'distinct in-page destinations plus direct links, and',outbound.size,'source URL formats.');
  await jump(p,'patient');
  const patientReport=await p.evaluate(()=>{
    let count=0,chains=0,fields=0;
    for(const x of M.adam.ADSL){
      const select=$('patientSelect');
      select.value=x.USUBJID;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      if(!$('main').innerText.includes(x.USUBJID)||state.person!==x.USUBJID)throw Error(x.USUBJID+' not selected');
      if(document.querySelectorAll('main svg g[role=button]').length!==historyData(selected()).length)throw Error('Timeline mismatch');
      for(const [kind] of lineageChoices){
        const trace=lineageFor(kind);
        if(!trace)continue;
        if([trace.source,trace.observed,trace.analysis].some(r=>recordID(r)!==x.USUBJID))throw Error('Trace crosses participants');
        if(!trace.contributors.some(r=>recordID(r)===x.USUBJID))throw Error('Contributor absent '+x.USUBJID+' '+kind);
        if(!Object.hasOwn(trace.source,trace.srcField)||!Object.hasOwn(trace.observed,trace.field))throw Error('Bad trace field');
        chains++;
      }
      count++;
    }
    for(const [t,rows] of Object.entries(M.tables)){
      if(!tableName(t)||tableName(t)===t||!grainFor(t))throw Error('Missing label for '+t);
      for(const k of examplesByTable[t].split(' '))if(!fieldsFor(t).includes(k))throw Error('Absent lookup field '+t+'.'+k);
      for(const k of fieldsFor(t)){
        if(!definition(t,k)?.[2])throw Error('Undefined variable '+t+'.'+k);
        fields++;
      }
      for(const r of rows){
        const m=meta(r);
        if(!m||m.parents.some(a=>!meta(a)||recordID(a)!==recordID(r)))throw Error('Parent mismatch '+t);
        if(groupOf(t)!=='src'&&(!m.parents.length||!rootsOf(r).every(a=>meta(a).name.startsWith('RAW'))))throw Error('No source '+t);
      }
    }
    return {count,chains,fields};
  });
  console.log('All participants rendered and all study rows linked to raw sources.',patientReport);
  await person(p,1);
  for(const size of [{width:820,height:1110},{width:390,height:844}]){
    await p.setViewportSize(size);
    await jump(p,'home');
    await button(p,'Toggle navigation').click();assert.ok(await p.locator('#sidebar').isVisible());
    await p.keyboard.press('Escape');assert.ok(!await p.locator('#sidebar').isVisible());
    assert.ok(await p.evaluate(()=>[...document.querySelectorAll('main .chart')].every(e=>e.scrollWidth<=e.clientWidth+1)));
    for(const r of [...groups.main,'columns/ADLB','columns/DM/ACTARM','columns/RAWBIO','course/2','course/12','datasets/ADLB','atlas/RS','atlas/ADTTE','mapping/DM','mapping/VS','derive/ADLB','derive/ADTTE','lineage/marker','quiz/0','interview/117','submission/11'])await pageCheck(r);
    console.log('Responsive views passed at',size.width,size.height);
  }
  await p.close();
}

async function reorderedProgress(browser){
  const legacy=fs.readFileSync(path.join(__dirname,'progress-v1.json'),'utf8');
  const saved=JSON.parse(legacy),root=fs.mkdtempSync(path.join(temp,'reorder-'));
  const ctx=await browser.newContext({offline:true,acceptDownloads:true});
  try{
    for(const folder of ['src','examples','output/pdf','build.py'])
      fs.cpSync(path.join(ROOT,folder),path.join(root,folder),{recursive:true,
        filter:file=>!['target','.venv','__pycache__'].includes(path.basename(file))});
    for(const name of ['course','quizzes','interview','domains']){
      const file=path.join(root,'src',name+'.json'),content=JSON.parse(fs.readFileSync(file,'utf8'));
      (content.modules||content.domains||content).reverse();
      fs.writeFileSync(file,JSON.stringify(content));
    }
    const glossary=path.join(root,'src/glossary.txt'),lines=fs.readFileSync(glossary,'utf8').split('\n');
    [lines[1],lines[2]]=[lines[2],lines[1]];
    fs.writeFileSync(glossary,lines.join('\n'));
    require('node:child_process').execFileSync(process.env.PYTHON||'python',['-B','build.py'],{cwd:root});
    const file=pathToFileURL(path.join(root,'CDISC_Interactive_Masterclass.html')).href;
    const p=await ctx.newPage();listen(p);
    await p.addInitScript(s=>localStorage.setItem('cdisc.lumen.progress.v1',s),legacy);
    await p.goto(file);await p.locator('main h1').waitFor();
    assert.deepEqual(await p.evaluate(()=>state),saved);
    const original=await open(browser);
    const byId=()=>Object.fromEntries(cards.map(c=>[c.id,[c.front,c.back]]));
    assert.deepEqual(await p.evaluate(byId),await original.evaluate(byId));
    await original.context().close();
    await p.getByRole('link',{name:'Resume'}).click();await waitRoute(p,'interview/111');
    assert.match(await getText(p,'main summary'),/Rebuild the randomized and treated populations/);
    await p.locator('main summary').click();
    const exercise=await download(p,button(p,'exercise_01.py'),'exercise_01.py');
    assert.equal(exercise.trim(),await p.evaluate(()=>bank.find(x=>x[8].id===111)[6].trim()));
    await jump(p,'home');
    p.once('dialog',d=>d.accept());await button(p,'Reset progress').click();
    p.once('dialog',d=>d.accept());await p.setInputFiles('#importFile',path.join(__dirname,'progress-v1.json'));
    await p.waitForFunction(()=>$('toast').textContent==='Progress imported.');
    assert.deepEqual(JSON.parse(await download(p,button(p,'Export'),'CDISC_progress.json')),saved);
    await p.locator('main a[href="#interview/1"]').first().click();await waitRoute(p,'interview/1');
    assert.match(await getText(p,'main summary'),/difference between SDTM and ADaM/);
    await button(p,'Personal notes').click();assert.equal(await p.inputValue('#personalNote'),saved.notes['interview/1']);
    await close(p);
    await jump(p,'cards');
    await pick(p,'cardMode','known');assert.match(await getText(p,'.recall h2'),/Explain Protocol /);
    await pick(p,'cardMode','review');assert.match(await getText(p,'.recall h2'),/difference between SDTM and ADaM/);
    await jump(p,'quiz/1');
    assert.match(await getText(p,'#exam-1-0 h3'),/An open-label trial/);
    assert.equal(await p.locator('#exam-1-0 input:checked').inputValue(),'1');
    assert.equal(await p.evaluate(()=>examResult(1).score),100);
    const q=await ctx.newPage();listen(q);
    await q.addInitScript(()=>localStorage.setItem('cdisc.lumen.progress.v1','{'));
    await q.goto(file);await q.getByText(/Browser storage is unavailable/).first().waitFor();
    assert.equal(await q.evaluate(()=>localStorage.getItem(storageKey)),'{');
    console.log('Original v1 storage and export survived a source reorder. Malformed storage stayed intact.');
  }finally{
    await ctx.close();
    fs.rmSync(root,{recursive:true,force:true});
  }
}

async function storage(browser){
  const p=await open(browser,undefined,'#course/3');
  const note='Document <a> & explain why time zero varies by endpoint.';
  await button(p,'Mark complete').first().click();await button(p,'Bookmark page').click();
  await button(p,'Personal notes').click();await p.fill('#personalNote',note);await button(p,'Save note').click();
  await jump(p,'plan');await p.getByLabel('Complete',{exact:true}).first().check();
  await jump(p,'quiz/1');await p.locator('#exam-1-0 input').nth(1).check();await button(p.locator('#exam-1-0'),'Check answer').click();
  await jump(p,'cards');await button(p,'Reveal answer').click();await button(p,'Mark known').click();
  await jump(p,'derive/ADLB');await p.fill('#labValue','0');await button(p,'Apply value').click();
  await button(p,'Dark mode').click();await jump(p,'patient');await person(p,9);
  await jump(p,'home');
  const prev=await p.evaluate(()=>state);
  assert.deepEqual(prev.done,[3]);assert.deepEqual(prev.plan,[1]);assert.deepEqual(prev.bookmarks,['course/3']);
  assert.equal(prev.notes['course/3'],note);assert.equal(prev.scores[1],100);
  assert.equal(Object.values(prev.cards)[0].streak,1);
  assert.equal(prev.last,'patient');assert.equal(prev.theme,'dark');assert.equal(prev.person,'LUMEN-301-009');
  assert.equal(await p.evaluate(()=>canSave),true);
  await p.reload();await p.locator('main h1').waitFor();
  assert.deepEqual(await p.evaluate(()=>state),prev);
  assert.equal(await p.evaluate(()=>isDefault()),true);
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  assert.ok((await getText(p,'main')).includes(note));
  await p.getByRole('link',{name:'Resume'}).click();await waitRoute(p,'patient');
  assert.equal(await p.inputValue('#patientSelect'),'LUMEN-301-009');
  await jump(p,'home');
  const body=await download(p,button(p,'Export'),'CDISC_progress.json');
  assert.deepEqual(JSON.parse(body),prev);
  const importFile=async content=>p.setInputFiles('#importFile',{name:'progress.json',mimeType:'application/json',buffer:Buffer.from(content)});
  await importFile('{"schema":42}');await p.waitForFunction(()=>$('toast').textContent.includes('Import failed'));
  assert.deepEqual(await p.evaluate(()=>state),prev);
  p.once('dialog',d=>d.dismiss());await button(p,'Reset progress').click();assert.deepEqual(await p.evaluate(()=>state),prev);
  p.once('dialog',d=>d.accept());await button(p,'Reset progress').click();
  assert.ok(await p.evaluate(()=>JSON.stringify(state)===JSON.stringify(fresh())));
  p.once('dialog',d=>d.dismiss());await importFile(body);
  await p.waitForFunction(()=>$('importFile').value==='');assert.deepEqual(await p.evaluate(()=>state.done),[]);
  p.once('dialog',d=>d.accept());await importFile(body);await p.waitForFunction(()=>$('toast').textContent==='Progress imported.');
  assert.deepEqual(await p.evaluate(()=>state),prev);
  await p.locator('main button[aria-label="Edit note"]').click();assert.equal(await p.inputValue('#personalNote'),note);
  p.once('dialog',d=>d.accept());await button(p,'Delete note').click();await button(p,'Remove bookmark').click();
  assert.deepEqual(await p.evaluate(()=>[state.notes,state.bookmarks]),[{},[]]);
  await p.close();
  const ctx=await browser.newContext({offline:true,acceptDownloads:true});
  await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  const q=await ctx.newPage();listen(q);await q.goto(url+'#course/4');
  await q.getByText(/Browser storage is unavailable/).first().waitFor();
  await button(q,'Mark complete').first().click();await jump(q,'home');
  const exported=await download(q,button(q,'Export'),'CDISC_progress.json');assert.deepEqual(JSON.parse(exported).done,[4]);
  await q.reload();await q.locator('main h1').waitFor();assert.deepEqual(await q.evaluate(()=>state.done),[]);
  await ctx.close();
  console.log('Reload, resume, notes, bookmarks, dark mode, JSON round trip, cancel, reset, malformed imports and storage fallback passed.');
}

async function columnFlows(p){
  await jump(p,'course/1');
  await p.locator('main a[href="#columns/DM"]').click();await waitRoute(p,'columns/DM');
  assert.match(await getText(p,'#columnTable'),/Unique subject identifier/);
  await p.locator('#guideStrip a[href="#columns/DM/ACTARM"]').click();
  await waitRoute(p,'columns/DM/ACTARM');
  assert.match(await getText(p,'.focused-field'),/Experimental/);
  await p.fill('#columnSearch','exstdtc');
  await p.locator('#columnResults a[href="#columns/EX/EXSTDTC"]').click();
  await waitRoute(p,'columns/EX/EXSTDTC');
  assert.match(await getText(p,'.focused-field'),/2025-01-02/);
  await image(p,'17-column-guide');
  await p.locator('#columnTable [data-field="EXDOSU"] button').click();
  assert.match(await getText(p,'#dlgbody'),/TABLET/);
  assert.doesNotMatch(await getText(p,'#dlgbody'),/mg of active treatment/);
  await close(p);
  await p.getByLabel('Show all 14 columns').check();
  assert.deepEqual(await p.locator('#guideStrip th').allTextContents(),await p.evaluate(()=>Object.keys(guideTables.EX.values)));
  await button(p,'Next').click();await waitRoute(p,'columns/AE');
  await button(p,'Previous').click();await waitRoute(p,'columns/EX');
  await button(p,'Open EX for 001').click();await waitRoute(p,'datasets/EX');
  assert.equal(await p.inputValue('#dataPatient'),'LUMEN-301-001');
  await p.locator('#gridResults [title^="EXTRT ·"]').click();
  assert.match(await getText(p,'#dlgbody'),/EXTRT = Experimental/);
  await p.locator('#dlgbody a[href="#columns/EX"]').click();await waitRoute(p,'columns/EX');
  await p.fill('#columnSearch','unmatched-xyz');
  assert.match(await getText(p,'#columnResults'),/No matching column/);
  await p.fill('#columnSearch','lbloBxfl');
  assert.match(await getText(p,'#columnResults'),/independent example/);
  await p.fill('#columnSearch','planned treatment');
  assert.ok(await p.locator('#columnResults a[href="#columns/ADSL/TRT01P"]').isVisible());
  await pick(p,'guideTable','ADLB');await waitRoute(p,'columns/ADLB');
  assert.match(await getText(p,'#columnTable [data-field="ADT"]'),/23770/);
  assert.match(await getText(p,'#columnTable [data-field="ABLFL"]'),/Blank/);
  const files=await p.evaluate(()=>Object.entries(guideTables).map(([k,v])=>[k,v.layer]));
  for(const [t,layer] of files){
    await jump(p,'columns/'+t);
    // Pace user clicks to prevent Chrome from dropping bursts of more than ten downloads per second.
    const csv=(await download(p,button(p,'Row CSV'),t+'_001.csv',null,180)).trimEnd().split(/\r?\n/);
    const original=fs.readFileSync(path.join(ROOT,'data',layer,t+'.csv'),'utf8').split(/\r?\n/);
    assert.equal(csv.length,2);assert.equal(csv[0],original[0]);assert.ok(original.includes(csv[1]),t);
    assert.ok(csv[1].includes('LUMEN-301-001'),t);
  }
  await jump(p,'derive/ADLB');await p.fill('#labValue','0');await button(p,'Apply value').click();
  await jump(p,'columns/ADLB');
  assert.equal(await getText(p,'#columnTable [data-field="BASE"] .example-value'),'1.32');
  await button(p,'Dark mode').click();await p.setViewportSize({width:390,height:844});
  await image(p,'18-column-phone');
  for(const [t] of files){
    await jump(p,'columns/'+t);await p.locator('main input[type="checkbox"]').check();
    const problems=await p.evaluate(()=>{
      const headers=[...document.querySelectorAll('#guideStrip th')],cells=[...document.querySelectorAll('#guideStrip td')];
      return headers.filter((h,i)=>Math.abs(h.getBoundingClientRect().y-cells[i].getBoundingClientRect().y)>1
        ||cells[i].scrollWidth>cells[i].clientWidth+1||h.scrollWidth>h.clientWidth+1).map(x=>x.textContent);
    });
    assert.deepEqual(problems,[],t+' mobile header and value alignment');
  }
  await jump(p,'columns/ADLB');
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#columnTable tbody tr, #columnTable, #columnTable .example-value')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.dataset.field||e.tagName,e.clientWidth,e.scrollWidth])),[]);
  await p.close();
  console.log('Column lookup, header links, atlas separation, calendar dates, blank fields, scenario isolation and all 32 row downloads matched.');
}
