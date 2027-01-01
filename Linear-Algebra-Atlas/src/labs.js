const select=(key,name,items,initial=items[0][0])=>({key,name,items,initial});
const slider=(key,name,min,max,step,initial)=>({key,name,min,max,step,initial});
const toggle=(key,name,initial=false)=>({key,name,initial,box:true});
const out=(summary,body,warning=false)=>({summary,body,warning});
const rowChoice=()=>select('sample','Follow sample',sampleIDs.map((id,i)=>[i,id]));
const modes=()=>select('mode','Feature scale',[['raw','Original units'],['triple','C × 3'],['tie','C × √8 (tie)'],['standard','Divide by sample SD']]);
const angleControl=()=>slider('angle','Rotation within the tied plane (°)',0,90,5,0);
const specs={
  1:[select('order','Metadata order',[['shuffled','Shuffled'],['aligned','Same as assay'],['reverse','Reverse'],['missing','Missing S2'],['duplicate','Duplicate S3']]),toggle('join','Match by ID',true)],
  2:[rowChoice(),select('col','Weight column',[[0,'One · (1, −1, 2)'],[1,'Two · (0, ½, 1)'],[2,'Invalid · two weights']]),toggle('center','Subtract feature means')],
  3:[slider('a','Length of a',0,4,.5,2),slider('b','Length of b',0,4,.5,2),slider('angle','Direction of b (°)',0,360,5,60)],
  4:[slider('scale','First coordinate multiplier',.5,4,.5,1),slider('shift','Offset after scaling',-4,4,1,0),toggle('constant','Set U to (2, 2, 2) after transformation')],
  5:[slider('ax','First arrow x',-4,4,.5,2),slider('ay','First arrow y',-4,4,.5,1),slider('bx','Second arrow x',-4,4,.5,0),slider('by','Second arrow y',-4,4,.5,1)],
  6:[select('order','Follow this order',[['rs','Shear then rotate'],['sr','Rotate then shear']]),slider('shear','Shear strength',-2,2,.5,1),toggle('offset','Translate both results by (−1, −2)')],
  7:[toggle('duplicate','Use condition again as batch',true),slider('t','Coefficient shift t',-3,6,.5,0)],
  8:[select('delta','Column separation δ',[[.1,'0.1'],[.001,'0.001'],[1e-7,'0.0000001'],[0,'0 · exact duplicate']],.001),slider('shift','Change response P4 by',-3,3,.05,0)],
  9:[slider('a','Variance of feature 1',.5,4,.5,2),slider('b','Variance of feature 2',.5,4,.5,2),slider('c','Covariance',-4,4,.25,1)],
  10:[select('flip','Sign convention in plot B',[['pair','Reverse PC1 and its loading'],['none','Keep both signs'],['score','Reverse PC1 score only']]),modes(),angleControl(),rowChoice()],
  11:[select('rank','Retained rank',[[0,'0 · mean only'],[1,'1 · one direction'],[2,'2 · both directions']],1),modes(),angleControl(),
    select('method','Rank-one method',[['exact','Truncated SVD'],['hand','Probe (1, 0, 1)'],['random','Seed 17 probe']])],
  12:[slider('scale','First component scale',.5,4,.5,2),toggle('permute','Swap the two components'),toggle('paired','Apply the inverse change to H',true)],
  13:[select('lambda','Ridge penalty λ',[[0,'0'],[.01,'0.01'],[.1,'0.1'],[.5,'0.5'],[1,'1'],[4,'4'],[10,'10'],[100,'100']],0)],
  14:[slider('qx','Query x',-4,4,.5,1),slider('qy','Query y',-4,4,.5,0),toggle('k1','Allow key 1',true),toggle('k2','Allow key 2',true),toggle('k3','Allow key 3',true)],
  15:[toggle('a','Add simulated (condition 1, batch 0)'),toggle('b','Add simulated (condition 0, batch 1)'),select('contrast','Requested contrast',[['condition','Condition'],['batch','Batch'],['sum','Sum of both slopes'],['diff','Condition minus batch']])],
  16:[select('fit','Mean and directions from',[['train','Training rows S1–S3'],['all','Contaminated fit S1–S4']]),slider('shift','Add to S4 feature C',-8,8,.5,0)],
  17:[select('n','Rows',[[1000,'1,000'],[10000,'10,000'],[100000,'100,000']],100000),select('p','Columns',[[100,'100'],[1000,'1,000'],[20000,'20,000']],20000),slider('density','Stored fraction (%)',0,100,.5,1),slider('v','First entry of probe',-3,3,1,1)],
  18:[select('k','Other neighbors per active node',[[1,'1'],[2,'2']],2),toggle('bridge','Add the C–D bridge',true),
    select('start','Starting probability',[['mix','¾ on C and ¼ on I'],...D.cells.map(x=>[x.id,'All on '+x.id])])],
  19:[select('rank','Keep training directions',[[0,'0 · mean baseline'],[1,'1 · PC1'],[2,'2 · PC1 and PC2']],1),select('row','Inspect a held-out observation',D.signal.filter(t=>t.split==='test').map(t=>[t.id,t.id]))],
  20:[toggle('repair','Restore IDs from the assay key'),select('axes','Reported directions',[['flip','Mirrored PC1'],['new','Replace C by the A+B direction'],['same','Original axes']]),select('contrast','Claim to test',[['cond','Condition alone'],['sum','Condition plus batch'],['batch','Batch alone']])]
};
const specDefaults=id=>Object.fromEntries(specs[id].map(c=>[c.key,c.initial]));
const engines=[null,joinLab,productLab,vectorLab,similarityLab,basisLab,compositionLab,designLab,qrLab,
  covarianceLab,pcaInvestigation,rankLab,nmfLab,ridgeLab,attentionLab,contrastLab,leakageLab,storageLab,graphLab,signalLab,auditLab];
let activeLab=0, state={};
function control(c){
  const {key,name,items,box}=c, val=state[key];
  const attrs=`id="ctrl-${key}" data-key="${key}"`;
  if(box)return `<label class="box"><input type="checkbox" ${attrs}${val?' checked':''}>${safe(name)}</label>`;
  const input=items?`<select ${attrs}>${items.map(([n,label])=>`<option value="${n}"${n===val?' selected':''}>${safe(label)}</option>`).join('')}</select>`:
    `<input type="range" ${attrs} min="${c.min}" max="${c.max}" step="${c.step}" value="${val}">`;
  return `<div class="control"><label for="ctrl-${key}">${safe(name)} ${!items?`<output id="out-${key}" for="ctrl-${key}">${val}</output>`:''}</label>${input}</div>`;
}
function labPage(id){
  activeLab=id;
  state=specDefaults(id);
  const l=D.labs[id-1];
  const extra=id===5?`<div class="row"><button class="secondary" data-preset="reflect">Reflect</button><button class="secondary" data-preset="collapse">Collapse</button></div>`:'';
  return `${crumb('All analyses','labs')}${lead(D.lessons[Math.floor((id-1)/2)].title,l.title,l.task)}${methodRefs(lessons[l.lesson-1].refs)}
    <div class="lab-layout"><div class="lab-controls">
    <fieldset><legend>Change the inputs</legend>${specs[id].map(control).join('')}${extra}</fieldset>
    <button class="secondary" data-reset-lab>Reset inputs</button>
    ${id===5?'<p class="caption">Drag either handle on the diagram or focus a slider and use the arrow keys.</p>':''}</div>
    <section class="live"><h2>Calculated results</h2><p role="status" aria-atomic="true" id="lab-status"></p><div id="lab-result"></div></section></div>
    <div class="row">${jump('lesson',l.lesson,lessons[l.lesson-1].title)}${jump('exercise',Math.ceil(id/2),'Python and R example')}</div>
    <nav class="pager" aria-label="Related analyses">${id>1?jump('lab',id-1,'← '+D.labs[id-2].title):go('labs','← All analyses')}${id<D.labs.length?jump('lab',id+1,D.labs[id].title+' →'):go('cases','Cases →')}</nav>`;
}
function updateLab(){
  for(const c of specs[activeLab]){
    const el=$('#ctrl-'+c.key);
    if(c.box)el.checked=state[c.key];
    else{
      el.value=state[c.key];
      if(!c.items)$('#out-'+c.key).value=fmt(state[c.key]);
    }
    el.disabled=(c.key==='angle'&&[10,11].includes(activeLab)&&(state.mode!=='tie'||(activeLab===11&&state.rank===1&&state.method!=='exact')))||
      (c.key==='method'&&state.rank!==1);
  }
  const r=engines[activeLab](state);
  $('#lab-status').textContent=r.summary;
  $('#lab-status').className=r.warning?'warning':'tip';
  const target=$('#lab-result');
  const open=activeLab===13?$$('details',target).map(d=>d.open):[];
  target.innerHTML=r.body;
  if(open.length)$$('details',target).forEach((d,i)=>d.open=open[i]);
}
