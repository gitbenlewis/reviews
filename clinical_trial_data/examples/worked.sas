/* 1. Read the fictional LUMEN-301 transfer */
/* Run from the project root in Base SAS. This companion covers the two
   summaries in worked.py. Explicit list input follows the supplied CSV order.
   All output datasets are temporary WORK tables for one study. */
%let cutoff='30JUN2026'd;
data vendor;
  infile "data/raw/RAWLAB.csv" dsd firstobs=2 truncover;
  input usubjid :$20. rowid :$24. accession :$24. rev analyte :$8.
        result :$32. unit :$16. draw :$10. visit timing :$12. reason :$48.;
run;

/* 2. Resolve revisions and map selected LB variables */
/* Each winning revision is unique in this transfer. Reconcile conflicts
   with the vendor before using the descending revision rule elsewhere. */
proc sort data=vendor;
  by usubjid accession analyte descending rev descending rowid;
run;
data retained;
  set vendor;
  by usubjid accession analyte;
  if first.analyte;
run;
proc sort data=retained; by usubjid draw rowid; run;
data lb;
  set retained;
  by usubjid;
  if first.usubjid then lbseq=0;
  lbseq+1;
  length lbtestcd $8 lbstresc $32;
  if analyte='ANC' then lbtestcd='NEUT';
  else if analyte='PLT' then lbtestcd='PLAT';
  else abort cancel;
  lbdtc=draw;
  adt=input(lbdtc,yymmdd10.);
  if not missing(result) then do;
    if unit='cells/uL' then divisor=1000;
    else if unit='10^9/L' then divisor=1;
    else abort cancel;
    amount=input(compress(result,'<'),best32.)/divisor;
    if char(result,1)='<' then lbstresc=cats('<',put(amount,best32.));
    else do;
      lbstresn=amount;
      lbstresc=strip(put(amount,best32.));
    end;
  end;
  else if not missing(reason) then lbstat='NOT DONE';
  rename result=lborres unit=lborresu accession=lbrefid timing=lbtpt;
run;

/* 3. Construct the subject-level analysis fields */
data dm(keep=studyid usubjid trt01p dthdt);
  infile "data/sdtm/DM.csv" dsd firstobs=2 truncover;
  input studyid :$16. domain :$2. usubjid :$20. subjid :$8. siteid :$8.
        consent :$10. rfstdtc :$10. rfendtc :$10. rfxstdtc :$10. rfxendtc :$10.
        rfpendtc :$10. dthdt :yymmdd10. dthfl :$1. age ageu :$8. sex :$1. armcd :$8. trt01p :$32.;
run;
data rand(keep=usubjid randdt);
  infile "data/sdtm/DS.csv" dsd firstobs=2 truncover;
  input studyid :$16. domain :$2. usubjid :$20. dsseq term :$80. code :$32.
        category :$40. subcat :$40. randdt :yymmdd10.;
  if code='RANDOMIZED';
run;
data given;
  infile "data/sdtm/EX.csv" dsd firstobs=2 truncover;
  input studyid :$16. domain :$2. usubjid :$20. exseq link :$24. extrt :$32. exdose
        unit :$16. frequency :$8. route :$16. exstart :yymmdd10. exend :yymmdd10.;
  if exdose>0;
run;
proc sort data=given; by usubjid exstart exseq; run;
data doses(keep=usubjid trt01a trtsdt trtedt);
  set given;
  by usubjid;
  length trt01a $32;
  retain trt01a trtsdt trtedt;
  if first.usubjid then do;
    trt01a=extrt;
    trtsdt=exstart;
    trtedt=exend;
  end;
  trtedt=max(trtedt,exend);
  if last.usubjid then output;
run;
/* The bundled DM and DS extracts are already sorted by USUBJID. */
data adsl;
  merge dm(in=enrolled) rand doses;
  by usubjid;
  if enrolled;
  ittfl=ifc(missing(randdt),'N','Y');
  saffl=ifc(missing(trtsdt),'N','Y');
run;

/* 4. Select baseline, visits and change for ADLB */
data observations;
  merge lb(in=measured) adsl;
  by usubjid;
  if measured;
  paramcd=lbtestcd;
  srcseq=lbseq;
  aval=lbstresn;
  if not missing(trtsdt) then do;
    ady=adt-trtsdt+(adt>=trtsdt);
    pre=(adt<trtsdt or (adt=trtsdt and lbtpt='PREDOSE'));
  end;
run;
proc sort data=observations; by usubjid paramcd adt srcseq; run;
data baseline(keep=usubjid paramcd base blseq);
  set observations(where=(pre=1 and not missing(aval)));
  by usubjid paramcd;
  if last.paramcd;
  base=aval;
  blseq=srcseq;
run;
data analysis;
  merge observations baseline;
  by usubjid paramcd;
  array targets[5] _temporary_ (8 15 29 57 85);
  if srcseq=blseq then do;
    ablfl='Y';
    avisitn=0;
  end;
  if pre=0 then do;
    if n(aval,base)=2 then chg=aval-base;
    if not missing(chg) and base ne 0 then pchg=100*chg/base;
    do i=1 to dim(targets);
      if abs(ady-targets[i])<=3 then avisitn=targets[i];
    end;
  end;
  absent=missing(aval);
  if not missing(avisitn) then distance=abs(ady-avisitn);
run;
proc sort data=analysis; by usubjid paramcd avisitn absent distance ady srcseq; run;
data adlb;
  set analysis;
  by usubjid paramcd avisitn;
  if first.avisitn and not missing(avisitn) and not absent then anl01fl='Y';
run;

/* 5. Derive overall survival from all eligible evidence through the cutoff */
%macro evidence(name,fields,eligible);
  data ev&name(keep=usubjid alive);
    infile "data/sdtm/&name..csv" dsd firstobs=2 truncover;
    input studyid :$16. domain :$2. usubjid :$20. seq &fields alive :yymmdd10.;
    if &eligible;
  run;
%mend;
%evidence(SS, testcd :$8. test :$40. orig :$16. status :$12., status eq 'ALIVE')
%evidence(VS, testcd :$8. test :$40. orig :$16. unit :$8. charval :$16.
              value stdunit :$8. visit, not missing(value))
%evidence(PR, term :$64. code :$64., 1)
%evidence(CM, term :$64. category :$40., 1)
%evidence(RS, testcd :$8. test :$40. cat :$32. assessor :$40. orig :$64.
              status :$16. visit, status ne 'NE' and not missing(status))
data candidates;
  set rand(rename=(randdt=alive)) evss evvs evpr evcm evrs
      given(keep=usubjid exstart rename=(exstart=alive))
      given(keep=usubjid exend rename=(exend=alive))
      lb(keep=usubjid adt lbstresn where=(not missing(lbstresn)) rename=(adt=alive));
run;
proc sql;
  create table last_alive as
  select r.usubjid, max(c.alive) as lastdt from rand r inner join candidates c
  on r.usubjid=c.usubjid and c.alive between r.randdt and &cutoff
  group by r.usubjid order by r.usubjid;
quit;
data os;
  merge adsl last_alive;
  by usubjid;
  if ittfl='Y' and randdt<=&cutoff;
  startdt=randdt;
  cnsr=missing(dthdt) or dthdt<startdt or dthdt>&cutoff;
  adt=ifn(cnsr,lastdt,dthdt);
  aval=adt-startdt+1;
  paramcd='OS';
run;

/* 6. Print the same two summaries as the Python and R examples */
proc sql;
  select trt01a, count(chg) as n, mean(chg) as mean_change format=9.4 from adlb
  where saffl='Y' and paramcd='NEUT' and avisitn=29 and anl01fl='Y'
  group by trt01a;
  select trt01p, count(*) as n, sum(1-cnsr) as deaths from os group by trt01p;
quit;
