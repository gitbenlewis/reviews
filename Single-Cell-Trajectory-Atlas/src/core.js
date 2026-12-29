const D=JSON.parse(document.getElementById('records').textContent);
const A=D.pancreas, M=D.marrow, L=D.clones, T=D.transport, Y=D.cycle;
const main=document.getElementById('main');
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(x,n=2)=>x==null||!Number.isFinite(x)?'—':x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const count=x=>num(x,0);
const pct=(x,n=1)=>x==null?'—':num(x*100,n)+'%';
const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=a=>a.length?sum(a)/a.length:null;
const maxIndex=a=>a.indexOf(Math.max(...a));
const H=p=>-sum(p.map(x=>x>0?x*Math.log(x):0));
const range=n=>Array.from({length:n},(_,i)=>i);
const sourceBy=id=>D.sources.find(s=>s.id===id);
const lessonBy=id=>D.lessons.find(l=>l.id===id);
const caseBy=id=>D.cases.find(c=>c.id===id);
const exampleOf=id=>D.cases.findIndex(c=>c.id===id);
const two=n=>String(n).padStart(2,'0');
const ico=(path='M4 12h16m-6-6 6 6-6 6')=>`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
const arr=ico(),leftArr=ico('M20 12H4m6-6-6 6 6 6');
const colors=['#258a92','#11775d','#d98c2f','#c95542','#456db5','#9663a8','#ca5383'];
const ends=colors.slice(3), tones=['#00685f','#ac4c26','#565da4','#37619d','#ae493e','#48715b','#735385','#9b5a2b'];
const pathColors=['#20797a','#006c5e','#9c4d1e','#b7552e','#57559a','#3367a3','#865d79'];
const cellName=i=>'Cell '+(i+1);
const dot=c=>`<span class="dot" style="--c:${c}" aria-hidden="true"></span>`;
const refHTML=ids=>`<span class="refs">${ids.map(i=>`<a href="#source-${i}" aria-label="Source ${i}. ${esc(sourceBy(i).title)}" title="${esc(sourceBy(i).title)}">${i}</a>`).join('')}</span>`;
const link=(title,to,kind='link')=>`<a href="#${esc(to)}" class="${kind}">${esc(title)} ${arr}</a>`;
const row=(body,extra='')=>`<div class="row ${extra}">${body}</div>`;
const eyebrow=txt=>`<span class="eyebrow">${txt}</span>`;
const table=(headers,rows,caption,active=-1,extra='')=>`<div class="tablebox ${extra}" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption class="sr">${esc(caption)}</caption><thead><tr>${headers.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr${active===i?' class="hi"':''}>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const detail=(label,content,opened=false)=>`<details class="readmore" ${opened?'open':''}><summary>${esc(label)}</summary>${content}</details>`;
const notice=(title,body,warm=false)=>`<div class="notice${warm?' warm':''}"><strong>${title}</strong><p>${body}</p></div>`;
const stat=items=>`<div class="statline">${items.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
const bars=(names,p,palette=ends)=>`<div class="bars">${names.map((n,j)=>`<div class="barline"><span class="label">${n}</span><span class="track"><i style="--c:${palette[j]};width:${Math.max(0,100*p[j])}%"></i></span><b>${pct(p[j],2)}</b></div>`).join('')}</div>`;
const page=(kicker,title,text='')=>`<div class="pagehead">${eyebrow(kicker)}<h1>${title}</h1>${text?`<p class="lead">${text}</p>`:''}</div>`;
const rail=(no,title,href,sub='',active=false)=>`<a class="railitem${active?' active':''}" href="#${href}" ${active?'aria-current="page"':''}><span class="number">${no}</span><span><strong>${title}</strong>${sub?`<small>${sub}</small>`:''}</span>${arr}</a>`;
const sourceLabel=(ids,text='Evidence')=>`<div class="studyinfo"><span>${text}</span> ${refHTML(ids)}</div>`;
const choose=(key,label,options,val)=>`<label class="control"><span>${label}</span><select id="${key}" data-set="${key}">${options.map((o,i)=>{let [v,n]=Array.isArray(o)?o:[i,o];return `<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(n)}</option>`}).join('')}</select></label>`;
const tabs=(key,label,options,val,small=false)=>`<div class="tabs${small?' mini':''}" role="group" aria-label="${label}">${options.map((o,i)=>{const [v,n]=Array.isArray(o)?o:[i,o];return `<button data-key="${key}" data-val="${v}" aria-pressed="${String(v)===String(val)}">${n}</button>`}).join('')}</div>`;
const check=(key,label,on)=>`<label class="check"><input type="checkbox" id="${key}" data-set="${key}" ${on?'checked':''}> ${label}</label>`;
const inputNumber=(key,label,n,total)=>`<div class="control"><label for="${key}">${label} · 1–${count(total)}</label><span class="cellpick"><button type="button" data-key="${key}" data-val="${n===0?total:n}" aria-label="Previous ${label}">−</button><input name="${key}" data-set="${key}" id="${key}" type="number" min="1" max="${total}" step="1" value="${n+1}"><button type="button" data-key="${key}" data-val="${(n+1)%total+1}" aria-label="Next ${label}">+</button></span></div>`;
let route='',params=new URLSearchParams(),plots=[];
const param=(key,choices,def)=>choices.includes(params.get(key))?params.get(key):def;
function index(key,n,def=0,one=false){
 if(!params.has(key))return def;
 const v=Number(params.get(key))-(one?1:0);
 return Number.isInteger(v)&&v>=0&&v<n?v:def;
}
const cell=()=>index('cell',A.xy.length,A.audit.roots[1],true);
const pcase=(name,i=cell())=>'case/'+name+'?cell='+(i+1);
function contextLink(name){
 if(exampleOf(name)>2)return 'case/'+name;
 let q=new URLSearchParams(params);q.set('cell',cell()+1);
 for(const k of [...q.keys()])if(!['cell','root','gene','kernel','delta','refit','axes','arrow'].includes(k))q.delete(k);
 return 'case/'+name+'?'+q.toString();
}
function setParam(key,val){
 const p=new URLSearchParams(params);
 if(val===undefined)p.delete(key);else p.set(key,val);
 const dest='#'+route+(p.size?'?'+p.toString():'');
 if(dest===location.hash)return;
 history.replaceState(null,'',dest);render(true);
}
function frame(info,content,links){
 let k=exampleOf(info.id),shared=k<3;
 let nav=shared?`<div class="casebar" role="navigation" aria-label="Track the same cell">${D.cases.slice(0,3).map((c,j)=>`<a href="#${esc(contextLink(c.id))}" ${j===k?'aria-current="page"':''}>${['Pseudotime','RNA velocity','Fate'][j]}</a>`).join('')}</div>`:'';
 let next=D.cases[(k+1)%D.cases.length];
 let labs=D.labs.filter(l=>l.example===info.id);
 return `<div class="pagehead"><div class="crumbs"><a href="#cases">Investigations</a><span> / </span><span class="number">${two(k+1)} · ${info.tag}</span><button class="link right" data-act="reset">Reset view</button></div>
 <h1>${info.name}</h1><p class="lead">${info.intro}</p>${sourceLabel(info.refs,info.study+' · '+info.scale)}</div>
 <div class="sheets">${nav}${content}
 <div class="split balanced"><section class="stack tight"><h3>Read the method</h3>${links.map(id=>rail(id,lessonBy(id).title,'lesson/'+id)).join('')}</section><section class="stack tight"><h3>Try it yourself</h3>${labs.map(l=>rail(l.id,l.title,'lab/'+l.id)).join('')}</section></div></div>
 <div class="caseend row spread">${link('All investigations','cases','outline compact')}${link('Next · '+next.name,contextLink(next.id))}</div>`;
}
function chart(kind,label,opts={},cls=''){
 const id=plots.length;plots.push({kind,label,...opts});
 return `<div class="canvasbox ${cls}"><canvas data-plot="${id}" ${opts.key?'data-select="1"':''} role="img" aria-label="${esc(label)}"></canvas><div class="plotnote" hidden></div></div>`;
}
const textRef=(txt,ids)=>`<p class="small">${txt} ${refHTML(ids)}</p>`;
const legend=(names,palette=colors)=>`<div class="legend">${names.map((s,i)=>`<span>${dot(palette[i])} ${s}</span>`).join('')}</div>`;
const ramp=(a,b)=>`<div class="legend"><span>${a}</span><span class="ramp"></span><span>${b}</span></div>`;
