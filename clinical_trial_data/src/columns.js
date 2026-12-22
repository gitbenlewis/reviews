// These are the exact strings in the original CSVs, independent of edits in the live workbench.
const guideTables=D.columns.tables,guideFields=D.columns.fields,guideKeys=Object.keys(guideTables);
const fieldTables=k=>guideKeys.filter(t=>Object.hasOwn(guideTables[t].values,k));
const fieldLabel=(k,example=false)=>example&&k==='VISIT'?'Visit name':guideFields[k]?.[1]||k;
function columnShortcut(k){
  const t=fieldTables(k)[0];
  if(t)return link('See '+h(k)+' for 001','columns/'+t+'/'+k,'btn');
  const d=domains.find(x=>Object.hasOwn(x.vars,k));
  return d?link('See '+h(k)+' in '+d.id,'atlas/'+d.id):'';
}
const columnLink=(t,label='Column names')=>link(h(label),'columns/'+t,'btn mini');
const guideNote=(t,k)=>guideTables[t].notes[k]||guideFields[k][2];
function guideValue(t,k){
  const {values,dates}=guideTables[t];
  if(values[k]==='')return '<em class="muted">Blank</em>';
  return dates[k]?`<b>${dates[k]}</b><small>Stored ${h(values[k])}</small>`:h(values[k]);
}
function guideExample(t,k){
  const spec=guideTables[t];
  if(!spec||!Object.hasOwn(spec.values,k))return '';
  return `<div class="note ${groupOf(t)} guide-note">${spread(row(tag('001 · Original row',groupOf(t))+`<b>${h(k)} = ${guideValue(t,k)}</b>`)+columnLink(t,'See the full row'))}
    <p>${h(guideNote(t,k))}</p></div>`;
}
function fieldHeading(k,example=false){
  const parts=guideFields[k]?.[0];
  return `<h3>${h(fieldLabel(k,example))}</h3>`+(parts&&parts!==k?`<span class="mono muted small">${h(parts)}</span>`:'');
}
function columnMatches(query){
  const q=query.trim().toLowerCase();
  if(!q)return '';
  const matches=Object.entries(guideFields).filter(([k,[parts,label]])=>
    (k+' '+parts+' '+label).toLowerCase().includes(q)).sort(([a],[b])=>Number(b.toLowerCase()===q)-Number(a.toLowerCase()===q));
  if(!matches.length)return hint('No matching column. Try a fragment such as DTC, planned or neutrophil.');
  return `<p class="small muted">${matches.length} matching column${matches.length===1?'':'s'}. Select a table to see that field in context.</p>`+
    matches.map(([k,[parts,label]])=>{
      const tables=fieldTables(k);
      const destinations=tables.length?tables.map(t=>link(h(t)+' · '+h(guideTables[t].dates[k]||guideTables[t].values[k]||'Blank'),'columns/'+t+'/'+k,'pill mono')).join(''):
        domains.filter(d=>Object.hasOwn(d.vars,k)).map(d=>link(h(d.id)+' · independent example','atlas/'+d.id,'pill')).join('');
      return `<div class="lookup-result"><div><b class="mono">${h(k)}</b> ${h(label)}</div>${row(destinations,'tools')}</div>`;
    }).join('');
}
function exampleStrip(t,full=false){
  const rec=guideTables[t],keys=full?Object.keys(rec.values):[rec.layer==='raw'?'ID':'USUBJID',...rec.featured];
  return table(keys.map(k=>link(k,'columns/'+t+'/'+k,'link mono')),[keys.map(k=>guideValue(t,k))],'guide-row');
}
function columnTable(t,focus){
  const rec=guideTables[t];
  return `<div class="scroll" tabindex="0"><table id="columnTable" class="column-table"><thead><tr>
    <th scope="col">Column</th><th scope="col">Plain meaning</th><th scope="col">Value for 001</th><th scope="col">How to read this record</th>
    </tr></thead><tbody>${Object.keys(rec.values).map(k=>`<tr data-field="${k}" ${focus===k?'class="focused-field"':''}>
    <th scope="row">${variableBtn(t,k)}${guideFields[k][0]===k?'':`<small>${h(guideFields[k][0])}</small>`}</th>
    <td>${h(fieldLabel(k))}</td><td class="example-value">${guideValue(t,k)}</td><td>${h(guideNote(t,k))}</td></tr>`).join('')}</tbody></table></div>`;
}
pageMap.columns=()=>{
  const t=Object.hasOwn(guideTables,arg)?arg:'EX',rec=guideTables[t],keys=Object.keys(rec.values);
  const focus=keys.includes(sub)?sub:null,n=guideKeys.indexOf(t);
  const active=focus?hint(spread(row(`<b>${h(focus)} · ${h(fieldLabel(focus))}</b>`+tag(guideFields[focus][0],groupOf(t)))+
    link('Clear selection','columns/'+t,'btn mini'))+`<p>${guideValue(t,focus)} · ${h(guideNote(t,focus))}</p>`,groupOf(t)):'';
  return titleBlock('Data reference / '+D.columns.person,'Column names',
    'Follow one fictional participant through all '+guideKeys.length+' trial tables. The examples use the original study settings, even after you edit the study.',
    btn(icon('download')+' Field guide PDF',cheatFile)+btn('Timeline for 001',()=>setPerson(D.columns.person)))+
    box(`<div class="filterbar guide-controls">${combo('Example table',t,guideKeys.map(k=>[k,k+' · '+guideTables[k].name]),v=>go('columns/'+v),'wide','guideTable')}
      ${input('Find a column across tables','',v=>$('columnResults').innerHTML=columnMatches(v),'id="columnSearch" type="search" placeholder="EXSTDTC, ACTARM, dose, baseline…"',true,'wide')}
      ${row(btn('Previous',()=>go('columns/'+guideKeys[(n+guideKeys.length-1)%guideKeys.length]),'btn mini')+btn('Next',()=>go('columns/'+guideKeys[(n+1)%guideKeys.length]),'btn mini'),'tools')}</div>
      <div id="columnResults" aria-live="polite"></div>`,'tight')+
    box(head(tag(layerLabel[groupOf(t)],groupOf(t))+' '+h(t)+' · '+h(rec.name),tag('PDF p. '+(n+5)))+
      `<p>${h(rec.story)}</p>`+spread(`<span class="caption">Example row / Select a header to decode it</span>`+
      toggle('Show all '+keys.length+' columns',false,v=>$('guideStrip').innerHTML=exampleStrip(t,v)))+
      `<div id="guideStrip">${exampleStrip(t)}</div>`+active+
      spread(row('<span class="small muted">Related rows</span>'+rec.related.map(k=>link(k,'columns/'+k,'pill mono')).join(''),'tools')+
      row(btn('Open '+t+' for 001',()=>jumpTable(t,D.columns.person),'btn mini')+
        btn(icon('download')+' Row CSV',()=>exportCSV(t+'_001',[rec.values]),'btn mini'))),'flow')+
    box(head('Every column in this row',tag(keys.length+' fields'))+
      `<p class="small muted">Dots separate the parts of a name. Blank means the CSV cell is empty. ${Object.keys(rec.dates).length?'Stored dates count days since 1960-01-01. ':''}Select a field to see more examples.</p>`+
      columnTable(t,focus)+detail('How to read the abbreviations',
        '<p><b>U · SUBJ · ID</b> means unique subject identifier. <b>ACT · ARM</b> is the arm the person actually followed. <b>EX · TRT</b> names the treatment in a particular exposure record.</p>'+
        '<p><b>EX · ST · DTC</b> means exposure, start and date/time stored as text. <b>EX · ST · DY</b> gives the relative day instead. In <b>LB · ST · RES · N</b>, ST means standardized and N indicates a numeric result.</p>'+
        '<p><b>CD</b> often means code, <b>SEQ</b> means sequence number and <b>FL</b> means flag. Read the pieces in their dataset context. Some source and analysis names were chosen for this study.</p>')+
      refs(rec.layer==='sdtm'?domainBy(t).refs:rec.layer==='adam'?['cAD']:[]),'flow');
};
