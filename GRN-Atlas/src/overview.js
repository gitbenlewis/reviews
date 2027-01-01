function home(){
 const g=coGroup(ui.hero),f=g.factors.Gata1;
 const r=D.interferon.results.find(x=>x.group==='CD14+ Monocytes'&&x.gene==='ISG15');
 return `<div class="wrap">
  <div class="hero">
    <div><div class="eyebrow">Interferon response · Human blood</div>
      <h1>Gene regulatory<br><em>networks</em><i>.</i></h1>
      <p class="lead">After six hours of interferon-β exposure, CD14+ monocytes from all eight donors had more ISG15 RNA than their matched controls. The mean paired change was +7.26 on a log₂ scale. Pooling all counts by condition gave +6.59.</p>
      <div class="tools">${link('case/paired','Compare cells and donors','button')}${link('case/celloracle','CellOracle models')}</div>
    </div>
    <figure class="art paired-result">
      <h2>ISG15 in CD14+ monocytes</h2>
      <p>Change in log₂(1 + counts per million)</p>
      ${pairPlot(r)}
      ${stats([[sign(r.meanChange),'mean of eight paired changes'],[sign(poolChange(r)),'change after pooling counts']])}
      <figcaption>Local calculation from <a class="evidence-link" href="${html(D.sources[13].url)}">GSE96583, batch 2</a> ${cites([13,14])}</figcaption>
    </figure>
  </div>
  <section class="homeblock response-text">
   <div>
    <h2>Eight people, two libraries</h2>
    <p>The same eight people with lupus contributed cells to both conditions. The ${fmt(r.control.n+r.stimulated.n)} monocytes reveal differences between cells, but each donor contributes just one paired change. Pooling first gives donors with more RNA counts more weight and applies the log transform to a single rate per condition. A separate library for each condition also leaves a shared technical effect entangled with stimulation.</p>
    <p><a class="evidence-link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5784859/#F3">Kang et al. · Figure 3 and the interferon comparison</a></p>
   </div>
   <div>
    <h2>From a response to a mechanism</h2>
    <p>A rise in ISG15 cannot identify which regulator was necessary. In erythroblasts, separate binding assays found that GATA1 and TAL1 each favored the same BCL11A enhancer allele. They did not test whether both factors occupied the same DNA molecule at once.</p>
    <p><a class="evidence-link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4018826/#F2">Bauer et al. · Figure 2B</a> · ${link('lesson/M04','Enhancer occupancy')}</p>
   </div>
  </section>
  <section class="feature">
   <div class="mapBox">${mapArt(true)}</div>
   <div class="copy">${tag('Model predictions  /  Mouse blood')}
    <h2>CellOracle</h2>
    <p>A model fitted to ${fmt(D.oracle.n)} mouse blood cells links Gata1 to different targets across cell populations. A simulated reduction in Gata1 projects a possible shift along a developmental trajectory. ${cites([18,23])}</p>
    <div class="tools">${link('case/celloracle','Open the cell map','button')}${link('case/celloracle/python','Python walkthrough')}</div>
   </div>
  </section>
  <section class="homeblock"><div class="between"><div><div class="eyebrow">Scientific review</div><h2>Network biology and methods</h2></div>${link('tools','Choose an analysis tool')}</div>${D.sections.map(sectionItem).join('')}</section>
  <section class="homeblock"><div class="between"><h2>Selected case studies</h2>${link('cases','All six cases')}</div><div class="trio">${['globin','p53','paired'].map(k=>card(caseOf(k))).join('')}</div></section>
  <section class="homeblock response-text">
    <figure class="art">${rose(ui.hero)}
      <figcaption><label>Mouse cluster <select aria-label="Modeled Gata1 network" data-key="hero" id="hero">${['Ery_4','MEP_0','GMP_2'].map(k=>`<option ${k===ui.hero?'selected':''}>${k}</option>`).join('')}</select></label><span class="legend">${dot(inks[0],f.positive+' positive')}${dot(inks[1],(f.outgoing-f.positive)+' negative')}</span>${cites([23])}</figcaption>
    </figure>
    <div><h2>Fitted Gata1 targets</h2>
    <p>Each colored line connects Gata1 to one of its ${f.outgoing} retained targets in ${g.cluster}. Solid teal and dashed orange lines show positive and negative coefficients. Fainter lines represent other predicted inputs. The six labels identify the largest absolute Gata1 coefficients. Node spacing has no biological scale.</p>
    <p>Changes in a fitted coefficient can reflect cell state or a different set of candidate regulators. A simulated change in RNA remains a model prediction. ${cites([18,21,23])}</p>
    ${link('case/celloracle/network','Inspect fitted links')}</div>
  </section>
  </div>`;
}
function casesPage(){
 return head('','Six investigations','Compare measured changes with model predictions.')+`<div class="trio">${D.cases.map(card).join('')}</div>`;
}
function lessonsPage(id){
 const s=byId(D.sections,id);
 if(!s)return head('Scientific review','Network biology and methods','Seven perspectives on a regulatory link, from DNA occupancy to the evaluation of predicted responses.')+
   `<div class="mt">${D.sections.map(sectionItem).join('')}</div>`;
 return crumb(['lessons','Topics'],['',s.title])+head('',s.title,s.detail)+
  `<div class="pair"><div class="panel"><h3>${html(s.heading)}</h3>${lessonLinks(id)}</div>${card(caseOf(s.example))}</div>${sublinks('lessons',D.sections.map(a=>[a.id,a.title]),id,'All sections')}`;
}
function lessonPage(id){
 const l=byId(D.lessons,id);
 if(!l)return missing();
 const s=byId(D.sections,id[0]);
 const topic=byId(D.exercises,l.exercise);
 return crumb(['lessons','Topics'],['lessons/'+s.id,s.title])+`<div class="lessonPage">
  <aside class="rail"><div class="eyebrow">${html(s.title)}</div>${lessonsIn(s.id).map(o=>`<a href="#lesson/${o.id}" ${id===o.id?'aria-current="page"':''}>${html(o.title)}</a>`).join('')}</aside>
  <article class="article"><h1>${html(l.title)}</h1><p class="lead">${html(l.point)}</p>${refs(l.refs)}
  <p>${html(l.body)}</p>${topicArt(l.id)}
  ${l.id==='M04'?'<p><a class="evidence-link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4018826/#F2">Bauer et al. · Figure 2B, allele-specific binding</a></p>':''}
  <p>${html(l.example)}</p><p>${html(l.limit)}</p>
  <div class="tools">${link(l.route,l.action,'button')}${l.id==='M04'?link('case/paired/programs','STAT1 target scores'):''}${l.id.startsWith('O')?link('case/celloracle/projection','Inspect the local fit'):''}${link('lab/'+l.exercise,topic.title)}</div>
  </article></div>`;
}
function missing(){return head('Navigation','Page not found','Choose another section of the atlas.')+link('home','Back to overview','button');}
