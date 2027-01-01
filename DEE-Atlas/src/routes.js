function home(view) {
  return `<section class="feature hero"><div>
    <p class="kicker edition"><span></span>Neurology &nbsp; / &nbsp; Epilepsy atlas</p>
    <h1>Developmental and <em>epileptic</em> encephalopathies</h1>
    <p class="lead">Among 135 people with epilepsy of infancy with migrating focal seizures (EIMFS), 36 had a <i>KCNT1</i> finding. Starting with the gene instead reveals several seizure syndromes.</p>
    <div class="actions">${go('chapters','Explore DEE')}${go('kcnt1','KCNT1 epilepsy','outline')}</div>
    </div><div class="entry-groups">${cohortTable()}
    <p class="caption">The first two rows count the same 36 people. The third starts with a separate series that may include some of those people.</p>${link('kcnt1/cohorts/all','Compare study populations')}</div></section>
    <nav class="ribbon" aria-label="Quick access">
    ${[['chapters',D.lessons.length,'Topics'],['practice',String(D.cases.length).padStart(2,'0'),'Evidence cases'],['practice/labs',D.labs.length,'Calculations'],['sources',D.sources.length,'Public sources']].map(([route,n,label])=>`<a href="#${route}"><strong>${n}</strong><span>${label}</span><span aria-hidden="true">↗</span></a>`).join('')}</nav>
    ${iciss(view,'home')}${strip(link('patterns','Compare syndromes'),link('kcnt1/cohorts','Explore KCNT1 cohorts'),link('library','Download the guide'))}`;
}
function chapterIndex() {
  return `<section class="feature topic-art"><div>${titleBlock('Clinical review','Developmental and epileptic encephalopathies','The clinical features of DEE can evolve from the newborn period into adult life. Syndrome, etiology and developmental trajectory describe different aspects of the condition.')}
  <div class="actions">${go('chapter/G01','Definitions and classification')}${go('patterns','Compare syndromes','outline')}${link('iciss/early','Track a study over time')}</div></div>${neuronArt()}</section>`+
  section('Clinical features','Syndromes, causes and development')+courseList(false)+
  section('Gene focus','KCNT1-related epilepsy',link('kcnt1','Open the gene section'))+courseList(true);
}
function missing() {
  return titleBlock('Navigation','That page could not be found','Use the topic index or search to find the subject.')+go('chapters','Browse topics');
}
function pageFor(part, view, sub) {
  if(/^source-\d+$/.test(part)) {
    const s=D.sources[Number(part.slice(7))-1];
    return s?`<section class="narrow">${smallHead(crumb('sources','Sources'))}<h1 class="secondary">Source ${numbers[s.id]}</h1>${reference(s)}${link('sources','All references')}</section>`:missing();
  }
  switch(part) {
    case 'home': return home(view);
    case 'chapters': return chapterIndex();
    case 'chapter': return lessonPage(view);
    case 'patterns': return patternPage(view,sub);
    case 'kcnt1': return kPage(view, sub);
    case 'iciss': return smallHead(crumb('chapters','DEE topics'),'ICISS')+'<h1 class="secondary">One trial over time</h1>'+iciss(view,'iciss')+timeTracks();
    case 'studies': return studiesPage(view);
    case 'practice': return practice(view);
    case 'cases': return casePage(view);
    case 'labs': return labPage(view,sub);
    case 'glossary': case 'sources': return resourcesPage(part,view);
    case 'library': return libraryPage();
    case 'about': return aboutPage();
    default: return missing();
  }
}
let lastRoute = '';
function render() {
  const route = location.hash.slice(1)||'home';
  const [part,view,sub] = route.split('/');
  const [prior,before]=lastRoute.split('/');
  const keep = prior===part && (['home','iciss','studies','practice','patterns'].includes(part)||
    (['labs','kcnt1'].includes(part) && before===view));
  const active=document.activeElement;
  const toggle=keep && (active.matches('.switch a')||active.id==='compare');
  const oldTop = toggle ? active.getBoundingClientRect().top : 0;
  if(sourceDialog.open) sourceDialog.close();
  closeMenu();
  main.innerHTML=pageFor(part,view,sub);
  if(matchMedia('(max-width: 900px)').matches && $('.lessonindex')) $('.lessonindex').open=false;
  const scope = part==='chapter' ? (view?.startsWith('K')?'kcnt1':'chapters') :
    ['iciss','patterns'].includes(part)?'chapters':['labs','cases'].includes(part)?'practice':
    ['sources','about','glossary'].includes(part)||part.startsWith('source-')?'library':part;
  const index = $('.lessonindex nav');
  if (index && index.clientHeight) {
    const chosen = $('a[aria-current]', index);
    index.scrollTop = chosen.getBoundingClientRect().top - index.getBoundingClientRect().top - index.clientHeight/3;
  }
  for(const el of document.querySelectorAll('header nav a')) {
    if(el.hash==='#'+scope)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  }
  document.title=($('#main h1')?.textContent||$('#main h3')?.textContent||'Clinical reader')+' · DEE Atlas · Benjamin Lewis';
  const next = toggle && (active.id==='compare'?$('#compare'):[...main.querySelectorAll('.switch a')].find(e=>e.hash==='#'+route));
  if (next) {
    next.focus({preventScroll:true});
    window.scrollBy(0,next.getBoundingClientRect().top-oldTop);
  } else {
    window.scrollTo(0,0);
    if(lastRoute)main.focus({preventScroll:true});
  }
  if (lastRoute && part==='cases' && Number(sub)>1) {
    const finding=main.querySelectorAll('[data-finding]')[Number(sub)-1];
    if (finding) finding.scrollIntoView();
  }
  lastRoute=route;
  main.dataset.route=route;
}
history.scrollRestoration='manual';
window.addEventListener('hashchange',render);
render();
