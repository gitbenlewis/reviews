function home(){
 const g=coGroup(ui.hero),f=g.factors.Gata1;
 return `<div class="wrap">
  <div class="hero">
    <div><div class="eyebrow">Systems biology · Field guide</div>
      <h1>Gene regulatory<br><em>networks</em><i>.</i></h1>
      <p class="lead">A regulatory network connects genes through evidence about binding, expression and response to perturbation. The meaning of a link depends on what the study measured.</p>
      <div class="tools">${link('case/celloracle','Explore CellOracle','button')}${link('lessons','Browse topics')}</div>
      <div class="statline"><span><b>${D.lessons.length}</b> topics</span><span><b>${D.cases.length}</b> cases</span><span><b>${D.methods.length}</b> tools</span><span><b>${D.exercises.length}</b> worked examples</span></div>
    </div>
    <figure class="art">${rose(ui.hero)}
      <figcaption><label>Mouse cluster <select aria-label="Network on cover" data-key="hero" id="hero">${['Ery_4','MEP_0','GMP_2'].map(k=>`<option ${k===ui.hero?'selected':''}>${k}</option>`).join('')}</select></label><span class="legend">${dot(inks[0],f.positive+' positive')}${dot(inks[1],(f.outgoing-f.positive)+' negative')}</span>${cites([23])}</figcaption>
    </figure>
  </div>
  <section class="feature">
   <div class="mapBox">${mapArt(true)}</div>
   <div class="copy">${tag('Featured chapter  /  Single-cell analysis')}
    <h2>CellOracle</h2>
    <p>A model fitted to ${fmt(D.oracle.n)} mouse blood cells links Gata1 to different targets across cell populations. A simulated reduction in Gata1 projects a possible shift along a developmental trajectory. ${cites([18,23])}</p>
    <div class="tools">${link('case/celloracle','Open the cell map','button')}${link('case/celloracle/python','Python walkthrough')}</div>
   </div>
  </section>
  <section class="homeblock"><div class="between"><div><div class="eyebrow">Scientific review</div><h2>Network biology and methods</h2></div>${link('tools','Choose an analysis tool')}</div>${D.sections.map(sectionItem).join('')}</section>
  <section class="homeblock"><div class="between"><h2>Selected case studies</h2>${link('cases','All six cases')}</div><div class="trio">${['globin','p53','paired'].map(k=>card(caseOf(k))).join('')}</div></section>
  <div class="homeblock">${info('About the cover',`Each colored line connects Gata1 to one of its ${f.outgoing} retained targets in ${g.cluster}. Teal solid lines show positive model coefficients, dashed orange lines show negative ones. Fainter lines show other incoming predictions for those targets. Distance is decorative. These are fitted associations, and the six labels identify the largest absolute Gata1 coefficients. ${cites([21,23])}`)}</div>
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
  <p>${html(l.example)}</p><p>${html(l.limit)}</p>
  <div class="tools">${link(l.route,l.action,'button')}${l.id==='M04'?link('case/paired/programs','STAT1 target scores'):''}${l.id.startsWith('O')?link('case/celloracle/projection','Inspect the local fit'):''}${link('lab/'+l.exercise,topic.title)}</div>
  </article></div>`;
}
function missing(){return head('Navigation','Page not found','Choose another section of the atlas.')+link('home','Back to overview','button');}
