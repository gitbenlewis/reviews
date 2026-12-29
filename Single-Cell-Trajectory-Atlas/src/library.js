function pathway(p){
 let lessons=D.lessons.filter(l=>l.id[0]===p.id);
 return `<section class="stack"><div class="box stack tight"><div class="tag">Path ${two(D.paths.indexOf(p)+1)} · ${lessons.length} lessons</div><h2>${p.name}</h2><p>${p.intro}</p></div>
 <div class="rail">${lessons.map(l=>rail(l.id,l.title,'lesson/'+l.id)).join('')}</div></section>`;
}
function lessons(){
 let id=param('path',D.paths.map(p=>p.id),'F'), chosen=D.paths.find(p=>p.id===id);
 return page('Learning paths','From a snapshot to a prediction','Read in order or choose a question. Each lesson links an assumption to an investigation and the underlying evidence.')+
 `<div class="learn"><aside class="rail">${D.paths.map((p,i)=>rail(two(i+1),p.name,'lessons?path='+p.id,'',id===p.id)).join('')}</aside>${pathway(chosen)}</div>`;
}
function lesson(id){
 const l=lessonBy(id);
 if(!l)return lessons();
 const path=D.paths.find(p=>p.id===id[0]),idx=D.lessons.indexOf(l),ex=caseBy(l.example),group=D.lessons.filter(x=>x.id[0]===id[0]),practice=D.labs.find(r=>r.lesson===l.id)||D.labs.find(r=>r.example===l.example);
 return `<div class="pagehead"><div class="crumbs"><a href="#lessons?path=${path.id}">${path.name}</a><span>/</span><span class="number">Lesson ${id}</span></div><h1>${l.title}</h1></div>
 <div class="learn"><aside class="rail"><span class="sr">Related lessons</span>${group.map(g=>rail(g.id,g.title,'lesson/'+g.id,'',id===g.id)).join('')}</aside>
 <article class="article"><div class="prose"><p>${l.idea}</p><p>${l.detail}</p></div>
 ${notice('Try it on the data',l.task)}
 <div class="box"><div class="split balanced"><div class="art">${specimen(ex.id)}</div><div class="stack tight"><span class="tag">${ex.study}</span><h3>${ex.name}</h3>${link('Open investigation','case/'+ex.id)}</div></div></div>
 ${practice?rail(practice.id,practice.title,'lab/'+practice.id,'Related exercise'):''}
 <div class="stack tight"><h3>Sources</h3>${l.refs.map(s=>rail(two(s),sourceBy(s).title,'source-'+s,sourceBy(s).note)).join('')}</div>
 <div class="row spread">${idx?`<a class="link" href="#lesson/${D.lessons[idx-1].id}">${leftArr} Previous lesson</a>`:''}${idx+1<D.lessons.length?link('Continue · '+D.lessons[idx+1].id,'lesson/'+D.lessons[idx+1].id,'go compact'):link('Try the exercises','labs','go compact')}</div></article></div>`;
}
const inputs=[
 ['all','Show all inputs','Select the richest evidence you have. This chooser never uploads files.'],
 ['picture','A plot or cluster names only','A screenshot can support visual critique. Quantitative ordering needs measurements, a graph or a fitted result with documented keys and units.'],
 ['expression','A cell-by-gene expression matrix','Expression can support relative ordering under an orientation assumption. Conventional splicing-based velocity requires additional layers.'],
 ['counts','A count assay plus lineage times','Verify library sizes, cell alignment, lineage weights and replication before fitting gene trends.'],
 ['conditions','Multiple conditions and a trajectory','Retain sample identity and replication. Compare topology and progression before declaring a change in expression.'],
 ['layers','Spliced and unspliced layers','Confirm matching keys, assay chemistry and kinetic coverage. A sparse gene may have little directional support.'],
 ['reads','Aligned reads and annotations','Check that the reference and read assignment can support separate RNA layers.'],
 ['time','Expression at known collection times','Align conditions. Reserve the evaluation time before choosing features and fitting maps.'],
 ['clones','Expression with clone labels','Reserve whole clones for evaluation and define the target horizon.'],
 ['phase','An imaging phase reference','Use a circular metric and a held-out cell line to check phase prediction.'],
 ['pulse','Labeled RNA and pulse timing','Verify which RNA species and time intervals were measured.']
];
const useModes=['All questions','Order','Topology','Genes','Velocity','Fates','Potential','Transport'];
function toolsPage(){
 let idx=param('input',inputs.map(a=>a[0]),'all'), question=index('goal',useModes.length), desc=inputs.find(i=>i[0]===idx)[2];
 let tools=D.tools.filter(t=>(idx==='all'||idx===t.input||(['layers','time','clones','phase','conditions','counts','pulse'].includes(idx)&&t.input==='expression'))&&(!question||t.goal===useModes[question]));
 return page('Method chooser','What can your data support?','Choose an input and a question. Open the linked lesson for the assumptions and the numbered source for the software or paper.')+
 `<div class="stack"><div class="controls toolbar">${choose('input','Available measurements',inputs,idx)}${choose('goal','Question',useModes,question)}<button class="link" data-act="reset">Clear filters</button></div>
 ${notice(tools.length+' matching method'+(tools.length===1?'':'s'),desc,!tools.length)}</div>
 ${!tools.length?`<div class="box stack" style="margin-top:24px"><h3>What is missing?</h3><p>${question===4?'For splicing-based velocity, find matched precursor and spliced counts. A pulse-labeling analysis needs its own time and species information.':'No method in this collection matches both selections directly. Check the required inputs and the question you want to answer.'}</p>${link('Review the evidence types','lesson/F01')}</div>`:''}
 <div class="toolgrid">${tools.map(t=>`<article class="toolcard"><div class="row spread"><span class="tag">${t.goal}</span>${refHTML([t.link])}</div><h3>${t.name}</h3><strong>${t.output}</strong><p class="small">${t.tip}</p><code>${t.method}</code>${link('Read lesson '+t.lesson,'lesson/'+t.lesson)}</article>`).join('')}</div>
 <div class="caseend">${notice('Reading the methods','The atlas ran Scanpy, scVelo, CellRank, Palantir, Slingshot and tradeSeq. The other entries are reading routes. The local transport, clone and circular prediction examples are separate calculations.')}</div>`;
}
function labs(){
 return page('Practice','Sixteen exercises','Try each question before revealing the answer. The calculations are also available in the Python, R, Rust and Python + Rust download.')+`<div class="split balanced">${[0,8].map(start=>`<div class="rail">${D.labs.slice(start,start+8).map(l=>rail(l.id,l.title,'lab/'+l.id,caseBy(l.example).tag)).join('')}</div>`).join('')}</div><div class="caseend">${notice('Final challenge','Evaluate the claim “This cell will become a Beta cell.” Name the observation, the chosen root, the evidence of local change, the endpoints and the probability under two assumptions. Then say what would count as an observed outcome.')}${link('Examine the evidence','case/fates')}</div>`;
}
function lab(id){
 const item=D.labs.find(l=>l.id===id);if(!item)return labs();
 const j=D.labs.indexOf(item),choice=index('answer',item.choices.length,-1),revealed=choice>=0;
 const exercise=caseBy(item.example),example=item.id==='E07'?'case/fates?cell=1':'case/'+item.example;
 return `<div class="pagehead"><div class="crumbs"><a href="#labs">Exercises</a><span>/</span><span class="number">${id} · ${j+1} of ${D.labs.length}</span></div><h1>${item.title}</h1></div>
 <div class="split"><section class="box stack"><p class="lead">${item.prompt}</p>
 <div class="choices">${item.choices.map((text,i)=>`<button data-key="answer" data-val="${i}" aria-pressed="${choice===i}" class="choice ${revealed&&i===item.correct?'rightanswer':choice===i?'wrong':''}"><b class="number">${String.fromCharCode(65+i)}</b><span>${text}</span></button>`).join('')}</div>
 ${revealed?`<div role="status">${notice(choice===item.correct?'Correct':'The answer is '+String.fromCharCode(65+item.correct),item.answer,choice!==item.correct)}</div>`:detail('Show a hint',item.hint)}
 <div class="row spread">${revealed?'<button class="link" data-act="reset">Try again</button>':'<button class="link" data-act="reveal">Reveal answer</button>'}${j<15?link('Next exercise','lab/'+D.labs[j+1].id,'go compact'):link('Back to practice','labs','go compact')}</div></section>
 <aside class="stack"><div class="box stack"><span class="tag">Explore the evidence</span><h3>${exercise.name}</h3>${link('Go to the investigation',example)}${refHTML(exercise.refs)}</div>
 ${rail(item.lesson,lessonBy(item.lesson).title,'lesson/'+item.lesson)}${link('Download exercises','downloads')}</aside></div>
 ${detail('Check the related example',`<p>The companion program checks the exported study tables or opens a discussion prompt. A small illustration in the question can use different values.</p><example-code exercise="${item.id}"><button data-download="2" class="go compact">Download programs and inputs</button></example-code>`,revealed)}`;
}
const glossary=[
 ['Pseudotime','An inferred relative position along a path under a chosen orientation.'],
 ['Phase portrait','A plot pairing two RNA abundances for each sampled cell.'],
 ['Velocity','Modeled local change in RNA abundance.'],
 ['Moment','A summary such as a local mean computed using neighboring measurements.'],
 ['Kernel','A rule that assigns a probability distribution over the next state.'],
 ['Macrostate','A group defined by slowly changing dynamics, with possibly fractional membership.'],
 ['Absorption','First arrival at a specified stopping set in a transition process.'],
 ['Entropy','A measure of how spread out probabilities are over the available outcomes.'],
 ['Coupling','A nonnegative table that links mass in a source population to destinations.'],
 ['Clone','Cells sharing a heritable label and a common ancestral relationship.'],
 ['DPT','Diffusion pseudotime, based on a rooted diffusion distance.'],
 ['EP','Endocrine progenitor. Ngn3-low and Ngn3-high denote annotated progenitor groups.']
];
function sources(id){
 let chosen=sourceBy(id),kind=param('type',['Study','Review','Data','Guide','Code'],'All');
 let pool=chosen?D.sources.filter(s=>s.id!==id):D.sources.filter(s=>kind==='All'||s.kind===kind);
 const record=(s,focus=false)=>`<article class="source ${focus?'focused':''}"><span class="number">${two(s.id)}</span><div><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${s.title} ↗</a><p class="small">${s.note}</p></div><span class="tag">${s.kind}</span></article>`;
 return page('Source register','Studies and methods','Open the original papers, software guides and data records when connected. The evidence tables and reading notes are available offline.')+
 (chosen?`<div class="stack tight">${record(chosen,true)}<div class="actions"><button class="link" data-act="back">${leftArr} Return</button>${link('All sources','sources')}</div></div>`:'')+
 `<div class="caseend">${detail('Glossary',`<div class="gloss">${glossary.map(([word,d])=>`<p><b>${word}</b><br>${d}</p>`).join('')}</div>`)}
 ${chosen?'<h2 class="sub">Other references</h2>':tabs('type','Source type',['All','Study','Review','Data','Guide','Code'].map(s=>[s,s]),kind)}
 ${pool.map(s=>record(s)).join('')}</div>`;
}
function downloads(){
 const descriptions=['Read the seven paths, inspect results, check formulas and work through the answer key in a printable edition.','Explore the numeric tables, model summaries, data dictionary and linked source register. Raw study files remain with their providers.','Reproduce the arithmetic with short scripts and compact data in Python, R, Rust and Python + Rust. Includes the exercises and answer explanations.'];
 return page('Offline edition','Guide, data and exercises','All three downloads are embedded in this page. Save the reader once to use the maps, lessons and exercises without an internet connection.')+
 `<div class="qgrid">${D.downloads.map((d,i)=>`<article class="toolcard"><div class="tag">${i?'ZIP':'PDF'} · ${num(d.size/1024/1024,2)} MB</div><h3>${d.name}</h3><p class="small">${descriptions[i]}</p><div class="filenames">${d.file}</div><button class="go compact" data-download="${i}">Download ${i?'ZIP':'PDF'} ${ico('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}</button></article>`).join('')}</div>
 <div class="caseend stack"><h2>Reproduce the analysis</h2><p>The public chapter contains the input manifest, package versions, analysis scripts, checks and a validation report. The atlas itself runs in your browser. Only the original source links need a network connection.</p>
 <div class="actions"><button data-act="reader" class="outline compact">Save offline HTML ${ico('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}</button><a class="link" href="https://github.com/gitbenlewis/reviews/tree/main/Single-Cell-Trajectory-Atlas" rel="noopener" target="_blank">Analysis files ↗</a>${link('Source register','sources')}</div></div>`;
}
