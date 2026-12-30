// One row per documented profile, dimension and source. A multi-term entry
// contributes once to that cell. Clinical links count registrations separately.
const coverageUnits={profiles:'Technology profiles',reports:'Feature reports',trials:'Linked trial IDs',studies:'Linked study profiles'};
const coverageLabels={setting:'Indication group',stage:'Evidence stage',year:'Source year'};
const techTabs=page=>tabs(page,[['technology','Browse profiles'],['coverage','Coverage table'],['dimensions','16 dimensions'],['compare','Compare two'],['lineage','Related versions'],['lab/4','Five multi-target designs']]);
function coverageIndex(){return A.variants.flatMap(v=>unique(v.features.map(f=>`${f.axis}|${f.ref}`)).map(key=>{
  const [id,ref]=key.split('|'),s=srcMap.get(ref),c=A.contexts[v.id];
  return {axis:Number(id),profile:v.id,report:s.report,ref,year:s.year,setting:c.setting,stage:v.stage};
}));}
function coverage(q){
  return head('Technology map','Evidence by design feature','Each row describes one feature of a design. Choose a counting unit, then open a number to see exactly what it counts.')+techTabs('coverage')+
    `<p class="small long">Count profiles to explore design variation. Switch to reports to count distinct documents for those features, or to trial IDs for linked ClinicalTrials.gov registrations. Study profiles include published cohorts and case series. One profile may have several sources and several trials may share one product.</p>`+
    filters(field('unit','Count',Object.entries(coverageUnits),q.unit||'profiles')+
      field('by','Columns',Object.entries(coverageLabels),q.by||'setting')+
      field('setting','Indication group',alpha(coverageRows.map(r=>r.setting)),q.setting,'All groups')+
      field('stage','Evidence stage',alpha(coverageRows.map(r=>r.stage)),q.stage,'All stages')+
      field('year','Source year',alpha(coverageRows.map(r=>r.year)).reverse(),q.year,'All years'));
}
function counted(rows){
  const profiles=unique(rows.map(r=>r.profile));
  return {profiles,reports:unique(rows.map(r=>r.report)),trials:unique(profiles.flatMap(id=>A.contexts[id].trials)),studies:unique(profiles.flatMap(id=>variantStudies.get(id)))};
}
function coverageRowsFor(q){
  return coverageRows.filter(r=>(!q.setting||q.setting===r.setting)&&(!q.stage||q.stage===r.stage)&&(!q.year||q.year===r.year));
}
function showCoverage(button){
  const {q}=state(),axis=Number(button.dataset.axis),by=button.dataset.by,value=button.dataset.group;
  const rows=coverageRowsFor(q).filter(r=>(!axis||r.axis===axis)&&(!value||r[by]===value));
  const ids=counted(rows),unit=button.dataset.unit;
  let details=[];
  if(unit==='profiles')details=ids.profiles.map(id=>['variant/'+id,variants.get(id).name]);
  if(unit==='studies')details=ids.studies.map(id=>['study/'+id,studies.get(id).name]);
  if(unit==='trials')details=ids.trials.sort().map(id=>[registryRows.some(r=>r.id===id)?'registry?q='+id:'https://clinicaltrials.gov/study/'+id,id]);
  if(unit==='reports')details=ids.reports.map(id=>['audit?q='+id,srcMap.get(rows.find(r=>r.report===id).ref).title]);
  openDialog(`<div class="kicker">${esc(value||'All displayed columns')} · ${esc(coverageUnits[unit])}</div>
    <h2 id="modalHeading">${esc(axis?A.axes[axis-1].title:'All dimensions')}</h2>
    <p>${ids.profiles.length} profiles · ${ids.reports.length} feature reports · ${ids.trials.length} linked trial IDs · ${ids.studies.length} study profiles</p>
    <p class="small">A link to a trial or study does not establish that it measured this specific property.</p>
    <ol class="coverageList">${details.map(([p,t])=>`<li>${p.startsWith('https:')?external(p,t):link(p,t)}</li>`).join('')}</ol>`);
}
function coverageTable(q){
  const unit=Object.hasOwn(coverageUnits,q.unit)?q.unit:'profiles',by=Object.hasOwn(coverageLabels,q.by)?q.by:'setting';
  const rows=coverageRowsFor(q);
  if(!rows.length)return noHits('coverage');
  const all=counted(rows),columns=alpha(rows.map(r=>r[by]));
  if(by==='year')columns.reverse();
  const rollup=(name,id,subset)=>{
    const values=columns.map(c=>subset.filter(r=>r[by]===c));
    const total=counted(subset)[unit].length;
    const cell=(n,group)=>n?`<button type="button" class="mapCell shade${Math.min(4,Math.ceil(n*4/total))}" data-unit="${unit}" data-by="${by}" data-axis="${id}" data-group="${esc(group)}" aria-label="${esc(name+' · '+(group||'all columns')+' · '+n+' '+coverageUnits[unit])}">${n}</button>`:'<span class="unfilled" aria-label="No records linked in this edition">0</span>';
    return [id?link('dimension/'+id,name):esc(name),cell(total,''),...values.map((arr,i)=>cell(counted(arr)[unit].length,columns[i]))];
  };
  const matrix=[rollup('All dimensions',0,rows),...A.axes.map(a=>rollup(a.title,a.id,rows.filter(r=>r.axis===a.id)))];
  const byAxis=A.axes.map(a=>[a,unique(rows.filter(r=>r.axis===a.id).map(r=>r.profile))]);
  const coverage=byAxis.map(([a,vs])=>[link('dimension/'+a.id,a.title),`${vs.length} / ${all.profiles.length}`,count(all.profiles.length-vs.length),percent(vs.length,all.profiles.length)]);
  return stats(Object.keys(coverageUnits).map(k=>[count(all[k].length),coverageUnits[k]]))+
    `<p class="small long">The total removes duplicates across columns. A darker cell represents a larger share of that row. Zero means no link in this view. Source year is the year of the cited record, which may follow the trial by years.</p>`+
    table(coverageUnits[unit]+' by '+coverageLabels[by].toLowerCase(),['Dimension','Unique total',...columns.map(esc)],matrix,true,'coverage')+
    `<p class="small">Scroll sideways to read more columns. Counts overlap across rows. Conditions refer to the technology profile, including model systems. A trial link is based on the version’s recorded identifiers or a specifically linked study. Links are incomplete and do not establish an outcome. Zero linked IDs may reflect a different registry.</p>
    <details class="long"><summary>Feature coverage and missing entries</summary><p>These counts use profiles even when the table above counts reports or trials. A missing entry can mean an unexamined, undisclosed or inapplicable field. Setting a year limits the citations available to describe each feature.</p>
    ${table('Profiles with an extracted feature in this selection',['Dimension','Reported / profiles','Without entry','Coverage'],coverage,true)}</details>`;
}
function versionsFor(id){
  const related=A.versionLinks.filter(x=>x.first===id||x.second===id);
  if(!related.length)return '';
  return `<div class="panel"><div class="kicker">Related versions</div>${related.map(x=>{
    const other=x.first===id?x.second:x.first;
    return `<section class="listed">${link('variant/'+other,variants.get(other).name)}<p class="small">${esc(x.interpretation)}</p>${link('compare?left='+x.first+'&right='+x.second,'Compare →')}</section>`;
  }).join('')}</div>`;
}
function lineage(){
  const groups=join=>{
    const representative=new Map(A.variants.map(v=>[v.id,v.id]));
    for(const r of A.versionLinks.filter(r=>join.includes(r.scope))){
      const a=representative.get(r.first),b=representative.get(r.second);
      for(const [key,val] of representative)if(val===b)representative.set(key,a);
    }
    return new Set(representative.values()).size;
  };
  const titles={distinct:'Documented differences',course:'Different courses or settings',possible:'Possible shared versions'};
  return head('Technology map','Related versions','One trial can contain several designs. One named therapy can also appear in several settings. These links illustrate how counting rules change the answer.')+techTabs('lineage')+
   stats([[groups([]),'All profiles'],[groups(['course']),'Group linked courses'],[groups(['course','possible']),'Also group uncertain matches']])+
   `<p>These are sensitivity checks on the links listed below. They show how counts change under alternate grouping assumptions. They are not estimates of unique receptors. Grouping does not combine clinical results or alter the profiles.</p>`+
   Object.entries(titles).map(([k,n])=>`<section class="section"><h2>${n}</h2><div class="halves">${A.versionLinks.filter(r=>r.scope===k).map(r=>`<article class="card"><span class="kicker">${esc(r.relationship)}</span><h3>${link('variant/'+r.first,variants.get(r.first).name,'itemTitle')} · ${link('variant/'+r.second,variants.get(r.second).name,'itemTitle')}</h3><p>${esc(r.interpretation)}</p>${refs(r.refs.split(' | '))}${link('compare?left='+r.first+'&right='+r.second,'Compare versions →')}</article>`).join('')}</div></section>`).join('');
}
