// The same offline checks run in Chromium and macOS WKWebView.
async function checkViews(paced=false) {
  const by = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  function verify(value, reason) {
    if (!value) throw Error(location.hash+' · '+reason);
  }
  function show(path) {
    history.replaceState(null,'','#'+path);
    render();
    verify(main.dataset.route===path,'route');
    verify(by('main h1')&&!main.textContent.includes('Page unavailable'),'missing heading');
    verify(!main.textContent.includes('NaN')&&!main.textContent.includes('[object Object]'),'unrendered value');
    verify(document.documentElement.scrollWidth<=innerWidth+1,'page overflow');
  }
  function input(id, value) {
    const el = document.getElementById(id);
    el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const paths=new Set(['home','chapters','cases','labs','trials','targets','actions','sources','drugs','exercises','downloads']);
  for (const r of records) paths.add(r.url);
  for (const step of D.steps) paths.add('cases/'+step.route+'/'+step.id.split('-').at(-1));
  for (const c of D.chapters) paths.add(c.route);
  for (const c of D.contacts) paths.add('labs/structure/'+c.pdb+'/'+c.residue);
  const visited=new Set();
  let answers=0,structures=0,references=0;
  for (const path of paths) {
    // WebKit limits history mutations to 100 per 10 seconds.
    if(paced && visited.size && visited.size%80===0)await new Promise(r=>setTimeout(r,10500));
    show(path);
    visited.add(path);
    const [section,id,tail,position]=path.split('/');
    if(section==='chapter') {
      const expected=D.chapters.find(c=>c.id===id);
      verify(by('h1').textContent===expected.title,'chapter title');
      for(const question of D.questions.filter(q=>q.chapter===id)){
        const el=by('[data-question="'+question.id+'"]');
        for(const key of ['wrong','right']){
          el.querySelector('[data-choice="'+key+'"]').click();
          verify(el.querySelector('.feedback').textContent.includes(question.why),'explanation');
          verify(el.querySelector('.feedback .cite'),'question reference');
          verify(el.querySelector('.feedback strong').textContent===(key==='right'?'Correct.':'Look again.'),'feedback');
        }
        answers++;
      }
    }
    if(section==='sources'&&id){
      const source=D.sources.find(s=>s.id===id);
      verify(by('h1').textContent===source.title,'source title');
      verify(by('main a[target="_blank"]').getAttribute('href')===source.url,'article link');
      verify(by('main .list a'),'missing backreference');
      references++;
    }
    if(section==='trials'&&id){
      const panels=all('.study');
      [id,tail].forEach((k,i)=>{
        const t=D.trials.find(r=>r.id===k);
        verify(panels[i].innerText.includes(t.result)&&panels[i].innerText.includes(t.cutoff),'report pairing');
      });
    }
    if(section==='cases'&&id&&tail){
      const step=D.steps.find(s=>s.id===id+'-'+tail);
      verify(by('summary').innerText===step.question,'case stage');
      by('summary').click();
      verify(by('details').open&&by('details').innerText.includes(step.answer),'case answer');
    }
    if(id==='structure'&&position){
      const c=D.contacts.find(r=>r.pdb===tail&&r.residue===Number(position));
      verify(by('.metric').textContent===c.angstrom.toFixed(2)+' Å','contact selection');
      const canvas=by('canvas'),ctx=canvas.getContext('2d');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      verify(pixels.some(v=>v!==0),'empty projection');
      // Check the exact projected atom centers, independent of rasterization and PNG encoding.
      const arc=ctx.arc;
      function projection(action){
        const points=[];
        ctx.arc=function(...args){points.push(args.slice(0,3));return arc.apply(this,args)};
        try{action()}finally{ctx.arc=arc}
        verify(points.length===D.coordinates[tail].ligand.length+D.coordinates[tail].side[position].length,'missing atoms');
        return JSON.stringify(points);
      }
      const reset=()=>by('#resetModel').click();
      const before=projection(reset);
      const rotated=projection(()=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'})));
      verify(before!==rotated,'rotation unchanged');
      by('#pocket').click();
      verify(by('#pocket').getAttribute('aria-pressed')==='true','focus toggle');
      verify(projection(reset)===before,'failed to reset projection');
      verify(by('#pocket').getAttribute('aria-pressed')==='false','failed to reset focus');
      structures++;
    }
    for(const link of all('main a[href^="#"]')){
      const dest=link.getAttribute('href').slice(1);
      if(link.classList.contains('cite')){
        const [dir,key,...origin]=dest.split('/');
        verify(dir==='sources'&&D.sources.some(s=>s.id===key)&&origin.join('/')===path,'broken citation '+dest);
      } else paths.add(dest);
    }
  }
  verify(answers===D.questions.length,'unvisited questions');
  verify(structures===D.contacts.length,'unvisited structure states');
  verify(references===D.sources.length,'unvisited sources');
  show('labs/oncoprint');
  input('hist','Squamous');
  input('geneA','STK11');
  verify(by('#calculation').innerText.includes('Undefined'),'zero denominator');
  input('geneA','EGFR');
  verify(by('#calculation').innerText.includes('0.0%'),'measured zero');
  by('#resetLab').click();
  verify(by('#calculation').innerText.includes('12 of 14'),'joint coverage');
  show('labs/purity');
  verify(by('.metric').textContent==='6.0%','purity');
  by('#subclone').click();
  verify(by('.metric').textContent==='6.0%'&&by('#pur').value==='60','equivalent purity');
  input('copies',4);input('mutant',2);
  verify(by('.metric').textContent==='7.5%','copy number');
  by('#resetLab').click();
  verify(by('.metric').textContent==='6.0%','purity reset');
  show('labs/landmark/sensitivity');
  verify(by('.metric').textContent==='49.0%','sensitivity');
  show('labs/landmark/ppv');
  verify(by('.metric').textContent==='92.6%','predictive value');
  show('labs/biomarkers');
  input('immune',72);
  verify(by('.metric').textContent==='20.0%','exclude immune cells');
  input('territory',1.6);
  verify(by('#calculation').innerText.includes('5.0 mutations/Mb'),'territory');
  show('labs/mixture');
  input('recovery',4);
  verify(by('#calculation').innerText.includes('89 / 415')&&by('#calculation').innerText.includes('40.0%'),'donor weighting');
  show('labs/liquid');
  verify(by('.metric').textContent==='60.6%','sampling probability');
  input('draw',500);
  verify(by('.metric').textContent==='8.2%','sampling depth');
  show('labs/survival/9');
  verify(by('tbody tr:last-child td:last-child').innerText==='0.3125','survival');
  show('downloads');
  const downloads=all('[download]');
  verify(downloads.every(el=>el.href.startsWith('data:')),'download origin');
  verify(downloads.length===Object.keys(D.files).length,'download list');
  show('home');
  return {width:innerWidth,routes:visited.size,answers,structures,references,downloads:downloads.length};
}
