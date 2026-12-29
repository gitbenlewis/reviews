const exam=n=>D.quizzes.filter(q=>q.module===n);
const correct=(q,answers)=>Array.isArray(answers)&&answers.length===q.correct.length&&answers.every(x=>q.correct.includes(x))&&new Set(answers).size===answers.length;
function examResult(n){
  const questions=exam(n);
  let attempted=0,right=0,missed=[];
  questions.forEach(q=>{
    const a=state.answers[q.id];
    if(!a?.length)return;
    attempted++;
    if(correct(q,a))right++;else missed.push(q.review);
  });
  return {attempted,right,total:questions.length,missed:[...new Set(missed)],score:attempted?Math.round(100*right/attempted):null};
}
const examTitle=n=>n===0?'Cumulative final':zero(n)+' · '+moduleAt(n).title;
function examHeader(n){
  const r=examResult(n);
  return box(head(examTitle(n),tag(r.attempted===r.total?'Complete':'In progress',r.attempted===r.total?'out':'sd'))+
    spread(`<div><b>${r.right} / ${r.total} correct</b><small> ${r.attempted} answered · ${r.score==null?'No score yet':r.score+'% of attempts'}</small></div>`+
      btn('Retake',()=>{if(!confirm('Clear answers and current score for this assessment?'))return;exam(n).forEach(q=>delete state.answers[q.id]);delete state.scores[n];save();render();},'btn mini'))+
    meter(r.attempted,r.total)+(r.missed.length?row('Review '+r.missed.map(k=>link('Module '+k,'course/'+k,'pill')).join('')):''),'flow');
}
function question(q,n,i){
  const key=q.id,answer=state.answers[key],graded=answer?.length>0,yes=correct(q,answer),multi=q.correct.length>1;
  const grade=()=>{
    const selected=[...$(key).querySelectorAll('input:checked')].map(x=>+x.value);
    if(!selected.length){$(key+'-note').textContent='Select an answer before checking.';return;}
    state.answers[key]=selected;
    state.scores[n]=examResult(n).score;
    save();
    $(key).innerHTML=question(q,n,i);
    $('examSummary').innerHTML=examHeader(n);
    $(key+'-note').focus({preventScroll:true});
    if($(key+'-note').getBoundingClientRect().bottom>innerHeight)$(key+'-note').scrollIntoView({block:'nearest'});
  };
  return spread(`<span class="eyebrow">Question ${i+1} · ${h(q.kind)}</span>`+tag(multi?'Select all that apply':'Choose one'))+
    `<h3>${h(q.q)}</h3><div role="group" aria-label="Answer options">${q.options.map((v,j)=>`<label class="option">
    <input type="${multi?'checkbox':'radio'}" name="${key}" value="${j}" ${answer?.includes(j)?'checked':''} ${graded?'disabled':''}>
    <span class="grow">${String.fromCharCode(65+j)}. ${h(v)}</span>${graded&&q.correct.includes(j)?tag('Key','good'):''}</label>`).join('')}</div>`+
    (!graded?btn('Check answer',grade,'btn primary'):'')+
    `<div role="status" tabindex="-1" id="${key}-note">${graded?hint(`<b>${yes?'Correct':'Review this choice'}</b> ${h(q.why)}`,yes?'good':'bad')+link('Review module '+q.review,'course/'+q.review,'inline-link small'):''}</div>`;
}
pageMap.quiz=()=>{
  const n=arg!==undefined&&/^\d+$/.test(arg)&&+arg<=15?+arg:null;
  if(n==null)return titleBlock('Practice / assessments','Check your understanding',D.quizzes.length+' graded questions with explanations. Module checks build toward the cumulative assessment.',link('Start final','quiz/0','btn primary'))+
    box([0,...modules.map(m=>m.id)].map(k=>{
      const r=examResult(k);
      return `<div class="list-item"><span class="step ${r.attempted===r.total?'done':''}">${k?zero(k):icon('star')}</span><div class="grow">${link(h(k?moduleAt(k).title:'Cumulative final assessment'),'quiz/'+k,'')}<small>${r.attempted} / ${r.total} answered</small></div>${tag(r.score==null?'Unscored':r.score+'% of attempts',r.score>=80?'good':'')}${link(icon('right'),'quiz/'+k,'btn mini')}</div>`;
    }).join(''));
  const questions=exam(n);
  return titleBlock('Assessment / '+(n?'Module '+n:'Final'),'Knowledge check','Answers save after you check each question. Select every correct option for a multiple-select item.',link('All assessments','quiz','btn'))+
    hint('Use the original fictional study and default settings unless an item specifies a different example. Live changes do not modify the answer key.','neutral')+
    `<div id="examSummary">${examHeader(n)}</div>`+
    questions.map((q,i)=>`<section class="box flow" id="${q.id}">${question(q,n,i)}</section>`).join('')+
    spread(link('Back to results','quiz','btn')+btn('See this score',()=>$('examSummary').scrollIntoView({block:'center'}),'btn')+(n?link('Review lesson','course/'+n,'btn primary'):link('Learning overview','home','btn primary')));
};
const bank=D.interview;
const interviewRoute=i=>'interview/'+bank[i][8].id;
let prepLevel='All',prepQuery='',prepPage=0;
function interviewItem(i,open=false){
  const [level,q,a,why,mistake,follow,py,r,{id,exercise}]=bank[i];
  return detail(`<span class="small muted">${String(id).padStart(3,'0')} · ${h(level)} </span>${h(q)}`,
    `<h3>Model answer</h3><p>${annotated(a)}</p><p><b>Reasoning</b> ${annotated(why)}</p>`+
    hint('<b>Common mistake</b> '+h(mistake),'src')+
    `<p><b>Follow-up</b> ${h(follow)}</p>`+
    (py?head('Compare the programming solutions')+snippet({py,R:r},'exercise_'+zero(exercise)):'')+row(link('Open this question',interviewRoute(i),'inline-link small')+
      btn('Save a note',()=>noteDialog(interviewRoute(i)),'link small')),open);
}
function interviewList(){
  const matches=bank.map((_,i)=>i).filter(i=>(prepLevel==='All'||bank[i][0]===prepLevel)&&(bank[i].slice(1,6).join(' ')+(bank[i][6]?' Python R Rust Python + Rust PyO3':'')).toLowerCase().includes(prepQuery.toLowerCase().trim()));
  const pageSize=10,total=Math.ceil(matches.length/pageSize);
  const change=i=>{prepPage=i;$('interviewList').innerHTML=interviewList();$('interviewList').scrollIntoView({block:'start'});};
  return spread(`<span class="small muted">${matches.length} items · page ${prepPage+1} of ${total||1}</span>`+
    row((prepPage?btn('Previous',()=>change(prepPage-1),'btn mini'):'')+
      (prepPage+1<total?btn('Next',()=>change(prepPage+1),'btn mini'):'')+
      (matches.length?btn('Draw a question',()=>go(interviewRoute(matches[Math.floor(Math.random()*matches.length)])),'btn mini'):'')))+
    (matches.slice(prepPage*pageSize,(prepPage+1)*pageSize).map(i=>interviewItem(i)).join('')||'<div class="empty">No matches. Broaden the search.</div>');
}
pageMap.interview=()=>{
  const i=bank.findIndex(item=>item[8].id===Number(arg));
  const refresh=()=>{prepPage=0;$('interviewList').innerHTML=interviewList();};
  const header=titleBlock('Practice / technical interview','Interview preparation','Answer aloud before opening the model answer. Name the dataset, one-row meaning, eligibility rule, edge case and independent check.',link('Interview lesson','course/15','btn'));
  if(bank[i])return header+spread(link('All questions','interview','btn')+row((i?link('Previous',interviewRoute(i-1),'btn mini'):'')+(i+1<bank.length?link('Next',interviewRoute(i+1),'btn mini'):'')))+interviewItem(i);
  return header+hint('Use only experience you can substantiate. A useful answer after completing the exercises is “I traced a synthetic trial from instrument output to survival estimates and checked a second implementation. I would still need hands-on experience with your standards governance, vendor reconciliation and submission review.”','out')+
    box(`<div class="filterbar">${combo('Level',prepLevel,['All',...new Set(bank.map(q=>q[0]))].map(k=>[k,k+' · '+bank.filter(a=>k==='All'||a[0]===k).length]),v=>{prepLevel=v;refresh();},'','interviewLevel')}
    ${input('Find a question',prepQuery,v=>{prepQuery=v;refresh();},'id="prepQuery" type="search" placeholder="Baseline, mutation, censoring…"',true,'wide')}
    ${btn('Clear',()=>{prepLevel='All';prepQuery='';prepPage=0;render();})}</div>`)+
    `<div id="interviewList" class="flow" style="scroll-margin-top:75px">${interviewList()}</div>`;
};
const cards=[
  ...glossary.map(([t,d,c,id])=>({id,topic:c,front:'Explain '+t+' in a clinical data review.',back:d})),
  // Schema 1 used zero-based card keys and one-based interview URLs.
  ...bank.map(item=>({id:'case-'+(item[8].id-1),topic:'Interview · '+item[0],front:item[1],back:item[2]}))
];
const cardStats=()=>{
  const reviewed=cards.filter(c=>state.cards[c.id]),known=reviewed.filter(c=>state.cards[c.id].streak>0);
  return {known:known.length,reviewed:reviewed.length,review:reviewed.length-known.length,due:reviewed.filter(c=>state.cards[c.id].due<=Date.now()).length};
};
let deck=[],deckIndex=0,topic='All',mode='all',reveal=false,randomized=false,cardFeedback='';
function resetDeck(shuffle=randomized) {
  reveal=false;deckIndex=0;randomized=shuffle;cardFeedback='';
  deck=cards.filter(c=>{
    if(topic!=='All'&&c.topic!==topic)return false;
    const s=state.cards[c.id];
    return mode==='all'||(mode==='due'&&s?.due<=Date.now())||(mode==='new'&&!s)||(mode==='review'&&s?.streak===0)||(mode==='known'&&s?.streak>0);
  });
  if(shuffle)for(let n=deck.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[deck[j],deck[n]]=[deck[n],deck[j]];}
}
function reviewCard(known){
  const c=deck[deckIndex],streak=known?Math.min(6,(state.cards[c.id]?.streak||0)+1):0;
  const days=[0,1,3,7,14,30,60][streak];
  state.cards[c.id]={streak,due:Date.now()+(known?days*86400000:600000)};save();
  const note=known?'Known · review in '+days+(days===1?' day.':' days.'):'Marked for review · due in ten minutes.';
  const wanted=deck[(deckIndex+1)%deck.length]?.id;
  if(mode!=='all'){resetDeck(false);deckIndex=Math.max(0,deck.findIndex(x=>x.id===wanted));}else deckIndex=(deckIndex+1)%deck.length;
  reveal=false;cardFeedback=note;render();
}
pageMap.cards=()=>{
  if(!deck.length)resetDeck();
  const s=cardStats(),c=deck[deckIndex];
  const mark=state.cards[c?.id];
  const next=delta=>{deckIndex=(deckIndex+delta+deck.length)%deck.length;reveal=false;cardFeedback='';render();};
  return titleBlock('Practice / recall','Flashcards','Review terms, variables and interview scenarios. Your rating schedules the next review.',btn('Shuffle',()=>{resetDeck(true);render();},'btn'))+
    metrics(metric('Reviewed',s.reviewed,'Of '+cards.length+' cards')+metric('Known',s.known,'Scheduled for later')+metric('Review',s.review,'Marked for practice')+metric('Due now',s.due,'Previously seen cards'))+
    box(`<div class="filterbar">${combo('Topic',topic,['All',...new Set(cards.map(c=>c.topic))],v=>{topic=v;resetDeck();render();},'wide','cardTopic')}
    ${combo('Study set',mode,{all:'All cards',new:'Unseen',due:'Due now',review:'Marked for review',known:'Known'},v=>{mode=v;resetDeck();render();},'','cardMode')}
    ${btn('Original order',()=>{resetDeck(false);render();},'btn mini')}</div>`)+
    (c?box(spread(tag(c.topic,'sd')+`<small>${deckIndex+1} / ${deck.length}${randomized?' · shuffled':''}</small>`)+
      `<h2>${h(c.front)}</h2>`+(reveal?`<p>${annotated(c.back)}</p>`:'')+
      `<p class="small muted">${mark?'Scheduled '+new Date(mark.due).toLocaleString():'New card'} ${h(cardFeedback)}</p>`+
      spread(ib('left','Previous card',()=>next(-1))+(reveal?row(btn('Mark for review',()=>reviewCard(false))+btn(icon('check')+' Mark known',()=>reviewCard(true),'btn primary')):
      btn('Reveal answer',()=>{reveal=true;render();},'btn primary'))+ib('right','Next card',()=>next(1))),'recall flow'):
      box('<p>No cards match this set right now.</p>'+btn('Show all cards',()=>{mode='all';topic='All';resetDeck(false);render();}),'flow'))+
    detail('How spaced review works','<p>Mark for review schedules another look in ten minutes and resets the streak. Consecutive known ratings extend the interval to 1, 3, 7, 14, 30 and then 60 days. Return to Due now to study scheduled cards. No reminders or network requests run in the background.</p>');
};
