/* Pure clinical computations shared by the HTML file, CSV builder and tests. */
const Study = (() => {
  const DAY=86400000, EPOCH=Date.UTC(1960,0,1);
  const defaults = Object.freeze({
    cutoff:'2026-06-30', baseline:'latest', tie:'early', window:3, aeDays:30,
    partial:'possible', worsening:true, transplant:'follow', therapy:'follow',
    gap:'keep', censor:'standard', failure:'origin', response:'broad',
    population:'ITT', marker:'all', endpoint:'OS'
  });
  const endpoints = {OS:'Overall survival',EFS:'Event-free survival',RFS:'Relapse-free survival',DOR:'Duration of response'};
  const iso = n => Number.isFinite(n) ? new Date(EPOCH+n*DAY).toISOString().slice(0,10) : null;
  function day(v) {
    if (typeof v==='number') return Number.isFinite(v)?v:null;
    if (!v || !/^\d{4}-\d\d-\d\d($|T)/.test(v)) return null;
    const d=v.slice(0,10), n=(Date.parse(d+'T00:00:00Z')-EPOCH)/DAY;
    return iso(n)===d?n:null;
  }
  const diff = (a,b) => day(a)==null || day(b)==null ? null : day(a)-day(b);
  const studyDay = (a,b) => { const d=diff(a,b); return d==null?null:d+(d>=0?1:0); };
  const range = v => {
    const d=day(v);
    if (d!=null) return [d,d];
    if (/^\d{4}-\d\d$/.test(v) && day(v+'-01')!=null) {
      const [y,m]=v.split('-').map(Number);
      return [day(v+'-01'),(Date.UTC(y,m,0)-EPOCH)/DAY];
    }
    if (/^\d{4}$/.test(v)) return [day(v+'-01-01'),day(v+'-12-31')];
    return [null,null];
  };
  const rounded = n => Number(n.toFixed(6));
  const unique = a => [...new Set(a.filter(x=>x!=null))];
  const byId = rows => {
    const m=new Map();
    rows.forEach(r=>{if (!m.has(r.USUBJID)) m.set(r.USUBJID,[]); m.get(r.USUBJID).push(r);});
    return m;
  };
  function windowFor(ady,width) {
    if (ady==null || ady<1) return null;
    const candidates=[8,15,29,57,85].filter(x=>Math.abs(ady-x)<=width);
    return candidates.sort((a,b)=>Math.abs(ady-a)-Math.abs(ady-b)||a-b)[0]??null;
  }
  function changes(value,base) {
    const chg=value==null || base==null ? null : value-base;
    return [chg,chg==null||base===0?null:100*chg/base];
  }
  function grade(code,value) {
    if (value==null) return null;
    // Illustrative severity bands for low counts in 10^9/L, deliberately separate from CTCAE.
    const limits={NEUT:[0.5,1,1.5,2],PLAT:[25,50,75,150]}[code];
    return limits ? limits.filter(x=>value<x).length : null;
  }
  function assessAE(r,a,all,p) {
    const [lo,hi]=range(r.AESTDTC), start=a.TRTSDT;
    const limit=start==null?null:Math.min(a.TRTEDT+Number(p.aeDays),a.DTHDT??Infinity);
    const end=range(r.AEENDTC)[1];
    const upper=end==null?hi:Math.min(hi??end,end);
    const prior=all.filter(x=>x!==r && r.AEGRPID && x.AEGRPID===r.AEGRPID &&
      day(x.AESTDTC)!=null && day(x.AESTDTC)<start && x.AETOXGR!=null && x.AETOXGR!=='');
    const change=prior.length>0;
    const rises=change && r.AETOXGR!=null && r.AETOXGR!=='' && +r.AETOXGR>Math.max(...prior.map(x=>+x.AETOXGR));
    const uncertain=lo!=null && lo!==hi;
    const overlap=lo!=null && start!=null && upper>=start && lo<=limit && lo<=upper;
    const flag=overlap && (!uncertain || p.partial==='possible') && (!change || (p.worsening && rises));
    const date=uncertain ? (flag?Math.max(lo,start):null):lo;
    let reason=start==null?'No positive dose':lo==null?'Unknown onset, review required':
      !overlap?'Outside the inclusive risk window':uncertain&&p.partial!=='possible'?'Incomplete onset excluded by sensitivity rule':
      change?(!p.worsening?'Linked worsening excluded':rises?'Higher grade than the linked pre-dose episode':'No increase from linked pre-dose episode'):
      uncertain?'Possible overlap, earliest compatible on-treatment onset':'New onset in the inclusive risk window';
    return {date,flag,prior,reason,limit,lo,hi:hi==null?null:upper,uncertain};
  }
  const eligible = (a,p) => (p.population==='ITT'? a.ITTFL==='Y' : a.SAFFL==='Y') &&
    (p.marker==='all'||a.FLT3===p.marker);
  const arm = (r,p) => p.population==='ITT'?r.TRT01P:r.TRT01A;
  function derive(raw,mapped,settings={}) {
    const p={...defaults,...settings}, cutoff=day(p.cutoff), sdtm=mapped.sdtm;
    const adam={ADSL:[],ADAE:[],ADLB:[],ADVS:[],ADRS:[],ADEX:[],ADCM:[],ADTTE:[]};
    const meta=new WeakMap(), groups={}, patients={}, excluded=[];
    for (const [name,rows] of Object.entries(raw)) {
      rows.forEach((r,i)=>meta.set(r,{name,i,parents:[],detail:'Original fictional input • '+r.ROWID}));
    }
    for (const [name,rows] of Object.entries(sdtm)) {
      groups[name]=byId(rows);
      rows.forEach((r,i)=>{
        const parents=unique((mapped.links[name]?.[i]||[]).map(([t,k])=>raw[t]?.[k]));
        meta.set(r,{name,i,parents,detail:'Mapped into '+name+' from '+parents.length+' source record'+(parents.length===1?'':'s')+'.'});
      });
    }
    function put(name,r,parents,detail,why={}) {
      meta.set(r,{name,i:adam[name].length,parents:unique(parents),detail,why});
      adam[name].push(r);
      return r;
    }
    for (const dm of sdtm.DM) {
      const id=dm.USUBJID, keys={STUDYID:dm.STUDYID,USUBJID:id};
      const s=Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g.get(id)||[]]));
      const rand=s.DS.find(r=>r.DSDECOD==='RANDOMIZED'), origin=day(rand?.DSSTDTC);
      const ex=s.EX.filter(r=>r.EXDOSE>0 && day(r.EXSTDTC)!=null).sort((x,y)=>day(x.EXSTDTC)-day(y.EXSTDTC));
      const first=ex[0], last=ex.slice().sort((x,y)=>day(y.EXENDTC||y.EXSTDTC)-day(x.EXENDTC||x.EXSTDTC))[0];
      const start=day(first?.EXSTDTC), stop=day(last?.EXENDTC||last?.EXSTDTC);
      const assay=g=>s.GF.filter(r=>r.GFSYM===g && day(r.GFDTC)!=null && day(r.GFDTC)<=origin).sort((x,y)=>day(y.GFDTC)-day(x.GFDTC)||y.GFSEQ-x.GFSEQ)[0];
      const fl=assay('FLT3'),np=assay('NPM1'),risk=s.SC?.find(r=>r.SCTESTCD==='CYTORISK');
      const marker=r=>['POSITIVE','NEGATIVE'].includes(r?.GFSTRESC)?r.GFSTRESC:'UNKNOWN';
      const a=put('ADSL',{...keys,AGE:dm.AGE,SEX:dm.SEX,RANDDT:origin,TRT01P:dm.ARM,TRT01A:first?.EXTRT??null,
        TRTSDT:start,TRTEDT:stop,ITTFL:origin==null?'N':'Y',SAFFL:first?'Y':'N',DTHDT:day(dm.DTHDTC),
        FLT3:marker(fl),NPM1:marker(np),CYTORISK:risk?.SCSTRESC??null},[dm,rand,first,last,fl,np,risk,...ex,...s.EC.filter(r=>r.ECOCCUR==='N')],
        'One row per enrolled subject. Align by STUDYID and USUBJID. '+ex.length+' positive-dose intervals. '+(first?'Actual treatment follows first EXTRT.':'No treated interval.'),
        {RANDDT:'DSSTDTC where DSDECOD = RANDOMIZED.',TRT01P:'DM.ARM from assignment.',TRT01A:'EXTRT of first positive EXDOSE, blank for a nonstarter.',
        TRTSDT:'Minimum EXSTDTC with EXDOSE > 0.',TRTEDT:'Maximum EXENDTC among positive doses, falling back to EXSTDTC.',
        SAFFL:'Y if at least one documented positive dose exists. Count = '+ex.length+'.',ITTFL:'Y for a documented randomization in DS, regardless of treatment.',
        DTHDT:'Date from reconciled DM.DTHDTC in the complete extract. Apply the scenario cutoff in ADTTE.',
        FLT3:'Latest GF sample with GFSYM = FLT3 on or before randomization. The supplied FLT3 transfer contains only ITD assays. Failed or missing result → UNKNOWN.',
        NPM1:'Last GF result for NPM1 through randomization. Missing or failed → UNKNOWN.',CYTORISK:'SCSTRESC for SCTESTCD = CYTORISK, a descriptive stratum.'});
      const shared={...keys,TRT01P:a.TRT01P,TRT01A:a.TRT01A,SAFFL:a.SAFFL,ITTFL:a.ITTFL};
      patients[id]={a,s,analysis:{}};
      for (const r of s.AE) {
        const z=assessAE(r,a,s.AE,p), at=z.date, aeEnd=day(r.AEENDTC);
        const detail=z.reason+'. Onset bounds '+(iso(z.lo)||'?')+' to '+(iso(z.hi)||'?')+
          '. Risk interval '+(iso(start)||'—')+' to '+(iso(z.limit)||'—')+' (last dose + '+p.aeDays+' days, capped at death).';
        put('ADAE',{...shared,AESEQ:r.AESEQ,AETERM:r.AETERM,AEDECOD:r.AEDECOD,AEBODSYS:r.AEBODSYS,AESEV:r.AESEV,
          AETOXGR:r.AETOXGR,AESER:r.AESER,AEREL:r.AEREL,AESTDTC:r.AESTDTC,ASTDT:at,ASTDTF:z.uncertain&&at!=null?(r.AESTDTC.length===7?'D':'M'):null,
          AENDT:aeEnd,ASTDY:studyDay(at,start),TRTEMFL:z.flag?'Y':null,SRCDOM:'AE',SRCSEQ:r.AESEQ,SRCVAR:'AESTDTC'},
          [r,...z.prior,a],detail,{TRTEMFL:detail,ASTDT:'Full onset, or earliest compatible date for a flagged partial onset. The SDTM string stays unchanged.',
          ASTDY:'ASTDT − TRTSDT + 1 on/after first dose, otherwise the signed difference.'});
      }
      for (const domain of ['LB','VS']) {
        const series=new Map();
        for(const r of s[domain]) {
          const code=r[domain+'TESTCD'], date=day(r[domain+'DTC']), val=r[domain+'STRESN'], unit=r[domain+'STRESU']??(domain==='LB'&&['PLAT','NEUT'].includes(code)?'10^9/L':null);
          const key=code+'|'+unit;
          if(!series.has(key)) series.set(key,[]);
          const pre=start!=null && date!=null && (date<start || (date===start && r[domain+'TPT']==='PREDOSE'));
          const dy=studyDay(date,start);
          series.get(key).push({r,code,date,val,unit,pre,dy,seq:r[domain+'SEQ'],window:pre?null:windowFor(dy,+p.window)});
        }
        for(const rows of series.values()) {
          const candidates=rows.filter(x=>x.pre&&Number.isFinite(x.val)&& (p.baseline!=='prior'||x.date<start));
          candidates.sort((x,y)=>(p.baseline==='first'?1:-1)*(x.date-y.date||x.seq-y.seq));
          const baseline=candidates[0], base=baseline?.val??null;
          const windows=new Map();
          for(const x of rows.filter(v=>v.window!=null&&Number.isFinite(v.val))) {
            if (!windows.has(x.window)) windows.set(x.window,[]);
            windows.get(x.window).push(x);
          }
          for(const [w,set] of windows) set.sort((x,y)=>Math.abs(x.dy-w)-Math.abs(y.dy-w)||(p.tie==='early'?1:-1)*(x.dy-y.dy)||x.seq-y.seq);
          const worst=domain==='LB'?rows.filter(x=>x.dy>=1&&!x.pre&&grade(x.code,x.val)!=null)
            .sort((x,y)=>grade(y.code,y.val)-grade(x.code,x.val)||x.date-y.date||x.seq-y.seq)[0]:null;
          for (const x of rows) {
            const {r,code,val,date,seq,dy,unit}=x, post=dy>=1&&!x.pre, isBase=x===baseline, w=x.window;
            const [chg,pchg]=changes(post?val:null,base), set=windows.get(w)||[], selected=isBase||x===set[0];
            const v={...shared,PARAMCD:code,PARAM:r[domain+'TEST']+(unit?' ('+unit+')':''),AVAL:val??null,
              ADT:date,ADY:dy,AVISIT:isBase?'Baseline':w?'Day '+w:null,AVISITN:isBase?0:w,
              ABLFL:isBase?'Y':null,BASE:base,CHG:chg,PCHG:code==='TEMP'?null:pchg,ANL01FL:selected?'Y':null};
            if(domain==='LB') Object.assign(v,{ATOXGR:grade(code,val)?.toString()??null,BTOXGR:grade(code,base)?.toString()??null,WORSTFL:x===worst?'Y':null});
            Object.assign(v,{SRCDOM:domain,SRCVAR:domain+'STRESN',SRCSEQ:seq});
            const bl='Select '+(p.baseline==='first'?'earliest eligible':p.baseline==='prior'?'latest strictly prior':'latest eligible')+
              ' nonmissing result per subject, test and unit. '+candidates.length+' candidates → '+(baseline?domain+'SEQ '+baseline.seq+' = '+base:'no baseline')+'.';
            const win=w?'Day '+w+' ± '+p.window+' days. Candidate days '+set.map(t=>t.dy).join(', ')+'. Nearest then '+p.tie+' then sequence. Winner = '+(set[0]?.seq??'none')+'.':
              isBase?'Baseline selected.':x.pre?'Pre-dose, not the chosen baseline.':'No matching post-dose analysis window.';
            const why={BASE:bl,ABLFL:bl,AVAL:domain+'STRESN in '+(unit||'standard units')+', linked by '+domain+'SEQ '+seq+'.',
              ADT:domain+'DTC converted to days since 1960-01-01.',ADY:'Study day against first dose. '+(dy==null?'No complete anchor.':iso(date)+' − '+iso(start)+(dy>0?' + 1':'')+' = '+dy+'.'),
              CHG:chg==null?'Needs a post-dose value and a nonmissing baseline.':val+' − '+base+' = '+rounded(chg)+'.',
              PCHG:code==='TEMP'?'Celsius has an arbitrary zero. Use the absolute difference and leave percentage change blank.':base===0?'Undefined at zero baseline. Leave blank.':pchg==null?'Needs an eligible change and a nonzero baseline.':'100 × '+rounded(chg)+' / '+base+' = '+rounded(pchg)+'%.',
              ANL01FL:win,AVISIT:win,AVISITN:win,ATOXGR:'Count thresholds above AVAL. NEUT 0.5, 1, 1.5, 2 or PLAT 25, 50, 75, 150. Illustrative bands only.',
              WORSTFL:'Highest post-dose teaching grade across observed rows, first date then sequence on ties.'};
            put('AD'+domain,v,[r,baseline?.r,a,...candidates.map(b=>b.r),...set.map(t=>t.r),...(x===worst?rows.filter(t=>!t.pre&&t.dy>=1).map(t=>t.r):[])],
              bl+' '+win,why);
          }
        }
      }
      for (const r of ex) {
        const b=day(r.EXSTDTC),e=day(r.EXENDTC||r.EXSTDTC);
        put('ADEX',{...shared,PARAMCD:'EXDAYS',PARAM:'Exposure interval (days)',ADT:b,ADY:studyDay(b,start),
          AENDT:e,AVAL:e-b+1,EXTRT:r.EXTRT,EXDOSE:r.EXDOSE,EXDOSU:r.EXDOSU,SRCDOM:'EX',SRCVAR:'EXENDTC',SRCSEQ:r.EXSEQ},
          [r,a],iso(e)+' − '+iso(b)+' + 1 = '+(e-b+1)+' inclusive days. Merge overlapping intervals before totaling days.');
      }
      for (const r of s.CM) {
        const b=day(r.CMSTDTC),e=day(r.CMENDTC), prior=b!=null&&start!=null&&b<start;
        const concurrent=start!=null&&b!=null&&b<=stop&&(e!=null?e>=start:b>=start);
        put('ADCM',{...shared,CMSEQ:r.CMSEQ,CMTRT:r.CMTRT,CMCAT:r.CMCAT,ASTDT:b,AENDT:e,ASTDY:studyDay(b,start),
          PREFL:prior?'Y':null,ONTRTFL:concurrent?'Y':null,SRCDOM:'CM',SRCVAR:'CMSTDTC',SRCSEQ:r.CMSEQ},
          [r,a],'Compare the medication interval with ['+(iso(start)||'—')+', '+(iso(stop)||'—')+']. An unknown end confirms overlap only if onset itself is inside.');
      }
      const rs=s.RS.filter(r=>r.RSTESTCD==='OVRLRESP'&&day(r.RSDTC)!=null).sort((x,y)=>day(x.RSDTC)-day(y.RSDTC)||x.RSSEQ-y.RSSEQ);
      const ok=r=>!!r && (r.RSSTRESC==='CR'||(p.response==='broad'&&['CRh','CRi'].includes(r.RSSTRESC)));
      const lm=origin+59, induction=rs.filter(r=>day(r.RSDTC)>=origin&&day(r.RSDTC)<=Math.min(cutoff,lm));
      const best=induction.find(ok), complete=induction.find(r=>r.RSSTRESC==='CR');
      for (const r of rs) {
        put('ADRS',{...shared,PARAMCD:'OVRLRESP',PARAM:'Adjudicated response',ADT:day(r.RSDTC),ADY:studyDay(r.RSDTC,start),
          AVALC:r.RSSTRESC,ANL01FL:induction.includes(r)&&r.RSSTRESC!=='NE'?'Y':null,SRCDOM:'RS',SRCVAR:'RSSTRESC',SRCSEQ:r.RSSEQ},
          [r,a],'Carry the adjudicated assessment. Use adequate assessments through trial day 60 and the cutoff in the response summary.');
      }
      const evidenceStatus=!induction.length?'No induction assessment recorded.':
        induction.every(r=>r.RSSTRESC==='NE')?'All recorded induction assessments were unevaluable.':
        'At least one assessment is evaluable.';
      for(const [param,title,resp] of [['RESP','Remission by day 60',best],['CR','Complete remission by day 60',complete]]) {
        const src=resp||induction.at(-1);
        put('ADRS',{...shared,PARAMCD:param,PARAM:title,ADT:resp?day(resp.RSDTC):null,ADY:resp?studyDay(resp.RSDTC,start):null,
          AVALC:resp?'Y':'N',ANL01FL:'Y',SRCDOM:src?'RS':null,SRCVAR:src?'RSSTRESC':null,SRCSEQ:src?.RSSEQ??null},
          [resp,...induction,a],title+'. '+(param==='CR'||p.response==='strict'?'CR only':'CR, CRh or CRi')+
          ' in the first 60 days. '+evidenceStatus+' Observed categories = '+(induction.map(r=>r.RSSTRESC).join(', ')||'none')+'. Missing response counts as no for this rate.');
      }
      for(const ep of Object.keys(endpoints)) {
        const result=tte({a,rand,s,rs,ok,lm,p,origin,cutoff,ep});
        if(result.skip){excluded.push({id,ep,reason:result.skip});continue;}
        const {b,e,c,desc,source,field,evidence,path}=result, dom=meta.get(source)?.name, seq=source?.[dom+'SEQ']??null;
        const formula=iso(e)+' − '+iso(b)+' + 1 = '+(e-b+1)+' days.';
        put('ADTTE',{...shared,PARAMCD:ep,PARAM:endpoints[ep]+' (days)',STARTDT:b,ADT:e,AVAL:e-b+1,CNSR:c,
          EVNTDESC:desc,SRCDOM:dom??null,SRCVAR:field,SRCSEQ:seq},[source,...evidence,a],path+' '+formula,
          {AVAL:formula,STARTDT:ep==='OS'||ep==='EFS'?'Randomization date from DS.':ep==='RFS'?'First qualifying remission.':'First strict CR.',
          CNSR:(c?'1 = censored. ':'0 = event. ')+desc+'. '+path,ADT:desc+' on '+iso(e)+'. '+path,EVNTDESC:path});
      }
    }
    for (const [name,rows] of Object.entries(adam)) {
      for(const [id,set] of byId(rows)) patients[id].analysis[name]=set;
    }
    const pop=adam.ADSL.filter(a=>eligible(a,p)), allowed=new Set(pop.map(a=>a.USUBJID));
    const cohort=adam.ADTTE.filter(r=>r.PARAMCD===p.endpoint && allowed.has(r.USUBJID));
    return {raw,sdtm,links:mapped.links,issues:mapped.issues,adam,tables:{...raw,...sdtm,...adam},meta,patients,p,pop,cohort,excluded};
  }

  function tte({a,rand,s,rs,ok,lm,p,origin,cutoff,ep}) {
    if (origin==null||origin>cutoff) return {skip:'Not randomized by cutoff'};
    const isOS=ep==='OS';
    const steps=['Cutoff '+p.cutoff+'.'];
    let cap=cutoff, reason='', limiter=null;
    const limit=(r,key,label)=>{
      const d=day(r?.[key]);
      if(d!=null && d>=origin && d<=cap) {
        cap=d-1; limiter=r; reason=label;
      }
    };
    if(p.therapy==='censor') for(const r of s.CM) if(r.CMCAT==='SUBSEQUENT THERAPY') limit(r,'CMSTDTC','subsequent therapy');
    if(p.transplant==='censor') for(const r of s.PR||[]) if(r.PRTRT==='STEM CELL TRANSPLANT') limit(r,'PRSTDTC','transplant');
    const inView=r=>day(r.RSDTC)>=origin&&day(r.RSDTC)<=cap;
    const adequate=r=>!!r.RSSTRESC && r.RSSTRESC!=='NE';
    const induction=rs.filter(r=>inView(r)&&day(r.RSDTC)<=lm);
    const response=induction.find(ok);
    const rem=ep==='DOR'?rs.find(r=>inView(r)&&r.RSSTRESC==='CR'):rs.find(r=>inView(r)&&ok(r));
    if ((ep==='RFS'||ep==='DOR')&&!rem) return {skip:ep==='DOR'?'No strict complete remission in view':'No qualifying remission in view'};
    const b=ep==='RFS'||ep==='DOR'?day(rem.RSDTC):origin;
    const first=ep==='EFS'?response:isOS?null:rem;
    const gap=!isOS && p.gap==='stop' && first ? rs.find(r=>inView(r)&&day(r.RSDTC)>day(first.RSDTC)&&!adequate(r)) : null;
    if(gap) limit(gap,'RSDTC','missed assessment');
    if(reason) steps.push('Stop before '+reason+' on '+iso(cap+1)+'.');
    const death=a.DTHDT!=null && a.DTHDT<=cap && a.DTHDT>=b?a.DTHDT:null;
    const evidence=[rand,first,limiter];
    if(ep==='EFS') {
      evidence.push(...induction.filter(inView));
      steps.push('Day-60 landmark '+iso(lm)+'. '+(response?'First remission '+iso(day(response.RSDTC))+'.':'No qualifying remission in the window.'));
      if(!response) {
        const evaluable=induction.filter(adequate);
        const early=death!=null && death<=lm;
        if((cap>=lm&&evaluable.length)||early) {
          const at=p.failure==='origin'?origin:(early?death:lm);
          return {b,e:at,c:0,desc:early?'Death before remission':'Induction failure',
            source:early?s.DM[0]:evaluable.at(-1),field:early?'DTHDTC':'RSSTRESC',evidence,
            path:steps.join(' ')+' Failure assigned to '+(p.failure==='origin'?'randomization (day 1).':'death or landmark in this sensitivity analysis.')};
        }
        if(!evaluable.length) {
          return {b,e:b,c:1,desc:'No evaluable response',source:rand,field:'DSSTDTC',evidence,path:steps.join(' ')+' Day 1 censor for unevaluable induction. Later deaths after the landmark do not undo that classification.'};
        }
        steps.push('Observation stopped before the failure landmark. Do not infer failure from future information.');
      }
    }
    const relapse=first?rs.find(r=>inView(r)&&day(r.RSDTC)>day(first.RSDTC)&&r.RSSTRESC==='RELAPSE'):null;
    if(relapse && (death==null||day(relapse.RSDTC)<=death)) {
      if(death!=null) evidence.push(s.DM[0]);
      return {b,e:day(relapse.RSDTC),c:0,desc:'Hematologic relapse',source:relapse,field:'RSDTC',evidence,
        path:steps.join(' ')+' First observed relapse after remission, on or before any observed death.'};
    }
    if(death!=null) {
      return {b,e:death,c:0,desc:'Death',source:s.DM[0],field:'DTHDTC',evidence:[...evidence,s.DS.find(r=>r.DSDECOD==='DEATH')],
        path:steps.join(' ')+' Reconciled death within follow-up'+(isOS?'.':', no prior qualifying relapse.')};
    }
    const candidates=[];
    function add(r,key) {
      const d=day(r?.[key]);
      if(d!=null&&d>=b&&d<=cap) candidates.push({source:r,field:key,d});
    }
    add(rand,'DSSTDTC');
    if(first) add(first,'RSDTC');
    const useAssessment=!isOS && (p.censor==='assessment'||gap||(p.censor==='standard'&&ep!=='RFS'));
    if(!useAssessment) {
      for(const r of s.SS||[]) if(r.SSSTRESC==='ALIVE') add(r,'SSDTC');
      if(p.censor!=='contact') {
        for(const r of s.LB) if(r.LBSTRESN!=null) add(r,'LBDTC');
        for(const r of s.VS) if(r.VSSTRESN!=null) add(r,'VSDTC');
        for(const r of s.EX){add(r,'EXSTDTC'); add(r,'EXENDTC');}
        for(const r of s.PR||[]) add(r,'PRSTDTC');
        for(const r of s.CM) add(r,'CMSTDTC');
      }
    }
    if(useAssessment || p.censor!=='contact') for(const r of rs) if(adequate(r)) add(r,'RSDTC');
    const pick=candidates.sort((x,y)=>y.d-x.d)[0]||{source:rand,field:'DSSTDTC',d:b};
    const desc=useAssessment?'Last adequate assessment':p.censor==='contact'?'Last contact or origin':'Last known alive';
    steps.push('No qualifying event. Latest eligible evidence through '+iso(cap)+' from '+candidates.length+' dates, including any origin fallback. '+pick.field+' = '+iso(pick.d)+'.');
    return {b,e:pick.d,c:1,desc:desc+(reason?' before '+reason:''),source:pick.source,field:pick.field,evidence,path:steps.join(' ')};
  }

  function safety(model,filter=()=>true) {
    const pop=model.adam.ADSL.filter(a=>a.SAFFL==='Y');
    const events=model.adam.ADAE.filter(r=>r.TRTEMFL==='Y'&&filter(r));
    const summary={};
    for(const label of ['Control','Experimental','All']) {
      const members=pop.filter(a=>label==='All'||a.TRT01A===label);
      const rows=events.filter(r=>label==='All'||r.TRT01A===label);
      const per=byId(rows);
      const days=members.map(a=>{
        const records=per.get(a.USUBJID)||[];
        const lastAlive=model.patients[a.USUBJID].s.SS?.filter(r=>r.SSSTRESC==='ALIVE').map(r=>day(r.SSDTC)).filter(d=>d!=null)||[];
        const last=a.DTHDT??Math.max(...lastAlive,a.TRTEDT);
        const until=Math.min(a.TRTEDT+Number(model.p.aeDays),Math.max(last,...records.map(r=>r.ASTDT)),...records.map(r=>r.ASTDT));
        return {id:a.USUBJID,days:Math.max(0,until-a.TRTSDT+1),end:until,start:a.TRTSDT,first:records.find(r=>r.ASTDT===until)};
      });
      const years=days.reduce((n,d)=>n+d.days,0)/365.25;
      summary[label]={members,rows,days,n:per.size,N:members.length,years,rate:years?100*per.size/years:null};
    }
    return summary;
  }
  function intervals(rows) {
    const sorted=rows.map(r=>[r.ADT,r.AENDT]).filter(([b,e])=>b!=null&&e!=null&&e>=b).sort((x,y)=>x[0]-y[0]);
    let total=0,until=-Infinity;
    for(const [b,e] of sorted){total+=Math.max(0,e-Math.max(b,until+1)+1);until=Math.max(until,e);}
    return total;
  }
  return {defaults,endpoints,iso,day,range,diff,studyDay,windowFor,changes,grade,assessAE,eligible,arm,derive,safety,intervals,byId};
})();
