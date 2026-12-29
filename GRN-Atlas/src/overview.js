function home(){
 const g=coGroup(ui.hero),f=g.factors.Gata1;
 return `<div class="wrap">
  <div class="hero">
    <div><div class="eyebrow">Systems biology · Field guide</div>
      <h1>Gene regulatory<br><em>networks</em><i>.</i></h1>
      <p class="lead">What would convince you that one gene regulates another? Follow the evidence from DNA binding to gene expression, then explore how a network can predict a change in cell fate.</p>
      <div class="tools">${link('case/celloracle','Explore CellOracle','button')}${link('lessons','Browse lessons')}</div>
      <div class="statline"><span><b>${D.lessons.length}</b> lessons</span><span><b>${D.cases.length}</b> cases</span><span><b>${D.methods.length}</b> tools</span><span><b>${D.exercises.length}</b> exercises</span></div>
    </div>
    <figure class="art">${rose(ui.hero)}
      <figcaption><label>Mouse cluster <select aria-label="Network on cover" data-key="hero" id="hero">${['Ery_4','MEP_0','GMP_2'].map(k=>`<option ${k===ui.hero?'selected':''}>${k}</option>`).join('')}</select></label><span class="legend">${dot(inks[0],f.positive+' positive')}${dot(inks[1],(f.outgoing-f.positive)+' negative')}</span>${cites([23])}</figcaption>
    </figure>
  </div>
  <section class="feature">
   <div class="mapBox">${mapArt(true)}</div>
   <div class="copy">${tag('Featured chapter  /  Single-cell analysis')}
    <h2>CellOracle</h2>
    <p>Start with ${fmt(D.oracle.n)} mouse blood cells. Select a cell group, follow a fitted link from Gata1 and decide what a simulated change can tell you about development. ${cites([18,23])}</p>
    <div class="tools">${link('case/celloracle','Open the cell map','button')}${link('case/celloracle/python','Python walkthrough')}</div>
   </div>
  </section>
  <section class="homeblock"><div class="between"><div><div class="eyebrow">Learning paths</div><h2>Find your starting point</h2></div>${link('tools','Choose an analysis tool')}</div>${D.sections.map(sectionItem).join('')}</section>
  <section class="homeblock"><div class="between"><h2>Start with a question</h2>${link('cases','All six cases')}</div><div class="trio">${['globin','p53','paired'].map(k=>card(caseOf(k))).join('')}</div></section>
  <div class="homeblock">${info('About the cover',`Each colored line connects Gata1 to one of its ${f.outgoing} retained targets in ${g.cluster}. Teal solid lines show positive model coefficients, dashed orange lines show negative ones. Fainter lines show other incoming predictions for those targets. Distance is decorative. These are fitted associations, and the six labels identify the largest absolute Gata1 coefficients. ${cites([21,23])}`)}</div>
  </div>`;
}
function casesPage(){
 return head('Explore the evidence','Six investigations','Change an assumption, inspect the measurement and decide how far the evidence goes.')+`<div class="trio">${D.cases.map(card).join('')}</div>`;
}
function lessonsPage(id){
 const s=byId(D.sections,id);
 if(!s)return head('Curriculum','Seven ways into a network','Follow the lessons in order or choose a question. Each lesson ends with a decision you can check.')+
   `<div class="between"><p class="small">${read.size} of ${D.lessons.length} lessons opened in this session</p>${link('lesson/M01','Start at the beginning','button')}</div><div class="mt">${D.sections.map(sectionItem).join('')}</div>`;
 return crumb(['lessons','Lessons'],['',s.title])+head(`Section ${s.id} · ${lessonsIn(id).length} lessons`,s.title,s.detail)+
  `<div class="pair"><div class="panel"><h3>${html(s.question)}</h3>${lessonLinks(id)}</div>${card(caseOf(s.example))}</div>${sublinks('lessons',D.sections.map(a=>[a.id,a.title]),id,'All sections')}`;
}
function lessonPage(id){
 const index=D.lessons.findIndex(l=>l.id===id);
 if(index<0)return missing();
 const l=D.lessons[index],s=byId(D.sections,id[0]);
 read.add(id);
 const prev=D.lessons[index-1],next=D.lessons[index+1];
 return crumb(['lessons','Lessons'],['lessons/'+s.id,s.title],['',id])+`<div class="lessonPage">
  <aside class="rail"><div class="eyebrow">Section ${s.id}</div>${lessonsIn(s.id).map(o=>`<a href="#lesson/${o.id}" ${id===o.id?'aria-current="page"':''}><span class="num">${o.id}</span><span>${html(o.title)}</span></a>`).join('')}</aside>
  <article class="article"><h1>${html(l.title)}</h1><p class="lead">${html(l.point)}</p>${refs(l.refs)}
  <figure class="lessonArt">${stamp(l.icon)}<figcaption>${tag('Read the diagram')}${html(l.figure)} <small>Conceptual sketch.</small></figcaption></figure>
  <p>${html(l.body)}</p><h2>Try it in the atlas</h2><p>${html(l.tryIt)}</p>
  <div class="tools">${link(l.route,l.action,'button')}${l.id.startsWith('O')?link('case/celloracle/projection','Inspect the local fit'):''}${link('lab/'+l.exercise,'Exercise '+l.exercise)}</div>
  ${info('Where the claim stops',html(l.limit),true)}
  ${quiz(l.id,l.prompt,l.options,l.answer,l.feedback,l.refs)}
  <div class="between subtle">${prev?link('lesson/'+prev.id,'← '+prev.id,'link',false):link('lessons','Contents','link',false)} ${next?link('lesson/'+next.id,'Next · '+next.id):link('labs','Explore exercises')}</div>
  </article></div>`;
}
function missing(){return head('Navigation','Page not found','Choose another section of the atlas.')+link('home','Back to overview','button');}
